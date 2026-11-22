# Coding Interview — Partial Source Index (researcher R1: front matter + user note)
Updated: 2026-11-21

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | Problem Solving Algorithm (6-step method), user note + mapping to CTCI | note | B | Problem-solving method; Big O / complexity; Testing |
| S002 | CTCI 6e: Introduction, Parts I–IV (Interview Process, Behind the Scenes, Special Situations, Before the Interview) | book | A | Interview process, preparation & behavioral; Problem-solving method; System design & scalability; Testing |
| S003 | CTCI 6e: Part V Behavioral Questions | book | A | Interview process, preparation & behavioral |
| S004 | CTCI 6e: Part VI Big O | book | A | Big O / complexity; Recursion & DP; Sorting & searching; Problem-solving method |
| S005 | CTCI 6e: Part VII Technical Questions | book | A | Problem-solving method; Big O; Arrays/strings/hash tables; Trees/heaps/tries/graphs; Recursion & DP; Bit manipulation; System design; Testing; C/C++ questions; Interview process |
| S006 | CTCI 6e: Part VIII The Offer and Beyond | book | A | Interview process, preparation & behavioral |

IDs S007–S009 are unused.

## Coverage notes (subtopics touched)
- **1 Problem-solving method**: strong. S001 (6 steps, plus a mapping table to CTCI) and S005 (7-step flowchart, BUD, DIY, Simplify & Generalize, Base Case & Build, Data-Structure Brainstorm, BCR, test order). Worked example themes are included. Ready for planning.
- **2 Big O / complexity**: strong. S004 has all the rules and 16 worked examples plus 12 exercises. S005 adds BCR and "derive, don't guess". Exercise answers VI.1–VI.6 are garbled in the extract.
- **3 Arrays/strings/hash tables**: partial. S005 has hash-table emphasis and example themes (pairs with difference k, ransom note, sliding-window permutations). The chapter itself is covered by other researchers.
- **6 Trees/heaps/tries/graphs**: thin here. S005 has the must-know list and the two-heap median example. S004 has tree traversal cost.
- **7 Bit manipulation**: listed only (S005 must-know table; bit vector estimate).
- **8 Recursion & DP**: partial. S004 has branches^depth, recursion stack space and memoized Fibonacci. S005 has base case & build.
- **9 Sorting & searching**: partial. S004 has quicksort cases, binary search as log N and VI.12. S005 lists merge/quick sort and binary search as must-know.
- **12 System design**: minimal. S005 has the powers-of-2 table. S002 says experienced candidates are weighted on design.
- **13 C/C++ questions**: minimal. S005 notes that C++ brings memory and pointer pitfalls in interviews.
- **15 Testing**: partial. S005 has the 5-step test order. S001 has step 6. S002 has the SDET advice.
- **16 Interview process & behavioral**: strong. S002, S003, S006.

## Gaps noticed
- **Hints:** the book's "Hints for ..." sections are at the *end* of the extract (around lines 37615–41092: Data Structures, Concepts and Algorithms, Knowledge-Based, Additional Review Problems). Lines ~200–260 hold only the table of contents for them. They were not summarized.
- **Math appendix:** S004 relies on CTCI Part XI "Advanced Topics" (sum of 1..N, sum of powers of 2, bases of logs). Nobody may be assigned it, so it may need a short source.
- **Extract quality:** OCR noise (superscripts are lost, e.g. "O(N2)" for O(N²); code is partially missing). Big O exercise solutions VI.1–VI.6 are absent. Lessons should derive those answers independently.
- **Currency:** company-specific processes and compensation advice (S002, S006) date from 2015. A recent web source on current (remote/online-assessment) interview formats would help subtopic 16.
- **Second source for the method:** subtopics 1 and 2 rely on CTCI plus a user note. An independent source (e.g. Pólya's *How to Solve It* summary, or university notes on asymptotic analysis) would meet the "≥ 2 sources" rule more robustly.
- **Behavioral:** only CTCI. A second source on the STAR method would help corroborate it.
