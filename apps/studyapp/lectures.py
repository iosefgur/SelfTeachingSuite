"""Restudy + lecture mode: pure text functions (no DB, easy to port to the phone).

* `restudy_md`      — a lesson without check questions / "▶ Check" lines (theory and examples only)
* `parse_lecture`   — plan/lectures/L##-lecture.md → lecture dict (front matter, parts, spoken text), problems → report
* `lesson_prose_parts` — fallback script: the lesson theory as prose parts (code, tables skipped)
* `spoken_text`     — what a voice says for one markdown paragraph (no [S###], no markdown, no tags)
* `detect_language` — 'en' | 'ru' | 'he' | 'ar' from the text itself
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from .citations import link_citations
from .render import md_to_html

FENCE_RE = re.compile(r"^\s*(```|~~~)")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
CITE_RE = re.compile(r"\[\s*S\d{3}[^\]]*\]")
SOURCE_ID_RE = re.compile(r"^S\d{3}$")
SEE_RE = re.compile(r"\b(see|as (?:shown|mentioned|described|discussed|seen|noted)|shown|mentioned|described|discussed|listed|given)\s+(above|below)\b", re.I)
SPOKEN_WORDS_PER_MIN = 140
DROP_SECTIONS = ("check question", "questions", "quiz")


# ---------------------------------------------------------------- text → speech

def spoken_text(md: str) -> str:
    t = re.sub(r"<[^>]+>", "", md)                                   # html (citation anchors)
    t = CITE_RE.sub("", t)                                           # [S001], [S001, S004], [S003 p.4]
    t = re.sub(r"```.*?```", " ", t, flags=re.S)
    t = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", t)
    t = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", t)                   # [text](url) → text
    t = re.sub(r"`+([^`]*)`+", r"\1", t)
    t = re.sub(r"(\*\*|__)(.+?)\1", r"\2", t)
    t = re.sub(r"(?<![\w*])[*_](\S.*?\S|\S)[*_](?![\w*])", r"\1", t)
    t = re.sub(r"^\s{0,3}#{1,6}\s+", "", t, flags=re.M)
    t = re.sub(r"^\s*(?:[-*+]|\d+[.)])\s+", "", t, flags=re.M)
    t = re.sub(r"^\s*>\s?", "", t, flags=re.M)
    t = re.sub(r"[▶►✓✗🔊🎧•]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\s+([.,;:!?])", r"\1", t)
    return t


def detect_language(text: str) -> str:
    counts = {"he": len(re.findall(r"[֐-׿]", text)), "ar": len(re.findall(r"[؀-ۿ]", text)),
              "ru": len(re.findall(r"[Ѐ-ӿ]", text)), "en": len(re.findall(r"[A-Za-z]", text))}
    best = max(counts, key=counts.get)
    return best if counts[best] else "en"


# ---------------------------------------------------------------- lesson → restudy

def restudy_md(body_md: str) -> str:
    """The lesson as theory + examples: drops the check-question section and every '▶ Check…' line."""
    out, fence, dropping = [], False, False
    for line in body_md.splitlines():
        if FENCE_RE.match(line):
            fence = not fence
        if not fence:
            m = re.match(r"^##\s+(.*)$", line)
            if m:
                dropping = m.group(1).strip().lower().startswith(DROP_SECTIONS)
            if line.lstrip().startswith(("▶", "►")):
                continue
        if not dropping:
            out.append(line)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip() + "\n"


def restudy_html(body_md: str) -> str:
    return md_to_html(restudy_md(body_md))


def lesson_prose_parts(body_md: str) -> list[dict]:
    """Fallback lecture: the lesson's prose as parts [{heading, paragraphs:[{html, text}]}]; code, tables skipped."""
    parts: list[dict] = []
    cur = {"heading": "", "paragraphs": []}
    buf: list[str] = []
    fence = False

    def flush():
        nonlocal buf
        if buf:
            md = " ".join(x.strip() for x in buf)
            text = spoken_text(md)
            if len(text) > 1:
                cur["paragraphs"].append({"html": md_to_html(md), "text": text})
        buf = []

    def close_part():
        flush()
        if cur["paragraphs"]:
            parts.append({"heading": cur["heading"], "paragraphs": list(cur["paragraphs"])})
        cur["paragraphs"] = []

    for line in restudy_md(body_md).splitlines():
        if FENCE_RE.match(line):
            flush()
            fence = not fence
            continue
        if fence:
            continue
        h = HEADING_RE.match(line)
        if h:
            if len(h.group(1)) <= 3:
                close_part()
                cur["heading"] = spoken_text(h.group(2))
            else:
                flush()
            continue
        if not line.strip() or line.lstrip().startswith("|"):
            flush()
            continue
        if re.match(r"^\s*(?:[-*+]|\d+[.)])\s+", line):
            flush()
        buf.append(re.sub(r"^\s*(?:[-*+]|\d+[.)])\s+", "", line))
    close_part()
    return parts


# ---------------------------------------------------------------- lecture scripts

