---
id: S001
title: "Problem Solving Algorithm (6-step method)"
authors: "unknown (user-supplied note)"
type: note
location: "library/code interview/ProblemsSolvingAlgorithm.txt"
published: "unknown"
accessed: 2026-11-21
reliability: B
subtopics: ["Problem-solving method", "Big O / complexity", "Testing"]
---
## Overview
A one-page note supplied by the user describing a six-step, language-independent method for solving logic and programming problems: Understand -> Explore examples -> Break down & design -> Analyze complexity -> Implement -> Test/debug/refactor. Its main message is "do not jump straight into code". The course uses it as its backbone, so every lesson can be framed as one or more of these steps. Below it is summarized in full and then mapped onto the more detailed, interview-specific procedure in *Cracking the Coding Interview* Part VII (S005).

## Key concepts
1. **Understand the problem**
   - Identify the inputs and the expected output (types, shapes, format).
   - Find the constraints and edge cases: input size limits, time and memory limits, negative numbers, empty inputs, duplicates.
   - Restate the problem in your own words to make sure you have not missed a hidden requirement.
2. **Explore concrete examples**
   - Solve a small, ordinary input by hand and watch how you get the output.
   - Try edge inputs (empty array, zero, a single element, maximum values) to see how the rules behave.
   - Notice the exact mental steps you used. They are a draft of the algorithm.
3. **Break it down & design an algorithm**
   - Divide and conquer: split the problem into sub-problems and helper functions.
   - Choose data structures to fit the operations, e.g. a hash map for fast lookup, a stack for reversal, a queue for breadth-first search.
   - Write pseudocode (plain-language comments) so you can check the logic before thinking about syntax.
