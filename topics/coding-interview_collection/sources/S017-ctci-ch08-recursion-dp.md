---
id: S017
title: "Cracking the Coding Interview, 6th ed. — Chapter 8: Recursion and Dynamic Programming (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 8"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Recursion & dynamic programming", "Big O / complexity", "Problem-solving method", "Sorting & searching", "Trees, heaps, tries & graphs", "Bit manipulation", "Stacks & queues"]
---
## Overview
Chapter 8 (extract lines ~6466–6838; solutions ~19214–21149) explains how to recognise recursive problems, three ways to split a problem (bottom-up, top-down, half-and-half), the cost of recursion versus iteration, and dynamic programming as "recursion + caching of overlapping subproblems", developed fully on Fibonacci (exponential → memoized O(n) → bottom-up O(n) → O(1) space). Fourteen problems follow, covering counting DP, grid paths, modified binary search, subsets, permutations, backtracking (parentheses, eight queens), flood fill, coin change, box stacking and expression parenthesization.

## Key concepts
- **Recognising recursion** — prompts like "compute the nth…", "list the first n…", "compute all…" are hints; the book's coaching experience is that this instinct is right about half the time — use it but stay open.
- **Ways to build from subproblems**
  - *Bottom-up*: solve the simplest case, then extend from 1 element to 2 to 3…
  - *Top-down*: split case N into subproblems; beware overlap between cases.
  - *Half-and-half*: binary search, merge sort.
- **Recursive vs iterative** — recursion depth n costs at least O(n) stack memory; any recursion can be made iterative (sometimes much more complex) — discuss trade-offs.
- **Dynamic programming** — find the repeated calls of a recursive solution and cache them. The book does **not** distinguish "memoization" (top-down) from "DP" (bottom-up); it calls both DP. Recommended workflow: write the plain recursion first, then add the cache.
- **Recursion tree for runtime** — draw calls as a tree; with O(1) work per call, runtime = number of nodes. Plain Fibonacci ≈ O(2^n) (tighter ≈ O(1.6^n); 2^n is still a valid upper bound). With memoization the tree collapses to a spine of ~2n nodes → O(n). Tip: expand upper nodes first ("breadth-first" picture) to count nodes in a memoized tree.
- **Bottom-up and space reduction** — fill the table from base cases upward; if each entry depends only on the last few, keep just those variables (Fibonacci: two variables).
- **Backtracking with shared mutable state** — modify the shared structure, recurse, then **undo** the change (4.9 weaving, 4.12 hash-map counts, 8.12 queens), or copy per call.
- **C++ mapping (ours)** — memo as `std::vector<long long>` (dense keys) or `std::unordered_map` (sparse/compound keys; needs a hash for pairs, or encode key); counts overflow quickly (the book notes 8.1 overflows `int` at about n = 37) → `long long`/`uint64_t` or modular arithmetic; `std::next_permutation` generates permutations in lexicographic order and handles duplicates; `std::function` or a recursive lambda (C++23 deducing `this`, or pass the lambda to itself) for local recursion.

