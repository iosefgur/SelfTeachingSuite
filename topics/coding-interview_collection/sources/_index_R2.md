# Coding Interview — Source Index, researcher R2 (CTCI chapters 1–8)
Updated: 2026-11-21
Scope: CTCI 6th ed. chapters 1–8 (concept sections + solutions, from `_extract/ctci.txt`) plus one cppreference source for the C++ mapping. To be merged into `index.md` by the orchestrator.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S010 | CTCI ch. 1 — Arrays and Strings | book | A | Arrays & strings & hash tables; Big O / complexity; Bit manipulation; Problem-solving method; C/C++ interview questions |
| S011 | CTCI ch. 2 — Linked Lists | book | A | Linked lists; Recursion & DP; Big O; C/C++ interview questions; Problem-solving method |
| S012 | CTCI ch. 3 — Stacks and Queues | book | A | Stacks & queues; Linked lists; Trees, heaps, tries & graphs; Object-oriented design; Recursion & DP |
| S013 | CTCI ch. 4 — Trees and Graphs | book | A | Trees, heaps, tries & graphs; Recursion & DP; Stacks & queues; Arrays & strings & hash tables; Big O; Problem-solving method |
| S014 | CTCI ch. 5 — Bit Manipulation | book | A | Bit manipulation; C/C++ interview questions; Math & logic puzzles; Big O |
| S015 | CTCI ch. 6 — Math and Logic Puzzles | book | A | Math & logic puzzles; Problem-solving method; Bit manipulation; Big O |
| S016 | CTCI ch. 7 — Object-Oriented Design | book | A | Object-oriented design; Arrays & strings & hash tables; Stacks & queues; Trees, heaps, tries & graphs; System design & scalability; C/C++ interview questions |
| S017 | CTCI ch. 8 — Recursion and Dynamic Programming | book | A | Recursion & DP; Big O; Problem-solving method; Sorting & searching; Trees, heaps, tries & graphs; Bit manipulation; Stacks & queues |
| S018 | cppreference — Containers library; priority_queue; `<bit>` | docs | A | Arrays & strings & hash tables; Linked lists; Stacks & queues; Trees, heaps, tries & graphs; Bit manipulation; C/C++ interview questions; Big O; Threads & locks |

Each CTCI file has a **Problem catalogue** table (book number, our short name, technique, best time/space, difficulty 1–3). S019 unused.

## Coverage notes per draft subtopic touched
| Subtopic | Sources (R2) | Examples? | Status |
|---|---|---|---|
| 1 Problem-solving method | S010, S013, S015, S017 (clarify assumptions, draw non-special-case examples, Base Case and Build, worst-case balancing, "trust and focus") | yes | partial — the book's dedicated method chapter (~p. 60–80) is outside R2's range |
| 2 Big O / complexity | S010 (amortized doubling, quadratic concat), S013 (balanced vs skewed, O(n+km)), S017 (recursion trees), S014 (name your variables: O(b)) | yes | partial — needs the Big O chapter (other researcher) |
| 3 Arrays & strings & hash tables | S010, S016 (7.12), S018 | yes | ok |
| 4 Linked lists | S011, S018 | yes | ok |
| 5 Stacks & queues | S012, S018 | yes | ok (only one textbook source) |
| 6 Trees, heaps, tries & graphs | S013, S018, S012 (BFS queue) | yes | ok; Dijkstra/AVL/red-black only referenced |
| 7 Bit manipulation | S014, S018, S010 (bit vectors), S017 (8.4) | yes | ok |
| 8 Recursion & DP | S017, S013 (4.9, 4.12), S011 | yes | ok |
| 9 Sorting & searching | S017 (8.3 modified binary search) only | little | thin from R2 (ch. 10 belongs to another researcher) |
| 10 Math & logic puzzles | S015, S014 | yes | ok (single textbook source) |
| 11 Object-oriented design | S016 | yes | ok (single source) |
| 12 System design & scalability | S016 (7.7 chat server) only | little | thin from R2 |
| 13 C/C++ interview questions | S018 + C++ notes in S010–S017 (signed shifts/UB, ownership of nodes, adaptors' API, overflow) | some | partial — CTCI ch. 12 covers this (other researcher) |
| 14 Threads & locks | S018 (container thread-safety rules) only | no | thin from R2 |

## Gaps noticed
- **Advanced Topics not covered**: CTCI refers to Dijkstra, topological sort, AVL/red-black trees, hash collision resolution, Rabin–Karp and "Useful Math" in its Advanced Topics/appendix (~p. 629–640); nobody in R2's range summarises them.
- **Common interview patterns missing from ch. 1–8**: sliding window, monotonic stack/deque, union-find, classic 2-D DP (edit distance, LCS, knapsack), interval problems. Check ch. 16/17 coverage by other researchers or add web sources.
- **Single-source subtopics** (only CTCI): stacks & queues, math puzzles, OOD — rule of ≥ 2 sources per subtopic not yet met for these; a second source (e.g. an open algorithms textbook or university notes) would help.
- **C++-specific translation**: CTCI code is Java; C++ equivalents in these files are our own notes backed by S018. Topics like recursive `unique_ptr` destruction depth or `std::next_permutation` semantics are asserted from general C++ knowledge, not from a fetched page — corroborate (cppreference `next_permutation`, `unique_ptr`) before teaching as facts.
- **Extract quality**: `ctci.txt` drops many code listings and diagrams and has OCR noise (e.g. exponents, problem numbers); complexities in catalogues marked "(ours)" are our analysis, not the book's statement.
- The line numbers given in the task brief for the question lists are ~100 lines early (e.g. ch. 1 questions start at line 4475, not 4368).
