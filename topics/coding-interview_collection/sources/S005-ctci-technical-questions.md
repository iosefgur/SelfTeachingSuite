---
id: S005
title: "Cracking the Coding Interview, 6th ed. — Part VII: Technical Questions"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Part VII (extract ctci.txt lines ~3110–4196)"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Problem-solving method", "Big O / complexity", "Arrays & strings & hash tables", "Trees, heaps, tries & graphs", "Recursion & dynamic programming", "Bit manipulation", "System design & scalability", "Testing", "C/C++ interview questions", "Interview process, preparation & behavioral"]
---
## Overview
The method chapter of the book and the most important source for the course backbone. It covers how to practise, the must-know list of data structures, algorithms and concepts, the powers-of-2 table, the **seven-step problem-solving flowchart** (Listen, Example, Brute Force, Optimize, Walk Through, Implement, Test), five named **optimize & solve techniques** (BUD, DIY, Simplify & Generalize, Base Case & Build, Data Structure Brainstorm) plus **Best Conceivable Runtime**, handling wrong answers and already-known questions, choosing a language, and what "good code" means in an interview.

## Key concepts
### How to prepare
- **Solve, don't just read.** For each problem: (1) try it yourself with as few hints as possible, thinking about time and space; (2) write the code on paper; (3) test it on paper (general, base and error cases); (4) type the paper code into a computer unchanged and **record every mistake** in a list. Do many mock interviews, taking turns as interviewer.
### What you need to know (must-know table)
| Data structures | Algorithms | Concepts |
|---|---|---|
| Linked lists | Breadth-first search | Bit manipulation |
| Trees, tries & graphs | Depth-first search | Memory (stack vs heap) |
| Stacks & queues | Binary search | Recursion |
| Heaps | Merge sort | Dynamic programming |
| Vectors / ArrayLists | Quick sort | Big O time & space |
| Hash tables | | |
For each one, know how to **use and implement** it and its time and space complexity. Implementing them from scratch (on paper, then on a computer) is strongly recommended. **Hash tables** are singled out as extremely important. Obscure algorithms (tree balancing, etc.) are generally not expected.
- **Powers-of-2 table:** 2^10 ≈ a thousand (1 KB), 2^20 ≈ a million (1 MB), 2^30 ≈ a billion (1 GB), 2^32 ≈ 4 billion (4 GB), 2^40 ≈ a trillion (1 TB). Plus 2^7 = 128, 2^8 = 256, 2^16 = 65,536. Use it for quick memory and scale estimates. The book's example: a bit vector over all 32-bit integers is 2^32 bits = 2^29 bytes ≈ 0.5 GB, so it fits in RAM.
### The problem-solving flowchart (7 steps)
1. **Listen** carefully, and record every unique detail ("two *sorted* arrays", "run *repeatedly* on a server" suggests caching or precomputation). Such details are almost always needed for the optimal solution. If you get stuck, check whether you have used all of them. Writing them on the board can help.
2. **Draw an example** that is *specific* (real values), *large enough* (most examples are about 50% too small) and **not a special case** (e.g. not a perfect, balanced tree).
3. **State a brute force** early, with its time and space complexity, even if it is terrible. It shows you can see the easy solution and gives a starting point for optimizing. Don't code it yet.
4. **Optimize:** look for unused information, try a fresh example, solve it "incorrectly" and then fix why it fails, trade space for time, precompute or reorganize the data (e.g. sort), use a hash table, think about the best conceivable runtime, and walk through the brute force looking for BUD.
5. **Walk through** the optimal algorithm in detail before coding. Know the structure, the variables and when they change. Brief pseudocode for steps is fine, but pseudocode that spells out loops in English is just slow, sloppy code.
6. **Implement:** write "beautiful" code. Start at the top left of the board and avoid slanting lines. Make it modular (pretend helper functions exist, then fill them in), add error checks (or state them as a TODO), use small classes/structs instead of parallel arrays, use good names (abbreviate after first use if needed). Refactor when it is worth it. If confused, go back to the example.
7. **Test**, in this order: (1) **conceptual test**, reading each line as if in a code review; (2) **weird-looking code** (`length - 2`, a loop starting at 1); (3) **hot spots** (recursion base cases, integer division, null tree nodes, the start and end of list traversal); (4) **small test cases** (3–4 elements, not the big design example); (5) **special cases** (null, a single element, extremes). On finding a bug, analyse *why* it happened before fixing it. Don't apply the first patch that comes to mind.
- The interviewer judges the whole process. Talking through your approach matters, and the amount of interviewer involvement varies.
### Optimize & solve techniques
- **#1 BUD: Bottlenecks, Unnecessary work, Duplicated work.**
  - *Bottleneck:* either a one-time step that dominates (if you sort in O(N log N), shrinking an O(N) second step doesn't help) or a repeated step such as a search inside a loop (make it O(log N) or O(1)). Example theme: counting pairs with a given difference k. Brute force O(N²) -> sort + binary search O(N log N) -> hash set O(N).
  - *Unnecessary work:* example theme: integer solutions of a³+b³ = c³+d³ for values up to 1000. Breaking out of the innermost loop helps a little. Computing d directly instead of searching for it (and verifying it) turns O(N⁴) into O(N³).
  - *Duplicated work:* the same problem. Precompute all (c, d) sums once in a hash map from sum to list of pairs, then pair up entries with equal sums, giving O(N²).
- **#2 DIY (Do It Yourself):** people who don't know binary search still do something like it on a sorted pile of papers. Solve a *big* concrete example by hand, then reverse-engineer what you did, including the shortcuts your brain took without being asked. Example theme: find every position where a permutation of a short string occurs in a long string. Generating all permutations is O(S!·B). A sliding window over the long string, checking each window for "is it a permutation", is far better (O(B·S) or so), and an O(B) solution exists.
- **#3 Simplify and Generalize:** relax a constraint (e.g. the data type), solve the simpler version, then adapt it. Example theme: a ransom note built from a magazine. First solve it for characters with a count array, then generalize to words with a hash map from word to count.
- **#4 Base Case and Build:** solve n = 1, then n = 2, then build n = 3 from earlier results. Example theme: all permutations of a string with unique characters, built by inserting the new character at every position of each permutation of the shorter string. This leads naturally to recursion.
- **#5 Data Structure Brainstorm:** go through the data structures (linked list, array, binary tree, heap, ...) and ask whether each one helps. Example theme: maintaining the median of a growing stream leads to **two heaps**, a max-heap for the lower half and a min-heap for the upper half, kept balanced.
- **Best Conceivable Runtime (BCR):** the best runtime you could imagine for the *problem*, based on its inputs and outputs (e.g. you must look at every element, or you must print N² pairs). It is not necessarily achievable, and it is **unrelated to best-case runtime**. Uses: (a) a target between the brute force and the BCR; (b) work at or below the BCR is "free" (e.g. O(N) precomputation such as building a hash table when the BCR is O(N)); (c) once the BCR is reached, stop improving time and work on space; reaching the BCR with O(1) extra space means you are done. Worked theme: counting common elements of two sorted arrays. Brute force O(N²) -> binary search O(N log N) -> hash set O(N) time / O(N) space -> two-pointer merge-style scan, O(N) time and O(1) space, using the sortedness that the hash solution ignored.
- **Derive, don't guess:** runtime is not a multiple-choice question. Unusual runtimes (e.g. involving a second variable such as the number of pairs) are common exactly when you feel unsure.
### Other guidance
- **Incorrect answers:** answers are not simply right or wrong. Interviewers weigh how optimal the solution is, the time taken, the help needed and code quality, relative to other candidates. The author saw only one "flawless" packet in thousands at Google.
- **Already heard the question?** Say so. It is honest and earns credit.
- **Language choice:** use the one you know best. Consider how widely known it is, how readable it is, its potential problems (C++ adds memory and pointer bugs), its verbosity (abbreviations are fine if explained) and its ease of use (you may assume that a missing helper exists).
- **Good code is:** correct, efficient (asymptotically *and* practically, since constants matter in real life), simple, readable and maintainable. These properties have to be balanced against each other. Ways to show it: **use data structures generously** (model a polynomial as a list of term objects rather than a coefficient array or two parallel arrays), **reuse code** (one base-conversion routine instead of separate binary and hex routines), **write modular code** (separate find-min, find-max and swap helpers, each testable on its own), **make it flexible and robust** (N×N tic-tac-toe instead of a hard-coded 3×3, within reason) and **check errors** (validate inputs with asserts or ifs, or at least say you would).
- **Don't give up.** Hard questions are expected. Showing enthusiasm for them earns extra credit.

## Definitions
| Term | Definition |
|---|---|
| Brute force | The simplest correct (often slow) algorithm, stated first as a baseline. |
| BUD | Bottlenecks, Unnecessary work, Duplicated work: three kinds of waste to look for. |
| Bottleneck | The part of an algorithm that dominates the total runtime. |
| DIY | Solve a concrete instance by hand, then turn your intuitive process into an algorithm. |
| Simplify & Generalize | Solve a relaxed version of the problem, then extend the solution. |
| Base Case & Build | Solve small n first and construct larger cases from smaller ones. This usually leads to recursion. |
| Data Structure Brainstorm | Systematically try each data structure on the problem. |
| BCR | Best Conceivable Runtime: a lower bound for the *problem* that no algorithm can beat. |
| Conceptual test | Reviewing code line by line for intent before running examples through it. |
| Hot spots | Code locations where bugs typically live: base cases, integer division, nulls, loop and list boundaries. |

## Worked examples
All are described above as "example themes" (paraphrased ideas, no code). The ones most worth reusing in lessons:
1. Pairs with difference k (BUD bottleneck: O(N²) -> O(N log N) -> O(N) via a hash set).
2. a³+b³ = c³+d³ (unnecessary and duplicated work: O(N⁴) -> O(N³) -> O(N²) via a sum->pairs map).
3. Permutations of s inside b (DIY: sliding window).
4. Ransom note (simplify to characters, then generalize to words).
5. String permutations (base case & build).
6. Running median (data-structure brainstorm leading to two heaps).
7. Common elements of two sorted arrays (BCR-guided path to a two-pointer O(N)/O(1) solution).
8. Bit vector over all 32-bit ints is about 512 MB (powers-of-2 estimation).

## Common misconceptions / pitfalls
- Reading solutions instead of solving problems.
- Using small or special-case examples to *design* the algorithm.
- Skipping the brute force because it is "obvious".
- Coding before the algorithm is optimal and fully understood.
- Testing by re-running the large design example (slow). Use conceptual review plus small cases.
- Patching a bug without understanding its cause.
- Thinking the BCR is O(N²) just because the output is "pairs". For "pairs with sum k" you don't need to examine all pairs.
- Confusing BCR with best-case runtime.
- Believing you must get every question perfectly right.

## Notable quotes (≤ 2, attributed, with page/section)
- "Memorizing solutions won't help you much." — McDowell, Part VII, "How to Prepare".
- "Derive, don't guess." — McDowell, Part VII, "Best Conceivable Runtime".

## Conflicts with other sources
- S001 (the user's note) says start with simple examples. This source says design examples should be large and generic, and tests should be small. See the reconciliation in S001.
- S001 puts complexity analysis as one step before coding. This source spreads it across brute force, optimize and BCR. The two are compatible.

## Notes for the analyst
- **Subtopics:** core source for "Problem-solving method" (1) and the optimization side of "Big O" (2). Its must-know table works as a **syllabus checklist** for subtopics 3–9 (hash tables, linked lists, stacks/queues, trees/tries/graphs/heaps, BFS/DFS, binary search, merge/quick sort, bit manipulation, recursion/DP, stack vs heap memory). The powers-of-2 table feeds "System design & scalability" (12). The test order feeds "Testing" (15). The "language choice" note (C++ memory pitfalls) feeds "C/C++ interview questions" (13).
- **Exercises for an experienced C programmer (C++20):**
  - *Implement from scratch* every item in the must-know table in C++20 (a singly linked list with `std::unique_ptr` nodes, an open-addressing or chaining hash table, a binary heap on `std::vector`, BFS/DFS on an adjacency list, merge sort and quicksort over `std::span<int>`, iterative and recursive binary search), then compare each against its standard counterpart (`std::unordered_map`, `std::priority_queue`, `std::sort`, `std::lower_bound`). This bridges C habits and the STL.
  - *Technique drills:* give a problem in the style of each example theme (not the book's exact problem) and ask which technique applies first. Then ask for the brute force with its Big O, the BCR, and the optimized solution. These map onto steps 3–4 of S001.
  - *Testing drill:* give buggy C++ code (an off-by-one in `size() - 2`, unsigned underflow in `for (size_t i = n - 1; i >= 0; --i)`, integer-division truncation, a null `next`) and have the student apply the 5-step test order. The unsigned/size_t hot spots are especially relevant to C programmers.
  - *Good-code drill:* refactor a monolithic C-style function into modular C++ with a small struct (e.g. `struct Term { double coef, exp; }`), `std::optional` or an error-check policy, and named helpers.
  - *Estimation drill:* powers-of-2 questions (does a bitset of all IPv4 addresses fit in memory? `std::bitset<1ULL<<32>` vs `std::vector<bool>`).
- Use the seven-step flowchart and S001's six steps side by side as the course's "method card".