## Definitions
| Term | Definition |
|---|---|
| Base case | Smallest input answered directly, ending recursion. |
| Overlapping subproblems | The same subcall recurring in different branches — the precondition for DP to help. |
| Memoization (top-down DP) | Caching results of recursive calls keyed by their arguments. |
| Tabulation (bottom-up DP) | Iteratively filling a table from base cases to the answer. |
| Backtracking | Depth-first search over choices, abandoning (and undoing) partial solutions that violate constraints. |
| Power set | Set of all 2^n subsets. |
| Catalan numbers | Count of ways to fully parenthesize an expression (mentioned in 8.14). |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 8.1 | Stairs with 1/2/3 hops | Count ways to climb n steps | Recurrence f(n) = f(n−1)+f(n−2)+f(n−3); naive O(3^n) → memo array; overflow note | O(n) / O(n) (O(1) with three variables) | 1 |
| 8.2 | Grid path with blocked cells | Find a right/down path from top-left to bottom-right | Work backward from the target to (r−1,c) or (r,c−1); naive O(2^(r+c)); cache **failed** cells so each cell is visited once | O(rc) / O(rc) | 2 |
| 8.3 | Fixed point in sorted array | Find i with A[i] = i | Distinct values: binary search on sign of A[mid] − mid; with duplicates: search both sides but skip to min(mid−1, A[mid]) on the left and max(mid+1, A[mid]) on the right | O(log n) distinct; O(n) worst with dups | 2 |
| 8.4 | All subsets | Generate the power set | Base Case and Build: P(n) = P(n−1) ∪ {s + aₙ}; or iterate k over 0..2^n−1 and map bits to elements | O(n·2^n) / O(n·2^n) (output-bound) | 2 |
| 8.5 | Multiply without `*` | Product using +, −, shifts, minimal ops | Halve the smaller operand, double the recursive result, add the larger once if odd; no memo needed in the final form | O(log s) | 2 |
| 8.6 | Towers of Hanoi with stacks | Move n disks between three stacks | Move n−1 to buffer, move largest, move n−1 onto it; towers as stack objects | O(2^n) moves / O(n) | 1 |
| 8.7 | Permutations, unique chars | All orderings of distinct characters | Build from n−1 (insert new char at every position) or "choose each char as first + permute rest"; or push a prefix down the recursion | O(n²·n!) (ours; output-bound) | 2 |
| 8.8 | Permutations with duplicates | All distinct orderings | Count characters in a hash map; at each level choose each character with remaining count > 0, decrement, recurse, restore — avoids generating duplicates | output-bound; far faster than dedupe when many repeats | 2 |
| 8.9 | Balanced parentheses | All valid strings of n pairs | Build left to right: add "(" while any remain; add ")" only if more ")" than "(" remain — unique by construction (insert-into-existing approach produces duplicates) | O(Catalan(n)·n) (ours) | 2 |
| 8.10 | Paint (flood) fill | Recolour a connected same-colour region | DFS from the pixel over 4 neighbours with bounds checks; stop if new colour equals old; watch row/column vs x/y order | O(region) / O(region) stack | 1 |
| 8.11 | Coin change ways | Number of ways to make n cents from 25/10/5/1 | Recurse over denominations largest-first with count of each coin; memoize on (amount, denomination index) | O(n·d) / O(n·d) | 2 |
| 8.12 | Eight queens | All non-attacking placements | Backtracking row by row; store board as `columns[row]`; validate column and diagonal (|Δrow| = |Δcol|) against earlier rows | O(8!)-ish search / O(8) | 2 |
| 8.13 | Tallest box stack | Max height with boxes strictly decreasing in all dimensions | Sort by one dimension descending; best stack with box i at the bottom (memo per index), or include/exclude recursion with memo | O(n²) / O(n) | 3 |
| 8.14 | Count parenthesizations to a value | Ways to bracket a boolean expression to get a target | Split at each operator; combine counts of left/right true/false (multiply); total = Catalan count lets false = total − true; memoize on (substring, result) | polynomial with memo (ours: O(n³)) | 3 |

## Worked examples
1. **Fibonacci progression (lesson centrepiece):** naive recursion tree for fib(5) shows repeated fib(3)/fib(2) → add `memo[i]` cache → bottom-up table → two rolling variables. The book reports naive fib(50) taking over a minute vs memoized results for the 10,000th in a fraction of a millisecond (with the caveat that `int` overflows early).
2. **Base Case and Build (8.4):** P({}) = {{}}; P({a1}) = {{}, {a1}}; P({a1,a2}) = previous ∪ previous-with-a2 … Bitmask alternative: k = 5 = 101₂ → {a1, a3} — links to S014.
3. **Caching failures (8.2):** the key optimisation is remembering cells from which no path exists — without it the same dead ends are explored exponentially often.
4. **Magic index (8.3) as half-and-half:** with distinct sorted values, if A[mid] < mid every index to the left also has A[i] < i, so discard the left half.
5. **Memo discipline (8.13):** the book advises keeping the cache read and cache write symmetric (same key, at the start and end of the function) to avoid subtle bugs.

## Common misconceptions / pitfalls
- Guessing O(n) or O(n²) for naive Fibonacci — it's exponential; draw the tree.
- Treating "memoization" and "DP" as different algorithms; they are two implementations of the same idea.
- Forgetting overflow of counts (8.1, 8.11) — use 64-bit or mention big integers.
- Unbounded recursion depth → stack overflow in C++ for large n; iterative bottom-up avoids it.
- Generating duplicates and then deduplicating (8.8, 8.9) instead of constructing only valid/unique results.
- Mutating shared state in recursion without undoing it.
- Mixing x/y with row/column (8.2, 8.10) — the book warns explicitly.
- Off-by-one in memo array sizes (n vs n+1).

## Notable quotes (≤ 2, attributed, with page/section)
- "Dynamic programming is mostly just a matter of taking a recursive algorithm and finding the overlapping subproblems (that is, the repeated calls)." — McDowell, ch. 8, "Dynamic Programming & Memoization".

## Conflicts with other sources
- Terminology: the book deliberately calls memoization "DP"; many textbooks reserve "dynamic programming" for bottom-up tabulation. Note both usages in lessons.

## Usefulness for teaching
Core source for the recursion/DP day (possibly two days: recursion & backtracking; DP). The Fibonacci walk-through is the ideal first lesson; 8.1, 8.4, 8.9, 8.10, 8.11 make a graded progression of C++ exercises (difficulty 1–2), 8.13/8.14 as stretch. Strong links to subtopic 2 (recursion-tree runtime) and subtopic 1 (Base Case and Build). Gaps: classic 2-D string DPs (edit distance, LCS, knapsack) are not in this chapter — check ch. 16/17 (other researchers) or add a web source.
