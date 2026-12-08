---
id: S051
title: "cp-algorithms — Binary Search; cppreference — std::lower_bound"
authors: "cp-algorithms contributors; cppreference.com contributors"
type: web
location: "https://cp-algorithms.com/num_methods/binary_search.html ; https://en.cppreference.com/w/cpp/algorithm/lower_bound"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: B
subtopics: ["Sorting & searching", "Big O / complexity", "Arrays & strings & hash tables", "Decision principle 2: binary search / two pointers for sorted input"]
---
## Overview
How to run binary search beyond "find a value in a sorted array": on any monotone yes/no predicate (binary search on the answer), with lower/upper bound semantics, and the C++ library equivalents. cp-algorithms is B-rated (community, well maintained); the cppreference part is A-rated. Read through a summarising fetch tool.

## Key concepts
- **Predicate form** — if f(i) is 0...0 then 1...1, binary search finds the switch point. Keep sentinels l = -1 (f false) and r = n (f true) that are never evaluated; loop while r - l > 1; set m = midpoint; if f(m) then r = m else l = m. Invariants: f(l)=0, f(r)=1. (cp-algorithms)
- **Binary search on the answer** — when "can we achieve X?" is monotone in X, search over X and test feasibility with a linear-time check. The page's example maximises an average via a prefix-sum feasibility test. Complexity = (#steps) × (cost of the check).
- **lower_bound / upper_bound** — first element ≥ k / first element > k. `std::lower_bound` returns the first element not ordered before the value (`last` if none); requires the range to be *partitioned* for the predicate (normally sorted); at most log2(N)+O(1) comparisons. (cppreference)
- **`equal_range`** gives both bounds, i.e. the run of equal elements.
- **Containers** — on non-random-access iterators the walk is linear; for `std::set`/`std::map` use the member `lower_bound`. (cppreference)
- **Real-valued search** — works for continuous monotone-crossing functions; stop by iteration count or precision δ, costing O(log((R-L)/δ)).
- **Recognition signals (ours, from the above)**: sorted or rotated array; "minimum X such that ..." / "maximum value of the minimum ..." with a greedy feasibility check; peak finding; first/last position.

## Definitions
| Term | Definition |
|---|---|
| Partitioned range | All elements for which a predicate is true come before all for which it is false |
| Lower bound | Position of the first element ≥ key |
| Upper bound | Position of the first element > key |

## Worked examples
- Insert position of 3 in {1,2,4,5,5,6}: `lower_bound` returns the element 4 (index 2) (cppreference example).
- Minimum shipping capacity (ours): feasibility "all packages fit in D days with capacity C" is monotone in C; search C between max(weight) and sum(weight), check greedily in O(n); total O(n log sum).
- Safe midpoint: `l + (r - l) / 2` or `std::midpoint` (C++20); `(l+r)/2` can overflow (cp-algorithms).

## Common misconceptions / pitfalls
- Overflow in `(l+r)/2`; reading `A[-1]` or `A[n]`; off-by-one between lower bound, upper bound and "last ≤ k" — decide which of l or r holds the answer. (cp-algorithms)
- Calling `std::lower_bound` on an unsorted range is undefined behaviour (precondition above).
- **Limits of "sorted ⇒ binary search / two pointers" (ours, derived):** (a) if all pairs or all matches must be reported, output size dominates; (b) sorting loses original indices, so "return indices" tasks need pairs or a hash map; (c) the predicate must truly be monotone — feasibility checks that are not monotone break the search; (d) sorted input with K-closest can be solved with a heap, but binary search for the window start is cheaper (S050); (e) unsorted does not forbid binary search (peak finding) and two pointers can work on unsorted data only with a monotone invariant (S033).

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
None found. S021 teaches the basic search; S033 covers two pointers.

## Usefulness for teaching
Principle 2; difficulty 2–3. Note: the cp-algorithms page lists LeetCode practice problems (Search Insert Position, Find First and Last Position, Find Peak Element, Search in Rotated Sorted Array, among others) which overlap with the catalogue S059.
