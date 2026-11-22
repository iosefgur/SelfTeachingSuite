---
id: S041
title: "Pólya's How to Solve It — via two secondary summaries: \"Polya's four steps to solving a problem\" (Univ. of Kentucky MA 310 page) and Wikipedia \"How to Solve It\""
authors: "George Pólya (original book); summary pages: University of Kentucky Dept. of Mathematics course page (author not named); Wikipedia contributors"
type: web
location: "https://www.ms.uky.edu/~carl/ma310/spring03/polya/Polya.htm ; https://en.wikipedia.org/wiki/How_to_Solve_It"
published: "Book: 1945 (Princeton University Press), 2nd ed. 1957 (Doubleday). Pages: unknown"
accessed: 2026-11-21
reliability: B
subtopics: ["Problem-solving method", "Math & logic puzzles", "Testing"]
---
## Overview
Two secondary summaries of Pólya's classic four-phase problem-solving method. The book itself was not read. This is the independent second source for subtopic 1 (until now: CTCI S005 + the user's note S001) and gives the "look back" phase that maps onto testing and optimization.

## Key concepts
- **1. Understand the problem** — know what every word means; identify the unknown, the data and the condition; ask whether the data is sufficient, redundant or contradictory; restate the problem in your own words. (UKY; Wikipedia § Four phases)
- **2. Devise a plan** — find a link between the data and the unknown. Wikipedia calls this the hardest and most important phase. Strategies: draw a figure, make a list, solve smaller cases and look for a pattern, decompose, use algebra (UKY); work backwards, specialize, generalize, use an analogous problem, an auxiliary problem, or a variation of the problem (Wikipedia, the book's heuristics dictionary of 67 entries).
- **3. Carry out the plan** — check each step. If the plan stalls after a reasonable time, go back to step 2; if out of strategies, back to step 1. (UKY)
- **4. Look back** — check the result; is it reasonable and unique; is there an easier method; can it be generalized or reused?
- **Influence on computing** — cited by Newell and Minsky as reviving heuristics; Dromey's *How to Solve it by Computer* (1982) was inspired by it; it is used as a programmer's debugging checklist. Schoenfeld's critique: heuristics alone are not enough without domain knowledge. (Wikipedia § Influence)

## Definitions
| Term | Definition |
|---|---|
| Heuristic | A rule of thumb that suggests a next move, without a guarantee |
| Auxiliary problem | A simpler or related problem solved as a stepping stone |
| Specialization / generalization | Narrowing to a special case / widening to a general form |

## Worked examples
None in the summaries. Mapping to CTCI (our synthesis for the lesson): Understand ↔ "listen, clarify, example" (S005 steps 1–2, S001 step 1); Devise ↔ brute force + BUD/DIY/Simplify-and-Generalize/Base-Case-and-Build (S005); Carry out ↔ implement; Look back ↔ test and optimize (S005 steps 6–7, S022).

## Common misconceptions / pitfalls
- Skipping phase 1 and coding at once (both CTCI and Pólya warn against it).
- Treating heuristics as a substitute for knowing data structures (Schoenfeld's point; matches CTCI's must-know list).

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
The two pages give different book dates (1957 vs 1945). Both are right — 1945 first edition, 1957 second edition.

## Usefulness for teaching
Gives subtopic 1 an independent, classic framework that shows the CTCI method isn't arbitrary. Use the mapping table in lesson 1. Difficulty 1.
