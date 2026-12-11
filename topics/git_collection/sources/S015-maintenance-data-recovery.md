---
id: S015
title: "Pro Git: Maintenance and Data Recovery"
authors: "Scott Chacon, Ben Straub"
type: book
location: "https://git-scm.com/book/en/v2/Git-Internals-Maintenance-and-Data-Recovery"
published: "Pro Git 2nd ed. online"
accessed: 2026-12-11
reliability: A
subtopics: ["Undo and recovery", "Removing secrets and large files", "Large repositories"]
---
## Overview
Read via WebFetch extraction (summary), wording ours.

## Key concepts
- **gc** — `git gc --auto` runs only past thresholds (about 7000 loose objects or 50 packs); full gc packs loose objects, merges packs, drops old unreachable objects, packs refs into `packed-refs`.
- **Recovery** — reflog (`git reflog`, `git log -g`) then `git branch recover <sha>`; if the reflog is gone, `git fsck --full` lists dangling commits/blobs.
- **Large files in history** — every clone carries them forever; find big blobs via `git verify-pack -v <idx> | sort -k3 -n | tail`, map with `git rev-list --objects --all | grep <sha>`; rewrite with filter-branch (book) but today use git-filter-repo (S026); then expire reflogs, `git gc`, `git prune --expire now`; `git count-objects -v` shows `size-pack`.
- Rewrites change hashes from the first affected commit; collaborators must rebase onto the new history.

## Definitions
| Term | Definition |
|---|---|
| dangling object | Unreferenced object found by fsck |
| size-pack | Pack size reported by count-objects |

## Worked examples
Find the biggest blobs, then the path, then the commits that touched it (`git log --oneline --branches -- <path>`).

## Common misconceptions / pitfalls
- Deleting a file in a later commit does not shrink the repo.
- The page uses filter-branch which Pro Git elsewhere (S010) flags as no longer recommended.
- `fsck --lost-found` is not covered here.

## Notable quotes
None used.

## Conflicts with other sources
Uses filter-branch; S026 (filter-repo README, GitHub Docs) recommend filter-repo.

## Usefulness for teaching
Day 6/7. Moderate. Good for the "how big is my repo and why" lab.
