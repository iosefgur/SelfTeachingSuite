---
id: S017
title: "Wikipedia — Backtracking"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Backtracking"
published: "living page"
accessed: 2026-12-08
reliability: B
subtopics: ["T18 Backtracking"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S052 (accessed 2026-12-08). Candidate-building search with pruning.

## Key concepts
- **Incremental construction** — extend a partial candidate choice by choice; abandon it when it cannot be completed.
- **Skeleton** — reject(c), accept(c), children of c, output; if reject return; if accept output; recurse on each child.
- **Pruning** — a rejected node removes its whole subtree; with reject always false it is brute force.
- **Depth-first**, memory O(depth).
- **Typical sizes (ours)** — subsets 2^n, permutations n!, combinations C(n,k), times the cost of copying a result.
- **Undo** — restore every piece of state changed on the way down (used flags, partial sums).

## Definitions
| Term | Definition |
|---|---|
| Pruning | Cutting a branch of the search as soon as it cannot lead to a solution |

## Worked examples
- Generate all permutations: position by position, a used[] flag, undo on return (ours).

## Common misconceptions / pitfalls
- Forgetting to undo state.
- Skipping duplicates incorrectly: sort first and skip equal values at the same depth (ours).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 10. Difficulty 2.
