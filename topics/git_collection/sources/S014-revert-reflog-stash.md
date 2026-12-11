---
id: S014
title: "git-revert, git-reflog and git-stash manual pages"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-revert ; https://git-scm.com/docs/git-reflog ; https://git-scm.com/docs/git-stash"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Undo and recovery", "Branches and merging", "Rebase and history rewriting"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours.

## Key concepts
- **revert** — creates new commits that reverse earlier ones; safe for shared history; needs a clean tree; `-n` combines several reverts; **merge commits need `-m <parent>`** (usually 1); reverting a merge means later merges will not re-bring those changes (see the "revert a faulty merge" how-to); `--continue/--skip/--abort`; ranges are not walked by default.
- **reflog** — local log of where HEAD and each branch pointed; `git reflog` = `show HEAD`; expiry: reachable entries 90 days (`gc.reflogExpire`), unreachable 30 days (`gc.reflogExpireUnreachable`); `expire/delete/drop/exists/list` subcommands. Recovery: find the entry, then `git branch rescue <ref>` or `git reset --hard <ref>`. Not shared and expires.
- **stash** — `push` (alias of bare `git stash`), `-u` include untracked, `-a` also ignored, `-k` keep index, `-p` hunks, `-S` staged only, `-m` message, pathspecs after `push`; `list`, `show -p`, `apply`, `pop` (apply + drop), `branch <name>`, `drop`, `clear`; `--index` restores staging; newer `export`/`import`. `stash@{n}`.
- **Conflict on pop/apply keeps the entry**: resolve, then `git stash drop`.
- `save` is deprecated; with no `push`, pathspecs only after `--`.
- `git stash push --keep-index` tests exactly what is staged (workflow page, S018).
- `git stash clear` leaves dangling commits; recoverable with `git fsck --unreachable` (S015).
- Contrast table in revert manual: revert adds commits; `reset --hard` discards uncommitted changes and moves the branch; `restore --source` discards file changes.

## Definitions
| Term | Definition |
|---|---|
| mainline (revert -m) | The parent number treated as the line to stay on |
| WIP stash | Default message "WIP on <branch>: ..." |

## Worked examples
- Probe (S029): `git revert -m 1 --no-edit HEAD` on a `--no-ff` merge created `Revert "merge side"`.
- Rescue after `reset --hard`: `git reflog` -> `git reset --hard HEAD@{2}` (restored 3 commits in the probe).
- Interrupted work: `git stash -u -m "wip parser"` ... `git stash pop`.

## Common misconceptions / pitfalls
- Reflog is not a backup of uncommitted work.
- Stash does not include untracked files unless `-u`; `-a` deletes ignored files after stashing.
- Reverting a merge without `-m` fails.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git tutorial text (S001) says use `revert` for pushed changes and `reset --hard` for local; consistent.

## Usefulness for teaching
Day 6. Moderate. Good for a "which undo tool" decision table.
