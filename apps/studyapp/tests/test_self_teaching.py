"""Self-teaching mode ("I am my own teacher"): a student without a teacher grades their own open answers
right after seeing the model answer and the grading notes; the score counts at once (grader 'self')."""
import json

import pytest

from apps.studyapp import __main__ as cli
from apps.studyapp import drive as dr
from apps.studyapp import events as ev
from apps.studyapp import progress_bridge as pb

from .conftest import key_for, new_student, start
from .drive_sim import Clock, Device

EXPLAIN = "Every edge adds two to the degree sum."


def answer_until(client, conn, slug, sid, target, response, hint=False):
    """Walk the session; right answers until `target`, which gets `response`. Returns its answer JSON."""
    for _ in range(100):
        it = client.get(f"/api/sessions/{sid}/next").json()
        if it["kind"] == "question":
            qid = it["question"]["id"]
            if qid == target and hint:
                client.get(f"/api/questions/{qid}/hint", params={"session_id": sid})
            r = client.post(f"/api/questions/{qid}/answer", json={"session_id": sid, "item_id": it["item_id"],
                                                                   "response": response if qid == target else key_for(conn, qid)})
            assert r.status_code == 200, r.text
            if qid == target:
                return r.json()
        elif it["kind"] in ("done", "exam"):
            break
        else:
            client.post(f"/api/sessions/{sid}/items/{it['item_id']}/done")
    raise AssertionError(f"{target} never came up")


def test_on_by_default_off_means_open_answers_wait_for_the_teacher(client, conn, capsys):
    slug = new_student(client)
    assert client.get(f"/api/students/{slug}").json()["self_teaching"] is True          # the default
    assert client.put(f"/api/students/{slug}/settings", json={"self_teaching": False}).json() == {"self_teaching": False}
    d = client.get(f"/api/students/{slug}").json()
    assert d["self_teaching"] is False and d["to_self_grade"] == []
    r = answer_until(client, conn, slug, start(client, slug)["session_id"], "L01-Q4", EXPLAIN)
    assert r["status"] == "pending" and r["self_grade"] is False
    assert client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 1}).status_code == 400
    assert cli.main(["pending", "--topic", "demo"]) == 0
    assert "L01-Q4" in capsys.readouterr().out


def test_self_grade_scores_at_once(client, conn, topic, capsys):
    slug = new_student(client)
    assert client.put(f"/api/students/{slug}/settings", json={"self_teaching": True}).json() == {"self_teaching": True}
    assert json.loads(pb.get_student(conn, slug)["profile"])["self_teaching"] is True
    before = client.get(f"/api/students/{slug}/progress").json()["summary"]["answers"]
    r = answer_until(client, conn, slug, start(client, slug)["session_id"], "L01-Q4", EXPLAIN)
    # the model answer + grading notes come with the result, then the student grades it
    assert r["status"] == "pending" and r["self_grade"] is True and r["answer_html"] and r["explanation_html"]
    d = client.get(f"/api/students/{slug}").json()
    assert d["self_teaching"] is True and [x["answer_id"] for x in d["to_self_grade"]] == [r["answer_id"]]
    assert cli.main(["pending", "--topic", "demo"]) == 0
    assert "L01-Q4" not in capsys.readouterr().out                    # never in the teacher's queue

    assert client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 0.7}).status_code == 400
    g = client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 0.5}).json()
    assert g["score"] == 0.5 and g["grader"] == "self" and g["status"] == "graded"
    a = conn.execute("SELECT * FROM answers WHERE id = ?", (r["answer_id"],)).fetchone()
    assert (a["score"], a["grader"], a["feedback_seen"]) == (0.5, "self", 1)
    d = client.get(f"/api/students/{slug}").json()
    assert d["to_self_grade"] == [] and d["feedback"] == [] and d["pending_grading"] == 0
    assert d["progress"]["summary"]["answers"] > before
    recs = [json.loads(l) for l in (topic.student_dir(slug) / "answers.jsonl").read_text(encoding="utf-8").splitlines()]
    assert any(x["question_id"] == "L01-Q4" and x["score"] == 0.5 for x in recs)
    # a second thought: the self-grade can be changed, a teacher grade cannot
    assert client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 1}).json()["score"] == 1.0
    pb.grade_answer(conn, topic, r["answer_id"], score=0.0, feedback="No.", grader="teacher")
    assert client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 1}).status_code == 400

    # off again → back to the teacher's queue for new answers
    assert client.put(f"/api/students/{slug}/settings", json={"self_teaching": False}).json() == {"self_teaching": False}
    assert json.loads(pb.get_student(conn, slug)["profile"])["self_teaching"] is False


def test_hint_cap_still_applies(client, conn):
    slug = new_student(client)
    client.put(f"/api/students/{slug}/settings", json={"self_teaching": True})
    r = answer_until(client, conn, slug, start(client, slug)["session_id"], "L01-Q4", EXPLAIN, hint=True)
    assert r["hint_used"] is True
    assert client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 1}).json()["score"] == 0.5


