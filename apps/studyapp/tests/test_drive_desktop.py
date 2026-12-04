"""Desktop progress → phone: the PC's own study history goes into the feedback zip as
students/<s>/<course>/events-desktop.jsonl (feedback manifest v2), so a student who studies on the PC
and on a phone sees one progress (android-app skill §3–§5, DRIVE_SHARING.md)."""
import json
import zipfile
from pathlib import Path

import pytest

from apps.studyapp import __main__ as cli
from apps.studyapp import drive as dr
from apps.studyapp import events as ev
from apps.studyapp import progress_bridge as pb
from apps.studyapp import sessions as ss

from .conftest import key_for
from .drive_sim import concurrent_scenario
from .test_drive_files import new_device, phone_export

EXPLAIN = "Because every edge has two ends."
MEMBER = "students/{s}/demo/events-desktop.jsonl"


@pytest.fixture
def drive(tmp_path) -> Path:
    d = tmp_path / "StudySuite"
    d.mkdir()
    return d


def next_item(conn, session_id):
    return conn.execute("SELECT * FROM session_items WHERE session_id = ? AND status = 'todo' ORDER BY seq LIMIT 1",
                        (session_id,)).fetchone()


def desktop_study(conn, topic, name: str, hint: bool = True) -> dict:
    """One desktop session as the browser app runs it: chunks read, questions answered (the open
    L01-Q4 stays pending), a hint, the lesson quiz submitted, session finished."""
    student, _ = pb.ensure_student(conn, topic, name)
    session, _ = ss.start_or_resume(conn, topic, student)
    hinted = None
    for _ in range(200):
        item = next_item(conn, session["id"])
        if item is None:
            break
        if item["kind"] == "question":
            qid = item["ref_id"]
            if hint and hinted is None and conn.execute("SELECT hint FROM questions WHERE id = ?", (qid,)).fetchone()[0]:
                ss.request_hint(conn, student, session["id"], qid)
                hinted = qid
            ss.answer_item(conn, topic, session, student, item["id"], EXPLAIN if qid == "L01-Q4" else key_for(conn, qid))
        elif item["kind"] == "exam":
            att = ss.start_exam(conn, student, session["id"], item["ref_id"])
            ss.submit_exam(conn, topic, att["attempt_id"], {q["id"]: key_for(conn, q["id"]) for q in att["questions"]})
        else:
            ss.complete_item(conn, session["id"], item["id"])
    ss.finish_session(conn, topic, conn.execute("SELECT * FROM sessions WHERE id = ?", (session["id"],)).fetchone(), student)
    return {"student": pb.get_student(conn, student["slug"]), "hinted": hinted}


def feedback(path: Path) -> tuple[dict, list[str], list[dict]]:
    with zipfile.ZipFile(path) as z:
        man = json.loads(z.read("manifest.json"))
        names = sorted(z.namelist())
        evs = ev.parse_jsonl(z.read(MEMBER.format(s=man["student"]))).events
    return man, names, evs


