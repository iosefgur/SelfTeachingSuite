"""The teacher's side of the phone round trip test (tests/feedback.test.ts), run from the project root:

    python apps/studyapp-android/tests/roundtrip_teacher.py <work dir> <downloads dir> <score> <feedback>

In <work dir>: the fixture course as topic "demo" (topics root = <work dir>/topics), the shared
folder <work dir>/StudySuite. Steps, exactly as a teacher runs them:
  publish → sync-drive --inbox <downloads dir> → grade every pending answer → sync-drive.
Prints JSON: {"feedback": <path of the student's feedback zip>, "graded": [answer event ids], "sync": <first sync output>}.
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
    work, downloads, score, feedback = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4]
    os.environ["STUDYAPP_TOPICS_ROOT"] = str(work / "topics")
    from apps.studyapp import __main__ as cli
    from apps.studyapp import events as ev
    from apps.studyapp.config import Topic
    from apps.studyapp.db import connect
    from apps.studyapp.importer import import_topic

    topic = Topic("demo", work / "topics")
    if not topic.plan.exists():
        shutil.copytree(ROOT / "apps" / "studyapp" / "tests" / "fixtures" / "plan", topic.plan)
    assert not import_topic(topic).problems
    drive = work / "StudySuite"
    drive.mkdir(exist_ok=True)
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        assert cli.main(["publish", "--topic", "demo", "--drive", str(drive)]) == 0
        assert cli.main(["sync-drive", "--drive", str(drive), "--inbox", downloads]) == 0
    first = out.getvalue()
    conn = connect(topic.db_path)
    rows = conn.execute("SELECT a.id, a.event_id, s.slug FROM answers a JOIN students s ON s.id = a.student_id "
                        "WHERE a.score IS NULL ORDER BY a.id").fetchall()
    conn.close()
    with contextlib.redirect_stdout(io.StringIO()):
        for r in rows:
            assert cli.main(["grade", "--topic", "demo", str(r["id"]), "--score", score, "--feedback", feedback]) == 0
        assert cli.main(["sync-drive", "--drive", str(drive)]) == 0
    student = rows[0]["slug"] if rows else ""
    print(json.dumps({"feedback": str(ev.Layout(drive).feedback_zip(student, "demo")) if rows else None,
                      "graded": [r["event_id"] for r in rows], "student": student, "sync": first}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
