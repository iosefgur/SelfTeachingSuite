---
id: L08
title: "Connections: BFS, DFS, DSU, topological sort, Dijkstra"
subtopics: [ST11, ST12]
minutes: 54
prerequisites: [L04]
---
## Objectives
By the end you can:
1. **Turn** a grid or a list of pairs into a graph.
2. **Choose** the right graph method from a table, and say why the others do not fit.
3. **Write** BFS, DFS and Dijkstra (flood fill and shortest paths).
4. **Write** a DSU, Kahn's algorithm and a three-colour DFS (groups, order, cycles).

## Theory

### From the input to a graph
A **graph** is a set of **vertices** (things) and **edges** (connections between two things). An edge is **directed** if it only works one way (a → b), otherwise **undirected**. A **weight** is a number on an edge, such as a length or a time. We write n for the number of vertices and m for the number of edges.

The words "connected", "reachable", "before", "depends on" and "route" in a problem are Step 4 signals for a graph. The input usually has one of two shapes:

- **A list of pairs.** Build an **adjacency list**: `g[v]` is the vector of neighbours of `v`. For an undirected edge, store both directions. Building costs O(n + m).
- **A grid.** Do not build anything. Each cell is a vertex, and its four neighbours are its edges [S009]. A grid with R rows and C columns has R · C vertices and at most 4 edges per cell, so "O(n + m)" means O(R · C).

▶ Check: L08-Q2

### BFS and DFS: visit everything once
**BFS** (breadth-first search) uses a `std::queue`. It visits the start, then all vertices one edge away, then two edges away, and so on. So the first visit to a vertex uses the **fewest edges** possible [S009]. Keep `dist[v]`, with −1 for "not visited yet".

**Mark a vertex when you push it**, not when you pop it [S034]. Otherwise, several neighbours can push the same vertex before it is popped.

**DFS** (depth-first search) goes as deep as it can, then steps back [S010]. Recursion is the shortest way to write it. DFS does **not** find shortest paths: it may reach a near vertex by a long detour.

Both visit each vertex once and look at each edge a constant number of times: O(n + m) [S009][S010]. One start reaches only its own **component** (connected group). To cover the whole graph, loop over all vertices and start again from every unvisited one [S010]. In an undirected graph, the number of starts is the number of components.

Recursive DFS on a very deep graph can exhaust the call stack. Then use BFS or your own stack [S010][S034].

▶ Check: L08-Q2

### Dijkstra: the cheapest path with weights
When edges have weights, fewest edges is not the same as smallest total. **Dijkstra's algorithm** always continues from the open vertex with the smallest known distance. It needs weights **≥ 0** [S009]. Reason: when v has the smallest open distance, every other route to v must first pass through an open vertex that is at least as far away, and then it can only grow. So the distance of v is final [S009]. A negative edge breaks this argument.

Implementation with a min-heap (L04) [S009]:

1. The heap holds pairs (distance, vertex), smallest on top. Start with (0, source).
2. Pop a pair. If its distance is not equal to `dist[v]`, it is **stale**: we found a shorter way after pushing it. Skip it.
3. Otherwise look at every edge v → to. If `dist[v] + weight` is smaller than `dist[to]`, store it and push a new pair.

The cost is O(m log n). Without the stale check it can grow to O(n · m) [S009].

**Overflow.** Do not use `INT_MAX` as "infinity" and then add a weight to it [S009]. We use `long long` and half of its maximum.

▶ Check: L08-Q1, L08-Q3

### DSU: groups that only grow
A **DSU** (disjoint set union, also "union-find") stores groups. Each group is a tree, and its root is the name of the group. `find(x)` returns the root. `unite(a, b)` links the two roots if they differ [S008]. Two improvements keep the trees flat [S008]:

- **Path compression:** `find` hangs the visited vertices directly under the root.
- **Union by size:** the smaller tree goes below the larger one.

