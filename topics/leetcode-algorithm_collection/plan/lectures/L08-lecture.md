---
id: L08
title: "Connections: BFS, DFS, DSU, topological sort, Dijkstra"
minutes: 19
sources: [S008, S009, S010, S011, S012, S034]
---
## Five tools for connections

Welcome to lesson eight, the graph lesson. It holds more tools than any other lesson in this course: breadth-first search, depth-first search, the disjoint set union, Kahn's algorithm with its partner the three-colour search, and Dijkstra's algorithm. Do not try to memorise five separate programs. Instead, listen for one question all through this lecture: which question does each tool answer, and why do the other tools not fit? At the end we put the answers together into one choice table, and we look at two traps where a good tool meets the wrong graph.

## From the input to a graph

A graph is a set of vertices, which are things, and edges, which are connections between two things. An edge is directed if it works only one way, from a to b. Otherwise it is undirected. A weight is a number on an edge, such as a length or a travel time. We write n for the number of vertices and m for the number of edges.

How do you recognise a graph problem in step four? Listen for words like "connected", "reachable", "before", "depends on" and "route". They are signals.

The input usually comes in one of two shapes. The first shape is a list of pairs. Then you build an adjacency list: for each vertex v, a vector of its neighbours. For an undirected edge you store both directions. Building it costs O(n plus m). The second shape is a grid, a map of cells. Here you build nothing at all. Each cell is a vertex, and its four neighbours, up, down, left and right, are its edges [S009]. A grid with R rows and C columns has R times C vertices and at most four edges per cell, so when we say O(n plus m) for a grid, we simply mean O(R times C).

## BFS and DFS: visit everything once

Breadth-first search, or BFS, uses a queue. It visits the start, then all vertices one edge away, then all vertices two edges away, and so on, in rings. Because of this order, the first time BFS reaches a vertex, it has used the fewest edges possible [S009]. So BFS gives shortest paths, as long as every edge counts the same. You keep a distance array, with minus one meaning "not visited yet".

There is one rule that is easy to get wrong: mark a vertex when you push it into the queue, not when you pop it [S034]. If you mark it only when you pop it, then several neighbours can push the same vertex before it comes out, and the queue fills with copies.

Depth-first search, or DFS, goes as deep as it can along one path, and then steps back [S010]. Recursion is the shortest way to write it. But DFS does not find shortest paths. It may reach a near vertex by a long detour, simply because that detour happened to come first.

Both searches visit each vertex once and look at each edge a constant number of times, so both cost O(n plus m) [S009][S010]. One start, however, reaches only its own component, the connected group it belongs to. To cover the whole graph, loop over all vertices and start a new search from each vertex that is still unvisited [S010]. In an undirected graph, the number of starts you needed is exactly the number of components.

A warning about depth. A recursive DFS on a very deep graph, such as one long chain, can exhaust the call stack. Then use BFS, or write the DFS with your own explicit stack [S010][S034]. The lesson's optional program does this on a chain of two hundred thousand vertices. The list of open vertices is an ordinary stack container that lives on the heap, not on the call stack, and the program visits all two hundred thousand vertices safely.

## Number of Islands

The first worked example is LeetCode 200, Number of Islands. In our words: a grid of ones for land and zeros for water is a map. Land cells that touch up, down, left or right belong to the same island. Count the islands. Our version has at most three hundred by three hundred cells.

Step one, scale: ninety thousand cells, and one visit per cell is cheap. Step two, given: nothing is sorted, but there is a question to ask. May we change the grid? If yes, we can turn visited land into water and need no extra table of marks. Step three finds nothing repeated. Step four, structure: land cells that touch are the components of a grid graph, so we flood fill, starting a DFS or a BFS from every land cell that has not been visited yet, and we count the starts. Step five, check: the borders of the grid, a grid without any land, and one huge island, which makes a recursive DFS very deep, so BFS is the safer choice.

