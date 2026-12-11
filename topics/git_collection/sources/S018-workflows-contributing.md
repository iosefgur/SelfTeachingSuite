---
id: S018
title: "gitworkflows(7) + Pro Git: Contributing to a Project"
authors: "Git project; Scott Chacon, Ben Straub"
type: docs
location: "https://git-scm.com/docs/gitworkflows ; https://git-scm.com/book/en/v2/Distributed-Git-Contributing-to-a-Project"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Pull requests and workflows", "Staging, partial staging, commits and messages", "Rebase and history rewriting", "Tags"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. The Git project's own branching process and the book's contribution scenarios.

## Key concepts
- **Separate changes** — small, logically complete, tested commits; easier to review, bisect and blame; squashing is easier than splitting; `git stash push --keep-index` tests a commit without other edits.
- **Topic branches** — one per feature/fix, forked from the oldest integration branch you will merge into; never rebase a topic already merged elsewhere.
- **Integration branches (graduation)** — git.git uses `seen`, `next`, `master`, `maint`; commit fixes to the oldest branch needing them and merge upward; merge downstream only for a reason; throw-away integration branches for testing combinations; small projects need only main + topics.
- **Release steps** — verify `git log master..maint` is empty, `git tag -s -m "..." vX.Y.Z`, push the tag.
- **Merge vs cherry-pick** — merges preferred; cherry-pick downward occasionally.
- **Pro Git scenarios** — private small team (fetch, merge/rebase, push), managed team (feature branches + integrator), forked public project (fork, topic branch, pull request, rebase + `push -f` on your topic), patches by email (`format-patch`, `send-email`). `git request-pull` summarises a pull request.
- **Commit guidelines** — `git diff --check`, logical changesets, message format (S002).
- **Squash a revised topic** — `checkout -b v2 origin/main; merge --squash old`.

## Definitions
| Term | Definition |
|---|---|
| graduation | Promoting topics to more stable integration branches |
| triangular workflow | Pull from upstream, push to your fork |

## Worked examples
Fork workflow: `git remote add myfork <url>; git switch -c featureA; ...; git push -u myfork featureA`; if upstream moved: `git rebase origin/main; git push --force-with-lease myfork featureA` (book uses `-f`; prefer lease, S017).

## Common misconceptions / pitfalls
- Copying git.git's multi-branch scheme to a small team.
- Habitual merges from upstream into topics clutter history.

## Notable quotes
None used.

## Conflicts with other sources
Pro Git shows `push -f`; git-push manual recommends the lease form (S017). Trunk-based development (S020) disagrees with long-lived `next`/`develop` branches as a process choice.

## Usefulness for teaching
Day 7. Moderate. Provides canonical vocabulary for "workflow".
