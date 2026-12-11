---
id: S012
title: "Pro Git: Reset Demystified"
authors: "Scott Chacon, Ben Straub"
type: book
location: "https://git-scm.com/book/en/v2/Git-Tools-Reset-Demystified"
published: "Pro Git 2nd ed. online"
accessed: 2026-12-11
reliability: A
subtopics: ["Undo and recovery", "Object model and the three areas", "Rebase and history rewriting"]
---
## Overview
Read via WebFetch extraction (summary), wording ours. The best single explanation of `reset` and `checkout` via three "trees": HEAD, index, working directory.

## Key concepts
- **Three trees** — HEAD = last commit snapshot (parent of the next); index = proposed next commit; working directory = editable files. Inspect: `git cat-file -p HEAD`, `git ls-tree -r HEAD`, `git ls-files -s`.
- **Reset steps** — (1) move the branch HEAD points at (the ref, not HEAD itself); (2) make index match; (3) make worktree match. `--soft` stops after 1, default `--mixed` after 2, `--hard` does all 3. Only `--hard` can destroy uncommitted work.
- **Reset with paths** skips step 1; `git reset <file>` = unstage (copies from HEAD to index); `git reset <commit> <file>` stages that version; `-p` works.
- **Squash with reset** — `git reset --soft HEAD~2; git commit`.
- **checkout vs reset** — `checkout <branch>` moves HEAD and is working-tree safe; `reset --hard <branch>` moves the current branch and overwrites without checks. `checkout <commit> <file>` overwrites the worktree file, not safe.
- **Summary table** (soft: ref only; mixed: ref+index; hard: ref+index+worktree; `checkout <commit>`: HEAD, index, worktree, safe).

## Definitions
| Term | Definition |
|---|---|
| mixed reset | Default; unstages but keeps file changes |

## Worked examples
Verified on Git 2.56 (S029): after two commits, `reset --soft HEAD~1` leaves `M  a.c` (staged); `reset HEAD~1` leaves ` M a.c`; `reset --hard HEAD~1` leaves a clean tree; `git reflog` then shows every move and `git reset --hard HEAD@{2}` restores the lost commits.

## Common misconceptions / pitfalls
- `reset` on a branch you are not on moves that branch, not your position.
- `--soft` leaves changes staged, so the next `commit` includes them.
- Reset rewrites history; do not use on shared branches (use revert, S014).
- Uncommitted changes destroyed by `--hard` are unrecoverable; committed ones are recoverable via reflog.

## Notable quotes
None used.

## Conflicts with other sources
Modern docs steer file-level undo to `git restore` (S013); the book still teaches `reset <file>`/`checkout -- <file>`. Equivalent: `restore --staged f` == `reset f`.

## Usefulness for teaching
Day 6. Moderate. Core of the undo ladder.
