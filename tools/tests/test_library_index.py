import json
import os

import pytest

from tools import library_index as li

SECRET = "Zebrafish quokka sentence that must never be stored in the index."


def _write(p, text):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


@pytest.fixture
def lib(tmp_path):
    lib = tmp_path / "library"
    _write(lib / "notes" / "threads.md",
           "# Intro\nGeneral words.\n\n## Mutex basics\n" + "mutex lock unlock critical region mutex\n" * 5
           + SECRET + "\n\n## Condition variables\n" + "condvar signal broadcast wait predicate\n" * 5
           + "\n```\n# not a heading inside code\n```\n")
    _write(lib / "notes" / "plain.txt", "\n".join(f"semaphore counting line {i}" for i in range(450)))
    _write(lib / "ex" / "3.c", "#include <pthread.h>\nint main(void){ pthread_create(0,0,0,0); return 0; }\n")
    _write(lib / "notes" / ".hidden" / "skip.md", "# Hidden\n")
    return lib


def test_build_find_and_no_body_text(lib, tmp_path):
    out = tmp_path / "idx"
    st = li.build(lib, out)
    assert st["indexed"] == 3 and not st["skipped"]
    md = json.loads((out / (li.slugify("notes/threads.md") + ".json")).read_text(encoding="utf-8"))
    titles = [s["title"] for s in md["sections"]]
    assert titles == ["Intro", "Mutex basics", "Condition variables"]
    assert md["unit"] == "line" and md["sections"][0]["end"] == md["units"]  # level-1 Intro contains the ## sections
    raw = "".join(p.read_text(encoding="utf-8") for p in out.glob("*"))
    assert "Zebrafish quokka sentence" not in raw          # copyright: no body text
    txt = json.loads((out / (li.slugify("notes/plain.txt") + ".json")).read_text(encoding="utf-8"))
    assert [(s["start"], s["end"]) for s in txt["sections"]] == [(1, 200), (201, 400), (401, 450)]

    hits = li.find(out, "condition variable wait")
    assert hits[0]["section"] == "Condition variables"
    assert li.fmt_hit(hits[0]).startswith("library/notes/threads.md | Condition variables | lines ")
    assert li.find(out, "mutex", book="plain") == []
    assert (out / "catalog.md").exists()


def test_incremental_and_removal(lib, tmp_path):
    out = tmp_path / "idx"
    li.build(lib, out)
    st = li.build(lib, out)
    assert st == {"indexed": 0, "unchanged": 3, "skipped": [], "removed": 0}
    (lib / "ex" / "3.c").unlink()
    st = li.build(lib, out)
    assert st["removed"] == 1 and len(list(out.glob("*.json"))) == 2


def test_section_ranges_nest():
    secs = li.ranges_from_starts([(1, "A", 1), (2, "A.1", 2), (2, "A.2", 5), (1, "B", 9)], 12)
    assert [(s["title"], s["start"], s["end"]) for s in secs] == [
        ("A", 1, 8), ("A.1", 2, 4), ("A.2", 5, 8), ("B", 9, 12)]


def test_pdf_outline(tmp_path):
    pymupdf = li._load_pymupdf()
    if pymupdf is None:
        pytest.skip("PyMuPDF not installed")
    lib = tmp_path / "library"
    lib.mkdir()
    doc = pymupdf.open()
    for i in range(6):
        page = doc.new_page()
        page.insert_text((72, 72), ("deadlock ordering lock hierarchy " if i >= 3 else "thread creation join ") * 8)
    doc.set_toc([[1, "Threads", 1], [1, "Deadlock", 4]])
    doc.save(str(lib / "book.pdf"))
    doc.close()
    out = tmp_path / "idx"
    assert li.build(lib, out)["indexed"] == 1
    hit = li.find(out, "deadlock")[0]
    assert (hit["section"], hit["start"], hit["end"], hit["unit"]) == ("Deadlock", 4, 6, "page")


def test_cli_find_empty_index(tmp_path, capsys):
    assert li.main(["--out", str(tmp_path / "none"), "find", "x"]) == 1
    assert "run: python tools/library_index.py build" in capsys.readouterr().out
