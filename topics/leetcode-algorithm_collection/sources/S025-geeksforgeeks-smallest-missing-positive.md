---
id: S025
title: "GeeksforGeeks — Find the smallest positive number missing from an unsorted array"
authors: "GeeksforGeeks contributors"
type: web
location: "https://www.geeksforgeeks.org/dsa/find-the-smallest-positive-number-missing-from-an-unsorted-array/"
published: "unknown (living page)"
accessed: 2026-12-10
reliability: C
subtopics: ["T06 Array as its own hash table"]
---
## Overview
Walkthrough of five approaches, including sign marking and swap-to-index, with caveats about modifying input. Rated C (community site): used for method names, complexities and caveats; the algorithms are standard and corroborated by S026.

## Key concepts
- **Sorting** — O(n log n), walk and find the gap.
- **Visited array** — O(n) time, O(n) space; leaves the input intact.
- **Sign marking** — move positives to the front (segregate), then for each value v ≤ k flip the sign of the entry at index v-1; first still-positive index gives the answer (or k+1). O(n) time, O(1) extra space.
- **Swap to correct index** — move each value in 1..n to index value-1; first mismatching position is the answer, or n+1.
- **Index marking (variant)** — add n to the slot of each seen value after normalising out-of-range values.
- **Caveat** — all O(1)-space methods change the input; copy it first if it must stay intact.

## Definitions
| Term | Definition |
|---|---|
| Segregation | Partitioning so that non-positive values come first, leaving positives for marking |

## Worked examples
- Array 3 4 -1 1: after marking, the first non-negative-marked slot is index 1, answer 2 (ours).

## Common misconceptions / pitfalls
- Marking values already negative (needs abs when reading).
- Using sign marking when the problem forbids modifying the array.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 3. Cross-check with S026.
