---
id: L06
title: "Graphs"
subtopics: [ST09, ST01]
minutes: 60
prerequisites: [L04, L05]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> Every worked problem below goes through all six steps.

## Objectives
By the end you can:
- **represent** a graph as an adjacency list or matrix, **choose** BFS or DFS, and **mark** visited nodes correctly (on enqueue for BFS);
- **compute** unweighted shortest paths with BFS and weighted ones with Dijkstra (non-negative weights, lazy deletion with `std::greater<>`);
- **produce** a topological order with Kahn's algorithm and **detect** a cycle;
- **implement** union-find with path compression and union by size, and **state** its amortized cost.

## Theory

### Representations, DFS and BFS
A graph is a set of nodes and edges; it may be directed or undirected, cyclic or acyclic, and **disconnected** — so a solution must be ready to start a search from every node, not just one [S013]. A tree is the special case of a connected acyclic graph [S013].

Two representations [S013]:

| | Adjacency list | Adjacency matrix |
|---|---|---|
| C++ | `std::vector<std::vector<int>> adj(n);` | `std::vector<std::vector<char>> m(n, std::vector<char>(n));` |
| Space | O(n + m) | O(n²) |
| Enumerate neighbours of v | O(deg v) | O(n) |
| Undirected edge | stored twice (u→v and v→u) | symmetric matrix |

Lists are the common choice; a matrix fits dense graphs or "is there an edge u–v?" in O(1) [S013]. Many interview graphs are **implicit**: grid cells, words or puzzle states are the nodes, legal moves are the edges, and you generate neighbours on the fly [S031].

**DFS** goes deep along one branch before backtracking; it is naturally recursive and is the simpler choice when you must visit every node. Unlike a tree traversal it **must mark visited nodes**, or a cycle makes it loop forever [S013]. **BFS** explores level by level from the source with a **queue** — CTCI calls the belief that BFS is recursive "the main tripping point" [S013]. Mark a node when you **enqueue** it; marking on dequeue lets the same node enter the queue several times [S013].

Because BFS reaches nodes in layers of increasing edge count, the first time it reaches a node is along a path with the fewest edges; keep `dist[]` and `parent[]` arrays, and rebuild the path by following `parent` from the target and reversing. Cost O(n + m) [S031]. **Bidirectional search** runs two BFSs (from source and target) that meet in the middle: with branching factor k and distance d it touches about O(k^(d/2)) nodes instead of O(k^d) [S013].

C habit to drop: no hand-rolled ring buffer for the queue — `std::queue<int>` (or `std::deque`) does it [S018].

▶ Check: L06-Q1

### Topological sort
A **topological order** of a directed acyclic graph lists the nodes so that every edge (a, b) has a before b; CTCI derives it in its build-order problem [S013]. **Kahn's algorithm** [S013]:
1. compute every node's in-degree;
2. put all in-degree-0 nodes in a "ready" container;
3. repeatedly take a ready node, append it to the order, and decrement the in-degree of each successor — a successor that reaches 0 becomes ready.

If the graph has a cycle, the nodes on it never reach in-degree 0, so the output has **fewer than n nodes** — that is the cycle test [S013]. The alternative is DFS with three states (unvisited / in progress / done), where meeting an "in progress" node means a cycle [S013].

Many orders are valid. When you want one **deterministic** order (smallest ready label first — handy for tests), make the ready container a min-heap: `std::priority_queue<int, std::vector<int>, std::greater<int>>` (our choice; the min-heap idiom is from [S018]). The heap costs O(log n) per node, so the total becomes O((n + m) log n) instead of O(n + m) with a plain queue.

▶ Check: L06-Q2

### Dijkstra
With edge weights, "fewest edges" is no longer "cheapest", so plain BFS is wrong unless all weights are equal [S031]. **Dijkstra** solves single-source shortest paths when **all weights are non-negative** [S031]: keep `d[]` (best known distance), repeatedly take the unfinished node with the smallest `d`, finalize it and **relax** its edges (`if d[v] + w < d[to]`, update `d[to]` and `parent[to]`) [S031].

