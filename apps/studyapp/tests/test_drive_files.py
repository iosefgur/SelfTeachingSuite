"""File-based Drive sharing (no Google API): the one-file course package, the inbox of the phones'
progress exports, and the teacher feedback files (apps/studyapp/DRIVE_SHARING.md)."""
import json
import os
import zipfile
from pathlib import Path

import pytest

from apps.studyapp import __main__ as cli
from apps.studyapp import drive as dr
from apps.studyapp import events as ev
from apps.studyapp.importer import import_topic

from .drive_sim import Clock, Device


@pytest.fixture
def drive(tmp_path) -> Path:
    d = tmp_path / "StudySuite"
    d.mkdir()
    return d


def phone_export(tmp_path: Path, name: str, device: Device, profile_name: str | None = None) -> Path:
    """What the phone's "Send my progress" makes: profile.json + the device's whole log."""
    lay = device.lay
    entries = {
        f"students/{device.student}/profile.json": json.dumps({"name": profile_name or device.student, "slug": device.student,
                                                               "created_at": "2026-11-20T08:00:00Z"}).encode(),
        f"students/{device.student}/{device.course}/events-{device.device}.jsonl": device.path.read_bytes(),
        "manifest.json": b'{"kind": "study-progress"}',
    }
    p = tmp_path / name
    p.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(p, "w") as z:
        for k, v in entries.items():
            z.writestr(k, v)
    assert lay.root != p.parent
    return p


def ids(path: Path) -> list[str]:
    return [e["id"] for e in ev.read_jsonl(path).events]


def new_device(tmp_path, student="ann-lee", device_id="dev-a", clock=None) -> Device:
    """A phone whose files live in its own folder (not the shared one)."""
    return Device(tmp_path / f"phone-{device_id}", student, "demo", clock or Clock(), device_id=device_id, name="Ann Lee")


# ---------------------------------------------------------------- .study.zip

def test_publish_writes_one_file_course_package(topic, drive):
    r = dr.publish(topic, drive)
    lay = ev.Layout(drive)
    z = lay.course_zip("demo")
    assert r["study_zip"] == str(z) and r["study_zip_status"] == "written"
    with zipfile.ZipFile(z) as zf:
        assert sorted(zf.namelist()) == ["manifest.json", "study.db"]
        man = json.loads(zf.read("manifest.json"))
        assert zf.read("study.db") == lay.package("demo").read_bytes()
    assert man == json.loads(lay.manifest("demo").read_text(encoding="utf-8"))
    assert lay.published_courses() == ["demo"]          # the zip is not mistaken for a course folder

    mtime = z.stat().st_mtime_ns
    assert dr.publish(topic, drive)["study_zip_status"] == "unchanged"
    assert z.stat().st_mtime_ns == mtime

    lesson = next((topic.plan / "lessons").glob("L02-*.md"))
    lesson.write_text(lesson.read_text(encoding="utf-8") + "\nOne more sentence. [S001]\n", encoding="utf-8")
    import_topic(topic)
    r2 = dr.publish(topic, drive)
    assert r2["version"] == 2 and r2["study_zip_status"] == "written"
    with zipfile.ZipFile(z) as zf:
        assert json.loads(zf.read("manifest.json"))["version"] == 2

    z.unlink()                                          # a missing zip is rewritten even if unchanged
    assert dr.publish(topic, drive)["study_zip_status"] == "written" and z.exists()


# ---------------------------------------------------------------- inbox

def test_inbox_export_is_imported_and_synced(topic, conn, drive, tmp_path, capsys):
    dr.publish(topic, drive)
    d = new_device(tmp_path)
    d.start_session(1)
    d.answer("L01-Q1", "ST01", 1.0)
    pending = d.answer("L01-Q4", "ST02", None, type="open", answer="Because each edge has two ends.")
    exp = phone_export(drive / "inbox", "ann-lee-dev-a-2026-11-20.progress.zip", d, "Ann Lee")

    rows = dr.ingest_inbox(drive)
    assert [r["status"] for r in rows] == ["imported"]
    assert rows[0]["students"] == ["ann-lee"] and rows[0]["logs"] == {"new": 1} and rows[0]["events"] == 3
    lay = ev.Layout(drive)
    assert ids(lay.events_file("ann-lee", "demo", "dev-a")) == [e["id"] for e in d.log]
    assert json.loads(lay.profile("ann-lee").read_text(encoding="utf-8"))["name"] == "Ann Lee"
    assert exp.exists()                                 # the PC never deletes in inbox/

    # the same export again: nothing changes
    assert [r["status"] for r in dr.ingest_inbox(drive)] == ["unchanged"]

    r = dr.sync_drive(drive)["demo"]
    assert r["answers_new"] == 2 and r["pending"] == 1
    assert conn.execute("SELECT response FROM answers WHERE event_id = ?", (pending["id"],)).fetchone()[0].startswith("Because")

    # CLI prints the inbox report
    assert cli.main(["sync-drive", "--drive", str(drive)]) == 0
    out = capsys.readouterr().out
    assert "Inbox: 1 progress file(s) — 0 imported, 1 already imported, 0 rejected" in out


