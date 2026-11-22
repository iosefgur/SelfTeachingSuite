"""Course discovery, per-student status and the remembered course selection, used by the
Study App's start page (hub.py; study.cmd runs `python -m apps.studyapp app`).

The old console menu is still available:
    python -m apps.studyapp start                       # interactive menu in the console
    python -m apps.studyapp start --student "Ann" --topic cpp-for-c-programmers
    python -m apps.studyapp start --last                # continue the last course without asking

The student's course selection is remembered in <topics root>/launcher.json
(names and course slugs only — progress always comes from each course's study.db).
"""
from __future__ import annotations

import json
import socket
import sys
import urllib.request
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from . import progress_bridge as pb
from . import sessions as ss
from .config import Topic, slugify, topics_root
from .db import connect

BASE_PORT = 8765
PORT_RANGE = 20          # one server per course: 8765 … 8784


# ---------------------------------------------------------------- state file

def state_path() -> Path:
    return topics_root() / "launcher.json"


def load_state() -> dict:
    try:
        data = json.loads(state_path().read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def save_state(state: dict) -> None:
    p = state_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def student_entry(state: dict, name: str) -> dict:
    name = " ".join(name.split())
    entry = state.setdefault("students", {}).setdefault(slugify(name), {"name": name, "courses": []})
    entry["name"] = name
    return entry


def select_course(state: dict, name: str, slug: str) -> None:
    entry = student_entry(state, name)
    if slug in entry["courses"]:
        entry["courses"].remove(slug)
    entry["courses"].insert(0, slug)          # most recent first
    if slug in entry.get("hidden", []):
        entry["hidden"].remove(slug)
    state["last_student"] = entry["name"]


def drop_course(state: dict, name: str, slug: str) -> None:
    entry = student_entry(state, name)
    if slug in entry["courses"]:
        entry["courses"].remove(slug)
    hidden = entry.setdefault("hidden", [])   # also when enrolled: don't list it as "yours" again
    if slug not in hidden:
        hidden.append(slug)


# ---------------------------------------------------------------- courses

@dataclass
class Course:
    slug: str
    title: str
    period_days: int | None
    ready: bool               # suite/study.db exists
    has_plan: bool

    @property
    def topic(self) -> Topic:
        return Topic.get(self.slug)


def plan_title(plan: Path) -> str | None:
    tp = plan / "teaching_plan.md"
    try:
        first = tp.read_text(encoding="utf-8").lstrip().splitlines()[0]
    except (OSError, IndexError):
        return None
    return first.lstrip("# ").split(" — ")[0].strip() or None


def discover() -> list[Course]:
    out = []
    root = topics_root()
    if not root.is_dir():
        return out
    for d in sorted(root.glob("*_collection")):
        slug = d.name[: -len("_collection")]
        t = Topic.get(slug)
        title, period = None, None
        if t.db_path.exists():
            try:
                conn = connect(t.db_path)
                m = ss.meta(conn)
                conn.close()
                if m:
                    title, period = m["topic"], m["period_days"]
            except Exception:       # unreadable DB: still list it so the student sees it
                pass
        title = plan_title(t.plan) or title or slug     # DB stores the slug; the plan has the readable name
        if t.db_path.exists() or t.plan.is_dir():
            out.append(Course(slug, title, period, t.db_path.exists(), t.plan.is_dir()))
    return out


def course_status(course: Course, name: str) -> dict | None:
    """Where this student is in this course, or None if not enrolled there yet."""
    if not course.ready:
        return None
    t = course.topic
    conn = connect(t.db_path)
    try:
        s = pb.get_student(conn, slugify(name))
        if s is None:
            return None
        day = ss.plan_day_for(conn, s)
        total = conn.execute("SELECT COUNT(*) FROM lessons WHERE retired = 0 AND is_remedial = 0").fetchone()[0]
        last = conn.execute("SELECT MAX(COALESCE(ended_at, started_at)) FROM sessions WHERE student_id = ?",
                            (s["id"],)).fetchone()[0]
        active = ss.active_session(conn, s["id"]) is not None
        pending = conn.execute("SELECT COUNT(*) FROM answers WHERE student_id = ? AND score IS NULL",
                               (s["id"],)).fetchone()[0]
    finally:
        conn.close()
    prog = {}
    pj = t.student_dir(slugify(name)) / "progress.json"
    try:
        prog = json.loads(pj.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        pass
    subs = prog.get("subtopics", {})
    return {
        "day": day, "lessons_done": len(prog.get("lessons_completed", [])), "lessons_total": total,
        "mastery_pct": prog.get("summary", {}).get("mastery_pct", 0.0),
        "due": sum(1 for v in subs.values() if v.get("due")),
        "last": last[:10] if last else None, "active": active, "pending": pending,
    }


def describe(course: Course, st: dict | None) -> str:
    if not course.ready:
        return "not imported yet (will be imported on first start)" if course.has_plan else "no content"
    if st is None:
        return f"{course.period_days or '?'} days · not started"
    bits = [f"day {st['day']}/{course.period_days or '?'}", f"lessons {st['lessons_done']}/{st['lessons_total']}",
            f"mastery {st['mastery_pct']:g}%"]
    if st["due"]:
        bits.append(f"{st['due']} review(s) due")
    if st["active"]:
        bits.append("session in progress")
    bits.append(f"last studied {st['last']}" if st["last"] else "no sessions yet")
    return " · ".join(bits)


# ---------------------------------------------------------------- servers

def _health(port: int) -> dict | None:
    try:
        req = urllib.request.Request(f"http://127.0.0.1:{port}/api/health")
        with urllib.request.urlopen(req, timeout=1.5) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception:
        return None


def _in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def find_port(slug: str) -> tuple[int, bool]:
    """(port, already_running). Reuses a Study App already serving this course."""
    free = None
    for port in range(BASE_PORT, BASE_PORT + PORT_RANGE):
        if _in_use(port):
            h = _health(port)
            if h and h.get("topic") == slug:
                return port, True
        elif free is None:
            free = port
    if free is None:
        sys.exit(f"No free port in {BASE_PORT}-{BASE_PORT + PORT_RANGE - 1}. Close some Study App windows and retry.")
    return free, False


# ---------------------------------------------------------------- interactive menu

def _ask(prompt: str) -> str:
    try:
        return input(prompt).strip()
    except EOFError:
        return "q"


def choose(state: dict, name: str | None) -> tuple[str, Course] | None:
    courses = discover()
    if not courses:
        print(f"No courses found under {topics_root()}. Ask topic-analyst to build one first.")
        return None
    default_name = name or state.get("last_student") or ""
    while not name:
        name = " ".join(_ask(f"Your name{f' [{default_name}]' if default_name else ''}: ").split()) or default_name
        if name.lower() == "q":
            return None
    by_slug = {c.slug: c for c in courses}
    while True:
        entry = student_entry(state, name)
        mine = [by_slug[s] for s in entry["courses"] if s in by_slug]
        # also show courses the student already has data in, even if not remembered here
        for c in courses:
            if c not in mine and course_status(c, name) is not None:
                mine.append(c)
        others = [c for c in courses if c not in mine]
        listing = mine + others
        print()
        print(f"  Hello, {name}!")
        if mine:
            print("  Your courses:")
            for i, c in enumerate(mine, 1):
                print(f"   {i}) {c.title:<34} {describe(c, course_status(c, name))}")
        if others:
            print("  Other available courses:")
            for i, c in enumerate(others, len(mine) + 1):
                print(f"   {i}) {c.title:<34} {describe(c, None)}")
        print()
        hint = "Enter = continue 1 · " if mine else ""
        ans = _ask(f"  {hint}number = start/continue · r<number> = remove from your list · q = quit: ").lower()
        if ans == "q":
            return None
        if ans == "" and mine:
            return name, mine[0]
        if ans.startswith("r") and ans[1:].strip().isdigit():
            i = int(ans[1:]) - 1
            if 0 <= i < len(mine):
                drop_course(state, name, mine[i].slug)
                save_state(state)
                print(f"  Removed {mine[i].title} from your list (your progress is kept).")
            continue
        if ans.isdigit() and 1 <= int(ans) <= len(listing):
            return name, listing[int(ans) - 1]
        print("  Please type one of the numbers shown.")


# ---------------------------------------------------------------- start

def prepare(course: Course, name: str) -> str:
    """Import if needed, enroll the student, return their URL fragment."""
    from .__main__ import cmd_import
    t = course.topic
    if not t.db_path.exists():
        print(f"Importing {course.title} …")
        if cmd_import(t) != 0:
            sys.exit("Import failed — see suite/import_report.md and ask topic-analyst to fix the plan.")
    conn = connect(t.db_path)
    try:
        row, created = pb.ensure_student(conn, t, name)
    finally:
        conn.close()
    if created:
        print(f"Enrolled {name} in {course.title} — day 1 starts today ({date.today().isoformat()}).")
    return f"#/s/{row['slug']}"


def cmd_start(student: str | None, topic: str | None, last: bool, open_browser: bool = True,
              run_enabled: bool = True) -> int:
    from .__main__ import cmd_serve
    state = load_state()
    courses = {c.slug: c for c in discover()}
    if last and not (student and topic):
        student = student or state.get("last_student")
        entry = state.get("students", {}).get(slugify(student or ""), {})
        topic = topic or next((s for s in entry.get("courses", []) if s in courses), None)
        if not (student and topic):
            print("No previous course remembered — choose one.")
    if student and topic:
        if topic not in courses:
            sys.exit(f"Unknown course '{topic}'. Available: {', '.join(courses) or 'none'}")
        picked = (" ".join(student.split()), courses[topic])
    else:
        picked = choose(state, student)
        if picked is None:
            return 0
    name, course = picked
    fragment = prepare(course, name)
    select_course(state, name, course.slug)
    save_state(state)
    port, running = find_port(course.slug)
    url = f"http://127.0.0.1:{port}/{fragment}"
    if running:
        print(f"{course.title} is already open at {url}")
        if open_browser:
            import webbrowser
            webbrowser.open(url)
        return 0
    print(f"\nStarting {course.title} for {name}. Keep this window open while you study; "
          f"close it (or Ctrl+C) when you're done.")
    return cmd_serve(course.topic, port, open_browser, run_enabled=run_enabled, open_path=fragment)
