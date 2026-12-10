---
id: S008
title: "cp-algorithms — Disjoint Set Union"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/data_structures/disjoint_set_union.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["T13 DSU"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S030 (accessed 2026-11-21). Union-find with path compression and union by size/rank.

## Key concepts
- **Operations** — make_set, find_set (root = representative), union_sets (link roots if different).
- **Naive** — chains can degrade to a list, so one find is O(n).
- **Path compression** — re-point visited nodes to the root; O(log n) average alone.
- **Union by size/rank** — attach the smaller tree below the larger; O(log n) alone.
- **Both** — amortized O(alpha(n)) per operation (inverse Ackermann, ≤ 4 in practice); a single call may still cost O(log n).
- **Per-set data at the root** — component size, parity to the root (online bipartiteness check).
- **Scope (ours, plan section 3)** — detects cycles in undirected graphs only; directed graphs need DFS colours or Kahn (S010, S011).

## Definitions
| Term | Definition |
|---|---|
| Representative | Root of a set's tree; equal representatives mean same set |

## Worked examples
- Redundant edge: while adding edges, if find(u) == find(v) the edge closes a cycle (ours).

## Common misconceptions / pitfalls
- Using DSU for directed-cycle detection (wrong).
- Forgetting to find() both endpoints before comparing.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 9. Difficulty 2.