def test_desktop_only_student_gets_a_v2_feedback_zip(topic, conn, drive, capsys):
    dr.publish(topic, drive)
    s = desktop_study(conn, topic, "Joseph")["student"]
    assert cli.main(["sync-drive", "--drive", str(drive)]) == 0      # no inbox, no phone files at all
    out = capsys.readouterr().out
    assert "PC study history for the phones" in out and "feedback written for joseph" in out
    lay = ev.Layout(drive)
    fz = lay.feedback_zip("joseph", "demo")
    man, names, evs = feedback(fz)
    assert names == ["manifest.json", MEMBER.format(s="joseph"), "teacher/demo/grades.jsonl", "teacher/demo/notes.jsonl"]
    assert man["v"] == 2 and man["kind"] == "study-feedback" and man["student"] == "joseph" and man["course"] == "demo"
    assert man["desktop_events"] == len(evs) > 0 and man["grades"] == 0 and man["notes"] == 0
    assert man["desktop_start_date"] == s["start_date"]

    # envelope: v1, device desktop, seq 1..n, UTC ts in order, own student/course
    assert all(e["v"] == 1 and e["device"] == "desktop" and e["student"] == "joseph" and e["course"] == "demo" for e in evs)
    assert [e["seq"] for e in evs] == list(range(1, len(evs) + 1))
    assert all(e["ts"].endswith("Z") for e in evs) and [e["ts"] for e in evs] == sorted(e["ts"] for e in evs)
    types = {e["type"] for e in evs}
    assert {"session_start", "session_finish", "answer", "hint", "lesson_done", "exam_submit"} <= types

    # answers: the answers.jsonl record fields (+ hint_used, exam_id); pending stays null
    rows = conn.execute("SELECT * FROM answers WHERE student_id = ? ORDER BY id", (s["id"],)).fetchall()
    answers = [e for e in evs if e["type"] == "answer"]
    assert len(answers) == len(rows)
    a0 = answers[0]["data"]
    assert set(a0) >= {"lesson", "subtopic", "question_id", "type", "difficulty", "score", "answer", "feedback", "source", "hint_used"}
    assert a0["source"] == "studyapp"
    pend = next(e for e in answers if e["data"]["question_id"] == "L01-Q4")
    assert pend["data"]["score"] is None
    exam = next(e for e in evs if e["type"] == "exam_submit")
    exam_answers = [e for e in answers if e["data"].get("exam_id") == exam["data"]["exam_id"]]
    assert sorted(exam["data"]["answers"]) == sorted(e["data"]["question_id"] for e in exam_answers)
    assert max(e["seq"] for e in exam_answers) < exam["seq"]
    sess = [e for e in evs if e["type"] == "session_start"]
    assert sess[0]["data"] == {"number": 1, "plan_day": 1} and all(e["session"] == sess[0]["session"] for e in answers)
    assert [e["data"]["lesson"] for e in evs if e["type"] == "lesson_done"] == \
        json.loads((topic.student_dir("joseph") / "progress.json").read_text(encoding="utf-8"))["lessons_completed"]

    # a copy in the folder, never read back as a phone log
    copy = lay.desktop_events_file("joseph", "demo")
    with zipfile.ZipFile(fz) as z:
        assert copy.read_bytes() == z.read(MEMBER.format(s="joseph"))
    assert lay.students_of("demo") == []

    # deterministic: same ids again, and an unchanged zip is not rewritten
    again = dr.desktop_events(conn, topic, s)
    assert [e["id"] for e in again] == [e["id"] for e in evs] and again == evs
    mtime, data = fz.stat().st_mtime_ns, fz.read_bytes()
    r = dr.sync_drive(drive)["demo"]
    assert r["feedback_written"] == [] and r["feedback_unchanged"] == 1 and r["desktop_events"] == len(evs)
    assert fz.stat().st_mtime_ns == mtime and fz.read_bytes() == data
    assert pb.get_student(conn, "joseph")["start_date"] == s["start_date"]
    assert conn.execute("SELECT COUNT(*) FROM answers").fetchone()[0] == len(rows)      # nothing merged back


def test_grading_a_desktop_answer_updates_the_event_and_writes_a_grade(topic, conn, drive, capsys):
    dr.publish(topic, drive)
    s = desktop_study(conn, topic, "Joseph")["student"]
    dr.sync_drive(drive)
    _, _, before = feedback(ev.Layout(drive).feedback_zip("joseph", "demo"))
    aid = conn.execute("SELECT id FROM answers WHERE student_id = ? AND score IS NULL", (s["id"],)).fetchone()[0]
    assert cli.main(["grade", "--topic", "demo", str(aid), "--score", "1", "--feedback", "Well put."]) == 0
    assert "Grade event appended" in capsys.readouterr().out
    r = dr.sync_drive(drive)["demo"]
    assert r["feedback_written"] == ["joseph"]
    man, _, after = feedback(ev.Layout(drive).feedback_zip("joseph", "demo"))
    assert [e["id"] for e in after] == [e["id"] for e in before]                     # same ids, current score
    a = next(e for e in after if e["type"] == "answer" and e["data"]["question_id"] == "L01-Q4")
    assert a["data"]["score"] == 1.0 and a["data"]["feedback"] == "Well put."
    assert man["grades"] == 1
    with zipfile.ZipFile(ev.Layout(drive).feedback_zip("joseph", "demo")) as z:
        g = ev.parse_jsonl(z.read("teacher/demo/grades.jsonl")).events[0]
    assert g["data"]["answer_event_id"] == a["id"] == dr.desktop_event_id("demo", "joseph", "answer", aid)
    assert g["session"] == a["session"]


