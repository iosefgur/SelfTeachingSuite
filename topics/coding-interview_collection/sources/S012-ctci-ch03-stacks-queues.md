---
id: S012
title: "Cracking the Coding Interview, 6th ed. — Chapter 3: Stacks and Queues (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 3"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Stacks & queues", "Linked lists", "Trees, heaps, tries & graphs", "Object-oriented design", "Recursion & dynamic programming"]
---
## Overview
Chapter 3 defines stacks (LIFO) and queues (FIFO), shows linked-list implementations of both, and names their main uses (stacks for backtracking/iterative versions of recursion; queues for BFS and caches). Six problems follow (extract lines ~4752–4996; solutions ~12035–12948), mostly "build a data structure with extra guarantees" questions where the point is clean API design and invariants.

## Key concepts
- **Stack** — operations push, pop, peek (top), isEmpty; O(1) push/pop because nothing shifts; no O(1) random access. Can be a singly linked list where push/pop both happen at the head.
- **Queue** — add (enqueue at the back), remove (dequeue at the front), peek, isEmpty. As a linked list: add at one end, remove at the other; keep **both first and last** pointers. The book warns that updating `first`/`last` (especially emptying the queue → `last = null`) is the classic bug.
- **Uses** — stack: temporarily pushing state while recursing and popping on backtrack; converting recursion to iteration (suggested exercise). Queue: BFS frontier (process nodes in discovery order); caches.
- **Invariant tracking for O(1) queries** — the min-stack insight: the minimum only changes when a smaller element is pushed, and popping returns the stack to an earlier state whose minimum is known → store "min so far" per element or in a second stack.
- **Amortized lazy transfer** — two-stack queue moves elements from the "newest" stack to the "oldest" stack only when the latter is empty, so each element is moved at most once.
- **C++ mapping (ours, see S018)** — `std::stack<T>` (adaptor; default underlying `std::deque`; `top()` and `pop()` are separate, `pop()` returns void), `std::queue<T>` (`front()`, `back()`, `push()`, `pop()`), `std::deque` for both ends, `std::priority_queue` for heaps (ch. 4). Calling `top()/front()` on an empty adaptor is undefined behaviour — not an exception as in the book's Java.

## Definitions
| Term | Definition |
|---|---|
| LIFO / FIFO | Last-in-first-out (stack) / first-in-first-out (queue). |
| Container adaptor | (C++) A class wrapping another container to expose a restricted interface (`stack`, `queue`, `priority_queue`). |
| Rollover / left shift | (3.3 follow-up) Moving the bottom element of each later sub-stack down to keep earlier sub-stacks full. |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 3.1 | k stacks in one array | Host three stacks in a single array | Fixed equal partitions with per-stack size (simple); flexible variant grows partitions and shifts, treating the array as circular (too much code for an interview — sketch it) | O(1) push/pop (fixed) / O(n) total | 2 |
| 3.2 | Stack with O(1) min | push/pop/min all constant time | Each entry stores min beneath it, or a second stack that only receives new minima (push when ≤ current min, pop when equal) | O(1) / O(n) | 1 |
| 3.3 | Set of capped stacks | Behave like one stack but split into fixed-capacity sub-stacks; follow-up pop from a given sub-stack | List of stacks; push to last (create new if full), pop from last (remove if empty); popAt either leaves gaps or "rolls over" bottoms leftward (needs removeBottom → doubly linked nodes) | O(1) push/pop; popAt O(n) with rollover | 2 |
| 3.4 | Queue from two stacks | FIFO via two LIFOs | "newest" stack for pushes, "oldest" stack for pops; transfer lazily only when oldest is empty | O(1) amortized / O(n) | 1 |
| 3.5 | Sort a stack with one helper stack | Smallest on top using only one extra stack | Insertion sort: pop element into a temp variable, move larger elements from helper back to original, place element, repeat | O(N²) / O(N) | 2 |
| 3.6 | Two-kind FIFO shelter | Dequeue oldest overall or oldest of a kind | One queue per kind + arrival order stamp; dequeueAny compares the two heads; common base class | O(1) / O(n) | 1 |

## Worked examples
1. **Min-stack trace (3.2):** push 5, 6, 3, 7 → mins 5, 5, 3, 3; pop 7 → min 3; pop 3 → min returns to 5. The second-stack variant stores only 5, 3 — far less space when the first element is the global minimum.
2. **Two-stack queue (3.4):** enqueue 1, 2, 3 onto *newest*; first dequeue transfers to *oldest* (top = 1) and pops 1; enqueue 4 goes to newest; dequeues 2, 3 come from oldest without transfer; only then is 4 transferred. Each element crosses once → O(1) amortized.
3. **Sort stack (3.5):** the helper stack is kept sorted (largest on top). To insert 5 when the helper holds 12, 8, 3 (top to bottom): pop 5 into a temp, move 12 and 8 back onto the original stack, push 5 onto the helper; 8 and 12 are then popped again and land above 5 with no extra shuffling. When the original is empty, the helper is sorted; moving it back gives smallest on top.
4. **C++ min-stack sketch (ours):** `std::stack<int> s, mins;` push: `s.push(x); if (mins.empty() || x <= mins.top()) mins.push(x);` pop: `if (s.top() == mins.top()) mins.pop(); s.pop();` — using `<=` matters for duplicate minima.

## Common misconceptions / pitfalls
- Forgetting to reset `last` when the queue empties (linked implementation).
- Min-stack with a single `minValue` member: popping the min forces an O(n) rescan, breaking the O(1) requirement.
- Min-stack second stack with `<` instead of `<=` loses duplicate minima.
- Eager transfer in two-stack queue (moving everything back and forth every operation) — correct but wasteful.
- In C++, `pop()` returns nothing; read `top()` first, and check `empty()` because there is no exception on underflow.
- The book reassures that forgetting exact API names is acceptable; interviewers care about the big picture.

## Notable quotes (≤ 2, attributed, with page/section)
- "It is especially easy to mess up the updating of the first and last nodes in a queue." — McDowell, ch. 3, "Implementing a Queue".

## Conflicts with other sources
None found.

## Usefulness for teaching
Good, compact day: implement a stack/queue on a linked list in C++, then min-stack and queue-via-stacks (both short, testable, difficulty 1). 3.1 and 3.3 are better as design discussions than full code. Bridges to BFS (S013) and to the recursion→iteration transformation (S017). Gaps: no monotonic-stack or deque sliding-window patterns, no parenthesis-matching/expression evaluation problem (classic stack uses) — would need another source.
