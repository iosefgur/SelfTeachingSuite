---
id: S003
title: "cp-algorithms — Binary Search; cppreference — std::lower_bound"
authors: "cp-algorithms contributors; cppreference contributors"
type: web
location: "https://cp-algorithms.com/num_methods/binary_search.html ; https://en.cppreference.com/w/cpp/algorithm/lower_bound"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: B
subtopics: ["T02 Sorting, binary search, lower_bound/upper_bound", "T20 Binary search on the answer"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S051 (accessed 2026-12-08). Predicate-form binary search, binary search on the answer, and the C++ lower_bound family.

## Key concepts
- **Predicate form** — if f(i) is 0..0 then 1..1, find the switch. Keep sentinels l = -1 (false) and r = n (true), never evaluated; while r - l > 1: m = midpoint; if f(m) r = m else l = m. Invariants f(l)=0, f(r)=1.
- **Binary search on the answer** — when 'is X enough?' is monotone in X, search X and test with a linear check. Cost = steps × check cost. The page example maximises an average using a prefix-sum check.
- **lower_bound / upper_bound** — first element ≥ k / first element > k; range must be partitioned for the predicate (usually sorted); at most log2(N)+O(1) comparisons. `equal_range` gives both.
- **Containers** — on non-random-access iterators the walk is linear; for set/map use the member lower_bound.
- **Real-valued search** — stop by iteration count or precision; O(log((R-L)/delta)).
- **Recognition (ours)** — sorted or rotated array; 'minimum X such that ...' with a greedy check; peak finding; first/last position.

## Definitions
| Term | Definition |
|---|---|
| lower_bound | First position whose element is not ordered before the key (>= key) |
| upper_bound | First position whose element is ordered after the key (> key) |

## Worked examples
- Count of value v in a sorted vector: upper_bound(v) - lower_bound(v) (ours).

## Common misconceptions / pitfalls
- Computing mid as (l+r)/2 with huge indices can overflow; use l + (r-l)/2 (ours, standard).
- Using the list member vs free function on std::set (free function is linear).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Days 2 and 12. Supplies both the library call and the template; difficulty 1-2.
