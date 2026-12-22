"""plan/ folder → suite/study.db, with a human-readable suite/import_report.md.

Idempotent: content rows are upserted by stable ID, items no longer present are
marked retired, and student tables are never touched.
"""
from __future__ import annotations

import hashlib
import json
import re
import textwrap
from dataclasses import dataclass, field
from pathlib import Path

from .citations import link_checks, link_citations, load_sources
from .config import Topic
from .db import connect, now
from .lectures import parse_lecture
from .render import md_to_html

QUESTION_TYPES = {"mcq", "true-false", "short", "explain", "exercise"}
TYPE_ALIASES = {
    "multiple-choice": "mcq", "multiple choice": "mcq", "choice": "mcq",
    "true/false": "true-false", "truefalse": "true-false", "tf": "true-false", "t/f": "true-false",
    "short-answer": "short", "short answer": "short", "explanation": "explain", "exercise/problem": "exercise",
}
KNOWN_FIELDS = {"subtopic", "type", "difficulty", "question", "options", "answer", "accept", "hint", "grading",
                "language", "starter", "expected", "solution"}
LANGUAGES = {"cpp": "cpp", "c++": "cpp", "cxx": "cpp", "c": "c", "python": "python", "py": "python",
             "rust": "rust", "rs": "rust"}
FENCE_RE = re.compile(r"^\s*```[^\n]*\n(.*?)\n\s*```\s*$", re.S)

QHEAD_RE = re.compile(r"^#{3,4}\s+\**([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)\**\b")
FIELD_RE = re.compile(r"^\s*[-*]\s*([A-Za-z][\w-]*)\s*:\s*(.*)$")
KEYLINE_RE = re.compile(r"^\s*[-*]?\s*\**([A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+)\**\s*[:—–]\s*(.+)$")
OPTION_RE = re.compile(r"(?:^|\s)\(?([A-H])\)\s*")
LETTER_RE = re.compile(r"^\s*\(?([A-Ha-h])\b")
CHUNK_WORDS = 250
MAX_CHUNK_WORDS = 400


@dataclass
class ImportResult:
    plan_hash: str = ""
    counts: dict = field(default_factory=dict)
    problems: list = field(default_factory=list)   # (file, line, message)

    def problem(self, file: Path | str, line: int, msg: str) -> None:
        self.problems.append((str(file), line, msg))


# ---------------------------------------------------------------- parsing helpers

def plan_hash(plan: Path) -> str:
    h = hashlib.sha256()
    for f in sorted(p for p in plan.rglob("*") if p.is_file()):
        h.update(f.relative_to(plan).as_posix().encode())
        h.update(f.read_bytes())
    return h.hexdigest()[:16]