def test_exam_self_grading_updates_the_score(client, conn):
    slug = new_student(client)
    client.put(f"/api/students/{slug}/settings", json={"self_teaching": True})
    att = client.post("/api/exams/Q-L01/attempts", json={"student": slug}).json()
    qs = att["questions"]
    resp = {q["id"]: (key_for(conn, q["id"]) if q["type"] in ("mcq", "true-false") else "my own words") for q in qs}
    open_q = [q["id"] for q in qs if q["type"] not in ("mcq", "true-false")]
    assert open_q
    # before the submit: no self-grading (keys are shown only after the whole exam)
    client.put(f"/api/exam-attempts/{att['attempt_id']}/answers/{open_q[0]}", json={"response": "x"})
    aid0 = conn.execute("SELECT id FROM answers WHERE exam_attempt_id = ?", (att["attempt_id"],)).fetchone()[0]
    assert client.post(f"/api/answers/{aid0}/self-grade", json={"score": 1}).status_code == 400
    res = client.post(f"/api/exam-attempts/{att['attempt_id']}/submit", json={"responses": resp}).json()
    assert res["self_grade"] is True and res["pending"] == len(open_q)
    pend = [i for i in res["items"] if i["status"] == "pending"]
    assert all(i["answer_id"] and i["answer_html"] for i in pend)
    for i in pend:
        g = client.post(f"/api/answers/{i['answer_id']}/self-grade", json={"score": 1}).json()
    assert g["attempt_score"] == 1.0
    res2 = client.get(f"/api/exam-attempts/{att['attempt_id']}/results").json()
    assert res2["pending"] == 0 and res2["score"] == 1.0 and res2["passed"] is True


def test_phone_self_grade_event_merged_as_scored(topic, conn, tmp_path):
    """A phone in self-teaching mode sends `self_grade` after the pending answer; the PC applies it with
    grader 'self' (never pending, never in `pending`), a teacher's grade wins, and the event is valid v1."""
    drive = tmp_path / "StudySuite"
    drive.mkdir()
    dr.publish(topic, drive)
    d = Device(drive, "ann-lee", "demo", Clock(), device_id="phone-a", name="Ann Lee")
    d.start_session(1)
    a = d.answer("L01-Q4", "ST02", None, type="explain", difficulty=2, answer=EXPLAIN)
    b = d.answer("L01-Q3", "ST02", None, type="short", difficulty=2, answer="three-ish")
    d.emit("self_grade", {"answer_event_id": a["id"], "score": 0.5, "feedback": "Self-graded: partly."})
    d.emit("self_grade", {"answer_event_id": a["id"], "score": 1.0, "feedback": "Self-graded: got it."})   # latest wins
    r = dr.sync_drive(drive)["demo"]
    assert r["self_grades_applied"] == 1 and r["pending"] == 1
    row = conn.execute("SELECT score, grader, feedback_seen FROM answers WHERE event_id = ?", (a["id"],)).fetchone()
    assert tuple(row) == (1.0, "self", 1)
    assert dr.sync_drive(drive)["demo"]["self_grades_applied"] == 0           # idempotent
    # a teacher grade is never overridden by a later self-grade
    bid = conn.execute("SELECT id FROM answers WHERE event_id = ?", (b["id"],)).fetchone()[0]
    pb.grade_answer(conn, topic, bid, score=0.0, feedback="No.", grader="teacher")
    d.emit("self_grade", {"answer_event_id": b["id"], "score": 1.0, "feedback": "Self-graded: got it."})
    dr.sync_drive(drive)
    assert tuple(conn.execute("SELECT score, grader FROM answers WHERE id = ?", (bid,)).fetchone()) == (0.0, "teacher")
    bad = dict(d.log[-1], data={"answer_event_id": "x", "score": None, "feedback": ""})
    assert "cannot be null" in "; ".join(ev.errors(bad))


def test_desktop_export_carries_the_self_grade(client, conn, topic, tmp_path):
    slug = new_student(client, "Joseph")
    client.put(f"/api/students/{slug}/settings", json={"self_teaching": True})
    r = answer_until(client, conn, slug, start(client, slug)["session_id"], "L01-Q4", EXPLAIN)
    s = pb.get_student(conn, slug)
    pend = next(e for e in dr.desktop_events(conn, topic, s) if e["type"] == "answer" and e["data"]["question_id"] == "L01-Q4")
    assert pend["data"]["score"] is None
    client.post(f"/api/answers/{r['answer_id']}/self-grade", json={"score": 1})
    done = next(e for e in dr.desktop_events(conn, topic, s) if e["id"] == pend["id"])
    assert done["data"]["score"] == 1.0 and done["data"]["grader"] == "self"


def test_grader_validation(conn, topic):
    s, _ = pb.ensure_student(conn, topic, "Val")
    pb.set_self_teaching(conn, "val", False)
    q = conn.execute("SELECT * FROM questions WHERE id = 'L01-Q4'").fetchone()
    aid = pb.save_answer(conn, s["id"], None, q, "x")
    with pytest.raises(ValueError):
        pb.grade_answer(conn, topic, aid, score=1.0, grader="robot")
    with pytest.raises(ValueError):
        pb.self_grade(conn, topic, aid, 1)                              # not in self-teaching mode
    pb.set_self_teaching(conn, "val", True)
    assert pb.self_grade(conn, topic, aid, 0)["grader"] == "self"
