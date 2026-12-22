"""Session builder + item flow, implementing the adaptive-teaching rules:
tutor notes → repetitions (worst first) → new lesson chunks with check questions → quiz / review / final."""
from __future__ import annotations

import json
from datetime import date, timedelta

from . import progress_bridge as pb
from . import runner
from .config import Topic
from .db import now
from .render import md_to_html

P = pb.P
MAX_STRUGGLING_FOR_NEW = 4
REUSE_AFTER_SESSIONS = 3

# ---------------------------------------------------------------- repetition settings (student control)
# Stored in students.profile next to self_teaching. Pure functions below are what the phone ports.
REPETITION_MODES = ("normal", "light", "off")
DEFAULT_SETTINGS = {"repetition_mode": "normal", "session_repetition_cap": 8, "block_new_when_struggling": False}
LIGHT_MAX_QUESTIONS = 2
MAX_SNOOZE_DAYS = 30


def repetition_settings(student) -> dict:
    prof = pb.profile_of(student) if student is not None else {}
    mode = prof.get("repetition_mode")
    cap = prof.get("session_repetition_cap")
    return {"repetition_mode": mode if mode in REPETITION_MODES else DEFAULT_SETTINGS["repetition_mode"],
            "session_repetition_cap": cap if isinstance(cap, int) and not isinstance(cap, bool) and cap >= 0
            else DEFAULT_SETTINGS["session_repetition_cap"],
            "block_new_when_struggling": bool(prof.get("block_new_when_struggling", False))}


def light_interval_days(level: str) -> int:
    """Light mode: review intervals doubled; a struggling subtopic every 2nd day instead of every session."""
    return 2 if level == "struggling" else 2 * P.INTERVAL_DAYS[level]


def due_for_mode(prog: dict, mode: str, today: date | None = None) -> list[tuple[str, dict]]:
    """Subtopics to repeat, worst first (same order as progress.due_list). tools/progress.py is untouched:
    `off` serves none, `normal` is its due list, `light` re-derives 'due' from last_attempt with doubled intervals."""
    today = today or date.today()
    if mode == "off":
        return []
    if mode != "light":
        return P.due_list(prog)
    items = []
    for k, v in prog["subtopics"].items():
        if not v.get("last_attempt") or v["level"] not in P.INTERVAL_DAYS:
            continue
        if date.fromisoformat(v["last_attempt"]) + timedelta(days=light_interval_days(v["level"])) <= today:
            items.append((k, v))
    return sorted(items, key=lambda kv: (P.LEVEL_ORDER[kv[1]["level"]], -kv[1]["weight"], kv[1]["recent_accuracy"] or 0))


def questions_for(required: int | None, mode: str, budget: int | None) -> int:
    """How many repetition questions one subtopic gets, given mode and what is left of the session cap (None = no cap)."""
    n = max(1, required or 1)
    if mode == "light":
        n = min(n, LIGHT_MAX_QUESTIONS)
    return n if budget is None else max(0, min(n, budget))


def snoozed_ids(conn, student_id: int, today: date | None = None) -> set[str]:
    today = (today or date.today()).isoformat()
    return {r[0] for r in conn.execute("SELECT subtopic_id FROM repetition_snooze WHERE student_id = ? AND until > ?",
                                       (student_id, today))}


def effective_due(conn, student, prog: dict, today: date | None = None) -> list[tuple[str, dict]]:
    due = due_for_mode(prog, repetition_settings(student)["repetition_mode"], today)
    snoozed = snoozed_ids(conn, student["id"], today)
    return [(k, v) for k, v in due if k not in snoozed]


def snooze_list(conn, student_id: int, today: date | None = None) -> list[dict]:
    today = (today or date.today()).isoformat()
    return [dict(r) for r in conn.execute(
        """SELECT z.subtopic_id, s.title, z.until FROM repetition_snooze z LEFT JOIN subtopics s ON s.id = z.subtopic_id
           WHERE z.student_id = ? AND z.until > ? ORDER BY z.until, z.subtopic_id""", (student_id, today))]


