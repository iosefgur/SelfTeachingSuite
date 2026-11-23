"""The single write path for answers: DB row → (once scored) mirror to students/<slug>/answers.jsonl
→ tools/progress.py update. App, agents and reports therefore always agree."""
from __future__ import annotations

import json
import sqlite3
from datetime import date

from .config import Topic, progress_module, slugify
from .db import now
from .grading import apply_hint_cap, auto_feedback, auto_grade

P = progress_module()
VALID_SCORES = (0.0, 0.5, 1.0)


# ---------------------------------------------------------------- students

def get_student(conn: sqlite3.Connection, slug: str):
    return conn.execute("SELECT * FROM students WHERE slug = ?", (slug,)).fetchone()


def ensure_student(conn: sqlite3.Connection, topic: Topic, name: str, profile: dict | None = None):
    """Start (create) or continue (return existing). Returns (row, created)."""
    name = " ".join(name.split())
    if not name:
        raise ValueError("name is required")
    slug = slugify(name)
    row = get_student(conn, slug)
    if row:
        return row, False
    profile = {k: v for k, v in (profile or {}).items() if v not in (None, "")}
    with conn:
        conn.execute("INSERT INTO students (name, slug, start_date, profile, created_at) VALUES (?,?,?,?,?)",
                     (name, slug, date.today().isoformat(), json.dumps(profile, ensure_ascii=False), now()))
    sd = topic.student_dir(slug)
    (sd / "sessions").mkdir(parents=True, exist_ok=True)
    (sd / "answers.jsonl").touch(exist_ok=True)
    if not (sd / "profile.md").exists():
        lines = [f"# {name}", "", f"- Topic: {topic.slug}", f"- Start date: {date.today().isoformat()}",
                 f"- Created via: Study App"]
        lines += [f"- {k.replace('_', ' ').capitalize()}: {v}" for k, v in profile.items()]
        (sd / "profile.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    P.cmd_update(sd)
    return get_student(conn, slug), True


def progress(topic: Topic, slug: str) -> dict:
    return P.cmd_update(topic.student_dir(slug))


# ---------------------------------------------------------------- answers

def hint_used(conn, student_id: int, session_id: int | None, qid: str) -> bool:
    return conn.execute(
        "SELECT 1 FROM hint_requests WHERE student_id = ? AND IFNULL(session_id, 0) = IFNULL(?, 0) AND question_id = ?",
        (student_id, session_id, qid)).fetchone() is not None


def save_answer(conn, student_id: int, session_id: int | None, q, response: str, exam_attempt_id: int | None = None) -> int:
    """Store a response without grading (exam answers stay editable until submit)."""
    response = (response or "")[:5000]
    used = 1 if hint_used(conn, student_id, session_id, q["id"]) else 0
    with conn:
        if exam_attempt_id is not None:
            row = conn.execute("SELECT id FROM answers WHERE exam_attempt_id = ? AND question_id = ?",
                               (exam_attempt_id, q["id"])).fetchone()
            if row:
                conn.execute("UPDATE answers SET response = ?, hint_used = ?, answered_at = ? WHERE id = ?",
                             (response, used, now(), row["id"]))
                return row["id"]
        cur = conn.execute(
            """INSERT INTO answers (student_id, session_id, question_id, subtopic_id, exam_attempt_id, response, hint_used, answered_at)
               VALUES (?,?,?,?,?,?,?,?)""",
            (student_id, session_id, q["id"], q["subtopic_id"], exam_attempt_id, response, used, now()))
        return cur.lastrowid


def grade_answer(conn, topic: Topic, answer_id: int, score: float | None = None, feedback: str | None = None,
                 grader: str = "auto", mirror_now: bool = True):
    """Auto-grade (score=None) or apply a teacher grade. Pending answers stay score=NULL."""
    a = conn.execute("SELECT * FROM answers WHERE id = ?", (answer_id,)).fetchone()
    if a is None:
        raise KeyError(f"answer {answer_id} not found")
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (a["question_id"],)).fetchone()
    if grader == "auto":
        score = auto_grade(q, a["response"]) if a["response"].strip() else 0.0
        if score is None:
            return conn.execute("SELECT * FROM answers WHERE id = ?", (answer_id,)).fetchone()
        score = apply_hint_cap(score, bool(a["hint_used"]))
        feedback = feedback or ("No answer given." if not a["response"].strip() else auto_feedback(q, score))
    else:
        if score not in VALID_SCORES:
            raise ValueError("score must be 0, 0.5 or 1")
        score = apply_hint_cap(score, bool(a["hint_used"]))
    with conn:
        conn.execute("UPDATE answers SET score = ?, feedback = ?, grader = ?, graded_at = ?, feedback_seen = ? WHERE id = ?",
                     (score, feedback or "", grader, now(), 1 if grader == "auto" else 0, answer_id))
        if a["exam_attempt_id"] is not None and grader != "auto":
            recompute_attempt(conn, a["exam_attempt_id"])
    if mirror_now:
        student = conn.execute("SELECT slug FROM students WHERE id = ?", (a["student_id"],)).fetchone()
        mirror(conn, topic, student["slug"])
    return conn.execute("SELECT * FROM answers WHERE id = ?", (answer_id,)).fetchone()


