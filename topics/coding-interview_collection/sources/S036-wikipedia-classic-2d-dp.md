---
id: S036
title: "Edit distance; Longest common subsequence; Knapsack problem"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Edit_distance ; https://en.wikipedia.org/wiki/Longest_common_subsequence ; https://en.wikipedia.org/wiki/Knapsack_problem"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Recursion & dynamic programming", "Big O / complexity", "Arrays & strings & hash tables", "Moderate/hard mixed practice"]
---
## Overview
Three encyclopedia articles covering the classic two-dimensional DP problems that CTCI ch. 8 (S017) doesn't treat directly: Levenshtein edit distance, LCS and 0/1 knapsack. Each gives the recurrence, the complexity and a space reduction.

## Key concepts
- **Levenshtein distance** — the minimum number of single-character insertions, deletions and substitutions that turns one string into another. **Wagner–Fischer DP**: a table over all prefix pairs; each cell is the cheapest of delete / insert / substitute (substitution is free when the characters match). Θ(mn) time. Θ(mn) space for the full table, or Θ(min(m,n)) with two rows — but then the edit script is lost (Hirschberg's algorithm recovers it in linear space). (Edit distance, § Computation)
- **LCS** — a subsequence need not be contiguous (unlike a substring). Recurrence: an empty prefix gives an empty LCS; if the last symbols match, extend LCS(i−1, j−1); otherwise take the longer of LCS(i, j−1) and LCS(i−1, j). O(nm) for two sequences; NP-hard for an arbitrary number of sequences. Traceback goes diagonally on a match, otherwise toward the larger neighbour. Space O(min(n,m)) if only the length is needed. (LCS, § Solution for two sequences)
- **LCS distance vs Levenshtein** — with only insert/delete allowed, a substitution costs 2; LCS distance is an upper bound on Levenshtein distance.
- **0/1 knapsack** — m[0,w] = 0; if w_i > w then m[i,w] = m[i−1,w]; otherwise m[i,w] = max(m[i−1,w], m[i−1,w−w_i] + v_i). O(nW) is **pseudo-polynomial**: W takes only about log W bits of input, so the decision problem remains (weakly) NP-complete. Unbounded variant: m[w] = max over items of (v_i + m[w−w_i]). Memory O(W) by keeping two rows.

## Definitions
| Term | Definition |
|---|---|
| Subsequence | Elements in order, not necessarily adjacent |
| Pseudo-polynomial | Polynomial in the numeric value of the input, not in its bit length |
| Traceback | Walking back through the DP table to reconstruct an optimal solution |

## Worked examples
- kitten → sitting: Levenshtein distance 3 (k→s, e→i, insert g). LCS distance for the same pair: 5.
- LCS of ABCD and ACBAD: length 3 (ABD or ACD). GAC vs AGCAT: AC, GC, GA.
- Knapsack: fill m row by row; the answer is m[n,W].

## Common misconceptions / pitfalls
- Confusing subsequence with substring.
- Calling O(nW) polynomial.
- Expecting the edit script to be recoverable from the two-row version.
- 1-D knapsack array: the article only describes two rows. The common single-array form (iterating w *downward* for 0/1, upward for unbounded) is general knowledge, **not confirmed on the fetched page** — teach it as our derivation and verify by hand.

## Notable quotes (≤ 2, attributed, with page/section)
- LCS: elements "are not required to occupy consecutive positions" — LCS article, lead.

## Conflicts with other sources
None. S017 (CTCI) covers memoization/tabulation on 1-D and grid problems; these extend it.

## Usefulness for teaching
Primary source for a "classic 2-D DP" lesson in subtopic 8: define state → recurrence → base cases → order of filling → space reduction → traceback. Exercises: edit distance, LCS with reconstruction, 0/1 knapsack (C++20 `std::vector<int>` table). Difficulty 2–3.