*Proof idea* [S031]: when v is picked, its true shortest path leaves the finished set at some node p with d[p] = true(p) ≤ true(v) ≤ d[v]; v was picked over p, so d[v] ≤ d[p], hence d[v] = true(v). The step true(p) ≤ true(v) needs non-negative weights — that is exactly what a negative edge breaks. For negative weights you need Bellman–Ford [S031] (named only; not in this course).

The interview implementation for sparse graphs uses `std::priority_queue` with **lazy deletion**: push a new `(dist, node)` pair on every improvement; when you pop a pair whose `dist` differs from the current `d[node]`, it is **stale — skip it**. Total O(m log n) [S031]. Two traps [S031, S018]:
- `std::priority_queue` is a **max-heap** by default; use `std::priority_queue<std::pair<long long,int>, std::vector<std::pair<long long,int>>, std::greater<>>` (or push negated distances).
- Leaving out the stale-entry check can raise the cost to O(n·m).

A linear-scan version (no heap) costs O(n² + m), which is the better choice for very dense graphs [S031].

▶ Check: L06-Q3

### Union-find
A **disjoint set union** (DSU) keeps a partition of 0..n−1 under three operations [S030]: `make_set(v)` (v is its own root), `find(v)` (follow parent links to the root — the set's representative) and `unite(a, b)` (link one root under the other if they differ). Two nodes are connected exactly when `find` returns the same root.

Naively the parent chain can become a list, so one `find` can cost O(n). Two optimizations [S030]:
- **path compression** — during `find`, re-point every visited node at the root;
- **union by size** (or rank) — hang the smaller tree under the larger.

Together they give **amortized O(α(n))** per operation, where α (inverse Ackermann) is at most 4 for any practical n — but a single call can still cost O(log n); the bound is averaged over a sequence [S030]. Typical uses: connected components while edges arrive, "does this edge close a cycle?" in an undirected graph, and Kruskal's minimum spanning tree [S030]. Cycle detection in a *directed* graph is a different problem: deadlock detection, for example, looks for a cycle in a wait-for graph with a DFS [S024] — you will meet that in L09.

**Worked problem 4 — Redundant connection (compressed 6 steps).**
*1 Understand:* n = 6 nodes, undirected edges arrive in order; report the first edge whose endpoints are already connected, and the number of components at the end. *2 Example:* edges (0,1), (1,2), (3,4), (2,0); edge cases kept for testing: no edges (n components), a self-loop. *3 Design:* brute force — before adding each edge, BFS from one endpoint to see if the other is reachable, O(m·(n + m)); optimized — DSU (data-structure brainstorm): `unite` returns false exactly when the edge is redundant [S030]. *4 Analyze:* O(n + m·α(n)) time, O(n) space. *5 Implement:* below. *6 Test:* conceptual read of `find` (does compression terminate at the root?), hot spot `size[a] < size[b]` swap, small case: the four edges above.

```cpp
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

class DSU {
public:
    explicit DSU(int n) : parent_(static_cast<std::size_t>(n)), size_(static_cast<std::size_t>(n), 1), components_(n) {
        std::iota(parent_.begin(), parent_.end(), 0);         // make_set for every node
    }
    int find(int x) {
        int root = x;
        while (parent_[root] != root) root = parent_[root];
        while (parent_[x] != root) {                          // path compression, iterative
            int next = parent_[x];
            parent_[x] = root;
            x = next;
        }
        return root;
    }
    bool unite(int a, int b) {                                // false if already connected
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (size_[a] < size_[b]) std::swap(a, b);             // union by size
        parent_[b] = a;
        size_[a] += size_[b];
        --components_;
        return true;
    }
    int components() const { return components_; }
private:
    std::vector<int> parent_, size_;
    int components_;
};

int main() {
    const std::vector<std::pair<int, int>> edges{{0, 1}, {1, 2}, {3, 4}, {2, 0}};
    DSU dsu(6);
    bool reported = false;
    for (auto [u, v] : edges) {
        if (!dsu.unite(u, v) && !reported) {
            std::cout << "redundant: " << u << ' ' << v << '\n';
            reported = true;
        }
    }
    std::cout << "components: " << dsu.components() << '\n';
}
```
Output:
```
redundant: 2 0
components: 3
```
The components are {0, 1, 2}, {3, 4} and {5}.

▶ Check: L06-Q4

## Worked examples

### Worked problem 1 — Shortest path in a grid maze

**Step 1 — Understand.** Input: a rectangular grid of characters, `S` = start, `E` = end, `#` = wall, `.` = free; moves go up/down/left/right. Output: the fewest moves from S to E, or −1 if E cannot be reached. Clarifying questions: exactly one S and one E? Diagonal moves? Can the grid be empty? Is every move the same cost? The detail "fewest moves" with equal-cost moves is what points to BFS rather than Dijkstra [S005, S031].

**Step 2 — Examples.** A non-special design example — it has a dead end on the right and the obvious straight line is blocked:
```
S..#.
##.#.
.....
.###E
```
By hand: (0,0) → (0,1) → (0,2) → (1,2) → (2,2) → (2,3) → (2,4) → (3,4) = **7 moves**; the top-right column is reachable only from below, so it is no shortcut. Edge inputs kept for step 6: E walled off (answer −1), S next to E (1), empty grid (−1) [S005].

**Step 3 — Break down & design.** *Brute force:* DFS over all simple paths from S, keeping the shortest — exponential in the number of cells [S013]. *Optimize (data-structure brainstorm):* the grid is an implicit unweighted graph (cells = nodes, moves = edges), so BFS from S finds the fewest-edge path the first time it reaches E [S031]. *BCR:* in the worst case every cell must be looked at, so O(r·c) — BFS reaches it. *Walk through:* `dist` grid initialised to −1 doubles as the visited mark; set `dist` when a cell is **enqueued**; stop when E is dequeued [S013].

**Step 4 — Analyze.** With r rows and c columns: brute force is exponential in r·c; BFS is O(r·c) time (each cell enqueued once, 4 neighbours each) and O(r·c) space for `dist` and the queue [S031].

**Step 5 — Implement.**
```cpp
#include <array>
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>

// Fewest 4-direction moves from 'S' to 'E' ('#' = wall); -1 if unreachable.
int shortest_path(const std::vector<std::string>& grid) {
    if (grid.empty() || grid[0].empty()) return -1;            // edge case first
    const int rows = static_cast<int>(grid.size());
    const int cols = static_cast<int>(grid[0].size());
    int sr = -1, sc = -1;
    for (int r = 0; r < rows; ++r)
        for (int c = 0; c < cols; ++c)
            if (grid[r][c] == 'S') { sr = r; sc = c; }
    if (sr < 0) return -1;

    std::vector<std::vector<int>> dist(grid.size(), std::vector<int>(grid[0].size(), -1));
    std::queue<std::pair<int, int>> q;
    dist[sr][sc] = 0;                                         // mark on enqueue
    q.push({sr, sc});
    constexpr std::array<std::pair<int, int>, 4> moves{{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}};
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        if (grid[r][c] == 'E') return dist[r][c];
        for (auto [dr, dc] : moves) {
            const int nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;   // bounds first
            if (grid[nr][nc] == '#' || dist[nr][nc] != -1) continue;      // wall or already queued
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    return -1;
}

int main() {
    const std::vector<std::string> maze{"S..#.", "##.#.", ".....", ".###E"};
    std::cout << "shortest: " << shortest_path(maze) << '\n';
    std::vector<std::string> walled = maze;
    walled[2][4] = '#';                                       // E's only open neighbour
    std::cout << "unreachable: " << shortest_path(walled) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* every cell gets `dist` once, at enqueue time, so no cell is queued twice. *Weird-looking code:* `dist[r][c] + 1` reads the parent's distance — correct because BFS dequeues in layer order. *Hot spots:* the bounds test must come before indexing `grid[nr][nc]`; rows vs columns are not swapped (CTCI warns about x/y vs row/column mix-ups [S017]). *Small/special cases:* the walled-off E prints −1. Output:
```
shortest: 7
unreachable: -1
```
Refactor note: to print the path itself, store a `parent` cell next to `dist` and walk it back from E [S031].

### Worked problem 2 — Build order (topological sort with cycle detection)

**Step 1 — Understand.** Input: tasks 0..n−1 and dependency edges a → b ("a must be done before b"). Output: an order that respects every edge, or a report that none exists. Clarifying questions: can there be cycles (yes — must report)? Disconnected tasks (yes)? Is any valid order fine, or one specific order? We agree on "smallest-numbered ready task first", which makes the answer unique and testable [S013].

**Step 2 — Examples.** n = 6, edges 5→2, 5→0, 4→0, 4→1, 2→3, 3→1 — two sources, a node (1) with two parents and an edge that cannot be scheduled immediately, as CTCI recommends for this problem [S013]. In-degrees: 0:2, 1:2, 2:1, 3:1, 4:0, 5:0. Ready {4, 5} → take 4 (0→1, 1→1) → take 5 (2→0, 0→0, both ready) → take 0 → take 2 (3 ready) → take 3 (1 ready) → take 1. Order **4 5 0 2 3 1**. Edge input for step 6: add 1→5, creating the cycle 5→2→3→1→5.

**Step 3 — Break down & design.** *Brute force:* try all n! orders and check each against the edges — O(n!·m). *Optimize (base case & build):* a task with no remaining prerequisites can always go next; remove it and the problem shrinks by one — that is Kahn's algorithm [S013, S005]. Ready set = min-heap for the deterministic order [S018]. *BCR:* every task and edge must be read, O(n + m). *Walk through:* `indeg[]`, `ready` heap, `order` vector; if `order.size() < n` at the end → cycle [S013].

**Step 4 — Analyze.** n tasks, m edges. Brute force O(n!·m). Kahn with a FIFO queue O(n + m); with the min-heap O(n log n + m) time; O(n + m) space for the adjacency list.

**Step 5 — Implement.**
```cpp
#include <functional>
#include <iostream>
#include <optional>
#include <queue>
#include <utility>
#include <vector>

// Kahn's algorithm; smallest ready task first. nullopt if the graph has a cycle.
std::optional<std::vector<int>> build_order(int n, const std::vector<std::pair<int, int>>& edges) {
    std::vector<std::vector<int>> adj(static_cast<std::size_t>(n));
    std::vector<int> indeg(static_cast<std::size_t>(n), 0);
    for (auto [a, b] : edges) {
        adj[a].push_back(b);
        ++indeg[b];
    }
    std::priority_queue<int, std::vector<int>, std::greater<int>> ready;   // min-heap
    for (int v = 0; v < n; ++v)
        if (indeg[v] == 0) ready.push(v);
    std::vector<int> order;
    while (!ready.empty()) {
        const int u = ready.top();
        ready.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--indeg[v] == 0) ready.push(v);
    }
    if (order.size() != static_cast<std::size_t>(n)) return std::nullopt;   // nodes on a cycle never got ready
    return order;
}

