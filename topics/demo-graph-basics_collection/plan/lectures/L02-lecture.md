---
id: L02
title: "Paths, connectivity and trees"
minutes: 17
sources: []
---
## Welcome and plan

Welcome to the second lecture of the graph basics course. Last time we described a graph as a pair of sets, vertices and edges, and we learned to count degrees and to use the handshake lemma. Today we start moving around inside a graph. We ask how to get from one vertex to another, whether every vertex can be reached at all, and what the most economical way of connecting a set of vertices looks like. That last question leads us to trees, one of the most important kinds of graph there is.

There are three parts today. First, walks, paths and cycles: three ways of travelling along edges, with different rules. Second, connectivity: connected graphs, connected components and bridges. Third, trees and forests, with their basic properties. Then we work through the lesson's examples slowly, discuss the two most common mistakes, and finish with a recap.

As before, keep a piece of paper nearby. I will name vertices with letters or numbers and edges as pairs, and it helps a lot to sketch them as I go.

## Walks, paths and cycles

Let us start with the most relaxed way of moving around. A walk is a sequence of vertices in which each vertex is joined by an edge to the next one. Picture the town map from the last lecture, with towns as vertices and roads as edges. A walk is any trip that follows roads, one after another. A walk is allowed to revisit towns. You may go from a to b, back to a, and on to c. As long as each step uses an edge, it is a walk.

A path is stricter. A path is a walk in which no vertex is repeated. So a path never comes back to a place it has already visited. If the walk x, y, z, y, w revisits y, it is a walk but not a path. The walk x, y, w, with no repetition, is both a walk and a path. Every path is a walk, but not every walk is a path.

A cycle is a closed path. It returns to its starting vertex, and apart from that return, no vertex repeats. In a simple graph a cycle has at least three vertices. Why three? With one vertex, you would need an edge from the vertex to itself, which is a loop, and simple graphs have no loops. With two vertices, you would need to go from a to b and back from b to a along a different edge, which would be a double edge, and simple graphs have none of those either. The smallest cycle is therefore a triangle: a to b, b to c, and c back to a.

Here is a way to remember the three words. A walk is a stroll where anything goes. A path is a trip where you never visit the same place twice. A cycle is a round trip where you never visit the same place twice, except for coming home at the end.

When you decide whether a trip is a path, test only one thing: does any vertex appear twice? A trip whose first and last vertex are equal is a closed trip, like a cycle, which is a different idea. Using every edge of the graph is a much stronger demand that paths never make. And there is no rule that a path has a minimum length. A single edge is already a path.

## Connectivity

Now we can ask a global question about the whole graph. A graph is connected when every pair of vertices is joined by a path. In the town picture: from any town, you can drive to any other town. Not necessarily directly, but by following some sequence of roads.

Many graphs are not connected. Think of a country with a mainland and a few islands without bridges. Each island is fine internally, but you cannot drive from one island to another. The pieces of such a graph have a name. The connected components of a graph are its maximal connected pieces. Maximal means that you cannot add another vertex to a piece and keep it connected. Each component is a connected graph in its own right, and there is no edge between different components. An isolated vertex, the lonely guest from last time, forms a component all by itself.

Some edges are special because they hold things together. An edge is called a bridge when removing it increases the number of components. Picture two clusters of towns joined by a single road. That road is a bridge: close it, and one component becomes two. On the other hand, an edge that lies on a cycle is not a bridge, because if you remove it, the rest of the cycle still provides another way round. In a triangle, for example, removing any one edge still leaves the three vertices connected through the other two edges.

And now an important counting fact. A connected graph on n vertices needs at least n minus one edges. Think about building connections one edge at a time. You start with n separate vertices, which means n components. Adding one edge can join at most two components into one, so each edge lowers the number of components by at most one. To get from n components down to a single component, you need at least n minus one edges.

This counting fact is a tool for ruling things out. If someone shows you a graph with too few edges for its number of vertices, you know at once that it cannot be connected, without looking at the drawing.

## Trees

We just saw that connecting n vertices takes at least n minus one edges. What do the graphs that achieve this minimum look like? They are trees.

A tree is a connected graph with no cycles. Connected means you can get everywhere. No cycles means there is no redundancy, no round trip, no second way around. A tree is a network in which every road is necessary.

Trees have a remarkable property: several different descriptions turn out to say exactly the same thing. For a graph with n vertices, the lesson lists four statements, and they are equivalent, which means that if one is true, all of them are. First: the graph is a tree, that is, connected with no cycles. Second: it is connected and has n minus one edges. Third: it has no cycles and has n minus one edges. And fourth: there is exactly one path between any two vertices.

Let me say in words why these fit together. The fourth statement is the most intuitive. If there is at least one path between any two vertices, the graph is connected. If there were ever two different paths between the same two vertices, you could combine them into a round trip, and that would create a cycle. So exactly one path means connected and without cycles, which is a tree. The second and third statements are the counting versions: a tree uses exactly the minimum number of edges needed to be connected.

