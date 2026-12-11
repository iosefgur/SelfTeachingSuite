"""Drive sharing, desktop side: publish, event merge/dedupe, sync-drive, teacher write-back
(android-app skill §3, §4, §8)."""
import json
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path

import pytest

from apps.studyapp import __main__ as cli
from apps.studyapp import drive as dr
from apps.studyapp import events as ev
from apps.studyapp import progress_bridge as pb
from apps.studyapp.config import PROJECT_ROOT
from apps.studyapp.importer import import_topic

from .drive_sim import Clock, Device, concurrent_scenario


@pytest.fixture
def drive(tmp_path) -> Path:
    d = tmp_path / "StudySuite"
    d.mkdir()
    return d


def published(topic, drive):
    r = dr.publish(topic, drive)
    assert r["status"] == "published"
    return r


# ---------------------------------------------------------------- publish

def test_publish_writes_content_only_package(topic, conn, drive):
    s, _ = pb.ensure_student(conn, topic, "Ann Lee")
    q = conn.execute("SELECT * FROM questions WHERE id = 'L01-Q1'").fetchone()
    pb.record_answer(conn, topic, s, None, q, "A")
    with conn:
        conn.execute("INSERT INTO tutor_notes (student_id, body_md, created_at) VALUES (?, 'x', 'now')", (s["id"],))
    r = published(topic, drive)

    lay = ev.Layout(drive)
    pkg = lay.package("demo")
    man = json.loads(lay.manifest("demo").read_text(encoding="utf-8"))
    assert set(man) == {"slug", "title", "version", "plan_hash", "published_at", "sha256", "schema_version"}
    assert man["slug"] == "demo" and man["version"] == 1 and man["title"] == "Graph basics"
    assert man["sha256"] == dr.sha256_file(pkg) == r["sha256"]
    assert man["schema_version"] == 4 and man["published_at"].endswith("Z")
    assert man["plan_hash"] == conn.execute("SELECT plan_hash FROM content_meta").fetchone()[0]
    assert json.loads(lay.index.read_text(encoding="utf-8")) == [{"slug": "demo", "title": "Graph basics", "version": 1}]

    c = sqlite3.connect(pkg)
    for t in dr.STUDENT_TABLES:
        assert c.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] == 0, t
    assert c.execute("SELECT COUNT(*) FROM questions").fetchone()[0] == 35
    assert c.execute("PRAGMA journal_mode").fetchone()[0] == "delete"
    c.close()
    assert not list(lay.course_dir("demo").glob(".*tmp*")), "temp files left behind"
    assert not Path(str(pkg) + "-wal").exists()


def test_publish_version_bumps_only_when_content_changes(topic, conn, drive):
    lay = ev.Layout(drive)
    published(topic, drive)
    mtime = lay.package("demo").stat().st_mtime_ns
    man1 = lay.manifest("demo").read_text(encoding="utf-8")

    # student activity and a re-import of the same plan do not change the package
    s, _ = pb.ensure_student(conn, topic, "Bob")
    pb.record_answer(conn, topic, s, None, conn.execute("SELECT * FROM questions WHERE id = 'L01-Q2'").fetchone(), "x")
    import_topic(topic)
    r = dr.publish(topic, drive)
    assert r["status"] == "unchanged" and r["version"] == 1
    assert lay.package("demo").stat().st_mtime_ns == mtime
    assert lay.manifest("demo").read_text(encoding="utf-8") == man1

    # a content change → new version, new sha, index updated
    lesson = next((topic.plan / "lessons").glob("L02-*.md"))
    lesson.write_text(lesson.read_text(encoding="utf-8") + "\nOne more sentence of theory. [S001]\n", encoding="utf-8")
    import_topic(topic)
    r2 = dr.publish(topic, drive)
    assert r2["status"] == "published" and r2["version"] == 2 and r2["sha256"] != r["sha256"]
    assert json.loads(lay.index.read_text(encoding="utf-8"))[0]["version"] == 2
    assert dr.publish(topic, drive)["status"] == "unchanged"

    # a damaged package (sha mismatch) is republished
    lay.package("demo").write_bytes(b"garbage")
    assert dr.publish(topic, drive)["version"] == 3


