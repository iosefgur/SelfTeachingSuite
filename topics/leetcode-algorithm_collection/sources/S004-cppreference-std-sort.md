---
id: S004
title: "cppreference — std::sort"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/sort"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T02 Sorting, binary search, lower_bound/upper_bound"]
---
## Overview
Reference for the standard sort used in Step 2 ('is the data sortable?'). New research for this collection.

## Key concepts
- **Iterators** — needs random-access iterators; std::list has its own member sort.
- **Comparator** — must be a strict weak ordering; returning true for equal elements (<=) breaks the requirement and is undefined behaviour. (The page states the Compare requirement; the '<=' warning is our inference.)
- **Complexity** — O(N log N) comparisons (worst case required since LWG 713; libc++ implemented it only in LLVM 14).
- **Not stable** — equivalent elements may be reordered; use std::stable_sort to keep order.
- **C++20** — std::ranges::sort takes a range; comparison defaults to std::less.

## Definitions
| Term | Definition |
|---|---|
| Strict weak ordering | comp(a,a) is false, and equivalence is transitive; required of sort comparators |

## Worked examples
- Sort pairs by second then first with a lambda returning (a.second != b.second) ? a.second < b.second : a.first < b.first (ours).

## Common misconceptions / pitfalls
- Sorting destroys original indices: sort pairs (value, index) if positions matter (ours).
- A comparator using <= can crash on equal elements.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 2. Short, A-rated; pair with S003 for binary search.
