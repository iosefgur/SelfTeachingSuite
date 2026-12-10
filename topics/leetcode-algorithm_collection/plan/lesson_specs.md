# Lesson specs: Solve LeetCode Problems Step by Step (leetcode-algorithm)

Writer briefs for lessons L01–L11 and all exam files. Writers load the `curriculum-design` skill and follow its
lesson and exam templates exactly. Schedule and goals: `teaching_plan.md`. Subtopics: `subtopics.json`.
**This file names the exam-reserved problems and answers: teacher-only, never shown to students.**

## 1. Binding rules for every writer
1. **Language level.** Basic C++ and STL, simple English, short sentences. Define each term at first use. Do not
   refer to `coding-interview` as known material.
2. **LeetCode problems.** Restate in our own words, in 2–4 sentences, with the link
   `https://leetcode.com/problems/<slug>/` (slugs: S034). Never copy or closely paraphrase LeetCode's statement,
   examples or editorials, and never use code from a repository. Invent your own sample data.
3. **Limits.** S034's constraints are from memory. Write "in our version, N <= ...". Never write "LeetCode's
   limit is ...".
4. **Only the 50 problems in section 2** may be named, numbered or linked, and each only from its first-use place
   onwards. A lesson writer never mentions an exam-reserved problem. Questions without an `LC` number in section 6
   are our own exercises: do not attach a LeetCode number to them.
5. **The 5-step card.** Every worked LeetCode problem is solved in this shape, then code, then complexity:
   `Step 1 Scale` (N, budget, classes that fit) · `Step 2 Given` (sorted? narrow range? may we modify?) ·
   `Step 3 Contradiction` (the repeated action in brute force → mediator, or "none") · `Step 4 Structure`
   (pattern, or "none needed") · `Step 5 Check` (overflow, edge cases, copies). Mark the step that **decides**
   in bold. All five lines are always present; a step may say "nothing here" in one line.
6. **Code.** Complete programs with `main`, C++20, standard headers only (**no `<bits/stdc++.h>`**), no compiler
   extensions (`__builtin_*`, `__int128`, variable-length arrays), warning-free with MSVC `/std:c++20 /W4`.
   `/W4` complains about signed/unsigned mixes: use `static_cast<int>(v.size())` or `size_t` consistently.
   Include every header you use (`<algorithm>`, `<numeric>`, `<limits>`, `<functional>`, ...). Worked programs
   ≤ 45 lines.
7. **Speed.** The runner compiles with `/Od` (no optimisation) and kills programs after 5 s. Aim for < 1 s: at
   most about 10^7 simple steps. To show that a method is too slow, **count or compute the steps**; never time them.
8. **Deterministic output.** Never print iteration order of `unordered_map` / `unordered_set` (sort first), timings,
   addresses, `capacity()` or bucket counts, or the relative order of equal elements after `std::sort`. For several
   valid answers, print a count or a sorted result. Never execute undefined behaviour: show overflow by computing in
   `long long` and comparing with `std::numeric_limits<int>::max()`.
9. **Citations.** Each factual claim carries `[S###]`. Where a source labels an idea "ours", or this spec says
   **(reason)**, give the argument in the text as well. No source and no argument → `[unsourced]`, not tested, and
   a new entry in `research_requests.md`.
10. **Sign marking and cyclic placement (ST05)** have only C-rated sources [S025][S026]. The lesson must state the
    invariant, prove it in 3–5 sentences, and show a tested program. A citation alone is not enough.
11. **Questions.** Use the IDs, subtopics, types and difficulties of section 6 unchanged. Blocks use the skill's
    `- key: value` fields; mcq options on one line; true-false answers `True` / `False`; short questions have
    `accept` with the spelling variants. Exams: `## Questions` without answers, then `## Answer Key`.
    Code questions always have `language: cpp`, `starter`, `expected`, `solution`. The starter holds `main`, the
    data and the function signature, so the student writes only the core (5–15 lines, about 4 minutes).
12. **Grading code.** The `grading` line names the required complexity: 1 = right output in that class;
    0.5 = right output but a slower class, or one small bug; 0 = otherwise.
13. **Traces.** The data in section 6 was worked out by hand. Verify every numeric answer (yours and ours) with a
    throwaway program before handing back.
14. **Validate.** `python -m apps.studyapp validate --topic leetcode-algorithm --files <your files> --run-code`
    from the project root; fix every PROBLEM and every compiler warning.
15. **Length.** Lesson reading incl. programs ≈ 27–32 min: theory ≤ 1 300 words, in sections of ≤ 5 min, each
    ending in a ▶ pointer to one of the check questions. What does not fit goes to `## Optional practice`, placed
    after `## Summary` and marked ungraded: the lesson's problems to submit on leetcode.com, plus optional programs.
16. **Front matter.** `minutes` = lesson + checks + quiz, and `prerequisites`, from the table in section 4.

## 2. Problem set: exactly 50 distinct problems
**Mix: 5 easy / 30 medium / 15 hard = 10 % / 60 % / 30 %.** Titles, difficulty and free status: S034 (two mirrors).
In S034 but not used here, do not mention: 4, 10, 35, 37, 69, 167, 220, 438, 992, 1442, 1979, 2523.
Use: `worked` = solved with the 5-step card; `impl` = the lesson's implementation program with a three-line card;
`trap` = the trap section; `check` / `quiz` = question item; `optional` = optional practice with program;
`exam` = reserved.

| LC | Title | Diff. | First use | Use | Deciding step → method |
|---|---|---|---|---|---|
| 50 | Pow(x, n) | Medium | L01 | worked | 1 → fast power |
| 204 | Count Primes | Medium | Q-L01-4 | quiz | 1 → sieve |
| 34 | Find First and Last Position of Element in Sorted Array | Medium | L02 | worked | 2 → lower_bound / upper_bound |
| 15 | 3Sum | Medium | L02 | worked | 2 → sort + two pointers |
| 242 | Valid Anagram | Easy | L02-Q4 | check | 2 → frequency vector |
| 36 | Valid Sudoku | Medium | Q-L02-4 | quiz | 2 → bitset |
| 448 | Find All Numbers Disappeared in an Array | Easy | L03 | worked | 2 → sign marking |
| 41 | First Missing Positive | Hard | L03 | worked | 2 → cyclic placement |
| 287 | Find the Duplicate Number | Medium | L03 | trap | 2 → modification forbidden: Floyd |
| 442 | Find All Duplicates in an Array | Medium | L03-Q2 | check | 2 → sign marking |
| 1 | Two Sum | Easy | L04 | worked | 3 → unordered_map |
| 215 | Kth Largest Element in an Array | Medium | L04 | worked | 3 → min-heap of size K |
| 729 | My Calendar I | Medium | L04-Q2 | check | 3 → map, neighbours |
| 295 | Find Median from Data Stream | Hard | L04 | optional | 3 → two heaps |
| 496 | Next Greater Element I | Easy | L05 | worked | 3 → monotonic stack |
| 84 | Largest Rectangle in Histogram | Hard | L05 | worked | 3 → monotonic stack |
| 739 | Daily Temperatures | Medium | L05-Q2 | check | 3 → monotonic stack |
| 303 | Range Sum Query - Immutable | Easy | L06 | worked | 3 → prefix sums |
| 560 | Subarray Sum Equals K | Medium | L06 | worked | 3 → prefix sums + unordered_map |
| 3 | Longest Substring Without Repeating Characters | Medium | L07 | worked | 4 → sliding window |
| 76 | Minimum Window Substring | Hard | L07 | worked | 4 → sliding window + counts |
| 862 | Shortest Subarray with Sum at Least K | Hard | L07 | trap | 4 → window fails; prefix + deque (program optional) |
| 209 | Minimum Size Subarray Sum | Medium | L07-Q2 | check | 4 → sliding window |
| 239 | Sliding Window Maximum | Hard | Q-L07-1 | quiz | 3+4 → monotonic deque |
| 200 | Number of Islands | Medium | L08 | worked | 4 → DFS / BFS |
| 207 | Course Schedule | Medium | L08 | impl | 4 → Kahn |
| 743 | Network Delay Time | Medium | L08 | worked | 4 → Dijkstra |
| 684 | Redundant Connection | Medium | L08-Q5 | check | 4 → DSU |
| 802 | Find Eventual Safe States | Medium | Q-L08-4 | quiz | 4 → three-colour DFS |
| 77 | Combinations | Medium | L09 | impl | 4 → backtracking |
| 46 | Permutations | Medium | L09 | impl | 4 → backtracking / next_permutation |
| 78 | Subsets | Medium | L09 | worked | 1+4 → bitmask or recursion |
| 51 | N-Queens | Hard | L09 | worked | 4 → backtracking + bitmasks |
| 131 | Palindrome Partitioning | Medium | Q-L09-1 | quiz | 4 → partitions |
| 198 | House Robber | Medium | L10 | worked | 4 → 1-D DP |
| 1143 | Longest Common Subsequence | Medium | L10 | worked | 4 → 2-D DP |
| 435 | Non-overlapping Intervals | Medium | L10 | worked | 4 → greedy |
| 322 | Coin Change | Medium | L10 | trap | 4 → greedy fails, 1-D DP |
| 875 | Koko Eating Bananas | Medium | L11 | worked | 4 → binary search on the answer |
| 410 | Split Array Largest Sum | Hard | L11 | worked | 4 → binary search on the answer |
| 1922 | Count Good Numbers | Medium | W1-Q2 | exam | 1 → fast power mod p |
| 42 | Trapping Rain Water | Hard | W1-Q4 | exam | 3 → two pointers (or stack, or prefix maxima) |
| 1310 | XOR Queries of a Subarray | Medium | W1-Q11 | exam | 3 → prefix XOR |
| 480 | Sliding Window Median | Hard | W2-Q2 | exam | 3 → multiset |
| 127 | Word Ladder | Hard | W2-Q5 | exam | 4 → BFS |
| 55 | Jump Game | Medium | W2-Q10 | exam | 4 → greedy |
| 312 | Burst Balloons | Hard | F-Q23 | exam | 1+4 → interval DP |
| 847 | Shortest Path Visiting All Nodes | Hard | F-Q29 | exam | 1+4 → BFS over (node, mask) |
| 778 | Swim in Rising Water | Hard | F-Q34 | exam | 4 → binary search + BFS, DSU, or minimax Dijkstra |
| 878 | Nth Magical Number | Hard | F-Q36 | exam | 1+4 → binary search on the answer + lcm |