def test_publish_cli(topic, drive, capsys):
    assert cli.main(["publish", "--topic", "demo", "--drive", str(drive)]) == 0
    assert "Published demo" in capsys.readouterr().out
    assert cli.main(["publish", "--topic", "demo", "--drive", str(drive)]) == 0
    assert "Unchanged demo" in capsys.readouterr().out


# ---------------------------------------------------------------- events: schema, merge, dedupe

def test_event_validation():
    e = ev.make_event("answer", course="demo", student="ann", device="d1", seq=1, session="s",
                      data={"subtopic": "ST01", "question_id": "L01-Q1", "type": "mcq", "difficulty": 1,
                            "score": None, "answer": "A"})
    assert e["v"] == 1 and ev.errors(e) == []
    assert ev.errors({**e, "v": 2}) == ["unsupported schema version v=2"]
    assert "data.score must be null or a number 0..1" in ev.errors({**e, "data": {**e["data"], "score": 2}})
    assert "data.question_id missing" in ev.errors({**e, "data": {"subtopic": "ST01"}})
    assert ev.errors({**e, "type": "nope"}) == ["unknown type 'nope'"]
    with pytest.raises(ev.EventError):
        ev.make_event("grade", course="demo", student="ann", device="teacher", seq=1,
                      data={"answer_event_id": "x", "score": None, "feedback": ""})


def test_merge_two_devices_duplicates_and_truncated_line(drive):
    sc = concurrent_scenario(drive, "demo")
    a, b = sc["a"], sc["b"]
    # the same event copied into another file (e.g. a re-upload from a restored phone) + a duplicate line
    with b.path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(a.log[1]) + "\n" + json.dumps(b.log[0]) + "\n")
        f.write("not json at all\n")
        f.write(json.dumps(b.log[-1])[:40])          # truncated last line (upload in progress)
    log = ev.read_student(ev.Layout(drive), "ann-lee", "demo")
    assert log.files == 2
    assert len(log.events) == len(a.log) + len(b.log)
    assert log.duplicates == 2 and log.truncated == 1 and len(log.invalid) == 1
    keys = [ev.order_key(e) for e in log.events]
    assert keys == sorted(keys)
    assert len({e["id"] for e in log.events}) == len(log.events)
    # both devices' answers are there, none lost
    assert {e["data"]["question_id"] for e in log.events if e["type"] == "answer"} >= {"L01-Q1", "L01-Q2", "L01-Q4"}


def test_grades_override_answer_score(drive):
    sc = concurrent_scenario(drive, "demo")
    lay = ev.Layout(drive)
    g = ev.make_event("grade", course="demo", student="ann-lee", device="teacher", seq=1,
                      data={"answer_event_id": sc["pending"]["id"], "score": 1.0, "feedback": "Well put."})
    ev.append_event(lay.grades("demo"), g)
    teacher = ev.read_teacher(lay, "demo")
    log = ev.read_student(lay, "ann-lee", "demo", teacher.events)
    ans = next(e for e in log.events if e["id"] == sc["pending"]["id"])
    assert ans["data"]["score"] == 1.0 and ans["data"]["feedback"] == "Well put." and ans["_grade"] == g["id"]


def test_append_event_repairs_unterminated_line(drive):
    lay = ev.Layout(drive)
    p = lay.notes("demo")
    p.parent.mkdir(parents=True)
    p.write_text('{"partial": ', encoding="utf-8")
    e = ev.make_event("note", course="demo", student="ann-lee", device="teacher", seq=1, data={"body_md": "hi"})
    ev.append_event(p, e)
    res = ev.read_jsonl(p)
    assert [x["id"] for x in res.events] == [e["id"]] and len(res.invalid) == 1


