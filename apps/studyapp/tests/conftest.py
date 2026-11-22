import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from apps.studyapp.config import Topic
from apps.studyapp.db import connect
from apps.studyapp.importer import import_topic
from apps.studyapp.server import create_app

FIXTURE_PLAN = Path(__file__).parent / "fixtures" / "plan"
SLUG = "demo"


@pytest.fixture
def topic(tmp_path, monkeypatch) -> Topic:
    monkeypatch.setenv("STUDYAPP_TOPICS_ROOT", str(tmp_path))
    t = Topic(SLUG, tmp_path)
    shutil.copytree(FIXTURE_PLAN, t.plan)
    res = import_topic(t)
    assert res.problems == [], res.problems
    return t


@pytest.fixture
def conn(topic):
    c = connect(topic.db_path)
    yield c
    c.close()


@pytest.fixture
def client(topic):
    with TestClient(create_app(topic, allowed_hosts={"testserver", "127.0.0.1", "localhost"})) as c:
        yield c


def key_for(conn, qid: str) -> str:
    """Correct response for a question, derived from the DB (test-only)."""
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (qid,)).fetchone()
    if q["type"] == "mcq":
        return q["answer_key"].strip()[0]
    if q["type"] == "true-false":
        return q["answer_key"].split()[0].lower()
    import json
    acc = json.loads(q["accept"])
    return acc[0] if acc else q["answer_key"]


def wrong_for(conn, qid: str) -> str:
    q = conn.execute("SELECT * FROM questions WHERE id = ?", (qid,)).fetchone()
    if q["type"] == "mcq":
        right = q["answer_key"].strip()[0]
        return next(l for l in "ABCD" if l != right)
    if q["type"] == "true-false":
        return "false" if q["answer_key"].lower().startswith("t") else "true"
    return "definitely wrong 12345"


def new_student(client, name="Ann Lee"):
    r = client.post("/api/students", json={"name": name})
    assert r.status_code == 200
    return r.json()["slug"]


def start(client, slug, ahead=False):
    r = client.post(f"/api/students/{slug}/sessions", json={"ahead": ahead})
    assert r.status_code == 200, r.text
    return r.json()
