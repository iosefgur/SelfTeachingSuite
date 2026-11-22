# Coding Interview (CTCI-based) — 14-day plan (experienced C developer learning modern C++, 60 min/day)

Audience: a developer fluent in C (pointers, manual memory, bit work, the preprocessor) who is
learning modern C++ in a separate course (`topics/cpp-for-c-programmers_collection`). This course
does not re-teach C++ basics; every program is idiomatic **C++20 + STL** and points out the C habit it
replaces only where interviewers care (ownership, UB, `volatile`, signed shifts).

Primary source: *Cracking the Coding Interview*, 6th ed. (S002–S006, S010–S017, S020–S027), with
web/doc sources for patterns and modern C++ facts the book lacks or dates (S018, S028, S030–S049).

**Backbone: the 6-step method (S001), used for every worked problem in every lesson.**

| # | 6-step method (S001) | CTCI flowchart (S005) | What the lesson must show |
|---|---|---|---|
| 1 | Understand | Listen | inputs/outputs/constraints, clarifying questions, "every detail is there for a reason" |
| 2 | Explore examples | Example | one specific, big-enough, non-special example; edge inputs listed |
| 3 | Break down & design | Brute force → Optimize → Walk through | brute force stated first; the named technique (BUD, DIY, simplify & generalize, base case & build, data-structure brainstorm); BCR |
| 4 | Analyze complexity | (throughout) + BCR | time and space of brute force and of the optimized plan, before code |
| 5 | Implement | Implement | complete C++20 program, modular, edge cases at the top |
| 6 | Test, debug, refactor | Test | conceptual test → weird code → hot spots → small cases → special cases (printed by the program) |

## Learning goals
By day 14 the student can:
1. Solve an unseen problem out loud through the 6 steps: clarify, build a good example, state a brute force with its Big O, name and apply an optimization technique, reach (or argue about) the BCR, code it in C++20 and test it (ST01).
2. Derive time and space complexity, including multiple variables, amortized cost and recursion trees, and explain the industry vs academic meaning of Big O (ST02).
3. Pick and justify the right structure — hash map/set, counting array, prefix sums, two pointers, sliding window, linked list, stack/queue/monotonic deque, heap, trie, BST, graph — and implement it with the STL or from scratch (ST03, ST04, ST06–ST09).
4. Run BFS/DFS, topological sort, Dijkstra and union-find on small graphs and explain when each applies (ST09).
5. Write recursive/backtracking solutions and convert overlapping recursion into memoized or tabulated DP, including 2-D tables and space reduction (ST10, ST11).
6. Use binary-search variants and sorting trade-offs (stability, partition schemes, counting sort), and solve interval problems by sorting + sweep or greedy (ST12).
7. Do bit manipulation with unsigned types, masks and C++20 `<bit>` (ST13).
8. Answer classic C/C++ questions with the modern answer (vtables, virtual destructors, copy/move, smart pointers, UB, why `volatile` is not synchronization) and reason about threads: data races, deadlock, lock ordering, `scoped_lock`, condition variables, atomics (ST14, ST15).
9. Test a solution systematically with boundary values and an assert-based driver, and know the GoogleTest shape (ST05).
10. Handle the lighter rounds: a math/logic puzzle, an OOD or system-design sketch (LRU cache, caching, sharding, consistent hashing, CAP, rate limiting), and a STAR behavioral story (ST16–ST18).

