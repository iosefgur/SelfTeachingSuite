"""Study App hub (study.cmd): one server for every course, chosen on the start page."""
import shutil

from fastapi.testclient import TestClient

from apps.studyapp import launcher as L
from apps.studyapp.config import Topic
from apps.studyapp.hub import create_hub

from .conftest import FIXTURE_PLAN

HOSTS = {"testserver", "127.0.0.1", "localhost"}


def hub_client():
    return TestClient(create_hub(run_enabled=False, allowed_hosts=HOSTS))


def test_start_page_and_courses(topic):
    second = Topic("second", topic.root)           # a course with a plan but not imported yet
    shutil.copytree(FIXTURE_PLAN, second.plan)
    with hub_client() as c:
        r = c.get("/")
        assert r.status_code == 200 and 'src="/static/hub.js"' in r.text
        assert c.get("/static/hub.js").status_code == 200
        assert c.get("/api/health").json()["hub"] is True
        assert c.get("/api/hub/students").json() == []

        d = c.get("/api/hub/courses", params={"student": "  Ann   Lee "}).json()
        assert d["student"] == {"name": "Ann Lee", "slug": "ann-lee"}
        assert d["mine"] == []
        others = {x["slug"]: x for x in d["others"]}
        assert others["demo"]["ready"] and others["demo"]["period_days"] == 7
        assert not others["second"]["ready"] and others["second"]["has_plan"]
        assert c.get("/api/hub/courses", params={"student": " "}).status_code == 400


def test_open_enrolls_and_serves_the_course(topic):
    second = Topic("second", topic.root)
    shutil.copytree(FIXTURE_PLAN, second.plan)
    with hub_client() as c:
        r = c.post("/api/hub/open", json={"student": "Ann Lee", "course": "demo"})
        assert r.status_code == 200 and r.json()["url"] == "/c/demo/#/s/ann-lee"
        # the course's own page and API under /c/<course>/ (relative URLs in the page)
        page = c.get("/c/demo/")
        assert page.status_code == 200 and 'href="static/app.css?v=' in page.text
        assert c.get("/c/demo/static/app.js").status_code == 200
        assert c.get("/c/demo/api/meta").json()["slug"] == "demo"
        assert c.get("/c/demo/api/students/ann-lee").json()["plan_day"] == 1
        sess = c.post("/c/demo/api/students/ann-lee/sessions", json={}).json()
        assert c.get(f"/c/demo/api/sessions/{sess['session_id']}/next").status_code == 200

        # a course that isn't imported yet is imported on first open, then served
        assert c.get("/c/second/api/meta").status_code == 404
        r = c.post("/api/hub/open", json={"student": "Ann Lee", "course": "second"})
        assert r.json()["url"] == "/c/second/#/s/ann-lee" and second.db_path.exists()
        assert c.get("/c/second/api/meta").json()["slug"] == "second"

        d = c.get("/api/hub/courses", params={"student": "Ann Lee"}).json()
        assert [x["slug"] for x in d["mine"]] == ["second", "demo"]     # most recent first
        demo = d["mine"][1]
        assert demo["status"]["day"] == 1 and demo["status"]["active"] is True
        assert c.get("/api/hub/students").json() == [{"name": "Ann Lee", "slug": "ann-lee", "last": True}]
        assert c.post("/api/hub/open", json={"student": "Ann Lee", "course": "nope"}).status_code == 404


def test_remove_from_list_keeps_progress(topic):
    with hub_client() as c:
        c.post("/api/hub/open", json={"student": "Bo", "course": "demo"})
        assert c.post("/api/hub/forget", json={"student": "Bo", "course": "demo"}).json() == {"ok": True}
        d = c.get("/api/hub/courses", params={"student": "Bo"}).json()
        assert d["mine"] == [] and d["others"][0]["slug"] == "demo"     # enrolled, but off the list
        assert d["others"][0]["status"]["day"] == 1                      # progress kept
        c.post("/api/hub/open", json={"student": "Bo", "course": "demo"})
        assert [x["slug"] for x in c.get("/api/hub/courses", params={"student": "Bo"}).json()["mine"]] == ["demo"]
        assert "hidden" not in L.load_state()["students"]["bo"] or L.load_state()["students"]["bo"]["hidden"] == []


def test_students_enrolled_outside_the_hub_are_listed(topic, client):
    client.post("/api/students", json={"name": "Cy"})                # e.g. via serve --topic
    with hub_client() as c:
        assert {"name": "Cy", "slug": "cy", "last": False} in c.get("/api/hub/students").json()
        assert [x["slug"] for x in c.get("/api/hub/courses", params={"student": "Cy"}).json()["mine"]] == ["demo"]


def test_close_app_and_local_only(topic):
    hub = create_hub(run_enabled=False, allowed_hosts=HOSTS)
    with TestClient(hub) as c:
        assert c.post("/api/hub/quit").status_code == 400              # no server to stop
        stopped = []
        hub.state.shutdown = lambda: stopped.append(True)
        assert c.post("/api/hub/quit").json() == {"ok": True}
        assert c.post("/api/hub/open", json={"student": "Di", "course": "demo"},
                      headers={"origin": "http://evil.example"}).status_code == 403
    with TestClient(create_hub(run_enabled=False, allowed_hosts={"127.0.0.1"})) as c:
        assert c.get("/api/hub/students").status_code == 403           # Host check (DNS rebinding)
    import time
    time.sleep(0.5)
    assert stopped == [True]
