"""Markdown → HTML for lesson content (authored by agents in plan/, never by the student)."""
from __future__ import annotations

import markdown as _md


def md_to_html(text: str) -> str:
    if not text or not text.strip():
        return ""
    return _md.markdown(text, extensions=["tables", "fenced_code", "sane_lists"], output_format="html")
