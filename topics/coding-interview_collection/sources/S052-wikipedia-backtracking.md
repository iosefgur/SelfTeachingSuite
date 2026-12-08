---
id: S052
title: "Wikipedia — Backtracking"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Backtracking"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["Recursion & dynamic programming", "Decision principle 3: backtracking / BFS for combinations"]
---
## Overview
General description of backtracking as depth-first enumeration with early rejection, including the reject/accept pseudocode skeleton. Read through a summarising fetch tool. Fills the gap that S017 only treats permutations/subsets as examples, without a general skeleton or pruning discussion. Attempt to fetch USACO Guide "Generating permutations" (two URLs) returned HTTP 404; no second source for subsets/permutations generation was obtained (see gaps).

## Key concepts
- **Incremental construction** — build a partial candidate one choice at a time; abandon (backtrack) as soon as it cannot be completed.
- **Skeleton** — procedures `root`, `reject(c)`, `accept(c)`, `first(c)/next(c)` (children), `output`. `backtrack(c)`: if reject → return; if accept → output; for each child → recurse.
- **Pruning** — a rejected node removes its whole subtree; cost = visited nodes × work per node. With `reject` always false it degrades to brute force.
- **Search tree is walked depth-first**, so memory is O(depth); a BFS over the same tree finds shallow solutions first but stores a whole level (ours; compare S013 BFS).
- **Recognition (ours, with the principle list)**: "all subsets / permutations / combinations / placements", n ≤ ~20, output is a list or a count that cannot be formula-derived.
- **Typical complexity (ours, standard)**: subsets 2^n, permutations n!, combinations C(n,k), times the cost of copying/validating a result.
- **Undo** — state changed on the way down (used flags, partial sums) must be restored on return, or a trail kept.

## Definitions
| Term | Definition |
|---|---|
| Partial candidate | A prefix of a solution still under construction |
| Reject | Test that proves no extension can be valid |
| Pruning | Skipping a subtree because of a reject |

## Worked examples
- Eight queens, Sudoku, verbal arithmetic are the page's classic problems.
- All subsets (ours): at index i either skip or take nums[i]; at i = n record the current list; 2^n leaves. Variant with duplicates: sort and skip an equal value already tried at this depth.
- Permutations (ours): loop over unused elements, mark, recurse, unmark. C++ alternative for small tasks: `std::next_permutation` on a sorted copy (verified in S046).

## Common misconceptions / pitfalls
- A wrong `reject` (rejects something extendable) silently loses solutions; reject only when certain. (Wikipedia)
- Prune as near the root as possible; order variables most-constrained-first. (Wikipedia)
- `root/first/next` must reach every solution without duplicates. (Wikipedia)
- Backtracking is not the tool for "how many ways / best value" when subproblems repeat — memoise (DP, S017/S036/S057). (ours)

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
None found.

## Usefulness for teaching
Principle 3. Difficulty 2–3. Complements S017 (CTCI 8.4/8.7/8.8 power set, permutations) and S046 (`next_permutation`).
