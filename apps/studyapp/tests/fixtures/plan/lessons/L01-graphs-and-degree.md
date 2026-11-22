---
id: L01
title: "Graphs, vertices, edges and degree"
subtopics: [ST01, ST02]
minutes: 30
prerequisites: []
---
## Objectives
By the end you can:
- describe a graph as a pair G = (V, E)
- compute the degree of a vertex
- apply the handshake lemma to count edges

## Theory
### What is a graph
A **graph** G = (V, E) consists of a set of **vertices** V and a set of **edges** E.
Each edge joins two vertices. In an *undirected* graph the edge {u, v} has no
direction, so {u, v} and {v, u} are the same edge.

A **simple graph** has no loops (edges from a vertex to itself) and at most one
edge between any pair of vertices. A vertex may have no edges at all.

Example: V = {a, b, c}, E = {ab, bc} is a path a – b – c with two edges.

▶ Check: L01-Q1, L01-Q2

### Degree
The **degree** deg(v) of a vertex is the number of edges incident to it.
A vertex of degree 0 is called **isolated**; a vertex of degree 1 is a **leaf**.

Example: with edges ab, ac, ad, bc the degrees are a: 3, b: 2, c: 2, d: 1.

▶ Check: L01-Q3

### The handshake lemma
Every edge has two ends, so it adds 1 to the degree of *each* of its two
vertices. Summing all degrees therefore counts every edge twice:

> Σ deg(v) = 2 · |E|

Consequences: the degree sum is always even, and the number of vertices with
odd degree is always even.

▶ Check: L01-Q4

## Worked examples
1. Degrees 3, 3, 2, 2, 2 → sum 12 → 12 / 2 = **6 edges**.
2. Can degrees be 3, 3, 3? The sum is 9, which is odd — **impossible**.
3. A 4-regular graph (every vertex has degree 4) on 10 vertices has 4·10 / 2 = **20 edges**.

## Common misconceptions
- Counting each edge once when summing degrees — each edge contributes 2.
- Thinking a vertex must have at least one edge.

## Summary
- A graph is G = (V, E).
- Simple graphs have no loops and no multiple edges.
- deg(v) = number of incident edges.
- Σ deg(v) = 2|E| (handshake lemma).
- The number of odd-degree vertices is even.

## Check questions
### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: Which of these is **not** allowed in a simple graph?
- options: A) Two vertices joined by one edge B) A vertex with no edges C) An edge from a vertex to itself D) A graph with a single vertex
- answer: C
- grading: Loops are excluded by definition of a simple graph.

### L01-Q2
- subtopic: ST01
- type: short
- difficulty: 1
- question: G has V = {a, b, c} and E = {ab, bc}. How many edges does G have?
- answer: 2
- accept: 2 | two
- grading: E lists two edges.

### L01-Q3
- subtopic: ST02
- type: short
- difficulty: 2
- question: In the graph with edges ab, ac, ad, bc, what is the degree of vertex a?
- answer: 3
- accept: 3 | three | deg(a) = 3
- hint: Count the edges that have a as one of their ends.
- grading: a appears in ab, ac and ad.

### L01-Q4
- subtopic: ST02
- type: explain
- difficulty: 2
- question: Explain why every graph has an even number of vertices of odd degree.
- answer: The degree sum equals 2|E|, which is even. The even degrees add up to an even number, so the odd degrees must also sum to an even number — and a sum of odd numbers is even only when there is an even count of them.
- hint: Start from the handshake lemma — what is the sum of all degrees?
- grading: 1 = uses Σdeg = 2|E| AND the parity argument; 0.5 = only one of the two; 0 = neither.
