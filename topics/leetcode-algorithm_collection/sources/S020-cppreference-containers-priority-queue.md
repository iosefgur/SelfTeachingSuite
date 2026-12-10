---
id: S020
title: "cppreference — Containers library; std::priority_queue"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/container ; https://en.cppreference.com/w/cpp/container/priority_queue"
published: "living pages"
accessed: 2026-11-21
reliability: A
subtopics: ["T07 Hash and ordered containers", "T08 Heap and multiset"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S018 (accessed 2026-11-21; <bit> part moved to S018 here). Container catalogue with iterator invalidation and priority_queue.

## Key concepts
- **Sequence** — array, vector, deque, forward_list, list. (inplace_vector and hive are C++26: not for a C++20 course.)
- **Ordered associative** — set, multiset, map, multimap; O(log n) search; node-based.
- **Unordered** — unordered_set/map (+ multi): O(1) average, O(n) worst case.
- **Adaptors** — stack, queue, priority_queue (flat_set/map are C++23).
- **Invalidation** — vector: insertion invalidates all if capacity changes; erase invalidates at/after the point. list and ordered associative containers: erase invalidates only the erased elements. Unordered: insertion invalidates iterators only on rehash, references stay valid.
- **priority_queue<T, Container=vector<T>, Compare=less<T>>** — max-heap by default; top O(1); push/emplace/pop O(log n). Min-heap: priority_queue<int, vector<int>, greater<int>>. The comparator returns true when its first argument should come out later.
- **No arbitrary erase** — priority_queue offers only top/push/pop; deleting a middle element needs lazy deletion or a multiset/set (S023).

## Definitions
| Term | Definition |
|---|---|
| Max-heap | top() is the largest element |

## Worked examples
- Min-heap of K items for the K-th largest: push every value, pop when size exceeds K (ours).

## Common misconceptions / pitfalls
- Expecting priority_queue to be a min-heap by default.
- Keeping iterators across vector insertion.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 4. Difficulty 1-2.