The program does it both ways. The DFS version works on a copy of the map. Each time it finds land, it counts one island and calls a recursive function that turns that cell into water and then calls itself on the four neighbours. The BFS version leaves the map alone and fills a distance table instead. Both report four islands on the example map. The same BFS function is then reused on a small maze of free cells and walls. Starting at the top left corner, it finds that the fewest steps to the cell at the top right are seven, because a wall forces a long way round, and that a wall cell itself is never reached, so its distance stays minus one. The cost is O(R times C) for time and for memory.

## Dijkstra: the cheapest path with weights

When edges have weights, fewest edges is no longer the same as smallest total. Dijkstra's algorithm answers this question. It always continues from the open vertex with the smallest known distance. It needs all weights to be zero or more [S009].

Why does this work? When a vertex v has the smallest distance among all open vertices, every other route to v must first pass through some open vertex, and that vertex is at least as far away. From there the route can only grow, because no weight is negative. So the distance of v is final [S009]. And now you can hear why a negative edge breaks the argument: a route could become shorter again after the open vertex.

The implementation uses the min-heap from lesson four [S009]. The heap holds pairs of distance and vertex, with the smallest distance on top. Start by pushing distance zero with the source. Then repeat: pop a pair. If its distance is not equal to the current best distance of its vertex, the pair is stale. We found a shorter way after it was pushed, so skip it. Otherwise look at every edge from v. If the distance of v plus the weight is smaller than the known distance of the neighbour, store the new distance and push a new pair. The cost is O(m log n). Without the stale check, it can grow to O(n times m) [S009].

One more detail: overflow. Do not use the largest `int` as infinity and then add a weight to it [S009]. The lesson uses `long long`, and as infinity half of its largest value, so that infinity plus a weight still fits.

The worked example is LeetCode 743, Network Delay Time. In our words: computers are joined by one-way cables, each with a travel time. One computer sends a signal, and every computer passes it on at once. After how much time have all computers received it? Answer minus one if some computer never does. In our version there are up to a thousand computers, ten thousand cables, and times from zero to a million. Scale: m times log n is about ten thousand times ten, so about a hundred thousand steps, which fits. Given: all times are zero or more, and that allows Dijkstra. Contradiction: we need "the nearest open vertex" again and again, and the min-heap is the mediator. Structure: shortest paths from one source with non-negative weights, so Dijkstra, and the answer is the largest of the distances. Check: infinity plus a time must not overflow, an unreachable computer gives minus one, and a single computer gives zero.

The example has four computers. There is a cable from zero to two with time ten, from zero to one with time three, from one to two with time four, and from two to three with time two. The program prints what the heap returns. From source zero it pops zero with distance zero, then computer one at three, then computer two at seven, then computer three at nine. And then an old pair comes out: computer two with distance ten. That was pushed before the better route through computer one was found, so it is stale and is skipped. The answer is nine. From source one, computer zero is never reached, so the answer is minus one.

## DSU: groups that only grow

The disjoint set union, DSU for short, also called union-find, stores groups. Each group is a tree, and the root of the tree is the name of the group. The operation `find` returns the root of an element. The operation `unite` takes two elements, finds their roots, and links the two roots if they differ [S008].

Two improvements keep the trees flat [S008]. Path compression: while `find` walks up to the root, it hangs every visited vertex directly under the root, so the next `find` is short. Union by size: when two trees are linked, the smaller tree goes below the larger one. With both improvements, one operation costs nearly constant time, averaged over many operations. That kind of average is called amortised [S008].

When is DSU the natural choice? When edges arrive one by one, and you must answer questions between the arrivals. A new BFS after every edge would repeat the same work again and again, which is exactly the kind of repetition that step three looks for.

There is a bonus. If `unite` finds that both elements already have the same root, they were already connected. So in an undirected graph, this new edge closes a cycle [S008].

The lesson's program shows eight computers and cables arriving one at a time. Zero with four: joined. One with five: joined. Four with five: joined, and now zero, one, four and five are one group. Two with six: joined. Then zero with one: already connected, so this cable closes a cycle. At the end there are four groups, and the group of computer five has four members.