def split_front_matter(text: str) -> tuple[dict, str, int]:
    """Return (front_matter, body, body_start_line)."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, text, 1
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            fm = {}
            for raw in lines[1:i]:
                if ":" not in raw or raw.lstrip().startswith("#"):
                    continue
                k, v = raw.split(":", 1)
                v = v.strip()
                if v.startswith("[") and v.endswith("]"):
                    fm[k.strip()] = [x.strip().strip("'\"") for x in v[1:-1].split(",") if x.strip()]
                else:
                    fm[k.strip()] = v.strip("'\"")
            return fm, "\n".join(lines[i + 1:]), i + 2
    return {}, text, 1


def split_sections(body: str, start_line: int, level: int = 2) -> list[tuple[str, str, int]]:
    """Split markdown at headings of exactly `level` → [(title, text, line_of_heading)]. Preamble title is ''."""
    marker = "#" * level + " "
    out, title, buf, line0 = [], "", [], start_line
    in_fence = False
    for n, line in enumerate(body.splitlines(), start_line):
        if line.strip().startswith("```"):
            in_fence = not in_fence
        if not in_fence and line.startswith(marker) and not line.startswith(marker + "#"):
            out.append((title, "\n".join(buf), line0))
            title, buf, line0 = line[len(marker):].strip(), [], n
        else:
            buf.append(line)
    out.append((title, "\n".join(buf), line0))
    return [s for s in out if s[0] or s[1].strip()]


def parse_question_blocks(text: str, start_line: int) -> list[tuple[str, dict, int]]:
    """Parse `### ID` blocks with `- key: value` lines (continuation lines extend the last key).

    Fenced code blocks inside a field are kept verbatim (indentation, blank lines, `#include` lines);
    the fence's own indentation (e.g. 2 spaces under a list item) is removed from every code line."""
    blocks: list[tuple[str, dict, int]] = []
    cur_id, fields, last_key, line0 = None, {}, None, 0
    in_fence, fence_buf = False, []
    for n, line in enumerate(text.splitlines(), start_line):
        if in_fence:
            if line.strip().startswith("```"):
                in_fence = False
                if last_key:
                    code = textwrap.dedent("\n".join(l.rstrip() for l in fence_buf))
                    fields[last_key] += ("\n" + code if code else "") + "\n```"
                fence_buf = []
            else:
                fence_buf.append(line)
            continue
        m = QHEAD_RE.match(line)
        if m:
            if cur_id:
                blocks.append((cur_id, fields, line0))
            cur_id, fields, last_key, line0 = m.group(1), {}, None, n
            continue
        if line.startswith("#"):            # any other heading ends the current block
            if cur_id:
                blocks.append((cur_id, fields, line0))
            cur_id, fields, last_key = None, {}, None
            continue
        if cur_id is None:
            continue
        fm = FIELD_RE.match(line)
        if fm and fm.group(1).lower() in KNOWN_FIELDS:
            last_key = fm.group(1).lower()
            fields[last_key] = re.sub(r"\s{2,}#\s.*$", "", fm.group(2)).rstrip()   # drop template comments
            if fields[last_key].lstrip().startswith("```"):
                in_fence, fence_buf = True, []
        elif last_key and line.strip():
            if line.strip().startswith("```"):
                in_fence, fence_buf = True, []
                fields[last_key] = (fields[last_key] + "\n" + line.strip()).strip("\n")
            else:
                fields[last_key] = (fields[last_key] + "\n" + line.strip()).strip()
    if cur_id:
        blocks.append((cur_id, fields, line0))
    return blocks


def parse_options(raw: str) -> list[dict]:
    parts = OPTION_RE.split(" " + raw.replace("\n", " "))
    # parts: [prefix, 'A', 'text', 'B', 'text', ...]
    return [{"key": parts[i], "text": parts[i + 1].strip()} for i in range(1, len(parts) - 1, 2) if parts[i + 1].strip()]


def norm_type(t: str) -> str:
    t = t.strip().lower()
    return TYPE_ALIASES.get(t, t)


