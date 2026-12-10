---
id: S009
title: "cp-algorithms — Breadth-first search; Dijkstra; Dijkstra on sparse graphs"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/graph/breadth-first-search.html ; https://cp-algorithms.com/graph/dijkstra.html ; https://cp-algorithms.com/graph/dijkstra_sparse.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["T12 BFS and DFS", "T15 Dijkstra"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S031 (accessed 2026-11-21). BFS by layers, dense Dijkstra, and sparse Dijkstra with set or priority_queue.

## Key concepts
- **BFS** — queue plus visited; vertices are reached in layers of edge count, so the first visit is along a fewest-edges path. O(n+m); keep dist[] and parent[]; rebuild a path from the target by walking parents.
- **BFS uses** — components, state-space puzzles (states as vertices), 0-1 BFS with a deque.
- **Dijkstra requirement** — non-negative edge weights. Dense version O(n^2 + m): pick the unmarked vertex with smallest d, mark it, relax edges.
- **Proof idea** — when v is chosen, the true shortest path leaves the marked set at some unmarked p with d[p] ≤ d[v]; non-negative weights give l[p] ≤ l[v].
- **Sparse version** — std::set of (dist, v) with erase-and-insert, or std::priority_queue with lazy deletion (skip popped pairs whose stored distance differs from d[v]). Both O(m log n). Without the stale check the cost can grow to O(nm).
- **priority_queue is a max-heap** — use std::greater<> or negate distances.

## Definitions
| Term | Definition |
|---|---|
| Lazy deletion | Leave outdated heap entries and skip them when popped |

## Worked examples
- Grid shortest path: cells as vertices, four neighbours as edges, BFS from the start (ours).

## Common misconceptions / pitfalls
- Using BFS on weighted edges.
- Using INT_MAX as infinity and adding a weight to it (overflow, ours).
- Negative edges break Dijkstra.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 9. Difficulty 2. Does not cover DFS.
