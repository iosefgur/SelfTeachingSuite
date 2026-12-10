---
id: S012
title: "cp-algorithms — Topological Sorting"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/graph/topological-sort.html"
published: "unknown (wiki)"
accessed: 2026-12-08
reliability: B
subtopics: ["T14 Topological sort and DFS colours"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S058 (topological part; accessed 2026-12-08). DFS-based topological sort.

## Key concepts
- **Definition** — order in which every edge goes forward; exists only for DAGs; not unique.
- **DFS version** — DFS from every unvisited vertex, append a vertex when it finishes, reverse the list.
- **Caveat** — the page's code assumes a DAG and does not detect cycles; add colours (S010) or use Kahn (S011).
- **Recognition (ours)** — 'prerequisites', 'build order', 'dependencies', 'can all tasks be finished'.
- Practice problems on the page are SPOJ/UVA/CSES/Codeforces, none LeetCode.

## Definitions
| Term | Definition |
|---|---|
| Topological order | A linear order of the vertices consistent with all edge directions |

## Worked examples
- Order tasks A->B, A->C, B->D, C->D: A B C D or A C B D are both valid (ours).

## Common misconceptions / pitfalls
- Running it on a cyclic graph and trusting the output.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
See S011.

## Usefulness for teaching
Day 9. Difficulty 2.
