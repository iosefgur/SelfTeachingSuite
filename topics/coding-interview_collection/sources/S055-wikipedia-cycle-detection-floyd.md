---
id: S055
title: "Wikipedia — Cycle detection (Floyd's tortoise and hare; Brent's algorithm)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Cycle_detection"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["Linked lists", "Big O / complexity", "Decision principle 10: fast and slow pointers"]
---
## Overview
Precise statement of Floyd's algorithm with its three phases and why it works, plus Brent's variant and the hash-table alternative. S011 only sketches the runner technique (middle, k-th from end, cycle detection). Read through a summarising fetch tool.

## Key concepts
- **Setting** — a sequence x0, f(x0), f(f(x0))... that eventually cycles; μ = index where the cycle starts, λ = cycle length. For a linked list, f = "next".
- **Phase 1** — tortoise moves 1 step, hare 2 steps per iteration until they are equal; they meet inside the cycle. Meeting is guaranteed because for i ≥ μ, x_i = x_{2i} exactly when i is a multiple of λ, and the hare gains one position per step.
- **Phase 2 (cycle start μ)** — put the tortoise back at the start; move both one step at a time; the first equality is at index μ.
- **Phase 3 (cycle length λ)** — keep the tortoise still and step the hare until it returns.
- **Complexity** — O(λ+μ) steps, O(1) memory.
- **Brent's algorithm** — one pointer teleports to the other at powers of two; finds λ directly; fewer function evaluations (the article reports about 36% faster on average).
- **Hash-table alternative** — stop at the first repeated value: λ+μ steps but O(λ+μ) memory, and values must be hashable/orderable.
- **Middle node and k-th from end (not from this page; S011 and ours)** — when fast reaches the end, slow is at the middle; to get the k-th from the end advance a leader k nodes first, then move both.
- **Recognition (ours)**: singly linked list, O(1) extra space demanded; any "function iterated until it repeats" (e.g., digit-sum sequences) or an array used as next-pointers.

## Definitions
| Term | Definition |
|---|---|
| μ | Index of the first element that lies on the cycle |
| λ | Length of the cycle |
| Tortoise / hare | Slow (1 step) and fast (2 steps) pointers |

## Worked examples
- Sequence 2,0,6,3,1,6,3,1,... (our construction): μ = 2, λ = 3: phases give meeting inside {6,3,1}, then restart gives μ = 2, then hare walk gives λ = 3.
- Linked list loop (ours): list of 6 nodes where node 6 points to node 3: slow/fast meet; resetting slow to head and moving both by one meets at node 3.

## Common misconceptions / pitfalls
- Phase 1 assumes a cycle exists; on an acyclic list the fast pointer must be checked for null (`fast && fast->next`) or the loop never ends/crashes. The article notes Brent's loop never terminates without a cycle.
- The meeting point is **not** the cycle start; Phase 2 is needed.
- Algorithms that only bound μ may return a multiple of λ. (article)
- The attribution to Floyd is uncertain (Knuth 1969). (article)

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
None found. S011 gives the same technique informally.

## Usefulness for teaching
Principle 10; difficulty 2. Complements S011 (problems 2.2, 2.6, 2.8).