def parse_front_matter(text: str) -> tuple[dict | None, str, int]:
    """Strict-ish YAML subset: `key: value`, quoted strings, `[a, b]` lists, trailing ` # comments`."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None, text, 1
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            fm: dict = {}
            for raw in lines[1:i]:
                if ":" not in raw or raw.lstrip().startswith("#"):
                    continue
                k, v = raw.split(":", 1)
                v = v.strip()
                if v[:1] in "\"'":
                    end = v.find(v[0], 1)
                    v = v[1:end] if end > 0 else v[1:]
                else:
                    v = re.sub(r"\s+#.*$", "", v).strip()
                    if v.startswith("[") and v.endswith("]"):
                        v = [x.strip().strip("'\"") for x in v[1:-1].split(",") if x.strip()]
                fm[k.strip()] = v
            return fm, "\n".join(lines[i + 1:]), i + 2
    return None, text, 1


def parse_lecture(path: Path, report, lesson_ids: set[str], sources: dict | None = None) -> dict | None:
    """Parse one lecture file. `report(file, line, msg)` receives every problem; None when unusable."""
    text = path.read_text(encoding="utf-8")
    fm, body, start = parse_front_matter(text)

    def problem(line: int, msg: str):
        report(path, line, msg)

    if fm is None:
        problem(1, "lecture has no front matter (--- id, title, minutes, sources ---)")
        return None
    lid = str(fm.get("id") or "")
    if not lid:
        problem(1, "front matter has no id (the ID of the lesson this lecture belongs to)")
        return None
    if lid not in lesson_ids:
        problem(1, f"{lid}: no lesson with this ID in plan/lessons")
    name_id = re.match(r"^(L\d+R?)\b", path.name)
    if name_id and name_id.group(1) != lid:
        problem(1, f"{lid}: file name says {name_id.group(1)}")
    title = str(fm.get("title") or "").strip()
    if not title:
        problem(1, f"{lid}: front matter has no title")
    minutes = None
    try:
        minutes = int(str(fm.get("minutes", "")).strip())
        if minutes <= 0:
            raise ValueError
    except ValueError:
        problem(1, f"{lid}: minutes must be a positive whole number, got '{fm.get('minutes', '')}'")
    srcs = fm.get("sources", [])
    if isinstance(srcs, str):
        srcs = [srcs] if srcs else []
    for s in srcs:
        if not SOURCE_ID_RE.match(s):
            problem(1, f"{lid}: bad source ID '{s}' (use S001 style)")

    parts: list[dict] = []
    heads: list[str] = []
    fence = False
    cur: dict | None = None
    buf: list[str] = []
    bullets = 0

    def flush():
        nonlocal buf
        if buf and cur is not None:
            md = " ".join(x.strip() for x in buf)
            spoken = spoken_text(md)
            if spoken:
                cur["paragraphs"].append({"html": md_to_html(link_citations(md, sources or {})), "text": spoken})
        buf = []

    for n, line in enumerate(body.splitlines(), start):
        if FENCE_RE.match(line):
            problem(n, f"{lid}: code block in a lecture script — explain the code in words instead")
            fence = not fence
            continue
        if fence:
            continue
        h = HEADING_RE.match(line)
        if h and len(h.group(1)) == 2:
            flush()
            cur = {"heading": h.group(2).strip(), "paragraphs": []}
            parts.append(cur)
            heads.append(cur["heading"])
            bullets = 0
            continue
        if h:
            flush()
            continue
        if line.lstrip().startswith("|"):
            problem(n, f"{lid}: table in a lecture script — say it in prose")
            continue
        if not line.strip():
            flush()
            bullets = 0
            continue
        if cur is None:
            problem(n, f"{lid}: text before the first '## part' heading")
            cur = {"heading": "", "paragraphs": []}
            parts.append(cur)
        if re.match(r"^\s*(?:[-*+]|\d+[.)])\s+", line):
            flush()
            bullets += 1
            if bullets == 5:
                problem(n, f"{lid}: bullet list longer than 4 items — write it as prose")
            line = re.sub(r"^\s*(?:[-*+]|\d+[.)])\s+", "", line)
        if SEE_RE.search(line):
            problem(n, f"{lid}: 'see above/below' does not work when listened to")
        buf.append(line)
    flush()
    parts = [p for p in parts if p["paragraphs"]]
    if not parts:
        problem(1, f"{lid}: lecture has no '## part' sections with text")
        return None
    if not heads or heads[-1].strip().lower() != "recap":
        problem(1, f"{lid}: the last part must be '## Recap'")
    if lid not in lesson_ids or not title or minutes is None:
        return None                      # unusable: reported above; style problems still import
    return {"lesson_id": lid, "title": title, "minutes": minutes, "sources": json.dumps(srcs),
            "parts": json.dumps(parts, ensure_ascii=False)}


def spoken_items(parts: list[dict]) -> list[str]:
    """Everything a voice says, in order: each part's heading, then its paragraphs."""
    out: list[str] = []
    for p in parts:
        if p.get("heading"):
            out.append(spoken_text(p["heading"]).rstrip(".") + ".")
        out += [para["text"] for para in p["paragraphs"]]
    return out
