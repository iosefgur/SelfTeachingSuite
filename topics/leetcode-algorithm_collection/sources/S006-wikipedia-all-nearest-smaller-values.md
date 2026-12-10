---
id: S006
title: "Wikipedia — All nearest smaller values"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/All_nearest_smaller_values"
published: "living page"
accessed: 2026-12-10
reliability: B
subtopics: ["T09 Monotonic stack"]
---
## Overview
Encyclopedia article that defines the nearest-smaller-value problem and gives the stack algorithm; fills the gap noted for S005 (next greater/smaller). New research.

## Key concepts
- **Problem** — for each position, find the nearest earlier position with a smaller value (index, or 'none').
- **Stack method** — scan left to right with a stack of candidates; pop entries greater than or equal to the new value; the top left is the answer (or none if empty); push the new value.
- **Linear time** — each element is pushed once and popped at most once, so the nested loops total O(n).
- **Invariant (ours, implied)** — the stack is strictly increasing from bottom to top.
- **Variants (ours)** — nearest greater: flip the comparison; to the right: scan right to left or resolve on pop.
- **Applications on the page** — merging, Cartesian trees, parenthesis matching, geometry. It does not mention the histogram problem; that link is ours (LeetCode 84).

## Definitions
| Term | Definition |
|---|---|
| Monotonic stack | A stack kept sorted by discarding dominated elements before each push |

## Worked examples
- Left nearest-smaller of 0,8,4,12,2 is none,0,0,4,0 (from the page's example, shortened).

## Common misconceptions / pitfalls
- Pop condition (> vs ≥) decides how equal values are treated; mismatch breaks duplicates handling (ours).
- Storing values instead of indices loses distances.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 5. Best conceptual source; difficulty 1-2.
