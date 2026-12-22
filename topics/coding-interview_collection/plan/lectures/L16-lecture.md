---
id: L16
title: "Trees & graphs: choosing the traversal"
minutes: 18
sources: [S001, S005, S013, S030, S031, S053, S056, S058, S059]
---
## From mechanics to choice

Welcome to the lecture on choosing a traversal for trees and graphs. Lesson six gave us the mechanics: adjacency lists, breadth-first search with a queue where we mark a vertex as soon as we put it in the queue, depth-first search with visited marks, Dijkstra's algorithm with a min-heap, and union-find. Principle four on our decision list says that trees and graphs point to breadth-first or depth-first search [S059]. Today we decide which of the two, and we learn to notice when neither is enough.

To keep the lecture easy to listen to, I will often say BFS for breadth-first search and DFS for depth-first search. As always we follow the six-step method and present the choice with the proposal card [S001][S005].

There are four parts: recognising a graph that is hidden in the problem; choosing between BFS and DFS; going beyond plain traversal with Dijkstra, union-find and topological order; and the limits. Then three worked problems, the last of which uses the wrong tool on purpose.

## Is it a graph?

Many interview graphs are hidden. Nobody says "graph". Here is the test: if you can name the things, and one legal step from one thing to another, then the things are vertices and the steps are edges [S013][S031]. Four kinds come up again and again.

Grids. Each cell is a vertex, and a move to a neighbouring cell is an edge.

States. A configuration of a puzzle or a counter is a vertex, and a move is an edge. The button-press problem from lesson fifteen was exactly this.

Words. Words are vertices, and changing one letter is an edge.

Dependencies. Tasks are vertices, and "A must come before B" is a directed edge.

For such implicit graphs you generate neighbours on the fly. Nothing needs to be stored except the visited marks [S031]. And remember that graphs may be disconnected, so the safe outer loop is "for every vertex not yet visited, start a search" [S013].

## BFS or DFS?

Here is the decision, phrased as "the question asks for".

If the question asks for the fewest edges, moves or minutes, and all steps cost the same, choose BFS. BFS explores in layers of increasing edge count, so the first visit to a vertex is along a shortest path [S031].

If the question asks for something level by level, such as each depth of a tree, choose BFS, because the queue holds one level at a time [S013].

If the question asks about spreading from several starting points at once, choose multi-source BFS: put all the sources in the queue at distance zero before you begin (our derivation from [S031]).

If the question asks whether B is reachable from A, or how many connected components there are, either works, and DFS is usually the simpler code [S013]. Both visit every vertex once, for a cost of vertices plus edges [S031].

If the question asks you to detect a cycle or to order dependencies, choose DFS with colours. Meeting a vertex that is still in progress means you have found an edge back into the current path [S013][S058].

And if the question asks for a value computed from children, such as the height of a tree or subtree sums, choose DFS in post-order, because the children finish first [S013].

One more distinction: trees versus graphs. A tree walked from its root needs no visited set, because there is only one way down to each node. A graph with cycles does need one, or DFS loops forever [S013].

## Beyond plain traversal

Three escalations are worth knowing by heart.

When edge weights differ, use Dijkstra's algorithm. It requires non-negative weights, and with a min-heap and a check that skips stale heap entries it costs m log n for m edges and n vertices [S031].

When connectivity grows edge by edge, and questions are asked in between the additions, use union-find. Its amortised cost per operation is the inverse Ackermann function of n, which is effectively a small constant [S030].

When the problem is about dependencies, compute a topological order. Run DFS from every unvisited vertex, append a vertex to a list when its DFS finishes, and at the end reverse the list [S058]. Such an order exists only when the graph has no directed cycle, and the plain version does not notice cycles at all. So we add three colours [S058][S013]. White means unseen. Grey means the vertex is on the current DFS path. Black means it is finished. If DFS ever meets a grey vertex, there is a cycle. The build-order problem in Cracking the Coding Interview uses the same three states [S013].

## Limits

