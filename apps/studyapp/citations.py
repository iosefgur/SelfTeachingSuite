"""Clickable references in imported course content.

* ``[S021]`` / ``[S004, S021 N9]`` citations become links to the source: each ``S###`` is an
  ``<a class="cite">`` whose ``href`` is the source's first location (web page, or the library
  PDF at its first page) and whose ``data-*`` attributes carry the title and every location, so
  the UI can show them all in a small panel. Sources come from the collection's
  ``sources/S###-*.md`` front matter (``title``, ``authors``, ``location``, ``accessed``).
* ``▶ Check: see L01-Q2`` pointers in lesson chunks become ``<a class="checklink">`` when that
  question is asked right after the chunk (the UI then continues to it).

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
LIB_RE = re.compile(r"(library/[^,;]+?\.pdf)\b", re.I)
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


def source_links(location: str) -> list[dict]:
    """Every place a source can be opened: web URLs, and library PDFs (at their first page if known)."""
    links = [{"label": u.split("://", 1)[1].rstrip("/"), "href": u} for u in URL_RE.findall(location)]
    for path in dict.fromkeys(LIB_RE.findall(location)):
        page = next((int(m.group(1)) for r in PDF_PAGE_RES for m in [r.search(location)] if m), None)
        href = path + (f"#page={page}" if page else "")
        label = Path(path).name + (f" — page {page}" if page else "")
        links.append({"label": label, "href": href, "library": True})
    return links


def load_sources(folder: Path) -> dict[str, dict]:
    """S### → {title, authors, accessed, links} from sources/S###-*.md (empty if the folder is missing)."""
    out: dict[str, dict] = {}
    if not folder.is_dir():
        return out
    for p in sorted(folder.glob("S[0-9][0-9][0-9]*.md")):
        try:
            fm = _front_matter(p.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError):
            continue
        sid = fm.get("id") or p.name[:4]
        if not re.fullmatch(r"S\d{3}", sid):
            continue
        out[sid] = {"title": fm.get("title", sid), "authors": fm.get("authors", ""),
                    "accessed": fm.get("accessed", ""), "links": source_links(fm.get("location", ""))}
    return out


def cite_anchor(sid: str, src: dict) -> str:
    links = src["links"]
    attr = lambda s: html.escape(s, quote=True)
    tip = src["title"] + (f" — {src['authors']}" if src["authors"] else "")
    href = links[0]["href"] if links else "#"
    data = attr(json.dumps(links, ensure_ascii=False))
    return (f'<a class="cite" href="{attr(href)}" data-src="{sid}" data-title="{attr(tip)}" '
            f'data-accessed="{attr(src["accessed"])}" data-links="{data}" title="{attr(tip)}">{sid}</a>')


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


def link_checks(chunk_html: str, question_ids: list[str]) -> str:
    """Turn the IDs in '▶ Check: …' lines into links for the questions asked right after this chunk."""
    asked = set(question_ids)
    if not asked or "Check" not in chunk_html:
        return chunk_html

    def one(m: re.Match) -> str:
        return QID_RE.sub(lambda q: (f'<a class="checklink" href="#" data-q="{q.group()}" '
                                     f'title="Answer it now">{q.group()}</a>') if q.group() in asked else q.group(),
                          m.group())
    return CHECK_RE.sub(one, chunk_html)
