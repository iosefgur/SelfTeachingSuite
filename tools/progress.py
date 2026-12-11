#!/usr/bin/env python3
"""Per-subtopic progress tracking for the Research & Self-Teaching Suite.

Rules are documented in .claude/skills/progress-tracking/SKILL.md.
Stdlib only.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

WINDOW = 10
MAX_REPS = 5
INTERVAL_DAYS = {"struggling": 0, "developing": 1, "proficient": 3, "mastered": 7}
LEVEL_ORDER = {"struggling": 0, "developing": 1, "proficient": 2, "mastered": 3, "not-started": 4}


def subtopics_path(student_dir: Path) -> Path:
    return student_dir.parent.parent / "plan" / "subtopics.json"


def load_subtopics(student_dir: Path) -> list[dict]:
    p = subtopics_path(student_dir)
    if not p.exists():
        return []
    return json.loads(p.read_text(encoding="utf-8")).get("subtopics", [])


def apply_regrades(records: list[dict]) -> list[dict]:
    """answers.jsonl is append-only: a changed grade is a later record with `"regrade": true` and the same
    (answer_id, question_id, ts). It replaces the original in place, so every answer counts once."""
    out: list[dict] = []
    pos: dict[tuple, int] = {}
    for r in records:
        key = (r.get("answer_id"), r.get("question_id"), r.get("ts"))
        if r.get("regrade") and key in pos:
            out[pos[key]] = r
            continue
        if r.get("answer_id") is not None:
            pos[key] = len(out)
        out.append(r)
    return out


def load_answers(student_dir: Path) -> list[dict]:
    p = student_dir / "answers.jsonl"
    if not p.exists():
        return []
    out = []
    for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        line = line.strip()
        if not line:
            continue
        try:
            out.append(json.loads(line))
        except json.JSONDecodeError:
            print(f"warning: answers.jsonl line {n} is not valid JSON, skipped", file=sys.stderr)
    return apply_regrades(out)


def level_for(recent: float, attempts: int) -> str:
    if attempts == 0:
        return "not-started"
    if recent < 0.50:
        return "struggling"
    if recent < 0.70:
        return "developing"
    if recent >= 0.85 and attempts >= 5:
        return "mastered"
    return "proficient"


def compute(student_dir: Path) -> dict:
    subtopics = load_subtopics(student_dir)
    answers = load_answers(student_dir)
    meta = {s["id"]: s for s in subtopics}
    by_st: dict[str, list[dict]] = {}
    for a in answers:
        by_st.setdefault(a["subtopic"], []).append(a)
    ids = [s["id"] for s in subtopics] + sorted(k for k in by_st if k not in meta)

    prev_path = student_dir / "progress.json"
    prev = json.loads(prev_path.read_text(encoding="utf-8")) if prev_path.exists() else {}
    today = date.today()

    stats = {}
    for sid in ids:
        hist = sorted(by_st.get(sid, []), key=lambda a: a["ts"])
        attempts = len(hist)
        win = hist[-WINDOW:]
        wsum = sum(a.get("difficulty", 2) for a in win)
        wscore = sum(a.get("difficulty", 2) * a["score"] for a in win)
        recent = (wscore + 1) / (wsum + 2)
        level = level_for(recent, attempts)
        if level == "mastered":
            reps = 0
        elif level == "not-started":
            reps = None
        else:
            reps = max(1, math.ceil(MAX_REPS * (1 - recent)))
        last = hist[-1]["ts"][:10] if hist else None
        next_review = None
        if last and level in INTERVAL_DAYS:
            next_review = (date.fromisoformat(last) + timedelta(days=INTERVAL_DAYS[level])).isoformat()
        stats[sid] = {
            "title": meta.get(sid, {}).get("title", "(not in subtopics.json)"),
            "weight": meta.get(sid, {}).get("weight", 1),
            "attempts": attempts,
            "correct": sum(a["score"] for a in hist),
            "overall_accuracy": round(sum(a["score"] for a in hist) / attempts, 3) if attempts else None,
            "recent_accuracy": round(recent, 3) if attempts else None,
            "level": level,
            "repetitions_required": reps,
            "last_attempt": last,
            "next_review": next_review,
            "due": bool(next_review and date.fromisoformat(next_review) <= today),
        }

    total_w = sum(s["weight"] for s in stats.values()) or 1
    return {
        "updated": datetime.now().isoformat(timespec="seconds"),
        "lessons_completed": prev.get("lessons_completed", []),
        "summary": {
            "answers": len(answers),
            "mastery_pct": round(100 * sum(s["weight"] for s in stats.values() if s["level"] == "mastered") / total_w, 1),
            "coverage_pct": round(100 * sum(1 for s in stats.values() if s["attempts"]) / (len(stats) or 1), 1),
            "overall_accuracy": round(sum(a["score"] for a in answers) / len(answers), 3) if answers else None,
        },
        "subtopics": stats,
    }


def due_list(progress: dict) -> list[tuple[str, dict]]:
    items = [(k, v) for k, v in progress["subtopics"].items() if v["due"]]
    return sorted(items, key=lambda kv: (LEVEL_ORDER[kv[1]["level"]], -kv[1]["weight"], kv[1]["recent_accuracy"] or 0))


def write_report(student_dir: Path, progress: dict) -> None:
    s = progress["summary"]
    acc = "" if s["overall_accuracy"] is None else f"{s['overall_accuracy']:.0%}"
    lines = [
        f"# Progress report — {student_dir.name}",
        f"Updated: {progress['updated']}",
        "",
        f"- Answers logged: {s['answers']}",
        f"- Overall accuracy: {acc}",
        f"- Mastery (weighted): {s['mastery_pct']}%",
        f"- Coverage: {s['coverage_pct']}%",
        f"- Lessons completed: {', '.join(progress['lessons_completed']) or 'none'}",
        "",
        "| Subtopic | Title | Attempts | Overall | Recent | Level | Reps next | Next review |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for sid, v in progress["subtopics"].items():
        pct = lambda x: "" if x is None else f"{x:.0%}"
        lines.append(
            f"| {sid} | {v['title']} | {v['attempts']} | {pct(v['overall_accuracy'])} | {pct(v['recent_accuracy'])} "
            f"| {v['level']} | {'' if v['repetitions_required'] is None else v['repetitions_required']} | {v['next_review'] or ''} |"
        )
    due = due_list(progress)
    lines += ["", "## Due for repetition"]
    lines += [f"- {sid} {v['title']} — {v['level']}, {v['repetitions_required']} question(s)" for sid, v in due] or ["- nothing due"]
    (student_dir / "progress_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def cmd_update(student_dir: Path) -> dict:
    progress = compute(student_dir)
    (student_dir / "progress.json").write_text(json.dumps(progress, indent=2, ensure_ascii=False), encoding="utf-8")
    write_report(student_dir, progress)
    return progress


def append_answer(student_dir: Path, rec: dict) -> None:
    """Append one graded answer record to answers.jsonl (used by the CLI and the Study App)."""
    student_dir.mkdir(parents=True, exist_ok=True)
    with (student_dir / "answers.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")


def mark_lesson_done(student_dir: Path, lesson: str) -> dict:
    progress = cmd_update(student_dir)
    if lesson not in progress["lessons_completed"]:
        progress["lessons_completed"].append(lesson)
    (student_dir / "progress.json").write_text(json.dumps(progress, indent=2, ensure_ascii=False), encoding="utf-8")
    write_report(student_dir, progress)
    return progress


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    lg = sub.add_parser("log", help="append one graded answer")
    lg.add_argument("student_dir")
    lg.add_argument("--subtopic", required=True)
    lg.add_argument("--question", required=True)
    lg.add_argument("--score", required=True, type=float, choices=[0.0, 0.5, 1.0])
    lg.add_argument("--difficulty", type=int, default=2, choices=[1, 2, 3])
    lg.add_argument("--type", default="short")
    lg.add_argument("--lesson", default="")
    lg.add_argument("--session", type=int, default=0)
    lg.add_argument("--answer", default="")
    lg.add_argument("--feedback", default="")
    for name in ("update", "due"):
        sub.add_parser(name).add_argument("student_dir")
    ld = sub.add_parser("lesson-done")
    ld.add_argument("student_dir")
    ld.add_argument("lesson")
    args = ap.parse_args()

    sd = Path(args.student_dir)
    sd.mkdir(parents=True, exist_ok=True)

    if args.cmd == "log":
        rec = {
            "ts": datetime.now().isoformat(timespec="seconds"), "session": args.session, "lesson": args.lesson,
            "subtopic": args.subtopic, "question_id": args.question, "type": args.type,
            "difficulty": args.difficulty, "score": args.score, "answer": args.answer, "feedback": args.feedback,
        }
        append_answer(sd, rec)
        v = cmd_update(sd)["subtopics"][args.subtopic]
        print(f"logged {args.question} ({args.subtopic}) score={args.score} -> {v['level']}, "
              f"recent={v['recent_accuracy']}, reps next={v['repetitions_required']}")
    elif args.cmd == "update":
        s = cmd_update(sd)["summary"]
        print(f"updated: {s}")
    elif args.cmd == "due":
        progress = cmd_update(sd)
        due = due_list(progress)
        if not due:
            print("nothing due")
        for sid, v in due:
            print(f"{sid}\t{v['level']}\trecent={v['recent_accuracy']}\treps={v['repetitions_required']}\t{v['title']}")
    elif args.cmd == "lesson-done":
        progress = mark_lesson_done(sd, args.lesson)
        print(f"lessons completed: {progress['lessons_completed']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