def build_question(qid: str, f: dict, res: ImportResult, file: Path, line: int,
                   lesson_id: str | None, exam_id: str | None, subtopic_ids: set[str]) -> dict | None:
    errors = []
    sub = (f.get("subtopic") or "").split()[0].strip(",") if f.get("subtopic") else ""
    if not sub:
        errors.append("missing subtopic")
    elif sub not in subtopic_ids:
        errors.append(f"unknown subtopic '{sub}'")
    qtype = norm_type(f.get("type", ""))
    if qtype not in QUESTION_TYPES:
        errors.append(f"invalid type '{f.get('type', '')}'")
    try:
        diff = int(re.match(r"\s*(\d)", f.get("difficulty", "")).group(1))
        if diff not in (1, 2, 3):
            raise ValueError
    except (AttributeError, ValueError):
        errors.append(f"invalid difficulty '{f.get('difficulty', '')}'")
        diff = 0
    prompt = f.get("question", "").strip()
    if not prompt:
        errors.append("missing question text")
    answer = f.get("answer", "").strip()
    if not answer:
        errors.append("missing answer key")
    options: list[dict] = []
    if qtype == "mcq":
        options = parse_options(f.get("options", ""))
        if len(options) < 2:
            errors.append("mcq needs options like 'A) … B) …'")
        m = LETTER_RE.match(answer)
        if answer and (not m or m.group(1).upper() not in {o["key"] for o in options}):
            errors.append(f"mcq answer '{answer[:20]}' is not one of the option letters")
    elif qtype == "true-false":
        options = [{"key": "true", "text": "True"}, {"key": "false", "text": "False"}]
        if answer and answer.split()[0].strip(".,").lower() not in ("true", "false", "t", "f"):
            errors.append("true-false answer must start with True or False")
    language = ""
    if f.get("language", "").strip():
        language = LANGUAGES.get(f["language"].strip().lower(), "")
        if not language:
            res.problem(file, line, f"{qid}: unknown language '{f['language'].strip()}' (use cpp, c, python or rust) — Run disabled")
    if (f.get("starter") or f.get("expected")) and not language:
        res.problem(file, line, f"{qid}: starter/expected given without a language — ignored")
    if errors:
        for e in errors:
            res.problem(file, line, f"{qid}: {e} — question skipped")
        return None
    accept = [a.strip() for a in f.get("accept", "").split("|") if a.strip()]
    return {
        "id": qid, "lesson_id": lesson_id, "exam_id": exam_id, "subtopic_id": sub, "type": qtype,
        "difficulty": diff, "prompt_md": prompt, "options": json.dumps(options, ensure_ascii=False),
        "accept": json.dumps(accept, ensure_ascii=False), "answer_key": answer,
        "grading_notes": f.get("grading", "").strip(), "hint": f.get("hint", "").strip(),
        "language": language, "starter": unfence(f.get("starter", "")) if language else "",
        "expected": unfence(f.get("expected", "")) if language else "",
        "solution": unfence(f.get("solution", "")) if language else "",
    }


def unfence(s: str) -> str:
    """Return the code inside a ```fenced``` block, or the text itself."""
    m = FENCE_RE.match(s.strip("\n"))
    return (m.group(1) if m else s).strip("\n")


def split_long(md: str) -> list[str]:
    """Split an over-long chunk at paragraph boundaries (never inside code fences) into ~CHUNK_WORDS pieces."""
    if len(md.split()) <= MAX_CHUNK_WORDS:
        return [md]
    pieces, buf, words, fences = [], [], 0, 0
    for para in re.split(r"\n\s*\n", md):
        buf.append(para)
        words += len(para.split())
        fences += para.count("```")
        if words >= CHUNK_WORDS and fences % 2 == 0:
            pieces.append("\n\n".join(buf))
            buf, words = [], 0
    if buf:
        if pieces and words < 60:
            pieces[-1] += "\n\n" + "\n\n".join(buf)
        else:
            pieces.append("\n\n".join(buf))
    return pieces


# ---------------------------------------------------------------- lessons / exams / plan

def parse_lesson(path: Path, res: ImportResult, subtopic_ids: set[str], sources: dict | None = None):
    text = link_citations(path.read_text(encoding="utf-8"), sources or {})
    fm, body, start = split_front_matter(text)
    lid = fm.get("id") or path.stem.split("-")[0]
    title = fm.get("title") or lid
    subs = fm.get("subtopics") or []
    if isinstance(subs, str):
        subs = [subs]
    for s in subs:
        if s not in subtopic_ids:
            res.problem(path, 1, f"{lid}: front matter lists unknown subtopic '{s}'")
    questions, chunk_mds, summary_md = [], [], ""
    for sec_title, sec_text, line in split_sections(body, start, 2):
        low = sec_title.lower()
        if low.startswith("check question") or low == "questions":
            for qid, f, qline in parse_question_blocks(sec_text, line + 1):
                q = build_question(qid, f, res, path, qline, lid, None, subtopic_ids)
                if q:
                    questions.append(q)
            continue
        if not sec_text.strip():
            continue
        if low.startswith("summary"):
            summary_md = sec_text
        if low == "theory":
            for sub_title, sub_text, _ in split_sections(sec_text, line + 1, 3):
                if not sub_text.strip():
                    continue
                for i, piece in enumerate(split_long(sub_text)):
                    t = sub_title or "Theory"
                    chunk_mds.append((t if i == 0 else f"{t} (cont.)", piece))
        else:
            for i, piece in enumerate(split_long(sec_text)):
                t = sec_title or title
                chunk_mds.append((t if i == 0 else f"{t} (cont.)", piece))
    if not chunk_mds:
        res.problem(path, 1, f"{lid}: lesson has no readable content")
    # attach each check question to the first chunk that mentions it, others to the last chunk
    chunks = [{"title": t, "html": md_to_html(m), "questions": []} for t, m in chunk_mds]
    for q in questions:
        idx = next((i for i, (_, m) in enumerate(chunk_mds) if re.search(rf"\b{re.escape(q['id'])}\b", m)), None)
        if chunks:
            chunks[idx if idx is not None else len(chunks) - 1]["questions"].append(q["id"])
    for ch in chunks:      # "▶ Check: L03-Q1" → a link to the question asked right after this chunk
        ch["html"] = link_checks(ch["html"], ch["questions"], {q["id"]: q["prompt_md"] for q in questions})
    lesson = {
        "id": lid, "title": title, "subtopics": json.dumps(subs), "body_md": body,
        "chunks": json.dumps(chunks, ensure_ascii=False), "summary_html": md_to_html(summary_md),
        "is_remedial": 1 if re.match(r"^L\d+R$", lid) else 0, "minutes": lesson_minutes(fm.get("minutes")),
    }
    return lesson, questions


