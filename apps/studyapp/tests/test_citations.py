"""[S###] citations → source links, '▶ Check: L01-Q2' → question links, and the library PDF route."""
import json
import shutil

from fastapi.testclient import TestClient

from apps.studyapp.citations import link_checks, link_citations, load_sources, source_links
from apps.studyapp.config import Topic
from apps.studyapp.importer import import_topic
from apps.studyapp.server import create_app

from .conftest import FIXTURE_PLAN, SLUG

SOURCES = {
    "S001": {"title": "Handbook — Part I", "authors": "A. Author", "accessed": "2026-12-03",
             "links": [{"label": "book.pdf — page 26", "href": "library/X/book.pdf#page=26", "library": True}]},
    "S021": {"title": "Docs page", "authors": "", "accessed": "2026-12-03",
             "links": [{"label": "example.org/a", "href": "https://example.org/a"},
                       {"label": "example.org/b", "href": "https://example.org/b"}]},
}


def test_source_links_web_and_pdf_pages():
    web = source_links("https://example.org/a ; https://example.org/b")
    assert [l["href"] for l in web] == ["https://example.org/a", "https://example.org/b"]
    pdf = source_links("library/X/book.pdf, ch. 1–4, pp. 8–22 (PDF pp. 26–40)")
    assert pdf == [{"label": "book.pdf — page 26", "href": "library/X/book.pdf#page=26", "library": True}]
    pdf2 = source_links("library/X/book.pdf, ch. 20–24, pp. 119–144 (PDF pages; printed pp. 101–126)")
    assert pdf2[0]["href"] == "library/X/book.pdf#page=119"
    assert source_links("library/X/book.pdf (33 pp.)")[0]["href"] == "library/X/book.pdf"


def test_source_links_text_files_and_ebooks():
    txt = source_links("library/code interview/notes.txt")
    assert txt == [{"label": "notes.txt", "href": "library/code interview/notes.txt", "library": True}]
    ebook = source_links("library/code interview/Cracking the Book - A. Author.mobi, Chapter 4 "
                         "(extract ctci.txt lines ~10–20)")
    assert len(ebook) == 1 and "href" not in ebook[0]           # a browser can't open a .mobi
    assert ebook[0]["label"] == "Cracking the Book - A. Author — Chapter 4"
    assert "library\\code interview\\" in ebook[0]["note"] and ".mobi" in ebook[0]["note"]
    # a citation of an e-book-only source has no href to follow: it only opens the panel
    from apps.studyapp.citations import cite_anchor
    a = cite_anchor("S002", {"title": "Book", "authors": "", "accessed": "", "links": ebook})
    assert "href=" not in a.split("data-src")[0] and 'role="button"' in a


def test_link_citations_groups_and_code_untouched():
    md = ("Fact [S021]. Two [S001, S021 N9]. Unknown [S999].\n\n"
          "`inline [S021]`\n\n```python\nprint('[S021]')\n```\nAfter [S001].\n")
    out = link_citations(md, SOURCES)
    assert out.count('class="cite"') == 4                   # S021, S001, S021, S001
    assert '<a class="cite" href="https://example.org/a" target="_blank" rel="noopener" data-src="S021"' in out
    assert " N9]" in out and "[S999]" in out
    assert "`inline [S021]`" in out and "print('[S021]')" in out
    links = json.loads(__import__("html").unescape(out.split('data-links="')[1].split('"')[0]))
    assert [l["href"] for l in links] == ["https://example.org/a", "https://example.org/b"]
    assert link_citations(md, {}) == md


def test_link_checks_only_for_questions_asked_next():
    h = "<p>▶ Check: see L01-Q2 (Lab 1, E2)</p><p>▶ Check: L01-Q1, L01-Q3</p>"
    out = link_checks(h, ["L01-Q2", "L01-Q3"], {"L01-Q2": 'Is "x" < y?'})
    assert '<a class="checklink" role="button" tabindex="0" data-q="L01-Q2"' in out
    assert 'data-prompt="Is &quot;x&quot; &lt; y?"' in out
    assert "href=" not in out              # never changes the page or the app's #route
    assert 'data-q="L01-Q3"' in out and 'data-q="L01-Q1"' not in out and "L01-Q1" in out


