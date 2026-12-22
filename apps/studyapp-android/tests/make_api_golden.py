"""Golden HTTP exchanges for the LocalApi parity test (tests/localApi.test.ts).

Run from the project root:
    python apps/studyapp-android/tests/make_api_golden.py

It drives the REAL FastAPI app (apps/studyapp/server.py) with the TestClient on the fixture
course, the way the web UI (static/app.js) does — meta, students, dashboard, sessions, lesson
chunks, questions (with a hint), an exam, finish, progress, history, results and error cases —
under the deterministic clock of make_golden.py, and records every request and response to
golden/api.json. The TypeScript LocalApi replays the same requests and must answer the same.
"""
from __future__ import annotations

import sys
import tempfile
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import make_golden as mg  # noqa: E402  (patches the clocks of the desktop modules on import)

from fastapi.testclient import TestClient  # noqa: E402

from apps.studyapp import db as dbmod  # noqa: E402
from apps.studyapp import server  # noqa: E402
from apps.studyapp.launcher import plan_title  # noqa: E402


class Recorder:
    def __init__(self, client: TestClient, conn):
        self.c, self.conn = client, conn
        self.steps: list[dict] = []

    def tick(self, minutes: int = 1) -> None:
        mg.Clock.t = mg.Clock.t + timedelta(minutes=minutes)

    def call(self, method: str, path: str, body=None, student: str | None = None):
        self.tick()
        r = self.c.request(method, path, json=body) if body is not None else self.c.request(method, path)
        data = r.json() if r.content else None
        self.steps.append({"now": mg.Clock.now_str(), "method": method, "path": path, "body": body,
                           "student": student, "status": r.status_code, "response": data})
        return data

    # ------------------------------------------------ the UI's walk through a session
    def learn(self, slug: str, sid: int, policy: str, hint_first: bool = True, stop_after: int | None = None) -> None:
        answered = 0
        used_hint = not hint_first
        n = 0
        while True:
            n += 1
            assert n < 200
            item = self.call("GET", f"/api/sessions/{sid}/next")
            kind = item["kind"]
            if kind == "done":
                return
            if kind in ("lesson_chunk", "repetition_intro", "tutor_note"):
                self.call("POST", f"/api/sessions/{sid}/items/{item['item_id']}/done")
            elif kind == "question":
                q = item["question"]
                if q["has_hint"] and not used_hint:
                    self.call("GET", f"/api/questions/{q['id']}/hint?session_id={sid}")
                    used_hint = True
                resp = mg.key_for(self.conn, q["id"]) if policy == "right" or (policy == "alt" and answered % 2 == 0) \
                    else mg.wrong_for(self.conn, q["id"])
                if q["type"] in ("explain", "exercise") and policy != "wrong":
                    resp = "a free text answer for the tutor"
                self.call("POST", f"/api/questions/{q['id']}/answer", {"session_id": sid, "item_id": item["item_id"], "response": resp})
                answered += 1
                if stop_after is not None and answered >= stop_after:
                    return
            elif kind == "exam":
                ex = self.call("POST", f"/api/exams/{item['exam']['id']}/attempts", {"session_id": sid, "student": slug})
                aid = ex["attempt_id"]
                responses = {}
                for i, q in enumerate(ex["questions"]):
                    if i == 0 and q["has_hint"]:
                        self.call("GET", f"/api/questions/{q['id']}/hint?attempt_id={aid}")
                    v = mg.key_for(self.conn, q["id"]) if i % 3 != 2 else mg.wrong_for(self.conn, q["id"])
                    responses[q["id"]] = v
                    self.call("PUT", f"/api/exam-attempts/{aid}/answers/{q['id']}", {"response": v})
                self.call("POST", f"/api/exam-attempts/{aid}/submit", {"responses": responses})
                self.call("GET", f"/api/exam-attempts/{aid}/results")
                # submitting again returns the same results
                self.call("POST", f"/api/exam-attempts/{aid}/submit", {"responses": {}})
                self.call("GET", f"/api/questions/{ex['questions'][0]['id']}/hint?attempt_id={aid}")   # 400: submitted
            else:
                raise AssertionError(kind)