With both, one operation costs nearly O(1), averaged over many operations (this is called **amortised**) [S008]. DSU is the natural choice when edges **arrive one by one** and you must answer between the arrivals: a new BFS after each edge would repeat the same work (Step 3).

If `unite(a, b)` finds equal roots, then a and b were already connected. So in an **undirected** graph this edge closes a cycle [S008].

▶ Check: L08-Q5

### Order and directed cycles: Kahn and three colours
A **topological order** puts every vertex after all vertices that point to it. It exists only if the directed graph has no cycle [S012].

**Kahn's algorithm** [S011]: count the incoming edges of each vertex (its **in-degree**). Put every vertex with in-degree 0 in a queue. Pop a vertex, output it, and lower the in-degree of its neighbours. A neighbour that reaches 0 joins the queue. Cost: O(n + m). The vertices on a cycle wait for each other forever, so **the output is shorter than n exactly when there is a cycle** [S011].

**Three-colour DFS** [S010]: white = not visited, gray = on the current DFS path, black = finished. An edge to a **gray** vertex leads back into the current path, so it closes a cycle. An edge to a **black** vertex does not: everything behind that vertex was already explored.

▶ Check: L08-Q6

### The choice table
| The question asks for | Use | Why not the others |
|---|---|---|
| Fewest steps, all edges equal | BFS | DFS can take a detour |
| Smallest total, weights ≥ 0 | Dijkstra | BFS counts edges, not weights |
| Groups, all edges known | DFS, BFS or DSU | all three work in about O(n + m) |
| Groups while edges arrive one by one | DSU | BFS would restart after every edge |
| An order that respects "a before b" | Kahn | DSU ignores direction |
| Cycle in a **directed** graph | Kahn or three colours | DSU reports false cycles |
| Cycle in an **undirected** graph | DSU, or DFS that skips the edge to its parent | Kahn needs directions |

Sources for the rows: [S008][S009][S010][S011].

### Trap: the right tool on the wrong graph
**BFS on weighted edges.** Take 0 → 2 with weight 10, 0 → 1 with weight 3, and 1 → 2 with weight 4. BFS reaches vertex 2 in one step, by the route of cost 10. The route over vertex 1 has two edges but costs only 7. Program P5 uses these edges.

**DSU on directed edges.** Take the "diamond" 0 → 1, 0 → 2, 1 → 3, 2 → 3. There is no directed cycle, because all arrows go from smaller to larger numbers. But DSU ignores arrows. Before the last edge, 2 and 3 are already in one group, so DSU reports a cycle. This is wrong. P2 shows the false alarm, and P4 gives the right answer.

▶ Check: L08-Q1, L08-Q4

## Worked examples