That gives a very handy fact: a tree with n vertices has exactly n minus one edges. A tree with seven vertices has six edges. A tree with a hundred vertices has ninety-nine.

Next, leaves. Remember that a leaf is a vertex of degree one. Every tree with at least two vertices has at least two leaves. Picture a tree as a branching shape: no matter how you draw it, the branches have to end somewhere, and the ends are leaves. The simplest tree with two vertices is a single edge, and both of its ends are leaves. A path of five vertices in a row is a tree too, and its two end points are its leaves.

Finally, a forest. A forest is a graph whose components are trees. In other words, a forest is a graph with no cycles that may fall into several pieces. Each piece is a tree. A single tree is a forest with one component.

## Worked examples

Let us go through the lesson's examples carefully.

First example. The vertices are the letters p to u, six of them. The edges are p q, q r, r p, and s t, so u has no edges at all. Sketch it. Vertices p, q and r form a triangle. Vertices s and t are joined by a single edge. And vertex u is isolated. So there are three connected components: the triangle, the pair, and u alone.

Suppose we want to make this graph connected. Each new edge can merge at most two components into one, so with three components we need at least two new edges. The same style of count works for any graph: the number of components, minus one, is the fewest edges you must add. Which edges to add is a free choice, as long as they tie all the components together.

Second example. A tree with twenty vertices has twenty minus one, which is nineteen edges. Turned around: a tree with forty edges has forty-one vertices.

Third example, a forest. A forest has twenty vertices and consists of four trees. How many edges? Each tree has one edge fewer than it has vertices. So if the four trees have sizes n one to n four, which add up to twenty, the total number of edges is twenty minus four, which is sixteen. You do not even need to know the sizes of the individual trees. Each tree loses one, so the forest has the number of vertices minus the number of trees. The same reasoning gives a general rule: a forest with n vertices and k trees has n minus k edges.

Fourth example, a small test of your own. Five vertices, a, b, c, d and e, with the edges a b, b c, b d and d e. Is this a tree? Start with the count: five vertices and four edges, which is n minus one. As we will stress in a moment, the count alone does not settle it, so check a second condition. Is it connected? From b you reach a, c and d directly, and from d you reach e. So every vertex can be reached from b, and therefore any two vertices are joined through b. Connected, with n minus one edges: by the second of our four equivalent statements, it is a tree. Now find its leaves by computing degrees, exactly as in the last lecture. Vertex a appears only in a b, so its degree is one. Vertex c appears only in b c, degree one. Vertex e appears only in d e, degree one. Vertex b has degree three, and vertex d has degree two. So the leaves are a, c and e: three leaves, which agrees with the promise of at least two. As a bonus check from the handshake lemma, the degrees one, three, one, two and one add up to eight, which is twice the four edges.

Here is one more thing to notice about this tree. Remove any single edge, say b d, and the vertices d and e lose their only connection to the rest. That is no accident. In a tree there is exactly one path between any two vertices, so every edge is the only link between the vertices on its two sides. Removing it splits the tree, which means that every edge of a tree is a bridge.

Let me finish with a proof idea worth knowing: take a tree and add a new edge between two vertices that are not yet joined. The path that already links those two vertices, plus the new edge, is the raw material of a cycle. Think about what the uniqueness of paths in a tree tells you about how many cycles can arise, and write the argument out yourself in the lesson's question.

## Common misconceptions

Two mistakes are especially common here.

The first is to treat "path" and "walk" as the same thing. They are not. A walk may repeat vertices as often as it likes. A path never repeats a vertex. Every path is a walk, but a walk that returns to a vertex it has already visited is not a path.

The second is to believe that n minus one edges alone make a tree. They do not. The edge count is only part of the description. The graph must also be connected, or, alternatively, it must have no cycles. Here is a small counterexample to keep in mind. Take four vertices, a, b, c and d. Put a triangle on a, b and c, which uses three edges, and leave d isolated. That is four vertices and three edges, exactly n minus one, yet it is not a tree: it contains a cycle, and it is not connected. So whenever you see n minus one edges, ask the second question too: is it connected, or is it free of cycles? Only together do the two conditions guarantee a tree.

## Recap

A walk follows edges and may repeat vertices, a path never repeats a vertex, and a cycle is a closed path, with at least three vertices in a simple graph. A graph is connected when every pair of vertices is joined by a path; otherwise it splits into connected components, and an edge whose removal adds a component is a bridge. Connecting n vertices needs at least n minus one edges. A tree is a connected graph with no cycles; it has exactly n minus one edges, exactly one path between any two vertices, and at least two leaves when it has two or more vertices. A forest is a graph whose components are trees, and a forest with n vertices and k trees has n minus k edges.
