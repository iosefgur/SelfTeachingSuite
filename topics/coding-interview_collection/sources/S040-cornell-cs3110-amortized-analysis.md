---
id: S040
title: "Lecture 20: Amortized Analysis (CS 3110, Fall 2009)"
authors: "Cornell University, CS 3110 course staff (instructor not shown on the page)"
type: web
location: "https://www.cs.cornell.edu/courses/cs3110/2009fa/lectures/lec21.html"
published: "2009"
accessed: 2026-11-21
reliability: B
subtopics: ["Big O / complexity", "Arrays & strings & hash tables"]
---
## Overview
University lecture notes on amortized analysis. They introduce the three standard methods and apply each to the doubling dynamic array — the same example CTCI uses informally for ArrayList/StringBuilder (S004, S010). This is the second source for "amortized" asked for in the brief.

## Key concepts
- **Amortized analysis** — bounds the average cost per operation over a *sequence*. Expensive individual operations are allowed if the total is small.
- **Aggregate method** — total cost of n operations divided by n.
- **Accounting (banker's) method** — charge each operation a fixed amortized price. Cheap operations overpay and store credit for expensive ones; the credit must never go negative.
- **Potential (physicist's) method** — a potential function Φ on states, starting at 0 and never negative. Amortized cost = actual cost + ΔΦ. The sum of amortized costs bounds the actual total.
- **Doubling array** — a single insert into a full array of n elements costs O(n) (copy). A naive bound gives O(n²) for n inserts, but copies happen only at powers of two and form a geometric series < 2n, so the total is < 3n ⇒ O(1) amortized per insert.
- **Growing by a constant** (e.g. +100 slots) gives linear amortized cost per insert — geometric growth is essential.

## Definitions
| Term | Definition |
|---|---|
| Amortized cost | The cost per operation averaged over a worst-case sequence |
| Potential function | A non-negative function of the data-structure state used to pre-pay future costs |

## Worked examples
- Accounting: charge 3 per insert — 1 for the write, 1 for the element's own future move, 1 to pay for moving an older element.
- Potential: Φ = 2n − m (n elements, capacity m) gives amortized cost 3 per insert, whether or not a resize happens.

## Common misconceptions / pitfalls
- Confusing amortized with average-case over random inputs.
- Believing any growth policy gives O(1) amortized (constant increments don't).

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None; agrees with S038 §1.5 and with CTCI's ArrayList explanation (S004/S010).

## Usefulness for teaching
Gives a precise derivation for the amortized part of subtopic 2. C++ tie-in: `std::vector::push_back` is amortized constant (cppreference, see S018 / C++ collection S008); `reserve()` avoids the reallocations. Difficulty 2. The notes use OCaml for code, which isn't reused.
