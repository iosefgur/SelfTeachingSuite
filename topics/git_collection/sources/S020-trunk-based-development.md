---
id: S020
title: "Trunk Based Development (site)"
authors: "Paul Hammant and contributors"
type: web
location: "https://trunkbaseddevelopment.com/"
published: "unknown"
accessed: 2026-12-11
reliability: B
subtopics: ["Pull requests and workflows"]
---
## Overview
Read via WebFetch extraction (summary of the landing page only; sub-pages not read), wording ours. Authoritative community reference for the trunk-based model; author attribution above is from general knowledge, not confirmed on the fetched text.

## Key concepts
- Everyone integrates into one shared branch ("trunk", `main` in Git); long-lived development branches are avoided.
- **Short-lived feature branches** with PR review and CI for larger teams; very small teams may commit straight to trunk.
- **Branch by abstraction** and **feature flags** hide unfinished work so trunk stays releasable.
- **Continuous integration** — integrate at least daily; build server verifies; run full local build/tests before pushing.
- **Release branches** are optional, cut just in time and deleted; or release from trunk and fix forward.
- Large organisations scale with merge/patch queues; claims about Google's monorepo are reported on the page.
- Differs from GitFlow (multiple long-running branches); GitHub flow is described as similar except for where releases come from.

## Definitions
| Term | Definition |
|---|---|
| trunk | The single main integration branch |
| fix forward | Repair on trunk rather than revert/branch |

## Worked examples
Daily rhythm: `git switch -c small-change`; commit; `git fetch && git rebase origin/main`; PR; merge same day.

## Common misconceptions / pitfalls
- "Trunk-based means no branches" — it means short-lived ones.
- Needs strong CI and flags; without them it is risky.

## Notable quotes
None used.

## Conflicts with other sources
Contrasts with the Pro Git long-running-branch model (S008) and git.git's graduation (S018); an opinionated viewpoint, not a standard.

## Usefulness for teaching
Day 7 comparison of workflows. Easy. Single source (B): corroborate before presenting numbers/claims.
