---
id: S026
title: "Cracking the Coding Interview, 6th ed. — Chapter 17: Hard (problem catalogue)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 17"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Moderate/hard mixed practice", "Recursion & dynamic programming", "Trees, heaps, tries & graphs", "Bit manipulation", "Arrays & strings & hash tables", "Sorting & searching", "Math & logic puzzles", "Linked lists", "Big O / complexity", "Problem-solving method"]
---
## Overview
Chapter 17 lists 26 hard, untagged problems. Solutions are long, usually presenting 2–4 successive approaches (brute force → memoisation/precomputation → optimal), with careful runtime analysis and remarks on what an interviewer would actually expect (often pseudocode plus one method). This is a technique-oriented catalogue only, in our own words. Extract lines ~9569–9812 (questions), 30535–36100+ (solutions).

## Key concepts
- **Relax a constraint to find an idea** — e.g. 17.10 majority element: first allow more time or space, then recover O(N)/O(1).
- **Memoise exponential recursion** — 17.13 Re-Space, 17.16 Masseuse, 17.8 Circus all start as O(2ⁿ) recursions and become polynomial by caching subproblems; 17.16 then reduces to an O(1)-space iteration.
- **Precompute to make the inner check O(1)** — 17.21 (max-left / max-right arrays), 17.23 (counts of consecutive black cells right/below), 17.24 (prefix sums), 17.11 (position lists per word).
- **Pick the right structure** — two heaps for a running median (17.20), heap for top-K (17.14), trie for multi-pattern search and prefix pruning (17.17, 17.25), graph + DFS/union-find for synonym classes (17.7), BFS for shortest transformation (17.22).
- **Reduce to a known problem** — 17.8 Circus → sort + longest increasing subsequence; 17.24 Max submatrix → Kadane over column sums for every pair of rows; 17.5 → longest subarray with zero net difference (prefix-difference hash).
- **When it is a pattern problem, look for structure in the numbers** — 17.6 count of 2s digit by digit; 17.9 numbers with only factors 3, 5, 7 via three queues.
- **Runtime honesty** — book explicitly notes when an O(n log n) improvement exists but is not expected (LIS in 17.8).

## Definitions
| Term | Definition |
|---|---|
| Fisher–Yates shuffle | For i from n−1 down, swap a[i] with a uniformly random a[0..i]; each permutation equally likely (17.2, the book does not name it). |
| Reservoir-style sampling | Keep the first m, then replace with probability m/(i+1) (17.3). |
| Boyer–Moore majority vote | Single counter cancelling different elements, then validate (17.10; unnamed in the book). |
| Selection rank (quickselect) | Partition around a pivot and recurse into one side; average O(n) (17.14). |
| Union-find | Disjoint-set structure for equivalence classes (one option for 17.7). |
| Trie | Prefix tree of characters. |
| Suffix tree | Trie of all suffixes of a string (17.17 option 2). |

## Worked examples
1. **17.1 Add without +** — XOR gives the sum without carries; AND shifted left by one gives the carries; repeat until carry is 0. Same technique in bit manipulation subtopic. C++ note (ours): use unsigned types — left-shifting negative signed values is UB before C++20.
2. **17.10 Majority element in O(N)/O(1)** — scan with a candidate and a count; reset candidate when the count reaches 0; then a second pass verifies the candidate really exceeds half.
3. **17.14 Smallest K** — sort O(n log n); max-heap of size K O(n log K); selection rank (quickselect) O(n) average, with extra care for duplicates (three-way partition). C++ mapping (ours): `std::nth_element` / `std::partial_sort` / `std::priority_queue`.
4. **17.16 Masseuse** — recursion choose/skip O(2ⁿ) → memo O(n) → bottom-up from the end O(n) → only two previous values needed: O(n) time, O(1) space (classic "house robber" DP).
5. **17.21 Water in histogram** — precompute max height to the left and to the right of each bar; water at i = min(leftMax, rightMax) − height; O(N) time. (A two-pointer variant achieves O(1) extra space — our note.)
6. **17.24 Max submatrix** — brute force O(N⁶); prefix sums give O(N⁴); fixing a pair of rows and running max-subarray on column sums gives O(R²C).

