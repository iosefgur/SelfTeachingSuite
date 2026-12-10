---
id: S010
title: "cp-algorithms — Depth First Search; Finding a cycle in a graph"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/graph/depth-first-search.html ; https://cp-algorithms.com/graph/finding-cycle.html"
published: "unknown (wiki)"
accessed: 2026-12-10
reliability: B
subtopics: ["T12 BFS and DFS", "T14 Topological sort and DFS colours"]
---
## Overview
DFS traversal and cycle detection with three colours (directed) or a parent check (undirected). New research for this collection.

## Key concepts
- **DFS** — go as deep as possible, then backtrack; O(n+m). Visited array is enough for plain traversal; three states (unvisited, in progress, finished) support more.
- **Entry/exit times** — ancestor test in O(1): i is an ancestor of j when i's interval contains j's.
- **Directed cycle** — white = unvisited, gray = on the current DFS path, black = finished. Meeting a gray vertex means a back edge, hence a cycle. O(n+m).
- **Undirected cycle** — pass the parent along and skip the tree edge back to it; any other edge to a visited vertex means a cycle; no gray/black distinction is needed.
- **Restoring the cycle** — keep parents; from the current vertex follow them to the target of the back edge.
- **Applications** — topological sort by decreasing exit time, components, SCC, bridges.
- **Not discussed** — recursion depth limits (ours: very deep graphs need an iterative DFS or BFS).

## Definitions
| Term | Definition |
|---|---|
| Back edge | Edge from a vertex to an ancestor still on the DFS path |

## Worked examples
- Course schedule check: run coloured DFS over prerequisite edges; any gray hit means impossible (ours).

## Common misconceptions / pitfalls
- Using the undirected rule (visited = cycle) on a directed graph: a cross edge to a black vertex is not a cycle.
- Forgetting to start DFS from every unvisited vertex.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 9. Complements S011 (Kahn). Difficulty 2.