# ---------------------------------------------------------------- sync-drive

def db_counts(conn):
    return {t: conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
            for t in ("students", "sessions", "answers", "exam_attempts", "hint_requests")}


def test_sync_drive_merges_and_is_idempotent(topic, conn, drive, capsys):
    published(topic, drive)
    sc = concurrent_scenario(drive, "demo")
    r1 = dr.sync_drive(drive)["demo"]
    assert r1["students"] == r1["students_new"] == 1
    assert r1["files"] == 2 and r1["answers_new"] == 7 and r1["sessions_new"] == 2
    assert r1["lessons_new"] == 1 and r1["exams_new"] == 1 and r1["hints_new"] == 1 and r1["runs"] == 1
    assert r1["pending"] == 1 and r1["answers"] == 6 and r1["unknown_questions"] == 0

    s = pb.get_student(conn, "ann-lee")
    assert s["name"] == "Ann Lee" and s["start_date"] == "2026-11-20"
    assert sorted(r[0] for r in conn.execute("SELECT number FROM sessions")) == [1, 2]   # number clash resolved
    assert conn.execute("SELECT COUNT(*) FROM sessions WHERE status = 'active'").fetchone()[0] == 0
    hinted = conn.execute("SELECT hint_used FROM answers WHERE question_id = 'L01-Q3'").fetchone()[0]
    assert hinted == 1
    att = conn.execute("SELECT * FROM exam_attempts").fetchone()
    assert att["exam_id"] == "Q-L01" and att["submitted_at"] and att["event_id"] == sc["quiz"]["id"]
    assert conn.execute("SELECT COUNT(*) FROM answers WHERE exam_attempt_id = ?", (att["id"],)).fetchone()[0] == 3
    assert abs(att["score"] - 2 / 3) < 1e-9

    sd = topic.student_dir("ann-lee")
    lines = (sd / "answers.jsonl").read_text(encoding="utf-8").splitlines()
    assert len(lines) == 6 and all(json.loads(l)["source"] == "drive" and json.loads(l)["event_id"] for l in lines)
    prog = json.loads((sd / "progress.json").read_text(encoding="utf-8"))
    assert prog["lessons_completed"] == ["L01"]
    assert json.loads((topic.suite / "drive.json").read_text(encoding="utf-8"))["drive"] == str(drive.resolve())

    before = db_counts(conn)
    r2 = dr.sync_drive(drive, ["demo"])["demo"]
    assert db_counts(conn) == before
    assert (sd / "answers.jsonl").read_text(encoding="utf-8").splitlines() == lines
    for k in ("students", "files", "events", "answers", "pending"):
        assert r2[k] == r1[k], k
    for k in ("students_new", "answers_new", "sessions_new", "lessons_new", "exams_new", "hints_new", "grades_applied"):
        assert r2[k] == 0, k

    # status / pending / export work on the merged student (a teacher grades: self-teaching off)
    pb.set_self_teaching(conn, "ann-lee", False)
    assert cli.main(["status", "--topic", "demo"]) == 0
    assert cli.main(["pending", "--topic", "demo"]) == 0
    out = capsys.readouterr().out
    assert "Ann Lee" in out and "L01-Q4" in out and "Because the sum of degrees" in out
    assert cli.main(["export", "--topic", "demo", "--student", "Ann Lee"]) == 0

    # new events from a phone later on are picked up; old ones not repeated
    sc["a"].start_session(3, 2)
    sc["a"].answer("L02-Q1", "ST03", 1.0, lesson="L02")
    r3 = dr.sync_drive(drive)["demo"]
    assert r3["answers_new"] == 1 and r3["sessions_new"] == 1
    assert len((sd / "answers.jsonl").read_text(encoding="utf-8").splitlines()) == 7


