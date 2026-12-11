---
id: S011
title: "git-rebase manual page"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-rebase"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Rebase and history rewriting", "Undo and recovery", "Branches and merging"]
---
## Overview
Read via WebFetch extraction (summary), wording ours.

## Key concepts
- `git rebase <upstream> [<branch>]` replays `upstream..branch`; naming a branch checks it out first.
- **Conflict loop** — resolve, `git add`, `git rebase --continue`; or `--skip` (drop this patch); or `--abort` (restore the original); `--quit` leaves HEAD and files as they are.
- **`--onto`** separates new base from upstream; accepts any commit-ish (`A...B` = merge base).
- **Interactive** `-i` commands: pick, reword, edit, squash, fixup, drop, exec/x, break, label/reset/merge. `--exec "cmd"` runs after every commit to prove each step builds. Squashed commits keep the first author.
- **`--autosquash`** moves `fixup!`/`squash!`/`amend!` commits next to their target; `rebase.autoSquash=true` makes it default; `git commit --fixup=<c>` creates them (S002).
- **`--autostash`** stashes/reapplies around the rebase (`rebase.autoStash`).
- **`--rebase-merges`/`-r`** recreates merge topology instead of flattening; **`--update-refs`** moves other branches pointing at rebased commits (stacked branches; `rebase.updateRefs`).
- **`ORIG_HEAD`** is set at the start but can be overwritten; the reliable way back is the branch reflog (`branch@{1}`).
- **ours/theirs are swapped in a rebase** — "ours" is the already-rebased series (the upstream), "theirs" is your commit being replayed; `-X ours/theirs` follows the same swap.
- **Recovering from an upstream rebase** — easy case `git rebase <new-upstream>`; hard case `git rebase --onto <new> <old-upstream-tip-from-reflog>`.

## Definitions
| Term | Definition |
|---|---|
| REBASE_HEAD | The commit currently being applied (`--show-current-patch`) |

## Worked examples
Probe on Git 2.56 (S029): `git commit --fixup=HEAD -a` created `fixup! add z`; `GIT_SEQUENCE_EDITOR=true git rebase -i --autosquash HEAD~2` folded it away non-interactively, leaving one `add z` commit. Useful trick for scripts and tests.

## Common misconceptions / pitfalls
- Swapped ours/theirs.
- Branches checked out in other worktrees are not updated by `--update-refs`.
- Merge commits are dropped by default.

## Notable quotes
None used.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 5. Advanced reference; pair with S010.