void report(int n, const std::vector<std::pair<int, int>>& edges) {
    if (auto order = build_order(n, edges)) {
        std::cout << "order:";
        for (int v : *order) std::cout << ' ' << v;
        std::cout << '\n';
    } else {
        std::cout << "cycle detected\n";
    }
}

int main() {
    std::vector<std::pair<int, int>> edges{{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}};
    report(6, edges);
    edges.push_back({1, 5});                                  // closes 5 -> 2 -> 3 -> 1 -> 5
    report(6, edges);
}
```

**Step 6 — Test.** *Conceptual:* each node is pushed exactly once, when its in-degree hits 0. *Weird-looking code:* `--indeg[v] == 0` — pre-decrement, so the node becomes ready on the last prerequisite. *Hot spots:* `std::greater<int>` — without it the default max-heap yields 5 4 2 0 3 1, still valid but not the agreed order [S018]; the size comparison is `size_t` vs `size_t`. *Small/special:* the cycle case. Output:
```
order: 4 5 0 2 3 1
cycle detected
```

### Worked problem 3 — Network delay (Dijkstra)

**Step 1 — Understand.** Input: n nodes, directed edges (from, to, time) with non-negative times, a source. Output: each node's earliest arrival time and the time until *all* nodes have the signal (the maximum distance), or −1 if some node is never reached. Clarifying: can times be 0 or negative? (non-negative — the precondition for Dijkstra [S031]); multiple edges between a pair? (allowed); integer times? (yes).

**Step 2 — Examples.** n = 5, source 0, edges (0→1, 4), (0→2, 1), (2→1, 2), (1→3, 1), (2→3, 5), (3→4, 3). By hand: d[2] = 1; d[1] = min(4, 1 + 2) = 3 — the direct edge is *not* the shortest, which makes it a good non-special example; d[3] = min(3 + 1, 1 + 5) = 4; d[4] = 4 + 3 = 7. Max delay 7. Edge inputs: an isolated node (−1), a single node (0).

**Step 3 — Break down & design.** *Brute force:* relax every edge, n − 1 rounds (the Bellman-style idea) — O(n·m); mentioned only, not coded [S031]. *Optimize (data-structure brainstorm):* the repeated "find the closest unfinished node" is the bottleneck (BUD) — a min-heap makes it O(log n) [S005, S031]. *BCR:* O(n + m) to read the input; the heap version is O(m log n), the standard target. *Walk through:* `dist` with INF, heap of `(dist, node)` with `std::greater<>`; on pop, skip if stale [S031].

**Step 4 — Analyze.** n nodes, m edges: brute force O(n·m) time, O(n) space; Dijkstra with lazy deletion O(m log n) time (at most m pushes) and O(n + m) space [S031].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

struct Edge { int to; long long w; };
constexpr long long INF = std::numeric_limits<long long>::max();

std::vector<long long> dijkstra(const std::vector<std::vector<Edge>>& adj, int src) {
    std::vector<long long> dist(adj.size(), INF);
    using Item = std::pair<long long, int>;                   // (distance, node)
    std::priority_queue<Item, std::vector<Item>, std::greater<>> pq;   // min-heap!
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, v] = pq.top();
        pq.pop();
        if (d != dist[v]) continue;                           // stale entry: lazy deletion
        for (const Edge& e : adj[v]) {
            if (dist[v] + e.w < dist[e.to]) {                 // relax
                dist[e.to] = dist[v] + e.w;
                pq.push({dist[e.to], e.to});
            }
        }
    }
    return dist;
}

int main() {
    const int n = 5;
    std::vector<std::vector<Edge>> adj(n);
    auto add = [&adj](int a, int b, long long w) { adj[a].push_back({b, w}); };
    add(0, 1, 4); add(0, 2, 1); add(2, 1, 2); add(1, 3, 1); add(2, 3, 5); add(3, 4, 3);

    const auto dist = dijkstra(adj, 0);
    std::cout << "dist:";
    for (long long d : dist) std::cout << ' ' << d;
    std::cout << '\n';
    const long long worst = *std::max_element(dist.begin(), dist.end());
    std::cout << "max delay: " << (worst == INF ? -1 : worst) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* a node's first non-stale pop is its final distance (proof idea above). *Weird-looking code:* `d != dist[v]` — compares the popped copy with the current best. *Hot spots:* `std::greater<>` (a max-heap here still terminates but explores in the wrong order and does far more work); `dist[v] + e.w` never overflows because a popped `dist[v]` is finite; `INF` is never printed directly. *Small/special cases:* node 1 is first pushed with 4 and later improved to 3, so the (4, 1) entry is popped stale and skipped. Output:
```
dist: 0 3 1 4 7
max delay: 7
```

## Common misconceptions
- **"BFS can be written recursively, like DFS."** BFS needs a queue; recursion gives you a stack, i.e. DFS order [S013].
- **"Mark visited when dequeuing."** Then the same node can sit in the queue many times; mark on enqueue [S013].
- **"DFS on a graph doesn't need visited marks — tree traversals don't."** A cycle makes it loop forever [S013].
- **"BFS gives shortest paths in weighted graphs."** Only for equal weights (or 0/1 weights with the 0-1 BFS variant) [S031].
- **"Dijkstra works with negative edges."** Its proof needs non-negative weights; negative weights need Bellman–Ford [S031].
- **"`std::priority_queue` pops the smallest."** It is a max-heap by default; use `std::greater<>` [S018, S031].
- **"The stale-entry check is an optional micro-optimization."** Without it the cost can grow to O(n·m) [S031].
- **"O(α(n)) is the worst case of every DSU call."** It is amortized; one call can cost O(log n) [S030].

## Summary
- Adjacency lists (`vector<vector<int>>`) are the default; graphs can be disconnected and are often implicit (grids, words, states) [S013, S031].
- DFS needs visited marks; BFS uses a queue, marks on enqueue and gives fewest-edge paths in O(n + m) [S013, S031].
- Kahn's algorithm peels in-degree-0 nodes; fewer than n outputs means a cycle; a min-heap ready set makes the order deterministic [S013, S018].
- Dijkstra (non-negative weights): min-heap with `std::greater<>`, lazy deletion with a stale check, O(m log n) [S031].
- Union-find with path compression and union by size: amortized O(α(n)) — components and "does this edge close a cycle?" [S030].

## Practice problems
- **(a) Count the islands.** Given a character grid of `#` (land) and `.` (water), count the 4-connected land regions. *Hint:* BFS/DFS from every unvisited land cell, or DSU over neighbouring land cells.
- **(b) Two teams.** Given an undirected graph of "these two people dislike each other", decide whether everyone can be split into two teams with no dislikes inside a team. *Hint:* BFS 2-colouring of every component; a same-colour edge means no.
- **(c) Word steps (d3).** Given two words of equal length and a dictionary, find the fewest single-letter changes that turn one into the other, every intermediate word being in the dictionary. *Hint:* BFS on an implicit graph of words; generate neighbours by changing one position at a time and look them up in a hash set.

