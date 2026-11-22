---
id: S025
title: "Cracking the Coding Interview, 6th ed. — Chapter 16: Moderate (problem catalogue)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 16"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Moderate/hard mixed practice", "Arrays & strings & hash tables", "Bit manipulation", "Math & logic puzzles", "Recursion & dynamic programming", "Sorting & searching", "Trees, heaps, tries & graphs", "Linked lists", "Stacks & queues", "Object-oriented design", "Big O / complexity", "Problem-solving method"]
---
## Overview
Chapter 16 has no theory section: it is 26 mixed "moderate" problems that are not tagged by topic, so the candidate must recognise the technique. Solutions typically walk from brute force to an optimised version, compute runtimes carefully, and point out the Best Conceivable Runtime (BCR). This file is a technique-oriented catalogue only (short names and gists in our own words; no problem statements or code). Extract lines ~9321–9560 (questions), 25924–30534 (solutions).

## Key concepts
- **Brute force first, then optimise** — almost every solution states a naive runtime, then removes repeated work (precompute, sort, hash, memoise). (e.g. 16.10, 16.11, 16.18, 16.21)
- **Best Conceivable Runtime** — e.g. 16.21: you must touch every element of both arrays, so O(A+B) is a floor; reaching it signals you are done.
- **Ask whether the operation repeats** — one-off vs many calls changes the answer (16.2 word frequency: scan once vs precompute a hash table; 16.4 tic-tac-toe: precompute vs check last move).
- **Name your variables meaningfully in runtimes** — 16.19 warns against saying "O(N)" for a W×H matrix and against over-counting nested flood fills (each cell is touched O(1) times → O(WH)).
- **Trade-offs between equal big-O solutions** — O(R+P) vs O(P log P) in 16.10 cannot be ranked without knowing the inputs.
- **Watch numeric overflow and floating-point equality** — 16.7 (difference can overflow), 16.14 (compare slopes with an epsilon or as reduced fractions).

## Definitions
| Term | Definition |
|---|---|
| BCR | Best Conceivable Runtime: lower bound implied by input size/output size. |
| Prefix/delta array | Array storing +1 at start and −1 after end, summed to get counts (16.10). |
| Kadane's algorithm | Running-sum max-subarray scan (16.17; the book does not use the name). |
| Rejection sampling | Generate a larger uniform range and discard values outside a multiple of the target range (16.23). |
| LRU cache | Evicts the least recently used entry; hash map + doubly linked list. |

## Worked examples
1. **16.10 Living people** — brute force over years × people O(RP); sort births and deaths and sweep O(P log P); best: a delta array over the year range (+1 at birth, −1 the year after death), prefix-sum, take the max: O(R+P).
2. **16.17 Largest contiguous sum** — keep a running sum, reset it to 0 when negative, track the maximum: O(n), O(1). Clarify the all-negative case with the interviewer.
3. **16.21 Sum swap** — need a ∈ A, b ∈ B with a − b = (sumA − sumB)/2 (must be an integer); put B in a hash set and look up a − target for each a: O(A+B). If arrays are sorted, a two-pointer walk gives O(A+B) with O(1) space.
4. **16.25 LRU cache** — hash map key → node of a doubly linked list ordered by recency; get/put move the node to the front; on overflow drop the tail. All operations O(1). C++ mapping (ours): `std::list<std::pair<K,V>>` + `std::unordered_map<K, std::list<...>::iterator>`, `list.splice(begin, list, it)` for move-to-front.
5. **16.26 Calculator (no parentheses)** — single pass that folds `*` and `/` immediately and defers `+`/`−` (or two stacks of numbers and operators, collapsing when precedence drops): O(N).