## Problem catalogue
| # | Short name | Technique(s) | Best time / space | Difficulty (1–3) |
|---|---|---|---|---|
| 17.1 | Add without arithmetic | XOR + AND/shift carry loop | O(bits) / O(1) | 2 |
| 17.2 | Perfect shuffle | Fisher–Yates (recursive or iterative) | O(n) / O(1) | 2 |
| 17.3 | Random m-subset | Reservoir-style sampling / partial Fisher–Yates | O(n) / O(m) | 2 |
| 17.4 | Missing number, bit access only | Recurse on LSB counts: keep the half whose parity reveals the missing bit | O(n) / O(n) lists | 3 |
| 17.5 | Longest balanced letters/numbers | Prefix difference + hash map of first occurrence | O(n) / O(n) | 2 |
| 17.6 | Count of 2s in 0..n | Digit-by-digit counting (round down/up per position) | O(log n) / O(1) | 3 |
| 17.7 | Baby names with synonyms | Graph connected components (DFS) or union-find | O(B+P) / O(B+P) | 2 |
| 17.8 | Circus tower | Sort by one key + LIS on the other | O(n²) book (O(n log n) exists) / O(n) | 3 |
| 17.9 | k-th number with factors 3,5,7 | Three queues (multiply smallest by 3/5/7, avoid duplicates) | O(k) / O(k) | 3 |
| 17.10 | Majority element | Candidate/count voting + verify pass | O(N) / O(1) | 2 |
| 17.11 | Word distance | Single scan tracking last positions; repeated queries: precomputed position lists, merge-like walk | O(N) once; O(A+B) per query | 2 |
| 17.12 | BST to doubly linked list in place | Recursive in-order conversion; returning head+tail (circular list trick) | O(N) / O(h) stack | 3 |
| 17.13 | Re-space document | Recursion over split points + memo with dictionary hash set (or trie) | O(n²) / O(n) | 3 |
| 17.14 | Smallest K numbers | Sort; max-heap of size K; quickselect | O(n) avg / O(1) extra | 2 |
| 17.15 | Longest word made of other words | Sort by length desc, hash set, memoised recursive split | O(Σ len²) roughly / O(n) | 2 |
| 17.16 | Masseuse | DP with two rolling values (house-robber) | O(n) / O(1) | 2 |
| 17.17 | Multi search | Brute force; suffix tree of big string; trie of small strings scanned from each position | O(kt + bk) / O(kt) | 3 |
| 17.18 | Shortest supersequence | Next-occurrence tables; or min-heap over per-element position lists | O(B log S) / O(B) | 3 |
| 17.19 | Missing one / two numbers | Sum formula; sum + sum of squares → quadratic | O(N) / O(1) | 3 |
| 17.20 | Continuous median | Max-heap (lower half) + min-heap (upper half), rebalance | O(log n) insert, O(1) median / O(n) | 2 |
| 17.21 | Histogram water volume | Left/right running maxima | O(N) / O(N) (O(1) two-pointer) | 2 |
| 17.22 | Word ladder transformer | BFS over one-letter neighbours; wildcard map; bidirectional BFS | O(words × len × alphabet) roughly | 3 |
| 17.23 | Max black-bordered subsquare | Precompute runs right/below; test squares largest first | O(N³) / O(N²) | 3 |
| 17.24 | Max-sum submatrix | Row-pair compression + Kadane | O(R²C) / O(C) | 3 |
| 17.25 | Word rectangle | Group words by length, tries per length, backtracking with prefix pruning, try largest area first | exponential worst / O(dictionary) | 3 |
| 17.26 | Sparse document similarity | Inverted index word → docs, count co-occurrences to get intersections; or sort all (word, doc) pairs | O(PW + DW) / O(DW) | 3 |

## Common misconceptions / pitfalls
- 17.2: swapping with any index 0..n−1 at each step (not 0..i) gives a biased shuffle.
- 17.10: forgetting the verification pass when a majority may not exist.
- 17.19: product-based formulas overflow; sums also overflow for large N — mention it.
- 17.12: recursion must return both head and tail, or repeatedly finding the tail makes it O(N²).
- 17.14: quickselect worst case O(n²) and duplicate handling.
- 17.20: keeping heap sizes within one, and a consistent rule for which heap holds the extra element.
- 17.8: sort ties — strictly shorter and lighter, not "≤".

## Notable quotes (≤ 2, attributed, with page/section)
- none recorded (catalogue file).

## Conflicts with other sources
None found. The book gives O(n²) for 17.8 and mentions an O(n log n) LIS exists; standard references (patience sorting with binary search) confirm — corroborate before teaching it.

## Usefulness for teaching
Challenge bank for subtopic 17 and capstone exercises for subtopics 6 (heaps/tries/graphs: 17.7, 17.17, 17.20, 17.22, 17.25), 7 (bits: 17.1, 17.4), 8 (DP: 17.8, 17.13, 17.16, 17.24) and 10 (math: 17.6, 17.9, 17.19). For a 14-day course pick ~5: 17.10, 17.14, 17.16, 17.20, 17.21 (all reasonable in C++20 with `std::priority_queue`, `std::nth_element`, `std::vector`). C++ mapping (ours): `std::shuffle` with `std::mt19937` (17.2), `std::sample` (17.3), `std::priority_queue<int, std::vector<int>, std::greater<>>` for min-heap (17.20).