def snooze_subtopic(conn, student, subtopic_id: str, days: int, today: date | None = None) -> dict:
    """Do not serve this subtopic as a repetition for `days` days (1 = skip today) and drop its not-yet-answered
    repetition items from the active session. Answers are never touched."""
    if conn.execute("SELECT 1 FROM subtopics WHERE id = ?", (subtopic_id,)).fetchone() is None:
        raise KeyError(f"subtopic '{subtopic_id}' not found")
    if not isinstance(days, int) or not 1 <= days <= MAX_SNOOZE_DAYS:
        raise ValueError(f"days must be 1..{MAX_SNOOZE_DAYS}")
    until = ((today or date.today()) + timedelta(days=days)).isoformat()
    skipped = 0
    with conn:
        conn.execute("""INSERT INTO repetition_snooze (student_id, subtopic_id, until, created_at) VALUES (?,?,?,?)
                        ON CONFLICT(student_id, subtopic_id) DO UPDATE SET until = excluded.until, created_at = excluded.created_at""",
                     (student["id"], subtopic_id, until, now()))
        sess = active_session(conn, student["id"])
        if sess:
            skipped = conn.execute(
                """UPDATE session_items SET status = 'skipped' WHERE session_id = ? AND status = 'todo' AND origin = 'repetition'
                   AND ((kind = 'repetition_intro' AND ref_id = ?)
                     OR (kind = 'question' AND ref_id IN (SELECT id FROM questions WHERE subtopic_id = ?)))""",
                (sess["id"], subtopic_id, subtopic_id)).rowcount
    return {"subtopic_id": subtopic_id, "until": until, "skipped_items": skipped}


def unsnooze_subtopic(conn, student, subtopic_id: str) -> None:
    with conn:
        conn.execute("DELETE FROM repetition_snooze WHERE student_id = ? AND subtopic_id = ?", (student["id"], subtopic_id))


# ---------------------------------------------------------------- helpers

def meta(conn):
    return conn.execute("SELECT * FROM content_meta WHERE id = 1").fetchone()


def plan_day_for(conn, student) -> int:
    m = meta(conn)
    period = m["period_days"] if m else 7
    elapsed = (date.today() - date.fromisoformat(student["start_date"])).days + 1
    return max(1, min(elapsed, period))


def active_session(conn, student_id: int):
    return conn.execute("SELECT * FROM sessions WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1",
                        (student_id,)).fetchone()


def submitted_exams(conn, student_id: int) -> set[str]:
    return {r[0] for r in conn.execute(
        "SELECT exam_id FROM exam_attempts WHERE student_id = ? AND submitted_at IS NOT NULL", (student_id,))}


def recent_question_ids(conn, student_id: int, session_number: int) -> set[str]:
    return {r[0] for r in conn.execute(
        """SELECT a.question_id FROM answers a JOIN sessions s ON s.id = a.session_id
           WHERE a.student_id = ? AND s.number > ?""", (student_id, session_number - 1 - REUSE_AFTER_SESSIONS))}


def pick_questions(conn, student_id: int, subtopic_id: str, n: int, level: str, exclude: set[str]) -> list[str]:
    order = "q.difficulty ASC" if level == "struggling" else "(q.difficulty = 1) ASC, q.difficulty ASC"
    rows = conn.execute(
        f"""SELECT q.id, (SELECT COUNT(*) FROM answers a WHERE a.student_id = ? AND a.question_id = q.id) AS seen,
                   (SELECT MAX(a.answered_at) FROM answers a WHERE a.student_id = ? AND a.question_id = q.id) AS last_seen
            FROM questions q LEFT JOIN exams e ON e.id = q.exam_id
            WHERE q.subtopic_id = ? AND q.retired = 0 AND (q.exam_id IS NULL OR e.kind IN ('quiz', 'remedial'))
            ORDER BY {order}, seen ASC, q.ord ASC""", (student_id, student_id, subtopic_id)).fetchall()
    fresh = [r["id"] for r in rows if r["id"] not in exclude]
    picked = fresh[:n]
    if len(picked) < n:     # not enough unused questions: reuse the least recently answered ones
        reuse = sorted((r for r in rows if r["id"] not in picked), key=lambda r: r["last_seen"] or "")
        picked += [r["id"] for r in reuse][: n - len(picked)]
    return picked


def lesson_row(conn, lesson_id: str):
    return conn.execute("SELECT * FROM lessons WHERE id = ?", (lesson_id,)).fetchone()


def next_lesson(conn, plan_day: int, completed: set[str], ahead: bool) -> str | None:
    for d in conn.execute("SELECT * FROM plan_days ORDER BY day"):
        if d["day"] > plan_day and not ahead:
            break
        for lid in json.loads(d["lessons"]):
            l = lesson_row(conn, lid)
            if lid not in completed and l is not None and not l["retired"]:
                return lid
    return None