def test_inbox_keeps_the_longer_log_per_device_and_two_devices(topic, drive, tmp_path):
    dr.publish(topic, drive)
    clock = Clock()
    a = new_device(tmp_path, device_id="dev-a", clock=clock)
    b = new_device(tmp_path, device_id="dev-b", clock=clock)
    a.start_session(1)
    a.answer("L01-Q1", "ST01", 1.0)
    old = phone_export(tmp_path / "dl", "ann-lee-dev-a-2026-11-20.progress.zip", a)
    os.utime(old, (1_000_000, 1_000_000))
    a.answer("L01-Q2", "ST01", 0.0)
    newer = phone_export(drive / "inbox" / "ann", "ann-lee-dev-a-2026-11-21.progress.zip", a)
    b.start_session(1)
    b.answer("L01-Q3", "ST02", 1.0)
    phone_export(drive / "inbox" / "ann", "ann-lee-dev-b-2026-11-21.progress.zip", b)

    lay = ev.Layout(drive)
    rows = dr.ingest_inbox(drive)                       # the newer export of dev-a + dev-b
    assert sorted(r["logs"].get("new", 0) for r in rows) == [1, 1]
    assert ids(lay.events_file("ann-lee", "demo", "dev-a")) == [e["id"] for e in a.log]

    # an older export of dev-a (a download from last week, picked up with --inbox) does not shrink the log
    rows = dr.ingest_inbox(drive, [tmp_path / "dl"])
    assert {Path(r["file"]).name: r["status"] for r in rows}["ann-lee-dev-a-2026-11-20.progress.zip"] == "unchanged"
    assert next(r for r in rows if r["file"] == str(old))["logs"] == {"older": 1}
    assert len(ev.read_jsonl(lay.events_file("ann-lee", "demo", "dev-a")).events) == 3

    r = dr.sync_drive(drive)["demo"]
    assert r["files"] == 2 and r["answers_new"] == 3 and r["students"] == 1

    # a newer export after sync replaces the file; the sync only adds the new events
    a.answer("L02-Q1", "ST03", 1.0, lesson="L02")
    phone_export(drive / "inbox" / "ann", "ann-lee-dev-a-2026-11-22.progress.zip", a)
    assert any(r["logs"] == {"updated": 1} for r in dr.ingest_inbox(drive))
    assert dr.sync_drive(drive)["demo"]["answers_new"] == 1


def test_inbox_diverged_logs_keep_the_union(drive, tmp_path):
    a = new_device(tmp_path, device_id="dev-a")
    a.start_session(1)
    a.answer("L01-Q1", "ST01", 1.0)
    lay = ev.Layout(drive)
    dest = lay.events_file("ann-lee", "demo", "dev-a")
    dest.parent.mkdir(parents=True)
    other = ev.make_event("hint", course="demo", student="ann-lee", device="dev-a", seq=9, data={"question_id": "L01-Q2"})
    dest.write_text(json.dumps(other) + "\n", encoding="utf-8")
    phone_export(drive / "inbox", "x.progress.zip", a)
    assert dr.ingest_inbox(drive)[0]["logs"] == {"merged": 1}
    assert len(ev.read_jsonl(dest).events) == 3


@pytest.mark.parametrize("bad", ["../evil.jsonl", "students/../../evil.txt", "/abs/students/x/profile.json",
                                 "C:/x/students/a/profile.json", "students\\..\\..\\evil.txt"])
def test_inbox_rejects_path_traversal(drive, tmp_path, bad):
    a = new_device(tmp_path)
    a.start_session(1)
    p = drive / "inbox" / "evil.progress.zip"
    p.parent.mkdir(parents=True)
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("students/ann-lee/demo/events-dev-a.jsonl", a.path.read_bytes())
        z.writestr(bad, b"pwned")
    rows = dr.ingest_inbox(drive)
    assert rows[0]["status"] == "rejected" and "unsafe path" in rows[0]["reason"]
    assert not (drive / "students").exists()            # nothing written at all
    assert not (tmp_path / "evil.jsonl").exists() and not (tmp_path / "evil.txt").exists()


def test_inbox_rejects_bad_files_and_limits(drive, tmp_path, monkeypatch):
    inbox = drive / "inbox"
    inbox.mkdir()
    (inbox / "notzip.zip").write_bytes(b"hello")
    with zipfile.ZipFile(inbox / "other.zip", "w") as z:
        z.writestr("readme.txt", b"hi")
    a = new_device(tmp_path)
    a.start_session(1)
    phone_export(inbox, "big.progress.zip", a)
    monkeypatch.setattr(dr, "MAX_ENTRY_BYTES", 10)
    rows = {Path(r["file"]).name: r for r in dr.ingest_inbox(drive)}
    assert "not a readable zip" in rows["notzip.zip"]["reason"]
    assert "no events" in rows["other.zip"]["reason"]
    assert "too large" in rows["big.progress.zip"]["reason"]
    assert all(r["status"] == "rejected" for r in rows.values())
    assert not (drive / "students").exists()

    # events that do not belong to the file's student/course/device are not copied
    monkeypatch.setattr(dr, "MAX_ENTRY_BYTES", 20 << 20)
    with zipfile.ZipFile(inbox / "foreign.progress.zip", "w") as z:
        z.writestr("students/bob/demo/events-dev-a.jsonl", a.path.read_bytes())
    r = next(r for r in dr.ingest_inbox(drive) if r["file"].endswith("foreign.progress.zip"))
    assert r["logs"] == {"empty": 1} and r["status"] == "unchanged"
    assert not (drive / "students" / "bob" / "demo").exists()


