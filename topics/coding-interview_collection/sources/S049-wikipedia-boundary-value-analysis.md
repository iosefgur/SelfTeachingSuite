---
id: S049
title: "Boundary-value analysis"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Boundary-value_analysis"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Testing", "Problem-solving method"]
---
## Overview
A short article on choosing test values at the edges of input/output partitions. It gives systematic grounding to the "edge cases" step in CTCI's method (S005 test order, S022 ch. 11) and to S001 step 6.

## Key concepts
- **Equivalence partitioning** — group inputs that the program should treat the same; testing one value per partition is enough for the "middle".
- **Boundary-value analysis** — boundaries are where faults cluster. Test the minimum and maximum of each partition, with one value on each side of every boundary (two cases per boundary), using the smallest increment the type allows (1 for integers, 0.01 for two-decimal values).
- **Invalid partitions** — when a boundary borders an invalid region, include a value from it so the program can be shown to handle it in a controlled way.

## Definitions
| Term | Definition |
|---|---|
| Equivalence partition | A set of inputs expected to behave identically |
| Boundary value | The min or max value of a partition |

## Worked examples
- Heater that turns on at ≤ 10 degrees: partitions ≤ 10 and > 10 → test 10 and 11.
- Month number: boundaries at 0/1 and 12/13.
- Integer `add(a, b)` with overflow detection: test sums equal to INT_MAX, INT_MIN, INT_MAX+1, INT_MIN−1 (in C/C++ the last two are signed-overflow UB unless the check comes first — our note).

## Common misconceptions / pitfalls
- Testing only "typical" values.
- Picking a boundary value that lies between partitions instead of a real member of one.

## Notable quotes (≤ 2, attributed, with page/section)
- Boundaries are "common locations for errors that result in software faults." — lead section.

## Conflicts with other sources
None.

## Usefulness for teaching
Subtopic 15: a checklist for interview test cases (empty / size 1 / size 2 / max size; 0, ±1, INT_MIN/INT_MAX; duplicates; sorted/reverse-sorted). Pair with S048 to write the cases in GoogleTest. Difficulty 1.
