"""Desktop side of the Google Drive sharing (android-app skill §3, §8).

Works on a plain local folder: with *Google Drive for desktop* that folder is the mirrored
Drive folder, so no Google API code runs on the PC.

  publish       topic DB → courses/<slug>/study.db (student tables emptied) + manifest.json + index.json
                + courses/<slug>.study.zip (the same package as one file, for the phone's "Add a course")
  ingest_inbox  inbox/**/*.zip (the phones' "Send my progress" exports) → students/<s>/profile.json and
                students/<s>/<slug>/events-<device>.jsonl (safe unzip; the longer log per device wins)
  sync_drive    students/*/<slug>/events-*.jsonl + teacher/<slug>/grades.jsonl → topic DB and
                topics/<slug>_collection/students/<name>/answers.jsonl (dedupe by event id), then
                feedback/<s>/<slug>.feedback.zip (that student's grades + notes) for "Get teacher feedback"
  on_grade / on_note   teacher actions on the PC → teacher/<slug>/grades.jsonl / notes.jsonl

Rule: every Drive file has one writer. Students write only their own export files into inbox/;
the PC writes courses/, students/, teacher/ and feedback/ and never writes into inbox/.
No Google API is used: the folder is shared with ordinary Drive sharing (DRIVE_SHARING.md).
"""
from __future__ import annotations

import hashlib
import io
import json
import os
import re
import sqlite3
import time
import zipfile
from collections import Counter
from pathlib import Path

from . import events as ev
from . import progress_bridge as pb
from .config import Topic, slugify
from .db import connect, now

# Student-data tables emptied by `publish` (tables with a foreign key to any of these are added
# automatically, so a future student table cannot leak into a course package).
STUDENT_TABLES = ("students", "sessions", "session_items", "exam_attempts", "answers", "tutor_notes", "hint_requests")
DRIVE_CONFIG = "drive.json"


# ---------------------------------------------------------------- small file helpers

def _replace(tmp: Path, dest: Path) -> None:
    """os.replace with a few retries: Drive for desktop or an antivirus may hold the file briefly."""
    for i in range(10):
        try:
            os.replace(tmp, dest)
            return
        except PermissionError:
            if i == 9:
                raise
            time.sleep(0.2 * (i + 1))