## Problem catalogue
| # | Short name | Technique(s) | Best time / space | Difficulty (1–3) |
|---|---|---|---|---|
| 16.1 | Swap without temp | Arithmetic difference or XOR trick | O(1) / O(1) | 1 |
| 16.2 | Word frequencies | Single scan; precomputed hash map for repeated queries | O(n) once, then O(1) per query / O(distinct words) | 1 |
| 16.3 | Segment intersection | Line equations (slope/intercept), parallel and vertical cases, bounds check | O(1) | 2 |
| 16.4 | Tic-tac-toe winner | Check rows/cols/diagonals; check only lines through last move; precompute all boards for 3×3 | O(N) per check for N×N | 2 |
| 16.5 | Trailing zeros of n! | Count factors of 5 (n/5 + n/25 + …) | O(log n) / O(1) | 1 |
| 16.6 | Smallest difference across two arrays | Sort both, two pointers | O(A log A + B log B) / O(1) extra | 2 |
| 16.7 | Max without comparisons | Sign bit of a − b, overflow handling via signs of a and b | O(1) | 2 |
| 16.8 | Integer to English words | Chunk by thousands, recursion on 3-digit groups, edge cases (0, negatives) | O(digits) | 2 |
| 16.9 | Multiply/subtract/divide using only add | Negate by adding ±1 (speed up by doubling deltas), abs + sign handling | O((log a)²) negate, O(b) multiply etc. | 2 |
| 16.10 | Year with most people alive | Delta array + prefix sum (or sort + sweep) | O(R+P) / O(R) | 2 |
| 16.11 | Diving-board lengths | Recursion → memo → closed form: iterate number of long planks 0..K | O(K) / O(K) | 1 |
| 16.12 | XML compact encoding | Recursive traversal emitting tokens | O(size) | 1 |
| 16.13 | Line bisecting two squares | Any line through both centres bisects both; handle equal centres / extend to edges | O(1) | 2 |
| 16.14 | Line through most points | Hash every pair's line (slope with epsilon/normalised), count | O(N²) / O(N²) | 3 |
| 16.15 | Master Mind hits | Count exact hits, then colour frequency tables for pseudo-hits | O(n) / O(colours) | 1 |
| 16.16 | Minimal subarray to sort | Find sorted prefix and suffix, min/max of middle, extend left/right | O(n) / O(1) | 2 |
| 16.17 | Max contiguous sum | Running sum with reset (Kadane) | O(n) / O(1) | 1 |
| 16.18 | Pattern a/b matching | Enumerate length of main token, derive other length, compare in place | O(n²) / O(1) | 3 |
| 16.19 | Pond sizes | Flood fill DFS/BFS with 8-neighbourhood, mark visited | O(WH) / O(WH) worst stack | 2 |
| 16.20 | T9 words | Precompute digit-string → words hash map (or trie with pruning) | O(N) per lookup after O(total letters) build | 2 |
| 16.21 | Sum swap | Target difference + hash set (or sorted two pointers) | O(A+B) / O(B) | 2 |
| 16.22 | Langton's ant | Simulation; grid as growable array or hash set of black cells | O(K) / O(K) | 2 |
| 16.23 | rand7 from rand5 | Rejection sampling over 5·r1 + r2 (keep values < 21, mod 7) | expected O(1) | 2 |
| 16.24 | Pairs with given sum | Hash map of counts, or sort + two pointers | O(N) / O(N) or O(N log N) / O(1) | 1 |
| 16.25 | LRU cache | Hash map + doubly linked list | O(1) per op / O(capacity) | 2 |
| 16.26 | Calculator without parentheses | Precedence via running term or two stacks | O(N) / O(N) | 2 |

## Common misconceptions / pitfalls
- Overflow: 16.7 (a − b), 16.9 (negating INT_MIN), 16.5 (computing n! directly).
- Floating point: 16.3/16.13/16.14 need epsilon comparisons or rational representations; vertical lines have infinite slope.
- 16.23: combining two rand5 calls by `2*r1 + r2` is not uniform; rejection is required.
- 16.19: mis-estimating nested flood-fill as O(N⁴).
- 16.11: duplicates when shorter == longer; K = 0 edge case.
- 16.15: a slot that is a hit must not also count as a pseudo-hit.
- 16.24: clarify whether duplicate pairs/same element reuse are allowed.

## Notable quotes (≤ 2, attributed, with page/section)
- none recorded (catalogue file).

## Conflicts with other sources
None found.

## Usefulness for teaching
Practice bank for subtopic 17 and for reinforcing subtopics 3, 7, 8, 9, 10 with unlabeled problems (forces technique recognition). Good C++20 starters: 16.5, 16.6, 16.10, 16.16, 16.17, 16.21, 16.24, 16.25; harder: 16.14, 16.18, 16.26. C++ mapping hints (ours): `std::sort` + two pointers, `std::unordered_map/set`, `std::list::splice`, `std::exchange`/`std::swap` (16.1 is a trick only — in real code use `std::swap`), `std::partial_sum`/`std::inclusive_scan` for delta arrays, `std::numeric_limits` for overflow tests.