def lesson_minutes(v) -> int | None:
    m = re.match(r"\s*(\d+)", str(v or ""))
    return int(m.group(1)) if m else None


def exam_kind(eid: str) -> str:
    if eid.startswith("Q-"):
        return "quiz"
    if eid.startswith("R-"):
        return "remedial"
    if eid.lower().startswith("final") or eid.startswith("F-"):
        return "final"
    return "review"


def parse_exam(path: Path, res: ImportResult, subtopic_ids: set[str], sources: dict | None = None):
    text = link_citations(path.read_text(encoding="utf-8"), sources or {})
    fm, body, start = split_front_matter(text)
    eid = fm.get("id") or path.stem
    kind = exam_kind(eid)
    m = re.match(r"^Q-(L\d+R?)$", eid)
    lesson_id = m.group(1) if m else None
    title_m = re.search(r"^#\s+(.+)$", body, re.M)
    title = fm.get("title") or (title_m.group(1).strip() if title_m else eid)
    raw_q: dict[str, tuple[dict, int]] = {}
    keys: dict[str, dict] = {}
    for sec_title, sec_text, line in split_sections(body, start, 2):
        low = sec_title.lower()
        if low.startswith("answer key") or low.startswith("answers"):
            blocks = parse_question_blocks(sec_text, line + 1)
            for qid, f, _ in blocks:
                keys.setdefault(qid, {}).update({k: v for k, v in f.items() if v})
            if not blocks:
                for kl in sec_text.splitlines():
                    km = KEYLINE_RE.match(kl)
                    if km:
                        keys.setdefault(km.group(1), {})["answer"] = km.group(2).strip()
        else:
            for qid, f, qline in parse_question_blocks(sec_text, line + 1):
                if qid in raw_q:
                    res.problem(path, qline, f"{qid}: duplicate question ID in exam — second one skipped")
                    continue
                raw_q[qid] = (f, qline)
    for kid in keys:
        if kid not in raw_q:
            res.problem(path, 1, f"answer key entry '{kid}' has no matching question")
    questions = []
    for qid, (f, qline) in raw_q.items():
        merged = {**f, **keys.get(qid, {})}
        q = build_question(qid, merged, res, path, qline, lesson_id, eid, subtopic_ids)
        if q:
            questions.append(q)
    if not questions:
        res.problem(path, 1, f"{eid}: exam has no valid questions")
    return {"id": eid, "kind": kind, "title": title, "lesson_id": lesson_id}, questions


