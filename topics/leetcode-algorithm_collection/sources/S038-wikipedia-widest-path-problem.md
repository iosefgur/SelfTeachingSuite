---
id: S038
title: "Wikipedia — Widest path problem (bottleneck / minimax paths)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Widest_path_problem"
published: "living page"
accessed: 2026-12-10
reliability: B
subtopics: ["T15 Dijkstra", "T13 DSU", "T20 Binary search on the answer"]
---
## Overview
Encyclopedia article on paths whose quality is the minimum (widest path) or, reversed, the maximum (minimax path) edge weight rather than the sum. Resolves RR-002.

## Key concepts
- **Minimax path** — minimise the largest edge on the path; it is the widest-path problem with all comparisons flipped (or weights negated).
- **Dijkstra variant** — most shortest-path algorithms adapt by replacing "sum of weights" with the bottleneck combine (max for minimax); the greedy finalisation order still works because extending a path never lowers its max.
- **MST link** — in an undirected graph, the minimax path between two vertices lies on the minimum spanning tree; this is why Kruskal plus DSU (S008) answers such queries.
- **Complexity** — single source with presorted edges is linear; in general the heap-based variant costs like ordinary Dijkstra.

## Definitions
| Term | Definition |
|---|---|
| bottleneck of a path | the extreme (min or max) edge weight along it |

## Worked examples
Grid cell cost = height, path cost = maximum height visited (LeetCode 778 type): Dijkstra with key = max(current key, cell) gives the answer; alternatives are DSU adding cells in increasing height until start and end connect, or binary search on T with BFS restricted to cells <= T (S003, S009). The mapping to 778 is ours.

## Common misconceptions / pitfalls
- Using a sum in the relaxation instead of max. Directed graphs lose the MST shortcut.

## Notable quotes
none

## Conflicts with other sources
None; S009 covers sums only.

## Usefulness for teaching
ST11 final-exam minimax question; medium to hard level; read only the Dijkstra and MST paragraphs.
