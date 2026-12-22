"""Generate golden JSON for the TypeScript parity tests (android-app skill §10).

Run from the project root with the system python:
    python apps/studyapp-android/tests/make_golden.py

It imports the REAL desktop modules (tools/progress.py, apps/studyapp/grading.py, sessions.py,
progress_bridge.py, events.py, drive.py) — nothing is re-implemented here except the test driver.
Outputs go to apps/studyapp-android/tests/golden/*.json (+ golden/drive_sim/ event files).
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))

from apps.studyapp import db as dbmod  # noqa: E402
from apps.studyapp import drive as drv  # noqa: E402
from apps.studyapp import events as ev  # noqa: E402
from apps.studyapp import grading as gr  # noqa: E402
from apps.studyapp import progress_bridge as pb  # noqa: E402
from apps.studyapp import runner  # noqa: E402
from apps.studyapp import sessions as ss  # noqa: E402
from apps.studyapp.config import Topic, progress_module, slugify  # noqa: E402
from apps.studyapp.importer import import_topic  # noqa: E402
from apps.studyapp.tests import drive_sim  # noqa: E402

P = progress_module()
OUT = Path(__file__).resolve().parent / "golden"
FIXTURE_PLAN = ROOT / "apps" / "studyapp" / "tests" / "fixtures" / "plan"
SLUG = "demo"

runner.ENABLED = False   # the phone has no compiler; code answers are never run in the golden runs


# ---------------------------------------------------------------- deterministic clock

class Clock:
    t = datetime(2026, 11, 2, 9, 0, 0)

    @classmethod
    def now_str(cls) -> str:
        return cls.t.isoformat(timespec="seconds")


class FakeDate(date):
    @classmethod
    def today(cls):
        return Clock.t.date()


class FakeDateTime(datetime):
    @classmethod
    def now(cls, tz=None):
        return Clock.t


def _now() -> str:
    return Clock.now_str()


for mod in (dbmod, ss, pb):
    mod.now = _now
for mod in (ss, pb, P):
    mod.date = FakeDate
P.datetime = FakeDateTime


def dump(name: str, obj, compact: bool = False) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, indent=1, ensure_ascii=False)
    (OUT / name).write_text(text + "\n", encoding="utf-8")
    print(f"wrote golden/{name}")


# ---------------------------------------------------------------- fixture topic

# one lecture script (lesson L01); the other lessons use the fallback (their text as prose)
LECTURE_L01 = """---
id: L01
title: "Graphs and degree, spoken"
minutes: 3
sources: [S001]
---
## What a graph is
A graph is a set of vertices joined by edges [S001]. Think of **cities** and `roads` between them.

Every edge joins exactly two vertices.