def main() -> int:
    mg.Clock.t = datetime(2026, 11, 2, 9, 0, 0)
    with tempfile.TemporaryDirectory() as tmp:
        topic = mg.new_topic(Path(tmp))
        app = server.create_app(topic, run_enabled=False, allowed_hosts={"testserver"})
        conn = dbmod.connect(topic.db_path)
        try:
            with TestClient(app) as client:
                r = Recorder(client, conn)
                r.call("GET", "/api/meta")
                r.call("GET", "/api/students")
                r.call("POST", "/api/students", {"name": "  Ann   Lee ", "level": "some", "goals": None, "minutes_per_day": 30})
                r.call("POST", "/api/students", {"name": "Ann Lee"})
                r.call("POST", "/api/students", {"name": "Bob", "level": None, "goals": "pass", "minutes_per_day": None})
                r.call("GET", "/api/students")
                slug = "ann-lee"
                r.call("GET", f"/api/students/{slug}")
                s = r.call("POST", f"/api/students/{slug}/sessions", {"ahead": False})
                r.call("POST", f"/api/students/{slug}/sessions", {"ahead": True})      # resumes
                r.call("GET", f"/api/students/{slug}")                                  # active session
                r.learn(slug, s["session_id"], "alt")
                r.call("POST", f"/api/sessions/{s['session_id']}/finish")
                r.call("POST", f"/api/sessions/{s['session_id']}/finish")               # already finished
                r.call("POST", f"/api/questions/X/answer", {"session_id": s["session_id"], "response": "x"})  # 400 finished
                r.call("GET", f"/api/students/{slug}")
                r.call("GET", f"/api/students/{slug}/progress")
                r.call("GET", f"/api/students/{slug}/history")
                r.call("GET", f"/api/students/{slug}/notes")
                r.call("GET", "/api/answers/1")
                r.call("POST", "/api/answers/1/feedback-seen")

                # day 2: repetitions + the next lesson, mostly wrong (remedial re-teaching), finish early
                mg.Clock.t = datetime(2026, 11, 3, 9, 0, 0)
                s2 = r.call("POST", f"/api/students/{slug}/sessions", None)
                r.learn(slug, s2["session_id"], "wrong", hint_first=False, stop_after=4)
                r.call("GET", f"/api/students/{slug}")
                r.call("POST", f"/api/sessions/{s2['session_id']}/finish")

                # day 4: learn ahead until the end, all right
                mg.Clock.t = datetime(2026, 11, 5, 9, 0, 0)
                for _ in range(6):
                    d = r.call("GET", f"/api/students/{slug}")
                    if not (d["work_today"] or d["can_go_ahead"]):
                        break
                    s3 = r.call("POST", f"/api/students/{slug}/sessions", {"ahead": not d["work_today"]})
                    r.learn(slug, s3["session_id"], "right")
                    r.call("POST", f"/api/sessions/{s3['session_id']}/finish")
                r.call("GET", f"/api/students/{slug}")
                r.call("GET", f"/api/students/{slug}/history")
                r.call("GET", "/api/students")

                # self-teaching mode (Bob): open answers + exam answers graded by the student
                r.call("PUT", "/api/students/bob/settings", {"self_teaching": True})
                r.call("GET", "/api/students/bob")
                sb = r.call("POST", "/api/students/bob/sessions", {"ahead": False})
                r.learn("bob", sb["session_id"], "right")
                d = r.call("GET", "/api/students/bob")
                for i, x in enumerate(d["to_self_grade"]):
                    r.call("POST", f"/api/answers/{x['answer_id']}/self-grade", {"score": [1, 0.5, 0][i % 3]})
                if d["to_self_grade"]:
                    r.call("POST", f"/api/answers/{d['to_self_grade'][0]['answer_id']}/self-grade", {"score": 0.7})   # 400
                    r.call("POST", f"/api/answers/{d['to_self_grade'][0]['answer_id']}/self-grade", {"score": 0})     # changed
                r.call("GET", "/api/students/bob")
                r.call("GET", "/api/students/bob/history")
                r.call("POST", f"/api/sessions/{sb['session_id']}/finish")
                r.call("POST", "/api/answers/1/self-grade", {"score": 1})          # Ann: not in self-teaching mode → 400
                r.call("PUT", "/api/students/bob/settings", {"self_teaching": False})
                r.call("GET", "/api/students/bob")

                # restudy + lectures (read-only): one lesson has a script, the others fall back to their text
                r.call("GET", "/api/restudy/lessons")
                r.call("GET", f"/api/restudy/lessons?student={slug}")
                r.call("GET", "/api/restudy/lessons?student=nobody")
                for lid in ("L01", "L01R", "L02", "NOPE"):
                    r.call("GET", f"/api/restudy/lessons/{lid}")
                    r.call("GET", f"/api/restudy/lessons/{lid}/lecture")

                # repetition control: settings, snooze while a session is open, unsnooze
                mg.Clock.t = datetime(2026, 11, 9, 9, 0, 0)
                r.call("PUT", f"/api/students/{slug}/settings", {})
                r.call("PUT", f"/api/students/{slug}/settings", {"repetition_mode": "lots"})
                r.call("PUT", f"/api/students/{slug}/settings", {"session_repetition_cap": 101})
                r.call("PUT", f"/api/students/{slug}/settings", {"session_repetition_cap": -1})
                r.call("PUT", f"/api/students/{slug}/settings", {"session_repetition_cap": "x"})
                r.call("PUT", "/api/students/nobody/settings", {"repetition_mode": "off"})
                r.call("PUT", f"/api/students/{slug}/settings", {"repetition_mode": "light", "session_repetition_cap": 3, "block_new_when_struggling": True})
                r.call("GET", f"/api/students/{slug}")
                r.call("PUT", f"/api/students/{slug}/settings", {"repetition_mode": "normal", "session_repetition_cap": 0, "block_new_when_struggling": False})
                dash = r.call("GET", f"/api/students/{slug}")
                s5 = r.call("POST", f"/api/students/{slug}/sessions", {"ahead": True})
                first = r.call("GET", f"/api/sessions/{s5['session_id']}/next")
                assert first["kind"] == "repetition_intro" and first["can_snooze"] and first["snooze_days"] == [1, 3, 7], first
                sub = first["subtopic_id"]
                r.call("POST", f"/api/students/{slug}/snooze", {"subtopic_id": sub, "days": 3})
                r.call("GET", f"/api/sessions/{s5['session_id']}/next")
                r.call("GET", f"/api/students/{slug}")
                r.call("POST", f"/api/students/{slug}/snooze", {"subtopic_id": "ST99", "days": 1})
                r.call("POST", f"/api/students/{slug}/snooze", {"subtopic_id": sub, "days": 0})
                r.call("POST", f"/api/students/{slug}/snooze", {"subtopic_id": sub, "days": 31})
                r.call("POST", f"/api/students/{slug}/snooze", {"days": 1})
                r.call("POST", "/api/students/nobody/snooze", {"subtopic_id": sub, "days": 1})
                r.call("POST", f"/api/students/{slug}/snooze", {"subtopic_id": dash["due"][-1]["id"]})        # days default 1
                r.call("GET", f"/api/students/{slug}")
                r.call("DELETE", f"/api/students/{slug}/snooze/{sub}")
                r.call("DELETE", f"/api/students/{slug}/snooze/{sub}")
                r.call("DELETE", "/api/students/nobody/snooze/ST01")
                r.call("GET", f"/api/students/{slug}")
                r.call("PUT", f"/api/students/{slug}/settings", {"repetition_mode": "off"})
                r.call("GET", f"/api/students/{slug}")
                r.call("POST", f"/api/sessions/{s5['session_id']}/finish")

                # errors the UI can meet
                r.call("GET", "/api/students/nobody")
                r.call("GET", "/api/students/nobody/progress")
                r.call("GET", "/api/sessions/9999/next")
                r.call("POST", "/api/sessions/9999/finish")
                r.call("GET", "/api/questions/Q-none/hint")
                r.call("GET", "/api/exam-attempts/9999/results")
                r.call("POST", "/api/exams/NOPE/attempts", {"student": slug})
                r.call("POST", "/api/exams/NOPE/attempts", {"student": "nobody"})
                r.call("GET", "/api/answers/9999")
                r.call("GET", "/api/nothing-here")
                title = plan_title(topic.plan)
        finally:
            conn.close()
    mg.dump("api.json", {"title": title, "slug": mg.SLUG, "start": "2026-11-02T09:00:00", "steps": r.steps}, compact=True)
    print(f"{len(r.steps)} requests recorded")
    return 0


if __name__ == "__main__":
    sys.exit(main())
