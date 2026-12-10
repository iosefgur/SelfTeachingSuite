# Solve LeetCode Problems Step by Step — 14-day plan (basic C++ and STL, 60 min/day)

Audience: you can write C++ functions, loops, `std::vector`, `std::string` and a simple `struct`. No
algorithm course is assumed, and `coding-interview` is **not** a prerequisite.

The course teaches one fixed procedure and applies it to every problem:

1. **Scale filter** — how large is N, and which complexity class fits?
2. **Given resources** — sorted or sortable? narrow value range? may the input be modified?
3. **Contradiction** — which action does brute force repeat, and which container removes the repetition?
4. **Structure** — window, graph, choices, "generate all", or a monotone answer?
5. **Pre-coding check** — overflow, edge cases, needless copies.

Toolchain: C++20, standard headers only, compiled by the Study App's Run button.

## Learning goals
By day 14 the student can:
1. Turn the largest N into a target complexity and reject methods that cannot fit (ST01).
2. Replace an O(N) loop by a formula, O(√N) or O(log N) method when N is huge (ST02).
3. Use sorting, `lower_bound` / `upper_bound`, a hand-written binary search and two pointers (ST03).
4. Choose a frequency vector or `std::bitset` for a narrow value range (ST04).
5. Use an array as its own hash table, and explain when that is not allowed (ST05).
6. Pick and use `unordered_map`, `unordered_set`, `map`, `priority_queue` and `multiset` (ST06, ST07).
7. Find nearest greater/smaller elements with a monotonic stack (ST08).
8. Answer range sum and XOR queries with prefix arrays, and say when prefix arrays do not work (ST09).
9. Write fixed and variable sliding windows, and prove that the window condition is monotone first (ST10).
10. Choose and implement BFS, DFS, Dijkstra, DSU, Kahn's algorithm and three-colour DFS (ST11, ST12).
11. Generate combinations, permutations, partitions and subsets, recursively or by bitmask (ST13, ST14).
12. Write 1-D and 2-D DP, and decide between DP and greedy with a proof or a counter-example (ST15, ST16).
13. Binary-search a monotone answer (ST17) and run the pre-submit checklist on finished code (ST18).

## Schedule
| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01, ST02 | Q-L01 |
| 2 | new | L02 | ST03, ST04 | Q-L02 |
| 3 | new | L03 | ST05 | Q-L03 |
| 4 | new | L04 | ST06, ST07 | Q-L04 |
| 5 | new | L05 | ST08 | Q-L05 |
| 6 | new | L06 | ST09 | Q-L06 |
| 7 | review | — | ST01–ST09 | W1-review |
| 8 | new | L07 | ST10 | Q-L07 |
| 9 | new | L08 | ST11, ST12 | Q-L08 |
| 10 | new | L09 | ST13, ST14 | Q-L09 |
| 11 | new | L10 | ST15, ST16 | Q-L10 |
| 12 | new | L11 | ST17, ST18 | Q-L11 |
| 13 | review | — | ST10–ST18 (+ ST01–ST09 cumulative) | W2-review |
| 14 | exam | — | ST01–ST18 | final |

Split: 11 new days (79 %), 2 review days, 1 exam day. This is above the usual 70 % of new material; the
approved plan accepts it because both review days are full days.

### Day notes
- **New day (60 min):** due repetitions first (about 10), lesson (about 28), check questions (10–12), quiz (10).
  Exact minutes per lesson are in `lesson_specs.md`.
- **Day 9 is the densest** (six graph methods): repetitions are cut to 6 min and the rest moves to day 10 or 13.
- **Day 7:** repetitions 12 min, W1 (12 questions) 38 min, going over mistakes 10 min.
- **Day 13:** repetitions 10 min, W2 (14 mixed questions without method labels) 40 min, mistakes 10 min.
- **Day 14:** final, 36 questions, about 60 min; no repetitions.
- **Optional practice** at the end of a lesson (submitting on leetcode.com, extra programs) is outside the
  60 minutes, ungraded, and never needed for an exam.

## LeetCode problems
The course uses 50 different LeetCode problems: 5 easy, 30 medium, 15 hard (10 / 60 / 30 %). Problems are
restated in our own words with a link. Our versions state their own limits ("in our version, N <= ..."); read
the problem page for LeetCode's limits. Some problems are first seen in the review exams and the final.

## Assessment policy
Check questions in every lesson, a quiz per lesson, two reviews, one final; 175 questions in total.
Pass mark 70 %. Mastery rules: see the progress-tracking skill
(`repetitions_required = ceil(5 × (1 − recent_accuracy))`). For open questions, naming the right method without
the reason (which step decided, and why) earns at most 0.5. Code is compiled and run on submission and still
graded by rubric: right output with the wrong complexity class earns at most 0.5.

## Weak areas / flagged subtopics
- **ST05 Array as its own hash table:** only C-rated sources [S025][S026]. Taught by proving the invariant and
  by tested programs, not by citation alone.
- **ST01 limits above 10^6, ST10 window precondition, ST09 "no range min/max":** derived by us from the
  sources; lessons show the reasoning.
- **Single source:** two pointers [S002], prefix sums [S007], DSU [S008], Dijkstra [S009], binary search on the
  answer [S003], const reference [S033] (its "Reason" paragraph was not read).
- **ST04 frequency vector:** no dedicated reference; supported by [S030] and a tested program.
- **Resolved:** `research_requests.md` RR-001 to RR-003 (S036–S039).
- **LeetCode limits and statements** could not be verified (S034); no question depends on them.
