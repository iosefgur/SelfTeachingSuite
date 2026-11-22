---
id: S032
title: "Minimum stack / Minimum queue"
authors: "cp-algorithms.com contributors"
type: web
location: "https://cp-algorithms.com/data_structures/stack_queue_modification.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Stacks & queues", "Arrays & strings & hash tables", "Big O / complexity"]
---
## Overview
Short article on augmenting a stack and a queue so that the minimum is available in O(1), including the monotonic-deque technique, applied to the sliding-window minimum. Gives subtopic 5 a second source (it was CTCI-only: S012 3.2 "stack min", 3.4 "queue via stacks").

## Key concepts
- **Min stack** — store pairs (value, minimum of this value and everything below it). Push, pop and min are O(1) in the worst case. (The same idea as CTCI 3.2, S012.)
- **Min queue, method 1 (monotonic deque)** — keep only the elements that could still become the minimum, in non-decreasing order. On push, pop larger elements from the back; the front is the minimum. On pop, remove the front only if it equals the value leaving the queue. O(1) amortized, because each element enters and leaves once. Drawback: not every element is stored.
- **Method 2** — the same, but store (value, insertion index) so the caller doesn't need to pass the value being removed.
- **Method 3 (two min-stacks)** — push onto stack A, pop from stack B. When B is empty, move all of A into B (this reverses the order). min = min(minA, minB). O(1) amortized, and every element is stored. (The same structure as CTCI 3.4, with minimums added.)
- **Sliding-window minimum** — for every length-M window of an array of N elements: push the next element, pop the oldest, read the minimum. O(N) in total.

## Definitions
| Term | Definition |
|---|---|
| Monotonic deque/queue | A deque kept in sorted order by discarding dominated elements on insert |
| Amortized O(1) | O(N) in total over N operations, although a single operation may cost more |

## Worked examples
- Sliding-window minimum with method 1 on an array of length N and window M: N pushes and N−M+1 reads, O(N) in total.

## Common misconceptions / pitfalls
- Assuming that the monotonic queue holds every element (method 1 drops dominated ones).
- Calling the queue minimum O(1) worst case — for the queue variants it is amortized.

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None; agrees with S012 and S033.

## Usefulness for teaching
Core source for the "monotonic stack/deque" pattern (subtopic 5) and a bridge to sliding windows (subtopic 3). In C++, use a `std::deque<int>` of indices. Note: the article does not cover the "next greater element" monotonic-stack pattern directly. A lesson can derive it as an application of the same invariant, labelled as our extension.
