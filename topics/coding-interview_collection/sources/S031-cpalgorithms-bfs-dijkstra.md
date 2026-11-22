---
id: S031
title: "Breadth-first search; Dijkstra Algorithm; Dijkstra on sparse graphs"
authors: "cp-algorithms.com contributors"
type: web
location: "https://cp-algorithms.com/graph/breadth-first-search.html ; https://cp-algorithms.com/graph/dijkstra.html ; https://cp-algorithms.com/graph/dijkstra_sparse.html"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Trees, heaps, tries & graphs", "Big O / complexity", "Stacks & queues", "Moderate/hard mixed practice"]
---
## Overview
Three linked articles on single-source shortest paths: BFS for unweighted graphs, the O(n²+m) Dijkstra for dense graphs with a correctness proof, and the heap- or set-based O(m log n) Dijkstra for sparse graphs with C++ implementation notes. Fills the "Dijkstra only referenced" gap of S013.

## Key concepts
- **BFS** — a queue plus a visited array. Vertices are reached in layers of increasing edge count, so the first visit to a vertex is along a shortest (fewest-edges) path. O(n+m). Store `dist[]` and `parent[]`; rebuild a path by walking the parents back from the target and reversing.
- **BFS applications** — connected components (O(n+m) in total), shortest cycle in a directed graph, state-space puzzles (states = vertices, moves = edges), 0-1 BFS with a deque (0-weight edges pushed to the front), finding all vertices/edges that lie on some shortest path (BFS from both ends).
- **Dijkstra (dense)** — requires **non-negative** edge weights. Keep `d[]` and a marked set. Repeat n times: pick the unmarked vertex with the smallest `d`, mark it, relax its edges. Scanning linearly for the minimum gives O(n² + m), which is optimal when m ≈ n². Stop early if the chosen vertex has `d = INF` (the rest are unreachable). Restore paths with a predecessor array `p[]`.
- **Proof idea** — by induction. When v is selected, its true shortest path leaves the marked set at some unmarked vertex p with d[p] = l[p] ≤ l[v] ≤ d[v]. Since v was chosen over p, d[v] ≤ d[p], so d[v] = l[v]. Non-negative weights are what make l[p] ≤ l[v] hold.
- **Dijkstra (sparse)** — two options. With `std::set<pair<dist,vertex>>`: erase the old pair and insert the new one on each relaxation. With `std::priority_queue`: use **lazy deletion** — push a new pair on every improvement and, when popping, skip the pair if its stored distance ≠ the current `d[v]`. Both are O(m log n). `priority_queue` is a max-heap by default, so use `std::greater<>` (or negate the distances). Leaving out the stale-entry check can raise the cost to O(nm). A Fibonacci heap gives O(n log n + m) but is impractical.

## Definitions
| Term | Definition |
|---|---|
| Relaxation | If d[v] + w(v,to) < d[to], set d[to] and p[to] = v |
| SSSP | Single-source shortest paths |
| Lazy deletion | Leaving outdated heap entries in place and discarding them when popped |
| 0-1 BFS | BFS variant with a deque for edge weights in {0,1} |

## Worked examples
- Path restoration: follow `p[]` from t back to s, then reverse.
- Sparse Dijkstra loop (paraphrased): pop (dv, v); if dv != d[v], continue; for each edge (to, w): if d[v]+w < d[to], update d[to] and push (d[to], to).

## Common misconceptions / pitfalls
- Using Dijkstra with negative weights (the proof breaks; Bellman–Ford is needed, which is not covered here).
- Forgetting that `std::priority_queue` is a max-heap by default.
- Forgetting the stale-entry check.
- Using plain BFS on weighted graphs (valid only for unit weights, or 0/1 weights with 0-1 BFS).

## Notable quotes (≤ 2, attributed, with page/section)
- "The weights of all edges are non-negative." — Dijkstra article, problem statement (the precondition).

## Conflicts with other sources
None. Complements S013 (CTCI ch. 4: BFS/DFS, bidirectional search) and S020 (bidirectional BFS for social graphs).

## Usefulness for teaching
Best source for a Dijkstra/BFS lesson in subtopic 6, with exact C++ idioms (`priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>>`). Exercises: shortest path on a grid (BFS), network delay time (Dijkstra), 0-1 BFS on a grid with free and paid moves. Difficulty 2–3.