Ten problems (1922, 42, 1310, 480, 127, 55, 312, 847, 778, 878) are exam-reserved and unseen before their exam.

## 3. Method matrix
Every method of the outline (`library/SolveEffectively/proposal2.md`) and of the corrections in the proposal,
section 3. `P#` = complete runnable C++20 program in that lesson (section 5). Bold = the main code question.

| Method | Origin | Lesson, program | Code question(s) |
|---|---|---|---|
| Nested loops O(N^2) when N is small enough | outline 1 | L01 P1 | **L01-Q3** |
| Formula, O(1) | outline 1 | L01 P4 | **Q-L01-5** |
| Trial division O(sqrt N) | sec. 3 | L01 P3 | **L01-Q4** |
| Sieve of Eratosthenes | sec. 3 | L01 P3 | **Q-L01-4** |
| gcd / lcm (Euclid, `std::gcd`) | sec. 3 | L01 P4 | **Q-L01-5**, F-Q36 |
| Fast power O(log N), modular | outline 1, sec. 3 | L01 P2 | **W1-Q2** |
| `std::sort` with comparator | outline 1, 2 | L02 P1, P3 | **L02-Q2**, Q-L02-2 |
| `std::lower_bound` / `std::upper_bound` | outline 2 | L02 P1 | **L02-Q2** |
| Binary search, hand-written half-open | outline 1, 2 | L02 P2 | **W1-Q3**, L11-Q2 |
| Two pointers from both ends | outline 1, 2 | L02 P3 | **Q-L02-2** |
| Frequency vector | outline 2 | L02 P4 | **L02-Q4** |
| `std::bitset` | outline 2 | L02 P5 | **Q-L02-4** |
| In-place sign marking | outline 2 | L03 P1 | **L03-Q2** |
| Cyclic placement | sec. 3 (rule 7) | L03 P2 | **Q-L03-2** |
| `std::unordered_map` | outline 3 | L04 P1 | **Q-L04-1**, Q-L06-2 |
| `std::unordered_set` | outline 3 | L04 P2 | **Q-L04-1** |
| `std::map` (ordered keys, neighbours) | outline 3 | L04 P2 | **L04-Q2** |
| `std::priority_queue` (heap) | outline 1, 3 | L04 P3 | **Q-L04-3** |
| `std::multiset`, erase one copy | outline 3, sec. 3 | L04 P4 | **L04-Q4** |
| Monotonic stack | outline 3 | L05 P1, P2 | **L05-Q2**, Q-L05-1 |
| Prefix sums (`long long`) | outline 3 | L06 P1, P3 | **Q-L06-1**, Q-L06-2 |
| Prefix XOR | outline 3 | L06 P2 | **L06-Q2**, W1-Q11 |
| Sliding window | outline 4 | L07 P1, P2 | **L07-Q2**, Q-L07-2, W2-Q3 |
| Monotonic deque (window min/max) | outline 3+4 | L07 P3 | **Q-L07-1** |
| BFS (`std::queue`) | outline 4 | L08 P1 | **L08-Q2** |
| DFS | outline 4 | L08 P1, P4 | **F-Q15**, Q-L08-4 |
| DSU / union-find | outline 4 | L08 P2 | **L08-Q5** |
| Topological sort (Kahn) | outline 4 | L08 P3 | **W2-Q6** |
| DFS with three colours | sec. 3 | L08 P4 | **Q-L08-4** |
| Dijkstra | sec. 3 | L08 P5 | **Q-L08-1** |
| Backtracking: combinations | outline 1, 4 | L09 P1 | **L09-Q1** |
| Backtracking: permutations | outline 1, 4 | L09 P2 | **Q-L09-2** |
| Backtracking: partitions | outline 4 | L09 P3 | **Q-L09-1** |
| Bitmask enumeration O(2^N · N) | outline 1 | L09 P4 | **L09-Q4** |
| DP 1-D | outline 4 | L10 P1, P4 | **L10-Q2**, W2-Q9 |
| DP 2-D | outline 1 | L10 P2 | **Q-L10-1**, F-Q18 |
| Greedy | sec. 3 | L10 P3 | **L10-Q5**, W2-Q10 |
| Binary search on the answer | outline 4 | L11 P1, P2 | **L11-Q2**, Q-L11-1, F-Q36 |
| Overflow check (`long long`, `1LL * a * b`) | outline 5 | L11 P3 | **L11-Q4**, F-Q35 |
| Edge-case check (empty, one, all equal) | outline 5 | L11 P3 | **L11-Q4**, F-Q35 |
| Const-reference check | outline 5 | L11 P4 | **Q-L11-3** |

Floyd's cycle finding (L03 P3) is an extra for the trap of LC 287. It has a runnable program and a trace question
(Q-L03-5) but no code question; it is not a method of the outline.

### Corrections of the outline: where each is taught and tested
| # | Correction | Lesson | Tested by |
|---|---|---|---|
| 1 | N! does not fit at N = 20; only 2^N · N does | L01 | Q-L01-1, W2-Q7 |
| 2 | Sliding window needs a monotone condition | L07 trap | L07-Q1, L07-Q3, W2-Q4, F-Q28 |
| 3 | Min/max is not always DP: greedy | L10 | Q-L10-4, W2-Q11 |
| 4 | BFS only for unweighted paths; Dijkstra for weights >= 0 | L08 trap | L08-Q1, Q-L08-2 |
| 5 | DSU finds cycles in undirected graphs only | L08 trap | L08-Q4 |
| 6 | Prefix sums: no updates, no range min/max | L06 trap | L06-Q3, Q-L06-3, F-Q22 |
| 7 | Sign marking: values map to indices, and modifying is allowed | L03 | L03-Q1, Q-L03-1, W1-Q6 |
| 8 | `bitset` stores presence, not counts | L02 | L02-Q5, F-Q31 |
| 9 | `unordered_map`: O(1) average, O(n) worst case | L04 | Q-L04-2 |
| 10 | `multiset::erase(value)` removes all equal elements | L04 trap | L04-Q4, Q-L04-4, W1-Q8 |
| 11 | Const references: your own helpers; LeetCode fixes the main signature | L11 | F-Q10, Q-L11-3 |

