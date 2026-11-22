"""Run button: code questions, runner, expected-output matching, and the local-only guard."""
import json

import pytest
from fastapi.testclient import TestClient

from apps.studyapp import __main__ as cli
from apps.studyapp import runner
from apps.studyapp.importer import import_topic
from apps.studyapp.server import create_app

from .conftest import new_student, start

CODE_LESSON = '''---
id: L03
title: "Code practice"
subtopics: [ST01]
---
## Theory
### Printing
```python
print("hello")
```

```cpp
#include <iostream>
int main() { std::cout << "hi\\n"; }
```

## Check questions
### L03-Q1
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: python
- question: Print the numbers 1 to 3, one per line. Starting point:
  ```python
  for i in range(3):
      pass
  ```
- starter:
  ```python
  for i in range(3):
      # print here
      pass
  ```
- expected:
  ```
  1
  2
  3
  ```
- answer: `for i in range(1, 4): print(i)`
- solution:
  ```python
  for i in range(1, 4):
      print(i)
  ```
- grading: 1 = correct output; 0.5 = off by one; 0 = otherwise.
'''

CODE_EXAM = '''# Code exam
## Questions
### XC-Q1
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: python
- question: Print 42.
- expected: 42
## Answer Key
### XC-Q1
- answer: print(42)
'''


@pytest.fixture
def code_topic(topic):
    (topic.plan / "lessons" / "L03-code.md").write_text(CODE_LESSON, encoding="utf-8")
    (topic.plan / "exams" / "R-ST01.md").write_text(CODE_EXAM, encoding="utf-8")
    res = import_topic(topic)
    assert res.problems == [], res.problems
    return topic


@pytest.fixture
def code_client(code_topic):
    with TestClient(create_app(code_topic, allowed_hosts={"testserver"})) as c:
        yield c


def test_code_question_import(code_topic, conn):
    q = conn.execute("SELECT * FROM questions WHERE id = 'L03-Q1'").fetchone()
    assert q["language"] == "python"
    assert q["starter"] == "for i in range(3):\n    # print here\n    pass"
    assert q["expected"] == "1\n2\n3"
    assert "```python\nfor i in range(3):\n    pass\n```" in q["prompt_md"]
    l03 = json.loads(conn.execute("SELECT chunks FROM lessons WHERE id = 'L03'").fetchone()[0])
    assert 'class="language-cpp"' in l03[0]["html"] and "#include &lt;iostream&gt;" in l03[0]["html"]


def test_run_endpoint_python_and_expected_match(code_client):
    info = code_client.get("/api/run/info").json()
    assert info["enabled"] and "python" in info["languages"]
    r = code_client.post("/api/run", json={"language": "python", "code": "for i in range(1, 4): print(i)",
                                           "question_id": "L03-Q1"}).json()
    assert r["status"] == "ok" and r["stdout"].split() == ["1", "2", "3"] and r["matches_expected"] is True
    r = code_client.post("/api/run", json={"language": "python", "code": "print(0)", "question_id": "L03-Q1"}).json()
    assert r["matches_expected"] is False
    # exam questions never reveal whether the output matches before submission
    r = code_client.post("/api/run", json={"language": "python", "code": "print(42)", "question_id": "XC-Q1"}).json()
    assert r["status"] == "ok" and "matches_expected" not in r
    r = code_client.post("/api/run", json={"language": "python", "code": "print(input()*2)", "stdin": "ab\n"}).json()
    assert r["stdout"].strip() == "abab"
    r = code_client.post("/api/run", json={"language": "python", "code": "raise SystemExit(3)"}).json()
    assert r["status"] == "runtime_error" and r["exit_code"] == 3


def test_public_question_has_editor_fields_but_no_expected(code_client, code_topic, conn):
    slug = new_student(code_client)
    sid = start(code_client, slug)["session_id"]
    with conn:
        iid = conn.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                           (sid, 0.5, "question", "L03-Q1", "plan")).lastrowid
    item = code_client.get(f"/api/sessions/{sid}/next").json()
    q = item["question"]
    assert q["language"] == "python" and q["starter"].startswith("for i") and q["has_expected"] is True
    assert "1\n2\n3" not in json.dumps(item)
    r = code_client.post("/api/questions/L03-Q1/answer",
                         json={"session_id": sid, "item_id": iid, "response": "for i in range(3): print(i)"}).json()
    assert r["status"] == "pending" and r["expected_output"] == "1\n2\n3"
    assert r["run_result"]["status"] == "ok" and r["run_result"]["matches_expected"] is False


