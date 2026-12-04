"""The PC side of the "PC progress on the phone" round trip (tests/desktopSync.test.ts), from the project root:

    python apps/studyapp-android/tests/roundtrip_desktop.py <work dir> <downloads dir> <student name>

In <work dir>: the fixture course as topic "demo" (topics root = <work dir>/topics) and the shared folder
<work dir>/StudySuite. Steps: publish → sync-drive --inbox <downloads> (the phone's answers) → the same
student studies one session in the desktop app → sync-drive (writes the feedback zip with events-desktop.jsonl).
Prints JSON: {feedback, desktop_events, desktop_answers, progress (the PC's progress.json), now}.
"""
import contextlib
import io
import json
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))


def main() -> int:
    work, downloads, name = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    os.environ["STUDYAPP_TOPICS_ROOT"] = str(work / "topics")
    from apps.studyapp import __main__ as cli
    from apps.studyapp import drive as dr
    from apps.studyapp import events as ev
    from apps.studyapp.config import Topic
    from apps.studyapp.db import connect, now
    from apps.studyapp.importer import import_topic
    from apps.studyapp.tests.test_drive_desktop import desktop_study

    topic = Topic("demo", work / "topics")
    if not topic.plan.exists():
        shutil.copytree(ROOT / "apps" / "studyapp" / "tests" / "fixtures" / "plan", topic.plan)
    assert not import_topic(topic).problems
    drive = work / "StudySuite"
    drive.mkdir(exist_ok=True)
    with contextlib.redirect_stdout(io.StringIO()):
        assert cli.main(["publish", "--topic", "demo", "--drive", str(drive)]) == 0
        assert cli.main(["sync-drive", "--drive", str(drive), "--inbox", downloads]) == 0
        conn = connect(topic.db_path)
        s = desktop_study(conn, topic, name)["student"]
        answers = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND event_id IS NULL", (s["id"],)).fetchone()[0]
        conn.close()
        res = dr.sync_drive(drive, ["demo"])["demo"]
    prog = json.loads((topic.student_dir(s["slug"]) / "progress.json").read_text(encoding="utf-8"))
    print(json.dumps({"feedback": str(ev.Layout(drive).feedback_zip(s["slug"], "demo")), "desktop_events": res["desktop_events"],
                      "desktop_answers": answers, "progress": prog, "now": now()}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