### P1: Number of Islands (LC 200)
[LC 200](https://leetcode.com/problems/number-of-islands/), in our words: a grid of `'1'` (land) and `'0'` (water) is a map. Land cells that touch up, down, left or right belong to the same island. Count the islands. In our version, the grid has at most 300 × 300 cells.

- Step 1 Scale: 90 000 cells. One visit per cell is cheap, so O(R · C) fits easily.
- Step 2 Given: nothing is sorted. May we change the grid? If yes, we can turn visited land into water and need no extra table.
- Step 3 Contradiction: nothing here.
- **Step 4 Structure: "land cells that touch" = components of a grid graph → flood fill with DFS or BFS from every unvisited land cell.**
- Step 5 Check: grid borders; a grid without land; one huge island makes recursive DFS very deep, so BFS is safer.

The same `bfs` function also gives the fewest steps in a maze.

```cpp
#include <iostream>   // P1: LC 200 with DFS and with BFS, plus the fewest steps in a grid
#include <queue>
#include <string>
#include <utility>
#include <vector>
using Grid = std::vector<std::string>;
using Table = std::vector<std::vector<int>>;
const int DR[4] = {1, -1, 0, 0}, DC[4] = {0, 0, 1, -1};

bool isCell(const Grid& g, int r, int c, char kind) {      // inside the grid and of this kind?
    return r >= 0 && r < static_cast<int>(g.size()) && c >= 0 && c < static_cast<int>(g[0].size()) && g[r][c] == kind;
}
void dfs(Grid& g, int r, int c) {
    if (!isCell(g, r, c, '1')) return;
    g[r][c] = '0';                                         // mark: turn visited land into water
    for (int d = 0; d < 4; ++d) dfs(g, r + DR[d], c + DC[d]);
}
void bfs(const Grid& g, int r, int c, Table& dist) {       // dist -1 = not visited yet
    std::queue<std::pair<int, int>> q;
    dist[r][c] = 0; q.push({r, c});
    while (!q.empty()) {
        const auto [cr, cc] = q.front(); q.pop();
        for (int d = 0; d < 4; ++d) {
            const int nr = cr + DR[d], nc = cc + DC[d];
            if (!isCell(g, nr, nc, g[cr][cc]) || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[cr][cc] + 1;               // mark when pushing
            q.push({nr, nc});
        }
    }
}
int main() {
    const Grid map = {"11010", "01000", "00011", "10011"};
    Grid copy = map;                                       // dfs changes the grid, so give it a copy
    Table dist(map.size(), std::vector<int>(map[0].size(), -1));
    int byDfs = 0, byBfs = 0;
    for (int r = 0; r < 4; ++r) for (int c = 0; c < 5; ++c) {
        if (copy[r][c] == '1') { ++byDfs; dfs(copy, r, c); }
        if (map[r][c] == '1' && dist[r][c] == -1) { ++byBfs; bfs(map, r, c, dist); }
    }
    std::cout << "islands: DFS " << byDfs << ", BFS " << byBfs << '\n';
    const Grid maze = {"..#.", ".##.", "...."};            // '.' = free, '#' = wall
    Table steps(3, std::vector<int>(4, -1));
    bfs(maze, 0, 0, steps);
    std::cout << "fewest steps to (0,3): " << steps[0][3] << ", to the wall (0,2): " << steps[0][2] << '\n';
}
```
Output:
```
islands: DFS 4, BFS 4
fewest steps to (0,3): 7, to the wall (0,2): -1
```
Complexity: O(R · C) time. The marks and the queue (or the recursion) use O(R · C) memory.

### P2: DSU, one cable at a time
Eight computers; after each cable we know at once whether it joined two groups. The second part feeds the directed diamond from the trap into a DSU.

```cpp
// P2: DSU with path compression and union by size
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

struct Dsu {
    std::vector<int> parent, size;
    int sets;
    explicit Dsu(int n) : parent(n), size(n, 1), sets(n) { std::iota(parent.begin(), parent.end(), 0); }
    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
        return parent[x];
    }
    bool unite(int a, int b) {                             // false = already in the same set
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (size[a] < size[b]) std::swap(a, b);
        parent[b] = a;                                     // hang the smaller tree below the larger one
        size[a] += size[b];
        --sets;
        return true;
    }
};

int main() {
    Dsu d(8);                                              // 8 computers, cables arrive one by one
    const std::vector<std::pair<int, int>> cables = {{0, 4}, {1, 5}, {4, 5}, {2, 6}, {0, 1}};
    for (const auto& [a, b] : cables)
        std::cout << a << '-' << b << (d.unite(a, b) ? ": joined" : ": already connected, closes a cycle") << '\n';
    std::cout << "groups: " << d.sets << ", size of the group of 5: " << d.size[d.find(5)] << '\n';

    Dsu wrong(4);                                          // directed diamond 0->1, 0->2, 1->3, 2->3
    bool cycle = false;
    for (const auto& [a, b] : std::vector<std::pair<int, int>>{{0, 1}, {0, 2}, {1, 3}, {2, 3}})
        if (!wrong.unite(a, b)) cycle = true;
    std::cout << "DSU on the directed diamond says cycle: " << (cycle ? "yes (wrong!)" : "no") << '\n';
}
```
Output:
```
0-4: joined
1-5: joined
4-5: joined
2-6: joined
0-1: already connected, closes a cycle
groups: 4, size of the group of 5: 4
DSU on the directed diamond says cycle: yes (wrong!)
```

### P3: Course Schedule (LC 207)
[LC 207](https://leetcode.com/problems/course-schedule/), in our words: you get n courses and rules "course a needs course b first". Can all courses be finished? In our version, n ≤ 2 000 and there are at most 5 000 rules.

- Steps 1–3: O(n + m) is tiny; no useful order in the input; no repeated search.
- **Step 4 Structure: "b before a" = directed edge b → a. "All can be finished" = no cycle → Kahn, then compare the output length with n.**
- Step 5 Check: a course without any rule has in-degree 0 and must enter the queue too [S011].

```cpp
// P3: LC 207 with Kahn's algorithm
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

// pair {course, before}: 'before' must be finished first, so the edge is before -> course
std::vector<int> kahn(int n, const std::vector<std::pair<int, int>>& rules) {
    std::vector<std::vector<int>> next(n);
    std::vector<int> indegree(n, 0);
    for (const auto& [course, before] : rules) {
        next[before].push_back(course);
        ++indegree[course];
    }
    std::queue<int> ready;
    for (int v = 0; v < n; ++v)
        if (indegree[v] == 0) ready.push(v);               // isolated courses start here too
    std::vector<int> order;
    while (!ready.empty()) {
        const int v = ready.front();
        ready.pop();
        order.push_back(v);
        for (int to : next[v])
            if (--indegree[to] == 0) ready.push(to);       // the last rule of 'to' is satisfied
    }
    return order;
}

void report(int n, const std::vector<std::pair<int, int>>& rules) {
    const std::vector<int> order = kahn(n, rules);
    std::cout << "output:";
    for (int v : order) std::cout << ' ' << v;
    std::cout << (static_cast<int>(order.size()) == n ? " -> possible\n" : " -> impossible, there is a cycle\n");
}

int main() {
    report(5, {{1, 0}, {2, 0}, {3, 1}, {3, 2}});           // course 4 has no rule at all
    report(4, {{1, 0}, {2, 1}, {3, 2}, {1, 3}});           // 1 -> 2 -> 3 -> 1
}
```
Output:
```
output: 0 4 1 2 3 -> possible
output: 0 -> impossible, there is a cycle
```
In the second case only course 0 comes out. Courses 1, 2 and 3 wait for each other. The first order is not the only valid one: 0 1 2 3 4 is valid as well.

### P4: Three colours on two small graphs
```cpp
// P4: cycle test in a directed graph with three colours
#include <iostream>
#include <vector>
using Graph = std::vector<std::vector<int>>;
enum class Colour { white, gray, black };                  // not visited, on the current path, finished

bool findsCycle(const Graph& g, int v, std::vector<Colour>& colour) {
    colour[v] = Colour::gray;
    for (int to : g[v]) {
        if (colour[to] == Colour::gray) return true;       // back to the current path: cycle
        if (colour[to] == Colour::white && findsCycle(g, to, colour)) return true;
        // black: 'to' is finished and leads to no cycle, nothing to do
    }
    colour[v] = Colour::black;
    return false;
}

bool hasCycle(const Graph& g) {
    std::vector<Colour> colour(g.size(), Colour::white);
    for (int v = 0; v < static_cast<int>(g.size()); ++v)   // start from every unvisited vertex
        if (colour[v] == Colour::white && findsCycle(g, v, colour)) return true;
    return false;
}

int main() {
    const Graph diamond = {{1, 2}, {3}, {3}, {}};          // 0->1, 0->2, 1->3, 2->3
    const Graph loop = {{1}, {2}, {3}, {1}};               // 0->1, 1->2, 2->3, 3->1
    std::cout << std::boolalpha;
    std::cout << "diamond has a cycle: " << hasCycle(diamond) << '\n';
    std::cout << "loop has a cycle: " << hasCycle(loop) << '\n';
}
```
Output:
```
diamond has a cycle: false
loop has a cycle: true
```
In the diamond, the DFS finishes 3 and then 1 first. Later the edge 2 → 3 meets the **black** vertex 3: no cycle. In the loop, the edge 3 → 1 meets the **gray** vertex 1: cycle.

### P5: Network Delay Time (LC 743)
[LC 743](https://leetcode.com/problems/network-delay-time/), in our words: computers are joined by one-way cables, and each cable has a travel time. One computer sends a signal, and every computer passes it on at once. After how much time have all computers received it? Answer −1 if some computer never does. In our version, computers are numbered from 0, n ≤ 1 000, m ≤ 10 000 and times are 0 to 10^6.

- Step 1 Scale: m · log₂ n ≈ 10 000 · 10 = 10^5. O(m log n) fits.
- Step 2 Given: the cables are in no useful order. The times are ≥ 0; this allows Dijkstra.
- Step 3 Contradiction: "the nearest open vertex" is needed again and again → min-heap as the mediator.
- **Step 4 Structure: shortest paths with weights ≥ 0 from one source → Dijkstra. The answer is the largest distance.**
- Step 5 Check: infinity + time must not overflow; an unreachable computer gives −1; n = 1 gives 0.

The program also prints what the heap returns, as pairs (distance, vertex).

```cpp
// P5: LC 743 with Dijkstra's algorithm
#include <algorithm>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>
struct Cable { int from, to, time; };

long long lastArrival(int n, const std::vector<Cable>& cables, int source) {
    std::vector<std::vector<std::pair<int, int>>> g(n);    // g[v] = list of {neighbour, time}
    for (const Cable& c : cables) g[c.from].push_back({c.to, c.time});
    const long long INF = std::numeric_limits<long long>::max() / 2;   // INF + time cannot overflow
    std::vector<long long> dist(n, INF);
    using Item = std::pair<long long, int>;                // {distance, vertex}
    std::priority_queue<Item, std::vector<Item>, std::greater<Item>> heap;   // smallest on top
    dist[source] = 0;
    heap.push({0, source});
    while (!heap.empty()) {
        const auto [d, v] = heap.top();
        heap.pop();
        if (d != dist[v]) {                                // stale: a shorter way was found later
            std::cout << "  skip (" << d << ", " << v << ")\n";
            continue;
        }
        std::cout << "  pop (" << d << ", " << v << ")\n";
        for (const auto& [to, time] : g[v])
            if (d + time < dist[to]) {
                dist[to] = d + time;
                heap.push({dist[to], to});
            }
    }
    const long long last = *std::max_element(dist.begin(), dist.end());
    return last == INF ? -1 : last;                        // somebody never got the signal
}

int main() {
    const std::vector<Cable> cables = {{0, 2, 10}, {0, 1, 3}, {1, 2, 4}, {2, 3, 2}};
    for (int source : {0, 1}) {
        std::cout << "source " << source << ":\n";
        const long long answer = lastArrival(4, cables, source);
        std::cout << "  answer " << answer << '\n';
    }
}
```
Output:
```
source 0:
  pop (0, 0)
  pop (3, 1)
  pop (7, 2)
  pop (9, 3)
  skip (10, 2)
  answer 9
source 1:
  pop (0, 1)
  pop (4, 2)
  pop (6, 3)
  answer -1
```
From source 0, vertex 2 enters the heap twice: first with 10, then with the better 7. When the old pair (10, 2) comes out, it is stale and we skip it. From source 1, vertex 0 is never reached, so the answer is −1. Complexity: O(m log n) time [S009] and O(n + m) memory.

## Common misconceptions
- **"A `visited` array is enough to find a directed cycle."** No. A visited vertex may be black, and then there is no cycle [S010]. You need gray, or Kahn.
- **"Vertices without edges can be ignored in Kahn."** No. They have in-degree 0 and must be queued [S011]. Otherwise the output is too short and you report a false cycle.
- **"BFS gives the shortest route."** Only when every edge counts the same [S009].
- **"DSU finds every cycle."** Only in undirected graphs [S008].
- **"The topological order is unique."** Often several orders are valid [S011][S012].

## Summary
- Pairs → adjacency list; grid → cells are vertices and need no list.
- BFS = fewest edges, mark when pushing. DFS = components and cycles. Both O(n + m).
- Dijkstra = weights ≥ 0, min-heap, skip stale pairs, O(m log n), safe infinity.
- DSU = groups while edges arrive, undirected only. Kahn = order; output shorter than n means a cycle.
- Three colours: an edge to gray is a cycle, an edge to black is not.

## Optional practice
Not graded, outside the 60 minutes.

1. Submit on leetcode.com: [LC 200](https://leetcode.com/problems/number-of-islands/), [LC 207](https://leetcode.com/problems/course-schedule/), [LC 743](https://leetcode.com/problems/network-delay-time/) (check on the page how the vertices are numbered).
2. After the check questions and the quiz: [LC 684](https://leetcode.com/problems/redundant-connection/) and [LC 802](https://leetcode.com/problems/find-eventual-safe-states/).
3. DFS with an explicit stack. The chain below has 200 000 vertices. A recursive DFS would need 200 000 open calls; here the list of open vertices is an ordinary container.

```cpp
// Optional: DFS with an explicit stack, safe for very deep graphs
#include <iostream>
#include <stack>
#include <vector>

int main() {
    const int n = 200000;                                  // one long chain 0 - 1 - 2 - ...
    std::vector<std::vector<int>> g(n);
    for (int v = 0; v + 1 < n; ++v) {
        g[v].push_back(v + 1);
        g[v + 1].push_back(v);
    }
    std::vector<char> seen(n, 0);
    std::stack<int> todo;                                  // lives on the heap, not on the call stack
    todo.push(0);
    seen[0] = 1;
    int visited = 0;
    while (!todo.empty()) {
        const int v = todo.top();
        todo.pop();
        ++visited;
        for (int to : g[v])
            if (!seen[to]) {
                seen[to] = 1;
                todo.push(to);
            }
    }
    std::cout << "visited " << visited << " vertices\n";
}
```
Output:
```
visited 200000 vertices
```

## Check questions

### L08-Q1
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: A map has towns and roads. Each road has its own length, and no length is negative. You need the length of the shortest route between two towns. Which method fits?
- options: A) BFS from the first town, because the first visit is always the shortest route B) DFS, because it tries one route to the end before the next C) Dijkstra with a min-heap of (distance, town) D) Kahn's algorithm, because it processes the towns in order
- answer: C
- grading: 1 = C. Weights ≥ 0 and a smallest total → Dijkstra [S009]. A is the common mistake: BFS minimises the number of roads, not their total length [S009]. B finds some route, not the shortest. D orders "before" rules and does not measure paths.

### L08-Q2
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: Complete `fewestSteps`. The grid has free cells `.`, walls `#`, one start `S` and one target `T`. One step goes up, down, left or right. Return the fewest steps from S to T, or −1 if T cannot be reached. In our version, the grid has at most 300 × 300 cells. The start is already in the queue.
- starter:
  ```cpp
  #include <iostream>
  #include <queue>
  #include <string>
  #include <utility>
  #include <vector>

  // fewest steps from S to T (up, down, left, right; '#' is a wall), or -1
  int fewestSteps(const std::vector<std::string>& g) {
      const int rows = static_cast<int>(g.size()), cols = static_cast<int>(g[0].size());
      std::vector<std::vector<int>> dist(rows, std::vector<int>(cols, -1));   // -1 = not visited
      std::queue<std::pair<int, int>> q;
      for (int r = 0; r < rows; ++r)
          for (int c = 0; c < cols; ++c)
              if (g[r][c] == 'S') {
                  dist[r][c] = 0;
                  q.push({r, c});
              }
      // your code: run the BFS; return the distance when you reach T
      return -1;
  }

  int main() {
      std::cout << fewestSteps({"S.#..",
                                ".##.T",
                                "...#.",
                                "#...."}) << '\n';
      std::cout << fewestSteps({"S.#T",
                                "..#.",
                                ".#.."}) << '\n';
  }
  ```
- expected:
  ```
  9
  -1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <queue>
  #include <string>
  #include <utility>
  #include <vector>

  // fewest steps from S to T (up, down, left, right; '#' is a wall), or -1
  int fewestSteps(const std::vector<std::string>& g) {
      const int rows = static_cast<int>(g.size()), cols = static_cast<int>(g[0].size());
      std::vector<std::vector<int>> dist(rows, std::vector<int>(cols, -1));   // -1 = not visited
      std::queue<std::pair<int, int>> q;
      for (int r = 0; r < rows; ++r)
          for (int c = 0; c < cols; ++c)
              if (g[r][c] == 'S') {
                  dist[r][c] = 0;
                  q.push({r, c});
              }
      const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
      while (!q.empty()) {
          const auto [r, c] = q.front();
          q.pop();
          if (g[r][c] == 'T') return dist[r][c];
          for (int d = 0; d < 4; ++d) {
              const int nr = r + dr[d], nc = c + dc[d];
              if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
              if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
              dist[nr][nc] = dist[r][c] + 1;                 // mark when pushing
              q.push({nr, nc});
          }
      }
      return -1;
  }

  int main() {
      std::cout << fewestSteps({"S.#..",
                                ".##.T",
                                "...#.",
                                "#...."}) << '\n';
      std::cout << fewestSteps({"S.#T",
                                "..#.",
                                ".#.."}) << '\n';
  }
  ```
- answer: All steps cost the same, so BFS finds the fewest steps [S009]. Pop a cell, stop if it is T, otherwise push every free unvisited neighbour with distance + 1 and mark it at once through `dist`. If the queue runs empty, T is unreachable: −1. Each cell enters the queue at most once, so the cost is O(R · C).
- hint: `dist[r][c] == -1` means "not visited". Set it in the same place where you push the cell.
- grading: 1 = right output in O(R · C) with marking; 0.5 = right output but a slower class (for example cells are pushed many times, or a DFS over all paths), or one small bug such as a missing border test; 0 = otherwise.

### L08-Q3
- subtopic: ST11
- type: short
- difficulty: 2
- question: Directed edges with weights: A → B 4, A → C 1, C → B 2, B → D 5. What is the shortest distance from A to D?
- answer: 8. Dijkstra finishes A (0), C (1), B (1 + 2 = 3, better than 4) and D (3 + 5 = 8) [S009].
- accept: 8 | eight | 8.0
- grading: 1 = 8; 0 = 9 (that is A → B → D, the route with fewer edges) or any other value.

### L08-Q4
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: Which tool does **not** correctly detect a cycle in a **directed** graph?
- options: A) Kahn's algorithm, comparing the output length with n B) DFS with three colours C) DFS that reports a cycle when an edge leads to a vertex on the current path D) DSU, reporting a cycle when both ends of an edge are already in one set
- answer: D
- grading: 1 = D. DSU ignores the direction of edges, so it reports a false cycle when two directed paths only meet in the same vertex [S008]. A is correct: the output is shorter than n exactly when a cycle exists [S011]. B and C are the same correct idea: "on the current path" is gray [S010].