def test_pending_shows_run_result(code_client, code_topic, conn, capsys):
    slug = new_student(code_client)
    sid = start(code_client, slug)["session_id"]
    with conn:
        iid = conn.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                           (sid, 0.5, "question", "L03-Q1", "plan")).lastrowid
    code_client.post("/api/questions/L03-Q1/answer", json={"session_id": sid, "item_id": iid,
                                                           "response": "for i in range(1, 4): print(i)"})
    cli.main(["pending", "--topic", "demo"])
    out = capsys.readouterr().out
    assert "RUN (Python" in out and "output matches expected" in out


def test_exam_submission_runs_code(code_client, code_topic, conn):
    slug = new_student(code_client)
    sid = start(code_client, slug)["session_id"]
    a = code_client.post("/api/exams/R-ST01/attempts", json={"session_id": sid, "student": slug}).json()
    code_client.put(f"/api/exam-attempts/{a['attempt_id']}/answers/XC-Q1", json={"response": "print(42)"})
    res = code_client.post(f"/api/exam-attempts/{a['attempt_id']}/submit", json={}).json()
    item = res["items"][0]
    assert item["run_result"]["matches_expected"] is True and item["status"] == "pending"


def test_solution_revealed_only_after_answer(code_client, code_topic, conn):
    q = conn.execute("SELECT solution FROM questions WHERE id = 'L03-Q1'").fetchone()
    assert q["solution"] == "for i in range(1, 4):\n    print(i)"
    slug = new_student(code_client)
    sid = start(code_client, slug)["session_id"]
    with conn:
        iid = conn.execute("INSERT INTO session_items (session_id, seq, kind, ref_id, origin) VALUES (?,?,?,?,?)",
                           (sid, 0.5, "question", "L03-Q1", "plan")).lastrowid
    assert "print(i)" not in json.dumps(code_client.get(f"/api/sessions/{sid}/next").json())
    r = code_client.post("/api/questions/L03-Q1/answer", json={"session_id": sid, "item_id": iid, "response": "print(1)"}).json()
    assert r["solution_code"] == q["solution"]


def test_validate_command(code_topic, capsys):
    assert cli.main(["validate", "--topic", "demo", "--files", "L03-code.md", "--run-code"]) == 0
    out = capsys.readouterr().out
    assert "1 lesson file(s)" in out and "OK" in out
    bad = CODE_LESSON.replace("for i in range(1, 4):\n      print(i)", "print('nope')").replace("L03", "L04")
    (code_topic.plan / "lessons" / "L04-bad.md").write_text(bad, encoding="utf-8")
    assert cli.main(["validate", "--topic", "demo", "--files", "L04-bad.md", "--run-code"]) == 1
    out = capsys.readouterr().out
    assert "L04-Q1 solution: output differs from expected" in out
    assert cli.main(["validate", "--topic", "demo", "--files", "missing.md"]) == 1


def test_disabled_run(code_topic):
    with TestClient(create_app(code_topic, run_enabled=False, allowed_hosts={"testserver"})) as c:
        assert c.get("/api/run/info").json() == {"enabled": False, "languages": {}}
        assert c.post("/api/run", json={"language": "python", "code": "print(1)"}).json()["status"] == "unavailable"
    runner.ENABLED = True


def test_local_only_guard(code_client):
    assert code_client.get("/api/health", headers={"host": "evil.example"}).status_code == 403
    r = code_client.post("/api/run", json={"language": "python", "code": "print(1)"}, headers={"origin": "http://evil.example"})
    assert r.status_code == 403
    r = code_client.post("/api/students", json={"name": "X"}, headers={"origin": "https://evil.example"})
    assert r.status_code == 403
    assert code_client.post("/api/run", json={"language": "python", "code": "print(1)"},
                            headers={"origin": "http://testserver"}).status_code == 200


@pytest.mark.skipif(runner.detect().get("cpp") is None, reason="no C++ toolchain on this machine")
def test_cpp_compile_and_errors(code_client):
    ok = code_client.post("/api/run", json={"language": "cpp", "code":
        '#include <iostream>\n#include <memory>\nint main() { auto p = std::make_unique<int>(41); std::cout << *p + 1 << "\\n"; }\n'}).json()
    assert ok["status"] == "ok" and ok["stdout"].strip() == "42", ok
    bad = code_client.post("/api/run", json={"language": "cpp", "code": 'int main() { int* p = "x"; }\n'}).json()
    assert bad["status"] == "compile_error" and "main.cpp" in bad["compile_output"] and "studyapp-run-" not in bad["compile_output"]
    loop = runner.run_code("cpp", "int main() { for (;;) {} }\n", run_timeout=1)
    assert loop["status"] == "timeout"