## Schedule
10 new-material days (71 %), 1 buffer day, 2 review-exam days, final on day 14.
Each day reserves **~12 min (20 %)** for repetitions chosen by the teacher from `progress.py due`
(due repetitions come before new material). On new-material days: ~38 min lesson (theory, worked
problems, check questions), then ~10 min quiz `Q-L##`.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 The method & Big O | ST01, ST02, ST18 (communication) | Q-L01 |
| 2 | new | L02 Arrays, strings & hash tables | ST03 (+ ST02 amortized, ST01) | Q-L02 |
| 3 | new | L03 Two pointers, sliding window & testing | ST04, ST05 | Q-L03 |
| 4 | new | L04 Linked lists, stacks & queues | ST06, ST07 | Q-L04 |
| 5 | buffer | — repetitions of ST01–ST07; redo failed code checks; 1–2 unlabeled practice problems from L02–L04 | ST01–ST07 | — |
| 6 | new | L05 Trees, BSTs, heaps & tries | ST08 (+ ST01) | Q-L05 |
| 7 | review | — | ST01–ST08 | W1-review |
| 8 | new | L06 Graphs | ST09 (+ ST01) | Q-L06 |
| 9 | new | L07 Recursion, backtracking & DP | ST10, ST11 (+ ST02) | Q-L07 |
| 10 | new | L08 Sorting, searching & bits | ST12, ST13 (+ ST01) | Q-L08 |
| 11 | review | — | ST09–ST13 (+ ST03, ST04, ST07 cumulative, mixed moderate problems) | W2-review |
| 12 | new | L09 C/C++ questions, threads & locks | ST14, ST15 | Q-L09 |
| 13 | new | L10 Math, design & behavioral | ST16, ST17, ST18 | Q-L10 |
| 14 | exam | — | ST01–ST18 (mixed moderate/hard) | final |

Buffer day 5: no new material. The teacher runs `progress.py due`, re-teaches the lowest-accuracy
subtopics (or a remedial `L##R` lesson if one exists), and has the student re-attempt failed code
exercises. If nothing is due, the student solves one "Practice" problem from L02–L04 on a 6-step
worksheet (inputs/outputs/constraints → example → brute force + Big O → technique + BCR → code → tests).

Review days 7 and 11: ~12 min repetitions, then the review exam (~45 min). Day 14: final only
(~55 min; repetitions skipped unless the teacher shortens the final).

## Assessment policy
- **Check questions** (in each lesson, 6–8): formative, hints allowed (score capped at 0.5).
- **Lesson quizzes** `Q-L##` (7–8 questions, ≥ 1 code exercise): end of each lesson day.
- **Reviews**: W1 (day 7, 18 q, ≥ 3 code exercises), W2 (day 11, 18 q, ≥ 3 code exercises incl. ≥ 1 unlabeled mixed problem): weight-proportional.
- **Final** (day 14, 40 q): every subtopic ≥ 2 questions, ≥ 6 code exercises, ≈ 30 % d1 / 50 % d2 / 20 % d3 (12 / 20 / 8), several unlabeled moderate/hard problems.
- **Pass mark 70 %** on every quiz/exam. Mastery and repetition rules: see the `progress-tracking`
  skill (`repetitions_required = ceil(5 × (1 − recent_accuracy))`, due repetitions before new material).
- **Code questions** are compiled and run on submission; the teacher still grades with the rubric. For
  algorithm exercises the rubric includes the complexity: correct output with a worse complexity
  than the one asked for (e.g. O(n²) where O(n) was required) earns at most 0.5.
- **Open "solve it" questions** are graded on the 6 steps: clarifying questions/constraints, example,
  brute force + Big O, optimization with a named technique, correct final complexity, test cases.
- Planned question bank: **215** distinct questions (67 check + 72 quiz + 18 W1 + 18 W2 + 40 final); every subtopic ≥ 8 (see `lesson_specs.md` → *Question totals*).

## Weak areas / flagged subtopics
Research ran 3 rounds; remaining gaps are handled as below. Open, non-blocking requests RR-001…RR-004
are in `research_requests.md`; the course does not wait for them.