### L08-Q5
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: cpp
- question: [LC 684](https://leetcode.com/problems/redundant-connection/), in our words: an undirected graph was a tree (connected, no cycle), and then one extra edge was added. You get its n edges as a list; the vertices are 1..n. In our version, n ≤ 100 000, and you print the first edge in the list that closes a cycle. Complete the DSU and `printExtraEdge`.
- starter:
  ```cpp
  #include <iostream>
  #include <numeric>
  #include <utility>
  #include <vector>

  struct Dsu {
      std::vector<int> parent, size;
      explicit Dsu(int n) : parent(n), size(n, 1) { std::iota(parent.begin(), parent.end(), 0); }
      int find(int x) {
          // your code: return the root of x, with path compression
          return x;
      }
      bool unite(int a, int b) {   // false if a and b were already connected
          // your code: link the smaller tree below the larger one
          return true;
      }
  };

  // vertices are 1..n and there are n edges; print the first edge that closes a cycle
  void printExtraEdge(const std::vector<std::pair<int, int>>& edges) {
      // your code: one DSU, one loop over the edges
  }

  int main() {
      printExtraEdge({{1, 3}, {2, 4}, {3, 4}, {1, 2}, {4, 5}});
      printExtraEdge({{1, 2}, {3, 4}, {5, 6}, {2, 3}, {4, 5}, {6, 1}});
  }
  ```
- expected:
  ```
  1 2
  6 1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <numeric>
  #include <utility>
  #include <vector>

  struct Dsu {
      std::vector<int> parent, size;
      explicit Dsu(int n) : parent(n), size(n, 1) { std::iota(parent.begin(), parent.end(), 0); }
      int find(int x) {
          if (parent[x] != x) parent[x] = find(parent[x]);
          return parent[x];
      }
      bool unite(int a, int b) {   // false if a and b were already connected
          a = find(a);
          b = find(b);
          if (a == b) return false;
          if (size[a] < size[b]) std::swap(a, b);
          parent[b] = a;
          size[a] += size[b];
          return true;
      }
  };

  // vertices are 1..n and there are n edges; print the first edge that closes a cycle
  void printExtraEdge(const std::vector<std::pair<int, int>>& edges) {
      Dsu dsu(static_cast<int>(edges.size()) + 1);
      for (const auto& [a, b] : edges)
          if (!dsu.unite(a, b)) {
              std::cout << a << ' ' << b << '\n';
              return;
          }
  }

  int main() {
      printExtraEdge({{1, 3}, {2, 4}, {3, 4}, {1, 2}, {4, 5}});
      printExtraEdge({{1, 2}, {3, 4}, {5, 6}, {2, 3}, {4, 5}, {6, 1}});
  }
  ```
- answer: Add the edges one by one. If both ends already have the same root, a path between them exists, so this edge closes the cycle [S008]. The edges are undirected, so DSU is allowed. With path compression and union by size the total cost is nearly O(n) [S008].
- hint: `unite` must call `find` on both vertices before it compares them.
- grading: 1 = right output with a working DSU (path compression or union by size, O(n log n) or better); 0.5 = right output but a slower class (for example a new BFS for every edge, O(n²)), or one small bug; 0 = otherwise.

### L08-Q6
- subtopic: ST12
- type: explain
- difficulty: 2
- question: In a three-colour DFS of a directed graph, you follow an edge and meet a **black** vertex. Why does this not mean that there is a cycle? What colour would mean a cycle, and why? Give a small example graph for the black case.
- answer: Black means finished: the DFS has already explored everything that can be reached from this vertex, and it has left it. If the black vertex could reach the current vertex, then this connection would have been explored before the vertex became black. So the edge cannot close a cycle [S010]. Gray means "on the current DFS path". An edge to a gray vertex g closes a cycle, because the path already leads from g to the current vertex [S010]. Example: 0 → 1, 0 → 2, 2 → 1. The DFS from 0 finishes 1 first (black), then goes to 2, and the edge 2 → 1 meets black 1. There is no directed cycle.
- grading: 1 = black is finished and cannot lead back + gray is on the current path and closes a cycle + a correct example; 0.5 = the meaning of the colours is right but there is no reason or no valid example; 0 = says that any visited vertex means a cycle.