Three limits. First, BFS gives shortest paths only when every edge costs the same. With weights, it finds the path with the fewest edges, not the lightest path [S031]. Second, DFS does not find shortest paths at all. It follows whichever branch comes first, and it guarantees reachability, not distance [S013]. Third, a recursive DFS on a large grid can be dangerous. On a grid of a thousand by a thousand with one long snake-shaped region, the recursion can go a million levels deep and overflow the call stack. Use an explicit stack or BFS instead, which is the subject of lesson seventeen [S053].

## Worked problem one: multi-source spread

A floor plan has fire sources, open cells and walls. Every minute, the fire spreads from every burning cell to its open neighbours up, down, left and right. After how many minutes is every open cell burning? If some open cell is never reached, print minus one.

Understand. Do the source cells count as open? Yes, they burn at minute zero. Is the grid rectangular? Yes. What if there is no source at all? Then minus one, if any open cell exists.

Examples. The first grid is four by four with sources in the top-left corner and near the right edge of the third row. Following the layers by hand, the fire reaches four cells in minute one, five more in minute two, and the last cell in minute three. So the answer is three. The second grid has a wall column that cuts off the right side from the only source, so the answer is minus one. Edge inputs: no open cells at all gives zero, and a source may be enclosed by walls.

Design. The signals: a grid, which is an implicit graph; "after how many minutes", with one minute per step, which means fewest edges; and "from every source at once", which means several sources [S031]. Candidate one is multi-source BFS, with all sources in the queue at distance zero. Candidate two is one BFS per source, keeping the minimum distance for each cell [S059]. We reject candidate two: it costs the number of sources times the number of cells, and with thousands of sources on a grid of a million cells that is around a billion steps or more [S056]. Multi-source BFS is just one BFS whose first layer contains all sources, and the first time it reaches a cell, it does so along the shortest path from the nearest source (our derivation from [S031]). DFS is rejected because it does not give the fewest steps [S013].

The best conceivable runtime is the number of cells, because every cell must be looked at.

Outline: a distance grid filled with minus one; push every source with distance zero; run BFS with bounds and wall checks, marking cells when they enter the queue; the answer is the largest distance, or minus one if some open cell still holds minus one.

Analyze. With r rows, c columns and s sources, the per-source approach costs s times r times c. Multi-source BFS costs r times c in time and space [S031].

Implement. The program first handles the empty grid. Then it scans the grid and pushes every source into the queue with distance zero. The four moves are kept in a small constant array. For each cell taken from the queue, each neighbour is checked: inside the bounds, not a wall, not yet visited. If it passes, it gets the current distance plus one and joins the queue. Finally the program scans all cells, skipping walls, returning minus one as soon as it finds an unreached open cell, and otherwise returning the largest distance. It prints three for the first grid and minus one for the second.

Test. Conceptually, all sources enter the queue before any other cell, so layer k contains exactly the cells at distance k from the nearest source. The weird-looking detail is that a distance of minus one doubles as the "not visited" mark. The hot spots are checking bounds before indexing, skipping walls, and remembering that the final scan must skip walls, which legitimately keep minus one. A grid made only of walls gives zero.

## Worked problem two: can the pipeline run, and in what order?

There are five tasks, numbered zero to four, with "must finish before" pairs: zero before one, one before two, one before three, two before four, and three before four. Print a valid run order, or "cycle" if none exists.

Understand. Any valid order is acceptable, and we print the one our DFS produces. We ask about self-dependencies, and about size: up to a hundred thousand tasks, so we need linear time in vertices plus edges.

Examples. Run DFS from task zero, visiting neighbours in ascending order. Zero leads to one, one leads to two, two leads to four. Four has no outgoing edges, so it finishes, and then two finishes. Back at one, we go to three; four is already finished, so three finishes. Then one finishes, and then zero. The finish order is four, two, three, one, zero. Reversed, it is zero, one, three, two, four, and every dependency points forward in that list. Now add one more pair: four before one. This time, when DFS reaches four from two, it looks at one, which is still grey, on the current path. That is a cycle.

