---
id: S058
title: "USACO Guide — Prefix Sums; cp-algorithms — Topological Sorting (extension patterns)"
authors: "USACO Guide contributors; cp-algorithms contributors"
type: web
location: "https://usaco.guide/silver/prefix-sums ; https://cp-algorithms.com/graph/topological-sort.html"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: B
subtopics: ["Arrays & strings & hash tables", "Trees, heaps, tries & graphs", "Extension patterns beyond the 10 decision principles"]
---
## Overview
**Extension** patterns that complement the ten rules; marked as such because they are not in the proposal. Monotonic stack/queue is already covered by S032/S033, interval greedy by S035/S034, and are not repeated. Read through a summarising fetch tool.

## Key concepts
- **Prefix sums (extension)** — prefix[0]=0, prefix[k]=prefix[k-1]+a[k]; sum of a[L..R] = prefix[R] − prefix[L−1]. O(N) preprocessing, O(1) per query, O(N+Q) total vs O(NQ). Works for any invertible operation (e.g. XOR). (USACO Guide)
- **Recognition (ours)**: repeated range-sum queries; "subarray with sum K" (combine with a hash map of prefix counts: count earlier prefixes equal to current−K); "sum of all but one" (prefix × suffix).
- **Not on the fetched page**: 2-D prefix sums, difference arrays, overflow advice and the hash-map subarray trick were *not* present; they appear in CTCI (S013 prefix-sum-with-hash-map, S010) or are ours. Use 64-bit sums (ours).
- **Topological sort (extension)** — for a directed graph, an order where every edge goes forward. DFS version: run DFS from every unvisited vertex, append a vertex when its DFS finishes, reverse the list. Exists only for a DAG; not unique. (cp-algorithms)
- **Cycle caveat** — the cp-algorithms code assumes a DAG and does not detect cycles; to answer "is there a valid order" add a colour/state check (ours) or use Kahn's in-degree method, which the page does not describe (S013 CTCI 4.7 describes a build-order approach).
- **Recognition (ours)**: "prerequisites", "build order", "dependencies", "can all tasks be finished".
- Practice problems listed on the page are SPOJ/UVA/CSES/Codeforces only; no LeetCode ones.

## Definitions
| Term | Definition |
|---|---|
| Prefix sum | Running total of the first k elements |
| DAG | Directed acyclic graph |
| Topological order | Vertex order consistent with all edge directions |

## Worked examples
- a = [3,1,4,1,5]: prefix = [0,3,4,8,9,14]; sum a[2..4] = 14 − 3 = 11 (our arithmetic, 1-indexed).
- Edges A→B, A→C, B→D, C→D: DFS finish order D,B,C,A reversed gives A,C,B,D (one valid order).

## Common misconceptions / pitfalls
- 1-indexed formula with off-by-one on L−1; leading zero element forgotten. (page)
- Running DFS-based sort on a cyclic graph yields a non-valid order silently. (page)
- Extension patterns are *not* part of the 10 rules; present them as additions.

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
None found.

## Usefulness for teaching
Extension block for principles 4 and 6; difficulty 2.
