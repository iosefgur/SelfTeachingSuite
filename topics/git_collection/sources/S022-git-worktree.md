---
id: S022
title: "git-worktree manual page"
authors: "Git project"
type: docs
location: "https://git-scm.com/docs/git-worktree"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Cherry-pick, bisect, worktree, tags", "Large repositories", "Object model and the three areas"]
---
## Overview
Read via WebFetch extraction (summary), wording ours.

## Key concepts
- One main worktree plus linked worktrees that share the repository (objects, refs, config) but each has its own HEAD and index. Per-worktree pseudo-refs include HEAD and `refs/bisect`.
- Commands: `add <path> [<commit-ish>]` (`-b/-B` new branch, `--detach`, `--lock`, `--no-checkout`, `--orphan`), `list`, `remove [-f]`, `move`, `lock/unlock`, `prune`, `repair`.
- A branch can be checked out in only one worktree (add refuses unless `--force`); use `--detach` for a throwaway tree.
- Use cases: urgent fix while mid-refactor (instead of stash), parallel builds/tests of two branches (valuable for slow C++ builds with separate build directories), disposable experiments.
- Pitfalls: deleting the directory by hand leaves metadata (run `git worktree prune`); moving by hand breaks links (`repair`); removable media -> `lock`; submodules only partly supported; multiple checkout is described as experimental in the BUGS section.

## Definitions
| Term | Definition |
|---|---|
| linked worktree | Extra working directory attached to a repo |

## Worked examples
Probe (S029): `git worktree add -q -b hot ../wt-hot` listed both trees; `git worktree add ../wt2 main` failed with `fatal: 'main' is already used by worktree at ...`; `git worktree remove ../wt-hot` cleaned up.

## Common misconceptions / pitfalls
- A worktree is not a clone: refs are shared, so a commit in one is instantly visible in the other.
- Build directories in each worktree are independent.

## Notable quotes
None used.

## Conflicts with other sources
None found. (Extractor noted the page does not state the one-branch rule as a formal rule; the add refusal was confirmed by the probe.)

## Usefulness for teaching
Day 7. Easy-moderate.
