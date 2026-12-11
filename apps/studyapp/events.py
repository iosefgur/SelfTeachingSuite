"""Drive sync protocol v1 — the event schema of the android-app skill §4, shared with the phone.

One JSON object per line (UTF-8) in append-only files, each with exactly one writer:
  students/<student>/<course>/events-<device-id>.jsonl   one student device (its whole log; with
                                                         file-based sharing the PC copies it there
                                                         from that device's progress export)
  teacher/<course>/grades.jsonl, notes.jsonl             the teacher's PC

Envelope: {"v":1, "id", "ts", "device", "seq", "type", "course", "student", "session", "data"}.
Merge rule: union all files, dedupe by `id`, order by (ts, device, seq); a `grade` overrides the
`score` (and feedback) of the answer event it references. Readers tolerate a truncated last
line (a file caught mid-upload) and skip invalid lines instead of failing.
Changing the schema means bumping `v` here AND in apps/studyapp-android/src/core (same change).
"""
from __future__ import annotations

import json
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from numbers import Real
from pathlib import Path
from typing import Iterable

from .grading import apply_hint_cap

V = 1
TEACHER_DEVICE = "teacher"
# The PC's own study history, exported for the phone (feedback zip member
# students/<s>/<course>/events-desktop.jsonl). Reserved: never accepted from a phone's export.
DESKTOP_DEVICE = "desktop"

# type -> data keys that must be present (values may be null where the skill allows it)
STUDENT_TYPES: dict[str, tuple[str, ...]] = {
    "session_start": ("number", "plan_day"),
    "session_finish": ("summary",),
    "answer": ("subtopic", "question_id", "type", "difficulty", "score", "answer"),
    "hint": ("question_id",),
    "lesson_done": ("lesson",),
    "exam_submit": ("exam_id", "answers", "score"),
    "run": ("question_id", "status", "matches_expected"),
    # self-teaching mode: the student graded an open answer of their own (this device's answer event)
    "self_grade": ("answer_event_id", "score", "feedback"),
}
TEACHER_TYPES: dict[str, tuple[str, ...]] = {
    "grade": ("answer_event_id", "score", "feedback"),
    "note": ("body_md",),
}
TYPES = {**STUDENT_TYPES, **TEACHER_TYPES}
ENVELOPE = ("v", "id", "ts", "device", "seq", "type", "course", "student", "session", "data")


class EventError(ValueError):
    pass


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def make_event(type: str, *, course: str, student: str, device: str, seq: int, data: dict,
               session: str | None = None, ts: str | None = None, id: str | None = None) -> dict:
    ev = {"v": V, "id": id or str(uuid.uuid4()), "ts": ts or utc_now(), "device": device, "seq": seq,
          "type": type, "course": course, "student": student, "session": session, "data": dict(data)}
    validate(ev)
    return ev


def errors(ev) -> list[str]:
    """Problems with one event (empty list = valid v1 event)."""
    if not isinstance(ev, dict):
        return ["not a JSON object"]
    out = [f"missing '{k}'" for k in ENVELOPE if k not in ev]
    if out:
        return out
    if ev["v"] != V:
        return [f"unsupported schema version v={ev['v']!r}"]
    for k in ("id", "ts", "device", "type", "course", "student"):
        if not isinstance(ev[k], str) or not ev[k]:
            out.append(f"'{k}' must be a non-empty string")
    if not isinstance(ev["seq"], int) or isinstance(ev["seq"], bool) or ev["seq"] < 0:
        out.append("'seq' must be a non-negative integer")
    if ev["session"] is not None and not isinstance(ev["session"], str):
        out.append("'session' must be a string or null")
    if isinstance(ev["ts"], str):
        try:
            datetime.fromisoformat(ev["ts"].replace("Z", "+00:00"))
        except ValueError:
            out.append("'ts' is not an ISO-8601 timestamp")
    data = ev["data"]
    if not isinstance(data, dict):
        return out + ["'data' must be an object"]
    if ev["type"] not in TYPES:
        return out + [f"unknown type {ev['type']!r}"]
    out += [f"data.{k} missing" for k in TYPES[ev["type"]] if k not in data]
    if ev["type"] in ("answer", "grade", "self_grade", "exam_submit") and "score" in data:
        s = data["score"]
        if s is not None and (not isinstance(s, Real) or isinstance(s, bool) or not 0 <= s <= 1):
            out.append("data.score must be null or a number 0..1")
    if ev["type"] in ("grade", "self_grade") and data.get("score") is None:
        out.append(f"data.score of a {ev['type']} cannot be null")
    if ev["type"] == "answer" and "difficulty" in data and data["difficulty"] not in (1, 2, 3):
        out.append("data.difficulty must be 1, 2 or 3")
    if ev["type"] == "exam_submit" and not isinstance(data.get("answers", []), list):
        out.append("data.answers must be a list of question ids")
    return out


