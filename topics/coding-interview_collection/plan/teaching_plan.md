# Coding Interview (CTCI-based) — 30-day plan: 14-day core + 16-day decision-principles extension (experienced C developer learning modern C++, 60 min/day)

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
| 15 | new | L11 Signals, constraints & the decision table | ST19 (+ ST01, ST02) | Q-L11 |
| 16 | new | L12 Top-K: heap, selection or sort? | ST20 (+ ST19) | Q-L12 |
| 17 | new | L13 Sorted input & monotone predicates | ST21 (+ ST19) | Q-L13 |
| 18 | new | L14 Beating O(n²): hash, sort or prefix sums? | ST25 (+ ST19) | Q-L14 |
| 19 | review | — | ST19–ST21, ST25 (+ ST03, ST08, ST12 cumulative) | W3-review |
| 20 | new | L15 Combinations: backtracking or BFS? | ST22 (+ ST19) | Q-L15 |
| 21 | new | L16 Trees & graphs: choosing the traversal | ST23 (+ ST19) | Q-L16 |
| 22 | new | L17 Recursion to iteration with an explicit stack | ST24 (+ ST19) | Q-L17 |
| 23 | buffer | — repetitions of ST19–ST25; redo failed code checks; one "which technique?" proposal card per principle P1–P6 from the practice lists | ST19–ST25 | — |
| 24 | new | L18 Optimisation: DP, greedy or a graph algorithm? | ST26 (+ ST19) | Q-L18 |
| 25 | new | L19 String collections: hash map or trie? | ST27 (+ ST19) | Q-L19 |
| 26 | review | — | ST22–ST24, ST26, ST27 (+ ST19) | W4-review |
| 27 | new | L20 Fast & slow pointers | ST28 (+ ST19) | Q-L20 |
| 28 | new | L21 Combining methods & proposing an algorithm | ST29 (all of ST19–ST28) | Q-L21 |
| 29 | buffer | — repetitions (`progress.py due`); timed mock: 3 unseen problems, 15 min each, written proposal + code for one | ST19–ST29 | — |
| 30 | exam | — | ST19–ST29 (decision principles, cumulative; unlabeled problems) | final-2 |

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

## Extension (days 15–30): choosing the right methods — decision principles
Brief: `library/SolveEffectively/proposal.md` — the student must **recognise problem signals, choose a
correct set of methods from the 10 decision principles, and propose an algorithm** with those methods.
The principles and their mapping to practice problems are recorded in S059; method sources per principle:
P1 heap/K → S050, S018 · P2 sorted → S051, S033, S021 · P3 combinations → S052, S017, S046 ·
P4 trees/graphs → S013, S031, S030, S058 · P5 recursion→stack → S053, S012 · P6 O(n²)→hash/sort → S039,
S010, S037, S058 · P7 optimisation → S057, S017, S036, S035 · P8/P9 strings → S054, S013, S039 ·
P10 fast/slow → S055, S011 · limits & constraints → S056, S057, S051.

The core course (days 1–14, L01–L10) already **teaches the techniques** (two pointers L03, runner L04,
heaps/tries L05, graphs L06, backtracking/DP L07, binary search L08). The extension does not re-teach them;
it teaches **selection**: signal → candidate methods → reject with a constraint or counter-example →
algorithm outline → complexity → tests. Every lesson's worked problems compare at least two candidate
methods on the same input, and every lesson ends with the *proposal card*:

| # | Proposal card (Steps 1–4 of S001, condensed) |
|---|---|
| 1 | **Signals** — input shape (sorted? linked list? grid/graph? many strings?), output shape (K items, all arrangements, min/max/count, yes/no), constraints (n, extra space, streaming) |
| 2 | **Candidate methods** — the principle(s) the signals point to, as a *set* (e.g. "hash count + size-K heap") |
| 3 | **Rejected alternative** — one plausible method and the constraint or counter-example that rules it out |
| 4 | **Algorithm** — 3–6 numbered steps with the data structures named |
| 5 | **Complexity** — time and space in named variables, checked against the n table (S056) |
| 6 | **Tests** — 2–3 cases including an edge case that would break the rejected alternative |

### Extension learning goals
By day 30 the student can:
11. Read a problem statement and list its signals, then name the principle(s) and method set that fit, using the decision table and the constraint→complexity table (ST19).
12. For each of the 10 principles, state the rule, apply it, and give one situation where it misleads and what to use instead (ST20–ST28).
13. Implement the selection-relevant variants in C++20: size-K heap with the right orientation, `nth_element`/`partial_sort`, predicate binary search and binary search on the answer, backtracking with duplicate skipping, multi-source BFS, DFS topological order with cycle colours, iterative traversals, greedy-vs-DP checks, tries for prefixes, Floyd's three phases (ST20–ST28).
14. Combine two or three methods for an unseen moderate/hard problem, compare valid candidates and present a written proposal in ≤ 10 minutes (ST29).

