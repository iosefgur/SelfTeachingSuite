---
id: S007
title: "git-log, git-diff and git-blame manual pages"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-log ; https://git-scm.com/docs/git-diff ; https://git-scm.com/docs/git-blame"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["History inspection and revision syntax", "Staging, partial staging, commits and messages", "Branches and merging"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. git-log: only the first 100000 of ~162000 characters were read (diff-format section not read; `-p`, `--stat`, `-S`, `-G` descriptions came from extractor general knowledge plus S015/S021, treat as to-verify). git-diff and git-blame read in full by the extractor.

## Key concepts
- **log views** — `--oneline`, `--graph`, `--decorate`, `--all`, `--first-parent`, `--merges/--no-merges`, `--stat`, `-p`, `--pretty=format:`, `--date=`, `--left-right`, `--cherry-pick/--cherry` (hide patch-equivalent commits; useful after cherry-picks/rebases).
- **limiting** — `-n`, `--since/--until`, `--author`, `--grep` (`-i`, `-E`, `--all-match`), path limiting after `--`, `--follow -- <file>` (single file across renames).
- **searching content** — `-S<string>` (pickaxe: commits changing the occurrence count), `-G<regex>` (diff text matches), `-L start,end:file` or `-L :func:file` (line/function history, implies patch).
- **diff forms** — worktree vs index; `--cached/--staged` index vs HEAD; vs a commit; two commits; `A..B` = `A B`; `A...B` = merge-base..B; `--no-index` compares arbitrary files.
- **diff output** — `--stat`, `--numstat`, `--shortstat`, `--name-only`, `--name-status` (letters A M D R C T U), `-w`/`-b`/`--ignore-cr-at-eol`, `--word-diff`, `--check` (whitespace/conflict-marker lint, exits non-zero), `-M`/`-C` rename/copy detection (default 50 percent), `--diff-filter`.
- **blame** — per-line last-change attribution; follows whole-file renames automatically; `-L` ranges, `-w` ignore whitespace, `-M` (moves in file), `-C` (copies from other files; repeat for wider search), `--ignore-rev` / `blame.ignoreRevsFile` (e.g. `.git-blame-ignore-revs`) to skip bulk reformat commits; `-e` emails; `--porcelain` for tools. Blame does not show deleted lines — use `log -S`.

## Definitions
| Term | Definition |
|---|---|
| pickaxe | `-S`/`-G` search for changes involving a string/regex |
| rename detection | Similarity-based, not recorded |

## Worked examples
- Who last touched lines 40-60 ignoring a reformat: `git blame -L 40,60 --ignore-revs-file .git-blame-ignore-revs foo.c`.
- When did a symbol vanish: `git log -S"legacy_init" --oneline --all`.
- Review before commit: `git diff --check` then `git diff --staged --stat`.

## Common misconceptions / pitfalls
- `git diff --check` and `--exit-code` cannot be combined.
- `A..B` in log vs diff has different meaning for `...` (S006).
- `--follow` handles one file only.
- Blame at the reformatting commit hides true authorship; use ignore-revs.

## Notable quotes
None used.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 3. Moderate. Good source of drills; confirm log diff-format options by running them (see S029 for verified rev-range output).
