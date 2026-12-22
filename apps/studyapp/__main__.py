"""Study App CLI (run from the project root):

  python -m apps.studyapp import  --topic <slug>
  python -m apps.studyapp serve   --topic <slug> [--port 8765] [--open]
  python -m apps.studyapp status  --topic <slug> [--student <name>]
  python -m apps.studyapp pending --topic <slug> [--student <name>] [--json]
  python -m apps.studyapp grade   --topic <slug> <answer_id> --score 0|0.5|1 --feedback "..."
  python -m apps.studyapp note    --topic <slug> --student <name> [--subtopic ST04] (--file note.md | --text "...")
  python -m apps.studyapp export  --topic <slug> --student <name>
  python -m apps.studyapp start   [--student <name>] [--topic <slug>] [--last]   # student launcher (study.cmd)
  python -m apps.studyapp init-demo                      # copy the sample plan to topics/demo-graph-basics_collection
  python -m apps.studyapp lecture-audio --topic <slug> [--lessons L01,L02] [--out <dir>] [--voice <name>] [--fallback-lesson]
                                                         # lecture scripts (plan/lectures/) → <out>/<slug>/L01-<lesson>.mp3, offline
  python -m apps.studyapp publish    --topic <slug> --drive <StudySuite folder>   # course package for the phones
  python -m apps.studyapp sync-drive --drive <StudySuite folder> [--topic <slug>] [--inbox <dir>]
                                                         # import inbox/ exports, merge, write feedback/
                                                         # (grades, notes and the PC's own study history)

Drive sharing (apps/studyapp/DRIVE_SHARING.md): <StudySuite folder> is a plain local folder — with
Google Drive for desktop, the mirrored Drive folder; no Google API is used. After `sync-drive`,
`grade` and `note` also append grade/note events to <folder>/teacher/<slug>/ (the folder is
remembered in suite/drive.json); the next `sync-drive` turns them into feedback/ files for the phones.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import threading
import webbrowser
from pathlib import Path

from . import progress_bridge as pb
from . import sessions as ss
from .config import Topic, slugify
from .db import connect, now
from .importer import import_topic, plan_hash

DEMO_SLUG = "demo-graph-basics"
FIXTURE_PLAN = Path(__file__).parent / "tests" / "fixtures" / "plan"


def open_db(topic: Topic):
    if not topic.db_path.exists():
        sys.exit(f"No suite for '{topic.slug}'. Run: python -m apps.studyapp import --topic {topic.slug}")
    return connect(topic.db_path)


def find_student(conn, name: str):
    s = pb.get_student(conn, slugify(name))
    if s is None:
        sys.exit(f"Student '{name}' not found. Known: {', '.join(r['name'] for r in conn.execute('SELECT name FROM students')) or 'none'}")
    return s


def cmd_import(topic: Topic) -> int:
    res = import_topic(topic)
    c = res.counts
    print(f"Imported {topic.slug}: {c['subtopics']} subtopics, {c['lessons']} lessons, {c['exams']} exams, "
          f"{c['questions']} questions, {c['plan_days']} plan days, {c['lectures']} lectures (hash {res.plan_hash})")
    print(f"Problems: {len(res.problems)} — see {topic.suite / 'import_report.md'}")
    for f, n, m in res.problems[:15]:
        print(f"  - {f}{':' + str(n) if n else ''}: {m}")
    return 0


CODE_BLOCK_RE = re.compile(r"^```[ \t]*(cpp|c\+\+|cxx|c|python|py|rust|rs)[ \t]*\n(.*?)\n```[ \t]*$", re.S | re.M)
MAIN_RE = {"cpp": re.compile(r"\bmain\s*\("), "c": re.compile(r"\bmain\s*\("), "rust": re.compile(r"\bfn\s+main\s*\(")}


def cmd_validate(topic: Topic, files: list[str] | None, run_code: bool) -> int:
    """Check plan files without touching the DB. With --run-code: compile/run every complete lesson example
    and every reference solution, comparing solutions with `expected`."""
    from . import runner
    from .importer import ImportResult, parse_plan
    res = ImportResult()
    only = {Path(f).name for f in files} if files else None
    pp = parse_plan(topic, res, only)
    problems = [f"{f}{':' + str(n) if n else ''}: {m}" for f, n, m in res.problems]
    warnings: list[str] = []
    if only:
        missing = only - {l["_file"] for l in pp.lessons} - {f"{e['id']}.md" for e in pp.exams} \
            - {f.name for f in (topic.plan / "lectures").glob("*.md")}
        problems += [f"{m}: file not found in plan/lessons, plan/exams or plan/lectures" for m in sorted(missing)]
    per_sub: dict[str, int] = {}
    for q in pp.questions:
        per_sub[q["subtopic_id"]] = per_sub.get(q["subtopic_id"], 0) + 1
        if q["language"] and q["expected"] and not q["solution"]:
            warnings.append(f"{q['id']}: has expected output but no solution — expected output is unverified")
    ran = 0
    if run_code:
        if not runner.info()["languages"].get("cpp"):
            warnings.append("no C++ toolchain found — C/C++ code was not compiled")
        uses_rust = any(q["language"] == "rust" and q["solution"] for q in pp.questions) or any(
            runner.normalize_language(m.group(1)) == "rust" for l in pp.lessons for m in CODE_BLOCK_RE.finditer(l["body_md"]))
        if uses_rust and not runner.info()["languages"].get("rust"):
            warnings.append("no Rust toolchain found (rustc) — Rust code was not compiled")
        for q in pp.questions:
            if not (q["language"] and q["solution"]):
                continue
            r = runner.run_code(q["language"], q["solution"])
            ran += 1
            where = f"{q['id']} solution"
            if r["status"] == "unavailable":
                continue
            if r["status"] not in ("ok",):
                problems.append(f"{where}: {r['status']}\n    " + (r["compile_output"] or r["stderr"])[:600].replace("\n", "\n    "))
            elif q["expected"] and not runner.outputs_match(r["stdout"], q["expected"]):
                problems.append(f"{where}: output differs from expected\n    got:      {r['stdout'][:300]!r}\n    expected: {q['expected'][:300]!r}")
            elif r["compile_output"]:
                warnings.append(f"{where}: compiler warnings\n    " + r["compile_output"][:400].replace("\n", "\n    "))
        for l in pp.lessons:
            for i, m in enumerate(CODE_BLOCK_RE.finditer(l["body_md"]), 1):
                lang, code = runner.normalize_language(m.group(1)), m.group(2)
                if lang in MAIN_RE and not MAIN_RE[lang].search(code):
                    continue                      # fragment, not a complete program
                r = runner.run_code(lang, code)
                ran += 1
                where = f"{l['_file']} code block {i} ({lang})"
                if r["status"] == "unavailable":
                    continue
                if r["status"] in ("compile_error", "timeout", "rejected"):
                    problems.append(f"{where}: {r['status']}\n    " + (r["compile_output"] or r["stderr"])[:600].replace("\n", "\n    "))
                elif r["status"] == "runtime_error":
                    warnings.append(f"{where}: exits with code {r['exit_code']} (fine only if intentional)")
                elif r["compile_output"]:
                    warnings.append(f"{where}: compiler warnings\n    " + r["compile_output"][:400].replace("\n", "\n    "))
    print(f"Validated {topic.slug}: {len(pp.lessons)} lesson file(s), {len(pp.exams)} exam file(s), "
          f"{len(pp.questions)} questions, {len(pp.lectures)} lecture(s){f', {ran} program(s) compiled/run' if run_code else ''}")
    print("Questions per subtopic: " + ", ".join(f"{k} {v}" for k, v in sorted(per_sub.items())))
    for w in warnings:
        print(f"WARNING {w}")
    for p in problems:
        print(f"PROBLEM {p}")
    print("OK" if not problems else f"{len(problems)} problem(s)")
    return 0 if not problems else 1


def cmd_serve(topic: Topic, port: int, open_browser: bool, run_enabled: bool = True, open_path: str = "") -> int:
    import uvicorn

    from .server import create_app
    conn = open_db(topic)
    m = ss.meta(conn)
    conn.close()
    if topic.plan.exists() and m and plan_hash(topic.plan) != m["plan_hash"]:
        print(f"WARNING: plan/ changed since the last import ({m['imported_at']}). "
              f"Run: python -m apps.studyapp import --topic {topic.slug}", file=sys.stderr)
    import socket
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        if probe.connect_ex(("127.0.0.1", port)) == 0:
            sys.exit(f"Port {port} is already in use (another program, or the Study App is already running). "
                     f"Open http://127.0.0.1:{port}/ if it's the Study App, or pass --port <other>.")
    app = create_app(topic, run_enabled=run_enabled)
    url = f"http://127.0.0.1:{port}/"
    print(f"Study App for '{topic.slug}' at {url}  (Ctrl+C to stop)")
    if run_enabled:
        from . import runner
        langs = runner.info()["languages"]
        print("Run button: " + (", ".join(f"{k} → {v}" for k, v in langs.items()) or "no toolchains found"))
    else:
        print("Run button: disabled (--no-run)")
    if open_browser:
        threading.Timer(1.2, webbrowser.open, args=(url + open_path,)).start()
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")
    return 0


def consecutive_misses(conn, student_id: int) -> list[str]:
    out = []
    for (sid,) in conn.execute("SELECT DISTINCT subtopic_id FROM answers WHERE student_id = ?", (student_id,)):
        last = [r[0] for r in conn.execute("SELECT score FROM answers WHERE student_id = ? AND subtopic_id = ? AND score IS NOT NULL "
                                           "ORDER BY answered_at DESC, id DESC LIMIT 2", (student_id, sid))]
        if len(last) == 2 and all(x == 0 for x in last):
            out.append(sid)
    return out


def cmd_status(topic: Topic, student: str | None) -> int:
    conn = open_db(topic)
    m = ss.meta(conn)
    print(f"Topic {topic.slug} · imported {m['imported_at']} · {m['period_days']} days")
    rows = [find_student(conn, student)] if student else conn.execute("SELECT * FROM students ORDER BY name").fetchall()
    if not rows:
        print("No students yet.")
    for s in rows:
        prog = pb.progress(topic, s["slug"])
        active = ss.active_session(conn, s["id"])
        n_sessions = conn.execute("SELECT COUNT(*) FROM sessions WHERE student_id = ?", (s["id"],)).fetchone()[0]
        pending = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND score IS NULL", (s["id"],)).fetchone()[0]
        sm = prog["summary"]
        print(f"\n== {s['name']} ({s['slug']}) · started {s['start_date']} · plan day {ss.plan_day_for(conn, s)} · "
              f"sessions {n_sessions}{' (one active: #' + str(active['number']) + ')' if active else ''}")
        print(f"   answers {sm['answers']} · accuracy {sm['overall_accuracy']} · mastery {sm['mastery_pct']}% · "
              f"coverage {sm['coverage_pct']}% · lessons done {', '.join(prog['lessons_completed']) or '-'} · "
              + (f"self-teaching ({pending} to self-grade)" if pb.is_self_teaching(s) else f"pending grading {pending}"))
        print(f"   {'ID':6} {'level':12} {'recent':>6} {'tries':>5} {'reps':>4}  title")
        for sid, v in prog["subtopics"].items():
            rec = "" if v["recent_accuracy"] is None else f"{v['recent_accuracy']:.2f}"
            reps = "" if v["repetitions_required"] is None else v["repetitions_required"]
            print(f"   {sid:6} {v['level']:12} {rec:>6} {v['attempts']:>5} {reps!s:>4}  {v['title']}")
        misses = consecutive_misses(conn, s["id"])
        if misses:
            print(f"   ALERT two misses in a row: {', '.join(misses)} → consider `note` with a re-explanation")
        remed = ss.remediation_needed(conn, s["id"], prog)
        if remed:
            print(f"   REMEDIATION_NEEDED: {', '.join(remed)}")
    return 0


def cmd_pending(topic: Topic, student: str | None, as_json: bool) -> int:
    conn = open_db(topic)
    sql = """SELECT a.id, st.name, a.question_id, a.subtopic_id, q.type, q.prompt_md, q.answer_key, q.grading_notes,
                    q.language, q.expected, q.solution, a.response, a.hint_used, a.answered_at, a.exam_attempt_id, a.run_result
             FROM answers a JOIN students st ON st.id = a.student_id JOIN questions q ON q.id = a.question_id
             LEFT JOIN exam_attempts ea ON ea.id = a.exam_attempt_id
             WHERE a.score IS NULL AND (a.exam_attempt_id IS NULL OR ea.submitted_at IS NOT NULL)
               AND COALESCE(json_extract(st.profile, '$.self_teaching'), 1) != 1      -- self-teaching (default): graded by the student"""
    args: tuple = ()
    if student:
        sql += " AND st.slug = ?"
        args = (slugify(student),)
    rows = [dict(r) for r in conn.execute(sql + " ORDER BY a.answered_at", args)]
    if as_json:
        print(json.dumps(rows, indent=2, ensure_ascii=False))
        return 0
    if not rows:
        print("No answers waiting for grading.")
    for r in rows:
        print(f"\n--- answer_id {r['id']} · {r['name']} · {r['question_id']} ({r['subtopic_id']}, {r['type']})"
              f"{' · exam' if r['exam_attempt_id'] else ''}{' · HINT USED (max 0.5)' if r['hint_used'] else ''} · {r['answered_at']}")
        print(f"Q: {r['prompt_md']}")
        print(f"KEY: {r['answer_key']}")
        if r["grading_notes"]:
            print(f"GRADING: {r['grading_notes']}")
        print(f"STUDENT: {r['response'] or '(empty)'}")
        if r["solution"]:
            print("REFERENCE SOLUTION:\n  " + r["solution"].replace("\n", "\n  "))
        if r["run_result"]:
            rr = json.loads(r["run_result"])
            match = rr.get("matches_expected")
            print(f"RUN ({rr.get('compiler')}): {rr['status']}, exit {rr.get('exit_code')}"
                  f"{'' if match is None else ' · output matches expected' if match else ' · output DIFFERS from expected'}")
            for label, key in (("compiler", "compile_output"), ("stdout", "stdout"), ("stderr", "stderr")):
                text = (rr.get(key) or "").strip()
                if text:
                    lines = text.splitlines()
                    print(f"  {label}: " + "\n  ".join(lines[:15]) + (f"\n  … ({len(lines) - 15} more lines)" if len(lines) > 15 else ""))
            if r["expected"] and match is False:
                print(f"  expected: {r['expected'][:300]}")
    return 0


def cmd_grade(topic: Topic, answer_id: int, score: float, feedback: str) -> int:
    conn = open_db(topic)
    a = pb.grade_answer(conn, topic, answer_id, score=score, feedback=feedback, grader="teacher")
    print(f"Graded answer {answer_id}: score {a['score']:g} ({a['question_id']}, {a['subtopic_id']}); mirrored to the student folder.")
    from .drive import on_grade
    if on_grade(topic, conn, answer_id):
        print("Grade event appended to the Drive folder (teacher/grades.jsonl).")
    return 0


def cmd_note(topic: Topic, student: str, subtopic: str | None, file: str | None, text: str | None) -> int:
    conn = open_db(topic)
    s = find_student(conn, student)
    body = Path(file).read_text(encoding="utf-8") if file else (text or "")
    if not body.strip():
        sys.exit("Note is empty: pass --file or --text")
    with conn:
        nid = conn.execute("INSERT INTO tutor_notes (student_id, subtopic_id, body_md, created_at) VALUES (?,?,?,?)",
                           (s["id"], subtopic, body, now())).lastrowid
        active = ss.active_session(conn, s["id"])
        if active:   # show it next in the running session
            cur = conn.execute("SELECT MIN(seq) FROM session_items WHERE session_id = ? AND status = 'todo'",
                               (active["id"],)).fetchone()[0]
            seq = (cur - 0.5) if cur is not None else 1e6
            conn.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                         (active["id"], seq, "tutor_note", str(nid), "tutor"))
    print(f"Note {nid} queued for {s['name']}{' (shown next in the active session)' if active else ' (shown at the next session)'}.")
    from .drive import on_note
    if on_note(topic, s["slug"], nid, subtopic, body):
        print("Note event appended to the Drive folder (teacher/notes.jsonl).")
    return 0


def cmd_publish(topic: Topic, drive: str, allow_local_only: bool = False) -> int:
    from .drive import LocalOnlyError, publish
    try:
        r = publish(topic, Path(drive), allow_local_only)
    except (FileNotFoundError, LocalOnlyError) as e:
        sys.exit(str(e))
    verb = "Unchanged" if r["status"] == "unchanged" else "Published"
    print(f"{verb} {topic.slug} \"{r['title']}\" version {r['version']} (sha256 {r['sha256'][:12]}…, schema {r['schema_version']})"
          f" → {r['path']}")
    print(f"Course file for the phones: {r['study_zip']}{' (unchanged)' if r['study_zip_status'] == 'unchanged' else ''}")
    return 0


def cmd_sync_drive(drive: str, slug: str | None, inbox: list[str] | None = None) -> int:
    from .drive import ingest_inbox, sync_drive
    try:
        rows = ingest_inbox(Path(drive), [Path(p) for p in inbox or []])
        if rows:
            ok = [r for r in rows if r["status"] == "imported"]
            print(f"Inbox: {len(rows)} progress file(s) — {len(ok)} imported, "
                  f"{sum(r['status'] == 'unchanged' for r in rows)} already imported, "
                  f"{sum(r['status'] == 'rejected' for r in rows)} rejected")
            for r in rows:
                if r["status"] == "imported":
                    logs = ", ".join(f"{n} {k}" for k, n in sorted(r["logs"].items()))
                    print(f"   imported {Path(r['file']).name}: {', '.join(r['students'])} ({r['events']} events; logs: {logs})")
                elif r["status"] == "rejected":
                    print(f"   REJECTED {r['file']}: {r['reason']}")
        else:
            print("Inbox: no progress files found.")
        res = sync_drive(Path(drive), [slug] if slug else None)
    except FileNotFoundError as e:
        sys.exit(str(e))
    if not res:
        print("No published courses in this Drive folder.")
    for s, c in res.items():
        if isinstance(c, str):
            print(f"{s}: skipped — {c}")
            continue
        print(f"{s}: {c['students']} student(s) ({c['students_new']} new), {c['files']} event file(s), {c['events']} events "
              f"({c['duplicates']} duplicate, {c['invalid_lines']} invalid, {c['truncated_lines']} truncated line(s) skipped)")
        print(f"   new: {c['answers_new']} answers, {c['sessions_new']} sessions, {c['lessons_new']} lessons done, "
              f"{c['exams_new']} exams, {c['hints_new']} hints; {c['grades_applied']} teacher grade(s) applied")
        if c["unknown_questions"]:
            print(f"   WARNING {c['unknown_questions']} answer(s) for questions not in the local suite — re-import / re-publish?")
        print(f"   totals: {c['answers']} scored answers mirrored, {c['pending']} waiting for grading (see `pending`)")
        if c.get("desktop_events"):
            print(f"   PC study history for the phones: {c['desktop_events']} event(s) (in the feedback files)")
        if c["feedback_written"]:
            print(f"   feedback written for {', '.join(c['feedback_written'])} → {Path(drive) / 'feedback'}")
        elif c["feedback_unchanged"]:
            print(f"   feedback: {c['feedback_unchanged']} file(s) already up to date")
    return 0


def cmd_export(topic: Topic, student: str) -> int:
    conn = open_db(topic)
    s = find_student(conn, student)
    prog = pb.mirror(conn, topic, s["slug"])
    print(f"Exported {s['name']}: {prog['summary']} → {topic.student_dir(s['slug'])}")
    return 0


def cmd_lecture_audio(topic: Topic, lessons: str | None, out: str | None, voice: str | None, fallback: bool) -> int:
    from . import audio
    open_db(topic).close()
    ids = [x.strip() for x in lessons.split(",") if x.strip()] if lessons else None
    try:
        made = audio.export(topic, ids, Path(out) if out else None, voice, fallback)
    except audio.AudioError as e:
        print(f"lecture-audio: {e}", file=sys.stderr)
        return 1
    print(f"{len(made)} MP3 file(s) written")
    return 0


def cmd_init_demo() -> int:
    topic = Topic.get(DEMO_SLUG)
    if topic.plan.exists():
        print(f"{topic.plan} already exists — re-importing it.")
    else:
        shutil.copytree(FIXTURE_PLAN, topic.plan)
        print(f"Copied sample plan to {topic.plan}")
    return cmd_import(topic)


def main(argv: list[str] | None = None) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    ap = argparse.ArgumentParser(prog="python -m apps.studyapp", description="Study App — browser teaching suite")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def topic_arg(p):
        p.add_argument("--topic", required=True, help="topic slug (folder topics/<slug>_collection)")
        return p

    topic_arg(sub.add_parser("import", help="build/refresh the suite DB from plan/"))
    p = topic_arg(sub.add_parser("validate", help="check plan files without importing (writers use this)"))
    p.add_argument("--files", nargs="*", help="only these lesson/exam file names, e.g. L03-foo.md Q-L03.md")
    p.add_argument("--run-code", action="store_true", help="compile/run lesson examples and reference solutions")
    p = topic_arg(sub.add_parser("serve", help="run the web app on 127.0.0.1"))
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--open", action="store_true", help="open the browser")
    p.add_argument("--no-run", action="store_true", help="disable the Run button (no code execution)")
    p = topic_arg(sub.add_parser("status", help="students, levels, alerts"))
    p.add_argument("--student")
    p = topic_arg(sub.add_parser("pending", help="open answers waiting for the teacher"))
    p.add_argument("--student")
    p.add_argument("--json", action="store_true")
    p = topic_arg(sub.add_parser("grade", help="grade an open answer"))
    p.add_argument("answer_id", type=int)
    p.add_argument("--score", type=float, required=True, choices=[0.0, 0.5, 1.0])
    p.add_argument("--feedback", required=True)
    p = topic_arg(sub.add_parser("note", help="push a re-teaching note to the student's browser"))
    p.add_argument("--student", required=True)
    p.add_argument("--subtopic")
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--file")
    g.add_argument("--text")
    p = topic_arg(sub.add_parser("export", help="re-mirror DB answers to the student folder"))
    p.add_argument("--student", required=True)
    sub.add_parser("init-demo", help="install the sample topic and import it")
    p = topic_arg(sub.add_parser("lecture-audio", help="export lecture scripts as MP3 files (offline, Windows voices)"))
    p.add_argument("--lessons", help="comma-separated lesson IDs (default: every lesson with a script)")
    p.add_argument("--out", help="output folder (default: topics/<slug>_collection/suite/audio)")
    p.add_argument("--voice", help="voice name or part of it, e.g. Zira (default: by course language)")
    p.add_argument("--fallback-lesson", action="store_true", help="read the lesson text when a lesson has no lecture script")
    p = topic_arg(sub.add_parser("publish", help="publish the course package to the shared Drive folder"))
    p.add_argument("--drive", required=True, help="the StudySuite folder (Google Drive for desktop path)")
    p.add_argument("--allow-local-only", action="store_true", help="also a .local-only course (local APK builds only)")
    p = sub.add_parser("sync-drive", help="merge the phones' event files from the Drive folder into the topic DBs")
    p.add_argument("--drive", required=True, help="the StudySuite folder (Google Drive for desktop path)")
    p.add_argument("--topic", help="only this course (default: every published course present locally)")
    p.add_argument("--inbox", action="append", metavar="DIR",
                   help="also import progress exports (*.progress.zip) from this folder, e.g. Downloads (repeatable)")
    p = sub.add_parser("app", help="the Study App for students: every course, chosen in the browser (study.cmd)")
    p.add_argument("--student", help="with --topic: open this student's course straight away")
    p.add_argument("--topic", help="with --student: the course to open")
    p.add_argument("--no-open", action="store_true", help="don't open the browser")
    p.add_argument("--no-run", action="store_true", help="disable the Run button (no code execution)")
    p = sub.add_parser("start", help="console menu: pick a course (one server per course; prefer `app`)")
    p.add_argument("--student", help="your name (asked if omitted)")
    p.add_argument("--topic", help="course slug (menu if omitted)")
    p.add_argument("--last", action="store_true", help="continue the last course without the menu")
    p.add_argument("--no-open", action="store_true", help="don't open the browser")
    p.add_argument("--no-run", action="store_true", help="disable the Run button (no code execution)")

    a = ap.parse_args(argv)
    if a.cmd == "init-demo":
        return cmd_init_demo()
    if a.cmd == "app":
        from .hub import cmd_app
        return cmd_app(open_browser=not a.no_open, run_enabled=not a.no_run, student=a.student, topic=a.topic)
    if a.cmd == "sync-drive":
        return cmd_sync_drive(a.drive, a.topic, a.inbox)
    if a.cmd == "start":
        from .launcher import cmd_start
        return cmd_start(a.student, a.topic, a.last, open_browser=not a.no_open, run_enabled=not a.no_run)
    topic = Topic.get(a.topic)
    if a.cmd == "import":
        return cmd_import(topic)
    if a.cmd == "validate":
        return cmd_validate(topic, a.files, a.run_code)
    if a.cmd == "serve":
        return cmd_serve(topic, a.port, a.open, run_enabled=not a.no_run)
    if a.cmd == "status":
        return cmd_status(topic, a.student)
    if a.cmd == "pending":
        return cmd_pending(topic, a.student, a.json)
    if a.cmd == "grade":
        return cmd_grade(topic, a.answer_id, a.score, a.feedback)
    if a.cmd == "note":
        return cmd_note(topic, a.student, a.subtopic, a.file, a.text)
    if a.cmd == "export":
        return cmd_export(topic, a.student)
    if a.cmd == "lecture-audio":
        return cmd_lecture_audio(topic, a.lessons, a.out, a.voice, a.fallback_lesson)
    if a.cmd == "publish":
        return cmd_publish(topic, a.drive, a.allow_local_only)
    return 1


if __name__ == "__main__":
    sys.exit(main())
