"""Study App hub: one local server for every course.

    python -m apps.studyapp app            # what study.cmd runs: opens the course chooser

The browser opens on a start page (/) where a student picks their name, sees all
courses (their own first, with day / lessons / mastery / reviews due) and continues
or starts one with a click. Each course's own app (server.create_app) is mounted at
/c/<course-slug>/ and works exactly as when served alone; its pages link back to /.

The student's course list is remembered in <topics root>/launcher.json (names and
course slugs only); progress always comes from each course's study.db.
"""
from __future__ import annotations

import threading

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import launcher as L
from . import runner
from .config import slugify
from .db import connect
from .server import LOCAL_HOSTS, STATIC, add_local_only, create_app


class Pick(BaseModel):
    student: str
    course: str


def course_url(course_slug: str, student_slug: str | None = None) -> str:
    return f"/c/{course_slug}/" + (f"#/s/{student_slug}" if student_slug else "")


def known_students(courses: list[L.Course]) -> list[dict]:
    """Students remembered by the launcher, plus anyone enrolled in a course's database."""
    state = L.load_state()
    names: dict[str, str] = {}
    for slug, entry in state.get("students", {}).items():
        names[slug] = entry.get("name") or slug
    for c in courses:
        if not c.ready:
            continue
        try:
            conn = connect(c.topic.db_path)
            try:
                for r in conn.execute("SELECT name, slug FROM students"):
                    names.setdefault(r["slug"], r["name"])
            finally:
                conn.close()
        except Exception:      # an unreadable course must not hide the others
            continue
    last = slugify(state.get("last_student") or "")
    out = [{"name": n, "slug": s, "last": s == last} for s, n in names.items()]
    return sorted(out, key=lambda x: (not x["last"], x["name"].lower()))


def courses_for(name: str) -> dict:
    """The chooser's data for one student: their courses (most recent first), then the rest."""
    name = " ".join(name.split())
    courses = L.discover()
    by_slug = {c.slug: c for c in courses}
    state = L.load_state()
    entry = state.get("students", {}).get(slugify(name), {"courses": []})
    status = {c.slug: L.course_status(c, name) for c in courses}
    hidden = set(entry.get("hidden", []))
    mine = [s for s in entry.get("courses", []) if s in by_slug]
    mine += [c.slug for c in courses                     # enrolled (e.g. via the console), unless removed
             if c.slug not in mine and c.slug not in hidden and status[c.slug] is not None]

    def card(c: L.Course) -> dict:
        return {"slug": c.slug, "title": c.title, "period_days": c.period_days, "ready": c.ready,
                "has_plan": c.has_plan, "status": status[c.slug], "summary": L.describe(c, status[c.slug])}

    return {"student": {"name": name, "slug": slugify(name)},
            "mine": [card(by_slug[s]) for s in mine],
            "others": [card(c) for c in courses if c.slug not in mine]}


