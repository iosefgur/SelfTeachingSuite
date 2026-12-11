---
id: S063
title: "cp-algorithms: Knapsack (0/1, 1-D loop direction); Wikipedia: Longest increasing subsequence; Wikipedia: Patience sorting"
authors: "cp-algorithms contributors; Wikipedia contributors"
type: web
location: "https://cp-algorithms.com/dynamic_programming/knapsack.html ; https://en.wikipedia.org/wiki/Longest_increasing_subsequence ; https://en.wikipedia.org/wiki/Patience_sorting"
published: "unknown"
accessed: 2026-12-11
reliability: B
subtopics: ["Recursion & dynamic programming", "Sorting & searching", "DP-7 Dynamic programming for optimisation"]
---
## Overview
Answers RR-004. All three pages were read through fetch summaries, not verbatim. Confirms (a) descending capacity loop for the 1-D 0/1 knapsack and (b) O(n log n) LIS with binary search and its patience-sorting link.

## Key concepts
- **0/1 knapsack recurrence** — best(i, j) = max(best(i-1, j), best(i-1, j-w_i) + v_i).
- **1-D reduction** — row i depends only on row i-1, so one array f suffices: for each item, `f[j] = max(f[j], f[j-w] + v)` for j from capacity DOWN to w. Descending order ensures f[j-w] still holds the value from before this item; ascending would reuse the updated entry and allow unlimited copies (the unbounded knapsack).
- **LIS in O(n log n)** — keep M[l] = index of the smallest tail value of an increasing subsequence of length l; tails increase with l, so for each x binary search the first l with tail >= x (strict LIS), set M[l] = x's index, extend L if l > L. Predecessor array P rebuilds the subsequence. Time O(n log n), space O(n).
- **Patience sorting link** — place each card on the leftmost pile whose top allows it; pile tops stay sorted so binary search applies; number of piles = LIS length. Sorted input: one pile, O(n) (as stated by the source).

## Definitions
| Term | Definition |
|---|---|
| Tail array | smallest ending value per subsequence length |
| Pile (patience sorting) | stack of cards; tops form the tail array |

## Worked examples
LIS: X = [2, 8, 9, 5, 6, 7, 1] gives L = 4, e.g. [2, 5, 6, 7] (Wikipedia example). Knapsack: items must be processed with a descending inner loop (verify by running both directions in a test program).

## Common misconceptions / pitfalls
- The tail array is NOT itself the LIS (only its length is). Lower-bound vs upper-bound choice decides strict vs non-decreasing LIS (ours; not checked on the page). Ascending knapsack loop silently solves a different problem.

## Notable quotes
None.

## Conflicts with other sources
None. S036 (knapsack, Wikipedia) had this loop direction [unsourced]; now sourced.

## Usefulness for teaching
ST11/ST12 (L07): the "our derivation" note for 1-D knapsack can cite [S063]; LIS n log n becomes testable. Difficulty 3. cp-algorithms is B (competitive-programming site).
