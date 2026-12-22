"""FastAPI server (127.0.0.1 only) + static single-page UI."""
from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import progress_bridge as pb
from . import restudy as rs
from . import runner
from . import sessions as ss
from .citations import LIBRARY_TYPES
from .config import Topic, library_root
from .db import connect, now
from .importer import plan_hash
from .render import md_to_html

STATIC = Path(__file__).parent / "static"


class NewStudent(BaseModel):
    name: str
    goals: str | None = None
    level: str | None = None
    minutes_per_day: int | None = None


class StartSession(BaseModel):
    ahead: bool = False


class Answer(BaseModel):
    session_id: int
    response: str
    item_id: int | None = None


class ExamStart(BaseModel):
    session_id: int | None = None
    student: str


class ExamAnswer(BaseModel):
    response: str


class ExamSubmit(BaseModel):
    responses: dict[str, str] = {}


class StudentSettings(BaseModel):
    self_teaching: bool | None = None
    repetition_mode: str | None = None               # normal | light | off
    session_repetition_cap: int | None = None        # 0 = no cap
    block_new_when_struggling: bool | None = None


class Snooze(BaseModel):
    subtopic_id: str
    days: int = 1                                    # 1 = skip today; the UI offers 1, 3 and 7


class SelfGrade(BaseModel):
    score: float


class RunRequest(BaseModel):
    language: str
    code: str
    stdin: str = ""
    question_id: str | None = None


LOCAL_HOSTS = {"127.0.0.1", "localhost"}


def add_local_only(app: FastAPI, hosts: set[str]) -> None:
    @app.middleware("http")
    async def local_only(request: Request, call_next):
        """The app can run code, so only same-origin requests to 127.0.0.1/localhost are accepted:
        the Host check blocks DNS rebinding, the Origin check blocks other web pages posting here."""
        host = (request.headers.get("host") or "").rsplit(":", 1)[0].strip("[]")
        if host not in hosts:
            return JSONResponse({"detail": "forbidden host"}, status_code=403)
        origin = request.headers.get("origin")
        if request.method not in ("GET", "HEAD", "OPTIONS") or request.url.path.startswith("/api/run"):
            if origin and urlparse(origin).hostname not in hosts:
                return JSONResponse({"detail": "cross-origin request refused"}, status_code=403)
        return await call_next(request)


def versioned_index() -> str:
    """index.html with ?v=<mtime> on app.js/app.css, so a browser never runs a stale cached script."""
    page = (STATIC / "index.html").read_text(encoding="utf-8")
    for name in ("app.js", "app.css"):
        page = page.replace(f'"static/{name}"', f'"static/{name}?v={int((STATIC / name).stat().st_mtime)}"')
    return page