def parse_plan_days(path: Path, res: ImportResult, exam_ids: list[str], lessons: list[dict]) -> list[dict]:
    days: list[dict] = []
    if path.exists():
        header: list[str] | None = None
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip().startswith("|"):
                header = None if not line.strip() else header
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if header is None:
                if any(c.lower() == "day" for c in cells):
                    header = [c.lower() for c in cells]
                continue
            if all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
                continue
            row = dict(zip(header, cells))
            dm = re.search(r"\d+", row.get("day", ""))
            if not dm:
                continue
            type_cell = next((v for k, v in row.items() if k.startswith("type")), "").lower()
            dtype = ("review" if "review" in type_cell else "exam" if ("exam" in type_cell or "final" in type_cell)
                     else "buffer" if "buffer" in type_cell else "new")
            lesson_cell = next((v for k, v in row.items() if k.startswith("lesson")), "")
            exam_cell = next((v for k, v in row.items() if k.startswith("exam")), "")
            cands = [e for e in exam_ids if re.search(rf"(?<![\w-]){re.escape(e)}(?![\w-])", exam_cell, re.I)]
            cands += [e for e in exam_ids if e not in cands and e.lower().startswith("w")
                      and re.search(rf"\b{re.escape(e.split('-')[0])}\b", exam_cell, re.I)]
            non_quiz = [e for e in cands if exam_kind(e) in ("review", "final")]
            days.append({"day": int(dm.group()), "type": dtype, "lessons": json.dumps(re.findall(r"\bL\d+R?\b", lesson_cell)),
                         "exam_id": (non_quiz or [None])[0], "notes": row.get("subtopics", "")})
        if not days:
            res.problem(path, 1, "no schedule table with a 'Day' column found — using lesson order")
    else:
        res.problem(path, 0, "teaching_plan.md missing — using lesson order")
    if not days:
        main = [l["id"] for l in lessons if not l["is_remedial"]]
        days = [{"day": i + 1, "type": "new", "lessons": json.dumps([lid]), "exam_id": None, "notes": ""} for i, lid in enumerate(main)]
        final = next((e for e in exam_ids if exam_kind(e) == "final"), None)
        if final:
            days.append({"day": len(days) + 1, "type": "exam", "lessons": "[]", "exam_id": final, "notes": ""})
    seen = set()
    unique = []
    for d in days:
        if d["day"] in seen:
            res.problem(path, 0, f"day {d['day']} listed twice — first row kept")
            continue
        seen.add(d["day"])
        unique.append(d)
    return unique


# ---------------------------------------------------------------- main entry

@dataclass
class ParsedPlan:
    meta: dict
    subtopics: list
    lessons: list
    exams: list
    questions: list          # de-duplicated
    days: list
    lectures: list = field(default_factory=list)     # plan/lectures/L##-lecture.md (optional)


def _lesson_ids_on_disk(plan: Path) -> list[tuple[str]]:
    """Lesson IDs of every lesson file (validating a lecture alone must still know the lessons)."""
    ids = []
    for p in (plan / "lessons").glob("*.md"):
        fm, _, _ = split_front_matter(p.read_text(encoding="utf-8"))
        ids.append((fm.get("id") or p.stem.split("-")[0],))
    return ids


