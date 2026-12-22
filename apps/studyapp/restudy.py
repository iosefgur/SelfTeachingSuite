"""Restudy screen + lecture mode: read-only views of the lessons. No questions, no exams, no sessions,
no answers — nothing here can change a student's progress."""
from __future__ import annotations

import json

from . import progress_bridge as pb
from .config import Topic
from .lectures import lesson_prose_parts, restudy_html


def list_lessons(conn, topic: Topic, student_slug: str | None) -> list[dict]:
    done = set(pb.progress(topic, student_slug).get("lessons_completed", [])) if student_slug else set()
    lec = {r["lesson_id"]: r["minutes"] for r in conn.execute("SELECT lesson_id, minutes FROM lectures WHERE retired = 0")}
    order = {}
    for d in conn.execute("SELECT * FROM plan_days ORDER BY day"):
        for lid in json.loads(d["lessons"]):
            order.setdefault(lid, d["day"])
    rows = conn.execute("SELECT id, title, minutes, is_remedial FROM lessons WHERE retired = 0").fetchall()
    out = [{"id": r["id"], "title": r["title"], "minutes": r["minutes"], "done": r["id"] in done,
            "has_lecture": r["id"] in lec, "lecture_minutes": lec.get(r["id"]), "remedial": bool(r["is_remedial"]),
            "day": order.get(r["id"])} for r in rows]
    return sorted(out, key=lambda x: (x["remedial"], x["day"] if x["day"] is not None else 10_000, x["id"]))


def lesson_view(conn, lesson_id: str) -> dict:
    l = conn.execute("SELECT * FROM lessons WHERE id = ? AND retired = 0", (lesson_id,)).fetchone()
    if l is None:
        raise KeyError(f"lesson '{lesson_id}' not found")
    lec = conn.execute("SELECT minutes FROM lectures WHERE lesson_id = ? AND retired = 0", (lesson_id,)).fetchone()
    return {"id": l["id"], "title": l["title"], "minutes": l["minutes"], "remedial": bool(l["is_remedial"]),
            "html": restudy_html(l["body_md"]), "has_lecture": lec is not None,
            "lecture_minutes": lec["minutes"] if lec else None}


def lecture_view(conn, lesson_id: str, fallback: bool = True) -> dict:
    """The lesson's lecture script, or (no script) the lesson theory as continuous prose with `fallback: true`."""
    l = conn.execute("SELECT * FROM lessons WHERE id = ? AND retired = 0", (lesson_id,)).fetchone()
    if l is None:
        raise KeyError(f"lesson '{lesson_id}' not found")
    lec = conn.execute("SELECT * FROM lectures WHERE lesson_id = ? AND retired = 0", (lesson_id,)).fetchone()
    if lec:
        return {"lesson_id": lesson_id, "title": lec["title"], "minutes": lec["minutes"], "sources": json.loads(lec["sources"]),
                "fallback": False, "parts": json.loads(lec["parts"])}
    if not fallback:
        raise KeyError(f"lesson '{lesson_id}' has no lecture script")
    return {"lesson_id": lesson_id, "title": l["title"], "minutes": l["minutes"], "sources": [], "fallback": True,
            "note": "No lecture script for this lesson yet — reading the lesson text instead (code is skipped).",
            "parts": lesson_prose_parts(l["body_md"])}