## 4. Files and time budget (60 min per day)
| Lesson | File | Day | Subtopics | Prereq. | Repeat | Lesson | Checks | Quiz | `minutes` |
|---|---|---|---|---|---|---|---|---|---|
| L01 | `L01-five-steps-and-scale-filter.md` | 1 | ST01, ST02 | [] | 12 | 27 | 11 | 10 | 48 |
| L02 | `L02-sorted-or-narrow-input.md` | 2 | ST03, ST04 | [L01] | 10 | 29 | 10 | 11 | 50 |
| L03 | `L03-array-as-hash-table.md` | 3 | ST05 | [L02] | 12 | 29 | 9 | 10 | 48 |
| L04 | `L04-repeated-lookup-min-max.md` | 4 | ST06, ST07 | [L02] | 12 | 27 | 11 | 10 | 48 |
| L05 | `L05-monotonic-stack.md` | 5 | ST08 | [L01, L04] | 12 | 29 | 9 | 10 | 48 |
| L06 | `L06-prefix-sums-and-xor.md` | 6 | ST09 | [L04] | 12 | 27 | 9 | 12 | 48 |
| L07 | `L07-sliding-window.md` | 8 | ST10 | [L05, L06] | 12 | 27 | 9 | 12 | 48 |
| L08 | `L08-graphs.md` | 9 | ST11, ST12 | [L04] | 6 | 32 | 11 | 11 | 54 |
| L09 | `L09-backtracking-and-bitmasks.md` | 10 | ST13, ST14 | [L01] | 8 | 30 | 11 | 11 | 52 |
| L10 | `L10-dp-or-greedy.md` | 11 | ST15, ST16 | [L02, L09] | 10 | 30 | 11 | 9 | 50 |
| L11 | `L11-answer-search-and-final-check.md` | 12 | ST17, ST18 | [L02, L10] | 10 | 29 | 10 | 11 | 50 |