def parse_plan(topic: Topic, res: ImportResult, only: set[str] | None = None) -> ParsedPlan:
    """Parse plan/ into memory. `only` restricts lessons/exams to these file names (validation of one writer's files)."""
    plan = topic.plan
    st_file = plan / "subtopics.json"
    if not st_file.exists():
        raise FileNotFoundError(f"{st_file} not found — run topic-analyst first")
    meta = json.loads(st_file.read_text(encoding="utf-8"))
    subtopics = meta.get("subtopics", [])
    subtopic_ids = {s["id"] for s in subtopics}
    res.plan_hash = plan_hash(plan)
    wanted = (lambda p: p.name in only) if only else (lambda p: True)
    sources = load_sources(topic.collection / "sources")     # [S###] citations become links

    lessons, questions, exams = [], [], []
    for p in sorted((plan / "lessons").glob("*.md")):
        if wanted(p):
            lesson, qs = parse_lesson(p, res, subtopic_ids, sources)
            lesson["_file"] = p.name
            lessons.append(lesson)
            questions += qs
    for p in sorted((plan / "exams").glob("*.md")):
        if wanted(p):
            exam, qs = parse_exam(p, res, subtopic_ids, sources)
            exams.append(exam)
            questions += qs

    lectures, lecture_seen = [], {}
    lesson_ids = {l["id"] for l in lessons}
    if only is None or any(n.endswith("-lecture.md") for n in only):
        known = lesson_ids | {r[0] for r in _lesson_ids_on_disk(plan)} if only else lesson_ids
        for p in sorted((plan / "lectures").glob("*.md")) if (plan / "lectures").is_dir() else []:
            if wanted(p):
                lec = parse_lecture(p, res.problem, known, sources)
                if lec is None:
                    continue
                if lec["lesson_id"] in lecture_seen:
                    res.problem(p, 1, f"{lec['lesson_id']}: a second lecture for the same lesson — skipped")
                    continue
                lecture_seen[lec["lesson_id"]] = p
                lectures.append(lec)

    unique_q, seen = [], {}
    for q in questions:
        if q["id"] in seen:
            res.problem(seen[q["id"]], 0, f"{q['id']}: duplicate question ID across files — later one skipped")
            continue
        seen[q["id"]] = q["lesson_id"] or q["exam_id"]
        unique_q.append(q)
    days = []
    if not only:
        days = parse_plan_days(plan / "teaching_plan.md", res, [e["id"] for e in exams], lessons)
        lesson_ids = {l["id"] for l in lessons}
        for d in days:
            for lid in json.loads(d["lessons"]):
                if lid not in lesson_ids:
                    res.problem("plan/teaching_plan.md", 0, f"day {d['day']} references missing lesson {lid}")
    return ParsedPlan(meta, subtopics, lessons, exams, unique_q, days, lectures)