## Check questions

### L06-Q1
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: In a breadth-first search on a graph with cycles, when should a node be marked as visited so that it never enters the queue twice?
- options: A) When it is dequeued B) When it is enqueued C) After all of its neighbours have been processed D) Never — BFS does not need visited marks because it works level by level
- answer: B
- grading: 1 = B. Marking on enqueue guarantees each node is queued once [S013]. A is the "mark when dequeuing" misconception (duplicates in the queue); D confuses graphs with trees [S013].

### L06-Q2
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: In Kahn's algorithm, if the output order contains fewer nodes than the graph has, the directed graph contains a cycle.
- answer: True
- grading: 1 = True. Nodes on a cycle (and everything that depends on them) never reach in-degree 0, so they are never output [S013].

### L06-Q3
- subtopic: ST09
- type: short
- difficulty: 2
- question: Directed weighted graph, source 0: edges (0→1, 5), (0→2, 1), (2→1, 1), (1→3, 2), (2→3, 6). What is the shortest distance from 0 to 3 that Dijkstra computes? (A BFS that counts edges would pick a different path — which one?)
- accept: 4
- answer: 4, via 0→2→1→3 (1 + 1 + 2). A BFS counting edges finds a 2-edge path (0→1→3 with cost 7, or 0→2→3 with cost 7), which has fewer edges but is more expensive — BFS is only correct for equal weights [S031].
- grading: 1 = 4 (path mentioned when teacher-graded); 0 = 7 (the BFS / fewest-edges answer).

