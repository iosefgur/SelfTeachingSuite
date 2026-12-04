"""Clickable references in imported course content.

* ``[S021]`` / ``[S004, S021 N9]`` citations become links to the source: each ``S###`` is an
  ``<a class="cite">`` whose ``href`` is the source's first location (web page, or the library
  PDF at its first page) and whose ``data-*`` attributes carry the title and every location, so
  the UI can show them all in a small panel. Sources come from the collection's
  ``sources/S###-*.md`` front matter (``title``, ``authors``, ``location``, ``accessed``).
* ``▶ Check: see L01-Q2`` pointers in lesson chunks become ``<a class="checklink">`` buttons when
  that question is asked right after the chunk; the UI shows the question in a panel.
* Neither ever navigates away from a lesson or exam: the UI opens an in-page panel, and the
  panel's own links open in a new tab.

Links are inserted into the Markdown as inline HTML at import time, so the stored lesson HTML,
the desktop renderer (Python-Markdown) and the phone renderer (marked) all show them the same.
Fenced code blocks and inline code are never touched.
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

CITE_GROUP_RE = re.compile(r"\[(S\d{3}\b[^\]\n]*)\]")
SOURCE_ID_RE = re.compile(r"\bS\d{3}\b")
URL_RE = re.compile(r"https?://[^\s;,)\"'<>]+")
LIB_RE = re.compile(r"(library/[^,;\"]+?\.(?:pdf|txt|md|mobi|epub|azw3?|djvu|docx?))\b", re.I)
# library files the app serves (/library/<path>) and their content types; PDFs open at a page
LIBRARY_TYPES = {".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8"}
PDF_PAGE_RES = (re.compile(r"PDF pp?\.\s*(\d+)"), re.compile(r"\bpp?\.\s*(\d+)[^;]*?\(PDF pages"))
FENCE_LINE_RE = re.compile(r"^\s*(```|~~~)")
INLINE_CODE_RE = re.compile(r"(`+)(?:.+?)\1")
CHECK_RE = re.compile(r"▶\s*Check:[^<\n]*")
QID_RE = re.compile(r"\b[A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+\b")


def _front_matter(text: str) -> dict[str, str]:
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    out = {}
    for line in text[3:end if end > 0 else 0].splitlines():
        m = re.match(r"^([A-Za-z_]+):\s*(.*)$", line)
        if m:
            out[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return out


def _library_detail(location: str, path: str) -> str:
    """'Chapter 4' from 'library/x.mobi, Chapter 4 (extract ctci.txt lines …)': where in the book."""
    rest = location.split(path, 1)[1].split(";", 1)[0]
    rest = re.sub(r"\((?:[^()]*\bextract\b[^()]*)\)", "", rest)          # our own text-extract notes
    return re.sub(r"\s+", " ", rest).strip(" ,.–—-")


def source_links(location: str) -> list[dict]:
    """Every place a source can be read.

    Web URLs and library files the browser can show (PDF at its first page if known; plain text)
    get an ``href``. Other library files (e-books such as .mobi/.epub) get no ``href`` but a label
    naming the book and the part cited, and a ``note`` saying where the file is on the PC."""
    links = [{"label": u.split("://", 1)[1].rstrip("/"), "href": u} for u in URL_RE.findall(location)]
    for path in dict.fromkeys(LIB_RE.findall(location)):
        name, ext = Path(path).name, Path(path).suffix.lower()
        detail = _library_detail(location, path)
        if ext == ".pdf":
            page = next((int(m.group(1)) for r in PDF_PAGE_RES for m in [r.search(location)] if m), None)
            links.append({"label": name + (f" — page {page}" if page else ""),
                          "href": path + (f"#page={page}" if page else ""), "library": True})
        elif ext in LIBRARY_TYPES:
            links.append({"label": name + (f" — {detail}" if detail else ""), "href": path, "library": True})
        else:
            folder = str(Path(path).parent).replace("/", "\\")
            links.append({"label": Path(path).stem + (f" — {detail}" if detail else ""), "library": True,
                          "note": f"E-book ({ext}) on the PC in {folder}\\ — open it in your e-book reader"})
    return links


ABOUT_CHARS = 420


def overview(text: str, limit: int = ABOUT_CHARS) -> str:
    """The source summary's '## Overview' as one short plain-text paragraph (the panel's explanation)."""
    m = re.search(r"^##\s+Overview\s*$(.*?)(?=^##\s|\Z)", text, re.M | re.S)
    if not m:
        return ""
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", m.group(1))          # [text](url) → text
    s = re.sub(r"^\s*(?:[-*+]|\d+\.)\s+", "", s, flags=re.M)         # list markers
    s = re.sub(r"[*_`>#]+", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) <= limit:
        return s
    cut = s[:limit]
    end = max(cut.rfind(". "), cut.rfind("; "))
    return (cut[:end + 1] if end > limit // 2 else cut[:cut.rfind(" ")]) + " …"


def load_sources(folder: Path) -> dict[str, dict]:
    """S### → {title, authors, accessed, about, links} from sources/S###-*.md (empty if the folder is missing)."""
    out: dict[str, dict] = {}
    if not folder.is_dir():
        return out
    for p in sorted(folder.glob("S[0-9][0-9][0-9]*.md")):
        try:
            text = p.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        fm = _front_matter(text)
        sid = fm.get("id") or p.name[:4]
        if not re.fullmatch(r"S\d{3}", sid):
            continue
        out[sid] = {"title": fm.get("title", sid), "authors": fm.get("authors", ""),
                    "accessed": fm.get("accessed", ""), "about": overview(text),
                    "links": source_links(fm.get("location", ""))}
    return out


def cite_anchor(sid: str, src: dict) -> str:
    links = src["links"]
    attr = lambda s: html.escape(s, quote=True)
    tip = src["title"] + (f" — {src['authors']}" if src["authors"] else "")
    data = attr(json.dumps(links, ensure_ascii=False))
    # The app opens a panel and never leaves the page. Without the app's script (an old cached
    # copy, a plain HTML view) the link still opens in a new tab, so a lesson or exam is never left.
    first = next((l["href"] for l in links if l.get("href")), None)
    target = f'href="{attr(first)}" target="_blank" rel="noopener"' if first else 'role="button" tabindex="0"'
    return (f'<a class="cite" {target} data-src="{sid}" data-title="{attr(tip)}" '
            f'data-about="{attr(src.get("about", ""))}" data-accessed="{attr(src["accessed"])}" '
            f'data-links="{data}" title="{attr(tip)}">{sid}</a>')


def _link_group(m: re.Match, sources: dict) -> str:
    inner = SOURCE_ID_RE.sub(lambda s: cite_anchor(s.group(), sources[s.group()]) if s.group() in sources else s.group(),
                             m.group(1))
    return f"[{inner}]"


def _outside_code(text: str, fn) -> str:
    """Apply fn to the parts of a Markdown text that are not fenced code or inline code."""
    out, buf, fence = [], [], None
    for line in text.splitlines(keepends=True):
        fm = FENCE_LINE_RE.match(line)
        if fence:
            out.append(line)
            if fm and fm.group(1) == fence:
                fence = None
            continue
        if fm:
            out.append(_inline(("".join(buf)), fn)); buf = []
            out.append(line)
            fence = fm.group(1)
            continue
        buf.append(line)
    out.append(_inline("".join(buf), fn))
    return "".join(out)


def _inline(text: str, fn) -> str:
    parts, last = [], 0
    for m in INLINE_CODE_RE.finditer(text):
        parts += [fn(text[last:m.start()]), m.group()]
        last = m.end()
    parts.append(fn(text[last:]))
    return "".join(parts)


def link_citations(text: str, sources: dict[str, dict]) -> str:
    if not sources or "[S" not in text:
        return text
    return _outside_code(text, lambda t: CITE_GROUP_RE.sub(lambda m: _link_group(m, sources), t))


def link_checks(chunk_html: str, question_ids: list[str], prompts: dict[str, str] | None = None) -> str:
    """Turn the IDs in '▶ Check: …' lines into buttons for the questions asked right after this chunk.

    They show the question in a panel; they have no href, so they never change the page or route."""
    asked = set(question_ids)
    prompts = prompts or {}
    if not asked or "Check" not in chunk_html:
        return chunk_html

    def one(m: re.Match) -> str:
        return QID_RE.sub(lambda q: (f'<a class="checklink" role="button" tabindex="0" data-q="{q.group()}" '
                                     f'data-prompt="{html.escape(prompts.get(q.group(), ""), quote=True)}" '
                                     f'title="Show this check question">{q.group()}</a>') if q.group() in asked else q.group(),
                          m.group())
    return CHECK_RE.sub(one, chunk_html)
