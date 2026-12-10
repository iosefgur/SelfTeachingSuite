---
id: S001
title: "USACO Guide — Time Complexity"
authors: "USACO Guide contributors"
type: web
location: "https://usaco.guide/bronze/time-comp"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["T01 Complexity limits by N"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S056 (accessed 2026-12-08). Table that converts the maximum input size into a feasible complexity class; competitive-programming limits (about 1-2 s in C++). Core source for Step 1.

## Key concepts
- **Rule of thumb** — about 10^8 simple operations per second safely, up to ~5·10^8 with small constants.
- **Page table (n up to -> feasible)**: 10 -> O(n!), O(n^6-7); 20 -> O(2^n·n), O(n^5); 80 -> O(n^4); 400 -> O(n^3); 7500 -> O(n^2); 7·10^4 -> O(n·sqrt n); 5·10^5 -> O(n log n); 5·10^6 -> O(n); 10^18 -> O(log n), O(1).
- **Constant factors** — an O(n^3) loop at the edge can still time out; halving the loops (unordered triples) saves about 6x.
- **Hidden log factors** — ordered sets/maps and priority_queue cost O(log n) per operation; naive primality costs O(sqrt n).
- **Small n is not a hint** — a small limit does not prove that a slow solution is intended.
- **Compare with the approved plan table** (docs/proposals/leetcode-algorithm.md section 3): the plan's N=10-11 -> N!, 20 -> 2^N·N, 400 -> N^3, ~5000 -> N^2, 10^5-5·10^5 -> N log N, ~5·10^6 -> N, >=10^9 -> sqrt/log/formula. The page says 7500 for N^2 (plan: ~5000, a more conservative value) and has no row for the sqrt range except n·sqrt n at 7·10^4.

## Definitions
| Term | Definition |
|---|---|
| Feasible complexity | One whose operation count stays within ~10^8-5·10^8 for the given limit |

## Worked examples
- n = 10^5 with a double loop is 10^10 steps: too slow, so look for sorting, hashing, heap or binary search (ours).
- n = 20 with all subsets: 2^20·20 ≈ 2·10^7, fine (ours).

## Common misconceptions / pitfalls
- Treating the table as a law; memory and the judge also matter.
- Forgetting the log factor of ordered containers.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
Plan table (7500 for N^2 on the page vs ~5000 in the plan) is a harmless difference of margin; the course should state the plan's value as a conservative choice. 20! ≈ 2.4·10^18 is our own arithmetic, consistent with the page's n ≤ 10 row for n!.

## Usefulness for teaching
Day 1 / Step 1. Difficulty 1-2. Gap: no sqrt-range row beyond n·sqrt n; formulas for N ≥ 10^9 come from S028-S030.
