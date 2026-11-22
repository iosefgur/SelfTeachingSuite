"""Student launcher: course discovery, remembered selection, status lines, enrollment, port reuse."""
import shutil

from apps.studyapp import launcher as L
from apps.studyapp.config import Topic

from .conftest import FIXTURE_PLAN, new_student, start


def test_discover_and_status(topic, client):
    # a second course that has only a plan (not imported yet)
    other = Topic("second", topic.root)
    shutil.copytree(FIXTURE_PLAN, other.plan)
    courses = {c.slug: c for c in L.discover()}
    assert set(courses) == {"demo", "second"}
    assert courses["demo"].ready and courses["demo"].period_days == 7
    assert not courses["second"].ready and courses["second"].title == "Graph basics"
    assert "not imported yet" in L.describe(courses["second"], None)

    assert L.course_status(courses["demo"], "Ann Lee") is None
    slug = new_student(client, "Ann Lee")
    start(client, slug)
    st = L.course_status(courses["demo"], "Ann Lee")
    assert st["day"] == 1 and st["lessons_total"] >= 1 and st["active"] is True
    line = L.describe(courses["demo"], st)
    assert "day 1/7" in line and "session in progress" in line


def test_state_remembers_selection(topic):
    state = {}
    L.select_course(state, "Ann  Lee", "demo")
    L.select_course(state, "Ann Lee", "second")
    L.select_course(state, "Ann Lee", "demo")
    assert state["students"]["ann-lee"]["courses"] == ["demo", "second"]
    assert state["last_student"] == "Ann Lee"
    L.drop_course(state, "Ann Lee", "second")
    L.save_state(state)
    assert L.load_state()["students"]["ann-lee"]["courses"] == ["demo"]
    assert L.state_path() == topic.root / "launcher.json"


def test_prepare_imports_and_enrolls(topic):
    other = Topic("second", topic.root)
    shutil.copytree(FIXTURE_PLAN, other.plan)
    course = next(c for c in L.discover() if c.slug == "second")
    frag = L.prepare(course, "Bo")
    assert frag == "#/s/bo" and other.db_path.exists()
    assert (other.student_dir("bo") / "answers.jsonl").exists()
    assert L.prepare(course, "Bo") == "#/s/bo"      # second time: continue, no duplicate


def test_menu_enter_continues_last(topic, monkeypatch):
    state = {}
    L.select_course(state, "Cy", "demo")
    answers = iter(["", ""])                          # name = default, Enter = continue course 1
    monkeypatch.setattr("builtins.input", lambda _p="": next(answers))
    name, course = L.choose(state, None)
    assert name == "Cy" and course.slug == "demo"


def test_cmd_start_reuses_running_server(topic, monkeypatch):
    monkeypatch.setattr(L, "find_port", lambda slug: (8770, True))
    opened = []
    monkeypatch.setattr("webbrowser.open", opened.append)
    assert L.cmd_start("Di", "demo", last=False) == 0
    assert opened == ["http://127.0.0.1:8770/#/s/di"]
    assert L.load_state()["students"]["di"]["courses"] == ["demo"]
    # --last picks the remembered student and course
    opened.clear()
    assert L.cmd_start(None, None, last=True) == 0
    assert opened == ["http://127.0.0.1:8770/#/s/di"]