def test_sync_skips_unpublished_or_missing_courses(topic, drive):
    assert "not published" in dr.sync_drive(drive, ["demo"])["demo"]
    (drive / "courses" / "elsewhere").mkdir(parents=True)
    (drive / "courses" / "elsewhere" / "manifest.json").write_text("{}", encoding="utf-8")
    assert "no local suite" in dr.sync_drive(drive)["elsewhere"]


def test_progress_after_sync_equals_progress_tool(topic, drive, tmp_path):
    published(topic, drive)
    concurrent_scenario(drive, "demo")
    dr.sync_drive(drive)
    sd = topic.student_dir("ann-lee")
    synced = json.loads((sd / "progress.json").read_text(encoding="utf-8"))

    other = tmp_path / "check" / "x_collection"
    (other / "plan").mkdir(parents=True)
    shutil.copy(topic.plan / "subtopics.json", other / "plan" / "subtopics.json")
    osd = other / "students" / "ann-lee"
    osd.mkdir(parents=True)
    shutil.copy(sd / "answers.jsonl", osd / "answers.jsonl")
    subprocess.run([sys.executable, str(PROJECT_ROOT / "tools" / "progress.py"), "update", str(osd)], check=True,
                   capture_output=True)
    tool = json.loads((osd / "progress.json").read_text(encoding="utf-8"))
    assert tool["subtopics"] == synced["subtopics"]
    assert tool["summary"] == synced["summary"]


# ---------------------------------------------------------------- teacher write-back

def test_grade_round_trip(topic, conn, drive, capsys):
    published(topic, drive)
    sc = concurrent_scenario(drive, "demo")
    dr.sync_drive(drive)
    aid = conn.execute("SELECT id FROM answers WHERE event_id = ?", (sc["pending"]["id"],)).fetchone()[0]
    assert cli.main(["grade", "--topic", "demo", str(aid), "--score", "1", "--feedback", "Good proof."]) == 0
    assert "Grade event appended" in capsys.readouterr().out

    lay = ev.Layout(drive)
    grades = ev.read_jsonl(lay.grades("demo")).events
    assert len(grades) == 1
    g = grades[0]
    assert g["type"] == "grade" and g["device"] == "teacher" and g["student"] == "ann-lee" and g["course"] == "demo"
    assert g["data"] == {"answer_event_id": sc["pending"]["id"], "score": 1.0, "feedback": "Good proof."}
    assert g["session"] == sc["pending"]["session"]

    # what a phone sees on its next read: the merged answer carries the teacher's score
    merged = ev.read_student(lay, "ann-lee", "demo", ev.read_teacher(lay, "demo").events)
    assert next(e for e in merged.events if e["id"] == sc["pending"]["id"])["data"]["score"] == 1.0

    # re-syncing does not apply it twice or duplicate anything
    r = dr.sync_drive(drive)["demo"]
    assert r["grades_applied"] == 0 and r["pending"] == 0 and r["answers"] == 7
    assert len((topic.student_dir("ann-lee") / "answers.jsonl").read_text(encoding="utf-8").splitlines()) == 7


def test_grade_from_drive_applied_on_another_pc(topic, conn, drive):
    """A grade already in teacher/grades.jsonl (e.g. graded on another PC) is applied by sync."""
    published(topic, drive)
    sc = concurrent_scenario(drive, "demo")
    ev.append_event(ev.Layout(drive).grades("demo"),
                    ev.make_event("grade", course="demo", student="ann-lee", device="teacher", seq=1,
                                  data={"answer_event_id": sc["pending"]["id"], "score": 0.5, "feedback": "Partly."}))
    r = dr.sync_drive(drive)["demo"]
    assert r["grades_applied"] == 1 and r["pending"] == 0 and r["answers"] == 7
    a = conn.execute("SELECT score, grader, feedback FROM answers WHERE event_id = ?", (sc["pending"]["id"],)).fetchone()
    assert tuple(a) == (0.5, "teacher", "Partly.")


