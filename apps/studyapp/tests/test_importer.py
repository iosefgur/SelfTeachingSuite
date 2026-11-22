import json

from apps.studyapp import progress_bridge as pb
from apps.studyapp.importer import import_topic, parse_question_blocks


def test_counts_and_structure(topic, conn):
    counts = {t: conn.execute(f"SELECT COUNT(*) FROM {t} WHERE retired = 0").fetchone()[0]
              for t in ("subtopics", "lessons", "exams", "questions")}
    assert counts == {"subtopics": 4, "lessons": 3, "exams": 4, "questions": 35}
    assert conn.execute("SELECT COUNT(*) FROM plan_days").fetchone()[0] == 7
    day3 = conn.execute("SELECT * FROM plan_days WHERE day = 3").fetchone()
    assert day3["type"] == "review" and day3["exam_id"] == "W1-review"
    assert conn.execute("SELECT exam_id FROM plan_days WHERE day = 7").fetchone()[0] == "final"
    l01 = conn.execute("SELECT * FROM lessons WHERE id = 'L01'").fetchone()
    chunks = json.loads(l01["chunks"])
    assert [c["questions"] for c in chunks if c["questions"]] == [["L01-Q1", "L01-Q2"], ["L01-Q3"], ["L01-Q4"]]
    assert conn.execute("SELECT is_remedial FROM lessons WHERE id = 'L01R'").fetchone()[0] == 1
    assert (topic.suite / "import_report.md").exists()


def test_answer_key_line_format(conn):
    # Q-L02 uses "- ID: answer" lines instead of ### blocks
    assert conn.execute("SELECT answer_key FROM questions WHERE id = 'Q-L02-1'").fetchone()[0] == "A"
    q = conn.execute("SELECT * FROM questions WHERE id = 'Q-L01-3'").fetchone()
    assert "isolated vertex" in json.loads(q["accept"])


def test_template_comment_stripped():
    blocks = parse_question_blocks("### L09-Q1\n- type: mcq\n- answer: B              # teacher-only\n", 1)
    assert blocks[0][1]["answer"] == "B"


def test_malformed_questions_reported_and_skipped(topic):
    (topic.plan / "exams" / "Q-BAD.md").write_text(
        "# Bad\n## Questions\n"
        "### BAD-Q1\n- subtopic: ST99\n- type: mcq\n- difficulty: 2\n- question: x?\n- options: A) a B) b\n- answer: A\n"
        "### BAD-Q2\n- subtopic: ST01\n- type: essay\n- difficulty: 2\n- question: y?\n- answer: y\n"
        "### BAD-Q3\n- subtopic: ST01\n- type: mcq\n- difficulty: 1\n- question: z?\n- options: A) a B) b\n- answer: E\n"
        "### GOOD-Q1\n- subtopic: ST01\n- type: true-false\n- difficulty: 1\n- question: ok?\n- answer: True\n",
        encoding="utf-8")
    res = import_topic(topic)
    msgs = " ".join(m for _, _, m in res.problems)
    assert "unknown subtopic 'ST99'" in msgs and "invalid type 'essay'" in msgs and "not one of the option letters" in msgs
    assert res.counts["questions"] == 36
    report = (topic.suite / "import_report.md").read_text(encoding="utf-8")
    assert "BAD-Q1" in report and "GOOD-Q1" not in report


def test_reimport_keeps_student_data_and_retires_removed(topic, conn):
    student, _ = pb.ensure_student(conn, topic, "Bo")
    q = conn.execute("SELECT * FROM questions WHERE id = 'L01-Q1'").fetchone()
    pb.record_answer(conn, topic, student, None, q, "C")
    (topic.plan / "exams" / "final.md").unlink()
    import_topic(topic)
    assert conn.execute("SELECT COUNT(*) FROM answers").fetchone()[0] == 1
    assert conn.execute("SELECT COUNT(*) FROM students").fetchone()[0] == 1
    assert conn.execute("SELECT retired FROM exams WHERE id = 'final'").fetchone()[0] == 1
    assert conn.execute("SELECT COUNT(*) FROM questions WHERE retired = 1").fetchone()[0] == 8
