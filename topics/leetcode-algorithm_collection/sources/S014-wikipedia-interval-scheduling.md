---
id: S014
title: "Wikipedia — Interval scheduling"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Interval_scheduling"
published: "living page"
accessed: 2026-11-21
reliability: B
subtopics: ["T17 Greedy vs DP"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S035 (accessed 2026-11-21). The standard example of a greedy rule that is provably optimal, plus the weighted variant where it fails.

## Key concepts
- **Goal** — largest set of pairwise non-overlapping intervals.
- **Earliest-finish greedy** — repeatedly take the interval that ends first and drop those overlapping it; correctness by an exchange/charging argument; O(n log n) for sorting.
- **Weighted version** — greedy fails; sort by finish; best(i) = max(best(i-1), w_i + best(p(i))) where p(i) is the last compatible interval (binary search finds p(i) — ours).
- **Small changes make it hard** — choosing one interval per group becomes NP-complete for groups of 3 or more.

## Definitions
| Term | Definition |
|---|---|
| Compatible set | Intervals with no overlap |

## Worked examples
- Sort by end; keep an interval if its start ≥ the last kept end (ours).

## Common misconceptions / pitfalls
- Sorting by start time or by length (counter-examples exist).
- Treating touching endpoints as overlap without checking the problem's definition.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 11. Difficulty 1-2.