def import_topic(topic: Topic) -> ImportResult:
    res = ImportResult()
    pp = parse_plan(topic, res)
    meta, subtopics, lessons, exams, unique_q, days = pp.meta, pp.subtopics, pp.lessons, pp.exams, pp.questions, pp.days
    lessons = [{k: v for k, v in l.items() if k != "_file"} for l in lessons]

    conn = connect(topic.db_path)
    try:
        with conn:
            for t in ("subtopics", "lessons", "exams", "questions", "lectures"):
                conn.execute(f"UPDATE {t} SET retired = 1")
            for i, s in enumerate(subtopics):
                conn.execute(
                    """INSERT INTO subtopics (id, title, weight, minutes, prerequisites, ord, retired)
                       VALUES (?,?,?,?,?,?,0)
                       ON CONFLICT(id) DO UPDATE SET title=excluded.title, weight=excluded.weight, minutes=excluded.minutes,
                         prerequisites=excluded.prerequisites, ord=excluded.ord, retired=0""",
                    (s["id"], s.get("title", s["id"]), int(s.get("weight", 1)), s.get("minutes"),
                     json.dumps(s.get("prerequisites", [])), i))
            for l in lessons:
                conn.execute(
                    """INSERT INTO lessons (id, title, subtopics, body_md, chunks, summary_html, is_remedial, minutes, retired)
                       VALUES (:id,:title,:subtopics,:body_md,:chunks,:summary_html,:is_remedial,:minutes,0)
                       ON CONFLICT(id) DO UPDATE SET title=excluded.title, subtopics=excluded.subtopics, body_md=excluded.body_md,
                         chunks=excluded.chunks, summary_html=excluded.summary_html, is_remedial=excluded.is_remedial,
                         minutes=excluded.minutes, retired=0""", l)
            for lec in pp.lectures:
                conn.execute(
                    """INSERT INTO lectures (lesson_id, title, minutes, sources, parts, retired)
                       VALUES (:lesson_id,:title,:minutes,:sources,:parts,0)
                       ON CONFLICT(lesson_id) DO UPDATE SET title=excluded.title, minutes=excluded.minutes,
                         sources=excluded.sources, parts=excluded.parts, retired=0""", lec)
            for e in exams:
                conn.execute(
                    """INSERT INTO exams (id, kind, title, lesson_id, retired) VALUES (:id,:kind,:title,:lesson_id,0)
                       ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, title=excluded.title, lesson_id=excluded.lesson_id, retired=0""", e)
            for i, q in enumerate(unique_q):
                conn.execute(
                    """INSERT INTO questions (id, lesson_id, exam_id, subtopic_id, type, difficulty, prompt_md, options, accept,
                         answer_key, grading_notes, hint, language, starter, expected, solution, ord, retired)
                       VALUES (:id,:lesson_id,:exam_id,:subtopic_id,:type,:difficulty,:prompt_md,:options,:accept,
                         :answer_key,:grading_notes,:hint,:language,:starter,:expected,:solution,:ord,0)
                       ON CONFLICT(id) DO UPDATE SET lesson_id=excluded.lesson_id, exam_id=excluded.exam_id, subtopic_id=excluded.subtopic_id,
                         type=excluded.type, difficulty=excluded.difficulty, prompt_md=excluded.prompt_md, options=excluded.options,
                         accept=excluded.accept, answer_key=excluded.answer_key, grading_notes=excluded.grading_notes,
                         hint=excluded.hint, language=excluded.language, starter=excluded.starter, expected=excluded.expected,
                         solution=excluded.solution,
                         ord=excluded.ord, retired=0""", {**q, "ord": i})
            conn.execute("DELETE FROM plan_days")
            for d in days:
                conn.execute("INSERT INTO plan_days (day, type, lessons, exam_id, notes) VALUES (:day,:type,:lessons,:exam_id,:notes)", d)
            period = int(meta.get("period_days") or max((d["day"] for d in days), default=7))
            conn.execute(
                """INSERT INTO content_meta (id, topic, plan_hash, imported_at, period_days, daily_minutes, level)
                   VALUES (1,?,?,?,?,?,?)
                   ON CONFLICT(id) DO UPDATE SET topic=excluded.topic, plan_hash=excluded.plan_hash, imported_at=excluded.imported_at,
                     period_days=excluded.period_days, daily_minutes=excluded.daily_minutes, level=excluded.level""",
                (meta.get("topic", topic.slug), res.plan_hash, now(), period, int(meta.get("daily_minutes") or 45), meta.get("level")))
        retired = {t: conn.execute(f"SELECT COUNT(*) FROM {t} WHERE retired = 1").fetchone()[0]
                   for t in ("subtopics", "lessons", "exams", "questions", "lectures")}
        per_sub = dict(conn.execute(
            "SELECT subtopic_id, COUNT(*) FROM questions WHERE retired = 0 GROUP BY subtopic_id").fetchall())
    finally:
        conn.close()

    res.counts = {"subtopics": len(subtopics), "lessons": len(lessons), "exams": len(exams),
                  "questions": len(unique_q), "plan_days": len(days), "lectures": len(pp.lectures), "retired": retired, "questions_per_subtopic": per_sub}
    for s in subtopics:
        if per_sub.get(s["id"], 0) < 8:
            res.problem("plan/", 0, f"{s['id']} has only {per_sub.get(s['id'], 0)} questions (curriculum-design asks for ≥ 8)")
    write_report(topic, res)
    return res


def write_report(topic: Topic, res: ImportResult) -> None:
    c = res.counts
    lines = [f"# Import report — {topic.slug}", f"Imported: {now()}  ·  plan hash `{res.plan_hash}`", "",
             "| Item | Count |", "|---|---|"]
    for k in ("subtopics", "lessons", "exams", "questions", "plan_days", "lectures"):
        lines.append(f"| {k} | {c.get(k, 0)} |")
    lines += ["", f"Retired (no longer in plan/): {c.get('retired', {})}", "", "## Questions per subtopic",
              "| Subtopic | Questions |", "|---|---|"]
    lines += [f"| {k} | {v} |" for k, v in sorted(c.get("questions_per_subtopic", {}).items())]
    lines += ["", f"## Problems ({len(res.problems)})"]
    lines += [f"- `{f}`{':' + str(n) if n else ''} — {m}" for f, n, m in res.problems] or ["- none"]
    topic.suite.mkdir(parents=True, exist_ok=True)
    (topic.suite / "import_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