def create_hub(run_enabled: bool = True, allowed_hosts: set[str] | None = None) -> FastAPI:
    hosts = set(allowed_hosts or LOCAL_HOSTS)
    hub = FastAPI(title="Study App", docs_url="/api/hub/docs", redoc_url=None)
    add_local_only(hub, hosts)
    hub.state.shutdown = None          # set by the launcher (cmd_app): stops the server
    mounted: set[str] = set()
    lock = threading.Lock()
    runner.ENABLED = run_enabled

    def mount(course: L.Course) -> None:
        """Serve a course's app at /c/<slug>/ (once). Mounting at runtime is fine: the
        router reads its route list per request."""
        with lock:
            if course.slug in mounted or not course.topic.db_path.exists():
                return
            hub.mount(f"/c/{course.slug}", create_app(course.topic, run_enabled=run_enabled, allowed_hosts=hosts))
            mounted.add(course.slug)

    for c in L.discover():
        if c.ready:
            mount(c)

    def course_or_404(slug: str) -> L.Course:
        course = next((c for c in L.discover() if c.slug == slug), None)
        if course is None:
            raise HTTPException(404, f"no course '{slug}'")
        return course

    def name_or_400(name: str) -> str:
        name = " ".join((name or "").split())
        if not name or len(name) > 60:
            raise HTTPException(400, "Please type your name (up to 60 characters).")
        return name

    @hub.get("/api/health")
    def health():
        return {"ok": True, "hub": True, "courses": sorted(mounted)}

    @hub.get("/api/hub/students")
    def students():
        return known_students(L.discover())

    @hub.get("/api/hub/courses")
    def courses(student: str):
        return courses_for(name_or_400(student))

    @hub.post("/api/hub/open")
    def open_course(body: Pick):
        """Continue (or start) a course: import it if needed, enroll the student, remember
        the choice, and return the address of the student's dashboard in that course."""
        name = name_or_400(body.student)
        course = course_or_404(body.course)
        try:
            fragment = L.prepare(course, name)
        except SystemExit as e:           # prepare() exits on an import failure (CLI style)
            raise HTTPException(500, str(e.code or "Could not prepare the course")) from None
        state = L.load_state()
        L.select_course(state, name, course.slug)
        L.save_state(state)
        mount(course)
        return {"url": course_url(course.slug, fragment.removeprefix("#/s/"))}

    @hub.post("/api/hub/forget")
    def forget(body: Pick):
        """Take a course off the student's list (their progress in it is kept)."""
        name = name_or_400(body.student)
        state = L.load_state()
        L.drop_course(state, name, body.course)
        L.save_state(state)
        return {"ok": True}

    @hub.post("/api/hub/quit")
    def quit_app():
        if hub.state.shutdown is None:
            raise HTTPException(400, "This Study App can't be closed from the page.")
        threading.Timer(0.3, hub.state.shutdown).start()   # answer first, then stop
        return {"ok": True}

    hub.mount("/static", StaticFiles(directory=STATIC), name="static")

    @hub.get("/", include_in_schema=False)
    def index():
        return FileResponse(STATIC / "hub.html", headers={"Cache-Control": "no-store"})

    return hub


# ---------------------------------------------------------------- launcher

BASE_PORT = L.BASE_PORT


def find_port() -> tuple[int, bool]:
    """(port, hub_already_running): reuse a running hub, else the first free port."""
    free = None
    for port in range(BASE_PORT, BASE_PORT + L.PORT_RANGE):
        if L._in_use(port):
            h = L._health(port)
            if h and h.get("hub"):
                return port, True
        elif free is None:
            free = port
    if free is None:
        raise SystemExit(f"No free port in {BASE_PORT}-{BASE_PORT + L.PORT_RANGE - 1}.")
    return free, False


def cmd_app(open_browser: bool = True, run_enabled: bool = True, student: str | None = None,
            topic: str | None = None) -> int:
    """Start the hub (or reuse a running one) and open the browser on the chooser, or
    straight on a course when --student and --topic are given."""
    import webbrowser

    import uvicorn

    path = "/"
    if student and topic:
        course = next((c for c in L.discover() if c.slug == topic), None)
        if course is None:
            raise SystemExit(f"Unknown course '{topic}'. Available: {', '.join(c.slug for c in L.discover()) or 'none'}")
        name = " ".join(student.split())
        fragment = L.prepare(course, name)
        state = L.load_state()
        L.select_course(state, name, course.slug)
        L.save_state(state)
        path = course_url(course.slug, fragment.removeprefix("#/s/"))
    port, running = find_port()
    url = f"http://127.0.0.1:{port}{path}"
    if running:
        print(f"The Study App is already running: {url}")
        if open_browser:
            webbrowser.open(url)
        return 0
    hub = create_hub(run_enabled=run_enabled)
    server = uvicorn.Server(uvicorn.Config(hub, host="127.0.0.1", port=port, log_level="warning"))
    hub.state.shutdown = lambda: setattr(server, "should_exit", True)
    print(f"Study App running at http://127.0.0.1:{port}/")
    print("Keep this window open while you study. Close it, or press \"Close app\" in the page, when you're done.")
    if open_browser:
        threading.Timer(1.2, webbrowser.open, args=(url,)).start()
    server.run()
    return 0


__all__ = ["create_hub", "cmd_app", "courses_for", "known_students"]
