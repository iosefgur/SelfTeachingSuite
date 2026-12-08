---
id: L16
title: "Trees & graphs: choosing the traversal"
subtopics: [ST23]
minutes: 60
prerequisites: [L06, L11]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **recognise** implicit graphs (grids, states, words, dependencies) and **choose** a representation;
- **choose** BFS (fewest edges, levels, multi-source spread) or DFS (reachability, components, cycle colours, bottom-up tree values);
- **escalate** correctly: weights → Dijkstra; growing connectivity → union-find; dependencies → topological order;
- **implement** multi-source BFS and a DFS topological order with cycle detection.

## Theory

Recap (see L06 *Graphs*): adjacency lists, BFS with a queue (mark on enqueue), DFS with visited marks, Dijkstra with a `std::greater<>` min-heap, union-find. Principle 4 says "trees and graphs → BFS / DFS" [S059]; this lesson is about choosing **which** traversal — and when neither is enough.

### Is it a graph?
Many interview graphs are hidden. If you can name "things" and "one legal step from one thing to another", you have vertices and edges [S013, S031]:
- **grids** — cells are vertices, moves to neighbouring cells are edges;
- **states** — a puzzle or counter configuration is a vertex, a move is an edge (L15's button presses);
- **words** — words are vertices, a one-letter change is an edge;
- **dependencies** — tasks are vertices, "A must come before B" is a directed edge.

Neighbours of implicit graphs are generated on the fly; nothing has to be stored except the visited marks [S031]. Graphs may be disconnected, so "for every unvisited vertex, start a search" is the safe outer loop [S013].

▶ Check: see L16-Q1.

### BFS or DFS?
| The question asks… | Choose | Why |
|---|---|---|
| fewest edges / moves / minutes (equal costs) | BFS | layers in increasing edge count; first visit = shortest [S031] |
| level by level (each depth of a tree) | BFS | the queue holds one level at a time [S013] |
| spread from **several** starting points at once | multi-source BFS | put all sources in the queue at distance 0 (our derivation from [S031]) |
| is B reachable from A? count components | either; DFS is the simpler code [S013] | every vertex once, O(V + E) [S031] |
| detect a cycle / order dependencies | DFS with colours | a grey (in-progress) neighbour means a back edge [S013, S058] |
| a value computed from children (height, subtree sums) | DFS (post-order) | the children finish first [S013] |

Tree vs graph: a tree walked from its root needs no visited set; a graph with cycles does, or DFS loops forever [S013].

▶ Check: see L16-Q3 and L16-Q4.

### Beyond plain traversal
- **Weights** that differ → **Dijkstra** (non-negative weights only), O(m log n) with a min-heap and the stale-entry check [S031].
- **Connectivity that grows** edge by edge, with questions between additions → **union-find**, amortised O(α(n)) per operation [S030].
- **Dependencies** → a **topological order**: run DFS from every unvisited vertex, append a vertex when its DFS finishes, reverse the list [S058]. It exists only for a DAG, and the plain version does not notice cycles; add three colours — white (unseen), grey (on the current DFS path), black (finished) — and report a cycle when DFS meets a grey vertex [S058, S013]. CTCI's build order uses the same three states [S013].

▶ Check: see L16-Q2 and L16-Q5.

### Limits
- BFS gives shortest paths **only when every edge costs the same**; with weights it finds the fewest edges, not the lightest path [S031].
- DFS does not find shortest paths: it follows whichever branch comes first [S013].
- A recursive DFS on a big grid (say 1000 × 1000, one long snake-shaped region) can recurse a million levels deep and overflow the call stack; use an explicit stack or BFS (L17) [S053].

## Worked examples

### Worked problem 1 — Multi-source spread

**Step 1 — Understand.** A floor plan: `S` cells are fire sources, `.` open cells, `#` walls. Each minute the fire spreads from every burning cell to its open up/down/left/right neighbours. After how many minutes is every open cell burning? Print −1 if some open cell is never reached. Clarifying questions: do `S` cells count as open (yes, burning at minute 0)? Is the grid rectangular? No `S` at all (then −1 if any open cell exists)?

**Step 2 — Examples.** Grid A (sources at (0,0) and (2,3)):
```
S..#
.#..
...S
#..#
```
Minute 1: (0,1), (1,0), (1,3), (2,2). Minute 2: (0,2), (2,0), (1,2), (2,1), (3,2). Minute 3: (3,1). Answer 3. Grid B `S.#.` / `..#.`: the right column is cut off by the wall → −1. Edge inputs: no open cells (0), a source enclosed by walls.

**Step 3 — Break down & design.**
- *Signals:* a grid → implicit graph; "after how many minutes" with one minute per step → fewest edges; "from every `S` at once" → several sources [S031].
- *Candidates:* (a) P4 **multi-source BFS**: all sources in the queue at distance 0; (b) P4 **one BFS per source**, keeping the minimum distance per cell [S059].
- *Rejected:* (b) costs O(sources × cells) — with thousands of sources on a 1000 × 1000 grid that is ~10^9 steps or more [S056]. Multi-source BFS is one BFS whose first layer is all sources: the first time it reaches a cell is along the shortest path from the **nearest** source (our derivation from [S031]). DFS is rejected: it does not give fewest steps [S013].
- *BCR:* O(r·c) — every cell must be looked at.
- *Outline:* `dist` grid = −1; push every `S` with 0; BFS with bounds and wall checks, mark on enqueue; the answer is the largest `dist`, or −1 if an open cell kept −1.

**Step 4 — Analyze.** r rows, c columns, s sources: per-source BFS O(s·r·c); multi-source BFS O(r·c) time and space [S031].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>

int minutes_to_fill(const std::vector<std::string>& g) {
    if (g.empty() || g[0].empty()) return 0;                  // edge case first
    const int rows = static_cast<int>(g.size());
    const int cols = static_cast<int>(g[0].size());
    std::vector<std::vector<int>> dist(g.size(), std::vector<int>(g[0].size(), -1));
    std::queue<std::pair<int, int>> q;
    for (int r = 0; r < rows; ++r)
        for (int c = 0; c < cols; ++c)
            if (g[r][c] == 'S') { dist[r][c] = 0; q.push({r, c}); }   // all sources, layer 0
    constexpr std::array<std::pair<int, int>, 4> moves{{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}};
    while (!q.empty()) {
        const auto [r, c] = q.front();
        q.pop();
        for (auto [dr, dc] : moves) {
            const int nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    int worst = 0;
    for (int r = 0; r < rows; ++r)
        for (int c = 0; c < cols; ++c) {
            if (g[r][c] == '#') continue;
            if (dist[r][c] == -1) return -1;                  // an open cell never reached
            worst = std::max(worst, dist[r][c]);
        }
    return worst;
}

int main() {
    std::cout << "grid A: " << minutes_to_fill({"S..#", ".#..", "...S", "#..#"}) << '\n';
    std::cout << "grid B: " << minutes_to_fill({"S.#.", "..#."}) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* all sources enter before any other cell, so layer k contains exactly the cells at distance k from the nearest source. *Weird-looking code:* `dist == −1` doubles as the visited mark. *Hot spots:* bounds before indexing; walls skipped; the final scan must skip walls, which keep −1 legitimately. *Small / special cases:* grid B → −1; a grid of only walls → 0. Output:
```
grid A: 3
grid B: -1
```

### Worked problem 2 — Can the pipeline run, and in what order?

**Step 1 — Understand.** Tasks 0..4 with "a must finish before b" pairs: 0→1, 1→2, 1→3, 2→4, 3→4. Print a valid run order, or "cycle" if none exists. Clarifying questions: may tasks run in any valid order (yes — we print the one our DFS produces)? Self-dependencies? Up to how many tasks (10^5 → O(V + E))?

**Step 2 — Examples.** DFS from 0 with neighbours in ascending order: 0 → 1 → 2 → 4 (4 finishes, then 2), then 1 → 3 (4 is already black; 3 finishes), then 1 and 0 finish. Finish order 4, 2, 3, 1, 0; reversed: **0 1 3 2 4** — every edge points forward. Adding 4→1: DFS reaches 4 from 2 and sees 1, which is still grey → cycle. Edge inputs: no edges (any order), a self-loop.

**Step 3 — Break down & design.**
- *Signals:* "must finish before" → directed dependency graph; "in what order" + "can it run" → topological order with cycle detection [S058].
- *Candidates:* (a) P4 **DFS with white/grey/black colours**, reversed finish order [S058, S013]; (b) a DFS with a single visited flag.
- *Rejected:* (b) cannot tell "already finished" (harmless, e.g. 4 reached again through 3) from "still on the current path" (a cycle); it either misses cycles or reports false ones [S058].
- *BCR:* O(V + E).
- *Outline:* colour array; `dfs(v)`: grey; for each neighbour: grey → cycle, white → recurse; black; push v. Run from every white vertex in ascending order; reverse.

**Step 4 — Analyze.** V tasks, E pairs: O(V + E) time, O(V + E) space for the lists and O(V) recursion depth (use an explicit stack for very deep chains, L17) [S058, S053].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <utility>
#include <vector>

enum class Colour { White, Grey, Black };

bool dfs(int v, const std::vector<std::vector<int>>& adj, std::vector<Colour>& colour,
         std::vector<int>& finished) {
    colour[v] = Colour::Grey;                                 // on the current path
    for (int w : adj[v]) {
        if (colour[w] == Colour::Grey) return false;          // back edge -> cycle
        if (colour[w] == Colour::White && !dfs(w, adj, colour, finished)) return false;
    }
    colour[v] = Colour::Black;
    finished.push_back(v);
    return true;
}

void run_order(int n, const std::vector<std::pair<int, int>>& edges, const char* label) {
    std::vector<std::vector<int>> adj(static_cast<std::size_t>(n));
    for (auto [a, b] : edges) adj[a].push_back(b);
    for (auto& list : adj) std::ranges::sort(list);           // ascending neighbour order
    std::vector<Colour> colour(static_cast<std::size_t>(n), Colour::White);
    std::vector<int> finished;
    for (int v = 0; v < n; ++v)
        if (colour[v] == Colour::White && !dfs(v, adj, colour, finished)) {
            std::cout << label << "cycle\n";
            return;
        }
    std::ranges::reverse(finished);
    std::cout << label;
    for (std::size_t i = 0; i < finished.size(); ++i) std::cout << (i ? " " : "") << finished[i];
    std::cout << '\n';
}

int main() {
    std::vector<std::pair<int, int>> edges{{0, 1}, {1, 2}, {1, 3}, {2, 4}, {3, 4}};
    run_order(5, edges, "order: ");
    edges.push_back({4, 1});
    run_order(5, edges, "with 4->1: ");
}
```

**Step 6 — Test.** *Conceptual:* a vertex is pushed only after everything it points to is finished, so the reversed list puts every edge forward [S058]. *Weird-looking code:* meeting a **black** vertex is fine (4 reached again from 3), only grey means a cycle. *Hot spots:* the outer loop over all vertices (disconnected graphs); sorting the lists makes the order deterministic. *Small / special cases:* a self-loop v→v is grey when examined → cycle. Output:
```
order: 0 1 3 2 4
with 4->1: cycle
```

### Worked problem 3 — Wrong tool on purpose

**Step 1 — Understand.** One-way roads with travel times: 0→1 (10), 0→2 (1), 2→3 (1), 3→1 (1). What is the quickest way from 0 to 1? Clarifying questions: can times be negative (no)? Do we want the time or the route (time)?

**Step 2 — Examples.** Direct road: 1 road, 10 minutes. Detour 0→2→3→1: 3 roads, 3 minutes. The "fewest roads" and "least time" answers differ — that is the whole point.

**Step 3 — Break down & design.**
- *Signals:* edges carry **different** non-negative weights; "quickest" = least total weight [S031].
- *Candidates:* (a) P4 **BFS** counting edges; (b) **Dijkstra** with a min-heap [S031].
- *Rejected:* (a) — BFS minimises the number of edges, so it returns the direct road (weight 10); it is correct only when all weights are equal [S031]. We run both to make the difference visible.
- *BCR:* O(V + E) to read the graph; Dijkstra costs O(E log V) [S031].
- *Outline:* BFS with `parent[]`, then sum the weights along its path; Dijkstra with `std::priority_queue<…, std::greater<>>` and the stale check.

**Step 4 — Analyze.** BFS O(V + E) (wrong answer for this question); Dijkstra O(E log V) time, O(V + E) space [S031].

**Step 5 — Implement.**
```cpp
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

struct Edge { int to; int w; };
using Graph = std::vector<std::vector<Edge>>;

// BFS: fewest edges from s to t; returns {edges, total weight along that path}.
std::pair<int, int> bfs_path(const Graph& g, int s, int t) {
    std::vector<int> parent(g.size(), -1), pw(g.size(), 0), depth(g.size(), -1);
    std::queue<int> q;
    depth[s] = 0;
    q.push(s);
    while (!q.empty()) {
        const int v = q.front();
        q.pop();
        for (const Edge& e : g[v]) {
            if (depth[e.to] != -1) continue;
            depth[e.to] = depth[v] + 1;
            parent[e.to] = v;
            pw[e.to] = e.w;
            q.push(e.to);
        }
    }
    int weight = 0;
    for (int v = t; v != s; v = parent[v]) weight += pw[v];
    return {depth[t], weight};
}

int dijkstra(const Graph& g, int s, int t) {
    constexpr int kInf = std::numeric_limits<int>::max();
    std::vector<int> d(g.size(), kInf);
    std::priority_queue<std::pair<int, int>, std::vector<std::pair<int, int>>, std::greater<>> pq;
    d[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        const auto [dv, v] = pq.top();
        pq.pop();
        if (dv != d[v]) continue;                              // stale entry
        for (const Edge& e : g[v])
            if (d[v] + e.w < d[e.to]) {
                d[e.to] = d[v] + e.w;
                pq.push({d[e.to], e.to});
            }
    }
    return d[t];
}

int main() {
    Graph g(4);
    g[0] = {{1, 10}, {2, 1}};
    g[2] = {{3, 1}};
    g[3] = {{1, 1}};
    const auto [edges, weight] = bfs_path(g, 0, 1);
    std::cout << "fewest edges 0->1: " << edges << " (weight " << weight << ")\n";
    std::cout << "lightest path 0->1: " << dijkstra(g, 0, 1) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* BFS's answer is optimal for its own question (edges), not ours (weight). *Weird-looking code:* `std::greater<>` turns the default max-heap into a min-heap [S031]. *Hot spots:* the stale-entry check; `kInf + w` overflow is avoided because only finite `d[v]` are popped. *Small / special cases:* if all weights were 1, both would print the same. Output:
```
fewest edges 0->1: 1 (weight 10)
lightest path 0->1: 3
```

## Common misconceptions
- **"BFS finds shortest weighted paths."** Only with equal weights; otherwise Dijkstra (non-negative) [S031].
- **"DFS finds shortest paths."** DFS follows the first branch it meets; it guarantees reachability, not distance [S013].
- **"Tree code works on graphs without a visited set."** A cycle makes it loop forever [S013].
- **"Every directed graph has a topological order."** Only DAGs do; detect cycles with colours [S058].
- **"Recursive DFS is fine on a 1000 × 1000 grid."** The recursion can be ~10^6 deep and overflow the stack; use an explicit stack or BFS [S053].

## Summary
- Look for hidden vertices and edges: grids, states, words, dependencies [S013, S031].
- BFS: fewest edges, levels, multi-source spread; DFS: reachability, components, bottom-up values, cycle colours [S013, S031].
- Weights → Dijkstra; growing connectivity → union-find; dependencies → DFS finish order reversed, colours for cycles [S031, S030, S058].
- A graph with cycles needs visited marks; a rooted tree does not [S013].
- Deep recursion on large inputs → explicit stack (L17) [S053].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| things + one-step relations (grid, states, words, dependencies) | BFS for fewest edges / levels / multi-source; DFS for reachability, components, colours, topological order | O(V + E) | different edge weights; connectivity queries between edge insertions; very deep recursion | Dijkstra (non-negative); union-find; explicit stack or BFS |

## Practice problems
- **(a) Code ladder.** Fewest single-letter changes from one 4-letter code to another, every step being a valid code from a list. *Hint:* P4 — BFS on an implicit word graph, neighbours looked up in a hash set.
- **(b) Cave systems.** Count the separate cave systems in a character map of rock and open space. *Hint:* P4 — DFS/BFS from every unvisited open cell, or union-find.
- **(c) Service start-up.** n services and "A needs B" pairs: print a start order or "impossible". *Hint:* P4 — DFS finish order with three colours.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [102 — Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) (Medium)
- [112 — Path Sum](https://leetcode.com/problems/path-sum/) (Easy)
- [98 — Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) (Medium)
- [200 — Number of Islands](https://leetcode.com/problems/number-of-islands/) (Medium)
- [133 — Clone Graph](https://leetcode.com/problems/clone-graph/) (Medium)
- [994 — Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) (Medium)
- [127 — Word Ladder](https://leetcode.com/problems/word-ladder/) (Hard)
- [207 — Course Schedule](https://leetcode.com/problems/course-schedule/) (Medium)
- [210 — Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) (Medium)
- [797 — All Paths From Source to Target](https://leetcode.com/problems/all-paths-from-source-to-target/) (Medium)

## Check questions

### L16-Q1
- subtopic: ST23
- type: mcq
- difficulty: 2
- question: **Which technique?** A campus installs fibre links between buildings one at a time (links are never removed). After each installation the operator wants to know how many separate networks the campus currently has. There are 50,000 buildings and 200,000 installations.
- options: A) A fresh BFS over the whole campus after every installation B) Union-find with path compression and union by size, decrementing a counter on every successful merge C) Dijkstra from building 0 after every installation D) A DFS topological order of the buildings
- answer: B
- grading: 1 = B: each link is one union, amortised O(α(n)), and the component count drops by one exactly when two different roots merge [S030]. A is correct but O(V + E) per installation — about 2·10^5 × 2.5·10^5 steps, far too slow [S056]; C answers weighted distances [S031]; D orders a DAG and says nothing about connectivity [S058].

### L16-Q2
- subtopic: ST23
- type: mcq
- difficulty: 2
- question: **Which technique?** A ferry company runs crossings between 3,000 ports; every crossing has its own duration in minutes (between 5 and 300). A traveller asks for the shortest total travel time from port P to port Q.
- options: A) BFS from P, counting crossings B) DFS from P exploring every route and keeping the minimum time C) Dijkstra from P with a min-heap of (time, port) and a stale-entry check D) Union-find over the ports
- answer: C
- grading: 1 = C: different non-negative weights → Dijkstra, O(m log n) [S031]. A minimises the number of crossings, not time [S031]; B is exponential in the number of simple routes; D only answers "connected?" [S030].

### L16-Q3
- subtopic: ST23
- type: short
- difficulty: 2
- question: An undirected graph has edges 0–1, 0–2, 1–3, 2–3, 3–4, 2–5, 5–6, 4–6, 6–7. BFS starts at 0 (layer 0) and takes neighbours in ascending order. In which layer is node 7?
- accept: 4 | layer 4
- answer: 4. Layer 1 = {1, 2}; layer 2 = {3, 5}; layer 3 = {4, 6}; layer 4 = {7}. The layer is the fewest number of edges from 0 [S031].
- grading: 1 = 4; 0 = 5 or 6 (followed a DFS path such as 0–1–3–4–6–7).

### L16-Q4
- subtopic: ST23
- type: true-false
- difficulty: 1
- question: If the edges of a graph have different positive weights, BFS from s still returns the minimum-total-weight path to every vertex, because it explores the closest vertices first.
- answer: False
- grading: 1 = False. BFS orders vertices by number of edges, not by total weight; that is a shortest path only when all edges cost the same. Weighted graphs need Dijkstra [S031].

### L16-Q5
- subtopic: ST23
- type: explain
- difficulty: 2
- question: Why does cycle detection in a **directed** graph need three DFS states (white / grey / black) instead of one visited flag? Use the graph 0→1, 0→2, 1→3, 2→3 (no cycle) and the graph 0→1, 1→2, 2→0 (a cycle) to show what a single visited flag gets wrong.
- answer: In the diamond 0→1, 0→2, 1→3, 2→3, DFS visits 0, 1, 3, then 2 sees 3 already visited — with a single flag that looks like "seen again ⇒ cycle", a false alarm; with colours 3 is **black** (finished), which is harmless. In 0→1→2→0, DFS at 2 sees 0, which is **grey** (still on the current path): a back edge, a real cycle. The flag cannot distinguish "finished earlier" from "on the current path"; grey means exactly "on the current path" [S058, S013].
- grading: 1 = both examples traced with the grey/black distinction; 0.5 = correct principle with one example; 0 = says a visited flag is enough.

### L16-Q6
- subtopic: ST23
- type: exercise
- difficulty: 3
- language: cpp
- question: The diameter of a tree is the number of edges on its longest path. Compute it with **two BFS passes** (BFS from any vertex to the farthest vertex u, then BFS from u; the largest distance is the diameter), in O(n) time. When several vertices are equally far, take the smallest index. Print the diameter and its two end vertices for the given 9-vertex tree and for a single-vertex tree.
- starter:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  // your code: bfs returning distances; diameter using two passes

  void show(int n, const std::vector<std::pair<int, int>>& edges) {
      // print "diameter: D (u to v)"
  }

  int main() {
      show(9, {{0, 1}, {1, 2}, {1, 3}, {3, 4}, {4, 5}, {0, 6}, {6, 7}, {3, 8}});
      show(1, {});
  }
  ```
- expected:
  ```
  diameter: 6 (5 to 7)
  diameter: 0 (0 to 0)
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  std::vector<int> bfs(const std::vector<std::vector<int>>& adj, int s) {
      std::vector<int> dist(adj.size(), -1);
      std::queue<int> q;
      dist[s] = 0;
      q.push(s);
      while (!q.empty()) {
          const int v = q.front();
          q.pop();
          for (int w : adj[v])
              if (dist[w] == -1) { dist[w] = dist[v] + 1; q.push(w); }
      }
      return dist;
  }

  int farthest(const std::vector<int>& dist) {        // smallest index among the farthest
      int best = 0;
      for (std::size_t v = 1; v < dist.size(); ++v)
          if (dist[v] > dist[static_cast<std::size_t>(best)]) best = static_cast<int>(v);
      return best;
  }

  void show(int n, const std::vector<std::pair<int, int>>& edges) {
      std::vector<std::vector<int>> adj(static_cast<std::size_t>(n));
      for (auto [a, b] : edges) { adj[a].push_back(b); adj[b].push_back(a); }
      const int u = farthest(bfs(adj, 0));
      const std::vector<int> du = bfs(adj, u);
      const int v = farthest(du);
      std::cout << "diameter: " << du[v] << " (" << u << " to " << v << ")\n";
  }

  int main() {
      show(9, {{0, 1}, {1, 2}, {1, 3}, {3, 4}, {4, 5}, {0, 6}, {6, 7}, {3, 8}});
      show(1, {});
  }
  ```
- answer: BFS from 0 reaches 5 last (distance 4: 0–1–3–4–5); BFS from 5 reaches 7 last (5–4–3–1–0–6–7 = 6 edges). In a tree the farthest vertex from any start is an end of some longest path (a standard property, [unsourced] here — the exercise grades the program, not this fact), so the second BFS measures the diameter; each BFS is O(n) on a tree [S031]. Checking all pairs would be O(n²).
- grading: 1 = exact output with two BFS (or a single DFS computing heights) in O(n); 0.5 = correct output with BFS from every vertex (O(n²)); 0 = wrong output or doesn't compile.
