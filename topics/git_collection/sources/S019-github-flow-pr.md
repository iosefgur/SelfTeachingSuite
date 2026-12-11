---
id: S019
title: "GitHub Docs: GitHub flow; About pull request merges"
authors: "GitHub"
type: docs
location: "https://docs.github.com/en/get-started/using-github/github-flow ; https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges"
published: "current"
accessed: 2026-12-11
reliability: A
subtopics: ["Pull requests and workflows", "Rebase and history rewriting", "Branches and merging"]
---
## Overview
Read via WebFetch extraction (summaries), wording ours. Vendor docs for the hosting platform (authoritative for GitHub behaviour, not for Git itself).

## Key concepts
- **GitHub flow** — (1) branch from the default branch, (2) commit and push changes as you go, (3) open a pull request (draft PRs for early feedback; link issues; watch status checks), (4) address review comments by pushing more commits, (5) merge after approval (branch protection can block; conflicts must be resolved first), (6) delete the branch.
- **Conventions** — short descriptive hyphenated branch names, one topic per branch, brief descriptive commit messages, atomic commits (so one can be reverted independently).
- **Merge methods** — *Merge commit*: all commits kept plus an explicit `--no-ff` merge commit. *Squash and merge*: one commit on the base via fast-forward; individual commits not kept on the base; good for short-lived branches, problematic for long-running branches (already-squashed work reappears and re-conflicts). *Rebase and merge*: each commit replayed linearly, no merge commit, but GitHub always creates new SHAs and updates committer info, and drops originally empty commits.
- Squash and rebase-merge give linear history; a plain merge commit does not.
- A PR can display as merged if its commits reach the base some other way, even if protection rules were not satisfied.
- Any method requires write permission and must be enabled for the repository.

## Definitions
| Term | Definition |
|---|---|
| draft PR | PR marked not ready for review |
| protected branch | Branch with rules (reviews, checks) before merging |

## Worked examples
Local steps for a PR: `git switch -c increase-test-timeout`, commit, `git push -u origin HEAD`, open PR, push fixes, merge in UI, then locally `git switch main && git pull --ff-only && git branch -d increase-test-timeout && git fetch --prune`.

## Common misconceptions / pitfalls
- After a squash-merge your local topic branch is not "merged" by Git's reckoning; `git branch -d` refuses, use `-D` once the PR is merged.
- "Rebase and merge" is not identical to local `git rebase` + fast-forward.
- The page does not say how squashing treats authorship (extractor).

## Notable quotes
None used.

## Conflicts with other sources
Trunk-based development (S020) prefers integrating at least daily and short-lived branches; GitHub flow permits any PR length. Pro Git (S018) fork workflow uses forks; GitHub flow doc assumes branches in one repo.

## Usefulness for teaching
Day 7. Easy-moderate.
