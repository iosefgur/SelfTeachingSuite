# Proposal: "Solve LeetCode Problems Step by Step" course

Status: **built and imported 2026-12-10** (39 sources, 175 questions, 50 LeetCode problems). Date: 2026-12-10. Proposed slug: `leetcode-algorithm`.
Input: `library/SolveEffectively/proposal2.md` (the user's own outline; `library/` is git-ignored).

## 1. What the outline gives
A fixed 5-step procedure for choosing a method, in C++:

| Step | Question | Leads to |
|---|---|---|
| 1. Scale filter | How large is N? | the complexity class that fits |
| 2. Input resources | Sorted or sortable? Narrow value range? May the input be modified? | binary search / two pointers; frequency vector / bitset; the array as its own hash table |
| 3. Contradiction | Which action does brute force repeat? | a "mediator": hash map, heap / multiset, monotonic stack, prefix sums |
| 4. Structure | Which pattern is it? | sliding window, BFS / DFS / DSU / topological sort, DP, backtracking, binary search on the answer |
| 5. Pre-coding check | Overflow, edge cases, copies? | a bug checklist before Submit |

## 2. Overlap with `coding-interview`
Days 15–30 of that course already teach choosing a method, organised by the 10 principles of the first `proposal.md`.

| Outline item | In `coding-interview` today |
|---|---|
| N → complexity table | Covered (L11) |
| Sorted input, binary search on the answer | Covered (L13) |
| Hash map, heap | Covered (L12, L14) |
| BFS / DFS / DSU / topological sort, DP, backtracking | Covered (L06, L07, L15, L16, L18) |
| Frequency vector for a narrow range | Technique covered (L02) |
| Prefix sums | Partly (L02, L14); range XOR only as an exercise |
| Monotonic stack | Technique in L04; one mention in L11, no selection practice |
| Sliding window | Technique in L03; barely used in days 15–30 |
| `std::multiset`, `std::bitset` as choices | Passing mentions only |
| **Array as its own hash table (sign marking)** | **Missing** |
| **"Find the repeated action, then pick the mediator"** | BUD is taught (L01), but not as a lookup procedure |
| **One procedure applied to every problem** | Different: the 6-line proposal card |

The techniques are mostly not new. The new value is the **procedure**, plus Steps 2 and 3.
`coding-interview` is already at the 30-day maximum, so this cannot be added to it.

## 3. Corrections needed before teaching it
**Lost characters.** The file contains literal `?` where ≤ and exponents were, so the limits in Step 1 are unreadable (`N ? 10?` appears three times with different meanings). Proposed values, to be confirmed:

| N up to | Target |
|---|---|
| 10–11 | O(N!) |
| 20 | O(2^N · N) |
| 400 | O(N³) (missing from the outline) |
| ~5 000 | O(N²) |
| 10⁵–5·10⁵ | O(N log N) |
| ~5·10⁶ | O(N) |
| 10⁹ and more | O(√N) up to ~10¹⁴, O(log N), or a formula |

**Rules that are wrong or too broad as written:**
1. **O(N!) at N = 20 does not fit:** 20! ≈ 2.4·10¹⁸. Only 2^N fits there.
2. **Sliding window needs a monotone condition.** "Subarray with sum K" with negative numbers breaks it; use prefix sums + hash map.
3. **Min/max is not always DP.** The outline has no greedy branch; interval selection is the standard counter-example.
4. **BFS covers unweighted paths only.** Add Dijkstra for non-negative weights.
5. **DSU detects cycles in undirected graphs only.** Directed graphs need DFS colours or Kahn's algorithm.
6. **Prefix sums assume no updates** between queries, and don't work for range min/max.
7. **Sign marking** needs values that map to indices (e.g. 1..n) and permission to modify the input.
8. **`std::bitset`** stores presence, not counts.
9. **`std::unordered_map`** is O(1) on average, O(n) in the worst case.
10. **`multiset::erase(value)`** removes every equal element; erase by iterator to remove one.
11. **Const references:** LeetCode fixes the signature of the main function, so this applies to your own helpers.

**Not in the outline:** linked lists, tries, tree problems, interval problems. They stay in `coding-interview`.

## 4. Approved course: 14 days × 60 min, 11 lessons
| Day | Type | Content |
|---|---|---|
| 1 | new | L01 The 5 steps; scale filter (incl. O(log N), O(√N) and formulas) |
| 2 | new | L02 What is given: sorting, binary search, `lower_bound` / `upper_bound`, two pointers, frequency vector, `bitset` |
| 3 | new | L03 The array as its own hash table |
| 4 | new | L04 Repeated lookup or min/max: hash map/set, `std::map`, heap, multiset |
| 5 | new | L05 Nearest greater/smaller: monotonic stack |
| 6 | new | L06 Range queries: prefix sums and XOR |
| 7 | review | W1 |
| 8 | new | L07 Sliding window, and when it fails |
| 9 | new | L08 Connections: BFS, DFS, DSU, topological sort, Dijkstra |
| 10 | new | L09 Backtracking and bitmasks: combinations, permutations, partitions |
| 11 | new | L10 DP (1-D, 2-D) or greedy? |
| 12 | new | L11 Binary search on the answer; pre-submit check; full runs of all 5 steps |
| 13 | review | W2, mixed unlabeled problems |
| 14 | exam | Final |

**Problems:** real LeetCode problems, by number and link, restated in our own words: **10% easy, 60% medium, 30% hard** over the distinct problems of the whole course.

**C++ implementations:** every method named in the outline or added by section 3 gets at least one complete, runnable C++20 implementation in a lesson and one code question. `plan/lesson_specs.md` holds the method → lesson → question matrix.

**Every lesson:** short theory, implementation of each method, LeetCode problems solved through the 5 steps, one trap where the obvious rule fails, then practice.

## 5. Sources
- **Reuse** from `coding-interview`: S056 (limits), S032 (monotonic stack), S033 (two pointers, window), S051 (binary search on the answer), S057 (greedy vs. DP), S058 (prefix sums, topological sort), S030–S031 (DSU, BFS, Dijkstra).
- **S059** maps 108 LeetCode problems, but by the 10 principles. It needs regrouping by step, and more problems for sign marking, monotonic stack, prefix sums and sliding window. Its LeetCode metadata is unverified.
- **New research:** sign marking, `multiset` / `bitset` facts, integer overflow rules.
- The `keineahnung2345` repo has no license (checked 2026-12-08): link only, never copy.

## 6. Decisions (user, 2026-12-10)
1. Separate course.
2. LeetCode problems: 10% easy, 60% medium, 30% hard.
3. The outline is taught with the corrections of section 3.
4. 14 days.
5. C++ implementations for all methods mentioned.

Assumed, not stated by the user: the limits table in section 3, 60 min per day, and a starting level of basic C++ and STL.