def test_inbox_cli_with_downloads_folder(topic, drive, tmp_path, capsys):
    dr.publish(topic, drive)
    a = new_device(tmp_path)
    a.start_session(1)
    a.answer("L01-Q1", "ST01", 1.0)
    dl = tmp_path / "Downloads"
    phone_export(dl, "ann-lee-dev-a-2026-11-20.progress.zip", a)
    phone_export(dl, "ann-lee-dev-a-2026-11-20.progress (1).zip", a)     # downloaded twice
    (dl / "holiday-photos.zip").write_bytes(b"not ours")                 # ignored: not a progress file
    assert cli.main(["sync-drive", "--drive", str(drive), "--inbox", str(dl)]) == 0
    out = capsys.readouterr().out
    assert "Inbox: 2 progress file(s) — 1 imported, 1 already imported, 0 rejected" in out
    assert "imported ann-lee-dev-a-2026-11-20.progress.zip: ann-lee" in out
    assert "1 student(s) (1 new)" in out
    with pytest.raises(SystemExit):
        cli.main(["sync-drive", "--drive", str(drive), "--inbox", str(tmp_path / "nope")])


# ---------------------------------------------------------------- feedback

def feedback_of(path: Path) -> tuple[dict, list[dict], list[dict]]:
    with zipfile.ZipFile(path) as z:
        man = json.loads(z.read("manifest.json"))
        g = ev.parse_jsonl(z.read("teacher/demo/grades.jsonl")).events
        n = ev.parse_jsonl(z.read("teacher/demo/notes.jsonl")).events
    return man, g, n


def test_feedback_zip_per_student_only_when_changed(topic, conn, drive, tmp_path, capsys):
    dr.publish(topic, drive)
    clock = Clock()
    ann = new_device(tmp_path, "ann-lee", "dev-a", clock)
    bob = new_device(tmp_path, "bob", "dev-b", clock)
    for d in (ann, bob):
        d.start_session(1)
        d.answer("L01-Q4", "ST02", None, type="open", answer="my answer")
        phone_export(drive / "inbox", f"{d.student}-{d.device}.progress.zip", d)
    assert cli.main(["sync-drive", "--drive", str(drive)]) == 0
    lay = ev.Layout(drive)
    assert not (drive / "feedback").exists()            # nothing graded yet → no feedback files

    aid = conn.execute("SELECT a.id FROM answers a JOIN students s ON s.id = a.student_id WHERE s.slug = 'ann-lee'").fetchone()[0]
    assert cli.main(["grade", "--topic", "demo", str(aid), "--score", "1", "--feedback", "Good proof."]) == 0
    assert cli.main(["sync-drive", "--drive", str(drive)]) == 0
    assert "feedback written for ann-lee" in capsys.readouterr().out
    fz = lay.feedback_zip("ann-lee", "demo")
    man, grades, notes = feedback_of(fz)
    assert man["kind"] == "study-feedback" and man["student"] == "ann-lee" and man["course"] == "demo"
    assert man["generated_at"].endswith("Z") and man["grades"] == 1 and man["notes"] == 0
    assert grades[0]["data"]["score"] == 1.0 and grades[0]["data"]["answer_event_id"] == ann.log[-1]["id"]
    assert notes == []
    assert not lay.feedback_zip("bob", "demo").exists()

    # unchanged → not rewritten
    mtime, data = fz.stat().st_mtime_ns, fz.read_bytes()
    r = dr.sync_drive(drive)["demo"]
    assert r["feedback_written"] == [] and r["feedback_unchanged"] == 1
    assert fz.stat().st_mtime_ns == mtime and fz.read_bytes() == data

    # a note for ann + a grade for bob → both files written, each with only its own student's events
    assert cli.main(["note", "--topic", "demo", "--student", "ann-lee", "--subtopic", "ST02", "--text", "Look at L01 again."]) == 0
    bid = conn.execute("SELECT a.id FROM answers a JOIN students s ON s.id = a.student_id WHERE s.slug = 'bob'").fetchone()[0]
    assert cli.main(["grade", "--topic", "demo", str(bid), "--score", "0.5", "--feedback", "Partly."]) == 0
    r = dr.sync_drive(drive)["demo"]
    assert r["feedback_written"] == ["ann-lee", "bob"]
    man, grades, notes = feedback_of(fz)
    assert man["grades"] == 1 and man["notes"] == 1 and notes[0]["data"]["body_md"] == "Look at L01 again."
    assert {e["student"] for e in grades + notes} == {"ann-lee"}
    _, bg, bn = feedback_of(lay.feedback_zip("bob", "demo"))
    assert [g["data"]["score"] for g in bg] == [0.5] and bn == []
