# LeetCode Algorithm (5-step method selection, C++20) — Source Index
Updated: 2026-12-10 (RR-001..003 resolved: S036-S039)

Scope: 14 days x 60 min, C++20 (MSVC); the fixed 5-step procedure (scale filter, input resources, contradiction/mediator, structure, pre-coding check) with complete C++ implementations of every method. Plan: docs/proposals/leetcode-algorithm.md; outline: library/SolveEffectively/proposal2.md (no book text used; `library/` held only the outline). Sources S001-S003, S005, S007-S009, S012-S015, S017-S018, S020, S022, S027 are self-contained rewrites of coding-interview sources (original ids in each Overview); the rest are new research.

## Draft subtopics
T01 Complexity limits by N · T02 Sorting, binary search, lower_bound/upper_bound · T03 Two pointers · T04 Frequency vector · T05 bitset · T06 Array as its own hash table (sign marking, cyclic placement) · T07 Hash and ordered containers (unordered_map/set, map) · T08 Heap and multiset (erase by value vs iterator) · T09 Monotonic stack · T10 Prefix sums and XOR · T11 Sliding window and its monotone precondition · T12 BFS and DFS · T13 DSU · T14 Topological sort (Kahn) and DFS colours · T15 Dijkstra · T16 DP 1-D and 2-D · T17 Greedy vs DP · T18 Backtracking (combinations, permutations, partitions) · T19 Bitmask enumeration · T20 Binary search on the answer · T21 Fast power, gcd, primality · T22 Signed overflow and integer promotion · T23 Pass by const reference · T24 LeetCode problem catalogue

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | USACO Guide — Time Complexity (reuse) | web | B | T01 |
| S002 | USACO Guide — Two Pointers; Sliding Window (reuse) | web | B | T03, T11 |
| S003 | cp-algorithms Binary Search; cppreference lower_bound (reuse) | web | B | T02, T20 |
| S004 | cppreference — std::sort | docs | A | T02 |
| S005 | cp-algorithms — Minimum stack / queue (reuse) | web | B | T09, T11 |
| S006 | Wikipedia — All nearest smaller values | web | B | T09 |
| S007 | USACO Guide — Prefix Sums (reuse) | web | B | T10 |
| S008 | cp-algorithms — DSU (reuse) | web | B | T13 |
| S009 | cp-algorithms — BFS; Dijkstra; sparse Dijkstra (reuse) | web | B | T12, T15 |
| S010 | cp-algorithms — DFS; Finding a cycle | web | B | T12, T14 |
| S011 | Wikipedia — Topological sorting (Kahn, DFS marks) | web | B | T14 |
| S012 | cp-algorithms — Topological Sorting (reuse) | web | B | T14 |
| S013 | Wikipedia — Greedy algorithm; Dynamic programming (reuse) | web | B | T16, T17 |
| S014 | Wikipedia — Interval scheduling (reuse) | web | B | T17 |
| S015 | Wikipedia — Edit distance; LCS; Knapsack (reuse) | web | B | T16 |
| S016 | USACO Guide — Introduction to DP | web | B | T16 |
| S017 | Wikipedia — Backtracking (reuse) | web | B | T18 |
| S018 | cppreference — next_permutation; <bit> (reuse) | docs | A | T18, T19 |
| S019 | cp-algorithms — Bit manipulation; Submasks | web | B | T19, T05 |
| S020 | cppreference — Containers; priority_queue (reuse) | docs | A | T07, T08 |
| S021 | cppreference — std::unordered_map | docs | A | T07 |
| S022 | Wikipedia — Hash table (reuse) | web | B | T07 |
| S023 | cppreference — multiset::erase | docs | A | T08 |
| S024 | cppreference — std::bitset | docs | A | T05 |
| S025 | GeeksforGeeks — Smallest missing positive | web | C | T06 |
| S026 | AlgoMaster — First Missing Positive; Disappeared Numbers | web | C | T06 |
| S027 | Wikipedia — Cycle detection (Floyd) (reuse) | web | B | T06, T14 |
| S028 | cp-algorithms — Binary Exponentiation | web | B | T21 |
| S029 | cp-algorithms — Euclidean gcd | web | B | T21 |
| S030 | cp-algorithms — Primality tests; Sieve | web | B | T21, T04, T05 |
| S031 | cppreference — Arithmetic operators (overflow, promotion) | docs | A | T22 |
| S032 | cppreference — Implicit conversions | docs | A | T22 |
| S033 | C++ Core Guidelines F.16 | docs | A | T23 |
| S034 | LeetCode problem catalogue, 62 problems by deciding step | catalogue | B | T24, all |
| S035 | LeetCode metadata mirrors (provenance of verification) | web | C | T24 |
| S036 | cppreference — Fundamental types (widths, ranges) | docs | A | T22, T01 |
| S037 | cppreference — std::numeric_limits | docs | A | T22 |
| S038 | Wikipedia — Widest path problem (minimax paths) | web | B | T15, T13, T20 |
| S039 | Wikipedia — Matrix chain multiplication (interval DP) | web | B | T16 |

