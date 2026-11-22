---
id: S035
title: "Interval scheduling"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Interval_scheduling"
published: "unknown (wiki, current revision as accessed)"
accessed: 2026-11-21
reliability: B
subtopics: ["Sorting & searching", "Recursion & dynamic programming", "Moderate/hard mixed practice"]
---
## Overview
An encyclopedia article on selecting non-overlapping intervals: the unweighted greedy (earliest finish time), the weighted version solved by DP, and harder group variants. Provides the greedy/DP half of the "intervals" pattern.

## Key concepts
- **Compatible set** — a set of intervals in which no two overlap. The goal is the largest compatible set (equivalently, a maximum independent set of an interval graph).
- **Greedy by earliest finish** — repeatedly take the interval that ends first, then discard everything that overlaps it. Optimality sketch: all discarded intervals contain the chosen finish time, so an optimal solution can use at most one of them. The article points to a charging argument for the formal proof. O(n log n) for the sort.
- **Weighted interval scheduling** — greedy fails. Sort by finish time; for interval i, best(i) = max(best(i−1), w_i + best(p(i))), where p(i) is the last interval compatible with i. Θ(n) after sorting (plus a binary search for p(i) if it isn't precomputed — our note), with traceback from the last entry.
- **Group variants** — choosing one interval per group is NP-complete once groups have ≥ 3 intervals. Shows how a small change can make the problem hard.

## Definitions
| Term | Definition |
|---|---|
| Interval graph | A graph whose vertices are intervals, with edges between overlapping ones |
| Compatible | Pairwise non-overlapping |

## Worked examples
- The article's weighted example is a DP table with traceback (reusable as an exam item after paraphrasing).

## Common misconceptions / pitfalls
- Greedy by earliest *start* or by shortest length — not optimal (a standard counterexample exercise; our note).
- Using the unweighted greedy for weighted intervals.

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None.

## Usefulness for teaching
Pairs with S034 for an "intervals" lesson (greedy + sweep), and with subtopic 8 as an example of 1-D DP over sorted input. The article doesn't cover interval partitioning / minimum rooms — use the S034 sweep for that.
