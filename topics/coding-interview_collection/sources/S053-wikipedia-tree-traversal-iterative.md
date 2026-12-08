---
id: S053
title: "Wikipedia — Tree traversal (iterative depth-first and breadth-first sections)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Tree_traversal"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["Trees, heaps, tries & graphs", "Stacks & queues", "Recursion & dynamic programming", "Decision principle 5: recursion to explicit stack"]
---
## Overview
The article's implementation sections for pre-, in- and post-order traversal with an explicit stack and level-order with a queue. Only these sections were requested from the fetch tool. S013 covers the recursive traversals; S017 and S012 mention converting recursion to iteration only in passing.

## Key concepts
- **Why a stack works** — the stack holds exactly what the call stack would hold: the ancestors still to be finished. Space is O(h), h = tree height (O(n) for a skewed tree).
- **Pre-order, iterative** — push the root; pop, visit, push right child then left (so left pops first).
- **In-order, iterative** — go left pushing nodes until null; pop, visit, move to its right child; loop while the stack is non-empty or the current node exists.
- **Post-order, iterative (one stack)** — descend left pushing; at a node without a left child look at the stack top: if it has a right child not equal to `lastNodeVisited`, go into the right subtree; otherwise visit, pop, set `lastNodeVisited`. (Another common version, ours: reverse a root-right-left pre-order.)
- **Level order** — queue instead of stack; space up to the widest level.
- **Constant-space variants** — parent pointers or Morris threading remove the stack (named in the article; not detailed here).
- **General recipe (ours)** — every recursive call becomes a stack frame object (arguments + "stage"); post-order needs the stage because work happens after both children.

## Definitions
| Term | Definition |
|---|---|
| Explicit stack | A user-managed stack replacing the call stack |
| lastNodeVisited | Marker telling post-order whether we return from left or right |

## Worked examples
- In-order of BST {2,1,3} (ours): push 2, push 1, pop 1 (visit), right of 1 null → pop 2 (visit), go right to 3, push 3, pop 3 (visit) → 1,2,3.

## Common misconceptions / pitfalls
- Pushing left before right in iterative pre-order reverses the order. (article)
- Post-order is the hardest: forgetting the `lastNodeVisited` check loops forever or re-enters the right child.
- Deep recursion (skewed tree, long lists) risks stack overflow in the recursive version; see S047 for the C++ `unique_ptr` case.
- "Every recursion can be made iterative" is true in principle, but sometimes (memoised DP, mutual recursion) it is clearer to convert to bottom-up tabulation (S017) rather than simulate frames. (ours)

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
None found.

## Usefulness for teaching
Principle 5, difficulty 2. Only the sections named above were read.
