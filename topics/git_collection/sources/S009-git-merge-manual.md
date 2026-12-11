---
id: S009
title: "git-merge manual page (strategies, conflicts, options)"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-merge"
published: "current (mentions changes up to v2.50)"
accessed: 2026-12-11
reliability: A
subtopics: ["Branches and merging", "Configuration and line endings", "Undo and recovery"]
---
## Overview
Read via WebFetch extraction (summary), wording ours.

## Key concepts
- **ff control** — default fast-forwards when possible; `--no-ff` always makes a merge commit; `--ff-only` fails otherwise; `merge.ff` config.
- **`--squash`** — applies the result to index/worktree without committing or recording MERGE_HEAD; you then make one ordinary commit (history is not linked).
- **`--abort`** (like `reset --merge`), `--quit` (forget, keep state), `--continue`.
- **Strategies (`-s`)** — `ort` is the default for one other head (rename detection, merges multiple common ancestors); `recursive` is now a synonym for `ort` (redirected as of v2.50.0); `resolve` (no rename handling); `octopus` (default for 3+ heads, refuses manual resolution); `ours` (record merge, keep our tree, discard theirs entirely); `subtree`.
- **Strategy options (`-X`)** — `ours`/`theirs` resolve only conflicting hunks (not the same as `-s ours`), `ignore-space-change`, `ignore-all-space`, `ignore-cr-at-eol`, `renormalize` (virtual re-checkin of all three stages; for line-ending changes), `find-renames[=n]`/`no-renames`, `diff-algorithm=` (`ort` defaults to histogram).
- **Conflict presentation** — HEAD unchanged, `MERGE_HEAD` set; index stages 1 (base), 2 (HEAD), 3 (MERGE_HEAD) via `git ls-files -u`; `AUTO_MERGE` ref (ort only) lets `git diff AUTO_MERGE` show your resolution so far; `git log --merge -p <path>`; `git show :1:file`/`:2:`/`:3:`.
- **Marker styles** — `merge` (default, two sides), `diff3` (adds `|||||||` base), `zdiff3` (diff3 with common edges trimmed): `git config --global merge.conflictStyle zdiff3`.

## Definitions
| Term | Definition |
|---|---|
| ort | "Ostensibly Recursive's Twin"; the default 3-way merge engine (name expansion from general knowledge, not the page) |
| stage | Index entry number for conflicted content (1/2/3) |

## Worked examples
- Probe on Git 2.56 (S029): two branches editing one line -> `CONFLICT (content)`, `ls-files -u` shows stages 1,2,3; with `merge.conflictStyle=zdiff3` the file also includes the base text between `|||||||` and `=======`.
- Keep history record without taking changes: `git merge -s ours obsolete`.

## Common misconceptions / pitfalls
- `-X ours` is not `-s ours`.
- `--abort` can lose uncommitted pre-merge edits; commit or stash first.
- `--no-commit` cannot stop a fast-forward; use `--no-ff --no-commit`.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git (S008) shows "recursive" in output; this manual says recursive is now an alias of ort.

## Usefulness for teaching
Day 4. Moderate-advanced. Good for strategy and conflict-tooling sections.
