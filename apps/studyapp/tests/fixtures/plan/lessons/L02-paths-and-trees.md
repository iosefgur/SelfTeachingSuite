---
id: L02
title: "Paths, connectivity and trees"
subtopics: [ST03, ST04]
minutes: 30
prerequisites: [L01]
---
## Objectives
By the end you can:
- distinguish walks, paths and cycles
- decide whether a graph is connected and find its components
- state the basic properties of trees

## Theory
### Walks, paths and cycles
A **walk** is a sequence of vertices where consecutive vertices are joined by
edges. A **path** is a walk with no repeated vertex. A **cycle** is a closed
path: it returns to its start, and in a simple graph it has at least 3 vertices.

▶ Check: L02-Q1

### Connectivity
A graph is **connected** when every pair of vertices is joined by a path. The
maximal connected pieces of a graph are its **connected components**. An edge
whose removal increases the number of components is a **bridge**.

A connected graph on n vertices needs at least n − 1 edges.

▶ Check: L02-Q2

### Trees
A **tree** is a connected graph with no cycles. For a graph with n vertices
the following are equivalent:
- it is a tree;
- it is connected and has n − 1 edges;
- it has no cycles and has n − 1 edges;
- there is exactly one path between any two vertices.

Every tree with at least 2 vertices has at least two **leaves** (degree-1 vertices).
A **forest** is a graph whose components are trees.

▶ Check: L02-Q3, L02-Q4

## Worked examples
1. V = {1,…,6}, E = {12, 23, 31, 45}: components {1,2,3}, {4,5}, {6}; adding 2 edges (e.g. 34 and 56) connects it.
2. A tree with 10 vertices has 9 edges; a forest with 12 vertices and 3 trees has 12 − 3 = 9 edges.

## Common misconceptions
- "Path" and "walk" are not the same — paths never repeat vertices.
- n − 1 edges alone do not make a tree; the graph must also be connected (or acyclic).

## Summary
- Path = walk without repeated vertices; cycle = closed path.
- Connected = a path between every pair of vertices.
- Components are maximal connected subgraphs; bridges disconnect.
- Tree = connected + acyclic; has n − 1 edges.
- Trees with ≥ 2 vertices have ≥ 2 leaves.

## Check questions
### L02-Q1
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: A path is a walk in which…
- options: A) no vertex is repeated B) the first and last vertex are equal C) every edge of the graph is used D) the length is at least 3
- answer: A
- grading: Definition of a path.

### L02-Q2
- subtopic: ST03
- type: true-false
- difficulty: 2
- question: A graph on n vertices with fewer than n − 1 edges can be connected.
- answer: False
- grading: Connecting n vertices needs at least n − 1 edges.

### L02-Q3
- subtopic: ST04
- type: short
- difficulty: 1
- question: How many edges does a tree with 10 vertices have?
- answer: 9
- accept: 9 | nine
- grading: n − 1.

### L02-Q4
- subtopic: ST04
- type: explain
- difficulty: 3
- question: Explain why adding any new edge uv to a tree creates exactly one cycle.
- answer: In a tree there is exactly one path between u and v. The new edge plus that path forms a cycle. Any cycle through the new edge must return from v to u along a tree path, and that path is unique, so there is exactly one cycle.
- hint: How many paths join u and v in a tree?
- grading: 1 = existence AND uniqueness via the unique path; 0.5 = only existence; 0 = otherwise.