def due_exam(conn, plan_day: int, completed: set[str], submitted: set[str], ahead: bool) -> str | None:
    """First review/final exam scheduled up to today whose preceding lessons are all completed."""
    required: set[str] = set()
    for d in conn.execute("SELECT * FROM plan_days ORDER BY day"):
        if d["day"] > plan_day and not ahead:
            break
        if d["exam_id"] and d["exam_id"] not in submitted:
            e = conn.execute("SELECT retired FROM exams WHERE id = ?", (d["exam_id"],)).fetchone()
            if e and not e["retired"] and required <= completed:
                return d["exam_id"]
            return None
        required |= set(json.loads(d["lessons"]))
    return None


def lesson_items(conn, lesson_id: str, origin: str) -> list[tuple[str, str, str]]:
    l = lesson_row(conn, lesson_id)
    items = []
    for idx, ch in enumerate(json.loads(l["chunks"])):
        items.append(("lesson_chunk", f"{lesson_id}#{idx}", origin))
        for qid in ch["questions"]:
            q = conn.execute("SELECT retired FROM questions WHERE id = ?", (qid,)).fetchone()
            if q and not q["retired"]:
                items.append(("question", qid, origin))
    return items


# ---------------------------------------------------------------- start / resume

def start_or_resume(conn, topic: Topic, student, ahead: bool = False):
    s = active_session(conn, student["id"])
    if s:
        return s, True
    prog = pb.progress(topic, student["slug"])
    number = (conn.execute("SELECT MAX(number) FROM sessions WHERE student_id = ?", (student["id"],)).fetchone()[0] or 0) + 1
    day = plan_day_for(conn, student)
    snapshot = {k: {"level": v["level"], "recent": v["recent_accuracy"]} for k, v in prog["subtopics"].items()}
    with conn:
        sid = conn.execute(
            "INSERT INTO sessions (student_id, number, plan_day, started_at, start_snapshot) VALUES (?,?,?,?,?)",
            (student["id"], number, day, now(), json.dumps(snapshot))).lastrowid
        items = build_items(conn, student, number, day, prog, ahead)
        conn.executemany("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                         [(sid, i + 1, k, r, o) for i, (k, r, o) in enumerate(items)])
    return conn.execute("SELECT * FROM sessions WHERE id = ?", (sid,)).fetchone(), False


def build_items(conn, student, number: int, plan_day: int, prog: dict, ahead: bool) -> list[tuple[str, str, str]]:
    items: list[tuple[str, str, str]] = []
    for n in conn.execute("SELECT id FROM tutor_notes WHERE student_id = ? AND seen_at IS NULL ORDER BY id", (student["id"],)):
        items.append(("tutor_note", str(n["id"]), "tutor"))

    recent = recent_question_ids(conn, student["id"], number)
    used: set[str] = set()
    cfg = repetition_settings(student)
    cap = cfg["session_repetition_cap"]
    budget = cap if cap > 0 else None                   # repetition questions still allowed in this session
    for sub_id, v in effective_due(conn, student, prog):
        if budget is not None and budget <= 0:
            break
        st = conn.execute("SELECT retired FROM subtopics WHERE id = ?", (sub_id,)).fetchone()
        if not st or st["retired"]:
            continue
        n = questions_for(v["repetitions_required"], cfg["repetition_mode"], budget)
        qs = pick_questions(conn, student["id"], sub_id, n, v["level"], recent | used)
        if not qs:
            continue
        used |= set(qs)
        if budget is not None:
            budget -= len(qs)
        items.append(("repetition_intro", sub_id, "repetition"))
        items += [("question", q, "repetition") for q in qs]

    struggling = sum(1 for v in prog["subtopics"].values() if v["level"] == "struggling")
    completed = set(prog.get("lessons_completed", []))
    submitted = submitted_exams(conn, student["id"])
    if struggling <= MAX_STRUGGLING_FOR_NEW or not cfg["block_new_when_struggling"]:
        lid = next_lesson(conn, plan_day, completed, ahead)
        if lid:
            items += [it for it in lesson_items(conn, lid, "plan") if not (it[0] == "question" and it[1] in used)]
            quiz = conn.execute("SELECT id FROM exams WHERE kind = 'quiz' AND lesson_id = ? AND retired = 0", (lid,)).fetchone()
            if quiz and quiz["id"] not in submitted:
                items.append(("exam", quiz["id"], "plan"))
        else:
            eid = due_exam(conn, plan_day, completed, submitted, ahead)
            if eid:
                items.append(("exam", eid, "plan"))
    return items


# ---------------------------------------------------------------- item rendering

def public_question(conn, q) -> dict:
    """Everything the browser may see BEFORE answering — never answer_key, accept, grading_notes or hint text."""
    sub = conn.execute("SELECT title FROM subtopics WHERE id = ?", (q["subtopic_id"],)).fetchone()
    return {
        "id": q["id"], "type": q["type"], "difficulty": q["difficulty"], "prompt_html": md_to_html(q["prompt_md"]),
        "options": [{"key": o["key"], "html": md_to_html(o["text"])} for o in json.loads(q["options"])],
        "subtopic_id": q["subtopic_id"], "subtopic_title": sub["title"] if sub else q["subtopic_id"],
        "has_hint": bool(q["hint"]),
        "language": q["language"] or None, "starter": q["starter"], "has_expected": bool(q["expected"]),
    }


def revealed(q) -> dict:
    """Shown only AFTER the answer (or the whole exam) is submitted."""
    key = q["answer_key"]
    if q["type"] == "mcq":
        letter = key.strip()[:1].upper()
        opt = next((o["text"] for o in json.loads(q["options"]) if o["key"] == letter), "")
        if opt and opt not in key:
            key = f"{key} — {opt}"
    return {"answer_html": md_to_html(key), "explanation_html": md_to_html(q["grading_notes"]),
            "expected_output": q["expected"] or None, "solution_code": q["solution"] or None}


def attach_run(conn, answer_id: int, q, response: str) -> dict | None:
    """For code questions, compile & run the submitted code and keep the result for topic-teacher."""
    if not q["language"] or not runner.ENABLED or not (response or "").strip():
        return None
    result = runner.run_code(q["language"], response)
    if q["expected"] and result["status"] in ("ok", "runtime_error"):
        result["matches_expected"] = runner.outputs_match(result["stdout"], q["expected"])
    with conn:
        conn.execute("UPDATE answers SET run_result = ? WHERE id = ?", (json.dumps(result, ensure_ascii=False), answer_id))
    return result


def session_progress(conn, session_id: int) -> dict:
    r = conn.execute("SELECT COUNT(*) AS total, SUM(status != 'todo') AS done FROM session_items WHERE session_id = ?",
                     (session_id,)).fetchone()
    return {"total": r["total"], "done": r["done"] or 0}


def render_item(conn, topic: Topic, session, item) -> dict:
    base = {"item_id": item["id"], "kind": item["kind"], "origin": item["origin"], "progress": session_progress(conn, session["id"])}
    kind, ref = item["kind"], item["ref_id"]
    if kind == "tutor_note":
        n = conn.execute("SELECT * FROM tutor_notes WHERE id = ?", (int(ref),)).fetchone()
        return {**base, "html": md_to_html(n["body_md"]), "subtopic_id": n["subtopic_id"], "created_at": n["created_at"]}
    if kind == "repetition_intro":
        sub = conn.execute("SELECT * FROM subtopics WHERE id = ?", (ref,)).fetchone()
        st = pb.progress(topic, conn.execute("SELECT slug FROM students WHERE id = ?", (session["student_id"],)).fetchone()["slug"])
        v = st["subtopics"].get(ref, {})
        lesson = conn.execute(
            "SELECT * FROM lessons WHERE retired = 0 AND EXISTS (SELECT 1 FROM json_each(lessons.subtopics) WHERE value = ?) "
            "ORDER BY is_remedial DESC, id LIMIT 1" if v.get("level") == "struggling" else
            "SELECT * FROM lessons WHERE retired = 0 AND EXISTS (SELECT 1 FROM json_each(lessons.subtopics) WHERE value = ?) "
            "ORDER BY is_remedial ASC, id LIMIT 1", (ref,)).fetchone()
        return {**base, "subtopic_id": ref, "title": sub["title"], "level": v.get("level"),
                "recent_accuracy": v.get("recent_accuracy"), "questions": v.get("repetitions_required"),
                "lesson_title": lesson["title"] if lesson else None, "html": lesson["summary_html"] if lesson else "",
                "can_snooze": item["origin"] == "repetition", "snooze_days": [1, 3, 7]}
    if kind == "lesson_chunk":
        lid, idx = ref.split("#")
        l = lesson_row(conn, lid)
        chunks = json.loads(l["chunks"])
        ch = chunks[int(idx)]
        return {**base, "lesson_id": lid, "lesson_title": l["title"], "is_remedial": bool(l["is_remedial"]),
                "index": int(idx) + 1, "total": len(chunks), "title": ch["title"], "html": ch["html"]}
    if kind == "question":
        q = conn.execute("SELECT * FROM questions WHERE id = ?", (ref,)).fetchone()
        return {**base, "question": public_question(conn, q)}
    if kind == "exam":
        e = conn.execute("SELECT * FROM exams WHERE id = ?", (ref,)).fetchone()
        count = conn.execute("SELECT COUNT(*) FROM questions WHERE exam_id = ? AND retired = 0", (ref,)).fetchone()[0]
        att = conn.execute("SELECT id FROM exam_attempts WHERE student_id = ? AND exam_id = ? AND submitted_at IS NULL",
                           (session["student_id"], ref)).fetchone()
        return {**base, "exam": {"id": e["id"], "title": e["title"], "kind": e["kind"], "count": count},
                "attempt_id": att["id"] if att else None}
    raise ValueError(kind)


def next_item(conn, topic: Topic, session) -> dict:
    item = conn.execute("SELECT * FROM session_items WHERE session_id = ? AND status = 'todo' ORDER BY seq LIMIT 1",
                        (session["id"],)).fetchone()
    if item is None:
        return {"kind": "done", "progress": session_progress(conn, session["id"]), "session_status": session["status"]}
    return render_item(conn, topic, session, item)


def get_item(conn, session_id: int, item_id: int):
    item = conn.execute("SELECT * FROM session_items WHERE id = ? AND session_id = ?", (item_id, session_id)).fetchone()
    if item is None:
        raise KeyError("item not found in this session")
    return item


def complete_item(conn, session_id: int, item_id: int) -> None:
    item = get_item(conn, session_id, item_id)
    if item["kind"] in ("question", "exam"):
        raise ValueError("questions and exams are completed by answering / submitting")
    with conn:
        conn.execute("UPDATE session_items SET status = 'done' WHERE id = ?", (item_id,))
        if item["kind"] == "tutor_note":
            conn.execute("UPDATE tutor_notes SET seen_at = ? WHERE id = ? AND seen_at IS NULL", (now(), int(item["ref_id"])))


# ---------------------------------------------------------------- answering

def answer_item(conn, topic: Topic, session, student, item_id: int, response: str) -> dict:
    item = get_item(conn, session["id"], item_id)
    if item["kind"] != "question":
        raise ValueError("item is not a question")
    if item["status"] != "todo":
        raise ValueError("question already answered")
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (item["ref_id"],)).fetchone()
    a = pb.record_answer(conn, topic, student, session["id"], q, response)
    run_result = attach_run(conn, a["id"], q, response)
    with conn:
        conn.execute("UPDATE session_items SET status = 'done' WHERE id = ?", (item_id,))
    reteach = False
    if a["score"] == 0 and repetition_settings(student)["repetition_mode"] != "off":
        reteach = maybe_insert_remedial(conn, session, student, q, item)
    return {"answer_id": a["id"], "status": "graded" if a["score"] is not None else "pending",
            "score": a["score"], "feedback": a["feedback"], "hint_used": bool(a["hint_used"]),
            "reteach": reteach, "run_result": run_result, **revealed(q),
            "self_grade": a["score"] is None and pb.is_self_teaching(student)}


