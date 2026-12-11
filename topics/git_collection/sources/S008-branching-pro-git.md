---
id: S008
title: "Pro Git: Basic Branching and Merging; Branching Workflows"
authors: "Scott Chacon, Ben Straub"
type: book
location: "https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging ; https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows"
published: "Pro Git 2nd ed. online (CC BY-NC-SA)"
accessed: 2026-12-11
reliability: A
subtopics: ["Branches and merging", "Pull requests and workflows", "Git concepts"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Walkthrough of creating/switching branches, fast-forward, three-way merge, conflicts; plus long-running vs topic branches.

## Key concepts
- Creating a branch only creates a ref at the current commit; switching rewrites the working tree to match the target (Git refuses if local changes would be overwritten). The book uses `checkout -b`; modern equivalent `switch -c` (S013).
- **Fast-forward** when the current branch tip is an ancestor of the other; no new commit. **Three-way merge** when diverged: uses both tips and the common ancestor and creates a merge commit with two parents.
- **Conflict flow** — merge pauses; `git status` lists "both modified"; markers `<<<<<<< HEAD` (your side) / `=======` / `>>>>>>> other`; edit, `git add`, `git commit` (or `git merge --continue`); `git mergetool` optional.
- `git branch -d` deletes only merged branches; `-D` forces.
- **Long-running branches** (stable `master`, `develop`/`next` integration) as stability levels; **topic branches** are short-lived, one per feature or fix, cheap to create/merge/delete, and local until pushed.

## Definitions
| Term | Definition |
|---|---|
| topic branch | Short-lived branch for one piece of work |
| merge commit | Commit with more than one parent |

## Worked examples
Hotfix while mid-feature: from `iss53` (committed) `git switch main`, `git switch -c hotfix`, fix, commit, `git switch main`, `git merge hotfix` (fast-forward), `git branch -d hotfix`, return to `iss53`. Later `git merge iss53` is a three-way merge.

## Common misconceptions / pitfalls
- Merging in an uncommitted state; commit or stash first (S014).
- Reading `HEAD`/theirs sides: in a merge, "HEAD" is your branch; in a rebase it is swapped (S011).
- Default branch naming (`master` vs `main`).

## Notable quotes
None used.

## Conflicts with other sources
Book's merge output says "recursive strategy"; current Git uses `ort` (S009; probe S029 shows "Merge made by the 'ort' strategy").

## Usefulness for teaching
Day 3/4. Easy-moderate. Good diagrams; reuse the hotfix scenario.
