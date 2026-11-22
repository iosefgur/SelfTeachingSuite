---
id: S030
title: "Disjoint Set Union"
authors: "cp-algorithms.com contributors"
type: web
location: "https://cp-algorithms.com/data_structures/disjoint_set_union.html"
published: "unknown (continuously edited wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Trees, heaps, tries & graphs", "Big O / complexity", "Moderate/hard mixed practice"]
---
## Overview
Reference article on the union–find (DSU) structure: the three operations, the two standard optimizations, the amortized bound and a long list of applications. Written for competitive programmers, with C++ code. Fills the "union-find" gap noted in R2/R3 (CTCI uses it only implicitly, e.g. 17.7 baby names in S026).

## Key concepts
- **Operations** — `make_set(v)` makes v its own root; `find_set(v)` follows parent links to the root (the set's representative); `union_sets(a,b)` links one root under the other if they differ. Two elements are in the same set exactly when they have the same representative.
- **Naive cost** — without optimizations the parent chain can degenerate into a list, so a single `find_set` can cost O(n).
- **Path compression** — while finding, re-point every visited node directly at the root. On its own: O(log n) average per call (the article states this without proof).
- **Union by size / rank** — attach the smaller tree (by element count, or by an upper bound on depth) under the larger. On its own: O(log n) per query. Size and rank give the same bound.
- **Both together** — amortized O(α(n)) per operation, where α is the inverse Ackermann function (≤ 4 for any practical n). A single call can still be O(log n): the bound is averaged over a sequence of operations.
- **Per-set data at the root** — e.g. component size, or "distance/parity to parent", which survives path compression (used for online bipartiteness checks).

## Definitions
| Term | Definition |
|---|---|
| Representative (leader) | The root of a set's tree; identifies the set |
| Path compression | Rewriting parents on the find path to point at the root |
| Union by size/rank | Linking rule that keeps trees shallow |
| α(n) | Inverse Ackermann function; grows so slowly it is effectively constant |

## Worked examples
- **Connected components with edge insertions** — for each edge call `union_sets(u,v)`; the number of components is the number of distinct roots. This is also the core of Kruskal's MST (sort edges, add an edge if its endpoints are in different sets): O(m log n) overall.
- **Connected regions in an image** — union neighbouring white pixels, row by row.
- **Offline "paint subarrays"** — process queries in reverse and use the DSU to jump over cells that are already painted (this needs a fixed leader, so a separate `end[]` array is kept).

## Common misconceptions / pitfalls
- Reading O(α(n)) as the worst case of each operation — it is amortized.
- "Random coin-flip linking is as good as union by size" — it is not (a worse bound is conjectured and it is slower in benchmarks). Random *index* linking is fine.
- Some applications need a specific leader after a merge; plain union by size breaks them.

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None found. Consistent with the definitions of amortized cost in S038 and S040.

## Usefulness for teaching
Primary source for a DSU mini-lesson in subtopic 6 (graphs) and for practice set 17. Good C++20 exercise: implement `DSU` with `std::vector<int> parent, size` and an iterative `find`. Difficulty 2. The α(n) proof is out of scope.
