# Coding Interview (CTCI-based, C++20 exercises) — Source Index
Updated: 2026-12-11 (gap round: S060-S067 added for RR-001..005, RR-007; earlier: 2026-12-08 decision-principles extension: S050–S059 added from library/SolveEffectively/proposal.md; earlier: 2026-11-21 merged R1–R3, gap round S030–S049)

Audience: an experienced C developer preparing for coding interviews in a 14-day course; exercises are in C++20.
**Primary source:** *Cracking the Coding Interview*, 6th ed. (Gayle Laakmann McDowell, 2015), file `library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi`, read from a Calibre text extract (`sources/_extract/ctci.txt`, read-only). The extract has OCR/format gaps: superscripts lost (e.g. "O(N2)" for O(N²)), many code listings and diagrams truncated or missing, Big O exercise answers VI.1–VI.6 absent, page numbers not recoverable (CTCI files cite part/chapter and extract line ranges). The book's code is Java; C++ mappings marked "(ours)" in the CTCI files are our notes, verified where possible by cppreference sources (S018, S028, S045, S046).
Web sources (S030–S049) fill patterns and topics the book lacks or dates. The partial indexes `sources/_index_R1.md`, `_index_R2.md`, `_index_R3.md` are kept for provenance.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | Problem Solving Algorithm (6-step method), user note + mapping to CTCI | note | B | 1, 2, 15 |
| S002 | CTCI 6e: Introduction, Parts I–IV (interview process, behind the scenes, special situations, before the interview) | book | A | 16, 1, 12, 15 |
| S003 | CTCI 6e: Part V Behavioral Questions | book | A | 16 |
| S004 | CTCI 6e: Part VI Big O | book | A | 2, 8, 9, 1 |
| S005 | CTCI 6e: Part VII Technical Questions | book | A | 1, 2, 3, 6, 7, 8, 9, 12, 13, 15, 16 |
| S006 | CTCI 6e: Part VIII The Offer and Beyond | book | A | 16 |
| S010 | CTCI ch. 1 — Arrays and Strings | book | A | 3, 2, 7, 1, 13 |
| S011 | CTCI ch. 2 — Linked Lists | book | A | 4, 8, 2, 13, 1 |
| S012 | CTCI ch. 3 — Stacks and Queues | book | A | 5, 4, 6, 11, 8 |
| S013 | CTCI ch. 4 — Trees and Graphs | book | A | 6, 8, 5, 3, 2, 1 |
| S014 | CTCI ch. 5 — Bit Manipulation | book | A | 7, 13, 10, 2 |
| S015 | CTCI ch. 6 — Math and Logic Puzzles | book | A | 10, 1, 7, 2 |
| S016 | CTCI ch. 7 — Object-Oriented Design | book | A | 11, 3, 5, 6, 12, 13 |
| S017 | CTCI ch. 8 — Recursion and Dynamic Programming | book | A | 8, 2, 1, 9, 6, 7, 5 |
| S018 | cppreference — Containers library; priority_queue; `<bit>` | docs | A | 3, 4, 5, 6, 7, 13, 2, 14 |
| S020 | CTCI ch. 9 — System Design and Scalability | book | A | 12, 1, 6, 3, 16 |
| S021 | CTCI ch. 10 — Sorting and Searching | book | A | 9, 2, 7, 6, 3, 12 |
| S022 | CTCI ch. 11 — Testing | book | A | 15, 13, 1, 14 |
| S023 | CTCI ch. 12 — C and C++ | book | A | 13, 11, 3, 7, 4, 6, 15 |
| S024 | CTCI ch. 15 — Threads and Locks | book | A | 14, 6, 11, 13 |
| S025 | CTCI ch. 16 — Moderate (catalogue) | book | A | 17, 3, 7, 8, 9, 10, 6, 5, 11, 2, 1 |
| S026 | CTCI ch. 17 — Hard (catalogue) | book | A | 17, 8, 6, 7, 3, 9, 10, 4, 2, 1 |
| S027 | CTCI ch. 13 Java + ch. 14 Databases (transferable ideas) | book | A | 13, 11, 12, 3 |
| S028 | cppreference — Concurrency support library; scoped_lock; condition_variable | docs | A | 14, 13 |
| S030 | cp-algorithms — Disjoint Set Union | web | B | 6, 2, 17 |
| S031 | cp-algorithms — BFS; Dijkstra; Dijkstra on sparse graphs | web | B | 6, 2, 5, 17 |
| S032 | cp-algorithms — Minimum stack / Minimum queue (monotonic deque) | web | B | 5, 3, 2 |
| S033 | USACO Guide — Two Pointers; Sliding Window | web | B | 3, 5, 9, 2, 17 |
| S034 | cp-algorithms — Length of the union of segments (interval sweep) | web | B | 9, 3, 17 |
| S035 | Wikipedia — Interval scheduling | web | B | 9, 8, 17 |
| S036 | Wikipedia — Edit distance; LCS; Knapsack problem | web | B | 8, 2, 3, 17 |
| S037 | Wikipedia — Sorting algorithm; Heapsort; Counting sort; Quicksort | web | B | 9, 2, 6 |
| S038 | Open Data Structures (C++ ed., Morin) — §1.3, §1.5, §5.1 | book | A | 2, 3, 10 |
| S039 | Wikipedia — Hash table | web | B | 3, 2, 13 |
| S040 | Cornell CS 3110 (2009) — Lecture 20: Amortized Analysis | web | B | 2, 3 |
| S041 | Pólya's *How to Solve It* via UKY MA 310 page + Wikipedia | web | B | 1, 10, 15 |
| S042 | Northwestern Career Advancement — Behavioral Interviewing & the STAR Approach | web | B | 16 |
| S043 | The System Design Primer (Donne Martin, GitHub) | web | B | 12, 1, 3, 16 |
| S044 | Wikipedia — Consistent hashing; CAP theorem; Token bucket | web | B | 12, 3 |
| S045 | cppreference — std::memory_order; std::atomic | docs | A | 14, 13 |
| S046 | cppreference — next_permutation; countr_zero; popcount; has_single_bit (verification) | docs | A | 13, 8, 7, 9 |
| S047 | gcc mailing list (2015) — Segmentation fault with unique_ptr (recursive destruction) | web | C | 13, 4, 8 |
| S048 | GoogleTest Primer (official docs) | docs | A | 15, 13 |
| S049 | Wikipedia — Boundary-value analysis | web | B | 15, 1 |
| S050 | cppreference nth_element, partial_sort + Wikipedia Selection algorithm (top-K) | docs | A | 3, 6, 9, 18 |
| S051 | cp-algorithms Binary Search + cppreference lower_bound (search on the answer) | web | B | 9, 2, 3, 19, 28 |
| S052 | Wikipedia — Backtracking | web | B | 8, 20 |
| S053 | Wikipedia — Tree traversal (iterative DFS/BFS sections) | web | B | 6, 5, 8, 22 |
| S054 | Wikipedia Trie + Princeton algs4 Tries | web | B | 6, 3, 25, 26 |
| S055 | Wikipedia — Cycle detection (Floyd, Brent) | web | B | 4, 2, 27 |
| S056 | USACO Guide — Time complexity (n to feasible complexity) | web | B | 2, 1, 28 |
| S057 | Wikipedia — Greedy algorithm; Dynamic programming (limits) | web | B | 8, 1, 24, 28 |
| S058 | USACO prefix sums + cp-algorithms topological sort (EXTENSION) | web | B | 3, 6, 29 |
| S059 | LeetCode decision-principles catalogue (108 problem mappings; repo licence: none) | web | C | 17, 1, 18–27 |
| S060 | JHU-hosted OOSE lecture "Design Principles" (SRP, OCP, composition) + Wikipedia Composition over inheritance | web | B | 11 |
| S061 | OpenDSA (Shaffer) deletion in open addressing + cppreference unordered_map bucket_count/max_load_factor/rehash | docs | A | 3 |
| S062 | cppreference shared_mutex; counting_semaphore; hardware_destructive_interference_size; condition_variable | docs | A | 14 |
| S063 | cp-algorithms knapsack (1-D loop) + Wikipedia LIS O(n log n) + Patience sorting | web | B | 8, 9, 24 |
| S064 | Skiena (Stony Brook) Lecture 15: Backtracking (subsets, permutations, pruning) | web | B | 8, 20 |
| S065 | Rolling hash / Rabin-Karp (cp-algorithms, Wikipedia) + LCP approaches (C, search summary only) | web | B/C | 3, 25 |
| S066 | cppreference make_heap; push_heap; pop_heap | docs | A | 6, 18 |
| S067 | Wu and Chao: eccentricities, diameters, radii (tree diameter lemma) | paper | A | 6, 21 |

