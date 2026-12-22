---
id: L06
title: "Graphs"
minutes: 19
sources: [S005, S013, S017, S018, S024, S030, S031]
---
## Everything is a graph

Welcome to the sixth lecture, on graphs. Once you start looking, graphs are everywhere in interview problems, very often in disguise. A maze is a graph. A set of tasks with dependencies is a graph. A road network with travel times is a graph. Even a dictionary of words, where two words are connected if they differ by one letter, is a graph. The skill we build today is twofold: recognising the graph inside a problem, and then picking the right algorithm for it.

We cover four algorithms. Depth-first and breadth-first search, with how to represent a graph. Topological sort, for ordering tasks with dependencies. Dijkstra's algorithm, for shortest paths when edges have weights. And union-find, for keeping track of connected components as edges arrive. Each comes with a worked problem.

## Representations, DFS and BFS

A graph is a set of nodes and edges. It may be directed or undirected, cyclic or acyclic, and, importantly, it may be disconnected. So a solution must be ready to start a search from every node, not just from one [S013]. A tree is simply the special case of a connected acyclic graph [S013].

There are two common representations [S013]. An adjacency list stores, for each node, a list of its neighbours; in C++ that is a vector of vectors of ints. It takes space proportional to nodes plus edges, and enumerating the neighbours of a node costs time proportional to its degree. An undirected edge is stored twice, once in each direction. An adjacency matrix stores an n by n grid of yes-or-no entries. It takes n squared space and enumerating neighbours costs n, but it answers "is there an edge between u and v?" in constant time. Lists are the common choice; a matrix fits dense graphs [S013].

Many interview graphs are implicit. Grid cells, words or puzzle states are the nodes, legal moves are the edges, and you generate the neighbours on the fly instead of building any list at all [S031].

Depth-first search goes deep along one branch before backtracking. It is naturally recursive, and it is the simpler choice when you just need to visit every node. Unlike a tree traversal, though, it must mark visited nodes, or a cycle will make it loop forever [S013].

Breadth-first search explores level by level from the source, using a queue. CTCI calls the belief that BFS is recursive "the main tripping point" [S013]. Recursion gives you a stack, and a stack gives you depth-first order. Here is a detail that many people get wrong: mark a node as visited when you put it into the queue, not when you take it out. If you mark on dequeue, the same node can enter the queue several times [S013].

Because BFS reaches nodes in layers of increasing edge count, the first time it reaches a node is along a path with the fewest edges. Keep a distance array and a parent array, and to rebuild the path, follow the parents back from the target and reverse. The cost is linear in nodes plus edges [S031]. A related idea is bidirectional search: run two breadth-first searches, one from the source and one from the target, until they meet in the middle. With branching factor k and distance d, that touches roughly k to the d over two nodes instead of k to the d [S013].

And a C habit to drop: there is no need for a hand-rolled ring buffer. The standard queue, or a deque, does the job [S018].

## Topological sort

A topological order of a directed acyclic graph lists the nodes so that for every edge from a to b, a comes before b. CTCI derives it in its build-order problem [S013]. The method is Kahn's algorithm [S013]. First compute every node's in-degree, the number of edges pointing into it. Put every node with in-degree zero into a ready container. Then repeatedly take a ready node, append it to the order, and decrement the in-degree of each of its successors; any successor that reaches zero becomes ready.

What if the graph has a cycle? Then the nodes on the cycle never reach in-degree zero, so the output contains fewer than n nodes. That shortfall is your cycle test [S013]. The alternative approach is a depth-first search with three states per node, unvisited, in progress and done, where meeting an in-progress node means a cycle [S013].

Many topological orders are usually valid. If you want one deterministic order, for example always the smallest-numbered ready node first, which is handy for tests, make the ready container a min-heap, using the priority queue with the greater comparator [S018]. That costs log n per node, so the total becomes n log n plus the number of edges, instead of purely linear with a plain queue.

## Dijkstra

