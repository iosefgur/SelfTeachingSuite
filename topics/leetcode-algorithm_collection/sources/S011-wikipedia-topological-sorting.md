---
id: S011
title: "Wikipedia — Topological sorting"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Topological_sorting"
published: "living page"
accessed: 2026-12-10
reliability: B
subtopics: ["T14 Topological sort and DFS colours"]
---
## Overview
Kahn's algorithm and the DFS alternative, with cycle detection and uniqueness. New research (the coding-interview collection only had the cp-algorithms DFS version).

## Key concepts
- **Kahn** — put all vertices with no incoming edges in a set S; repeatedly remove one, append to the output, delete its outgoing edges; neighbours whose in-degree reaches 0 join S.
- **Cycle detection** — if edges remain after S is empty, a cycle exists and no order exists (output shorter than n).
- **Complexity** — O(|V|+|E|).
- **DFS version** — temporary mark while in progress, permanent mark when done; prepend finished vertices; meeting a temporary mark means a cycle.
- **Uniqueness** — the order is unique only when consecutive vertices are joined by edges (a Hamiltonian path); otherwise several valid orders exist. Using a queue vs stack for S changes which order comes out.

## Definitions
| Term | Definition |
|---|---|
| DAG | Directed acyclic graph; exactly the graphs that have a topological order |

## Worked examples
- Courses with prerequisites: edges prereq -> course; the number of vertices output by Kahn equals n iff all courses can be finished (ours).

## Common misconceptions / pitfalls
- Reading the result as the only valid order.
- Treating missing vertices (isolated courses) incorrectly: they have in-degree 0 and must be queued.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
S012 (DFS version) assumes a DAG and omits cycle checks; this page covers them.

## Usefulness for teaching
Day 9. Difficulty 2.