IDs S007–S009, S019 and S029 are unused. S060–S067 (2026-12-11) fulfil research requests RR-001–RR-005, RR-007 (see research_requests.md). (Subtopic numbers refer to the Draft subtopics list below.)

## Draft subtopics
1. Problem-solving method
2. Big O / complexity
3. Arrays & strings & hash tables
4. Linked lists
5. Stacks & queues
6. Trees, heaps, tries & graphs
7. Bit manipulation
8. Recursion & dynamic programming
9. Sorting & searching
10. Math & logic puzzles
11. Object-oriented design
12. System design & scalability
13. C/C++ interview questions
14. Threads & locks
15. Testing
16. Interview process, preparation & behavioral
17. Moderate/hard mixed practice

Decision-principles extension (appended 2026-12-08; brief `library/SolveEffectively/proposal.md`; goal: recognise problem signals, choose the method set, propose an algorithm):
18. DP-1 Heap for top/min/max/closest K
19. DP-2 Binary search / two pointers for sorted input (and search on the answer)
20. DP-3 Backtracking or BFS for combinations, permutations, subsets
21. DP-4 BFS/DFS for trees and graphs
22. DP-5 Recursion to iteration with an explicit stack
23. DP-6 Optimise O(n²) array problems with hash map/set or sorting
24. DP-7 Dynamic programming for optimisation (and when greedy suffices)
25. DP-8 Hash map or trie for common substrings/prefixes
26. DP-9 Trie for string collections (autocomplete)
27. DP-10 Fast & slow pointers for linked lists
28. Limits of the heuristics and constraint-to-complexity guidance
29. Extension patterns (prefix sums, topological sort; monotonic stack and interval greedy already in S032/S033/S035)

