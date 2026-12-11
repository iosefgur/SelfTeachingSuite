---
id: S064
title: "Lecture 15: Backtracking (Skiena, CSE 373 / Algorithms, Stony Brook University)"
authors: "Steven Skiena"
type: web
location: "https://www3.cs.stonybrook.edu/~skiena/373/oldlectures/lecture15.pdf (40 slides; text extracted from the PDF)"
published: "unknown (old lecture set)"
accessed: 2026-12-11
reliability: B
subtopics: ["DP-3 Backtracking or BFS for combinations, permutations, subsets", "Recursion & dynamic programming"]
---
## Overview
Part of RR-005(a): a university lecture, independent of Wikipedia (S052) and CTCI (S017), on generating all subsets and permutations by backtracking. Slides 1-~20 read.

## Key concepts
- **Model** — a solution is a vector a = (a1..an), each ai drawn from a finite ordered candidate set S_k; backtracking iterates over all configurations systematically.
- **Generic skeleton** — at depth k: if the vector is a solution, process it; else build the candidate list for position k, and for each candidate set a[k], recurse on k+1 (undo implied by overwriting).
- **Subsets** — each position is a boolean (in/out), candidates {true, false}; solution when k = n; 2^n leaves.
- **Permutations** — candidates for position k are the elements not already used (keep an in-permutation marker array); solution when k = n; n! leaves. The slide shows the full path order for n = 3 (1 -> 12 -> 123 -> 12 -> 1 -> 13 ...).
- **Pruning** — exploiting constraints to rule out candidates early (Sudoku used as motivating example) shrinks the search; backtracking is "exhaustive search done correctly and efficiently". Search described in the lecture's own framing as DFS over an implicit configuration graph.

## Definitions
| Term | Definition |
|---|---|
| Candidate set | values legal for the next position given the prefix |
| Pruning | skip a branch that cannot lead to a valid solution |

## Worked examples
Permutations of {1,2,3}: path sequence listed in the slides, six leaves. Code on slides is C-style (arrays, `construct_candidates`, `process_solution`) and is not to be copied; re-derive in C++.

## Common misconceptions / pitfalls
Forgetting to restore state between siblings; enumerating duplicates when the input has repeated values (not covered by the slides, ours).

## Notable quotes
"Backtracking is a systematic method to iterate through all the possible configurations of a search space." (slide "Backtracking")

## Conflicts with other sources
None. A search result also listed Princeton COS 226 combinatorial search (swap-based permutation enumeration) and Stanford CS106B lecture 11; these were NOT fetched or read.

## Usefulness for teaching
Satisfies the second-source need for subtopic 20 (generation and pruning). Difficulty 2.
