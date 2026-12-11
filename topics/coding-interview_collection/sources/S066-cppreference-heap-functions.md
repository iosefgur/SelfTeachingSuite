---
id: S066
title: "cppreference: std::make_heap; std::push_heap; std::pop_heap"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/make_heap ; .../push_heap ; .../pop_heap"
published: "unknown (wiki)"
accessed: 2026-12-11
reliability: A
subtopics: ["DP-1 Heap for top/min/max/closest K", "Trees, heaps, tries & graphs"]
---
## Overview
RR-005(c). Manual heap algorithms on random-access ranges (`<algorithm>`, constexpr since C++20), the machinery behind `priority_queue` (S018).

## Key concepts
- **`make_heap(first,last[,comp])`** — rearranges the range into a max heap under `operator<` (`std::less{}` since C++20); pass `std::greater<>{}` for a min heap. At most 3N comparisons (linear).
- **`push_heap`** — range's last element is the new one; precondition: `[first,last-1)` is already a heap (else UB). At most log N comparisons.
- **`pop_heap`** — swaps `*first` with `*(last-1)` and re-heapifies `[first,last-1)`; the maximum ends at `last-1`; call `pop_back()` to remove. Range must be a non-empty valid heap. At most 2 log N comparisons.
- Requires random-access iterators and swappable, movable elements. Related: `sort_heap`, `is_heap`, `priority_queue`.
- Comparator semantics: `comp(a,b)` true means a is "less"; the "largest" element sits first, so a min heap needs `greater`.

## Definitions
| Term | Definition |
|---|---|
| Heap (cppreference) | first element is the largest under the ordering; each element not less than its children, relative to the comparator |

## Worked examples
`v{3,2,4,1,5,9}` -> `make_heap` -> `[9,5,4,1,2,3]`; with `greater<>` -> `[1,2,4,3,5,9]`. From heap `{9,5,4,1,1,3}`: `push_back(6); push_heap` -> `{9,5,6,1,1,3,4}`; `pop_heap` -> `[5,3,4,1,1,9]`, then `back()` = 9, `pop_back()`.

## Common misconceptions / pitfalls
Calling `push_heap` without first `push_back`; `pop_heap` does not shrink the container; heap order is not sorted order.

## Notable quotes
None.

## Conflicts with other sources
None.

## Usefulness for teaching
Subtopic 18 top-K: lets a lesson show a fixed-size min-heap by hand without `priority_queue`. Difficulty 2.