def create_app(topic: Topic, run_enabled: bool = True, allowed_hosts: set[str] | None = None) -> FastAPI:
    """One course's app. Served alone at / (serve --topic) or mounted by the hub at /c/<slug>/;
    the page uses relative URLs so both work."""
    if not topic.db_path.exists():
        raise FileNotFoundError(f"{topic.db_path} not found — run: python -m apps.studyapp import --topic {topic.slug}")
    app = FastAPI(title=f"Study App — {topic.slug}", docs_url="/api/docs", redoc_url=None)
    app.state.topic = topic
    runner.ENABLED = run_enabled
    runner.warm_up()
    hosts = set(allowed_hosts or LOCAL_HOSTS)
    add_local_only(app, hosts)

    def db():
        conn = connect(topic.db_path)
        try:
            yield conn
        finally:
            conn.close()

    @app.exception_handler(KeyError)
    async def not_found(_: Request, exc: KeyError):
        return JSONResponse({"detail": str(exc.args[0]) if exc.args else "not found"}, status_code=404)

    @app.exception_handler(ValueError)
    async def bad_request(_: Request, exc: ValueError):
        return JSONResponse({"detail": str(exc)}, status_code=400)

    def student_or_404(conn, slug: str):
        s = pb.get_student(conn, slug)
        if s is None:
            raise HTTPException(404, f"student '{slug}' not found")
        return s

    def session_or_404(conn, session_id: int):
        s = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if s is None:
            raise HTTPException(404, "session not found")
        return s

    # ------------------------------------------------------------ meta
    @app.get("/api/health")
    def health(conn=Depends(db)):
        m = ss.meta(conn)
        current = plan_hash(topic.plan) if topic.plan.exists() else None
        return {"ok": True, "topic": topic.slug, "imported_at": m["imported_at"] if m else None,
                "plan_hash": m["plan_hash"] if m else None, "plan_changed": bool(m and current and current != m["plan_hash"])}

    @app.get("/api/meta")
    def meta(conn=Depends(db)):
        m = ss.meta(conn)
        subs = [dict(r) for r in conn.execute("SELECT id, title, weight FROM subtopics WHERE retired = 0 ORDER BY ord")]
        days = [{"day": d["day"], "type": d["type"], "lessons": json.loads(d["lessons"]), "exam_id": d["exam_id"]}
                for d in conn.execute("SELECT * FROM plan_days ORDER BY day")]
        lessons = {r["id"]: r["title"] for r in conn.execute("SELECT id, title FROM lessons WHERE retired = 0")}
        from .launcher import plan_title     # the readable course name ("C++ for C programmers")
        return {"topic": plan_title(topic.plan) or m["topic"], "slug": topic.slug, "period_days": m["period_days"], "daily_minutes": m["daily_minutes"],
                "level": m["level"], "subtopics": subs, "plan_days": days, "lessons": lessons}

    # ------------------------------------------------------------ students
    @app.get("/api/students")
    def list_students(conn=Depends(db)):
        out = []
        for s in conn.execute("SELECT * FROM students ORDER BY name"):
            last = conn.execute("SELECT MAX(COALESCE(ended_at, started_at)) FROM sessions WHERE student_id = ?", (s["id"],)).fetchone()[0]
            out.append({"name": s["name"], "slug": s["slug"], "start_date": s["start_date"], "last_activity": last})
        return out

    @app.post("/api/students")
    def create_student(body: NewStudent, conn=Depends(db)):
        row, created = pb.ensure_student(conn, topic, body.name, body.model_dump(exclude={"name"}))
        return {"slug": row["slug"], "name": row["name"], "created": created}

    @app.get("/api/students/{slug}")
    def dashboard(slug: str, conn=Depends(db)):
        s = student_or_404(conn, slug)
        prog = pb.progress(topic, slug)
        m = ss.meta(conn)
        day = ss.plan_day_for(conn, s)
        today = conn.execute("SELECT * FROM plan_days WHERE day = ?", (day,)).fetchone()
        active = ss.active_session(conn, s["id"])
        pending = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND score IS NULL", (s["id"],)).fetchone()[0]
        notes = conn.execute("SELECT COUNT(*) FROM tutor_notes WHERE student_id = ? AND seen_at IS NULL", (s["id"],)).fetchone()[0]
        total_lessons = conn.execute("SELECT COUNT(*) FROM lessons WHERE retired = 0 AND is_remedial = 0").fetchone()[0]
        completed = set(prog.get("lessons_completed", []))
        has_new = ss.next_lesson(conn, day, completed, False) is not None or \
            ss.due_exam(conn, day, completed, ss.submitted_exams(conn, s["id"]), False) is not None
        has_ahead = ss.next_lesson(conn, 10_000, completed, True) is not None
        return {"student": {"name": s["name"], "slug": s["slug"], "start_date": s["start_date"]},
                "plan_day": day, "period_days": m["period_days"],
                "today": {"type": today["type"], "lessons": json.loads(today["lessons"]), "exam_id": today["exam_id"]} if today else None,
                "progress": prog, "due": [{"id": k, **v} for k, v in ss.effective_due(conn, s, prog)],
                "repetition": {**ss.repetition_settings(s), "snoozed": ss.snooze_list(conn, s["id"])},
                "active_session": dict(active) if active else None, "pending_grading": pending, "unseen_notes": notes,
                "lessons_total": total_lessons, "work_today": has_new or bool(ss.effective_due(conn, s, prog)), "can_go_ahead": has_ahead,
                "feedback": unseen_feedback(conn, s["id"]), "self_teaching": pb.is_self_teaching(s),
                "to_self_grade": to_self_grade(conn, s) if pb.is_self_teaching(s) else []}

    def to_self_grade(conn, s) -> list[dict]:
        """Self-teaching mode: this PC's open answers still waiting for the student's own grade."""
        rows = conn.execute(
            """SELECT a.id, a.question_id, a.subtopic_id, a.response, a.exam_attempt_id, q.* FROM answers a
               JOIN questions q ON q.id = a.question_id LEFT JOIN exam_attempts ea ON ea.id = a.exam_attempt_id
               WHERE a.student_id = ? AND a.score IS NULL AND a.event_id IS NULL
                 AND (a.exam_attempt_id IS NULL OR ea.submitted_at IS NOT NULL)
               ORDER BY a.answered_at, a.id""", (s["id"],)).fetchall()
        return [{"answer_id": r[0], "question_id": r["question_id"], "subtopic_id": r["subtopic_id"],
                 "prompt_html": md_to_html(r["prompt_md"]), "response": r["response"], "exam": r["exam_attempt_id"] is not None,
                 **ss.revealed(r)} for r in rows]

    @app.put("/api/students/{slug}/settings")
    def student_settings(slug: str, body: StudentSettings, conn=Depends(db)):
        s = student_or_404(conn, slug)
        if body.self_teaching is not None:
            s = pb.set_self_teaching(conn, s["slug"], body.self_teaching)
        changes = {}
        if body.repetition_mode is not None:
            if body.repetition_mode not in ss.REPETITION_MODES:
                raise ValueError(f"repetition_mode must be one of {', '.join(ss.REPETITION_MODES)}")
            changes["repetition_mode"] = body.repetition_mode
        if body.session_repetition_cap is not None:
            if not 0 <= body.session_repetition_cap <= 100:
                raise ValueError("session_repetition_cap must be 0 (no cap) to 100")
            changes["session_repetition_cap"] = body.session_repetition_cap
        if body.block_new_when_struggling is not None:
            changes["block_new_when_struggling"] = body.block_new_when_struggling
        if changes:
            s = pb.update_profile(conn, s["slug"], changes)
        return {"self_teaching": pb.is_self_teaching(s), **ss.repetition_settings(s)}

    @app.post("/api/students/{slug}/snooze")
    def snooze(slug: str, body: Snooze, conn=Depends(db)):
        """Skip a subtopic's repetitions for `days` days; its unanswered repetition items leave the active session."""
        return ss.snooze_subtopic(conn, student_or_404(conn, slug), body.subtopic_id, body.days)

    @app.delete("/api/students/{slug}/snooze/{subtopic_id}")
    def unsnooze(slug: str, subtopic_id: str, conn=Depends(db)):
        ss.unsnooze_subtopic(conn, student_or_404(conn, slug), subtopic_id)
        return {"ok": True}

    # ------------------------------------------------------------ restudy + lectures (read-only, no progress change)
    @app.get("/api/restudy/lessons")
    def restudy_lessons(student: str | None = None, conn=Depends(db)):
        if student:
            student_or_404(conn, student)
        return rs.list_lessons(conn, topic, student)

    @app.get("/api/restudy/lessons/{lesson_id}")
    def restudy_lesson(lesson_id: str, conn=Depends(db)):
        return rs.lesson_view(conn, lesson_id)

    @app.get("/api/restudy/lessons/{lesson_id}/lecture")
    def restudy_lecture(lesson_id: str, conn=Depends(db)):
        return rs.lecture_view(conn, lesson_id)

    @app.post("/api/answers/{answer_id}/self-grade")
    def self_grade(answer_id: int, body: SelfGrade, conn=Depends(db)):
        a = pb.self_grade(conn, topic, answer_id, body.score)
        att = conn.execute("SELECT score FROM exam_attempts WHERE id = ?", (a["exam_attempt_id"],)).fetchone()             if a["exam_attempt_id"] is not None else None
        return {"answer_id": a["id"], "status": "graded", "score": a["score"], "feedback": a["feedback"], "grader": a["grader"],
                "attempt_score": att["score"] if att else None}

    def unseen_feedback(conn, student_id: int) -> list[dict]:
        rows = conn.execute(
            """SELECT a.id, a.question_id, a.subtopic_id, a.response, a.score, a.feedback, a.graded_at, q.prompt_md
               FROM answers a JOIN questions q ON q.id = a.question_id
               WHERE a.student_id = ? AND a.grader = 'teacher' AND a.feedback_seen = 0 ORDER BY a.graded_at""",
            (student_id,)).fetchall()
        return [{"answer_id": r["id"], "question_id": r["question_id"], "subtopic_id": r["subtopic_id"],
                 "prompt_html": md_to_html(r["prompt_md"]), "response": r["response"], "score": r["score"],
                 "feedback": r["feedback"], "graded_at": r["graded_at"]} for r in rows]

    @app.get("/api/students/{slug}/progress")
    def get_progress(slug: str, conn=Depends(db)):
        student_or_404(conn, slug)
        return pb.progress(topic, slug)

    @app.get("/api/students/{slug}/history")
    def history(slug: str, conn=Depends(db)):
        s = student_or_404(conn, slug)
        sessions = [dict(r) | {"answers": conn.execute(
            "SELECT COUNT(*) FROM answers WHERE session_id = ?", (r["id"],)).fetchone()[0]}
            for r in conn.execute("SELECT id, number, plan_day, started_at, ended_at, status FROM sessions "
                                  "WHERE student_id = ? ORDER BY number DESC", (s["id"],))]
        exams = [dict(r) for r in conn.execute(
            """SELECT ea.id, ea.exam_id, e.title, e.kind, ea.started_at, ea.submitted_at, ea.score
               FROM exam_attempts ea JOIN exams e ON e.id = ea.exam_id WHERE ea.student_id = ? ORDER BY ea.id DESC""", (s["id"],))]
        per_sub = {r["subtopic_id"]: [x for x in json.loads(r["scores"])] for r in conn.execute(
            """SELECT subtopic_id, json_group_array(score) AS scores FROM
               (SELECT subtopic_id, score FROM answers WHERE student_id = ? AND score IS NOT NULL ORDER BY answered_at, id)
               GROUP BY subtopic_id""", (s["id"],))}
        notes = [{"id": n["id"], "subtopic_id": n["subtopic_id"], "html": md_to_html(n["body_md"]), "created_at": n["created_at"],
                  "seen_at": n["seen_at"]} for n in conn.execute(
            "SELECT * FROM tutor_notes WHERE student_id = ? ORDER BY id DESC", (s["id"],))]
        return {"sessions": sessions, "exams": exams, "scores_by_subtopic": per_sub, "notes": notes}

    @app.post("/api/answers/{answer_id}/feedback-seen")
    def feedback_seen(answer_id: int, conn=Depends(db)):
        with conn:
            conn.execute("UPDATE answers SET feedback_seen = 1 WHERE id = ?", (answer_id,))
        return {"ok": True}

    @app.get("/api/answers/{answer_id}")
    def answer_status(answer_id: int, conn=Depends(db)):
        a = conn.execute("SELECT * FROM answers WHERE id = ?", (answer_id,)).fetchone()
        if a is None:
            raise HTTPException(404, "answer not found")
        q = conn.execute("SELECT * FROM questions WHERE id = ?", (a["question_id"],)).fetchone()
        return {"answer_id": a["id"], "status": "graded" if a["score"] is not None else "pending", "score": a["score"],
                "feedback": a["feedback"], "grader": a["grader"],
                "run_result": json.loads(a["run_result"]) if a["run_result"] else None, **ss.revealed(q)}

    @app.get("/api/students/{slug}/notes")
    def notes(slug: str, conn=Depends(db)):
        s = student_or_404(conn, slug)
        return [{"id": n["id"], "subtopic_id": n["subtopic_id"], "html": md_to_html(n["body_md"]),
                 "created_at": n["created_at"], "seen_at": n["seen_at"]}
                for n in conn.execute("SELECT * FROM tutor_notes WHERE student_id = ? ORDER BY id DESC", (s["id"],))]

    @app.post("/api/notes/{note_id}/seen")
    def note_seen(note_id: int, conn=Depends(db)):
        with conn:
            conn.execute("UPDATE tutor_notes SET seen_at = COALESCE(seen_at, ?) WHERE id = ?", (now(), note_id))
        return {"ok": True}

    # ------------------------------------------------------------ sessions
    @app.post("/api/students/{slug}/sessions")
    def start_session(slug: str, body: StartSession | None = None, conn=Depends(db)):
        s = student_or_404(conn, slug)
        sess, resumed = ss.start_or_resume(conn, topic, s, ahead=bool(body and body.ahead))
        return {"session_id": sess["id"], "number": sess["number"], "plan_day": sess["plan_day"], "resumed": resumed}

    @app.get("/api/sessions/{session_id}/next")
    def next_item(session_id: int, conn=Depends(db)):
        return ss.next_item(conn, topic, session_or_404(conn, session_id))

    @app.post("/api/sessions/{session_id}/items/{item_id}/done")
    def item_done(session_id: int, item_id: int, conn=Depends(db)):
        session_or_404(conn, session_id)
        ss.complete_item(conn, session_id, item_id)
        return {"ok": True}

    @app.post("/api/questions/{qid}/answer")
    def answer(qid: str, body: Answer, conn=Depends(db)):
        sess = session_or_404(conn, body.session_id)
        if sess["status"] != "active":
            raise HTTPException(400, "session is finished")
        item_id = body.item_id
        if item_id is None:
            row = conn.execute("SELECT id FROM session_items WHERE session_id = ? AND kind = 'question' AND ref_id = ? "
                               "AND status = 'todo' ORDER BY seq LIMIT 1", (sess["id"], qid)).fetchone()
            if row is None:
                raise HTTPException(400, "question is not waiting for an answer in this session")
            item_id = row["id"]
        item = ss.get_item(conn, sess["id"], item_id)
        if item["ref_id"] != qid:
            raise HTTPException(400, "item does not match question")
        student = conn.execute("SELECT * FROM students WHERE id = ?", (sess["student_id"],)).fetchone()
        return ss.answer_item(conn, topic, sess, student, item_id, body.response)

    @app.get("/api/questions/{qid}/hint")
    def hint(qid: str, session_id: int | None = None, attempt_id: int | None = None, conn=Depends(db)):
        if attempt_id is not None:
            att = ss.get_attempt(conn, attempt_id)
            if att["submitted_at"]:
                raise HTTPException(400, "exam already submitted")
            student_id, session_id = att["student_id"], att["session_id"]
        elif session_id is not None:
            student_id = session_or_404(conn, session_id)["student_id"]
        else:
            raise HTTPException(400, "session_id or attempt_id required")
        student = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
        return ss.request_hint(conn, student, session_id, qid)

    @app.post("/api/sessions/{session_id}/finish")
    def finish(session_id: int, conn=Depends(db)):
        sess = session_or_404(conn, session_id)
        student = conn.execute("SELECT * FROM students WHERE id = ?", (sess["student_id"],)).fetchone()
        return ss.finish_session(conn, topic, sess, student)

    # ------------------------------------------------------------ exams
    @app.post("/api/exams/{exam_id}/attempts")
    def start_exam(exam_id: str, body: ExamStart, conn=Depends(db)):
        s = student_or_404(conn, body.student)
        return ss.start_exam(conn, s, body.session_id, exam_id)

    @app.put("/api/exam-attempts/{attempt_id}/answers/{qid}")
    def save_exam_answer(attempt_id: int, qid: str, body: ExamAnswer, conn=Depends(db)):
        ss.save_exam_answer(conn, attempt_id, qid, body.response)
        return {"saved": True}

    @app.post("/api/exam-attempts/{attempt_id}/submit")
    def submit_exam(attempt_id: int, body: ExamSubmit | None = None, conn=Depends(db)):
        return ss.submit_exam(conn, topic, attempt_id, body.responses if body else None)

    @app.get("/api/exam-attempts/{attempt_id}/results")
    def exam_results(attempt_id: int, conn=Depends(db)):
        return ss.exam_results(conn, attempt_id)

    # ------------------------------------------------------------ run code
    @app.get("/api/run/info")
    async def run_info():
        return await run_in_threadpool(runner.info)

    @app.post("/api/run")
    async def run(body: RunRequest):
        result = await run_in_threadpool(runner.run_code, body.language, body.code, body.stdin)
        if body.question_id:
            conn = connect(topic.db_path)
            try:
                q = conn.execute("SELECT expected, exam_id FROM questions WHERE id = ?", (body.question_id,)).fetchone()
            finally:
                conn.close()
            # practice questions say whether the output matches; exam questions never do before submission
            if q and q["expected"] and not q["exam_id"] and result["status"] in ("ok", "runtime_error"):
                result["matches_expected"] = runner.outputs_match(result["stdout"], q["expected"])
        return result

    # ------------------------------------------------------------ library PDFs (source citations)
    @app.get("/library/{path:path}", include_in_schema=False)
    def library_file(path: str):
        root = library_root().resolve()
        f = (root / path).resolve()
        kind = LIBRARY_TYPES.get(f.suffix.lower())          # PDFs and plain text only
        if not f.is_relative_to(root) or not kind or not f.is_file():
            raise HTTPException(404, "not a library file the app can show")
        return FileResponse(f, media_type=kind, headers={"Content-Disposition": "inline"})

    # ------------------------------------------------------------ UI
    app.mount("/static", StaticFiles(directory=STATIC), name="static")

    @app.get("/", include_in_schema=False)
    def index():
        return HTMLResponse(versioned_index(), headers={"Cache-Control": "no-store"})

    return app