def write_atomic(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.tmp-{os.getpid()}")
    tmp.write_bytes(data)
    _replace(tmp, path)


def write_json_atomic(path: Path, obj) -> None:
    write_atomic(path, (json.dumps(obj, indent=2, ensure_ascii=False) + "\n").encode("utf-8"))


def read_json(path: Path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


# ---------------------------------------------------------------- publish

def student_tables(conn: sqlite3.Connection) -> list[str]:
    tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")]
    out = {t for t in STUDENT_TABLES if t in tables}
    grew = True
    while grew:
        grew = False
        for t in tables:
            if t not in out and any(fk[2] in out for fk in conn.execute(f'PRAGMA foreign_key_list("{t}")')):
                out.add(t)
                grew = True
    return sorted(out)


def content_fingerprint(conn: sqlite3.Connection) -> str:
    """Hash of schema + content rows, ignoring timestamps that change without the content changing
    (content_meta.imported_at, schema_version.applied_at). Same fingerprint → same course package."""
    h = hashlib.sha256()
    for name, sql in conn.execute("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND sql IS NOT NULL "
                                  "ORDER BY type, name"):
        h.update(f"{name}\0{sql}\0".encode())
    tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
    for t in tables:
        cols = [r[1] for r in conn.execute(f'PRAGMA table_info("{t}")')
                if (t, r[1]) not in (("content_meta", "imported_at"), ("schema_version", "applied_at"))]
        rows = sorted(json.dumps(list(r), ensure_ascii=False, default=str)
                      for r in conn.execute(f'SELECT {", ".join(chr(34) + c + chr(34) for c in cols)} FROM "{t}"'))
        h.update(f"{t}\0".encode())
        for r in rows:
            h.update(r.encode("utf-8") + b"\n")
    return h.hexdigest()


def _open_ro(path: Path) -> sqlite3.Connection:
    return sqlite3.connect(path.resolve().as_uri() + "?mode=ro&immutable=1", uri=True)


def build_package(topic: Topic, dest: Path) -> None:
    """Copy the suite DB to `dest` with every student table emptied, rollback journal, VACUUMed."""
    if dest.exists():
        dest.unlink()
    src = connect(topic.db_path)            # also applies pending migrations
    dst = sqlite3.connect(dest)
    try:
        src.backup(dst)
        src.close()
        dst.execute("PRAGMA journal_mode = DELETE")     # never ship a WAL-mode file through Drive
        dst.execute("PRAGMA foreign_keys = OFF")
        for t in student_tables(dst):
            dst.execute(f'DELETE FROM "{t}"')
        dst.commit()
        dst.execute("VACUUM")
    finally:
        dst.close()


def course_title(topic: Topic, conn: sqlite3.Connection) -> str:
    from .launcher import plan_title
    m = conn.execute("SELECT topic FROM content_meta WHERE id = 1").fetchone()
    return plan_title(topic.plan) or (m[0] if m else None) or topic.slug


def publish(topic: Topic, drive: Path) -> dict:
    """Publish (or refresh) one course package. Unchanged content → nothing rewritten, same version."""
    if not topic.db_path.exists():
        raise FileNotFoundError(f"No suite for '{topic.slug}'. Run: python -m apps.studyapp import --topic {topic.slug}")
    lay = ev.Layout(Path(drive))
    cdir = lay.course_dir(topic.slug)
    cdir.mkdir(parents=True, exist_ok=True)
    pkg, man_path = lay.package(topic.slug), lay.manifest(topic.slug)
    tmp = cdir / f".study.db.tmp-{os.getpid()}"
    build_package(topic, tmp)
    try:
        c = _open_ro(tmp)
        try:
            fp = content_fingerprint(c)
            title = course_title(topic, c)
            m = c.execute("SELECT plan_hash FROM content_meta WHERE id = 1").fetchone()
            plan_hash = m[0] if m else ""
            schema_version = c.execute("SELECT MAX(version) FROM schema_version").fetchone()[0] or 0
        finally:
            c.close()

        old = read_json(man_path)
        unchanged = False
        if isinstance(old, dict) and pkg.exists() and old.get("sha256") == sha256_file(pkg):
            try:
                c = _open_ro(pkg)
                unchanged = content_fingerprint(c) == fp and old.get("title") == title
                c.close()
            except sqlite3.DatabaseError:
                unchanged = False
        if unchanged:
            manifest = old
            status = "unchanged"
        else:
            version = (int(old.get("version", 0)) if isinstance(old, dict) else 0) + 1
            sha = sha256_file(tmp)
            _replace(tmp, pkg)
            manifest = {"slug": topic.slug, "title": title, "version": version, "plan_hash": plan_hash,
                        "published_at": ev.utc_now(), "sha256": sha, "schema_version": schema_version}
            write_json_atomic(man_path, manifest)
            status = "published"
    finally:
        if tmp.exists():
            tmp.unlink()

    zip_status = write_course_zip(lay, topic.slug, manifest)

    index = read_json(lay.index, [])
    index = [e for e in index if isinstance(e, dict) and e.get("slug") != topic.slug] if isinstance(index, list) else []
    index.append({"slug": topic.slug, "title": manifest["title"], "version": manifest["version"]})
    index.sort(key=lambda e: e["slug"])
    if read_json(lay.index) != index:
        write_json_atomic(lay.index, index)
    return {"status": status, **manifest, "path": str(pkg), "study_zip": str(lay.course_zip(topic.slug)),
            "study_zip_status": zip_status}


# ---------------------------------------------------------------- zip helpers

ZIP_DATE = (2020, 1, 1, 0, 0, 0)        # fixed entry dates: same content → same zip bytes


def make_zip(entries: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in entries.items():
            info = zipfile.ZipInfo(name, ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, data)
    return buf.getvalue()


def zip_member_json(path: Path, member: str):
    """A small JSON member of an existing zip we wrote (None if missing/unreadable)."""
    try:
        with zipfile.ZipFile(path) as z:
            info = z.getinfo(member)
            if info.file_size > 1 << 20:
                return None
            return json.loads(z.read(info).decode("utf-8"))
    except (OSError, KeyError, ValueError, zipfile.BadZipFile):
        return None


def write_course_zip(lay: ev.Layout, slug: str, manifest: dict) -> str:
    """courses/<slug>.study.zip = manifest.json + study.db: the single file a student picks on the
    phone ("Add a course"). Rewritten only when the package changed (or the zip is missing/stale)."""
    dest = lay.course_zip(slug)
    old = zip_member_json(dest, "manifest.json") if dest.exists() else None
    if old == manifest:
        return "unchanged"
    data = make_zip({"manifest.json": (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8"),
                     "study.db": lay.package(slug).read_bytes()})
    write_atomic(dest, data)
    return "written"


# ---------------------------------------------------------------- remembered Drive folder

def config_path(topic: Topic) -> Path:
    return topic.suite / DRIVE_CONFIG


def remember_drive(topic: Topic, drive: Path, counts: dict | None = None) -> None:
    cfg = read_json(config_path(topic), {}) or {}
    cfg.update({"drive": str(Path(drive).resolve()), "last_sync": now()})
    if counts is not None:
        cfg["last_counts"] = counts
    write_json_atomic(config_path(topic), cfg)


def drive_for(topic: Topic) -> Path | None:
    cfg = read_json(config_path(topic))
    if isinstance(cfg, dict) and cfg.get("drive") and Path(cfg["drive"]).is_dir():
        return Path(cfg["drive"])
    return None


# ---------------------------------------------------------------- inbox: the phones' progress exports

MAX_ZIP_BYTES = 50 << 20          # an export of a whole course year is well under 1 MB
MAX_ENTRY_BYTES = 20 << 20
MAX_TOTAL_BYTES = 100 << 20
MAX_ENTRIES = 2000
NAME_RE = r"[a-z0-9][a-z0-9-]{0,79}"
DEVICE_RE = r"[A-Za-z0-9][A-Za-z0-9_-]{0,79}"
PROFILE_ENTRY = re.compile(rf"students/({NAME_RE})/profile\.json")
EVENTS_ENTRY = re.compile(rf"students/({NAME_RE})/({NAME_RE})/events-({DEVICE_RE})\.jsonl")
PROGRESS_ZIP = re.compile(r".*\.progress( \(\d+\))?\.zip|study-progress-.*\.zip", re.I)


class InboxError(ValueError):
    pass


def _safe_name(name: str) -> str:
    """The entry name as a relative POSIX path, or InboxError for anything that could escape."""
    n = name.replace("\\", "/")
    parts = n.rstrip("/").split("/")
    if (not n or n.startswith("/") or ":" in n or any(p in ("", ".", "..") for p in parts)
            or any(ord(c) < 32 for c in n)):
        raise InboxError(f"unsafe path in zip: {name!r}")
    return n


def read_export(path: Path) -> dict[str, bytes]:
    """Unzip one progress export safely: only students/<s>/profile.json and
    students/<s>/<course>/events-<device>.jsonl are kept; any unsafe path rejects the whole zip;
    entry count and sizes are limited (sizes checked on the real data, not the zip header)."""
    if path.stat().st_size > MAX_ZIP_BYTES:
        raise InboxError(f"too large ({path.stat().st_size >> 20} MB)")
    try:
        z = zipfile.ZipFile(path)
    except (zipfile.BadZipFile, OSError) as e:
        raise InboxError(f"not a readable zip ({e})") from None
    out: dict[str, bytes] = {}
    total = 0
    with z:
        infos = z.infolist()
        if len(infos) > MAX_ENTRIES:
            raise InboxError(f"too many entries ({len(infos)})")
        names = [_safe_name(i.filename) for i in infos]       # any unsafe name → reject everything
        for info, name in zip(infos, names):
            if name.endswith("/") or not (PROFILE_ENTRY.fullmatch(name) or EVENTS_ENTRY.fullmatch(name)):
                continue
            with z.open(info) as f:
                data = f.read(MAX_ENTRY_BYTES + 1)
            if len(data) > MAX_ENTRY_BYTES:
                raise InboxError(f"{name}: entry too large")
            total += len(data)
            if total > MAX_TOTAL_BYTES:
                raise InboxError("too much data")
            out[name] = data
    if not any(EVENTS_ENTRY.fullmatch(n) for n in out):
        raise InboxError("no events-<device>.jsonl inside (is this a Study App progress export?)")
    return out


def _merge_device_file(dest: Path, data: bytes, student: str, course: str, device: str) -> tuple[str, int]:
    """Place one device log. An export holds the device's whole log, so the longer one wins;
    if the two diverged (should not happen), the union is kept. Returns (status, events)."""
    new = [e for e in ev.parse_jsonl(data, dest.name).events
           if e["student"] == student and e["course"] == course and e["device"] == device]
    if not new:
        return "empty", 0
    new_text = "".join(json.dumps({k: e[k] for k in ev.ENVELOPE}, ensure_ascii=False) + "\n" for e in new)
    if not dest.exists():
        write_atomic(dest, new_text.encode("utf-8"))
        return "new", len(new)
    old = ev.read_jsonl(dest).events
    old_ids, new_ids = {e["id"] for e in old}, {e["id"] for e in new}
    if new_ids <= old_ids:
        return "unchanged" if new_ids == old_ids else "older", len(new)
    if old_ids <= new_ids:
        write_atomic(dest, new_text.encode("utf-8"))
        return "updated", len(new)
    union = old + [e for e in new if e["id"] not in old_ids]
    union.sort(key=lambda e: (e["seq"], e["ts"]))
    write_atomic(dest, "".join(json.dumps({k: e[k] for k in ev.ENVELOPE}, ensure_ascii=False) + "\n"
                               for e in union).encode("utf-8"))
    return "merged", len(union)


def ingest_export(lay: ev.Layout, path: Path) -> dict:
    """One progress export → students/…. Returns a report row (status imported|unchanged|rejected)."""
    row = {"file": str(path), "status": "rejected", "reason": "", "students": [], "logs": Counter(), "events": 0}
    try:
        entries = read_export(path)
    except InboxError as e:
        row["reason"] = str(e)
        return row
    changed = False
    for name, data in sorted(entries.items()):
        m = EVENTS_ENTRY.fullmatch(name)
        if m:
            student, course, device = m.groups()
            st, n = _merge_device_file(lay.events_file(student, course, device), data, student, course, device)
            row["logs"][st] += 1
            row["events"] += n
            changed |= st in ("new", "updated", "merged")
            if student not in row["students"]:
                row["students"].append(student)
            continue
        student = PROFILE_ENTRY.fullmatch(name).group(1)
        try:
            prof = json.loads(data.decode("utf-8"))
        except ValueError:
            continue
        if not isinstance(prof, dict) or prof.get("slug") not in (None, student):
            continue
        name_ = " ".join(str(prof.get("name") or student).split())[:80]
        old = read_json(lay.profile(student), {}) or {}
        if not lay.profile(student).exists() or old.get("name") != name_:
            write_json_atomic(lay.profile(student), {"name": name_, "slug": student,
                                                     "created_at": old.get("created_at") or prof.get("created_at") or ev.utc_now()})
            changed = True
    row["status"] = "imported" if changed else "unchanged"
    row["logs"] = dict(row["logs"])
    return row


def inbox_files(lay: ev.Layout, extra_dirs: list[Path] = ()) -> list[Path]:
    """Every *.zip under <drive>/inbox (any depth, e.g. one subfolder per student), plus progress
    exports (*.progress.zip, study-progress-*.zip) directly inside each extra folder (e.g. Downloads)."""
    found: list[Path] = []
    if lay.inbox.is_dir():
        found += [p for p in lay.inbox.rglob("*") if p.is_file() and p.suffix.lower() == ".zip" and not p.name.startswith(".")]
    for d in extra_dirs:
        d = Path(d)
        if not d.is_dir():
            raise FileNotFoundError(f"Inbox folder not found: {d}")
        found += [p for p in d.iterdir() if p.is_file() and PROGRESS_ZIP.fullmatch(p.name)]
    seen, out = set(), []
    for p in sorted(found, key=lambda p: (p.stat().st_mtime, str(p))):     # oldest first
        if p.resolve() not in seen:
            seen.add(p.resolve())
            out.append(p)
    return out


def ingest_inbox(drive: Path, extra_dirs: list[Path] = ()) -> list[dict]:
    """Import every progress export found. Idempotent: re-reading the same zip changes nothing,
    so exports are left where they are (the PC never writes or deletes in inbox/)."""
    lay = ev.Layout(Path(drive))
    if not lay.root.is_dir():
        raise FileNotFoundError(f"Drive folder not found: {drive}")
    return [ingest_export(lay, p) for p in inbox_files(lay, list(extra_dirs))]


# ---------------------------------------------------------------- feedback for the phones

def write_feedback(lay: ev.Layout, slug: str) -> dict[str, str]:
    """feedback/<student>/<slug>.feedback.zip per student with teacher events for this course:
    teacher/<slug>/grades.jsonl + notes.jsonl filtered to that student, and manifest.json.
    Rewritten only when the events changed. Returns {student: "written"|"unchanged"}."""
    teacher = ev.read_teacher(lay, slug)
    by_student: dict[str, list[dict]] = {}
    for e in teacher.events:
        if e["course"] == slug and e["type"] in ev.TEACHER_TYPES:
            by_student.setdefault(e["student"], []).append(e)
    out: dict[str, str] = {}
    for student, evs in sorted(by_student.items()):
        if not re.fullmatch(NAME_RE, student):
            continue
        files = {}
        for kind, path in (("grade", f"teacher/{slug}/grades.jsonl"), ("note", f"teacher/{slug}/notes.jsonl")):
            files[path] = "".join(json.dumps({k: e[k] for k in ev.ENVELOPE}, ensure_ascii=False) + "\n"
                                  for e in evs if e["type"] == kind).encode("utf-8")
        digest = hashlib.sha256(b"".join(k.encode() + b"\0" + v + b"\0" for k, v in files.items())).hexdigest()
        dest = lay.feedback_zip(student, slug)
        old = zip_member_json(dest, "manifest.json") if dest.exists() else None
        if isinstance(old, dict) and old.get("content_sha256") == digest:
            out[student] = "unchanged"
            continue
        manifest = {"kind": "study-feedback", "v": ev.V, "course": slug, "student": student,
                    "generated_at": ev.utc_now(), "grades": sum(e["type"] == "grade" for e in evs),
                    "notes": sum(e["type"] == "note" for e in evs), "content_sha256": digest}
        write_atomic(dest, make_zip({"manifest.json": (json.dumps(manifest, indent=2) + "\n").encode("utf-8"), **files}))
        out[student] = "written"
    return out


# ---------------------------------------------------------------- sync-drive

def _student_row(conn, topic: Topic, lay: ev.Layout, folder_slug: str, first_ts: str | None, counts: Counter):
    row = pb.get_student(conn, folder_slug)
    if row:
        return row
    prof = read_json(lay.profile(folder_slug), {}) or {}
    name = " ".join(str(prof.get("name") or "").split())
    if not name or slugify(name) != folder_slug:     # the folder name is the identity
        name = folder_slug
    row, created = pb.ensure_student(conn, topic, name)
    if created:
        counts["students_new"] += 1
        if first_ts:
            with conn:
                conn.execute("UPDATE students SET start_date = ? WHERE id = ?", (first_ts[:10], row["id"]))
            row = pb.get_student(conn, folder_slug)
    return row


def _session_id(conn, student_id: int, uuid: str | None, sessions: dict) -> int | None:
    if not uuid:
        return None
    if uuid not in sessions:
        r = conn.execute("SELECT id FROM sessions WHERE event_id = ?", (uuid,)).fetchone()
        sessions[uuid] = r[0] if r else None
    return sessions[uuid]


def _apply_events(conn, topic: Topic, student, log: ev.StudentLog, counts: Counter) -> None:
    sid_of: dict[str, int | None] = {}
    hints: set[tuple] = set()
    lessons: list[str] = []
    for e in log.events:
        t, d = e["type"], e["data"]
        if t == "session_start":
            if conn.execute("SELECT 1 FROM sessions WHERE event_id = ?", (e["session"],)).fetchone() or not e["session"]:
                continue
            number = d.get("number") if isinstance(d.get("number"), int) else 0
            taken = conn.execute("SELECT 1 FROM sessions WHERE student_id = ? AND number = ?", (student["id"], number)).fetchone()
            if taken or number < 1:     # two devices (or the desktop) used the same number
                number = (conn.execute("SELECT MAX(number) FROM sessions WHERE student_id = ?", (student["id"],)).fetchone()[0] or 0) + 1
            plan_day = d.get("plan_day") if isinstance(d.get("plan_day"), int) else 1
            # stored as 'finished': the desktop must never "resume" a phone session (it has no session_items)
            with conn:
                conn.execute("INSERT INTO sessions (student_id, number, plan_day, started_at, status, event_id) "
                             "VALUES (?,?,?,?, 'finished', ?)", (student["id"], number, plan_day, e["ts"], e["session"]))
            sid_of.pop(e["session"], None)
            counts["sessions_new"] += 1
        elif t == "session_finish":
            sid = _session_id(conn, student["id"], e["session"], sid_of)
            if sid:
                with conn:
                    conn.execute("UPDATE sessions SET ended_at = ? WHERE id = ? AND ended_at IS NULL", (e["ts"], sid))
        elif t == "hint":
            hints.add((e["session"], d["question_id"]))
            sid = _session_id(conn, student["id"], e["session"], sid_of)
            with conn:
                cur = conn.execute("INSERT OR IGNORE INTO hint_requests (student_id, session_id, question_id, requested_at) "
                                   "VALUES (?,?,?,?)", (student["id"], sid, d["question_id"], e["ts"]))
            counts["hints_new"] += cur.rowcount
        elif t == "lesson_done":
            lessons.append(str(d["lesson"]))
        elif t == "run":
            counts["runs"] += 1
        elif t == "answer":
            _apply_answer(conn, topic, student, e, sid_of, hints, counts)
        elif t == "exam_submit":
            _apply_exam(conn, student, e, sid_of, counts)
    done = set(pb.progress(topic, student["slug"]).get("lessons_completed", []))
    for lid in dict.fromkeys(lessons):
        if lid not in done:
            pb.mark_lesson_done(topic, student["slug"], lid)
            counts["lessons_new"] += 1


def _apply_answer(conn, topic: Topic, student, e: dict, sid_of: dict, hints: set, counts: Counter) -> None:
    d = e["data"]
    row = conn.execute("SELECT * FROM answers WHERE event_id = ?", (e["id"],)).fetchone()
    if row is None:
        q = conn.execute("SELECT id, subtopic_id FROM questions WHERE id = ?", (d["question_id"],)).fetchone()
        if q is None:
            counts["unknown_questions"] += 1
            return
        graded = d["score"] is not None
        hint = 1 if d.get("hint_used") or (e["session"], d["question_id"]) in hints else 0
        with conn:
            conn.execute(
                """INSERT INTO answers (student_id, session_id, question_id, subtopic_id, response, hint_used, score, grader,
                                        feedback, answered_at, graded_at, feedback_seen, event_id)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (student["id"], _session_id(conn, student["id"], e["session"], sid_of), q["id"], d.get("subtopic") or q["subtopic_id"],
                 str(d.get("answer") or "")[:5000], hint, d["score"],
                 ("teacher" if e.get("_grade") else "auto") if graded else None, d.get("feedback") or "",
                 e["ts"], e["ts"] if graded else None, 1, e["id"]))
        counts["answers_new"] += 1
        counts["grades_applied"] += 1 if e.get("_grade") else 0
        return
    if e.get("_grade") and row["score"] != e["data"]["score"]:
        # a teacher grade arrived for an answer we already have (graded on another PC, or DB restored)
        pb.grade_answer(conn, topic, row["id"], score=float(d["score"]), feedback=d.get("feedback") or "",
                        grader="teacher", mirror_now=False)
        counts["grades_applied"] += 1


def _apply_exam(conn, student, e: dict, sid_of: dict, counts: Counter) -> None:
    if conn.execute("SELECT 1 FROM exam_attempts WHERE event_id = ?", (e["id"],)).fetchone():
        return
    d = e["data"]
    sid = _session_id(conn, student["id"], e["session"], sid_of)
    with conn:
        aid = conn.execute("INSERT INTO exam_attempts (student_id, exam_id, session_id, started_at, submitted_at, score, event_id) "
                           "VALUES (?,?,?,?,?,?,?)", (student["id"], d["exam_id"], sid, e["ts"], e["ts"], d["score"], e["id"])).lastrowid
        # link this exam's answers (same phone session, latest answer per question)
        for qid in dict.fromkeys(d["answers"] or []):
            r = conn.execute("""SELECT a.id FROM answers a JOIN questions q ON q.id = a.question_id
                                WHERE a.student_id = ? AND a.question_id = ? AND q.exam_id = ? AND a.exam_attempt_id IS NULL
                                  AND a.event_id IS NOT NULL AND IFNULL(a.session_id, 0) = IFNULL(?, 0)
                                ORDER BY a.answered_at DESC, a.id DESC LIMIT 1""",
                             (student["id"], qid, d["exam_id"], sid)).fetchone()
            if r:
                conn.execute("UPDATE answers SET exam_attempt_id = ? WHERE id = ?", (aid, r[0]))
        pb.recompute_attempt(conn, aid)
    counts["exams_new"] += 1


def sync_course(topic: Topic, drive: Path) -> dict:
    lay = ev.Layout(Path(drive))
    counts: Counter = Counter()
    teacher = ev.read_teacher(lay, topic.slug)
    grades = [g for g in teacher.events if g["type"] == "grade"]
    counts["invalid_lines"] += len(teacher.invalid)
    counts["truncated_lines"] += teacher.truncated
    conn = connect(topic.db_path)
    try:
        for folder in lay.students_of(topic.slug):
            log = ev.read_student(lay, folder, topic.slug, grades)
            counts["students"] += 1
            counts["files"] += log.files
            counts["events"] += len(log.events)
            counts["duplicates"] += log.duplicates
            counts["invalid_lines"] += len(log.invalid)
            counts["truncated_lines"] += log.truncated
            counts["foreign_events"] += log.foreign
            for msg in log.invalid[:10]:
                print(f"  skipped {folder}/{topic.slug}/{msg}")
            student = _student_row(conn, topic, lay, folder, log.events[0]["ts"] if log.events else None, counts)
            _apply_events(conn, topic, student, log, counts)
            prog = pb.mirror(conn, topic, student["slug"])          # answers.jsonl + progress.json
            counts["pending"] += conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND score IS NULL",
                                              (student["id"],)).fetchone()[0]
            counts["answers"] += prog["summary"]["answers"]
    finally:
        conn.close()
    out = {k: counts.get(k, 0) for k in ("students", "students_new", "files", "events", "duplicates", "invalid_lines",
                                         "truncated_lines", "foreign_events", "sessions_new", "answers_new",
                                         "grades_applied", "hints_new", "lessons_new", "exams_new", "runs",
                                         "unknown_questions", "answers", "pending")}
    remember_drive(topic, drive, out)
    fb = write_feedback(lay, topic.slug)
    out["feedback_written"] = sorted(s for s, st in fb.items() if st == "written")
    out["feedback_unchanged"] = sum(st == "unchanged" for st in fb.values())
    return out


def sync_drive(drive: Path, slugs: list[str] | None = None) -> dict[str, dict | str]:
    """Merge every published course that also exists locally. Returns {slug: counts | reason skipped}."""
    lay = ev.Layout(Path(drive))
    if not lay.root.is_dir():
        raise FileNotFoundError(f"Drive folder not found: {drive}")
    published = lay.published_courses()
    out: dict[str, dict | str] = {}
    for slug in (slugs or published):
        topic = Topic.get(slug)
        if slug not in published:
            out[slug] = "not published in this Drive folder (run publish first)"
        elif not topic.db_path.exists():
            out[slug] = "no local suite (python -m apps.studyapp import --topic " + slug + ")"
        else:
            out[slug] = sync_course(topic, drive)
    return out


# ---------------------------------------------------------------- teacher actions → Drive

def _teacher_event(topic: Topic, drive: Path, type: str, student: str, data: dict, session: str | None) -> dict:
    lay = ev.Layout(drive)
    e = ev.make_event(type, course=topic.slug, student=student, device=ev.TEACHER_DEVICE,
                      seq=ev.next_teacher_seq(lay, topic.slug), data=data, session=session)
    ev.append_event(lay.grades(topic.slug) if type == "grade" else lay.notes(topic.slug), e)
    return e


def on_grade(topic: Topic, conn, answer_id: int) -> dict | None:
    """After `grade`: if the answer came from a phone and this topic syncs with Drive, append a grade event."""
    drive = drive_for(topic)
    a = conn.execute("""SELECT a.event_id, a.score, a.feedback, st.slug, s.event_id AS session_uuid
                        FROM answers a JOIN students st ON st.id = a.student_id
                        LEFT JOIN sessions s ON s.id = a.session_id WHERE a.id = ?""", (answer_id,)).fetchone()
    if drive is None or a is None or not a["event_id"] or a["score"] is None:
        return None
    return _teacher_event(topic, drive, "grade", a["slug"],
                          {"answer_event_id": a["event_id"], "score": a["score"], "feedback": a["feedback"] or ""},
                          a["session_uuid"])


def on_note(topic: Topic, student_slug: str, note_id: int, subtopic: str | None, body_md: str) -> dict | None:
    """After `note`: if this topic syncs with Drive and the student has a Drive folder, append a note event."""
    drive = drive_for(topic)
    if drive is None or not ev.Layout(drive).student_dir(student_slug).is_dir():
        return None
    return _teacher_event(topic, drive, "note", student_slug,
                          {"note_id": note_id, "subtopic": subtopic, "body_md": body_md}, None)