def test_grade_without_drive_sync_writes_nothing(topic, conn, drive):
    s, _ = pb.ensure_student(conn, topic, "Desk Only")
    q = conn.execute("SELECT * FROM questions WHERE id = 'L01-Q4'").fetchone()
    a = pb.record_answer(conn, topic, s, None, q, "my explanation")
    assert cli.main(["grade", "--topic", "demo", str(a["id"]), "--score", "1", "--feedback", "ok"]) == 0
    assert not (drive / "teacher").exists()


def test_note_event_written(topic, conn, drive):
    published(topic, drive)
    concurrent_scenario(drive, "demo")
    dr.sync_drive(drive)
    assert cli.main(["note", "--topic", "demo", "--student", "Ann Lee", "--subtopic", "ST02",
                     "--text", "Degree sum = 2|E|: each edge has two ends."]) == 0
    notes = ev.read_jsonl(ev.Layout(drive).notes("demo")).events
    assert len(notes) == 1
    n = notes[0]
    assert n["type"] == "note" and n["student"] == "ann-lee" and n["device"] == "teacher" and n["seq"] >= 1
    assert n["data"]["subtopic"] == "ST02" and n["data"]["body_md"].startswith("Degree sum")
    assert n["data"]["note_id"] == conn.execute("SELECT MAX(id) FROM tutor_notes").fetchone()[0]
    # a second teacher event gets the next seq
    assert cli.main(["note", "--topic", "demo", "--student", "Ann Lee", "--text", "Second"]) == 0
    seqs = [e["seq"] for e in ev.read_jsonl(ev.Layout(drive).notes("demo")).events]
    assert seqs == sorted(seqs) and len(set(seqs)) == 2


def test_device_simulator_upload_is_idempotent(drive):
    clock = Clock()
    d = Device(drive, "zoe", "demo", clock, device_id="p1")
    d.start_session(1)
    d.answer("L01-Q1", "ST01", 1.0)
    first = d.path.read_text(encoding="utf-8")
    d.upload()
    assert d.path.read_text(encoding="utf-8") == first
    assert json.loads(ev.Layout(drive).profile("zoe").read_text(encoding="utf-8"))["slug"] == "zoe"


# ---------------------------------------------------------------- local-only courses

def test_local_only_course_never_reaches_the_drive_folder(topic, conn, drive, tmp_path, capsys):
    (topic.collection / ".local-only").write_text("private", encoding="utf-8")
    assert topic.local_only
    with pytest.raises(dr.LocalOnlyError):
        dr.publish(topic, drive)
    with pytest.raises(SystemExit):
        cli.main(["publish", "--topic", "demo", "--drive", str(drive)])
    assert not (drive / "courses" / "demo").exists()
    # a local APK build may still bundle it
    assert dr.publish(topic, tmp_path / "apk-build", allow_local_only=True)["status"] == "published"
    # published earlier (before the marker): sync skips it and writes nothing for it
    (topic.collection / ".local-only").unlink()
    published(topic, drive)
    (topic.collection / ".local-only").write_text("private", encoding="utf-8")
    assert dr.sync_drive(drive)["demo"] == "local-only course: not synced"
    assert not (drive / "feedback").exists() and not (topic.suite / "drive.json").exists()
    assert dr.drive_for(topic) is None


def test_local_only_events_in_a_phone_export_are_not_ingested(topic, drive, tmp_path):
    import zipfile
    phone = tmp_path / "phone"
    phone.mkdir()
    d = Device(phone, "ann-lee", "demo", Clock(), device_id="phone-a", name="Ann Lee")
    d.start_session(1)
    exp = tmp_path / "dl" / "ann-lee-phone-a.progress.zip"
    exp.parent.mkdir()
    with zipfile.ZipFile(exp, "w") as z:
        z.writestr("students/ann-lee/profile.json", json.dumps({"name": "Ann Lee", "slug": "ann-lee"}))
        z.writestr("students/ann-lee/demo/events-phone-a.jsonl", d.path.read_bytes())
    (topic.collection / ".local-only").write_text("private", encoding="utf-8")
    row = dr.ingest_export(ev.Layout(drive), exp)
    assert row["logs"].get("local_only") == 1 and row["events"] == 0
    assert not (drive / "students" / "ann-lee" / "demo").exists()