On day 1 nothing is due yet: the 12 minutes are for trying the Run button and as a buffer.
Exam files: `exams/Q-L01.md` … `Q-L11.md` (written by the lesson's writer), `W1-review.md`, `W2-review.md`, `final.md`.

## 5. Lesson briefs

### L01 — The 5 steps and the scale filter
- **Objectives:** recite the 5 steps; map N to a complexity class; estimate steps from N; replace an O(N) loop by a
  formula, an O(√N) or an O(log N) method.
- **Theory ST01:** the 5 steps on one page, with the question each step asks. Budget: about 10^8 simple steps per
  second [S001]. The limits table, as a rule of thumb and not a law [S001]: N ≤ 10–11 → N!; 20 → 2^N · N;
  400 → N³; 5 000 → N² (S001 says 7 500; we use a cautious value); 10^5 to 5·10^5 → N log N; 5·10^6 → N; about
  10^14 → √N; beyond → log N or a formula. The √N row is ours **(reason:** √(10^14) = 10^7 steps). A small N does
  not prove that a slow solution is intended [S001]. Ordered containers and heaps hide a log factor [S001].
- **Theory ST02:** trial division stops at √N, `i * i` in `long long`; sieve O(N log log N), start at i·i [S030].
  Euclid O(log min(a,b)), lcm as `a / gcd * b` [S029]. Fast power: one squaring per bit of the exponent; reduce after
  every product [S028]. Formula: count multiples with `N / a + N / b - N / lcm` **(reason:** inclusion–exclusion).
- **Programs:** P1 pair counting by nested loops, with computed step counts N(N−1)/2 for N = 2 000 and 10^5. P2 fast
  power: integer version mod p, and `double` version for LC 50. P3 `is_prime` plus a sieve up to 100. P4 `std::gcd`,
  lcm, multiples formula checked against a loop for small N.
- **Worked (5-step card):** LC 50. Step 1 decides. Step 5: widen n to `long long` before negating, because −INT_MIN
  overflows [S028][S031].
- **Trap:** "N ≤ 20, so try all orders." 20! ≈ 2.4·10^18 does not fit; 2^20 · 20 ≈ 2·10^7 does [S001].
- **Misconceptions:** the table is a law; small N means exponential; taking the modulus only at the end.
- **Optional:** submit LC 50.

### L02 — What is given: sorted input or a narrow value range
- **Objectives:** use `sort`, `lower_bound`, `upper_bound`; write a half-open binary search; run two pointers and say
  why a move is safe; choose between frequency vector, bitset and map.
- **Theory ST03:** `std::sort`: O(N log N), not stable, strict comparator (`<`, never `<=`) [S004]. `lower_bound` =
  first ≥ key; `upper_bound` = first > key; the range must be sorted; their difference counts equal values [S003].
  Half-open search `[lo, hi)`, `hi = n`, `mid = lo + (hi - lo) / 2`, invariant [S003]. Two pointers from both ends:
  each move discards one value for good, O(N) after sorting [S002].
- **Theory ST04:** value → index, `freq[c - 'a']`, offset for negative values **(reason, tested program)**.
  `bitset<N>`: N known at compile time, presence only, `set` / `test` / `count` [S024]. Range up to about 10^6: vector;
  up to 10^9: hash map or sort **(reason:** memory = range × 4 bytes).
- **Programs:** P1 LC 34 with `lower_bound` / `upper_bound` on sorted data, plus a comparator sort of pairs. P2
  hand-written `lower_bound`, compared with the library for every key. P3 LC 15: sort + two pointers, skip duplicates.
  P4 letter counts in a `vector<int>(26)`. P5 `bitset` for seen digits 1–9.
- **Worked (card):** LC 34, LC 15 (Step 2 decides in both; for LC 15 Step 1 allows N²). Keep the LC 15 card short.
- **Trap:** "sortable" means without losing the answer. If the answer is an original index, sorting loses it: sort
  (value, index) pairs, or wait for L04 [S004].
- **Misconceptions:** `<=` comparator; a search with `hi = n - 1` can still return position n; bitset as a counter.
- **Optional:** submit LC 34, 15, 242, 36.

### L03 — The array as its own hash table
- **Objectives:** state the two preconditions; mark by sign; place by swapping; prove both loops; pick another method
  when modification is forbidden.
- **Theory ST05:** preconditions: values in 1..n (or filtered into it) map to index v−1, and the input may be modified
  [S026][S025]. **Sign marking, prove it:** after k values are read, slot v−1 is negative exactly when v is among
  them; magnitudes never change, so `abs` recovers every value; a slot is negated only if positive, so duplicates do
  no harm. 0 cannot carry a sign. Undo with one `abs` pass. **Cyclic placement, prove it:** each swap puts at least one
  value into its final slot, so there are at most n swaps in total; stop if the target slot already holds the same
  value, or duplicates loop forever [S026]. The first missing positive lies in 1..n+1 [S026]. Extra space O(1), output
  not counted.
- **Programs:** P1 LC 448 by sign marking, printing the array after each mark. P2 LC 41 by cyclic placement (test
  `a[i] >= 1 && a[i] <= n`; store the target index in a variable before swapping). P3 LC 287 by Floyd [S027].
- **Worked (card):** LC 448, LC 41 (Step 2 decides in both).
- **Trap:** LC 287: values are in 1..n, but the input must not be modified and extra space is O(1). Sign marking and
  sorting both break the rule. Floyd works on i → a[i] because the repeated value is the entrance of the cycle [S027].
- **Misconceptions:** forgetting `abs`; testing only `a[i] != i + 1` in the swap loop; using it with values to 10^9.
- **Optional:** submit LC 448, 442, 41, 287.

### L04 — Repeated lookup, or a changing minimum/maximum
- **Objectives:** name the repeated action of a brute force; pick the container; use `find` / `contains` safely;
  orient a heap; remove one copy from a multiset.
- **Theory ST06:** Step 3 as a table: repeated action → mediator. `unordered_map` / `unordered_set`: O(1) average, O(n)
  worst case [S020][S022]; `operator[]` inserts missing keys; `contains` and `find` do not [S021]. `map`: O(log n),
  sorted keys, member `lower_bound` gives neighbours [S020][S003]. A small key range → back to the frequency vector.
- **Theory ST07:** `priority_queue` = max-heap by default; `greater<int>` gives a min-heap; top O(1), push/pop
  O(log n); no erase in the middle [S020]. K largest → min-heap of size K [S020]. `multiset`: `*begin()` is the minimum,
  `*prev(end())` the maximum; `erase(value)` removes all equal elements, `erase(find(value))` one [S023].
- **Programs:** P1 LC 1. P2 `unordered_set` duplicate check + `map` with `lower_bound` and `prev` for nearest keys
  (guard `begin()` and `end()`). P3 LC 215. P4 multiset under add/remove, printing min and max.
- **Worked (card):** LC 1, LC 215 (Step 3 decides in both).
- **Trap:** `ms.erase(x)` when one copy must go: show the wrong and the right result side by side. Second, short: a
  hash map cannot answer "nearest key".
- **Misconceptions:** `priority_queue` is a min-heap; `m[k]` in a condition is only a read; hash lookups are always O(1).
- **Optional:** LC 295 with two heaps (program + short card); submit LC 1, 215, 729.

### L05 — Nearest greater or smaller: monotonic stack
- **Objectives:** recognise the signal; write the stack loop with indices; explain O(N); choose `>` or `>=`; compute
  widths.
- **Theory ST08:** the problem and the stack method: pop entries that can never be an answer again, read the top, push
  [S006]. Each element is pushed once and popped at most once → O(N) [S006]. Two ways to answer: on push (nearest
  earlier) and on pop (nearest later). Four variants: greater/smaller × left/right, as one table. Store indices when
  you need distances. Equal values: `>` or `>=` decides who pops whom; show both.
- **Programs:** P1 LC 496: stack over the larger array, result per value in an `unordered_map`. P2 LC 84: increasing
  stack, sentinel height 0, width after pop = `i - top - 1`, or `i` if the stack is empty **(reason:** the bar extends
  to just after the nearest smaller bar on the left); area in `long long`.
- **Worked (card):** LC 496, LC 84 (Step 3 decides). Trace LC 84 in a table.
- **Trap:** maximum of a **moving window**. A stack drops from one end only and cannot expire old elements; L07 uses a
  deque [S005]. Also: "is there *any* smaller element before?" needs only a running minimum.
- **Misconceptions:** nested `while` means O(N²); storing values only; popping with the wrong comparison.
- **Optional:** submit LC 496, 739, 84.

### L06 — Range queries: prefix sums and XOR
- **Objectives:** build `pref[n+1]`; answer queries in O(1); count subarrays with sum K; say when prefix arrays fail.
- **Theory ST09:** `pref[0] = 0`, `pref[k] = pref[k-1] + a[k-1]`, sum of a[L..R] = `pref[R+1] - pref[L]`; O(N + Q)
  instead of O(N·Q) [S007]. XOR works because x ^ x = 0 [S007]. Use `long long`: 10^5 values of 10^9 give 10^14.
  Counting subarrays with sum K: count earlier prefixes equal to `p - K`, map seeded with {0: 1} [S007] **(reason:**
  a subarray sum is the difference of two prefixes). Works with negative numbers. Longest subarray with sum K: store
  the **first** index of each prefix.
- **Programs:** P1 LC 303 as a small class. P2 prefix XOR with several queries, checked against a loop. P3 LC 560.
- **Worked (card):** LC 303, LC 560 (Step 3 decides).
- **Trap:** range minimum has no inverse, so `pref` cannot answer it: show two arrays with the same prefix minima and
  different range minima. An update between queries makes O(N) prefix entries stale [S007].
- **Misconceptions:** off-by-one between 0- and 1-based; forgetting {0: 1}; `int` prefix.
- **Optional:** submit LC 303, 560.

### L07 — Sliding window, and when it fails
- **Objectives:** check the monotone condition first; write "longest" and "shortest" windows; keep a window min/max in
  a deque; switch to prefix sums when the condition breaks.
- **Theory ST10:** both ends only move right, so O(N) [S002]. Precondition **(reason,** from the monotonicity argument
  in [S002]**)**: for "longest valid", every sub-window of a valid window is valid; for "shortest valid", every larger
  window around a valid one is valid. "Sum ≤ t" or "sum ≥ t" needs non-negative values. Two templates: longest (shrink
  while invalid) and shortest (shrink while valid). Fixed size: add one, drop one. Monotonic deque for window min/max,
  O(N) total [S005].
- **Programs:** P1 LC 3 with a last-seen array of 128. P2 LC 76 with need counts and a `missing` counter. P3 window
  **minimum** with a deque of indices (own data, so that Q-L07-1 stays new).
- **Worked (card):** LC 3, LC 76 (Step 4 decides; Step 2 supplies the count vector).
- **Trap:** LC 862, and recall LC 560: with negative numbers, a longer window can have a smaller sum. Run the
  positive-only window on a 3–5 element array and show the wrong answer. Name the fix (prefix sums + map or deque).
- **Misconceptions:** moving `left` backwards in the last-seen version; presence instead of multiplicity in LC 76.
- **Optional:** full LC 862 program with prefix sums and deque; submit LC 3, 76, 209, 239.

### L08 — Connections: BFS, DFS, DSU, topological sort, Dijkstra
- **Objectives:** turn a grid or a pair list into a graph; choose the method from a table; write all six.
- **Theory ST11:** adjacency list; grid cells as vertices. BFS: the first visit uses the fewest edges, O(n + m); mark
  when pushing [S009][S034]. DFS: O(n + m), start from every unvisited vertex [S010]. Dijkstra: weights ≥ 0, min-heap
  of (distance, vertex), skip stale entries, O(m log n); infinity + w must not overflow [S009].
- **Theory ST12:** DSU with path compression and union by size, nearly O(1) amortised [S008]. Kahn: queue of
  in-degree 0; output shorter than n ⇔ cycle [S011]. Colours: an edge to a gray vertex = cycle, to a black one not [S010].
- **Choice table (the core of the lesson):** fewest steps → BFS; weights ≥ 0 → Dijkstra; components → DFS/BFS/DSU;
  edges arriving one by one → DSU; order → Kahn; directed cycle → Kahn or colours; undirected cycle → DSU or DFS with
  parent.
- **Programs (short comments instead of long text):** P1 LC 200: BFS and DFS flood fill in one program, plus `dist` for
  a shortest grid path. P2 DSU struct on own data. P3 LC 207 by Kahn. P4 three-colour cycle test on two small graphs.
  P5 LC 743.
- **Worked (card):** LC 200, LC 743. LC 207: three-line card only.
- **Trap:** BFS on weighted edges: 3 vertices where the one-edge path costs more than the two-edge path. DSU on the
  directed diamond 0→1, 0→2, 1→3, 2→3 reports a false cycle.
- **Misconceptions:** `visited` alone finds directed cycles; isolated vertices can be ignored in Kahn.
- **Optional:** submit LC 200, 207, 684, 743, 802; DFS with an explicit stack.

### L09 — Backtracking and bitmasks
- **Objectives:** write choose–recurse–undo; avoid duplicates with a start index; enumerate subsets by mask; estimate
  the output size first.
- **Theory ST13:** build step by step, reject early, undo on return [S017]. Sizes: subsets 2^n, permutations n!,
  combinations C(n,k) [S017]; cuts of a word 2^(n−1) **(reason:** each gap is cut or not). Combinations: start index.
  Permutations: `used[]`, or `sort` + `next_permutation` [S018]. Partitions: choose the next cut position. Pass the
  path by reference; copy it only at a leaf.
- **Theory ST14:** subset = integer; item i is in iff `(mask >> i) & 1`; cost 2^n · n [S019]. `std::popcount` needs an
  unsigned type [S018]. `1 << i` with i ≥ 31 needs `1LL` [S019]; shifting by the width or more is undefined [S031].
  Submask loop `for (s = m; s; s = (s - 1) & m)`; total over all masks 3^n [S019].
- **Programs:** P1 LC 77. P2 LC 46 with `used[]` and with `next_permutation`. P3 all ways to cut a word into pieces.
  P4 LC 78 by mask, and a submask loop. P5 LC 51 with three bitmasks (count of solutions and one board).
- **Worked (card):** LC 78 (Steps 1 and 4), LC 51 (Step 4). LC 77 and LC 46: three-line cards.
- **Trap:** "How many subsets have sum S?" with N = 100: it looks like "generate all", but only the **count** is asked.
  2^100 does not fit, so use DP (next lesson). Generate only when the output itself is the list.
- **Misconceptions:** forgetting to undo; no start index; `s >= 0` in a signed submask loop never ends [S019].
- **Optional:** submit LC 77, 46, 78, 51, 131.

### L10 — DP or greedy?
- **Objectives:** define state, transition, base case and order; fill 1-D and 2-D tables; test a greedy rule with a
  counter-example; give an exchange argument.
- **Theory ST15:** optimal substructure + overlapping subproblems [S013]. Five-line recipe: state, transition, base,
  order, answer. Pull form; infinity for minimisation, never `INT_MAX + 1` [S016]. "Number of ways" = add instead of
  min/max **(reason:** the last step splits the ways into separate groups). 2-D: prefix pairs; LCS rules [S015].
  0/1 knapsack: in the 1-D table go through weights downwards [S015].
- **Theory ST16:** greedy needs a proof; exchange argument [S013]. Earliest finish for intervals; weighted intervals
  break it → DP [S014]. Test: can I prove that the local choice is safe? Then greedy. Otherwise look for a small
  counter-example, then DP [S013].
- **Programs:** P1 LC 198 with a table, then two variables. P2 LC 1143 with the table printed. P3 LC 435. P4 LC 322:
  greedy and DP side by side on coins {1, 3, 4}, amount 6 (3 coins against 2) [S013].
- **Worked (card):** LC 198, LC 1143, LC 435 (Step 4 decides in all).
- **Trap:** LC 322: "take the largest coin first" is plausible and wrong. Min/max alone does not mean DP, and a choice
  that looks local does not mean greedy.
- **Misconceptions:** sorting intervals by start or by length [S014]; subsequence = substring [S015].
- **Optional:** submit LC 198, 1143, 435, 322; LCS with two rows.

### L11 — Binary search on the answer; the pre-submit check
- **Objectives:** recognise a monotone answer; choose bounds and write the check function; run the Step 5 checklist;
  solve a problem through all 5 steps without help.
- **Theory ST17:** `ok(X)` is false…false true…true; keep lo and hi around the switch; cost = log(range) × check
  [S003]. Minimise: first true. Maximise: last true, mid rounded up **(reason:** otherwise the loop can stall at
  lo = mid). Bounds: LC 410 lo = largest element, hi = total. Ceiling division `(p + x - 1) / x`.
- **Theory ST18, the checklist:** (1) sums and products beyond about 2·10^9: signed overflow is undefined [S031]; widen
  **before** the operation, `1LL * a * b`. (2) `size()` is unsigned: `size() - 1` on an empty vector is huge [S032];
  division truncates toward zero, `%` takes the sign of the dividend [S031]. (3) Empty, one element, all equal.
  (4) Helpers take `const std::vector<int>&` [S033]; LeetCode fixes the signature of the main function, so this applies
  to your own helpers. (5) The unreachable / not-found value is returned.
- **Programs:** P1 LC 875. P2 LC 410 as a **full 5-step run** written as a dialogue ("what do I ask now?"). P3
  checklist demo: limits from `numeric_limits`, safe product, safe loop on an empty vector. P4 a copy-counting struct
  passed by value and by const reference through a recursive helper.
- **Worked (card):** LC 875, LC 410 (Step 4 decides; Step 5 matters).
- **Trap:** the answer is not monotone ("exactly K", or a check that is true, false, true): binary search returns
  something, but not the answer. Argue monotonicity in one sentence before coding.
- **Summary** must include the whole 5-step procedure on one page, with the corrected rules.
- **Optional:** submit LC 875, 410; redo any earlier problem with an empty 5-step card.

## 6. Question specs (binding IDs, subtopics, types, difficulties)
`LC n` = the question uses that problem. Answers in brackets are for the writer.

### L01 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L01-Q1 | ST01 | mcq | 1 | N ≤ 2·10^5: slowest class that still fits [O(N log N)]; distractors N², N³, 2^N |
| L01-Q2 | ST01 | short | 2 | Steps of O(2^N · N) at N = 20, in millions, rounded [21; accept 20, 20.97, 21 million] |
| L01-Q3 | ST01 | exercise | 2 | N ≤ 2 000: count pairs i < j with (a[i] + a[j]) divisible by 7, by nested loops; first print the step count N(N−1)/2 |
| L01-Q4 | ST02 | exercise | 2 | `is_prime(long long)` by trial division; test 1, 2, 49, 999999937, 1000000000039 (√ ≈ 10^6) |
| L01-Q5 | ST02 | short | 1 | Loop iterations of fast power for exponent 10^9 [30 bits → 30] |
| L01-Q6 | ST02 | explain | 2 | N = 10^15: why does any loop over 1..N fail, and which kinds of method remain? [log N, formula; √N ≈ 3·10^7 also fits] |

### Q-L01
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L01-1 | ST01 | mcq | 1 | N = 20: which plan fits? [all subsets with O(N) work each]; distractor: all orders, 20! |
| Q-L01-2 | ST01 | true-false | 1 | "A small N proves that an exponential solution is intended." [False] |
| Q-L01-3 | ST01 | explain | 2 | Own task, N ≤ 10^5, brute force = double loop: write Steps 1–3 and the class you need |
| Q-L01-4 | ST02 | exercise | 2 | LC 204: count primes below n with a sieve; n = 2, 30, 200000 |
| Q-L01-5 | ST02 | exercise | 2 | Count numbers in 1..N divisible by a or b, N up to 10^18, with `std::gcd` and the formula; a, b small enough that the lcm stays far below the 64-bit limit |

### L02 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L02-Q1 | ST03 | short | 1 | {1, 3, 3, 5, 8}: index of `lower_bound` for 4 [3] |
| L02-Q2 | ST03 | exercise | 2 | Unsorted vector, several queries [lo, hi]: sort once, count with `upper_bound` − `lower_bound` |
| L02-Q3 | ST03 | mcq | 2 | Sorted pair search, sum too small: why may the left value be dropped for good? |
| L02-Q4 | ST04 | exercise | 1 | LC 242: compare two words with one `vector<int>(26)` |
| L02-Q5 | ST04 | mcq | 1 | Which task can `bitset` not do? [how often each value occurs] |
| L02-Q6 | ST04 | explain | 2 | N ≤ 10^5, values up to 10^9: why no frequency vector, and two alternatives |

### Q-L02
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L02-1 | ST03 | mcq | 2 | What is wrong with a `sort` comparator that returns `a <= b`? |
| Q-L02-2 | ST03 | exercise | 2 | Sort, then count pairs with sum ≤ limit using two pointers (add `right - left` per step) |
| Q-L02-3 | ST03 | short | 2 | Lower-bound loop `while (lo < hi)` started with lo = 0, hi = n − 1 = 2 on {2, 4, 6}, key 7: which index is returned? [2, but 3 is right] |
| Q-L02-4 | ST04 | exercise | 2 | LC 36: `bitset<9>` per row, column and box; box index (r/3)*3 + c/3; one valid and one invalid board |
| Q-L02-5 | ST04 | true-false | 1 | "The N in `std::bitset<N>` can be read from input." [False] |

### L03 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L03-Q1 | ST05 | mcq | 1 | Which situation allows sign marking? [values 1..n and modification allowed] |
| L03-Q2 | ST05 | exercise | 2 | LC 442: values that occur twice, sorted output, O(1) extra space |
| L03-Q3 | ST05 | short | 2 | [3, 1, 3, 4] after all marks [-3 1 -3 -4; accept comma variants] |
| L03-Q4 | ST05 | explain | 3 | Why does the sign of slot v−1 say exactly whether v was read, even with duplicates? |

### Q-L03
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L03-1 | ST05 | mcq | 1 | The array may contain 0: what breaks? [0 cannot carry a sign, and it maps to index −1] |
| Q-L03-2 | ST05 | exercise | 3 | Cyclic placement: print the array after placing, then the **two** smallest missing positives; data with duplicates, a negative and a large value |
| Q-L03-3 | ST05 | true-false | 1 | "`while (a[i] != i + 1) swap(...)` always ends if all values are in 1..n." [False: duplicates] |
| Q-L03-4 | ST05 | explain | 2 | The caller still needs the original array: two ways out, with their cost [undo with abs; bitset or hash set, O(n) space; copy] |
| Q-L03-5 | ST05 | short | 2 | Floyd on i → a[i] for [3, 1, 5, 2, 2, 4], start at index 0: which value is the cycle entrance? [2] |

### L04 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L04-Q1 | ST06 | mcq | 1 | What does `if (m[k] > 0)` do when k is missing? [inserts k with 0] |
| L04-Q2 | ST06 | exercise | 2 | LC 729: `bool book(int s, int e)` with `std::map` and `lower_bound`; half-open intervals |
| L04-Q3 | ST06 | short | 1 | Container for "have I seen this value?", no order needed, O(1) average [std::unordered_set; accept unordered_set] |
| L04-Q4 | ST07 | exercise | 2 | Repair: a log of add/remove operations must print max − min after each; the starter uses `erase(value)` with duplicates (never leave the set empty) |
| L04-Q5 | ST07 | mcq | 1 | K largest of a stream: which heap and why? [min-heap of size K] |
| L04-Q6 | ST07 | explain | 2 | Compare sorting once, heap and multiset for "current minimum" under insert and arbitrary delete |

### Q-L04
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L04-1 | ST06 | exercise | 2 | Count distinct values with `unordered_set`; find the highest frequency with `unordered_map`; print both numbers only |
| Q-L04-2 | ST06 | true-false | 1 | "A lookup in `unordered_map` is O(1) in every case." [False: worst case O(n)] |
| Q-L04-3 | ST07 | exercise | 2 | K **smallest** of a stream with a max-heap of size K; print the K-th smallest after each value once K values arrived |
| Q-L04-4 | ST07 | mcq | 2 | {5, 5, 5, 7}, `ms.erase(5)`: size afterwards? [1]; distractors 3, 4, 0 |
| Q-L04-5 | ST07 | short | 2 | Min-heap: push 7, 2, 9; pop; push 4. `top()`? [4] |

### L05 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L05-Q1 | ST08 | mcq | 1 | Which request is the signal? [for each element, the first later element that is larger] |
| L05-Q2 | ST08 | exercise | 2 | LC 739: waiting days, stack of indices |
| L05-Q3 | ST08 | short | 2 | Next greater, scan 5, 3, 4, 2: stack bottom to top after 2 is pushed [5 4 2] |
| L05-Q4 | ST08 | explain | 2 | Why is a `while` inside a `for` still O(N) here? |

### Q-L05
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L05-1 | ST08 | exercise | 2 | Index of the nearest strictly smaller element on the left, or −1; data with equal values |
| Q-L05-2 | ST08 | mcq | 2 | Equal values and "strictly smaller": pop on `>` or on `>=`? Effect of the wrong choice |
| Q-L05-3 | ST08 | short | 2 | Histogram heights [2, 4, 5, 1]: at index 3 the bar of height 4 is popped. Its width? [2] |
| Q-L05-4 | ST08 | true-false | 1 | "If distances are asked, a stack of values alone is enough." [False] |
| Q-L05-5 | ST08 | explain | 3 | Maximum of a moving window: why is a plain monotonic stack not enough, and what must the structure be able to do? |

### L06 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L06-Q1 | ST09 | short | 1 | pref = [0, 4, 2, 9, 10]: sum of a[1..3], 0-based [6] |
| L06-Q2 | ST09 | exercise | 2 | Prefix XOR: own array, 4 queries [L, R] |
| L06-Q3 | ST09 | mcq | 2 | Which query can a prefix array not answer? [minimum of a[L..R]] |
| L06-Q4 | ST09 | explain | 2 | Counting subarrays with sum K: why start with {0: 1}? Show what is missed otherwise |

### Q-L06
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L06-1 | ST09 | exercise | 2 | Range sums with values near 10^9: `long long` prefix, several queries whose sums exceed 2^31 |
| Q-L06-2 | ST09 | exercise | 3 | Length of the longest subarray with sum exactly K, negatives allowed: first index of each prefix in an `unordered_map` |
| Q-L06-3 | ST09 | true-false | 1 | "After a[i] changes, only pref[i+1] must be recomputed." [False] |
| Q-L06-4 | ST09 | short | 2 | Prefix XOR [0, 5, 1, 7, 3]: XOR of a[1..3] [6] |
| Q-L06-5 | ST09 | mcq | 2 | N = 10^5, absolute values ≤ 10^9: smallest safe type for pref, and why [long long, 10^14] |

### W1-review (day 7, 12 questions)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| W1-Q1 | ST01 | mcq | 1 | N ≤ 400: slowest class that fits [O(N³)] |
| W1-Q2 | ST02 | exercise | 2 | LC 1922: 5^ceil(n/2) · 4^floor(n/2) mod 10^9+7 with fast power, n up to 10^15; state the digit rule in our words |
| W1-Q3 | ST03 | exercise | 2 | Repair a hand-written lower bound (the starter has `hi = n - 1`) so that absent, smaller and larger keys work |
| W1-Q4 | ST03 | explain | 3 | LC 42: Steps 1–4, then the two-pointer rule and why moving the lower side is safe |
| W1-Q5 | ST04 | short | 1 | Values −50..50 in a vector of size 101: index of value 7 [57] |
| W1-Q6 | ST05 | explain | 2 | Three short scenarios: is sign marking allowed? One reason each [read-only input; values to 10^9; 1..n and modifiable] |
| W1-Q7 | ST06 | mcq | 2 | Bookings by start time, need the next booking after t: container? [map] |
| W1-Q8 | ST07 | short | 2 | multiset {4, 4, 6, 9}: `erase(find(4))`, `erase(9)`; remaining elements [4 6] |
| W1-Q9 | ST08 | mcq | 2 | Four tasks: which one needs a monotonic stack rather than a running minimum, heap or sort? |
| W1-Q10 | ST08 | short | 2 | Waiting days for [20, 22, 21, 19, 23] [1 3 2 1 0] |
| W1-Q11 | ST09 | exercise | 2 | LC 1310: answer all XOR queries in O(N + Q) |
| W1-Q12 | ST09 | explain | 3 | Own task: count subarrays with a given **XOR** value. Brute force, repeated action, mediator, cost; then: what changes if values are updated between queries? |

### L07 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L07-Q1 | ST10 | mcq | 1 | Which task has a monotone window condition? [sum ≤ t with non-negative values]; distractors with negatives, "exactly" |
| L07-Q2 | ST10 | exercise | 2 | LC 209: shortest window with sum ≥ target, all positive; 0 if none |
| L07-Q3 | ST10 | explain | 2 | Give an array with a negative number where the window for "sum = K" misses the answer; name the right method |
| L07-Q4 | ST10 | short | 2 | Longest run without a repeated letter in `pqrpsqt` [5] |

### Q-L07
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L07-1 | ST10 | exercise | 3 | LC 239: window maximum with a deque of indices; the starter has the loop, the student writes expire / pop / push |
| Q-L07-2 | ST10 | exercise | 2 | Longest substring with at most 2 letters `x` |
| Q-L07-3 | ST10 | mcq | 1 | Why is the two-index window O(N) although it has an inner `while`? |
| Q-L07-4 | ST10 | true-false | 2 | "For `sum <= t`, the window still works if some values are 0." [True: non-negative is enough] |
| Q-L07-5 | ST10 | explain | 2 | Last-seen version: why `left = max(left, last + 1)`? Give a string where `left = last + 1` fails |

### L08 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L08-Q1 | ST11 | mcq | 1 | Roads with different lengths ≥ 0, shortest route: method? [Dijkstra]; distractor BFS |
| L08-Q2 | ST11 | exercise | 2 | BFS: fewest steps from S to T in a small grid with walls, −1 if unreachable; two grids |
| L08-Q3 | ST11 | short | 2 | Directed: A→B 4, A→C 1, C→B 2, B→D 5. Distance A to D [8] |
| L08-Q4 | ST12 | mcq | 1 | Which tool does **not** detect a cycle in a directed graph? [DSU] |
| L08-Q5 | ST12 | exercise | 2 | LC 684: print the edge that closes the cycle, with DSU |
| L08-Q6 | ST12 | explain | 2 | Three colours: why does an edge to a black vertex not mean a cycle? Small example |

### Q-L08
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L08-1 | ST11 | exercise | 2 | Dijkstra with a min-heap and stale check on an own graph; print all distances, −1 if unreachable |
| Q-L08-2 | ST11 | true-false | 1 | "Dijkstra is correct with negative edges as long as there is no negative cycle." [False] |
| Q-L08-3 | ST11 | mcq | 2 | BFS: why mark a vertex when it is pushed, not when it is popped? |
| Q-L08-4 | ST12 | exercise | 2 | LC 802: safe vertices in increasing order, three-colour DFS with memo |
| Q-L08-5 | ST12 | short | 2 | Kahn, vertices 0..5, edges 0→1, 1→2, 2→3, 3→1, 0→4: how many vertices are output? [3] |

### L09 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L09-Q1 | ST13 | exercise | 2 | All combinations of k numbers from 1..n whose sum is S, in lexicographic order |
| L09-Q2 | ST13 | mcq | 1 | Combinations without a start index: what goes wrong? [the same set in several orders] |
| L09-Q3 | ST13 | short | 1 | Number of 3-element combinations of 6 items [20] |
| L09-Q4 | ST14 | exercise | 2 | N ≤ 16 weights: smallest difference between two groups, by masks |
| L09-Q5 | ST14 | short | 1 | Items a, b, c, d, e = bits 0..4: which are in mask 22? [b c e] |
| L09-Q6 | ST14 | explain | 2 | Masks or recursion: when is each better? Why is `1 << i` dangerous for large i? |

### Q-L09
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L09-1 | ST13 | exercise | 3 | LC 131: cut a word into palindromes, shorter first piece first; `const std::string&` |
| Q-L09-2 | ST13 | exercise | 2 | Count permutations of 1..n where neighbours differ by more than 1, backtracking with `used[]`; n = 4, 5, 6 |
| Q-L09-3 | ST13 | mcq | 1 | Code without the undo line: what is printed or lost? |
| Q-L09-4 | ST14 | mcq | 2 | Signed submask loop with condition `s >= 0`: what happens after s = 0? [(−1) & m = m, never ends] |
| Q-L09-5 | ST14 | short | 2 | n = 4: total number of (mask, submask) pairs, empty ones included [81] |

### L10 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L10-Q1 | ST15 | short | 1 | Best sum without two neighbours in [3, 2, 7, 10] [13] |
| L10-Q2 | ST15 | exercise | 2 | 1-D DP: cheapest way along stones with steps of 1 or 2, cost = height difference [S016] |
| L10-Q3 | ST15 | explain | 2 | Fewest single-letter inserts, deletes or substitutions between two words: state, transition, base case, order, answer cell [S015] |
| L10-Q4 | ST16 | mcq | 1 | Which coin set breaks "largest coin first" for amount 10? [{1, 5, 8}: 8+1+1 against 5+5]; others {1, 5, 10}, {1, 2, 5}, {1, 10} |
| L10-Q5 | ST16 | exercise | 2 | Largest number of non-overlapping talks by earliest finish; print the count and the chosen talks (distinct end times) |
| L10-Q6 | ST16 | explain | 3 | Exchange argument: why is the talk that ends first always a safe choice? |

### Q-L10
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L10-1 | ST15 | exercise | 2 | 0/1 knapsack with a 2-D table |
| Q-L10-2 | ST15 | mcq | 2 | 1-D 0/1 knapsack, weights in increasing order: effect? [an item is used several times] |
| Q-L10-3 | ST15 | short | 2 | Longest common subsequence of `ABCB` and `BDCB`: length [3] |
| Q-L10-4 | ST16 | mcq | 1 | "The task asks for a maximum." What follows? [nothing yet: check for a provable greedy, then DP] |
| Q-L10-5 | ST16 | explain | 2 | Talks now have values: counter-example to earliest finish, and the DP idea [S014] |

### L11 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L11-Q1 | ST17 | mcq | 1 | Which of four questions has a monotone answer? |
| L11-Q2 | ST17 | exercise | 2 | Machines with fixed times per item: least time to make M items (hand-written search, `long long`) |
| L11-Q3 | ST17 | short | 2 | LC 875 on piles [6, 11, 4]: smallest sensible upper bound for the speed [11] |
| L11-Q4 | ST18 | exercise | 2 | Repair a function that sums products of neighbours: `int` overflow and `size() - 1` on an empty vector; tests: empty, one element, large values |
| L11-Q5 | ST18 | short | 2 | Values of `-7 / 2` and `-7 % 2` in C++ [-3 -1] |
| L11-Q6 | ST18 | mcq | 1 | Where must the widening go? [`1LL * a * b`]; distractor `(long long)(a * b)` |

### Q-L11
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L11-1 | ST17 | exercise | 3 | Maximise: place k posts on given positions so that the smallest gap is as large as possible (last true, mid rounded up) |
| Q-L11-2 | ST17 | true-false | 1 | "If ok(3) is true, ok(5) false and ok(8) true, binary search still always finds the smallest valid value." [False] |
| Q-L11-3 | ST18 | exercise | 2 | A recursive helper takes a copy-counting struct by value; change the parameters so that the program prints `copies=0` |
| Q-L11-4 | ST18 | explain | 2 | Given a short "second largest value" function: results for empty, one element, all equal; what should change? |
| Q-L11-5 | ST18 | mcq | 2 | `int i = -1; if (i < v.size())` with a non-empty v: result and reason [false: −1 becomes a huge unsigned value] |

### W2-review (day 13, 14 questions; no method names in the question text)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| W2-Q1 | ST06 | mcq | 1 | Own task whose repeated action is "seen this before?": mediator? |
| W2-Q2 | ST07 | explain | 3 | LC 480: Steps 1–3; container; how the leaving element is removed with duplicates; overflow in the average |
| W2-Q3 | ST10 | exercise | 2 | Longest subarray of non-negative values with sum ≤ t |
| W2-Q4 | ST10 | mcq | 2 | Four subarray tasks: for which does the window fail? [sum exactly K with negatives] |
| W2-Q5 | ST11 | explain | 2 | LC 127: vertices, edges, algorithm, cost; why no weights are needed |
| W2-Q6 | ST12 | exercise | 2 | Tasks with dependencies: print the order that always takes the smallest free task (min-heap instead of queue), or `impossible`; two inputs |
| W2-Q7 | ST13 | mcq | 2 | All orders of N items: largest N that fits the budget? [about 10–11]; distractors 15, 20, 25 |
| W2-Q8 | ST14 | short | 2 | How many of the masks 0..31 have exactly two bits set? [10] |
| W2-Q9 | ST15 | exercise | 2 | Number of ways to climb n steps with steps of 1, 2 or 3; `long long` |
| W2-Q10 | ST16 | exercise | 2 | LC 55: reach the last index, O(N); three arrays, one with length 1 |
| W2-Q11 | ST16 | true-false | 1 | "Every minimum or maximum task needs dynamic programming." [False] |
| W2-Q12 | ST17 | short | 2 | Answer lies in 1..10^9: about how many checks does the search need? [30; accept 29, 30, 31] |
| W2-Q13 | ST18 | mcq | 1 | a = b = 100000 as `int`: which line is safe? |
| W2-Q14 | ST18 | explain | 2 | Review a 12-line function: find three bugs (overflow, empty input, vector passed by value) |

### final (day 14, 36 questions, 2 per subtopic, about 60 min)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| F-Q1 | ST01 | mcq | 1 | N up to 10^14: slowest class that fits among N log N, N, √N, log N [√N] |
| F-Q2 | ST08 | mcq | 1 | Signal for a monotonic stack among four task descriptions |
| F-Q3 | ST06 | true-false | 1 | "`std::map` keeps its keys sorted, so it can give the next larger key." [True] |
| F-Q4 | ST03 | short | 1 | {2, 4, 4, 4, 9, 12}: `upper_bound` of 4 minus `lower_bound` of 4 [3] |
| F-Q5 | ST10 | mcq | 2 | Shortest window with sum ≥ t: which property of the data is needed, and why? |
| F-Q6 | ST13 | mcq | 1 | What does the undo step restore? |
| F-Q7 | ST05 | mcq | 1 | Why is the value read with `abs` in sign marking? |
| F-Q8 | ST09 | short | 1 | pref = [0, 3, 8, 6, 13]: sum of a[2..3], 0-based [5] |
| F-Q9 | ST12 | mcq | 1 | Friend pairs arrive one by one, "are x and y connected now?": structure? [DSU] |
| F-Q10 | ST18 | true-false | 1 | "Before submitting, change the main function that LeetCode gives you to take const references." [False: the judge fixes it; only your helpers] |
| F-Q11 | ST07 | mcq | 2 | Minimum under insertions **and** deletions of arbitrary values: which container, and why not the other? |
| F-Q12 | ST16 | mcq | 2 | Which evidence is enough to trust a greedy rule? [a proof]; distractors: samples pass, looks natural, is fast |
| F-Q13 | ST02 | short | 2 | Fast power, exponent 100: number of loop iterations [7] |
| F-Q14 | ST04 | mcq | 2 | Counts of 10^5 values in 0..1000: best structure, and why? [frequency vector] |
| F-Q15 | ST11 | exercise | 2 | DFS: sizes of all connected components, printed sorted; includes an isolated vertex |
| F-Q16 | ST17 | true-false | 1 | "Binary search on the answer needs a sorted input array." [False: a monotone check] |
| F-Q17 | ST14 | short | 2 | Number of submasks of 13, the empty one included [8] |
| F-Q18 | ST15 | exercise | 2 | 2-D DP: number of paths through a grid with blocked cells, right and down only |
| F-Q19 | ST01 | short | 2 | O(N³) at N = 300: steps in millions [27] |
| F-Q20 | ST07 | short | 2 | Min-heap kept at size 3, fed with 5, 1, 9, 7, 3, 8: final `top()` [7] |
| F-Q21 | ST03 | mcq | 2 | Pair with a given sum, original indices required: why is plain sorting a problem, and the fix? |
| F-Q22 | ST09 | mcq | 2 | Many range queries with updates in between: what is wrong with a prefix array? |
| F-Q23 | ST15 | explain | 3 | LC 312, N ≤ 300 in our version; the question text gives the hint "think about the balloon that bursts last": class, state, transition, order |
| F-Q24 | ST08 | short | 2 | Next greater values for [3, 1, 2, 5, 4], −1 if none [5 2 5 -1 -1] |
| F-Q25 | ST05 | short | 2 | [2, 3, 2, 4]: after sign marking, which value turns out to be missing? [1; only index 0 is still positive] |
| F-Q26 | ST12 | short | 2 | DSU with 7 vertices 0..6, edges 0-1, 2-3, 1-2, 0-3, 5-6: number of sets [3] |
| F-Q27 | ST06 | short | 2 | map keys 10, 20, 30; `it = m.lower_bound(25)`: key of `prev(it)` [20] |
| F-Q28 | ST10 | explain | 3 | Two similar subarray tasks (positive values / any values): choose a method for each and justify with the monotone condition |
| F-Q29 | ST14 | explain | 3 | LC 847, n ≤ 12 in our version: what is a state, how many states, which traversal, start states |
| F-Q30 | ST02 | mcq | 2 | Is 10^12 + 39 prime? Which method fits: loop to N, loop to √N, sieve to N, one division? [loop to √N] |
| F-Q31 | ST04 | true-false | 1 | "`bitset<26>` is enough to check whether two words use each letter equally often." [False] |
| F-Q32 | ST13 | short | 2 | Ways to cut a word of 5 letters into non-empty consecutive pieces [16] |
| F-Q33 | ST16 | explain | 3 | Own task (neither worked nor in a quiz): propose a greedy rule, then prove it or break it with a counter-example; name the fallback |
| F-Q34 | ST11 | explain | 3 | LC 778: two different valid methods with their costs. Main model answer: binary search on the level + BFS; accept DSU by increasing level, and Dijkstra with cost = maximum (RR-002) |
| F-Q35 | ST18 | exercise | 2 | Repair a 10-line function: product overflow, empty vector, parameter by value |
| F-Q36 | ST17 | exercise | 3 | LC 878: binary search with count x/a + x/b − x/lcm; modulus only at the end; the starter gives the count function's signature |

## 7. Question totals (writers must hit these numbers)
| Subtopic | W | Checks | Quiz | W1 | W2 | Final | Total |
|---|---|---|---|---|---|---|---|
| ST01 | 3 | 3 | 3 | 1 | 0 | 2 | 9 |
| ST02 | 2 | 3 | 2 | 1 | 0 | 2 | 8 |
| ST03 | 3 | 3 | 3 | 2 | 0 | 2 | 10 |
| ST04 | 2 | 3 | 2 | 1 | 0 | 2 | 8 |
| ST05 | 2 | 4 | 5 | 1 | 0 | 2 | 12 |
| ST06 | 3 | 3 | 2 | 1 | 1 | 2 | 9 |
| ST07 | 3 | 3 | 3 | 1 | 1 | 2 | 10 |
| ST08 | 3 | 4 | 5 | 2 | 0 | 2 | 13 |
| ST09 | 3 | 4 | 5 | 2 | 0 | 2 | 13 |
| ST10 | 3 | 4 | 5 | 0 | 2 | 2 | 13 |
| ST11 | 3 | 3 | 3 | 0 | 1 | 2 | 9 |
| ST12 | 3 | 3 | 2 | 0 | 1 | 2 | 8 |
| ST13 | 3 | 3 | 3 | 0 | 1 | 2 | 9 |
| ST14 | 2 | 3 | 2 | 0 | 1 | 2 | 8 |
| ST15 | 3 | 3 | 3 | 0 | 1 | 2 | 9 |
| ST16 | 3 | 3 | 2 | 0 | 2 | 2 | 9 |
| ST17 | 3 | 3 | 2 | 0 | 1 | 2 | 8 |
| ST18 | 3 | 3 | 3 | 0 | 2 | 2 | 10 |
| **Total** | | **58** | **55** | **12** | **14** | **36** | **175** |

Types: 47 mcq (27 %), 14 true-false, 38 short, 28 explain, 48 code exercises.

Subtopics at exactly 8 have no slack: a dropped item must be replaced.

## 8. Work packages for parallel writers
| Package | Files |
|---|---|
| A | L01, L02 + Q-L01, Q-L02 |
| B | L03, L04 + Q-L03, Q-L04 |
| C | L05, L06, L07 + Q-L05, Q-L06, Q-L07 |
| D | L08, L09 + Q-L08, Q-L09 |
| E | L10, L11 + Q-L10, Q-L11 |
| F (after A–E) | W1-review, W2-review, final; check that exam data differs from every lesson and quiz |
