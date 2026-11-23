"""Tiny phone simulator for Drive-sync tests: writes event files exactly like a student device
(android-app skill §3–§5) — its own append-only events-<device>.jsonl, monotonically increasing
seq, UTC timestamps, plus the student's profile.json."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from apps.studyapp import events as ev


class Clock:
    """Shared fake clock so two devices produce interleaved, deterministic timestamps."""

    def __init__(self, start: str = "2026-11-20T08:00:00Z"):
        self.t = datetime.fromisoformat(start.replace("Z", "+00:00"))

    def tick(self, seconds: int = 30) -> str:
        self.t += timedelta(seconds=seconds)
        return self.t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class Device:
    def __init__(self, drive: Path, student: str, course: str, clock: Clock, device_id: str | None = None,
                 name: str | None = None):
        self.lay = ev.Layout(Path(drive))
        self.student, self.course, self.clock = student, course, clock
        self.device = device_id or str(uuid.uuid4())
        self.seq = 0
        self.session: str | None = None
        self.log: list[dict] = []           # the device's local (authoritative) log
        prof = self.lay.profile(student)
        if not prof.exists():
            prof.parent.mkdir(parents=True, exist_ok=True)
            prof.write_text(json.dumps({"name": name or student, "slug": student, "created_at": clock.tick(0)}),
                            encoding="utf-8")

    @property
    def path(self) -> Path:
        return self.lay.events_file(self.student, self.course, self.device)

    def emit(self, type: str, data: dict, ts: str | None = None) -> dict:
        self.seq += 1
        e = ev.make_event(type, course=self.course, student=self.student, device=self.device, seq=self.seq,
                          data=data, session=self.session, ts=ts or self.clock.tick())
        self.log.append(e)
        self.upload()
        return e

    def upload(self) -> None:
        """Sync = overwrite the device's own file with its whole local log (idempotent)."""
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text("".join(json.dumps(e, ensure_ascii=False) + "\n" for e in self.log), encoding="utf-8")

    # ------------------------------------------------------------ student actions
    def start_session(self, number: int, plan_day: int = 1) -> dict:
        self.session = str(uuid.uuid4())
        return self.emit("session_start", {"number": number, "plan_day": plan_day})

    def finish_session(self, summary: dict | None = None) -> dict:
        e = self.emit("session_finish", {"summary": summary or {}})
        self.session = None
        return e

    def answer(self, qid: str, subtopic: str, score: float | None, *, type: str = "mcq", difficulty: int = 1,
               answer: str = "A", lesson: str = "L01", exam_id: str | None = None, hint_used: bool = False) -> dict:
        data = {"subtopic": subtopic, "question_id": qid, "type": type, "difficulty": difficulty, "score": score,
                "answer": answer, "feedback": "" if score is None else ("Correct." if score == 1 else "Not quite."),
                "source": "android", "lesson": lesson, "hint_used": hint_used}
        if exam_id:
            data["exam_id"] = exam_id
        return self.emit("answer", data)

    def hint(self, qid: str) -> dict:
        return self.emit("hint", {"question_id": qid})

    def lesson_done(self, lesson: str) -> dict:
        return self.emit("lesson_done", {"lesson": lesson})

    def run(self, qid: str) -> dict:
        return self.emit("run", {"question_id": qid, "status": "ok", "matches_expected": True})

    def exam_submit(self, exam_id: str, qids: list[str], score: float | None) -> dict:
        return self.emit("exam_submit", {"exam_id": exam_id, "answers": qids, "score": score})


def concurrent_scenario(drive: Path, course: str, student: str = "ann-lee") -> dict:
    """One student, two phones used on the same day: interleaved answers, a hint, a pending
    open answer (score null), a finished lesson and a submitted quiz. Returns the devices + key events."""
    clock = Clock()
    a = Device(drive, student, course, clock, device_id="phone-a", name="Ann Lee")
    b = Device(drive, student, course, clock, device_id="tablet-b")
    a.start_session(1, 1)
    b.start_session(1, 1)                                      # same number on the other device
    a.answer("L01-Q1", "ST01", 1.0)
    b.answer("L01-Q2", "ST01", 0.0, type="short", answer="dunno")
    a.hint("L01-Q3")
    a.answer("L01-Q3", "ST02", 0.5, type="short", difficulty=2, answer="edges", hint_used=True)
    pending = b.answer("L01-Q4", "ST02", None, type="explain", difficulty=2, answer="Because the sum of degrees counts each edge twice.")
    a.run("L01-Q1")
    a.lesson_done("L01")
    for qid, sub, typ, sc in (("Q-L01-1", "ST01", "true-false", 1.0), ("Q-L01-2", "ST01", "mcq", 1.0),
                              ("Q-L01-3", "ST02", "short", 0.0)):
        a.answer(qid, sub, sc, type=typ, exam_id="Q-L01")
    quiz = a.exam_submit("Q-L01", ["Q-L01-1", "Q-L01-2", "Q-L01-3"], 2 / 3)
    a.finish_session()
    b.finish_session()
    return {"a": a, "b": b, "pending": pending, "quiz": quiz, "clock": clock}