4. **Analyze complexity (before coding)**
   - Estimate time complexity in Big O, e.g. O(n), O(n log n).
   - Estimate extra space used by variables and data structures.
   - Optimize early: if the plan is too slow for the constraints (the note's example is an O(n^2) nested loop on a huge input), rethink the data structures *before* writing code.
5. **Implement the solution**
   - Make it readable: clear names, modular functions.
   - Code in small steps and test each piece, instead of writing hundreds of lines in one go.
   - Handle edge cases at the top of the function (invalid or empty input).
6. **Test, debug and refactor**
   - Dry-run the code line by line with the earlier examples to catch logic and off-by-one errors.
   - Run automated tests: normal cases, boundary values, extreme inputs.
   - Refactor once it works: remove redundancy, improve names, simplify, speed up.

## Mapping to the CTCI approach (S005, Part VII "Technical Questions")
| Note step | CTCI flowchart step(s) | CTCI techniques that fit here | Differences / additions in CTCI |
|---|---|---|---|
| 1 Understand | **Listen** (carefully) | "Look for unused information"; write the key facts on the board | CTCI adds that *every* detail in an interview problem (sorted? run repeatedly on a server?) is probably there for a reason and is often needed for the optimal solution. If you get stuck later, check whether you have used every piece of information. Also: ask clarifying questions. |
| 2 Examples | **Example** (draw one) | **DIY** (solve a big example by hand, then reverse-engineer what you did) | CTCI is stricter about *what* makes a good example: specific (real values), big enough (most are about 50% too small), and **not a special case** (e.g. a perfect, balanced tree). The note says "start simple". CTCI says a small or special example hides patterns. Use small examples for *testing* (step 6), not for *discovering* the algorithm. |
| 3 Break down & design | **Brute force** -> **Optimize** -> **Walk through** | **BUD** (Bottlenecks, Unnecessary work, Duplicated work); **Simplify & generalize**; **Base case & build**; **Data structure brainstorm**; precompute; time/space tradeoff; hash tables | CTCI deliberately states a **brute force first**, with its complexity, and then improves it. The note goes straight to "design". CTCI's "walk through" means knowing the code structure and variables before coding. It warns that pseudocode written as English for-loops is just sloppy code. |
| 4 Analyze complexity | Done at **Brute force** (state its runtime) and throughout **Optimize**; **Best Conceivable Runtime (BCR)** | Big O rules from Part VI (S004); BCR as a target and stopping rule | In CTCI complexity analysis is not a separate gate. It drives the whole optimize loop. BCR tells you when time can't be improved, so you then work on space. Work cheaper than the BCR is "free". |
| 5 Implement | **Implement** ("beautiful code") | Modular code, error checks (or a stated TODO), helper classes/structs instead of parallel arrays, good names, code reuse, flexible/general code | CTCI adds interview tactics: start top-left on the whiteboard, pretend helper functions exist and fill them in later, abbreviate long names after first use. |
| 6 Test/debug/refactor | **Test** | Ordered test plan: (1) conceptual read-through like a code review, (2) weird-looking code (`length - 2`, loop from 1), (3) hot spots (base cases, integer division, null nodes, list ends), (4) **small** test cases, (5) special/edge cases | CTCI warns that hand-tracing the big design example is slow. Prefer a conceptual check plus 3–4-element inputs. On a bug, find the *root cause* rather than applying the first patch you think of. |

**Overall alignment:** both methods say: understand fully, use concrete examples, design before coding, judge efficiency before implementing, write clean modular code, and test systematically. CTCI adds the **brute-force-then-optimize loop**, specific optimization heuristics (BUD, DIY, simplify & generalize, base case & build, data-structure brainstorm, BCR) and interview communication: think aloud and accept hints.

## Definitions
| Term | Definition |
|---|---|
| Edge case | An input at the boundary of what is allowed (empty, single element, maximum size, zero, negative, duplicates) where naive logic often fails. |
| Pseudocode | The algorithm's logic written in plain language or loose code, without the rules of a specific programming language. |
| Dry run | Tracing code by hand, line by line, with a concrete input, while tracking variable values. |
| Refactoring | Restructuring working code to make it cleaner or faster without changing what it does. |

## Worked examples
The note itself contains no worked problem. A suggested teaching illustration in our own words: "find whether any two numbers in an array sum to a target". Step 1 asks about negative numbers, duplicates and the expected return value. Step 2 traces `[3, 8, 1, 6]`, target 7. Step 3 compares nested loops with a hash set of seen values. Step 4 compares O(n^2) time / O(1) space against O(n) time / O(n) space. Step 5 is the C++ code with an empty-input guard. Step 6 tests the empty array, a single element, an answer that uses the same element twice, and negatives.

## Common misconceptions / pitfalls
- Jumping into code before understanding the task and fixing its edge cases, which is the failure the note was written to prevent.
- Treating the steps as strictly linear. In practice, complexity analysis (step 4) often sends you back to step 3, and testing sends you back to steps 3 and 5.
- "Start simple" for examples can lead to a special-case example. CTCI's guidance (S005) corrects this.

## Notable quotes (≤ 2, attributed, with page/section)
- "Never assume your code works on the first run." (note, step 6)

## Conflicts with other sources
- Example size: the note says start with simple, basic inputs. S005 (CTCI) says design examples should be large and not special cases, and only *test* inputs should be small. The two fit together if "simple" examples are used for understanding and testing, and a larger generic example is used for finding the algorithm.
- Brute force: the note does not mention stating a naive solution first. CTCI treats it as a required step.

## Notes for the analyst
- **Subtopics:** best for "Problem-solving method" (day 1 backbone, then revisited in every lesson). Also supports "Big O / complexity" (step 4) and "Testing" (step 6).
- **Exercises for an experienced C programmer:** have the student write a short "6-step worksheet" for each practice problem (inputs/outputs/constraints, 2 examples plus edge cases, brute force with its Big O, the optimized plan, C++20 code, a test list). For step 5, push modern C++ habits: `std::vector`/`std::span` instead of pointer+length, `std::unordered_map`/`set` for step-3 lookups, and `assert` or early returns for edge cases. For step 6, have them write small test drivers (plain `assert` or a tiny test harness) instead of only tracing by hand.
- Reliability B: this is a sound, common method, but unattributed. Cite CTCI (S005) for the interview-specific details.