## Coverage matrix
| Subtopic | Sources | Examples? | Status |
|---|---|---|---|
| T01 Limits by N | S001, S028, S030 | yes (S034: 69, 50, 1922, 2523, 878, 1442) | ok |
| T02 Sorting, binary search, lower/upper_bound | S003, S004 | yes (35, 34, 4) | ok |
| T03 Two pointers | S002 | yes (167, 15, 42) | thin (1 source) |
| T04 Frequency vector | S030 (sieve flags), S034 problems | yes (242, 438, 76, 3) | thin: no dedicated reference source; trivially standard |
| T05 bitset | S024, S019, S030 | yes (36, 37, 204, 2523) | ok |
| T06 Array as own hash table | S025, S026, S027 | yes (448, 442, 41, 287) | ok (C-rated tutorials, corroborated) |
| T07 Hash/ordered containers | S020, S021, S022 | yes (1, 560, 729) | ok |
| T08 Heap and multiset | S020, S023 | yes (215, 295, 480, 220) | ok |
| T09 Monotonic stack | S005, S006 | yes (496, 739, 84) | ok |
| T10 Prefix sums and XOR | S007 | yes (303, 560, 1310, 1442) | thin (1 source) |
| T11 Sliding window + precondition | S002, S005 | yes (3, 209, 560, 862) | ok; the precondition argument is partly ours |
| T12 BFS and DFS | S009, S010 | yes (200, 127, 847) | ok |
| T13 DSU | S008 | yes (684, 778) | thin (1 source) |
| T14 Kahn, DFS colours | S010, S011, S012, S027 | yes (207, 802) | ok |
| T15 Dijkstra | S009, S038 | yes (743, 778) | thin (1 source) |
| T16 DP 1-D, 2-D, interval | S013, S015, S016, S039 | yes (198, 322, 1143, 312, 10) | ok |
| T17 Greedy vs DP | S013, S014 | yes (435, 55, 322) | ok |
| T18 Backtracking | S017, S018 | yes (78, 46, 131, 77, 51, 37) | ok |
| T19 Bitmask enumeration | S019, S018 | yes (78, 51, 847) | ok |
| T20 Binary search on the answer | S003 | yes (875, 410, 778, 878) | thin (1 source) |
| T21 Fast power, gcd, primality | S028, S029, S030 | yes (50, 1922, 1979, 878, 204, 2523) | ok |
| T22 Overflow and promotion | S031, S032, S036, S037 | yes (69, 220, 862, 743) | ok |
| T23 Const reference | S033 | rows tagged constref | thin (1 source; Reason paragraph not read) |
| T24 LeetCode catalogue | S034, S035 | 62 problems | ok (see verification) |

## Problem catalogue summary (S034)
62 problems: 8 easy / 34 medium / 20 hard (13% / 55% / 32%; target 10/60/30). Difficulty and free status verified against two third-party mirrors (62/62 agree); leetcode.com returned 403 so constraints and statements are unverified. Every method tag has at least 2 problems.

## Gaps
- Mix is 13/55/32 rather than 10/60/30: with exactly 62 problems the target would be 6/37/19. The analyst may swap two easy for two medium problems, or add problems.
- T03, T10, T13, T15, T20, T23: only one source each. Acceptable for these standard topics, but a second reference (e.g. a university lecture on Dijkstra/DSU, CPH book chapters) would help. No book in library/ covers them (library/ holds only the user's outline).
- T04 frequency vector, T01 sqrt-range limits: no dedicated source; limits above 10^6 (sqrt, log, formula) are our synthesis from S001, S028-S030.
- Sliding-window monotone precondition and "prefix sums do not work for range min/max" are our reasoning (labelled "ours"), not quoted from a source.
- Dijkstra and BFS pages (S009) do not cover 0-1 weights beyond a mention, minimax paths are now covered by S038 (RR-002 done).
- S033: only the rule summary and enforcement thresholds were read; thresholds differ between sources (4x vs 3x sizeof(void*)).
- S025 and S026 are C-rated tutorial pages; the technique is standard but there is no A/B source for sign marking.
- LeetCode constraints are not in any source file; the analyst should read the problem pages by hand before writing code questions with N limits.
