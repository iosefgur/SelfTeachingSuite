---
id: S005
title: "cp-algorithms — Minimum stack / Minimum queue"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/data_structures/stack_queue_modification.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["T09 Monotonic stack", "T11 Sliding window and its monotone precondition"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S032 (accessed 2026-11-21). Min stack, min queue via monotonic deque or two stacks, and sliding-window minimum.

## Key concepts
- **Min stack** — store (value, min of everything below and this value); push/pop/min O(1) worst case.
- **Min queue, monotonic deque** — keep only elements that can still become the minimum, non-decreasing from front to back. On push pop larger elements from the back; the front is the minimum; on pop remove the front only if it equals the leaving value. O(1) amortized.
- **Variant with indices** — store (value, index) so the caller need not pass the leaving value.
- **Two stacks** — push to A, pop from B; when B is empty move A into B. min = min(minA, minB); amortized O(1), all elements stored.
- **Sliding-window minimum** — N pushes and N-M+1 reads, O(N) total.

## Definitions
| Term | Definition |
|---|---|
| Amortized O(1) | Total cost over N operations is O(N) although one operation may be larger |

## Worked examples
- Sliding-window minimum with window M on N values: O(N) with the deque (paraphrased).

## Common misconceptions / pitfalls
- Assuming the deque stores every element; dominated ones are dropped.
- Calling the queue minimum O(1) worst case (it is amortized).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
The page does not cover 'next greater element'; see S006. In C++ use std::deque<int> of indices (ours).

## Usefulness for teaching
Days 5 and 8 (LeetCode 239, 862 deque part). Difficulty 2.
