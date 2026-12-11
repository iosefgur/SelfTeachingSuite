---
id: S016
title: "Pro Git: Working with Remotes; Remote Branches"
authors: "Scott Chacon, Ben Straub"
type: book
location: "https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes ; https://git-scm.com/book/en/v2/Git-Branching-Remote-Branches"
published: "Pro Git 2nd ed. online"
accessed: 2026-12-11
reliability: A
subtopics: ["Remotes: fetch, pull, push", "Object model and the three areas", "Pull requests and workflows"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours.

## Key concepts
- **Remote** — a named URL (`origin` is only the default name from `clone`); `git remote -v/add/show/rename/remove`, `git remote prune` or `fetch --prune` for stale tracking refs.
- **Remote-tracking branches** (`origin/main`) are read-only local bookmarks updated by network operations (fetch/pull/push).
- **fetch** downloads and moves `origin/*`, touching no local branch or worktree. **pull** = fetch + merge (or rebase) of the upstream.
- **push** needs write access and a fast-forward; local branches are not pushed unless named; refspec `push origin local:remote`; `git push origin --delete name`.
- **Tracking branches / upstream** — `checkout -b b origin/b`, `--track`, `git branch -u origin/b`; shorthand `@{u}`; `git branch -vv` shows `ahead N, behind M` based on the LAST fetch (run `git fetch --all` first).
- **Pull default note (Git 2.27+)** — pull warns until `pull.rebase` is set (`false` merge, `true` rebase); current behaviour verified in S029/S017.
- Credential cache hint for HTTPS (see S027).

## Definitions
| Term | Definition |
|---|---|
| upstream | The remote branch a local branch tracks |
| ahead/behind | Local-only vs remote-only commit counts |

## Worked examples
`git fetch origin && git branch -vv && git log --oneline HEAD..@{u}` to see incoming commits before integrating.

## Common misconceptions / pitfalls
- `git pull` hides a merge or rebase; prefer fetch, inspect, then integrate.
- Ahead/behind is stale until you fetch.
- Deleting a remote branch removes the pointer; objects remain until gc.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git's remote text recommends a credential cache; GCM (S027) is the Windows default.

## Usefulness for teaching
Day 6/7. Easy-moderate.