# ---------------------------------------------------------------- hint cap and re-grades

def test_grade_event_on_hinted_answer_is_capped(topic, conn, drive):
    """A grade that arrives together with a new phone answer obeys the hint cap, and stays applied once."""
    published(topic, drive)
    clock = Clock()
    d = Device(drive, "ann-lee", "demo", clock, device_id="phone-a", name="Ann Lee")
    d.start_session(1)
    flagged = d.answer("L01-Q4", "ST02", None, type="explain", difficulty=2, answer="x", hint_used=True)
    d.hint("L01-Q3")                                                 # only the hint event tells
    by_event = d.answer("L01-Q3", "ST02", None, type="short", difficulty=2, answer="y")
    for seq, e in enumerate((flagged, by_event), 1):
        ev.append_event(ev.Layout(drive).grades("demo"),
                        ev.make_event("grade", course="demo", student="ann-lee", device="teacher", seq=seq,
                                      data={"answer_event_id": e["id"], "score": 1.0, "feedback": "Right."}))
    assert dr.sync_drive(drive)["demo"]["grades_applied"] == 2
    assert [r[0] for r in conn.execute("SELECT score FROM answers ORDER BY id")] == [0.5, 0.5]
    assert dr.sync_drive(drive)["demo"]["grades_applied"] == 0


def test_regrade_reaches_answers_log_and_progress(topic, conn):
    s, _ = pb.ensure_student(conn, topic, "Desk Only")
    q = conn.execute("SELECT * FROM questions WHERE id = 'L01-Q4'").fetchone()
    a = pb.record_answer(conn, topic, s, None, q, "my explanation")
    sd = topic.student_dir("desk-only")
    log = lambda: [json.loads(l) for l in (sd / "answers.jsonl").read_text(encoding="utf-8").splitlines()]
    pb.grade_answer(conn, topic, a["id"], score=1.0, feedback="Good.", grader="teacher")
    pb.grade_answer(conn, topic, a["id"], score=0.0, feedback="On reflection, no.", grader="teacher")
    recs = log()
    assert [(r["score"], r.get("regrade", False)) for r in recs] == [(1.0, False), (0.0, True)]   # append-only
    prog = json.loads((sd / "progress.json").read_text(encoding="utf-8"))
    assert prog["summary"]["answers"] == 1 and prog["summary"]["overall_accuracy"] == 0
    # the same grade again, or another mirror, adds nothing
    pb.grade_answer(conn, topic, a["id"], score=0.0, feedback="On reflection, no.", grader="teacher")
    pb.mirror(conn, topic, "desk-only")
    assert log() == recs


def test_regrade_from_drive_reaches_answers_log(topic, conn, drive):
    published(topic, drive)
    sc = concurrent_scenario(drive, "demo")
    for seq, score in enumerate((1.0, 0.0), 1):
        ev.append_event(ev.Layout(drive).grades("demo"),
                        ev.make_event("grade", course="demo", student="ann-lee", device="teacher", seq=seq,
                                      ts=f"2026-11-21T0{seq}:00:00Z",
                                      data={"answer_event_id": sc["pending"]["id"], "score": score, "feedback": str(score)}))
        assert dr.sync_drive(drive)["demo"]["answers"] == 7
    recs = [json.loads(l) for l in (topic.student_dir("ann-lee") / "answers.jsonl").read_text(encoding="utf-8").splitlines()]
    mine = [r for r in recs if r.get("event_id") == sc["pending"]["id"]]
    assert len(recs) == 8 and [r["score"] for r in mine] == [1.0, 0.0] and mine[1]["regrade"] is True