def maybe_insert_remedial(conn, session, student, q, item) -> bool:
    """Two consecutive 0 scores on a subtopic in this session → insert re-teaching + an easier question (once)."""
    last = conn.execute(
        """SELECT score FROM answers WHERE session_id = ? AND subtopic_id = ? AND exam_attempt_id IS NULL AND score IS NOT NULL
           ORDER BY id DESC LIMIT 2""", (session["id"], q["subtopic_id"])).fetchall()
    if len(last) < 2 or any(r["score"] != 0 for r in last):
        return False
    already = conn.execute("SELECT 1 FROM session_items WHERE session_id = ? AND origin = 'remedial' AND ref_id LIKE ?",
                           (session["id"], f"%{q['subtopic_id']}%")).fetchone()
    if already:
        return False
    remedial = conn.execute(
        """SELECT id FROM lessons WHERE is_remedial = 1 AND retired = 0
           AND EXISTS (SELECT 1 FROM json_each(lessons.subtopics) WHERE value = ?) ORDER BY id LIMIT 1""",
        (q["subtopic_id"],)).fetchone()
    new_items = [("repetition_intro", q["subtopic_id"], "remedial")]
    if remedial:
        new_items += [it for it in lesson_items(conn, remedial["id"], "remedial") if it[0] == "lesson_chunk"]
    answered = {r[0] for r in conn.execute("SELECT question_id FROM answers WHERE session_id = ?", (session["id"],))}
    queued = {r[0] for r in conn.execute("SELECT ref_id FROM session_items WHERE session_id = ? AND kind = 'question'", (session["id"],))}
    easier = pick_questions(conn, student["id"], q["subtopic_id"], 1, "struggling", answered | queued)
    new_items += [("question", qid, "remedial") for qid in easier]
    nxt = conn.execute("SELECT MIN(seq) FROM session_items WHERE session_id = ? AND seq > ?", (session["id"], item["seq"])).fetchone()[0]
    upper = nxt if nxt is not None else item["seq"] + 1
    step = (upper - item["seq"]) / (len(new_items) + 1)
    with conn:
        conn.executemany("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                         [(session["id"], item["seq"] + step * (i + 1), k, r, o) for i, (k, r, o) in enumerate(new_items)])
    return True


def request_hint(conn, student, session_id: int | None, qid: str) -> dict:
    q = conn.execute("SELECT hint FROM questions WHERE id = ?", (qid,)).fetchone()
    if q is None:
        raise KeyError("question not found")
    if not q["hint"]:
        return {"hint_html": "", "available": False}
    with conn:
        conn.execute("INSERT OR IGNORE INTO hint_requests (student_id, session_id, question_id, requested_at) VALUES (?,?,?,?)",
                     (student["id"], session_id, qid, now()))
    return {"hint_html": md_to_html(q["hint"]), "available": True, "note": "Using a hint caps this answer at 0.5."}


# ---------------------------------------------------------------- exams

def exam_questions(conn, exam_id: str):
    return conn.execute("SELECT * FROM questions WHERE exam_id = ? AND retired = 0 ORDER BY ord", (exam_id,)).fetchall()


def start_exam(conn, student, session_id: int | None, exam_id: str) -> dict:
    e = conn.execute("SELECT * FROM exams WHERE id = ? AND retired = 0", (exam_id,)).fetchone()
    if e is None:
        raise KeyError("exam not found")
    att = conn.execute("SELECT * FROM exam_attempts WHERE student_id = ? AND exam_id = ? AND submitted_at IS NULL",
                       (student["id"], exam_id)).fetchone()
    if att is None:
        with conn:
            aid = conn.execute("INSERT INTO exam_attempts (student_id, exam_id, session_id, started_at) VALUES (?,?,?,?)",
                               (student["id"], exam_id, session_id, now())).lastrowid
        att = conn.execute("SELECT * FROM exam_attempts WHERE id = ?", (aid,)).fetchone()
    saved = {r["question_id"]: r["response"] for r in
             conn.execute("SELECT question_id, response FROM answers WHERE exam_attempt_id = ?", (att["id"],))}
    return {"attempt_id": att["id"], "exam": {"id": e["id"], "title": e["title"], "kind": e["kind"]},
            "questions": [public_question(conn, q) for q in exam_questions(conn, exam_id)], "saved": saved}


def get_attempt(conn, attempt_id: int):
    att = conn.execute("SELECT * FROM exam_attempts WHERE id = ?", (attempt_id,)).fetchone()
    if att is None:
        raise KeyError("attempt not found")
    return att


def save_exam_answer(conn, attempt_id: int, qid: str, response: str) -> None:
    att = get_attempt(conn, attempt_id)
    if att["submitted_at"]:
        raise ValueError("exam already submitted")
    q = conn.execute("SELECT * FROM questions WHERE id = ? AND exam_id = ? AND retired = 0", (qid, att["exam_id"])).fetchone()
    if q is None:
        raise KeyError("question is not part of this exam")
    pb.save_answer(conn, att["student_id"], att["session_id"], q, response, exam_attempt_id=attempt_id)


def submit_exam(conn, topic: Topic, attempt_id: int, responses: dict[str, str] | None = None) -> dict:
    att = get_attempt(conn, attempt_id)
    if att["submitted_at"]:
        return exam_results(conn, attempt_id)
    for qid, resp in (responses or {}).items():
        save_exam_answer(conn, attempt_id, qid, resp)
    for q in exam_questions(conn, att["exam_id"]):
        row = conn.execute("SELECT id FROM answers WHERE exam_attempt_id = ? AND question_id = ?", (attempt_id, q["id"])).fetchone()
        aid = row["id"] if row else pb.save_answer(conn, att["student_id"], att["session_id"], q, "", exam_attempt_id=attempt_id)
        pb.grade_answer(conn, topic, aid, mirror_now=False)
        resp = conn.execute("SELECT response FROM answers WHERE id = ?", (aid,)).fetchone()[0]
        attach_run(conn, aid, q, resp)
    with conn:
        conn.execute("UPDATE exam_attempts SET submitted_at = ? WHERE id = ?", (now(), attempt_id))
        pb.recompute_attempt(conn, attempt_id)
        conn.execute("UPDATE session_items SET status = 'done' WHERE kind = 'exam' AND ref_id = ? AND status = 'todo' "
                     "AND session_id IN (SELECT id FROM sessions WHERE student_id = ?)", (att["exam_id"], att["student_id"]))
    slug = conn.execute("SELECT slug FROM students WHERE id = ?", (att["student_id"],)).fetchone()["slug"]
    pb.mirror(conn, topic, slug)
    return exam_results(conn, attempt_id)


def exam_results(conn, attempt_id: int) -> dict:
    att = get_attempt(conn, attempt_id)
    if not att["submitted_at"]:
        raise ValueError("exam not submitted yet")
    e = conn.execute("SELECT * FROM exams WHERE id = ?", (att["exam_id"],)).fetchone()
    items, by_sub = [], {}
    for a in conn.execute("""SELECT a.*, q.prompt_md, q.answer_key, q.grading_notes, q.type, q.options, q.expected,
                                    q.solution, q.language, q.subtopic_id AS sub
                             FROM answers a JOIN questions q ON q.id = a.question_id
                             WHERE a.exam_attempt_id = ? ORDER BY q.ord""", (attempt_id,)):
        items.append({"answer_id": a["id"], "question_id": a["question_id"], "subtopic_id": a["sub"], "prompt_html": md_to_html(a["prompt_md"]),
                      "response": a["response"], "language": a["language"] or None,
                      "score": a["score"], "status": "graded" if a["score"] is not None else "pending",
                      "feedback": a["feedback"], "run_result": json.loads(a["run_result"]) if a["run_result"] else None,
                      **revealed(a)})
        s = by_sub.setdefault(a["sub"], {"questions": 0, "points": 0.0, "pending": 0})
        s["questions"] += 1
        if a["score"] is None:
            s["pending"] += 1
        else:
            s["points"] += a["score"]
    student = conn.execute("SELECT * FROM students WHERE id = ?", (att["student_id"],)).fetchone()
    return {"attempt_id": attempt_id, "exam": {"id": e["id"], "title": e["title"], "kind": e["kind"]},
            "score": att["score"], "passed": None if att["score"] is None else att["score"] >= 0.7,
            "pending": sum(1 for i in items if i["status"] == "pending"), "by_subtopic": by_sub, "items": items,
            "self_grade": pb.is_self_teaching(student) and att["event_id"] is None}


# ---------------------------------------------------------------- finish

def finish_session(conn, topic: Topic, session, student) -> dict:
    if session["status"] == "finished":
        return {"session": session["number"], "already_finished": True}
    with conn:
        conn.execute("UPDATE session_items SET status = 'skipped' WHERE session_id = ? AND status = 'todo'", (session["id"],))
        conn.execute("UPDATE sessions SET status = 'finished', ended_at = ? WHERE id = ?", (now(), session["id"]))
    chunk_rows = conn.execute("SELECT ref_id, status FROM session_items WHERE session_id = ? AND kind = 'lesson_chunk' AND origin = 'plan'",
                              (session["id"],)).fetchall()
    lessons: dict[str, list[str]] = {}
    for r in chunk_rows:
        lessons.setdefault(r["ref_id"].split("#")[0], []).append(r["status"])
    completed = [lid for lid, st in lessons.items() if all(s == "done" for s in st)]
    for lid in completed:
        pb.mark_lesson_done(topic, student["slug"], lid)
    prog = pb.mirror(conn, topic, student["slug"])
    path = write_session_file(conn, topic, session, student, prog, lessons, completed)
    return {"session": session["number"], "lessons_completed": completed, "file": str(path),
            "summary": prog["summary"]}


def write_session_file(conn, topic: Topic, session, student, prog: dict, lessons: dict, completed: list[str]):
    sd = topic.student_dir(student["slug"])
    (sd / "sessions").mkdir(parents=True, exist_ok=True)
    day = (session["started_at"] or now())[:10]
    path = sd / "sessions" / f"{day}-s{session['number']:02d}.md"
    answers = conn.execute(
        """SELECT a.*, e.id AS exam FROM answers a LEFT JOIN exam_attempts ea ON ea.id = a.exam_attempt_id
           LEFT JOIN exams e ON e.id = ea.exam_id WHERE a.session_id = ? ORDER BY a.id""", (session["id"],)).fetchall()
    reps: dict[str, int] = {}
    for r in conn.execute("SELECT i.ref_id, q.subtopic_id FROM session_items i JOIN questions q ON q.id = i.ref_id "
                          "WHERE i.session_id = ? AND i.kind = 'question' AND i.origin IN ('repetition','remedial') AND i.status = 'done'",
                          (session["id"],)):
        reps[r["subtopic_id"]] = reps.get(r["subtopic_id"], 0) + 1
    exams = conn.execute("SELECT exam_id, score FROM exam_attempts WHERE session_id = ? AND submitted_at IS NOT NULL",
                         (session["id"],)).fetchall()
    fmt = lambda x: "–" if x is None else f"{x:.2f}"
    lines = [f"# Session {session['number']:02d} — {day} (plan day {session['plan_day']})",
             f"Student: {student['name']} · Mode: Study App", "", "## Covered",
             "Repetitions: " + (", ".join(f"{k} ({v} q)" for k, v in reps.items()) or "none"),
             "New: " + (", ".join(f"{lid} ({'complete' if lid in completed else 'partial'})" for lid in lessons) or "none"),
             "Exams: " + (", ".join(f"{e['exam_id']} ({'pending' if e['score'] is None else f'{e[1]:.0%}'})" for e in exams) or "none"),
             "", "## Answers", "| Question | Subtopic | Score | Note |", "|---|---|---|---|"]
    for a in answers:
        score = "pending" if a["score"] is None else f"{a['score']:g}"
        note = (a["feedback"] or "").replace("|", "/").replace("\n", " ")[:80]
        lines.append(f"| {a['question_id']}{' (' + a['exam'] + ')' if a['exam'] else ''} | {a['subtopic_id']} | {score} | {note} |")
    snap = json.loads(session["start_snapshot"] or "{}")
    lines += ["", "## Progress change"]
    changes = []
    for sid, v in prog["subtopics"].items():
        before = snap.get(sid, {"level": "not-started", "recent": None})
        if before["level"] != v["level"] or before["recent"] != v["recent_accuracy"]:
            changes.append(f"- {sid}: {before['level']} → {v['level']} (recent {fmt(before['recent'])} → {fmt(v['recent_accuracy'])})")
    lines += changes or ["- no change"]
    due = P.due_list(prog)
    pending = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND score IS NULL", (student["id"],)).fetchone()[0]
    remed = remediation_needed(conn, student["id"], prog)
    lines += ["", "## Next session",
              "Due: " + (", ".join(f"{k} ({v['level']}, {v['repetitions_required']} q)" for k, v in due) or "nothing"),
              f"Pending tutor grading: {pending}"]
    if remed:
        lines.append("REMEDIATION_NEEDED: " + ", ".join(remed))
    lines += ["", "## Tutor observations", "_(topic-teacher: add misconceptions and decisions here)_"]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def remediation_needed(conn, student_id: int, prog: dict) -> list[str]:
    out = []
    for sid, v in prog["subtopics"].items():
        if v["level"] != "struggling":
            continue
        n = conn.execute("SELECT COUNT(DISTINCT session_id) FROM answers WHERE student_id = ? AND subtopic_id = ?",
                         (student_id, sid)).fetchone()[0]
        if n >= 2:
            out.append(sid)
    return out