def validate(ev) -> None:
    e = errors(ev)
    if e:
        raise EventError("; ".join(e))


def order_key(ev: dict) -> tuple:
    return (ev["ts"], ev["device"], ev["seq"])


# ---------------------------------------------------------------- reading

@dataclass
class ReadResult:
    events: list[dict] = field(default_factory=list)
    invalid: list[str] = field(default_factory=list)   # "file:line: reason"
    truncated: int = 0                                  # unfinished last lines (file still uploading)


def read_jsonl(path: Path, into: ReadResult | None = None) -> ReadResult:
    res = into or ReadResult()
    try:
        data = path.read_bytes()
    except OSError as e:
        res.invalid.append(f"{path.name}: unreadable ({e})")
        return res
    return parse_jsonl(data, path.name, res)


def parse_jsonl(data: bytes | str, name: str = "events.jsonl", into: ReadResult | None = None) -> ReadResult:
    """read_jsonl over already-loaded bytes or text (e.g. a file inside a zip)."""
    res = into or ReadResult()
    text = data.decode("utf-8", errors="replace") if isinstance(data, bytes) else data
    lines = text.split("\n")
    for n, line in enumerate(lines, 1):
        if not line.strip():
            continue
        last_unterminated = n == len(lines)        # no trailing newline after it
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            if last_unterminated:
                res.truncated += 1
            else:
                res.invalid.append(f"{name}:{n}: not valid JSON")
            continue
        e = errors(ev)
        if e:
            res.invalid.append(f"{name}:{n}: {'; '.join(e)}")
        else:
            res.events.append(ev)
    return res


def merge(events: Iterable[dict]) -> tuple[list[dict], int]:
    """Dedupe by id (first copy wins) and order by (ts, device, seq). Returns (events, duplicates)."""
    seen: dict[str, dict] = {}
    dups = 0
    for ev in events:
        if ev["id"] in seen:
            dups += 1
            continue
        seen[ev["id"]] = ev
    return sorted(seen.values(), key=order_key), dups


def apply_grades(events: list[dict], grades: Iterable[dict]) -> list[dict]:
    """Answer events with teacher grades applied (the latest grade per answer wins; hint used → max 0.5).
    Overridden copies carry `_grade` = the grade event id (local annotation, never written to Drive)."""
    latest: dict[str, dict] = {}
    for g in sorted(grades, key=order_key):
        if g["type"] == "grade":
            latest[g["data"]["answer_event_id"]] = g
    out = []
    hints: set[tuple] = set()
    for ev in events:
        if ev["type"] == "hint":
            hints.add((ev["session"], ev["data"]["question_id"]))
        g = latest.get(ev["id"]) if ev["type"] == "answer" else None
        if g:
            hinted = bool(ev["data"].get("hint_used")) or (ev["session"], ev["data"]["question_id"]) in hints
            ev = {**ev, "data": {**ev["data"], "score": apply_hint_cap(g["data"]["score"], hinted), "feedback": g["data"]["feedback"]},
                  "_grade": g["id"]}
        out.append(ev)
    return out


# ---------------------------------------------------------------- Drive folder layout (skill §3)