def _topic_with_sources(tmp_path, monkeypatch) -> Topic:
    monkeypatch.setenv("STUDYAPP_TOPICS_ROOT", str(tmp_path))
    t = Topic(SLUG, tmp_path)
    shutil.copytree(FIXTURE_PLAN, t.plan)
    (t.collection / "sources").mkdir()
    (t.collection / "sources" / "S001-demo.md").write_text(
        '---\nid: S001\ntitle: "Demo source"\nauthors: "Someone"\nlocation: "https://example.org/demo"\n'
        "accessed: 2026-12-03\n---\n## Overview\nA **demo** source about [graphs](https://x.org).\n\n"
        "## Key concepts\n- x\n", encoding="utf-8")
    lesson = next((t.plan / "lessons").glob("*.md"))
    text = lesson.read_text(encoding="utf-8")
    lesson.write_text(text.replace("## Theory", "## Theory\nA cited fact [S001].\n", 1), encoding="utf-8")
    return t


def test_import_stores_links_in_lesson_html(tmp_path, monkeypatch):
    t = _topic_with_sources(tmp_path, monkeypatch)
    res = import_topic(t)
    assert res.problems == [], res.problems
    from apps.studyapp.db import connect
    c = connect(t.db_path)
    try:
        chunks = [ch for r in c.execute("SELECT chunks FROM lessons") for ch in json.loads(r["chunks"])]
    finally:
        c.close()
    assert any('class="cite" href="https://example.org/demo" target="_blank" rel="noopener" data-src="S001"' in ch["html"]
               for ch in chunks)
    src = load_sources(t.collection / "sources")["S001"]
    assert src["title"] == "Demo source" and src["about"] == "A demo source about graphs."


def test_overview_is_short_plain_text():
    from apps.studyapp.citations import overview
    long = "## Overview\n" + "This is a sentence. " * 60 + "\n## Next\nnot this"
    s = overview(long)
    assert len(s) <= 425 and s.endswith(" …") and "not this" not in s
    assert overview("no overview here") == ""


def test_index_loads_versioned_scripts(client):
    page = client.get("/").text
    assert 'src="static/app.js?v=' in page and 'href="static/app.css?v=' in page


def test_library_route_serves_pdfs_and_text_only(tmp_path, monkeypatch, topic):
    lib = tmp_path / "lib"
    (lib / "X").mkdir(parents=True)
    (lib / "X" / "book.pdf").write_bytes(b"%PDF-1.4 demo")
    (lib / "X" / "notes.txt").write_text("my notes", encoding="utf-8")
    (lib / "X" / "book.mobi").write_bytes(b"BOOKMOBI")
    (lib / "X" / "settings.json").write_text("{}", encoding="utf-8")
    (tmp_path / "outside.pdf").write_bytes(b"%PDF-1.4 outside")
    monkeypatch.setenv("STUDYAPP_LIBRARY", str(lib))
    with TestClient(create_app(topic, allowed_hosts={"testserver"})) as c:
        r = c.get("/library/X/book.pdf")
        assert r.status_code == 200 and r.headers["content-type"] == "application/pdf"
        assert r.content.startswith(b"%PDF")
        r = c.get("/library/X/notes.txt")
        assert r.status_code == 200 and r.headers["content-type"].startswith("text/plain") and r.text == "my notes"
        assert c.get("/library/X/book.mobi").status_code == 404
        assert c.get("/library/X/settings.json").status_code == 404
        assert c.get("/library/../outside.pdf").status_code == 404
        assert c.get("/library/X/..%2F..%2Foutside.pdf").status_code == 404
        assert c.get("/library/X/missing.pdf").status_code == 404
