---
id: L01R
title: "Degree again — counting edge ends"
subtopics: [ST02]
minutes: 10
prerequisites: [L01]
---
## Objectives
- Count a vertex's degree confidently
- See why the degree sum is twice the number of edges

## Theory
### Think of edge ends
Picture every edge as a stick with **two ends**. Glue each end onto a vertex.
The degree of a vertex is just *how many stick ends are glued to it*.

If there are 5 sticks, there are 10 ends in total — so the degrees add up to 10.
That is the handshake lemma: Σ deg(v) = 2 · |E|.

▶ Check: L01R-Q1, L01R-Q2

## Summary
- Degree = number of edge ends at a vertex.
- Every edge has 2 ends, so total degree = 2 × number of edges.

## Check questions
### L01R-Q1
- subtopic: ST02
- type: short
- difficulty: 1
- question: Vertex v has edges to u, w and x. What is deg(v)?
- answer: 3
- accept: 3 | three
- grading: Three edges end at v.

### L01R-Q2
- subtopic: ST02
- type: mcq
- difficulty: 1
- question: A graph has 5 edges. What is the sum of all vertex degrees?
- options: A) 5 B) 10 C) 25 D) It depends on the number of vertices
- answer: B
- grading: 2 × 5 = 10, whatever the number of vertices.