### Extension pacing
16 days: 11 new-material days (69 %), 2 review-exam days (W3 day 19, W4 day 26), 2 buffer days (23, 29),
the extension's cumulative exam `final-2` on day 30. The core `final` stays on day 14 and is unchanged.
Same daily shape as the core: ~12 min repetitions first (due repetitions from ST01–ST29 come before new
material), ~38 min lesson, ~10 min quiz. Lesson files and per-lesson specs: `lesson_specs.md` →
*Extension (L11–L21)*.

Buffer days 23 and 29: no new material. Day 23 re-teaches the lowest-accuracy subtopics among ST19–ST25
and has the student write one proposal card per principle P1–P6 for practice problems from L11–L17.
Day 29 is a timed mock interview: three original problems from `lesson_specs.md` → *Mock problems*,
15 min each (proposal card), code for one; the teacher grades with the "which technique?" rubric.

**Optional external practice.** Each extension lesson ends with a short list of LeetCode problem numbers
from S059 as *optional* outside practice (link + title only). S059 is rated C: difficulty labels, free
status and slugs are unverified (RR-006), and the reference repository has no licence — link to it, never
copy its code. **No LeetCode statement is copied or paraphrased into our questions**; every lesson,
quiz and exam problem is written in our own words with our own data.

### Extension assessment
- **Check questions** (L11, L21: 7; L12–L20: 6) and **quizzes** (L11, L21: 8; L12–L20: 7, each with one
  interleaved "which technique?" item tagged ST19 whose answer may be a *different* principle).
- **"Which technique?" items** recur in every quiz and exam: an original 2–4 sentence problem; the student
  picks the method set (mcq) or writes the proposal card (explain). Rubric for the explain form: 1 = signals,
  correct method set, a valid rejected alternative with reason, workable outline, correct complexity;
  0.5 = correct method set but missing the rejection/complexity or a flawed outline; 0 = wrong method set
  or no workable algorithm. A correct but suboptimal method set (e.g. full sort where a size-K heap is
  required by a streaming constraint) earns at most 0.5.
- **W3-review** (day 19, 18 q, ≥ 3 code, ≥ 4 which-technique), **W4-review** (day 26, 18 q, ≥ 3 code,
  ≥ 4 which-technique), **final-2** (day 30, 32 q, ≥ 6 code, ≥ 8 which-technique incl. ≥ 4 unlabeled
  moderate/hard problems; every ST19–ST29 ≥ 2 questions; ≈ 30 % d1 / 50 % d2 / 20 % d3).
- Pass mark 70 %; same mastery and repetition rules as the core course.
- Planned extension bank: **215** questions (68 check + 79 quiz + 18 W3 + 18 W4 + 32 final-2); every
  ST19–ST29 ≥ 14 (see `lesson_specs.md` → *Extension question totals*). Course total 430.

### Extension weak areas / flagged items
| Area | Subtopic | Status | How the extension handles it |
|---|---|---|---|
| Principle list and problem catalogue | ST19–ST29 | S059 rated C (RR-006 open) | The ten rules are cited to S059 (which records the brief); every *method* claim cites the A/B method source. S059 problems appear only as optional external links, never as our questions. |
| Rule wording is heuristic ("DP for any max/min", "a trie is the best fit") | ST19, ST26, ST27 | conflict with S057, S054 | Taught as heuristics with counter-examples: greedy/graph algorithms for some optimisation problems (S057, S031, S035); hash set for whole-word lookup (S054). Questions test the limits, not the slogan. |
| Longest common prefix, rolling hash / repeated substrings | ST27 | derived only (RR-005) | LCP by vertical scan / sort-and-compare-ends is labelled "our derivation [S054]" and used only in code exercises. Rolling hash / Rabin–Karp named only, never tested. Fixed-length repeated windows use plain hashing of substrings (S039). |
| Subsets/permutations generation | ST22 | thin (S052 B + S017 + S046) | Skeleton and pruning from S052, examples from S017, library route from S046; no claims beyond those. |
| Weighted interval scheduling, Kahn's algorithm, 2-D prefix sums, manual `make_heap` | ST26, ST23, ST25, ST20 | not fetched | Not taught (weighted intervals named as "needs DP" only, never tested). Topological order uses the DFS finish-order method (S058) or CTCI's build order (S013). |
| Brent's algorithm, Morris traversal | ST28, ST24 | named only in S055, S053 | Mentioned by name; no questions. |
| Wikipedia (B) through summaries | ST22–ST24, ST26–ST28 | reliability B | Facts kept to what the summaries state; numeric claims (e.g. Brent "36 % faster") not tested. |