def test_phone_rows_are_never_exported(topic, conn, drive, tmp_path):
    """A student on a phone and the PC: only the PC's own rows go back, never the phone's."""
    dr.publish(topic, drive)
    sc = concurrent_scenario(drive, "demo")              # phone events of ann-lee (lesson L01, hint, quiz, …)
    dr.sync_drive(drive)
    assert not ev.Layout(drive).feedback_zip("ann-lee", "demo").exists()    # phone-only: nothing to send back

    s = desktop_study(conn, topic, "Ann Lee")["student"]            # the same student, now on the PC
    r = dr.sync_drive(drive)["demo"]
    assert r["feedback_written"] == ["ann-lee"] and r["answers_new"] == 0 and r["sessions_new"] == 0
    _, _, evs = feedback(ev.Layout(drive).feedback_zip("ann-lee", "demo"))
    phone_ids = {e["id"] for d in (sc["a"], sc["b"]) for e in d.log} | {e["session"] for d in (sc["a"], sc["b"]) for e in d.log}
    assert not phone_ids & ({e["id"] for e in evs} | {e["session"] for e in evs})
    desk_answers = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND event_id IS NULL", (s["id"],)).fetchone()[0]
    assert sum(e["type"] == "answer" for e in evs) == desk_answers
    assert sum(e["type"] == "session_start" for e in evs) == 1
    assert sum(e["type"] == "exam_submit" for e in evs) == \
        conn.execute("SELECT COUNT(*) FROM exam_attempts WHERE student_id = ? AND event_id IS NULL AND submitted_at IS NOT NULL",
                     (s["id"],)).fetchone()[0]
    assert "L01" not in [e["data"]["lesson"] for e in evs if e["type"] == "lesson_done"]     # the phone reported L01
    assert all(e["data"]["question_id"] != "L01-Q3" or e["session"] for e in evs if e["type"] == "hint")

    # the desktop copy is not read back as a phone log: re-syncing merges nothing new
    r2 = dr.sync_drive(drive)["demo"]
    assert r2["files"] == 2 and r2["answers_new"] == 0 and r2["feedback_written"] == []


def test_inbox_never_accepts_desktop_events_from_a_phone(topic, drive, tmp_path):
    dr.publish(topic, drive)
    d = new_device(tmp_path, "ann-lee", "desktop")       # a phone pretending to be the PC
    d.start_session(1)
    d.answer("L01-Q1", "ST01", 1.0)
    row = dr.ingest_export(ev.Layout(drive), phone_export(drive / "inbox", "fake.progress.zip", d))
    assert row["logs"] == {"reserved": 1} and row["events"] == 0
    assert not ev.Layout(drive).desktop_events_file("ann-lee", "demo").exists()

    # even if such a file is put into the folder by hand, sync ignores it
    lay = ev.Layout(drive)
    lay.desktop_events_file("ann-lee", "demo").parent.mkdir(parents=True, exist_ok=True)
    lay.desktop_events_file("ann-lee", "demo").write_bytes(d.path.read_bytes())
    assert lay.students_of("demo") == []
    assert ev.read_student(lay, "ann-lee", "demo").events == []
    assert dr.sync_drive(drive)["demo"]["answers_new"] == 0


def test_exam_not_submitted_is_not_exported(topic, conn, drive):
    dr.publish(topic, drive)
    s, _ = pb.ensure_student(conn, topic, "Joseph")
    att = ss.start_exam(conn, s, None, "Q-L01")
    ss.save_exam_answer(conn, att["attempt_id"], att["questions"][0]["id"], "A")
    assert dr.desktop_events(conn, topic, s) == []
    dr.sync_drive(drive)
    assert not ev.Layout(drive).feedback_zip("joseph", "demo").exists()      # nothing to tell the phone


def test_local_times_become_utc(monkeypatch):
    from datetime import timedelta, timezone
    monkeypatch.setattr(dr, "LOCAL_TZ", timezone(timedelta(hours=2)))
    assert dr.to_utc("2026-12-04T01:30:00") == "2026-12-03T23:30:00Z"
    assert dr.to_utc("2026-12-04T01:30:00Z") == "2026-12-04T01:30:00Z"
    assert dr.to_utc(None) is None
