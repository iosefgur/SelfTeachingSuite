---
id: S034
title: "Length of the union of segments"
authors: "cp-algorithms.com contributors"
type: web
location: "https://cp-algorithms.com/geometry/length-of-segments-union.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Sorting & searching", "Arrays & strings & hash tables", "Moderate/hard mixed practice"]
---
## Overview
A short article giving the classic **sweep-line over sorted endpoints** for intervals on a line. The page attributes the 1-D algorithm to Klee (1977). It is the event-sweep half of the "intervals" pattern; S035 gives the greedy half.

## Key concepts
- **Events** — turn n segments into 2n endpoints tagged "open" or "close" and sort them by coordinate.
- **Sweep with a counter** — walk the sorted events while keeping c = the number of segments currently open. Each time the coordinate moves forward while c > 0, add the gap to the answer. Opening increments c; closing decrements it.
- **Cost** — O(n log n), dominated by the sort. The page calls it asymptotically optimal.
- **Ties** — the reference code sorts (coordinate, is_close) pairs, so at equal coordinates opens come before closes. For length, zero-width gaps don't matter.

## Definitions
| Term | Definition |
|---|---|
| Sweep line | Processing geometric events in sorted order while maintaining a running state |
| Event | An endpoint tagged with its effect on the state (+1 open, −1 close) |

## Worked examples
- Union length: sort the events, sweep, sum `x[i] - x[i-1]` whenever c > 0.
- Same skeleton, different state (our extensions for lessons, not on the page): **maximum overlap / minimum meeting rooms** = the maximum value of c during the sweep (tie order then matters: close before open if [a,b) intervals may touch); **merge intervals** = emit an interval each time c returns to 0.

## Common misconceptions / pitfalls
- Tie-breaking at equal coordinates changes overlap *counts* (not union length) — decide whether touching intervals overlap and sort accordingly (our note).

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None.

## Usefulness for teaching
Gives a citable basis for the interval-sweep pattern (subtopic 9 / 17). The merge-intervals and meeting-rooms variants are our derivations and must be marked as such in lessons. Difficulty 2.