## Coverage matrix
"Count" = number of sources; "indep." = sources independent of CTCI (needed so a subtopic doesn't rest on one book).

| Subtopic | Sources | Count (indep.) | Examples? | Status (ok / thin / conflict) |
|---|---|---|---|---|
| 1 Problem-solving method | S005, S001, S002, S004, S010, S013, S015, S017, S020, S025, S026, S041, S043, S049 | 14 (4) | yes (S005, S001) | ok — Pólya (S041) is the independent framework |
| 2 Big O / complexity | S004, S005, S001, S010, S011, S013, S014, S017, S021, S025, S026, S018, S038, S040, S030, S031, S032, S033, S036, S037, S039 | 21 (11) | yes (S004, S038, S040) | conflict (minor: industry "tight" Big O vs textbook upper bound — S004 vs S038) |
| 3 Arrays, strings & hash tables | S010, S005, S013, S016, S020, S021, S023, S025, S026, S027, S018, S032, S033, S034, S036, S038, S039, S040, S043, S044 | 20 (10) | yes (S010, S033) | ok — sliding window/two pointers now sourced (S033) |
| 4 Linked lists | S011, S012, S023, S025, S026, S018, S047 | 7 (2) | yes (S011) | ok (independent sources only for the C++ side) |
| 5 Stacks & queues | S012, S013, S016, S017, S025, S026, S018, S031, S032, S033 | 10 (5) | yes (S012, S032) | ok — monotonic stack/deque now sourced (S032, S033) |
| 6 Trees, heaps, tries & graphs | S013, S005, S012, S016, S017, S020, S021, S024, S026, S018, S030, S031, S037 | 13 (4) | yes (S013, S031) | ok — DSU (S030), Dijkstra/BFS (S031), heapify O(n) (S037) added; AVL/red-black, tries beyond CTCI, Bellman–Ford not covered |
| 7 Bit manipulation | S014, S005, S010, S015, S017, S021, S023, S025, S026, S018, S046 | 11 (2) | yes (S014) | ok — `<bit>` unsigned constraint verified (S046) |
| 8 Recursion & dynamic programming | S017, S004, S005, S011, S012, S013, S025, S026, S035, S036, S046, S047 | 12 (4) | yes (S017, S036) | ok — classic 2-D DP added (S036) |
| 9 Sorting & searching | S021, S004, S005, S017, S025, S026, S033, S034, S035, S037, S046 | 11 (5) | yes (S021, S037) | conflict (quicksort best case / memory — resolved by S037) |
| 10 Math & logic puzzles | S015, S014, S025, S026, S038, S041 | 6 (2) | yes (S015) | thin — puzzles themselves only in CTCI; S038 (logs, factorials, expectation) and S041 (heuristics) support the method only |
| 11 Object-oriented design | S016, S012, S023, S024, S025, S027 | 6 (0) | yes (S016) | **thin — CTCI only**; see related C++ sources below for the language side |
| 12 System design & scalability | S020, S002, S005, S016, S021, S027, S043, S044 | 8 (2) | yes (S020) | ok — modern concepts from S043, definitions from S044 |
| 13 C/C++ interview questions | S023, S005, S010, S011, S014, S016, S022, S024, S027, S018, S028, S039, S045, S046, S047, S048 | 16 (7) | yes (S023, S045) | conflict (volatile / visibility — S023, S024 vs S045, S028) |
| 14 Threads & locks | S024, S022, S018, S028, S045 | 5 (3) | yes (S024, S045) | conflict (same as 13); reader-writer locks, thread pools, producer–consumer, false sharing still missing |
| 15 Testing | S022, S001, S002, S005, S023, S041, S048, S049 | 8 (4) | yes (S022, S048, S049) | ok |
| 16 Interview process, preparation & behavioral | S002, S003, S006, S005, S020, S027, S042, S043 | 8 (2) | yes (S003, S042) | ok — currency (2015 processes) still a gap |
| 17 Moderate/hard mixed practice | S025, S026, S030, S031, S033, S034, S035, S036 | 8 (6) | yes (52 catalogued CTCI problems + linked problem lists in S033) | ok |
| 18 DP-1 Heap top-K | S050, S018, S037, S031, S012, S013, S059 | 7 (4) | yes (S050, S059) | ok — `[S050]`; manual `make_heap` pages not fetched |
| 19 DP-2 Sorted input: binary search / two pointers | S051, S021, S033, S059, S005 | 5 (3) | yes (S051, S033) | ok |
| 20 DP-3 Backtracking / BFS for combinations | S052, S017, S046, S013, S059 | 5 (3) | yes (S017, S052) | thin — no second source for subset/permutation generation (USACO URLs 404) |
| 21 DP-4 BFS/DFS trees & graphs | S013, S031, S030, S058, S059 | 5 (3) | yes | ok |
| 22 DP-5 Recursion to explicit stack | S053, S017, S012, S047, S059 | 5 (2) | yes (S053) | ok (Wikipedia B) |
| 23 DP-6 O(n²) to hash/sort | S039, S010, S005, S037, S058, S059 | 6 (4) | yes | ok |
| 24 DP-7 DP for optimisation | S017, S036, S057, S035, S059 | 5 (3) | yes (S036) | ok — limits (greedy) in S057; O(n log n) LIS and 1-D knapsack still RR-004 |
| 25 DP-8 Hash/trie for common substrings | S054, S013, S010, S039, S059 | 5 (3) | partial | thin — longest-common-prefix and repeated-substring/rolling-hash techniques only derived `[unsourced]` (RR-005) |
| 26 DP-9 Trie for string collections | S054, S013, S059 | 3 (2) | yes | ok (algs4 page thin) |
| 27 DP-10 Fast & slow pointers | S055, S011, S059 | 3 (2) | yes (S055, S011) | ok |
| 28 Limits & constraint→complexity | S056, S057, S051, S004, S041 | 5 (4) | yes (S056 table) | ok — heuristics' counter-examples are in S051/S057/S059 ("(limit)" rows) |
| 29 Extension patterns | S058, S032, S033, S034, S035 | 5 (4) | yes | ok — Kahn's algorithm, 2-D prefix sums not fetched |

Every subtopic has ≥ 2 sources. Subtopic 11 has no source independent of CTCI.

## Conflicts
- **`volatile` for shared variables (13, 14):** CTCI 12.6 (S023) recommends `volatile` for variables shared between threads. cppreference (S045: "Standard volatile semantics are not applicable to multi-threaded programming"), S028 and the C++ Core Guidelines CP.8 (C++ collection S001) say it gives neither atomicity nor ordering; a conflicting unsynchronized access is a data race (UB). The myth's origin is MSVC's non-standard default volatile semantics on x86 (S045). **Teach the standard rule.**
- **"Immediately visible" (14):** CTCI 15.1 (S024) says one thread's change is immediately visible to sibling threads. S045/S028: visibility needs a happens-before edge (mutex, release/acquire atomics, thread start/join). **Teach the memory-model statement.**
- **Quicksort best case (2, 9):** S004 gives O(N) for all-equal input, noting that it depends on the implementation. S037: with Lomuto partitioning all-equal input is the *worst* case O(N²); Hoare gives O(N log N); only a three-way partition gives O(N). **Teach the implementation dependence with the three schemes.**
- **Quicksort memory (9):** S021 says O(log n). S037: only when recursing on the smaller side first; naive worst case O(n).
- **Meaning of Big O (2):** S004 uses the industry meaning (≈ tight bound); S038 uses the formal upper-bound set definition. S004 flags this itself; teach both.
- **S.A.R. vs STAR (16):** S003 uses S.A.R. + "Nugget First"; S042 uses STAR (adds Task) with a 15/10/50/25 time split. Compatible; teach STAR and note the equivalence.
- **CAP "pick 2 of 3" (12):** the simplified slogan (as often repeated) is misleading per Brewer 2012 (S044); S043's partition-time wording is the accurate one.
- Minor: the Pólya book date differs between summaries (1945 1st ed. vs 1957 2nd ed. — both correct, S041).

## Verification of C++ claims flagged in R2
| Claim | Result | Source |
|---|---|---|
| `std::next_permutation` gives lexicographic order and handles duplicates (S017) | Confirmed; start from a sorted range; returns false and resets to the first permutation at the end; duplicates → each distinct arrangement once | S046 |
| `<bit>` counting/power-of-two functions require unsigned types (S010, S014, S018) | Confirmed for `countr_zero`, `popcount`, `has_single_bit` (signed args don't compile); other `<bit>` functions not fetched individually | S046 |
| Destroying a long `unique_ptr`-linked list recurses once per node and can overflow the stack (S011) | Confirmed by a backtrace + explanation on the gcc mailing list (C-rated); fix = iterative destructor; no A-rated page found | S047 |

## Gaps remaining
- **OOD (11):** CTCI only. A second source (e.g. a university OOD/design-patterns course page) would satisfy the independence goal; the C++ side is covered by related C++ sources (Core Guidelines classes, virtual functions FAQ).
- **Math & logic puzzles (10):** puzzle content is CTCI only; CTCI's math appendix (Part XI "Advanced Topics": sums, powers of 2, log bases) is not summarized — S038 §1.3 partially covers it.
- **Threads (14):** no source for reader-writer locks (`std::shared_mutex`), producer–consumer queues, thread pools or false sharing.
- **Graphs/trees (6):** AVL/red-black trees, Bellman–Ford and Rabin–Karp (CTCI Advanced Topics) are not summarized; topological sort only via CTCI 4.7 (S013).
- **Unsourced details flagged inside new files:** open-addressing deletion with tombstones (S039; the ODS §5.2 page returned 404), the single-array 0/1 knapsack loop direction (S036), the "next greater element" monotonic-stack application (S032), the merge-intervals / meeting-rooms variants of the sweep (S034), the `std::unordered_map` bucket interface (S039). Lessons must mark these as derived/[unsourced] or a research request should fetch them.
- **`unique_ptr` destruction depth:** only a C-rated source (S047).
- **Testing (15):** TDD, property-based testing and fuzzing not covered; sanitizers are covered in the C++ collection (S018, S025).
- **Interview currency (16):** no source on current (2024–2026) formats such as online assessments and remote interviews; CTCI processes and compensation advice date from 2015.
- **CTCI parts not summarized:** the "Hints" sections at the end of the extract (lines ~37615–41092) and Advanced Topics (~p. 629–640).
- **Fetch failures this round:** IIT Delhi "Two Pointers" PDF (binary, no text extracted), UCSD ICPC two-pointers slides (HTTP 404), ODS §5.2 linear probing (HTTP 404 at the URL tried). MIT 6.006 PDFs were not used because PDF text extraction was unavailable; ODS (S038) and Cornell (S040) were used instead.
- **Partial reads:** "Sorting algorithm", "Quicksort" and "Hash table" Wikipedia articles were read for their first ~100k characters only.

### Gaps added 2026-12-08 (decision-principles extension)
- **S059 metadata unverified:** LeetCode difficulty/free status/slugs were recalled, not machine-checked (automated API access was blocked); spot-check before use.
- **Repo licence:** `keineahnung2345/leetcode-cpp-practices` has no LICENSE file (GitHub API `license: null`); link to it, never copy its code or embedded statements.
- **Subsets/permutations generation (20):** USACO Guide gen-perm pages returned HTTP 404; only Wikipedia (S052) + CTCI (S017) + S046.
- **Longest common prefix, rolling hash / repeated substrings (25):** no fetched source; techniques are marked ours/derived (RR-005).
- **Manual heaps (18):** `std::make_heap/push_heap/pop_heap` not fetched; Kahn's algorithm and 2-D prefix sums not fetched (29).
- **Reliability:** S052–S055, S057 are Wikipedia (B) read through summaries; consider a university course page per topic if time allows (RR-005).

## Related sources in other collections
From `topics/cpp-for-c-programmers_collection/sources/` (cross-reference, not duplicated here):
- `S001-cpp-core-guidelines.md` — CP.8 (no `volatile` for synchronization), R.20–R.24 (smart pointers), class/inheritance rules → 11, 13, 14
- `S002-isocpp-faq.md` — virtual functions, freestore, references → 11, 13
- `S004-mslearn-welcome-back-modern-cpp.md` — modern C++ overview → 13
- `S006-cppreference-raii-rule-of-three.md` — RAII, rule of 3/5/0 → 13 (CTCI 12.x lacks these)
- `S007-cppreference-smart-pointers.md` — `unique_ptr`/`shared_ptr` (also notes the recursive-destruction pitfall) → 4, 13
- `S008-cppreference-string-view-containers.md` — containers, string_view → 3, 13
- `S009-cppreference-lambdas-operators.md` — lambdas (comparators for sort/priority_queue), operator overloading → 9, 13
- `S011-cppreference-aliasing-lifetime.md` — UB, strict aliasing, object lifetime → 13
- `S015-cppreference-concurrency.md` — concurrency library overview → 14
- `S018-clang-sanitizers.md` — ASan/UBSan → 13, 15
- `S019-gcc-warning-options.md` — warnings → 13, 15
- `S024-cppreference-thread-condition-variable.md` — `std::thread`, condition variables, pthreads mapping → 14
- `S025-clang-threadsanitizer.md` — TSan for demonstrating data races → 14, 15
- `S027-cppreference-optional-variant.md` — `std::optional`/`std::variant` for "not found" results → 13
- `S031-cppreference-named-casts.md` — C++ casts (missing from CTCI ch. 12) → 13

### Update 2026-12-11 (research requests round)
- **RR-001 done (S060):** subtopic 11 now has one source independent of CTCI (B). Interface segregation and dependency inversion not read.
- **RR-002 done (S061):** tombstone deletion and the unordered_map bucket interface sourced. Backward-shift deletion and the default max_load_factor remain unsourced.
- **RR-003 done (S062, cpp-concurrency/S031):** reader-writer locks, semaphores, false sharing sourced; bounded-queue behaviour from cpp-concurrency/S031; thread pools still unsourced.
- **RR-004 done (S063)**; **RR-007 done (S067)**; **RR-005 partial:** (a) S064, (c) S066 done; rolling hash S065 (B); longest common prefix only C-rated (S065), sort-and-compare LCP and repeated-substring recipe unsourced.
- **RR-006 untouched** (needs a person on the live LeetCode site; S059 metadata still unverified).
- Fetch failures: LeetCode LCP article (403), Codeforces blog 60440 (403), Chalmers DSA book pages (404 / wrong content), cses.fi book (timeout). PDFs (Skiena, Wu-Chao) were extracted locally with a PDF text library.
- Coverage changes: subtopic 11 independent count 0 -> 1; 14 and 25 and 20 improved as above. The matrix rows above were not rewritten; add S060 to row 11, S061 to 3, S062 to 14, S063 to 8/9/24, S064 to 20, S065 to 25, S066 to 18, S067 to 6/21.