### L06-Q4
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: Complete the union-find (path compression + union by size) and use it to report how many connected components there are among 9 nodes (0..8) with the undirected edges below, and the size of the largest component. Required complexity: near-linear, O(n + m·α(n)).
- starter:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct DSU {
      std::vector<int> parent, size;
      explicit DSU(int n);
      int find(int x);
      bool unite(int a, int b);
  };

  // your code: implement DSU's members

  int main() {
      const std::vector<std::pair<int, int>> edges{
          {0, 1}, {2, 3}, {1, 4}, {5, 6}, {4, 0}, {6, 7}, {3, 2}, {7, 2}};
      // your code: print "components: X" and "largest: Y"
  }
  ```
- expected:
  ```
  components: 3
  largest: 5
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <numeric>
  #include <utility>
  #include <vector>

  struct DSU {
      std::vector<int> parent, size;
      explicit DSU(int n);
      int find(int x);
      bool unite(int a, int b);
  };

  DSU::DSU(int n) : parent(static_cast<std::size_t>(n)), size(static_cast<std::size_t>(n), 1) {
      std::iota(parent.begin(), parent.end(), 0);
  }

  int DSU::find(int x) {
      if (parent[x] == x) return x;
      return parent[x] = find(parent[x]);          // path compression
  }

  bool DSU::unite(int a, int b) {
      a = find(a);
      b = find(b);
      if (a == b) return false;
      if (size[a] < size[b]) std::swap(a, b);      // union by size
      parent[b] = a;
      size[a] += size[b];
      return true;
  }

  int main() {
      const int n = 9;
      const std::vector<std::pair<int, int>> edges{
          {0, 1}, {2, 3}, {1, 4}, {5, 6}, {4, 0}, {6, 7}, {3, 2}, {7, 2}};
      DSU dsu(n);
      int components = n;
      for (auto [u, v] : edges)
          if (dsu.unite(u, v)) --components;
      int largest = 0;
      for (int v = 0; v < n; ++v)
          if (dsu.find(v) == v) largest = std::max(largest, dsu.size[v]);
      std::cout << "components: " << components << '\n';
      std::cout << "largest: " << largest << '\n';
  }
  ```
- answer: Each successful `unite` merges two components, so components = n − (number of successful unites) = 9 − 6 = 3: {0, 1, 4}, {2, 3, 5, 6, 7}, {8}. The largest size is read from the roots' `size` entries [S030].
- grading: 1 = correct output with both optimizations (or at least union by size/rank + compression), no owning raw pointers; 0.5 = correct output but naive DSU without either optimization, or BFS per query; 0 = wrong output or doesn't compile.

### L06-Q5
- subtopic: ST09
- type: explain
- difficulty: 3
- question: *Solve it (6-step outline, no code).* Given a start word, a target word of the same length and a dictionary of up to 5,000 words of length L, find the fewest single-letter changes that turn the start into the target, every intermediate word being in the dictionary (return −1 if impossible). Give: clarifying questions, the brute force with its Big O, the technique, the optimized Big O, and 3 test cases.
- answer: *Clarify:* is the target in the dictionary? Is the start? Case? Only letters a–z? Do we count changes or words? *Brute force:* DFS over all sequences of dictionary words — exponential in the dictionary size N. *Technique:* data-structure brainstorm → an implicit unweighted graph (words = nodes, one-letter difference = edge) → **BFS** from the start, marking words visited on enqueue; neighbours generated by changing each of the L positions to each of 26 letters and looking the candidate up in an `std::unordered_set<std::string>` [S031, S013]. *Optimized Big O:* N words × L positions × 26 letters × O(L) to build/hash each candidate = O(N·L²·26) time, O(N·L) space. (Bidirectional BFS from both ends reduces the explored nodes [S013].) *Tests:* start == target → 0; target not in dictionary → −1; a case where the greedy "change the first differing letter" path is blocked but a longer path exists.
- grading: Solve-it rubric: 1 = all five parts present with BFS and a correct optimized complexity; 0.5 = BFS idea but missing brute force/tests or wrong complexity; 0 = no workable algorithm (e.g. Dijkstra with weights invented, or DFS claiming shortest).

### L06-Q6
- subtopic: ST01
- type: explain
- difficulty: 2
- question: Step 1 (*Listen*) and the BCR in graph problems: for each phrase say which algorithm it points to and why — (i) "fewest moves, every move costs the same", (ii) "each road has a travel time ≥ 0", (iii) "task A must finish before task B", (iv) "cables are added one by one; after each, can server X reach server Y?". Then state the BCR for the grid-maze problem (r × c grid) and explain why BFS cannot be beaten asymptotically.
- answer: (i) BFS — unit weights, first arrival = fewest edges [S031]; (ii) Dijkstra — weighted, non-negative [S031]; (iii) topological sort (Kahn), plus cycle check [S013]; (iv) union-find — incremental connectivity [S030]. Every such detail in a statement is there for a reason and decides the optimal approach [S005]. BCR for the maze: O(r·c), because in the worst case any cell might lie on the only path, so every cell must be inspected; BFS is O(r·c), so it reaches the BCR and only space could still be improved [S005].
- grading: 1 = all four mappings correct + BCR O(r·c) with the "must look at every cell" reason; 0.5 = three mappings or missing BCR reasoning; 0 = fewer than three correct.