With edge weights, the path with the fewest edges is no longer necessarily the cheapest, so plain BFS gives wrong answers unless all weights are equal [S031]. Dijkstra's algorithm solves single-source shortest paths when all weights are non-negative [S031]. Keep an array of best known distances. Repeatedly take the unfinished node with the smallest distance, finalize it, and relax its edges: if the distance to this node plus the edge weight beats the current distance of the neighbour, update the neighbour's distance and parent [S031].

The proof idea fits in a few sentences [S031]. When a node v is picked, consider its true shortest path. That path leaves the set of finished nodes at some node p, whose distance is already correct, and the true distance of p is at most the true distance of v, which is at most v's current estimate. But v was picked ahead of p, so v's estimate is at most p's. Squeeze those together and v's estimate equals its true distance. The step "the true distance of p is at most that of v" needs non-negative weights, and that is exactly what a negative edge breaks. For negative weights you need a different algorithm, Bellman–Ford, which we only name here [S031].

The interview implementation for sparse graphs uses a priority queue with lazy deletion. Every time a distance improves, push a new pair of distance and node. When you pop a pair whose distance differs from the node's current best, it is stale, and you skip it. The total cost is m log n for m edges [S031]. There are two traps [S031, S018]. First, the priority queue is a max-heap by default, so you need the greater comparator, or else push negated distances. Second, leaving out the stale check can push the cost up to n times m. And for very dense graphs, a version without a heap, which simply scans for the closest node each time, costs n squared plus m and is the better choice [S031].

## Union-find

A disjoint set union, or union-find, keeps a partition of the nodes zero to n minus one into groups, with three operations [S030]. Make-set puts a node in its own group, as its own root. Find follows parent links up to the root, which acts as the group's representative. And unite links one root under the other if they differ. Two nodes are connected exactly when find returns the same root for both.

Done naively, a parent chain can turn into a long list, and a single find can cost order n. Two optimizations fix that [S030]. Path compression: during find, re-point every visited node directly at the root. And union by size, or by rank: always hang the smaller tree under the larger one. Together they give amortized cost of the inverse Ackermann function per operation, a function that is at most four for any practical n. Note the word amortized: a single call can still cost log n; the bound averages over a sequence [S030].

Typical uses are connected components while edges arrive, the question "does this edge close a cycle?" in an undirected graph, and Kruskal's minimum spanning tree algorithm [S030]. Cycle detection in a directed graph is a different problem. Deadlock detection, for example, looks for a cycle in a wait-for graph using a depth-first search [S024], and you will meet it in lesson nine.

The lesson includes a compact union-find problem. Six nodes, and undirected edges arrive in order: zero-one, one-two, three-four, two-zero. Report the first edge whose endpoints are already connected, and count the components at the end. The brute force runs a BFS before each edge to check whether the endpoints are already connected. The optimized version simply calls unite, which returns false exactly when the edge is redundant [S030]. The program reports two-zero as redundant and three components: zero, one, two; three, four; and five alone.

## Worked problem one: the shortest path in a grid maze

A rectangular grid of characters has S for start, E for end, hash signs for walls and dots for free cells; moves go up, down, left and right. Find the fewest moves from S to E, or minus one if E cannot be reached. Clarify: exactly one S and one E? Diagonal moves? Can the grid be empty? Is every move the same cost? The phrase fewest moves, with equal-cost moves, is what points to BFS rather than Dijkstra [S005, S031].

The design example is a four-by-five maze with a dead end on the right, in which the obvious straight line is blocked. Tracing by hand gives seven moves, and the top-right column turns out to be reachable only from below, so it is no shortcut. For testing, keep an E that is walled off, an S right next to E, and an empty grid [S005].

The brute force is a DFS over all simple paths, keeping the shortest, which is exponential in the number of cells [S013]. The data-structure brainstorm recognises the grid as an implicit unweighted graph, cells as nodes and moves as edges, so BFS from S finds the fewest-edge path the first time it reaches E [S031]. The BCR is the number of cells, since in the worst case every cell must be looked at, and BFS reaches it. In the walk-through, a distance grid initialised to minus one doubles as the visited mark, and a cell's distance is set when it is enqueued [S013]. Time and space are both proportional to rows times columns [S031].

