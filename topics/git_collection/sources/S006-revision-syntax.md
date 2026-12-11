---
id: S006
title: "Revision syntax: Pro Git (Revision Selection) + gitrevisions manual"
authors: "Scott Chacon, Ben Straub; Git project"
type: docs
location: "https://git-scm.com/book/en/v2/Git-Tools-Revision-Selection ; https://git-scm.com/docs/gitrevisions"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["History inspection and revision syntax", "Branches and merging", "Undo and recovery"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. The book page teaches the common forms; the manual gives the full grammar.

## Key concepts
- **Short hashes** — at least 4 hex chars, must be unambiguous; Git abbreviates to 7 by default and lengthens as needed.
- **Names** — branch, tag, `HEAD`/`@`, `FETCH_HEAD`, `ORIG_HEAD`, `MERGE_HEAD`. Ambiguity order: `$GIT_DIR/<name>`, `refs/<name>`, `refs/tags/`, `refs/heads/`, `refs/remotes/`, `refs/remotes/<name>/HEAD`.
- **Ancestry** — `^` = parent (`^n` = nth parent of a merge; `^0` = itself); `~n` = n generations back along first parents; `HEAD~3 == HEAD^^^`; they combine (`HEAD~3^2`). `HEAD^3` is NOT `HEAD~3`.
- **Reflog forms** — `HEAD@{n}`, `main@{yesterday}`, `@{-1}` (previous branch, also `git switch -`); local only; expire.
- **Tracking forms** — `@{upstream}`/`@{u}`, `@{push}`.
- **Content forms** — `<rev>:<path>` (blob at a commit, path relative to repo root unless `./`), `:<n>:<path>` index stage (1 base, 2 ours, 3 theirs during a merge), `<rev>^{/text}`, `:/text` (searches all refs), `<rev>^{tree}`, `^{commit}`.
- **Ranges** — `A..B` = reachable from B not A (missing side = HEAD); `A...B` = either but not both (symmetric difference); `^A B` and `B --not A` equal `A..B`; `--left-right` marks sides. `A..B C..D` is one combined set, not two ranges.
- **Merge shorthands** — `r^@` all parents, `r^!` just r, `r^-` everything brought in by a merge.
- **Same notation, different meaning in `git diff`** — `A..B` = diff A B; `A...B` = diff merge-base(A,B) B (S007).

## Definitions
| Term | Definition |
|---|---|
| first parent | The branch you were on when the merge happened (parent 1) |
| symmetric difference | `A...B` |

## Worked examples
- Preview a push: `git log origin/main..HEAD`; preview a merge: `git log HEAD..feature`; both sides: `git log --left-right --oneline main...feature`.
- Show a file as it was: `git show HEAD~3:src/app.c`; the staged copy: `git show :0:src/app.c`; "theirs" during a conflict: `git show :3:src/app.c`.
- Verified output of `main..side`, `--left-right` on Git 2.56: S029.

## Common misconceptions / pitfalls
- Shell quoting: cmd.exe treats `^` specially (double it or quote); PowerShell treats `{}` and `@{` specially (quote or backtick-escape: `"HEAD@{1}"`); Git Bash is fine. Directly relevant to Windows.
- Reflog times depend on the local reflog, not commit dates; a fresh clone has no history to resolve `@{2.months.ago}`.
- `git log A..B` on a diverged pair is asymmetric.
- `..` alone is `HEAD..HEAD` (empty).

## Notable quotes
None used.

## Conflicts with other sources
None. Pro Git says collision-free prefix length for Linux was checked as of 2019; irrelevant for small repos.

## Usefulness for teaching
Day 3. Moderate; needs drills (ranges are error-prone).
