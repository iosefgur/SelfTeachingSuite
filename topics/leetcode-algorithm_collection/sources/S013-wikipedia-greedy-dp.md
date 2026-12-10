---
id: S013
title: "Wikipedia — Greedy algorithm; Dynamic programming"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Greedy_algorithm ; https://en.wikipedia.org/wiki/Dynamic_programming"
published: "living pages"
accessed: 2026-12-08
reliability: B
subtopics: ["T16 DP 1-D and 2-D", "T17 Greedy vs DP"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S057 (accessed 2026-12-08). When DP applies, when greedy is provably right, and where each fails.

## Key concepts
- **DP needs** optimal substructure and overlapping subproblems; without overlap it is divide and conquer.
- **Top-down vs bottom-up** — memoisation vs tabulation; Fibonacci goes from exponential to O(n) time and O(1) space with a rolling pair.
- **Greedy** — commit to the locally best choice; needs a proof (matroid structure, or an exchange argument: swap the greedy choice into any optimal solution without loss).
- **Greedy works** — Kruskal, Prim, Dijkstra, fractional knapsack, earliest-finish interval selection (S014).
- **Greedy fails** — 0/1 knapsack, general coin systems, TSP, hill climbing at local maxima.
- **Decision test (ours)** — is a locally best choice provably safe? greedy. Else do choices interact with repeated subproblems? DP. Else to list all solutions: backtracking (S017). 'Min/max' alone does not mean DP.

## Definitions
| Term | Definition |
|---|---|
| Exchange argument | Proof that replacing an optimal solution's first choice by the greedy one does not worsen it |

## Worked examples
- Coins 1, 3, 4 and amount 6: greedy takes 4+1+1 (3 coins), DP finds 3+3 (2 coins) (ours, classic).

## Common misconceptions / pitfalls
- Assuming 'minimise' means DP.
- Assuming a greedy rule works because it passes the samples.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 11. Difficulty 2.