def record_answer(conn, topic: Topic, student, session_id: int | None, q, response: str):
    """Save + auto-grade + mirror. Returns the answer row (score NULL = pending for topic-teacher)."""
    aid = save_answer(conn, student["id"], session_id, q, response)
    return grade_answer(conn, topic, aid)


def recompute_attempt(conn, attempt_id: int) -> None:
    att = conn.execute("SELECT submitted_at FROM exam_attempts WHERE id = ?", (attempt_id,)).fetchone()
    if not att or not att["submitted_at"]:
        return
    r = conn.execute("SELECT AVG(score) FROM answers WHERE exam_attempt_id = ? AND score IS NOT NULL", (attempt_id,)).fetchone()
    conn.execute("UPDATE exam_attempts SET score = ? WHERE id = ?", (r[0], attempt_id))


def mirror(conn, topic: Topic, slug: str) -> dict:
    """Append every scored, not-yet-mirrored answer of the student to answers.jsonl, then recompute progress."""
    sd = topic.student_dir(slug)
    rows = conn.execute(
        """SELECT a.*, s.number AS session_number, q.type, q.difficulty, q.lesson_id, e.lesson_id AS exam_lesson
           FROM answers a JOIN students st ON st.id = a.student_id
           JOIN questions q ON q.id = a.question_id
           LEFT JOIN exams e ON e.id = q.exam_id
           LEFT JOIN sessions s ON s.id = a.session_id
           WHERE st.slug = ? AND a.score IS NOT NULL AND a.mirrored = 0
           ORDER BY a.answered_at, a.id""", (slug,)).fetchall()
    for r in rows:
        rec = {
            "ts": r["answered_at"], "session": r["session_number"] or 0, "lesson": r["lesson_id"] or r["exam_lesson"] or "",
            "subtopic": r["subtopic_id"], "question_id": r["question_id"], "type": r["type"], "difficulty": r["difficulty"],
            "score": r["score"], "answer": r["response"][:500], "feedback": (r["feedback"] or "")[:300],
            "source": "studyapp", "answer_id": r["id"],
        }
        if r["event_id"]:           # merged from a phone by `sync-drive` (apps/studyapp/drive.py)
            rec.update(source="drive", event_id=r["event_id"])
        P.append_answer(sd, rec)
    if rows:
        with conn:
            conn.executemany("UPDATE answers SET mirrored = 1 WHERE id = ?", [(r["id"],) for r in rows])
    return P.cmd_update(sd)


def mark_lesson_done(topic: Topic, slug: str, lesson_id: str) -> dict:
    return P.mark_lesson_done(topic.student_dir(slug), lesson_id)
