---
id: S015
title: "Wikipedia — Edit distance; Longest common subsequence; Knapsack problem"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Edit_distance ; https://en.wikipedia.org/wiki/Longest_common_subsequence ; https://en.wikipedia.org/wiki/Knapsack_problem"
published: "living pages"
accessed: 2026-11-21
reliability: B
subtopics: ["T16 DP 1-D and 2-D"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S036 (accessed 2026-11-21). Three classic table-based DPs.

## Key concepts
- **Edit distance (Wagner-Fischer)** — table over prefix pairs; each cell is the cheapest of delete, insert, substitute (free if characters match). Θ(mn) time; two rows give O(min(m,n)) space but lose the edit script.
- **LCS** — subsequence need not be contiguous. Empty prefix -> 0; equal last symbols -> 1 + LCS(i-1, j-1); else max(LCS(i, j-1), LCS(i-1, j)). O(nm); O(min(n,m)) space for the length only.
- **0/1 knapsack** — m[i][w] = m[i-1][w] if the item is too heavy, else max(m[i-1][w], m[i-1][w-w_i] + v_i). O(nW) is pseudo-polynomial. Unbounded variant is one-dimensional: m[w] = max(v_i + m[w-w_i]).
- **Space trick** — a row depends only on the previous row; iterate weights downwards in the 1-D 0/1 form (ours).

## Definitions
| Term | Definition |
|---|---|
| Pseudo-polynomial | Polynomial in the numeric value W, not in its bit length |

## Worked examples
- LCS of 'abcde' and 'ace' is 3 (ours).

## Common misconceptions / pitfalls
- Confusing subsequence with substring.
- Iterating weights upwards in the 1-D 0/1 knapsack (reuses an item).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 11. Difficulty 2.