## Order and directed cycles: Kahn and three colours

A topological order puts every vertex after all the vertices that point to it. Think of courses and their prerequisites. Such an order exists only if the directed graph has no cycle [S012].

Kahn's algorithm builds it [S011]. Count the incoming edges of each vertex; this is its in-degree. Put every vertex with in-degree zero into a queue. Pop a vertex, output it, and lower the in-degree of each of its neighbours by one. A neighbour that reaches zero joins the queue. The cost is O(n plus m). And here is the elegant part: vertices on a cycle wait for each other for ever, so none of them ever reaches zero. Therefore the output is shorter than n exactly when the graph has a cycle [S011].

The worked example is LeetCode 207, Course Schedule. In our words: you get n courses and rules of the form "course a needs course b first". Can all courses be finished? Each rule becomes a directed edge from b to a, and "all can be finished" means "no cycle". So we run Kahn and compare the length of the output with n. The step five check is important here: a course without any rule has in-degree zero and must enter the queue too [S011]. If you forget it, the output is too short and you report a cycle that does not exist. With five courses, where one and two need zero, three needs one and two, and course four has no rule at all, the program outputs zero, four, one, two, three, and says possible. With four courses in which one, two and three need each other in a ring, only course zero comes out, and the program reports a cycle. Note also that a topological order is often not unique [S011][S012]. In the first case, zero, one, two, three, four would be valid as well.

The second tool for directed cycles is the three-colour DFS [S010]. White means not visited. Gray means on the current DFS path, still open. Black means finished. An edge to a gray vertex leads back into the current path, so it closes a cycle. An edge to a black vertex does not: everything behind that vertex has already been explored, and no cycle was found there. This is why a plain "visited" flag is not enough for directed graphs. A visited vertex may be black, and then there is no cycle [S010].

## The choice table, in words

Now let us put the tools side by side. For each kind of question there is one tool, and a reason the others fail [S008][S009][S010][S011].

If you need the fewest steps and all edges count the same, use BFS, because DFS can take a detour. If you need the smallest total and all weights are zero or more, use Dijkstra, because BFS counts edges, not weights. If you need the groups and all edges are known in advance, DFS, BFS and DSU all work in about O(n plus m). If the edges arrive one by one and you must answer in between, use DSU, because BFS would start again after every edge. If you need an order that respects "a before b", use Kahn, because DSU ignores direction. If you need a cycle test in a directed graph, use Kahn or the three colours, because DSU reports false cycles. And for a cycle in an undirected graph, use DSU, or a DFS that skips the edge back to its parent, because Kahn needs directions.

## Two traps: the right tool on the wrong graph

The first trap: BFS on weighted edges. Take the same small network as before: an edge from zero to two with weight ten, from zero to one with weight three, and from one to two with weight four. BFS reaches vertex two in one step, by the direct route of cost ten. The route over vertex one has two edges but costs only seven. BFS answers "fewest edges", not "smallest total" [S009].

The second trap: DSU on directed edges. Take the diamond: edges from zero to one, zero to two, one to three, and two to three. There is no directed cycle, because all arrows go from a smaller number to a larger one. But DSU ignores the arrows. By the time the last edge, from two to three, arrives, two and three are already in one group through zero and one, so DSU reports a cycle. This is wrong [S008]. The lesson's program shows exactly this false alarm. And the three-colour program gives the right answer on the same diamond. Check for yourself which colour each end of the last edge has when the search examines it, and what that colour tells you; the questions ask you to work this out.

## Recap

A list of pairs becomes an adjacency list, and a grid is already a graph whose cells are the vertices. BFS gives the fewest edges and must mark a vertex when it is pushed, DFS finds components and, with three colours, directed cycles, and both cost O(n plus m). Dijkstra finds the cheapest paths when weights are zero or more, using a min-heap, skipping stale pairs and keeping infinity safe from overflow. DSU maintains groups while edges arrive and detects cycles only in undirected graphs. Kahn's algorithm produces a topological order, and an output shorter than n means the directed graph has a cycle.
