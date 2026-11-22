"""Auto-grading of closed questions. Open answers return None (= pending for topic-teacher)."""
from __future__ import annotations

import json
import re

from .importer import LETTER_RE


def normalize(s: str) -> str:
    s = " ".join((s or "").lower().strip().split())
    return s.rstrip(".!;,")


def key_letter(answer_key: str) -> str | None:
    m = LETTER_RE.match(answer_key or "")
    return m.group(1).upper() if m else None


def tf_value(s: str) -> str | None:
    w = normalize(s).split(" ")[0] if s and s.strip() else ""
    return {"true": "true", "t": "true", "yes": "true", "false": "false", "f": "false", "no": "false"}.get(w)


def auto_grade(q, response: str) -> float | None:
    """Return 1.0 / 0.0 for auto-gradable answers, None when the teacher must grade."""
    qtype = q["type"]
    if qtype == "mcq":
        m = re.match(r"\s*\(?([A-Ha-h])\b", response or "")
        return 1.0 if m and m.group(1).upper() == key_letter(q["answer_key"]) else 0.0
    if qtype == "true-false":
        return 1.0 if tf_value(response) is not None and tf_value(response) == tf_value(q["answer_key"]) else 0.0
    if qtype == "short":
        accept = {normalize(a) for a in json.loads(q["accept"] or "[]")}
        if accept and normalize(response) in accept:
            return 1.0
        return None
    return None


def apply_hint_cap(score: float | None, hint_used: bool) -> float | None:
    return min(score, 0.5) if (score is not None and hint_used) else score


def auto_feedback(q, score: float) -> str:
    if score >= 1:
        return "Correct."
    if score > 0:
        return "Correct, but a hint was used (max 0.5)."
    if q["type"] == "mcq":
        letter = key_letter(q["answer_key"])
        opt = next((o["text"] for o in json.loads(q["options"]) if o["key"] == letter), "")
        return f"Not quite — the correct answer is {letter}) {opt}".strip()
    if q["type"] == "true-false":
        return f"Not quite — the statement is {tf_value(q['answer_key']).capitalize()}."
    return "Not quite."