| Area | Subtopic | Status | How the course handles it |
|---|---|---|---|
| OOD — no source independent of CTCI | ST17 | **thin** (S016 only; C++ side from S023) | L10 teaches only S016's 4-step approach (ambiguity → core objects → relationships → actions), its points on Singleton/Factory and subclassing-vs-state, and one coded component (LRU cache: S020 + our `std::list`/`unordered_map` mapping). No SOLID / design-pattern trivia questions (RR-001). |
| Math & logic puzzles — puzzle content only in CTCI | ST16 | **thin** (S015 + S038 for logs/expectation, S041 heuristics) | L10 covers primes/sieve/gcd, the probability rules (independence ≠ mutual exclusivity) and the puzzle strategies; puzzles in questions are **original** and short. CTCI's math appendix is not summarized; sums of 1..n and powers of 2 are cited from S004/S038 only. |
| `volatile` for thread-shared variables | ST14, ST15 | **conflict** S023 (CTCI 12.6) vs S045, S028 | Teach the standard rule: `volatile` gives neither atomicity nor ordering; a conflicting unsynchronized access is a data race (UB). Mention MSVC's non-standard `/volatile:ms` as the origin of the myth (S045). Questions test the standard rule; the CTCI claim may appear only as a misconception distractor. |
| "Immediately visible to sibling threads" | ST15 | **conflict** S024 (CTCI 15.1) vs S045, S028 | Teach: visibility requires a happens-before edge (mutex unlock/lock, release/acquire atomics, thread start/join). |
| Quicksort best case & memory | ST02, ST12 | **conflict** S004/S021 vs S037 | L01 mentions only "best/worst/expected depend on the input *and* the implementation"; L08 teaches Lomuto (all-equal → O(n²)), Hoare (O(n log n)), three-way (O(n)); stack O(log n) only when recursing on the smaller side first. |
| Meaning of Big O | ST02 | minor conflict S004 vs S038 | L01 teaches both: academic upper-bound set vs industry "tightest description"; answers are graded in the industry sense unless the question says otherwise. |
| Memoization vs "DP" terminology | ST11 | terminology (S017) | L07 notes CTCI calls both DP; textbooks often reserve DP for bottom-up. Not tested as a definition question. |
| S.A.R. vs STAR | ST18 | compatible (S003 vs S042) | Teach STAR with the S042 time split; S.A.R. folds Task into Situation. |
| CAP "pick 2 of 3" | ST17 | conflict (slogan vs S044/S043) | Teach the partition-time formulation; the slogan is a distractor. |
| Heap direction | ST08, ST09 | translation issue (S013 min-heap vs S018 `priority_queue` max-heap) | Highlighted in L05 and L06 (`std::greater<>`); a favourite distractor. |
| Example size (S001 "start simple" vs S005 "big, non-special") | ST01 | reconciled in S001 | L01: big generic example to *discover* the algorithm; small/edge examples to *test*. |
| Derived algorithms (next greater element via monotonic stack; merge intervals / meeting rooms via sweep; 1-D 0/1 knapsack loop direction) | ST07, ST12, ST11 | not stated on fetched pages | Lessons label them "our derivation from [S032]/[S034]/[S036]". They may be used in **code** exercises (the reference solution verifies the output) but never as factual recall questions. 1-D knapsack is shown, not tested (RR-004). |
| Unsourced facts: open-addressing tombstones, `unordered_map` bucket interface, LIS in O(n log n), `__builtin_ctz(0)` | ST03, ST11, ST13 | [unsourced] | One-sentence mentions marked **[unsourced]**; never tested (RR-002, RR-004). |
| `unique_ptr` recursive destruction depth | ST06, ST14 | only a C-rated source (S047) | Taught as a known pitfall with the iterative-destructor fix; tested as reasoning ("why can this crash?"), no numeric thresholds. |
| Threads gaps: reader-writer locks, producer–consumer queues, thread pools, false sharing | ST15 | not sourced | Not taught beyond a one-line "exists" mention; no questions (RR-003). |
| AVL/red-black, Bellman–Ford, Rabin–Karp | ST08, ST09 | not summarized | Mentioned by name only ("balanced BSTs give O(log n)"; "negative weights need Bellman–Ford", S031); no questions. |
| Interview currency (2015 company processes, offers) | ST18 | dated | Teach evaluation criteria and communication (S002, S005); company-specific details flagged historical; no questions on them. |
| `std::hash` / unordered iteration order | all code | determinism | Never printed in expected output; programs sort before printing or use their own documented hash (see writer conventions in `lesson_specs.md`). |