The program prints seven for the design maze and minus one for the walled-off one. In testing, a hot spot is that the bounds check must come before indexing the grid, and rows and columns must not be swapped; CTCI specifically warns about mixing up x and y with rows and columns [S017]. To print the path itself, store a parent cell alongside each distance and walk it back from E [S031].

## Worked problem two: build order

Tasks are numbered zero to n minus one, with dependency edges from a to b meaning a must be done before b. Produce an order that respects every edge, or report that none exists. Clarify: can there be cycles? Yes, and we must report them. Disconnected tasks? Yes. Any valid order, or a specific one? We agree on smallest-numbered ready task first, which makes the answer unique and testable [S013].

The example has six tasks and edges five to two, five to zero, four to zero, four to one, two to three, and three to one. It has two sources, a node with two parents, and an edge that cannot be scheduled immediately, as CTCI recommends for this problem [S013]. Nodes four and five start ready. Take four, then five, which makes two and zero ready; take zero, then two, which frees three; take three, which frees one; take one. The order is four, five, zero, two, three, one. For the cycle test, add an edge from one to five, creating a loop through five, two, three and one.

The brute force tries all n factorial orders. The insight is base case and build: a task with no remaining prerequisites can always go next, and removing it shrinks the problem by one, which is exactly Kahn's algorithm [S013, S005]. The ready set is a min-heap for the deterministic order [S018], and if the output is shorter than n at the end, there is a cycle [S013].

The program prints the order four, five, zero, two, three, one, and then cycle detected for the second graph. In testing, the comparator is a hot spot: without the greater comparator, the default max-heap would produce a different, still valid, order, which is not the one we agreed on [S018].

## Worked problem three: network delay

There are n nodes and directed edges, each with a non-negative travel time, plus a source. Find each node's earliest arrival time, and the time until all nodes have the signal, which is the maximum distance, or minus one if some node is never reached. Non-negative times are the precondition for Dijkstra [S031].

The example has five nodes and source zero. Zero to one costs four, zero to two costs one, two to one costs two, one to three costs one, two to three costs five, and three to four costs three. By hand, node two is at distance one. Node one is at three, not four, because going through node two beats the direct edge, which makes this a good, non-special example. Node three is at four, and node four is at seven. The maximum delay is seven.

The brute force relaxes every edge in n minus one rounds, order n times m [S031]. Using BUD, the bottleneck is the repeated search for the closest unfinished node, and a min-heap makes it log n [S005, S031]. Dijkstra with lazy deletion costs m log n [S031].

The program prints the distances zero, three, one, four, seven and a maximum delay of seven. Watch the special case inside it: node one is first pushed with distance four and later improved to three, so the old entry with four is popped later as stale and skipped. That is lazy deletion in action. The comparator is again a hot spot; with a max-heap the program still terminates but explores in the wrong order and does far more work.

## Traps to avoid

Let me close the theory with the misconceptions this lesson targets. Breadth-first search cannot be written recursively the way depth-first search can; it needs a queue [S013]. Marking nodes on dequeue lets the same node sit in the queue many times; mark on enqueue [S013]. Depth-first search on a graph does need visited marks, even though tree traversals do not [S013]. Breadth-first search gives shortest paths only when all weights are equal [S031]. Dijkstra fails with negative edges, because its proof needs non-negative weights [S031]. The standard priority queue pops the largest element, not the smallest [S018, S031]. The stale-entry check is not an optional micro-optimization, since without it the cost can grow to n times m [S031]. And the inverse-Ackermann bound for union-find is amortized, not the worst case of every call [S030].

## Recap

Adjacency lists are the default representation, and graphs may be disconnected and are often implicit, such as grids, words or states [S013, S031]. Depth-first search needs visited marks, while breadth-first search uses a queue, marks nodes when they are enqueued, and finds fewest-edge paths in linear time [S013, S031]. Kahn's algorithm repeatedly removes in-degree-zero nodes, and producing fewer than n nodes means there is a cycle; a min-heap ready set makes the order deterministic [S013, S018]. Dijkstra requires non-negative weights and uses a min-heap with the greater comparator and a stale-entry check, for m log n time [S031]. Union-find with path compression and union by size runs in amortized inverse-Ackermann time and answers connectivity and "does this edge close a cycle?" questions [S030].
