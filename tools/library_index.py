"""Index the books in library/ by section: headings, page/line ranges and keywords.

Stores no body text (copyright rule 2) -- only titles, ranges and keywords -- so the
researcher can find the pages it needs and Read only those.

    python tools/library_index.py build [--force]
    python tools/library_index.py find "<keywords>" [--top 10] [--book <text>]
    python tools/library_index.py list

PDF, EPUB, MOBI, FB2 need PyMuPDF (pip install pymupdf); .md/.txt/source files use the stdlib.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LIBRARY = ROOT / "library"
DEFAULT_OUT = ROOT / ".cache" / "library_index"
INDEX_VERSION = 1

DOC_EXT = {".pdf", ".epub", ".mobi", ".fb2", ".xps", ".cbz"}
MD_EXT = {".md", ".markdown"}
TEXT_EXT = {".txt", ".rst"}
CODE_EXT = {".c", ".h", ".cpp", ".hpp", ".cc", ".rs", ".py", ".js", ".ts", ".java", ".go"}
PAGES_PER_WINDOW = 10   # PDF without outline or headings
LINES_PER_WINDOW = 200  # plain text without headings
KEYWORDS_PER_SECTION = 10

STOPWORDS = set("""
a about above after again against all also am an and any are as at be because been before being
below between both but by can could did do does doing down during each either else even every few
for from further had has have having he her here hers herself him himself his how however i if in
into is it its itself just let like may me might more most must my myself no nor not now of off on
once only or other our ours ourselves out over own same shall she should so some such than that the
their theirs them themselves then there these they this those through to too under until up upon us
use used uses using very via was we were what when where which while who whom why will with within
without would yes yet you your yours yourself yourselves one two three first second new see also get
gets got make makes made way ways thing things many much well need needs want wants example examples
following follows chapter section page figure table note shown show shows let's i'm it's don't can't
we'll you'll that's there's here's isn't aren't doesn't didn't won't
""".split())
WORD_RE = re.compile(r"[A-Za-z][A-Za-z0-9_+#'-]{2,}")


# ---------------------------------------------------------------- helpers
def _out(text: str = "") -> None:
    sys.stdout.write(text + "\n")


def slugify(rel: str) -> str:
    s = re.sub(r"[^A-Za-z0-9]+", "-", rel).strip("-").lower()
    return s[:120] or "book"


def tokens(text: str) -> list[str]:
    out = []
    for w in WORD_RE.findall(text):
        w = w.lower().strip("'-")
        if len(w) > 2 and w not in STOPWORDS and not w.isdigit():
            out.append(w)
    return out


def _load_pymupdf():
    try:
        import pymupdf  # type: ignore
    except ImportError:
        try:
            import fitz as pymupdf  # type: ignore
        except ImportError:
            return None
    return pymupdf


def add_keywords(sections: list[dict], texts: list[str]) -> None:
    """tf-idf keywords per section (idf across the sections of one book)."""
    counts = [Counter(tokens(t)) for t in texts]
    df = Counter()
    for c in counts:
        df.update(c.keys())
    n = max(len(counts), 1)
    for sec, c in zip(sections, counts):
        title_words = set(tokens(sec["title"]))
        scored = sorted(
            ((tf * (math.log((1 + n) / (1 + df[w])) + 1), w) for w, tf in c.items() if w not in title_words),
            reverse=True,
        )
        sec["keywords"] = [w for _, w in scored[:KEYWORDS_PER_SECTION]]


def ranges_from_starts(starts: list[tuple[int, str, int]], last: int) -> list[dict]:
    """starts: (level, title, start) sorted by start; a section ends before the next
    entry of the same or a higher level (lower number), else at the end of the book."""
    sections = []
    for i, (lvl, title, start) in enumerate(starts):
        end = last
        for lvl2, _, start2 in starts[i + 1:]:
            if lvl2 <= lvl:
                end = max(start, start2 - 1) if start2 > start else start
                break
        sections.append({"title": title.strip()[:160], "level": lvl, "start": start, "end": end})
    return sections


# ---------------------------------------------------------------- extractors
def index_document(path: Path, pymupdf) -> dict:
    doc = pymupdf.open(str(path))
    try:
        n = doc.page_count
        page_texts = [doc.load_page(i).get_text("text") for i in range(n)]
        toc = [(lvl, title, page) for lvl, title, page, *_ in doc.get_toc(simple=False) if title.strip() and page >= 1]
        method = "outline"
        if not toc:
            toc = guess_headings(doc)
            method = "headings"
        if not toc:
            toc = [(1, f"pages {s}-{min(s + PAGES_PER_WINDOW - 1, n)}", s) for s in range(1, n + 1, PAGES_PER_WINDOW)]
            method = "windows"
        toc.sort(key=lambda e: (e[2], e[0]))
        sections = ranges_from_starts(toc, n)
        add_keywords(sections, ["\n".join(page_texts[s["start"] - 1:s["end"]]) for s in sections])
        title = (doc.metadata or {}).get("title") or path.stem
        return {"unit": "page", "units": n, "method": method, "title": title.strip() or path.stem, "sections": sections}
    finally:
        doc.close()


def guess_headings(doc) -> list[tuple[int, str, int]]:
    """No outline: treat short lines in a font clearly larger than body text as headings."""
    sizes = Counter()
    lines_by_page = []
    for pno in range(doc.page_count):
        page_lines = []
        for block in doc.load_page(pno).get_text("dict").get("blocks", []):
            for line in block.get("lines", []):
                text = "".join(s.get("text", "") for s in line.get("spans", [])).strip()
                if not text:
                    continue
                size = max(round(s.get("size", 0), 1) for s in line["spans"])
                sizes[size] += len(text)
                page_lines.append((size, text))
        lines_by_page.append(page_lines)
    if not sizes:
        return []
    body = sizes.most_common(1)[0][0]
    big = sorted({s for s in sizes if s >= body * 1.25}, reverse=True)
    level_of = {s: min(i + 1, 3) for i, s in enumerate(big)}
    out = []
    for pno, page_lines in enumerate(lines_by_page, start=1):
        for size, text in page_lines:
            if size in level_of and 3 <= len(text) <= 100 and re.search(r"[A-Za-z]", text):
                out.append((level_of[size], text, pno))
    # drop running headers: a "heading" repeated on many pages
    freq = Counter(t for _, t, _ in out)
    limit = max(3, doc.page_count // 10)
    return [e for e in out if freq[e[1]] <= limit]


def index_text(path: Path) -> dict:
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    n = max(len(lines), 1)
    ext = path.suffix.lower()
    starts: list[tuple[int, str, int]] = []
    method = "headings"
    if ext in MD_EXT:
        in_code = False
        for i, line in enumerate(lines, start=1):
            if line.lstrip().startswith("```"):
                in_code = not in_code
            m = None if in_code else re.match(r"^(#{1,4})\s+(.+?)\s*#*\s*$", line)
            if m:
                starts.append((len(m.group(1)), m.group(2), i))
    elif ext in CODE_EXT:
        starts = [(1, path.name, 1)]
        method = "file"
    if not starts:
        starts = [(1, f"lines {s}-{min(s + LINES_PER_WINDOW - 1, n)}", s) for s in range(1, n + 1, LINES_PER_WINDOW)]
        method = "windows" if ext not in CODE_EXT else "file"
    if starts[0][2] > 1:
        starts.insert(0, (1, "(front matter)", 1))
    sections = ranges_from_starts(starts, n)
    add_keywords(sections, ["\n".join(lines[s["start"] - 1:s["end"]]) for s in sections])
    return {"unit": "line", "units": n, "method": method, "title": path.stem, "sections": sections}


# ---------------------------------------------------------------- commands
def iter_books(library: Path):
    for p in sorted(library.rglob("*")):
        if p.is_file() and not any(part.startswith(".") for part in p.relative_to(library).parts):
            if p.suffix.lower() in DOC_EXT | MD_EXT | TEXT_EXT | CODE_EXT:
                yield p


def build(library: Path, out: Path, force: bool = False) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    pymupdf = _load_pymupdf()
    stats = {"indexed": 0, "unchanged": 0, "skipped": [], "removed": 0}
    seen = set()
    entries = []
    for path in iter_books(library):
        rel = path.relative_to(library).as_posix()
        slug = slugify(rel)
        seen.add(slug + ".json")
        target = out / (slug + ".json")
        st = path.stat()
        if target.exists() and not force:
            try:
                old = json.loads(target.read_text(encoding="utf-8"))
                if (old.get("version"), old.get("size"), old.get("mtime")) == (INDEX_VERSION, st.st_size, int(st.st_mtime)):
                    entries.append(old)
                    stats["unchanged"] += 1
                    continue
            except (OSError, ValueError):
                pass
        try:
            if path.suffix.lower() in DOC_EXT:
                if pymupdf is None:
                    stats["skipped"].append(f"{rel}: PyMuPDF not installed (pip install pymupdf)")
                    continue
                data = index_document(path, pymupdf)
            else:
                data = index_text(path)
        except Exception as exc:  # a broken book must not stop the whole index
            stats["skipped"].append(f"{rel}: {type(exc).__name__}: {exc}")
            continue
        data.update({"version": INDEX_VERSION, "file": f"{library.name}/{rel}", "size": st.st_size,
                     "mtime": int(st.st_mtime), "indexed": date.today().isoformat()})
        target.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        entries.append(data)
        stats["indexed"] += 1
    for stale in out.glob("*.json"):
        if stale.name not in seen:
            stale.unlink()
            stats["removed"] += 1
    write_catalog(out, entries)
    return stats


def write_catalog(out: Path, entries: list[dict]) -> None:
    rows = ["# Library index (generated by tools/library_index.py — do not edit)", "",
            "| File | Title | Units | Sections | Method |", "|---|---|---|---|---|"]
    for e in sorted(entries, key=lambda e: e["file"]):
        rows.append(f"| {e['file']} | {e['title']} | {e['units']} {e['unit']}s | {len(e['sections'])} | {e['method']} |")
    (out / "catalog.md").write_text("\n".join(rows) + "\n", encoding="utf-8")


def load_index(out: Path) -> list[dict]:
    books = []
    for p in sorted(out.glob("*.json")):
        try:
            books.append(json.loads(p.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            continue
    return books


def find(out: Path, query: str, top: int = 10, book: str | None = None) -> list[dict]:
    terms = [t for t in tokens(query)] or [w.lower() for w in query.split() if w]
    if not terms:
        return []
    hits = []
    for b in load_index(out):
        if book and book.lower() not in b["file"].lower():
            continue
        for s in b["sections"]:
            title = s["title"].lower()
            title_tokens = set(tokens(s["title"]))
            kws = s.get("keywords", [])
            score = 0.0
            for t in terms:
                if t in title_tokens or t in title:
                    score += 2.0
                elif t in kws:
                    score += 1.0 + 0.5 * (len(kws) - kws.index(t)) / len(kws)
                elif any(k.startswith(t) or t.startswith(k) for k in kws if len(k) > 3):
                    score += 0.5
            if score:
                span = s["end"] - s["start"] + 1
                hits.append({"file": b["file"], "unit": b["unit"], "section": s["title"], "start": s["start"],
                             "end": s["end"], "score": round(score / (2.0 * len(terms)), 2), "span": span})
    hits.sort(key=lambda h: (-h["score"], h["span"], h["file"], h["start"]))
    return hits[:top]


def fmt_hit(h: dict) -> str:
    unit = "pp." if h["unit"] == "page" else "lines"
    rng = f"{h['start']}" if h["start"] == h["end"] else f"{h['start']}–{h['end']}"
    return f"{h['file']} | {h['section']} | {unit} {rng} | {h['score']}"


def main(argv: list[str] | None = None) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    except (AttributeError, ValueError):
        pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--library", type=Path, default=DEFAULT_LIBRARY)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="(re)index new or changed books")
    b.add_argument("--force", action="store_true", help="reindex every book")
    f = sub.add_parser("find", help="sections matching keywords")
    f.add_argument("query")
    f.add_argument("--top", type=int, default=10)
    f.add_argument("--book", help="only files whose path contains this text")
    sub.add_parser("list", help="one line per indexed book")
    args = ap.parse_args(argv)

    if args.cmd == "build":
        if not args.library.is_dir():
            _out(f"no library folder: {args.library}")
            return 1
        st = build(args.library, args.out, args.force)
        _out(f"indexed {st['indexed']}, unchanged {st['unchanged']}, removed {st['removed']}, skipped {len(st['skipped'])}")
        for s in st["skipped"]:
            _out(f"  skipped {s}")
        _out(f"catalog: {args.out / 'catalog.md'}")
    elif args.cmd == "find":
        if not any(args.out.glob("*.json")):
            _out("index is empty -- run: python tools/library_index.py build")
            return 1
        hits = find(args.out, args.query, args.top, args.book)
        if not hits:
            _out("no matches")
        for h in hits:
            _out(fmt_hit(h))
    elif args.cmd == "list":
        for bk in load_index(args.out):
            _out(f"{bk['file']} | {bk['title']} | {bk['units']} {bk['unit']}s | {len(bk['sections'])} sections | {bk['method']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