Design. "Must finish before" is a directed dependency graph, and "in what order" plus "can it run" means a topological order with cycle detection [S058]. Candidate one is DFS with white, grey and black colours, and the reversed finish order [S058][S013]. Candidate two is DFS with a single visited flag. We reject candidate two, because a single flag cannot tell "already finished", which is harmless, from "still on the current path", which is a cycle. Task four, reached again through task three, is the harmless case. With one flag you either miss cycles or report false ones [S058].

Analyze. With V tasks and E pairs, the cost is V plus E in time and space, with recursion depth up to V. For very deep chains, use an explicit stack, as lesson seventeen shows [S058][S053].

Implement. The colours are a small enumeration. The DFS function colours its vertex grey, then walks its neighbours: a grey neighbour means a cycle, and a white neighbour is explored recursively, passing a failure back up. When all neighbours are done, the vertex turns black and is appended to the finished list. The driver builds the adjacency lists, sorts each one so the output is deterministic, runs DFS from every white vertex in ascending order, and either prints "cycle" or prints the reversed finished list. The program prints the order zero, one, three, two, four, and then, with the extra pair, "cycle".

Test. Conceptually, a vertex is appended only after everything it points to has finished, so the reversed list puts every edge forward [S058]. The weird-looking part is that meeting a black vertex is fine; only grey means a cycle. The hot spots are the outer loop over all vertices, which handles disconnected graphs, and the sorted lists, which make the order deterministic. A special case: a task that depends on itself is grey when its own edge is examined, so it is reported as a cycle.

## Worked problem three: the wrong tool on purpose

One-way roads with travel times: from zero to one takes ten minutes; from zero to two takes one; from two to three takes one; and from three to one takes one. What is the quickest way from zero to one? Times are never negative, and we want the time.

The direct road is one road and ten minutes. The detour through two and three is three roads and three minutes. The "fewest roads" answer and the "least time" answer differ, and that is the whole point.

Design. The edges carry different non-negative weights, and "quickest" means least total weight [S031]. Candidate one is BFS, counting edges. Candidate two is Dijkstra with a min-heap [S031]. We reject BFS: it minimises the number of edges, so it returns the direct road with weight ten. It is correct only when all weights are equal [S031]. The lesson runs both, to make the difference visible. BFS costs vertices plus edges but answers the wrong question; Dijkstra costs E log V time and V plus E space [S031].

Implement. The BFS version records, for each vertex, its parent, the weight of the edge it came through, and its depth, and afterwards walks the parents back from the target, adding up the weights. Dijkstra starts all distances at the largest integer, pushes the start with distance zero, and repeatedly takes the smallest entry from the heap. If the popped distance no longer matches the stored distance, the entry is stale and is skipped. Otherwise each outgoing edge is relaxed. The heap uses `std::greater` to turn the default max-heap into a min-heap [S031]. The program prints that the fewest-edges path has one edge with weight ten, and that the lightest path costs three.

Test. Conceptually, BFS's answer is optimal for its own question, edges, not for ours, weight. A hot spot is overflow from adding a weight to "infinity", which is avoided because only finite distances are ever popped and relaxed from. And a special case confirms the theory: if all weights were one, both methods would print the same result.

## Common misconceptions

Five misconceptions to leave behind. "BFS finds shortest weighted paths": only with equal weights; otherwise use Dijkstra, for non-negative weights [S031]. "DFS finds shortest paths": it follows the first branch it meets and guarantees only reachability [S013]. "Tree code works on graphs without a visited set": a cycle makes it loop forever [S013]. "Every directed graph has a topological order": only acyclic ones do, so detect cycles with colours [S058]. And "recursive DFS is fine on a thousand-by-thousand grid": the recursion can be a million levels deep and overflow the stack, so use an explicit stack or BFS [S053].

## Recap

Look for hidden graphs: grids, states, words and dependencies all have vertices and one-step edges. Choose BFS for fewest edges, for levels, and, with all sources in the first layer, for spreading from several points at once; choose DFS for reachability, components, values computed from children, and cycle detection with colours. When weights differ, escalate to Dijkstra; when connectivity grows between questions, use union-find; and for dependencies, reverse the DFS finish order and use white, grey and black to catch cycles. A graph with cycles needs visited marks while a rooted tree does not, and deep recursion on large inputs calls for an explicit stack.
