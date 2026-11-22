# Final exam — Graph basics

## Questions
### F-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: In G = (V, E), the set E consists of…
- options: A) vertices B) pairs of vertices C) weights D) paths

### F-Q2
- subtopic: ST01
- type: short
- difficulty: 3
- question: How many edges does the complete graph K₇ have?

### F-Q3
- subtopic: ST02
- type: explain
- difficulty: 3
- question: Can 7 people at a party each shake hands with exactly 3 of the others? Explain.

### F-Q4
- subtopic: ST02
- type: true-false
- difficulty: 1
- question: The degree of a vertex is the number of edges incident to it.

### F-Q5
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: A graph is connected if…
- options: A) every pair of vertices is joined by a path B) it contains a cycle C) every vertex has degree at least 1 D) it has n − 1 edges

### F-Q6
- subtopic: ST03
- type: exercise
- difficulty: 3
- question: V = {1, 2, 3, 4, 5, 6}, E = {12, 23, 31, 45}. List the connected components and the minimum number of edges to add to make the graph connected.

### F-Q7
- subtopic: ST04
- type: short
- difficulty: 2
- question: A tree has 15 edges. How many vertices does it have?

### F-Q8
- subtopic: ST04
- type: explain
- difficulty: 2
- question: Why does every tree with at least 2 vertices have a leaf?

## Answer Key
### F-Q1
- answer: B
- grading: Edges are pairs of vertices.

### F-Q2
- answer: 21
- accept: 21 | twenty-one | twenty one
- grading: 7·6/2.

### F-Q3
- answer: No. The degree sum would be 7·3 = 21, which is odd, but the handshake lemma says it must equal 2|E|, an even number.
- grading: 1 = "no" with the parity argument; 0.5 = "no" with an incomplete reason; 0 = "yes" or no reason.

### F-Q4
- answer: True
- grading: Definition.

### F-Q5
- answer: A
- grading: Definition.

### F-Q6
- answer: Components {1,2,3}, {4,5}, {6}; 2 edges are needed (components − 1).
- grading: 1 = all three components AND 2 edges; 0.5 = one of the two parts; 0 = neither.

### F-Q7
- answer: 16
- accept: 16 | sixteen
- grading: n = edges + 1.

### F-Q8
- answer: Take a longest path in the tree. Its end vertex cannot have another neighbour outside the path (the path would be longer) or on the path (that would make a cycle), so it has degree 1.
- grading: 1 = longest-path (or equivalent) argument; 0.5 = intuition without argument; 0 = otherwise.
