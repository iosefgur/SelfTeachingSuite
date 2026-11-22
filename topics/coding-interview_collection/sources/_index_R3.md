# Coding Interview — Source Index fragment R3 (CTCI chapters 9–17)
Updated: 2026-11-21
Researcher share: CTCI 6th ed. chapters 9–17 (IDs S020–S029; S029 unused). To be merged into `index.md` by the orchestrator.

Note on chapter numbering (verified in the extract): 9 System Design & Scalability, 10 Sorting & Searching, 11 Testing, 12 C and C++, 13 Java, 14 Databases, 15 Threads & Locks, 16 Moderate, 17 Hard.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S020 | CTCI 6e — Ch. 9 System Design and Scalability | book | A | 12 System design; 1 Problem-solving; 6 Graphs; 3 Hash tables; 16 Interview process |
| S021 | CTCI 6e — Ch. 10 Sorting and Searching | book | A | 9 Sorting & searching; 2 Big O; 7 Bits; 6 Trees; 3 Arrays/hash; 12 System design |
| S022 | CTCI 6e — Ch. 11 Testing | book | A | 15 Testing; 13 C/C++; 1 Problem-solving; 14 Threads |
| S023 | CTCI 6e — Ch. 12 C and C++ | book | A | 13 C/C++; 11 OOD; 3 Arrays/strings/hash; 7 Bits; 4 Linked lists; 6 Graphs; 15 Testing |
| S024 | CTCI 6e — Ch. 15 Threads and Locks | book | A | 14 Threads & locks; 6 Graphs (cycle detection); 11 OOD; 13 C/C++ |
| S025 | CTCI 6e — Ch. 16 Moderate (catalogue) | book | A | 17 Mixed practice; 3; 7; 8; 9; 10; 6; 5; 11; 2; 1 |
| S026 | CTCI 6e — Ch. 17 Hard (catalogue) | book | A | 17 Mixed practice; 8; 6; 7; 3; 9; 10; 4; 2; 1 |
| S027 | CTCI 6e — Ch. 13 Java + Ch. 14 Databases (transferable ideas) | book | A | 13 C/C++ (templates vs generics); 11 OOD; 12 System design (joins/denormalisation); 3 Hash tables |
| S028 | cppreference — Concurrency support library, std::scoped_lock, std::condition_variable | docs | A | 14 Threads & locks; 13 C/C++ |

## Coverage notes (subtopics touched)
| Subtopic | Sources (R3) | Examples? | Status |
|---|---|---|---|
| 1 Problem-solving method | S020 (5-step / 4-step design recipes), S025, S026 (brute force → optimise, BCR) | yes | ok (complements ch. 1–8 researcher) |
| 2 Big O / complexity | S021, S025 (16.19 runtime pitfalls, 16.10 non-comparable bounds), S026 | yes | ok as reinforcement |
| 3 Arrays & strings & hash tables | S023 (12.3 hash table internals), S025, S026, S020 | yes | ok |
| 4 Linked lists | S023 (12.8), S026 (17.12), S025 (16.25 LRU DLL) | yes | thin here (main coverage elsewhere) |
| 5 Stacks & queues | S025 (16.26 calculator), S026 (17.9 three queues) | yes | thin here |
| 6 Trees, heaps, tries & graphs | S020 (BFS/bidirectional), S021 (10.10 augmented BST), S024 (15.4 cycle detection), S026 (heaps, tries, BFS, union-find) | yes | ok |
| 7 Bit manipulation | S021 (bit vectors 10.7/10.8), S025 (16.1, 16.7), S026 (17.1, 17.4) | yes | ok as reinforcement |
| 8 Recursion & DP | S025 (16.11), S026 (17.8, 17.13, 17.16, 17.24) | yes | ok as reinforcement |
| 9 Sorting & searching | S021 (primary), S026 (17.14 quickselect), S025 | yes | ok (only one primary source — needs a second, e.g. cppreference algorithms) |
| 10 Math & logic | S025 (16.5, 16.23), S026 (17.6, 17.9, 17.19) | yes | thin here |
| 11 Object-oriented design | S023 (virtuals, destructors), S024, S027 | partial | thin here |
| 12 System design & scalability | S020 (primary), S027 (joins/denormalisation) | yes | **thin — only one primary source, dated 2015** |
| 13 C/C++ interview questions | S023 (primary), S027 (templates vs generics), S028, S022 (11.1/11.2) | yes | ok; modern-C++ corrections given as "our mapping" — corroborate with cpp-for-c-programmers collection |
| 14 Threads & locks | S024 (primary), S028 | yes | ok |
| 15 Testing | S022 (primary) | yes | **thin — single source** |
| 16 Interview process / behavioural | S020 (communication in design rounds), S027 (derive-don't-bluff) | no | minor here |
| 17 Moderate/hard mixed practice | S025, S026 | yes (52 catalogued problems) | ok |

## Gaps noticed
- **System design (12):** CTCI is from 2015 and omits consistent hashing, replication/leader election, CAP/consistency models, rate limiting, CDNs, message brokers, and the latency-numbers table. Needs a newer web source (e.g. a university distributed-systems course or a reputable system-design primer).
- **Testing (15):** no unit-test frameworks, TDD, property-based testing, fuzzing or sanitizers in the book; add a C++ testing source (GoogleTest/Catch2 docs, clang sanitizer docs — the latter exists in cpp-for-c-programmers S018).
- **C/C++ (13):** the chapter is pre-C++11: no move semantics, `unique_ptr`/`shared_ptr`, rule of five/zero, `const` correctness, casts, UB, `override`/`final`. The book's `volatile`-for-threads advice (12.6) and "immediately visible" claim (15.1) conflict with modern C++ (S028); recorded under Conflicts. Reusable sources in `topics/cpp-for-c-programmers_collection/sources/` (S001, S006, S007, S015, S024, S031).
- **Threads (14):** no memory model, atomics, reader-writer locks, producer–consumer queue, thread pools, false sharing.
- **Sorting (9):** heap/insertion/counting sort, stability and the comparison lower-bound proof not covered; add cppreference `<algorithm>` pages for `std::sort`/`stable_sort`/`nth_element`/`lower_bound` semantics.
- **Extract quality:** several code listings in the `_extract/ctci.txt` are truncated or OCR-garbled (e.g. ch. 12 virtual destructor and templates listings, ch. 15 lock examples); summaries rely on surrounding prose. Page numbers were not recoverable reliably, so files cite chapter/section and extract line ranges.
- S029 left unused.