@dataclass(frozen=True)
class Layout:
    root: Path

    @property
    def courses(self) -> Path:
        return self.root / "courses"

    @property
    def index(self) -> Path:
        return self.courses / "index.json"

    def course_dir(self, slug: str) -> Path:
        return self.courses / slug

    def manifest(self, slug: str) -> Path:
        return self.course_dir(slug) / "manifest.json"

    def package(self, slug: str) -> Path:
        return self.course_dir(slug) / "study.db"

    def student_dir(self, student: str) -> Path:
        return self.root / "students" / student

    def profile(self, student: str) -> Path:
        return self.student_dir(student) / "profile.json"

    def events_dir(self, student: str, slug: str) -> Path:
        return self.student_dir(student) / slug

    def events_file(self, student: str, slug: str, device: str) -> Path:
        return self.events_dir(student, slug) / f"events-{device}.jsonl"

    def desktop_events_file(self, student: str, slug: str) -> Path:
        """The PC's own history of that student (written by sync-drive; a copy of the feedback zip member)."""
        return self.events_file(student, slug, DESKTOP_DEVICE)

    def teacher_dir(self, slug: str) -> Path:
        return self.root / "teacher" / slug

    def grades(self, slug: str) -> Path:
        return self.teacher_dir(slug) / "grades.jsonl"

    def notes(self, slug: str) -> Path:
        return self.teacher_dir(slug) / "notes.jsonl"

    def course_zip(self, slug: str) -> Path:
        """The one-file course package a student picks on the phone (manifest.json + study.db)."""
        return self.courses / f"{slug}.study.zip"

    @property
    def inbox(self) -> Path:
        """Students' "Send my progress" exports (*.progress.zip), anywhere below this folder."""
        return self.root / "inbox"

    def feedback_zip(self, student: str, slug: str) -> Path:
        return self.root / "feedback" / student / f"{slug}.feedback.zip"

    def published_courses(self) -> list[str]:
        return sorted(p.parent.name for p in self.courses.glob("*/manifest.json")) if self.courses.is_dir() else []

    def students_of(self, slug: str) -> list[str]:
        base = self.root / "students"
        if not base.is_dir():
            return []
        return sorted(d.name for d in base.iterdir() if (d / slug).is_dir() and any(phone_files(d / slug)))


@dataclass
class StudentLog:
    student: str
    events: list[dict]          # merged, deduped, ordered, grades applied
    files: int = 0
    duplicates: int = 0
    invalid: list[str] = field(default_factory=list)
    truncated: int = 0
    foreign: int = 0            # valid events whose course/student do not match the folder (ignored)


def phone_files(folder: Path) -> list[Path]:
    """The device logs in students/<s>/<course>/ — every events-*.jsonl except the PC's own events-desktop.jsonl."""
    return sorted(p for p in folder.glob("events-*.jsonl") if p.name != f"events-{DESKTOP_DEVICE}.jsonl")


def read_teacher(layout: Layout, slug: str) -> ReadResult:
    res = ReadResult()
    for p in (layout.grades(slug), layout.notes(slug)):
        if p.exists():
            read_jsonl(p, res)
    res.events, _ = merge(res.events)
    return res


def read_student(layout: Layout, student: str, slug: str, grades: Iterable[dict] = ()) -> StudentLog:
    res = ReadResult()
    files = phone_files(layout.events_dir(student, slug))
    for p in files:
        read_jsonl(p, res)
    mine = [e for e in res.events if e["course"] == slug and e["student"] == student and e["type"] in STUDENT_TYPES
            and e["device"] != DESKTOP_DEVICE]
    merged, dups = merge(mine)
    return StudentLog(student, apply_grades(merged, grades), files=len(files), duplicates=dups,
                      invalid=res.invalid, truncated=res.truncated, foreign=len(res.events) - len(mine))


# ---------------------------------------------------------------- writing (teacher files: PC only)

def append_event(path: Path, ev: dict) -> None:
    """Append one validated event line. Repairs an unterminated last line first so the new
    event is never glued onto it."""
    validate(ev)
    path.parent.mkdir(parents=True, exist_ok=True)
    prefix = ""
    if path.exists() and path.stat().st_size:
        with path.open("rb") as f:
            f.seek(-1, 2)
            if f.read(1) != b"\n":
                prefix = "\n"
    with path.open("a", encoding="utf-8", newline="\n") as f:
        f.write(prefix + json.dumps({k: ev[k] for k in ENVELOPE}, ensure_ascii=False) + "\n")


def next_teacher_seq(layout: Layout, slug: str) -> int:
    seqs = [e["seq"] for e in read_teacher(layout, slug).events if e["device"] == TEACHER_DEVICE]
    return max(seqs, default=0) + 1