## Recap
Graphs have vertices and edges. The degree counts the edges at a vertex. Add up all degrees and you get twice the edges.
"""


def new_topic(tmp: Path) -> Topic:
    t = Topic(SLUG, tmp)
    shutil.copytree(FIXTURE_PLAN, t.plan)
    (t.plan / "lectures").mkdir()
    (t.plan / "lectures" / "L01-lecture.md").write_text(LECTURE_L01, encoding="utf-8")
    res = import_topic(t)
    assert res.problems == [], res.problems
    return t


def content_dump(conn) -> dict:
    out = {}
    for table in ("content_meta", "subtopics", "lessons", "exams", "plan_days", "questions", "lectures"):
        out[table] = [dict(r) for r in conn.execute(f"SELECT * FROM {table} ORDER BY rowid")]
    out["plan_subtopics"] = [{"id": s["id"], "title": s["title"], "weight": s.get("weight", 1)}
                             for s in json.loads((FIXTURE_PLAN / "subtopics.json").read_text(encoding="utf-8"))["subtopics"]]
    return out


# ---------------------------------------------------------------- progress cases

SUBS = [{"id": "ST01", "title": "One", "weight": 3}, {"id": "ST02", "title": "Two", "weight": 2},
        {"id": "ST03", "title": "Three", "weight": 3}, {"id": "ST04", "title": "Four"}]


def rec(ts, sub, score, diff=2, **kw):
    r = {"ts": ts, "subtopic": sub, "question_id": kw.pop("qid", f"{sub}-Q"), "score": score}
    if diff is not None:
        r["difficulty"] = diff
    r.update(kw)
    return r


def progress_cases() -> list[dict]:
    cases = []
    cases.append(("no answers", SUBS, [], "2026-11-23"))
    cases.append(("no subtopics, no answers", [], [], "2026-11-23"))
    cases.append(("single right", SUBS, [rec("2026-11-20T10:00:00", "ST01", 1.0)], "2026-11-23"))
    cases.append(("single wrong due today", SUBS, [rec("2026-11-23T10:00:00", "ST02", 0.0)], "2026-11-23"))
    cases.append(("hint half scores", SUBS, [rec(f"2026-11-20T10:0{i}:00", "ST01", 0.5, 1) for i in range(4)], "2026-11-23"))
    # mastery threshold: 5 attempts all right at difficulty 3 → recent 16/17 ≥ .85 → mastered
    cases.append(("mastered at 5 attempts", SUBS, [rec(f"2026-11-1{i}T08:00:00", "ST03", 1.0, 3) for i in range(5)], "2026-11-21"))
    cases.append(("4 attempts not yet mastered", SUBS, [rec(f"2026-11-1{i}T08:00:00", "ST03", 1.0, 3) for i in range(4)], "2026-11-21"))
    # window of 10: old wrong answers fall out of the window
    hist = [rec(f"2026-11-01T08:{i:02d}:00", "ST01", 0.0, 2) for i in range(6)] + \
           [rec(f"2026-11-02T08:{i:02d}:00", "ST01", 1.0, 2) for i in range(10)]
    cases.append(("window drops old answers", SUBS, hist, "2026-11-09"))
    # intervals around today: developing (1 day), proficient (3), mastered (7)
    for today in ("2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-17"):
        cases.append((f"intervals today={today}", SUBS, [
            rec("2026-11-10T23:59:59", "ST01", 1.0, 2), rec("2026-11-10T09:00:00", "ST01", 0.0, 1),       # developing-ish
            rec("2026-11-10T10:00:00", "ST02", 1.0, 2), rec("2026-11-10T11:00:00", "ST02", 1.0, 2),       # proficient
            *[rec(f"2026-11-10T12:0{i}:00", "ST03", 1.0, 3) for i in range(6)],                            # mastered
            rec("2026-11-10T13:00:00", "ST04", 0.0, 3),                                                    # struggling
        ], today))
    # unknown subtopics are appended sorted; missing difficulty defaults to 2; unsorted ts; equal ts keep file order
    cases.append(("unknown subtopics + defaults + ties", SUBS, [
        rec("2026-11-05T10:00:00", "ZZ9", 1.0, None), rec("2026-11-05T10:00:00", "AA1", 0.0, None),
        rec("2026-11-04T10:00:00", "ST02", 0.5, 1), rec("2026-11-03T10:00:00", "ST02", 1.0, 3),
        rec("2026-11-05T10:00:00", "ST02", 0.0, 2), rec("2026-11-05T10:00:00", "ST02", 1.0, 2),
    ], "2026-11-06"))
    # rounding edge cases (recent values with long binary expansions)
    cases.append(("rounding", SUBS, [rec(f"2026-11-0{i + 1}T10:00:00", "ST0" + str(1 + i % 4), [1.0, 0.5, 0.0][i % 3], 1 + i % 3)
                                     for i in range(9)], "2026-11-09"))
    cases.append(("repetitions ladder", SUBS, [
        rec("2026-11-01T10:00:00", "ST01", 1.0, 1), rec("2026-11-01T10:01:00", "ST01", 0.5, 2), rec("2026-11-01T10:02:00", "ST01", 0.0, 3),
        rec("2026-11-01T10:00:00", "ST02", 0.0, 3), rec("2026-11-01T10:01:00", "ST02", 0.0, 3),
        rec("2026-11-01T10:00:00", "ST03", 1.0, 1), rec("2026-11-01T10:00:00", "ST03", 0.5, 1),
    ], "2026-11-01"))
    # re-graded answers: the correction replaces the original in place; same id on another question is not touched
    cases.append(("regrades", SUBS, [
        rec("2026-11-01T10:00:00", "ST01", 1.0, 2, qid="A", answer_id=1), rec("2026-11-01T10:01:00", "ST01", 0.0, 3, qid="B", answer_id=2),
        rec("2026-11-01T10:00:00", "ST01", 0.0, 2, qid="A", answer_id=1, regrade=True),
        rec("2026-11-01T10:01:00", "ST01", 0.5, 3, qid="B", answer_id=2, regrade=True),
        rec("2026-11-01T10:01:00", "ST01", 1.0, 3, qid="B", answer_id=2, regrade=True),
        rec("2026-11-02T10:00:00", "ST02", 1.0, 1, qid="C", answer_id=1), rec("2026-11-02T10:00:00", "ST02", 0.5, 1, qid="D"),
    ], "2026-11-03"))
    # 30 random-but-fixed histories
    import random
    rnd = random.Random(20261123)
    for k in range(30):
        n = rnd.randint(0, 25)
        hist = []
        for _ in range(n):
            d = rnd.randint(1, 20)
            hist.append(rec(f"2026-11-{d:02d}T{rnd.randint(0, 23):02d}:{rnd.randint(0, 59):02d}:00",
                            rnd.choice(["ST01", "ST02", "ST03", "ST04", "X1"]), rnd.choice([0.0, 0.5, 1.0]),
                            rnd.choice([1, 2, 3, None])))
        cases.append((f"random {k}", SUBS, hist, f"2026-11-{rnd.randint(1, 28):02d}"))

    out = []
    with tempfile.TemporaryDirectory() as tmp:
        for name, subs, answers, today in cases:
            root = Path(tmp) / f"c{len(out)}"
            sd = root / "students" / "s"
            sd.mkdir(parents=True)
            (root / "plan").mkdir()
            (root / "plan" / "subtopics.json").write_text(json.dumps({"subtopics": subs}), encoding="utf-8")
            (sd / "answers.jsonl").write_text("".join(json.dumps(a) + "\n" for a in answers), encoding="utf-8")
            (sd / "progress.json").write_text(json.dumps({"lessons_completed": ["L01"]}), encoding="utf-8")
            Clock.t = datetime.fromisoformat(today + "T12:34:56")
            prog = P.compute(sd)
            out.append({"name": name, "subtopics": subs, "answers": answers, "lessons_completed": ["L01"], "today": today,
                        "updated": Clock.now_str(), "expected": prog,
                        "due": [[k, v] for k, v in P.due_list(prog)]})
    return out


# ---------------------------------------------------------------- grading cases

def grading_cases(conn) -> dict:
    qs = [dict(r) for r in conn.execute("SELECT * FROM questions ORDER BY rowid")]
    synthetic = [
        {"id": "S-1", "type": "mcq", "answer_key": "(b) because", "options": json.dumps([{"key": "B", "text": "Bee"}]), "accept": "[]"},
        {"id": "S-2", "type": "mcq", "answer_key": "no letter", "options": "[]", "accept": "[]"},
        {"id": "S-3", "type": "true-false", "answer_key": "False — it is not", "options": "[]", "accept": "[]"},
        {"id": "S-4", "type": "short", "answer_key": "x", "options": "[]", "accept": json.dumps(["Two  Edges.", "שתיים", "2"])},
        {"id": "S-5", "type": "short", "answer_key": "x", "options": "[]", "accept": "[]"},
        {"id": "S-6", "type": "explain", "answer_key": "x", "options": "[]", "accept": None},
    ]
    responses = ["", "   ", "C", "c", "(C) loops", "C) loops", "Cat", "C1", "C_", "C-", "Cא", "C.", " (d)", "A", "B", "b ",
                 "true", "True.", "t", "yes", "no", "F", "false!", "nope", "2", " two   edges!! ", "Two Edges.", "two edges;",
                 "שתיים", " two edges　", "x\x1ctwo", "2.", "3", "anything at all", "because 2|E|", "Bé"]
    out = []
    for q in qs + synthetic:
        for resp in responses:
            for hint in (False, True):
                ag = gr.auto_grade(q, resp)
                # progress_bridge.grade_answer(grader="auto") composition, verbatim
                empty = not resp.strip()
                score = gr.auto_grade(q, resp) if not empty else 0.0
                if score is None:
                    combined = {"score": None, "feedback": None}
                else:
                    score = gr.apply_hint_cap(score, hint)
                    try:
                        fb = "No answer given." if empty else gr.auto_feedback(q, score)
                        combined = {"score": score, "feedback": fb or ""}
                    except AttributeError as e:
                        combined = {"error": type(e).__name__}
                out.append({"q": {k: q[k] for k in ("id", "type", "answer_key", "options", "accept")},
                            "response": resp, "hint_used": hint, "auto_grade": ag, "combined": combined})
    strings = ["", "  A  b\tc  ", "Done.!;,", "ÉCOLE", "x y", "a,b,", " lead"]
    return {
        "cases": out,
        "normalize": [[s, gr.normalize(s)] for s in strings + responses],
        "tf_value": [[s, gr.tf_value(s)] for s in strings + responses],
        "key_letter": [[s, gr.key_letter(s)] for s in strings + responses + [q["answer_key"] for q in qs]],
        "slugify": [[s, slugify(s)] for s in ["Ann Lee", "  Ann   Lee ", "José Ñúñez", "דוד כהן", "a_b  c--d", "!!!", "O'Brien-Smith", "x y"]],
        "round": [[x, n, round(x, n)] for x, n in [(0.5, 0), (1.5, 0), (2.5, 0), (0.125, 2), (0.375, 2), (2.675, 2), (0.0005, 3),
                                                     (0.6666666666666666, 3), (0.8333333333333334, 3), (62.5, 0), (12.25, 1),
                                                     (100 * 5 / 7, 1), (100 * 2 / 3, 1), (0.1235, 3), (0.1245, 3), (1e-7, 3)]],
    }


# ---------------------------------------------------------------- session scenarios

def key_for(conn, qid):
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (qid,)).fetchone()
    if q["type"] == "mcq":
        return q["answer_key"].strip()[0]
    if q["type"] == "true-false":
        return q["answer_key"].split()[0].lower()
    acc = json.loads(q["accept"])
    return acc[0] if acc else q["answer_key"]


def wrong_for(conn, qid):
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (qid,)).fetchone()
    if q["type"] == "mcq":
        right = q["answer_key"].strip()[0]
        return next(l for l in "ABCD" if l != right)
    if q["type"] == "true-false":
        return "false" if q["answer_key"].lower().startswith("t") else "true"
    return "definitely wrong 12345"


def item_view(r):
    return None if r is None else {"seq": r["seq"], "kind": r["kind"], "ref_id": r["ref_id"], "origin": r["origin"], "status": r["status"]}


class Driver:
    """Executes atomic steps on the real Python code and records (step, output)."""

    def __init__(self, conn, topic):
        self.conn, self.topic = conn, topic
        self.steps: list[dict] = []
        self.student = None
        self.session = None
        self.attempt = None
        self.counter = 0

    # -------------------------------------------------- helpers
    def refresh(self):
        if self.student is not None:
            self.student = self.conn.execute("SELECT * FROM students WHERE id = ?", (self.student["id"],)).fetchone()
        if self.session is not None:
            self.session = self.conn.execute("SELECT * FROM sessions WHERE id = ?", (self.session["id"],)).fetchone()

    def next_row(self):
        if self.session is None:
            return None
        return self.conn.execute("SELECT * FROM session_items WHERE session_id = ? AND status = 'todo' ORDER BY seq LIMIT 1",
                                 (self.session["id"],)).fetchone()

    def items(self):
        return [item_view(r) for r in self.conn.execute(
            "SELECT * FROM session_items WHERE session_id = ? ORDER BY seq, id", (self.session["id"],))]

    def prog(self):
        p = pb.progress(self.topic, self.student["slug"])
        return {"lessons_completed": p["lessons_completed"], "summary": p["summary"], "subtopics": p["subtopics"], "updated": p["updated"]}

    def respond(self, policy, qid):
        if policy == "right":
            return key_for(self.conn, qid)
        if policy == "wrong":
            return wrong_for(self.conn, qid)
        if policy == "alt":
            self.counter += 1
            return key_for(self.conn, qid) if self.counter % 2 else wrong_for(self.conn, qid)
        if policy == "pending":
            q = self.conn.execute("SELECT type FROM questions WHERE id = ?", (qid,)).fetchone()
            return "a free text answer" if q["type"] in ("short", "explain", "exercise") else key_for(self.conn, qid)
        if policy == "empty":
            return ""
        raise ValueError(policy)

    # -------------------------------------------------- atomic step
    def do(self, step: dict):
        op = step["op"]
        c = self.conn
        if op == "clock":
            Clock.t = datetime.fromisoformat(step["now"])
            out = None
        elif op == "student":
            row, created = pb.ensure_student(c, self.topic, step["name"])
            self.student = row
            out = {"slug": row["slug"], "created": created, "start_date": row["start_date"]}
        elif op == "start":
            s, resumed = ss.start_or_resume(c, self.topic, self.student, ahead=step.get("ahead", False))
            self.session = s
            out = {"number": s["number"], "plan_day": s["plan_day"], "resumed": resumed, "status": s["status"],
                   "snapshot": json.loads(s["start_snapshot"]), "items": self.items()}
        elif op == "complete":
            ss.complete_item(c, self.session["id"], self.next_row()["id"])
            out = None
        elif op == "answer":
            item = self.next_row()
            r = ss.answer_item(c, self.topic, self.session, self.student, item["id"], step["response"])
            out = {k: r[k] for k in ("status", "score", "feedback", "hint_used", "reteach")}
        elif op == "hint":
            r = ss.request_hint(c, self.student, self.session["id"] if self.session else None, step["qid"])
            out = {"available": r["available"]}
        elif op == "exam_start":
            r = ss.start_exam(c, self.student, self.session["id"] if self.session else None, step["exam"])
            self.attempt = r["attempt_id"]
            out = {"exam": r["exam"], "questions": [q["id"] for q in r["questions"]], "saved": r["saved"]}
        elif op == "exam_save":
            ss.save_exam_answer(c, self.attempt, step["qid"], step["response"])
            out = None
        elif op == "exam_submit":
            r = ss.submit_exam(c, self.topic, self.attempt, step.get("responses") or {})
            out = {"exam": r["exam"], "score": r["score"], "passed": r["passed"], "pending": r["pending"],
                   "by_subtopic": r["by_subtopic"],
                   "items": [{k: i[k] for k in ("question_id", "subtopic_id", "response", "score", "status", "feedback")} for i in r["items"]]}
        elif op == "finish":
            r = ss.finish_session(c, self.topic, self.session, self.student)
            out = {k: r[k] for k in ("session", "already_finished", "lessons_completed", "summary") if k in r}
        elif op == "note":
            body = step["text"]
            with c:
                nid = c.execute("INSERT INTO tutor_notes (student_id, subtopic_id, body_md, created_at) VALUES (?,?,?,?)",
                                (self.student["id"], step.get("subtopic"), body, _now())).lastrowid
                active = ss.active_session(c, self.student["id"])
                if active:
                    cur = c.execute("SELECT MIN(seq) FROM session_items WHERE session_id = ? AND status = 'todo'", (active["id"],)).fetchone()[0]
                    seq = (cur - 0.5) if cur is not None else 1e6
                    c.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                              (active["id"], seq, "tutor_note", str(nid), "tutor"))
            out = {"note_id": nid}
        elif op == "grade":
            aid = c.execute("SELECT id FROM answers WHERE student_id = ? AND question_id = ? ORDER BY id DESC LIMIT 1",
                            (self.student["id"], step["qid"])).fetchone()[0]
            a = pb.grade_answer(c, self.topic, aid, score=step["score"], feedback=step["feedback"], grader="teacher")
            out = {"answer_id": aid, "score": a["score"], "grader": a["grader"]}
        elif op == "self_mode":
            pb.set_self_teaching(c, self.student["slug"], step["on"])
            out = None
        elif op == "self_grade":
            aid = c.execute("SELECT id FROM answers WHERE student_id = ? AND question_id = ? ORDER BY id DESC LIMIT 1",
                            (self.student["id"], step["qid"])).fetchone()[0]
            a = pb.self_grade(c, self.topic, aid, step["score"])
            out = {"answer_id": aid, "score": a["score"], "grader": a["grader"], "feedback": a["feedback"]}
        elif op == "insert_item":
            with c:
                c.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                          (self.session["id"], step["seq"], step["kind"], step["ref"], step["origin"]))
            out = None
        elif op == "settings":
            pb.update_profile(c, self.student["slug"], step["changes"])
            out = None
        elif op == "snooze":
            out = ss.snooze_subtopic(c, self.student, step["subtopic"], step["days"])
        elif op == "unsnooze":
            ss.unsnooze_subtopic(c, self.student, step["subtopic"])
            out = None
        elif op == "max_struggling":
            ss.MAX_STRUGGLING_FOR_NEW = step["n"]
            out = None
        elif op == "due":
            prog = pb.progress(self.topic, self.student["slug"])
            out = {"settings": ss.repetition_settings(self.student), "snoozed": ss.snooze_list(c, self.student["id"]),
                   "due": [[k, v["level"], v["repetitions_required"]] for k, v in ss.effective_due(c, self.student, prog)]}
        elif op == "progress":
            out = self.prog()
        elif op == "items":
            out = self.items()
        elif op == "mirror":
            out = [json.loads(l) for l in (self.topic.student_dir(self.student["slug"]) / "answers.jsonl")
                   .read_text(encoding="utf-8").splitlines() if l.strip()]
        else:
            raise ValueError(op)
        self.refresh()
        nxt = item_view(self.next_row()) if self.session is not None else None
        self.steps.append({"step": step, "out": out, "next": nxt})
        return out

    # -------------------------------------------------- macros (expanded into atomic steps)
    def tick(self, minutes=1):
        self.do({"op": "clock", "now": (Clock.t + timedelta(minutes=minutes)).isoformat(timespec="seconds")})

    def day(self, d: int, hh: int = 9):
        self.do({"op": "clock", "now": f"2026-11-{d:02d}T{hh:02d}:00:00"})

    def walk(self, policy="right", stop_at_exam=False, exam_policy=None, tick=True):
        for _ in range(300):
            item = self.next_row()
            if item is None:
                return
            if item["kind"] in ("lesson_chunk", "repetition_intro", "tutor_note"):
                self.do({"op": "complete"})
            elif item["kind"] == "question":
                if tick:
                    self.tick()
                self.do({"op": "answer", "response": self.respond(policy, item["ref_id"])})
            elif item["kind"] == "exam":
                if stop_at_exam:
                    return
                st = self.do({"op": "exam_start", "exam": item["ref_id"]})
                for qid in st["questions"]:
                    if tick:
                        self.tick()
                    self.do({"op": "exam_save", "qid": qid, "response": self.respond(exam_policy or policy, qid)})
                self.do({"op": "exam_submit"})
        raise AssertionError("session did not end")


def scenarios() -> list[dict]:
    defs = {}

    def scenario(fn):
        defs[fn.__name__] = fn
        return fn

    @scenario
    def all_right_over_days(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "  Ann   Lee "})
        d.do({"op": "student", "name": "ann lee"})
        d.do({"op": "start"})
        d.walk("right")
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.do({"op": "start"})                      # same day: nothing new
        d.do({"op": "finish"})
        for day in (3, 4, 5, 6, 8, 9, 12):
            d.day(day)
            d.do({"op": "start"})
            d.walk("right")
            d.do({"op": "finish"})
            d.do({"op": "progress"})
        d.do({"op": "mirror"})

    @scenario
    def all_wrong_then_ahead(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "Bo"})
        d.do({"op": "start"})
        d.walk("wrong")
        d.do({"op": "finish"})
        d.do({"op": "start", "ahead": True})
        d.walk("alt")
        d.do({"op": "finish"})
        d.day(3)
        d.do({"op": "start", "ahead": True})
        d.walk("wrong")
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.day(4)
        d.do({"op": "start"})
        d.walk("alt")
        d.do({"op": "finish"})
        d.do({"op": "progress"})

    @scenario
    def pending_hints_notes_grades(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "Cy"})
        d.do({"op": "start"})
        d.do({"op": "hint", "qid": "L01-Q3"})
        d.do({"op": "hint", "qid": "L01-Q3"})
        d.do({"op": "hint", "qid": "L01-Q1"})
        d.do({"op": "note", "subtopic": "ST02", "text": "Think of **edge ends**."})
        d.walk("pending", stop_at_exam=True)
        d.do({"op": "grade", "qid": "L01-Q2", "score": 1.0, "feedback": "OK"})
        d.do({"op": "grade", "qid": "L01-Q4", "score": 0.5, "feedback": "Add the parity step."})
        d.do({"op": "progress"})
        d.walk("pending")
        d.do({"op": "finish"})
        d.do({"op": "finish"})                     # already finished
        d.do({"op": "note", "subtopic": None, "text": "General advice."})
        d.day(3)
        d.do({"op": "start"})
        d.walk("alt")
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.do({"op": "mirror"})

    @scenario
    def self_teaching(d: Driver):
        """Self-teaching mode: open answers self-graded at once (with a hint cap), an exam self-graded after submit."""
        d.day(2)
        d.do({"op": "student", "name": "Sol"})
        d.do({"op": "self_mode", "on": True})
        d.do({"op": "start"})
        d.do({"op": "hint", "qid": "L01-Q4"})
        scores = [1.0, 0.5, 0.0]
        for _ in range(300):
            item = d.next_row()
            if item is None:
                break
            if item["kind"] == "question":
                d.tick()
                out = d.do({"op": "answer", "response": d.respond("pending", item["ref_id"])})
                if out["status"] == "pending":
                    d.do({"op": "self_grade", "qid": item["ref_id"], "score": scores[0]})
                    scores.append(scores.pop(0))
            elif item["kind"] == "exam":
                st = d.do({"op": "exam_start", "exam": item["ref_id"]})
                for qid in st["questions"]:
                    d.tick()
                    d.do({"op": "exam_save", "qid": qid, "response": d.respond("pending", qid)})
                res = d.do({"op": "exam_submit"})
                for it in res["items"]:
                    if it["status"] == "pending":
                        d.do({"op": "self_grade", "qid": it["question_id"], "score": scores[0]})
                        scores.append(scores.pop(0))
                d.do({"op": "self_grade", "qid": res["items"][-1]["question_id"], "score": 1.0})                     if res["items"][-1]["status"] == "pending" else None
            else:
                d.do({"op": "complete"})
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.do({"op": "mirror"})

    @scenario
    def remedial_insertion(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "Dee"})
        d.do({"op": "start"})
        d.do({"op": "insert_item", "seq": 0.1, "kind": "question", "ref": "Q-L01-4", "origin": "repetition"})
        d.do({"op": "insert_item", "seq": 0.2, "kind": "question", "ref": "Q-L01-5", "origin": "repetition"})
        d.tick()
        d.do({"op": "answer", "response": "A"})
        d.tick()
        d.do({"op": "answer", "response": "true"})
        d.do({"op": "items"})
        d.walk("wrong")
        d.do({"op": "items"})
        d.do({"op": "finish"})
        d.do({"op": "start", "ahead": True})
        d.walk("wrong")
        d.do({"op": "finish"})

    @scenario
    def resume_and_partial_exam(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "Eve"})
        d.do({"op": "start"})
        d.do({"op": "complete"})
        d.do({"op": "start"})                      # resumed
        d.walk("alt", stop_at_exam=True)
        d.do({"op": "exam_start", "exam": "Q-L01"})
        d.do({"op": "exam_save", "qid": "Q-L01-2", "response": "B"})
        d.do({"op": "exam_start", "exam": "Q-L01"})  # resumes the attempt, shows saved
        d.tick()
        d.do({"op": "exam_submit", "responses": {"Q-L01-1": "true"}})
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.day(3, 18)
        d.do({"op": "start"})
        d.walk("right", exam_policy="empty")
        d.do({"op": "finish"})
        d.day(30)
        d.do({"op": "start"})
        d.walk("right", stop_at_exam=True)
        d.do({"op": "finish"})                     # exam skipped
        d.do({"op": "start", "ahead": True})
        d.walk("alt")
        d.do({"op": "finish"})
        d.do({"op": "progress"})

    @scenario
    def same_second_answers(d: Driver):
        d.day(2)
        d.do({"op": "student", "name": "Fay"})
        d.do({"op": "start", "ahead": True})
        d.walk("alt", tick=False)
        d.do({"op": "finish"})
        d.do({"op": "start", "ahead": True})
        d.walk("alt", tick=False)
        d.do({"op": "finish"})
        d.do({"op": "progress"})
        d.do({"op": "mirror"})

    @scenario
    def repetition_control(d: Driver):
        """Modes (off / cap / light), snooze + unsnooze, hold-back of new lessons; settings per student."""
        d.day(2)
        d.do({"op": "student", "name": "Gus"})
        d.do({"op": "due"})
        d.do({"op": "start"})
        d.walk("wrong")
        d.do({"op": "finish"})
        d.do({"op": "due"})
        d.day(3)
        d.do({"op": "settings", "changes": {"repetition_mode": "off"}})
        d.do({"op": "due"})
        d.do({"op": "start", "ahead": True})        # no repetition items
        d.walk("wrong")                              # two wrong in a row: no remedial insertion in off mode
        d.do({"op": "items"})
        d.do({"op": "finish"})
        d.day(4)
        d.do({"op": "settings", "changes": {"repetition_mode": "normal", "session_repetition_cap": 2}})
        d.do({"op": "start", "ahead": True})
        intros = [i["ref_id"] for i in d.items() if i["kind"] == "repetition_intro" and i["status"] == "todo" and i["origin"] == "repetition"]
        if intros:
            d.do({"op": "snooze", "subtopic": intros[0], "days": 1})
            d.do({"op": "items"})
            d.do({"op": "due"})
        d.walk("alt")
        d.do({"op": "finish"})
        d.day(5)
        d.do({"op": "settings", "changes": {"repetition_mode": "light", "session_repetition_cap": 0}})
        d.do({"op": "due"})
        d.do({"op": "start", "ahead": True})
        d.walk("wrong")
        d.do({"op": "finish"})
        d.day(7)
        d.do({"op": "due"})
        d.do({"op": "start", "ahead": True})
        d.walk("alt")
        d.do({"op": "finish"})
        d.day(8)
        if intros:
            d.do({"op": "snooze", "subtopic": intros[0], "days": 7})
            d.do({"op": "due"})
            d.do({"op": "unsnooze", "subtopic": intros[0]})
        d.do({"op": "settings", "changes": {"repetition_mode": "normal", "block_new_when_struggling": True}})
        d.do({"op": "max_struggling", "n": 0})
        d.do({"op": "due"})
        d.do({"op": "start", "ahead": True})        # struggling subtopics hold the new lessons back
        d.do({"op": "items"})
        d.walk("right")
        d.do({"op": "finish"})
        d.do({"op": "max_struggling", "n": 4})
        d.do({"op": "progress"})

    out = []
    for name, fn in defs.items():
        with tempfile.TemporaryDirectory() as tmp:
            topic = new_topic(Path(tmp))
            conn = dbmod.connect(topic.db_path)
            drv_ = Driver(conn, topic)
            ss.MAX_STRUGGLING_FOR_NEW = 4
            fn(drv_)
            ss.MAX_STRUGGLING_FOR_NEW = 4
            conn.close()
            out.append({"name": name, "steps": drv_.steps})
    return out


# ---------------------------------------------------------------- Drive: desktop sync of simulated phones

def drive_sim_golden() -> dict:
    sim_dir = OUT / "drive_sim"
    if sim_dir.exists():
        shutil.rmtree(sim_dir)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        Clock.t = datetime(2026, 11, 20, 9, 0, 0)
        topic = new_topic(tmp / "topics")
        drive = tmp / "drive"
        sc = drive_sim.concurrent_scenario(drive, SLUG)
        lay = ev.Layout(drive)
        # teacher grades the pending answer twice (latest wins) and writes a note
        pend = sc["pending"]
        for seq, (ts, score) in enumerate((("2026-11-21T08:00:00Z", 0.5), ("2026-11-21T09:00:00Z", 1.0)), 1):
            ev.append_event(lay.grades(SLUG), ev.make_event("grade", course=SLUG, student="ann-lee", device=ev.TEACHER_DEVICE,
                                                            seq=seq, ts=ts, session=pend["session"],
                                                            data={"answer_event_id": pend["id"], "score": score, "feedback": f"graded {score}"}))
        ev.append_event(lay.notes(SLUG), ev.make_event("note", course=SLUG, student="ann-lee", device=ev.TEACHER_DEVICE, seq=3,
                                                       ts="2026-11-21T09:30:00Z", session=None,
                                                       data={"note_id": 1, "subtopic": "ST02", "body_md": "Count edge ends."}))
        # damage: a duplicated line in b's file, a truncated last line in a's file, one invalid line
        bfile, afile = sc["b"].path, sc["a"].path
        blines = bfile.read_text(encoding="utf-8").splitlines(keepends=True)
        bfile.write_text("".join(blines[:2] + ["{not json}\n"] + blines[1:]), encoding="utf-8")
        with afile.open("a", encoding="utf-8", newline="\n") as f:
            f.write('{"v":1,"id":"trunc')
        # copy the Drive folder into the golden dir (TS reads the same bytes)
        shutil.copytree(drive, sim_dir)
        teacher = ev.read_teacher(lay, SLUG)
        log = ev.read_student(lay, "ann-lee", SLUG, [g for g in teacher.events if g["student"] == "ann-lee"])
        counts = drv.sync_course(topic, drive)
        sd = topic.student_dir("ann-lee")
        mirror = [json.loads(l) for l in (sd / "answers.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
        Clock.t = datetime(2026, 11, 22, 12, 0, 0)
        prog = P.compute(sd)
        return {
            "student": "ann-lee", "course": SLUG, "today": "2026-11-22", "updated": Clock.now_str(),
            "teacher": {"events": teacher.events, "invalid": teacher.invalid, "truncated": teacher.truncated},
            "log": {"events": log.events, "files": log.files, "duplicates": log.duplicates, "invalid": log.invalid,
                    "truncated": log.truncated, "foreign": log.foreign},
            "sync_counts": dict(counts) if isinstance(counts, dict) else str(counts),
            "desktop_mirror": mirror,
            "desktop_progress": prog,
            "plan_subtopics": json.loads((FIXTURE_PLAN / "subtopics.json").read_text(encoding="utf-8"))["subtopics"],
        }


# ---------------------------------------------------------------- desktop progress → phone (feedback v2)

DESKTOP_OFFSET_MIN = 120          # the PC's zone in this golden (UTC+2): makes the golden machine-independent


def desktop_sync_golden() -> dict:
    """A student studies on the PC (real sessions.py): pending answer, hint, quiz, teacher grade, an
    unfinished session. Recorded: the events drive.desktop_events exports for the phone, and the PC's
    own progress / answers.jsonl, which the phone must reproduce from those events."""
    from datetime import timezone
    drv.LOCAL_TZ = timezone(timedelta(minutes=DESKTOP_OFFSET_MIN))
    try:
        with tempfile.TemporaryDirectory() as tmp:
            topic = new_topic(Path(tmp))
            conn = dbmod.connect(topic.db_path)
            try:
                d = Driver(conn, topic)
                d.day(2)
                d.do({"op": "student", "name": "Ann Lee"})
                d.do({"op": "start"})
                qid = conn.execute("""SELECT i.ref_id FROM session_items i JOIN questions q ON q.id = i.ref_id
                                      WHERE i.session_id = ? AND i.kind = 'question' AND q.hint != '' ORDER BY i.seq LIMIT 1""",
                                   (d.session["id"],)).fetchone()[0]
                d.do({"op": "hint", "qid": qid})
                d.walk("pending")
                d.do({"op": "finish"})
                d.day(3)
                pending = [r[0] for r in conn.execute("SELECT question_id FROM answers WHERE score IS NULL ORDER BY id")]
                if pending:
                    d.do({"op": "grade", "qid": pending[0], "score": 0.5, "feedback": "Half way there."})
                d.do({"op": "start"})
                d.walk("alt")
                d.do({"op": "finish"})
                d.day(4)
                d.do({"op": "start", "ahead": True})
                for _ in range(10):                          # an unfinished session: a couple of items only
                    item = d.next_row()
                    if item is None or item["kind"] == "question":
                        break
                    d.do({"op": "complete"})
                if d.next_row() is not None and d.next_row()["kind"] == "question":
                    d.tick()
                    d.do({"op": "answer", "response": d.respond("right", d.next_row()["ref_id"])})
                student = conn.execute("SELECT * FROM students WHERE slug = 'ann-lee'").fetchone()
                events = drv.desktop_events(conn, topic, student)
                Clock.t = datetime(2026, 11, 5, 12, 0, 0)
                prog = d.prog()
                mirror = d.do({"op": "mirror"})
                sessions = [dict(r) for r in conn.execute("SELECT number, plan_day, started_at, ended_at FROM sessions ORDER BY id")]
                attempts = [dict(r) for r in conn.execute("SELECT exam_id, started_at, submitted_at, score FROM exam_attempts "
                                                          "WHERE submitted_at IS NOT NULL ORDER BY id")]
                hints = conn.execute("SELECT COUNT(*) FROM hint_requests").fetchone()[0]
                pending_n = conn.execute("SELECT COUNT(*) FROM answers WHERE score IS NULL").fetchone()[0]
            finally:
                conn.close()
    finally:
        drv.LOCAL_TZ = None
    return {"offset_minutes": DESKTOP_OFFSET_MIN, "now": Clock.now_str(), "today": Clock.now_str()[:10],
            "student": {"name": student["name"], "slug": student["slug"], "start_date": student["start_date"]},
            "events": events, "desktop_progress": prog, "desktop_mirror": mirror, "sessions": sessions,
            "attempts": attempts, "hints": hints, "pending": pending_n}


# ---------------------------------------------------------------- restudy text (lectures.py)

SPOKEN_CASES = [
    "A graph [S001] has **vertices** and *edges*, see [the docs](http://x.example/a_b) and `deg(v)`.",
    "Cited twice [S001, S004] and [ S003 p.4 ] then <a href=\"#s\">linked</a> text .",
    "snake_case_name and 2*3*4 and __dunder__ and _lead_ and *one* **two** ***three***",
    "# Heading\n## Another ##\n- item one\n* item two\n1. numbered\n2) other\n> quoted line",
    "▶ Check: L01-Q1 ✓ done ✗ no 🔊 listen 🎧 audio • dot",
    "Code ```x = 1\nprint(x)``` inline and ![alt](img.png) image, space before comma , and period .",
    "Привет, **мир**! Это [ссылка](http://a) и `код` [S002].",
    "שלום עולם, זה **טקסט** [S003] עם `קוד`.",
    "tabs\tand\u00a0nbsp and \u2003em space   multiple   spaces ;  ok ?",
    "",
    "   ",
    "a",
]
LESSON_CASES = [
    "## Theory\n### One\nSome *text* [S001].\n\n- bullet a\n- bullet b\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```cpp\nint x;\n```\n\n▶ Check: Q1\n\n## Check questions\n### Q1\n- type: short\n\n## Summary\nDone.\n",
    "Intro text without heading.\n\n#### Deep heading\nText after.\n\n~~~python\nprint(1)\n~~~\n\n    ► Check line indented\nLast.\n\n\n\n\nMany blanks.",
    "## Questions\nQ list\n## Quiz\nQuiz stuff\n## After\nKept? Yes.\n",
    "# Title #\n## הקדמה\nטקסט בעברית עם **הדגשה**.\n## Введение\nТекст на русском.\n1. first\n2. second\n",
    "```\nunterminated fence\n## Check questions in code\n▶ not dropped\n",
    "a\rb\u2028c\x0bd\n\n\nx",
    "",
]


def restudy_cases() -> dict:
    from apps.studyapp import lectures as lec
    lessons = list(LESSON_CASES)
    for rel in ("advanced-cpp_collection/plan/lessons/L01-move-and-forwarding.md",
                "git_collection/plan/lessons/L01-what-is-version-control.md"):
        f = ROOT / "topics" / rel
        cands = [f] if f.exists() else sorted((ROOT / "topics" / rel.split("/")[0] / "plan" / "lessons").glob("L01*.md"))
        if cands:                                     # real lessons (public courses only), cut at a line boundary
            text = cands[0].read_text(encoding="utf-8")[:6000]
            lessons.append(text[:text.rfind("\n")] + "\n")
    return {
        "spoken": [{"md": t, "out": lec.spoken_text(t)} for t in SPOKEN_CASES],
        "lessons": [{"md": t, "restudy_md": lec.restudy_md(t), "restudy_html": lec.restudy_html(t),
                     "parts": lec.lesson_prose_parts(t)} for t in lessons],
    }


def main() -> int:
    with tempfile.TemporaryDirectory() as tmp:
        topic = new_topic(Path(tmp))
        conn = dbmod.connect(topic.db_path)
        try:
            dump("content.json", content_dump(conn))
            dump("grading.json", grading_cases(conn), compact=True)
        finally:
            conn.close()
    dump("restudy.json", restudy_cases(), compact=True)
    dump("progress.json", progress_cases())
    dump("sessions.json", scenarios(), compact=True)
    dump("drive_sim.json", drive_sim_golden())
    dump("desktop_sync.json", desktop_sync_golden())
    return 0


if __name__ == "__main__":
    sys.exit(main())
