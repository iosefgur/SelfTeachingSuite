# Token-Saving Setup for the Research & Self-Teaching Suite

**Status: applied 2026-12-06** (steps 1–4; step 5 is the first real researcher run).

Rewrite of the original Code Mode proposal, adapted to the **existing** project
(`topic-*` agents, SQLite `suite/study.db`, Markdown lessons, canonical folder layout
from `CLAUDE.md`). Nothing here replaces existing files. Every item is a small
**addition** to an existing agent, skill or `CLAUDE.md`.

Already in place, no change needed: `~/.claude/settings.json` sets
`CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` and `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.

Rejected from the original proposal (and why):
- PostgreSQL, `workspace/`, JSON lessons, `pg-validate`: the project uses per-topic SQLite,
  the canonical folder layout and Markdown lessons checked by `validate` / `import_report.md`.
- Chunking whole books for lesson writers: conflicts with critical rule 2 (copyright).
  Books are *indexed*, not copied; lessons are still written from `S###` summaries.
- New duplicate agents: the five `topic-*` agents stay; they only gain a model and an output limit.

---

## 1. Model per agent (frontmatter `model:`)

Today no agent sets `model:`, so all of them inherit the main session model.

| Agent | Add | Reason |
|---|---|---|
| `topic-researcher` | `model: sonnet` | High-volume reading and summarizing |
| `topic-analyst` | `model: opus` | Course design and question quality decide everything downstream |
| `topic-study-programmer` | `model: sonnet` | Well-specified code work, guarded by `pytest` |
| `topic-android-programmer` | `model: sonnet` | Well-specified code work, guarded by `npm test` parity tests |
| `topic-teacher` | *(none)* | Usually the main session (`claude --agent topic-teacher`); keep the user's choice |

Example (`.claude/agents/topic-researcher.md`):
```markdown
---
name: topic-researcher
description: ...unchanged...
tools: Read, Write, Edit, Glob, Grep, Bash, WebSearch, WebFetch
model: sonnet
---
```

---

## 2. Output limits (append to each agent's *Final report* section)

Each agent already ends with a *Final report*. Append this block, with the line limit
from the table:

```markdown
### Report size
Return at most N lines: file paths created/changed, counts, pass/fail, open problems.
Never paste file contents, JSON, SQL, lesson text, source summaries or full test output
into the report — the orchestrator reads files on disk when it needs detail.
```

| Agent | N | Must still include |
|---|---|---|
| `topic-researcher` | 12 | sources added (ID, title, reliability), gaps, requests done/unresolved |
| `topic-analyst` | 12 | days/lessons/exams counts, `NEEDS_RESEARCH` items, weak subtopics |
| `topic-study-programmer` | 10 | changed files, import counts/problems, test pass/fail summary |
| `topic-android-programmer` | 10 | changed files, build + `npm test` + `pytest` status, known limitations |
| `topic-teacher` | *(none)* | talks to the student; its session files are already the record |

---

## 3. `CLAUDE.md` — new section (insert after *Critical rules*)

```markdown
## Token economy
1. **No whole books in context.** Find pages with `tools/library_index.py` (see source-research),
   then Read PDF page ranges ≤ 20. Never Read a whole book or a whole long web page.
2. **Hand off through files.** Subagents return paths + counts (see each agent's *Report size*);
   the orchestrator opens files only when it needs the detail.
3. **Batch work in one script.** Combine independent searches, file scans, validation and
   test runs into a single script/command instead of many sequential tool calls.
4. **Quiet commands.** Run tests and builds with quiet flags (`pytest -q`, tail of build logs);
   show full output only for failures.
```

---

## 4. Book index for the researcher

### 4a. New tool `tools/library_index.py`
Builds a per-book table of contents with page ranges and keywords, so the researcher
opens only the pages it needs. It stores **headings, page numbers and keywords only —
never body text** (copyright rule 2).

Behaviour:
- Scans `library/**/*.pdf`, `*.epub`, `*.md`, `*.txt` (`library/` stays read-only).
- PDF: PyMuPDF (`pymupdf`, already installed) — the embedded outline (`doc.get_toc()`);
  if there is none, a heading guess from large/bold font spans per page.
- EPUB: the nav/NCX table of contents (zip + XML, stdlib only).
- MD/TXT: `#` headings with line numbers.
- Per section: top ~10 keywords (stopword-filtered term frequency of that section).
- Output: `.cache/library_index/<book-slug>.json` + one-line-per-book `.cache/library_index/catalog.md`,
  rebuilt only for books whose size/mtime changed.
- CLI:
  ```bash
  python tools/library_index.py build                       # (re)index changed books
  python tools/library_index.py find "<keywords>" [--top 10] # → book, section, pages, score
  ```
  `find` prints at most `--top` lines: `library/<file> | <section> | pp. 120–134 | 0.82`.

(`.cache/library_index/` is a generated cache, git-ignored. It lives outside `library/` because `library/` is read-only for agents. PyMuPDF also covers EPUB/MOBI; source files (`.c` etc.) are indexed one section per file.)

### 4b. `source-research` skill — replace §1 step 2
```markdown
2. **Books in `library/`**: run `python tools/library_index.py build`, then
   `python tools/library_index.py find "<subtopic keywords>"` for each draft subtopic
   (batch them in one script). Read only the returned page ranges (≤ 20 pages per Read).
   Record the pages in the summary's `location` field. Never Read a whole book.
```

### 4c. `source-research` skill — add to §1 step 3 (web)
```markdown
   Fetch candidate pages in one batch and judge them from title, headings and length
   before reading any page in full; read in full only pages you will summarize.
```

---

## 5. Rollout order
1. Frontmatter `model:` lines (§1) and *Report size* blocks (§2) — five small edits.
2. `CLAUDE.md` *Token economy* section (§3).
3. `tools/library_index.py` + a small test, `.gitignore` entry (§4a).
4. `source-research` skill edits (§4b, §4c).
5. Check: run `topic-researcher` on one research request of an existing topic and compare
   report length and tokens used with an earlier run.
