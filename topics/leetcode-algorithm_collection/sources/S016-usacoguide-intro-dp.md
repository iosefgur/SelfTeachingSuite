---
id: S016
title: "USACO Guide — Introduction to DP"
authors: "USACO Guide contributors"
type: web
location: "https://usaco.guide/gold/intro-dp"
published: "unknown (living page)"
accessed: 2026-12-10
reliability: B
subtopics: ["T16 DP 1-D and 2-D"]
---
## Overview
Gentle first DP (frog jumping) with states, transitions, push vs pull. New research. The page has no 2-D example.

## Key concepts
- **DP** — break the problem into subproblems and avoid recomputing; naive recursion O(2^N) becomes O(N) with caching.
- **State and transition** — dp[i] = minimum cost to reach stone i; pull form dp[i] from dp[i-1], dp[i-2]; push form updates dp[i+1], dp[i+2] from dp[i].
- **Base case** — dp[0] = 0, everything else infinity.
- **Practice sets** — CSES, AtCoder DP contest; knapsack comes next.
- **Tip** — write the slow version first; it doubles as a stress-test reference.

## Definitions
| Term | Definition |
|---|---|
| Push DP / pull DP | Update later states from the current one / compute the current state from earlier ones |

## Worked examples
- Frog: dp[i] = min(dp[i-1] + |h_i - h_{i-1}|, dp[i-2] + |h_i - h_{i-2}|) (paraphrase of the page's example).

## Common misconceptions / pitfalls
- Forgetting infinity as the initial value of minimisation tables.
- Using INT_MAX as infinity and then adding to it (ours).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 11, 1-D DP. Use S015 for 2-D.
