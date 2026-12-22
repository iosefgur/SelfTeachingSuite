---
id: L01
title: "Graphs, vertices, edges and degree"
minutes: 17
sources: []
---
## Welcome and plan

Welcome to the first lecture of the graph basics course. This is a short course, and today we lay the foundation that every later idea stands on. By the end of this lecture you should be able to describe a graph as a pair of two sets, compute the degree of any vertex, and use a simple but powerful counting rule called the handshake lemma to find the number of edges without ever drawing the graph.

Today has three parts. First, what a graph is, and what makes a graph simple. Second, the degree of a vertex, together with two special names, isolated vertices and leaves. Third, the handshake lemma and its consequences. After that we will work through a few examples slowly, talk about the two most common mistakes, and finish with a recap.

A word about how to listen. Graphs are usually drawn as dots and lines, and you cannot see a drawing in an audio lecture. So whenever I describe a graph, I will name its vertices with letters and its edges as pairs of letters. It helps to keep a piece of paper nearby and sketch as I speak. Put a dot for each letter, and a line for each pair. You will find that after a few minutes you can follow most examples in your head.

## What is a graph

A graph is written as G equals the pair V and E. V is a set of vertices, and E is a set of edges. That is the whole definition at its core: two sets. The vertices are the objects, and the edges record which objects are joined to which. Each edge joins two vertices.

Think of the vertices as people at a party, and the edges as the pairs of people who have shaken hands. Or think of the vertices as towns and the edges as roads that connect two towns directly. The pictures differ, but the structure is the same: a set of things, and a set of pairs of those things.

In this course our graphs are undirected. That means an edge has no direction. The edge between u and v is written with curly braces, as the set u, v, and because a set has no order, the edge u v and the edge v u are the same edge. A handshake works the same way: if Anna shook hands with Ben, then Ben shook hands with Anna, and it is one handshake, not two. To keep things short, we usually drop the braces and just write the two letters together, so "a b" means the edge joining a and b.

Here is an example. Let the vertex set be p, q, r and s. Let the edge set contain three edges, p q, q r and r s. On your paper, put four dots labelled p, q, r and s in a row, and draw a line for each listed pair. What you get is a chain. Notice that p and s are not joined directly. The only way from p to s goes through q and r. And notice how we count edges: we simply count the pairs listed in E. There are three pairs, so this graph has three edges.

## Simple graphs

Now a restriction that we will use throughout the course. A graph is called simple when two things never happen. First, there are no loops. A loop is an edge that goes from a vertex back to the same vertex. Second, there is at most one edge between any pair of vertices. In other words, no double edges and no edges from a vertex to itself.

Why do we care? Because with these two rules, an edge is completely described by its two different end points. If you tell me "the edge a b", there is no doubt about which edge you mean, because there can be only one. That makes counting much cleaner.

It is just as important to know what a simple graph does allow. A vertex may have no edges at all. That is perfectly fine. A graph may even consist of a single vertex and nothing else. Two vertices joined by exactly one edge are, of course, allowed. So when you test a drawing against the definition, look for exactly the two forbidden features, and do not be distracted by other unusual but legal features.

Let me stress the lonely vertex, because people often feel that a vertex without edges is somehow broken. It is not. In the party picture, it is simply a guest who shook nobody's hand. That guest is still at the party, and still counts as a vertex. In the town picture, it is an island with no bridges. It is still a town.

## Degree

Now that we have graphs, we want to measure them. The simplest measurement belongs to a single vertex. The degree of a vertex v, written deg of v, is the number of edges incident to v. An edge is incident to v when v is one of its two ends. So to find the degree, you look at every edge and ask: does this edge touch v? Then you count the yes answers.

In the party picture, the degree of a person is the number of hands that person shook. In the town picture, it is the number of roads leaving that town.

Two degrees get special names. A vertex of degree zero is called isolated. That is our lonely guest. A vertex of degree one is called a leaf. A leaf hangs on to the rest of the graph by a single edge. You will meet leaves again in the next lesson, where they play an important role in trees.

Let us compute degrees for an example. The graph has five vertices, w, x, y, z and t, and five edges: w x, x y, x z, y z and z t. Sketch it. Draw a line from w to x, a triangle on x, y and z, and a tail from z to t.

Now count, one vertex at a time. Vertex w appears only in w x, so its degree is one, and w is a leaf. Vertex x appears in w x, x y and x z, so its degree is three. Vertex y appears in x y and y z, so its degree is two. Vertex z appears in x z, y z and z t, so its degree is three. And vertex t appears only in z t, so it is a leaf too.

So the degrees are one, three, two, three and one. Keep those four numbers in mind, because we are about to add them up and something interesting will happen.

A practical tip when counting by hand: go through the list of edges, not the list of vertices. For each edge, put a tally mark next to both of its end points. When you are done, each vertex's tally is its degree. This method is quick, and it is also the key to the next idea.

## The handshake lemma

Let us add the degrees we just found: one plus three plus two plus three plus one. That is ten. How many edges did the graph have? Five. Ten is exactly twice five. That is not a coincidence.

Remember the tally method. Every edge has two ends. So when you go through the edges and put a mark next to each end point, every edge produces exactly two marks: one at each of its two vertices. When you add up all the degrees, you are adding up all the marks, and that is two marks per edge. So the sum of all degrees equals two times the number of edges.

That is the handshake lemma. In symbols, the sum over all vertices v of deg of v equals two times the size of E. The name comes from the party picture. If every guest tells you how many hands they shook, and you add up all those numbers, you get twice the number of handshakes, because every handshake involves two hands, and both people report it.

This is a beautiful kind of argument, and it is worth noticing its shape. We counted the same thing, the marks, in two different ways. Once, vertex by vertex, which gives the degree sum. Once, edge by edge, which gives two per edge. Both counts must agree. Keep this trick of counting one thing in two ways in mind; it is the whole proof.

The lemma has two consequences that the lesson points out.

The first consequence: the degree sum is always even. That is immediate, because it equals two times something, and two times any whole number is even.

The second consequence is a bit more surprising: in every graph, the number of vertices with odd degree is even. Let us see why. Split the vertices into two groups, those with even degree and those with odd degree. The total degree sum is even, by the lemma. The even degrees, added together, give an even number, because a sum of even numbers is always even. So what remains, the sum of the odd degrees, must also be even, because even minus even is even. And now the last step. When is a sum of odd numbers even? One odd number is odd. Two odd numbers add up to an even number. Three give odd again, four give even. So a sum of odd numbers is even exactly when there is an even count of them. Therefore the number of odd-degree vertices is even.

Check this with our five-vertex example. The degrees were one, three, two, three and one. The odd ones are the two ones and the two threes. That is four odd-degree vertices, an even number, just as promised.

## Worked examples

Now let us use the lemma as a tool. The great thing about it is that you can count edges without seeing the graph at all. If someone tells you only the list of degrees, you can find the number of edges by adding them and dividing by two.

First example. A graph has four vertices with degrees four, three, three and two. How many edges does it have? Add them: four plus three is seven, and three plus two is five, so the sum is twelve. Divide by two, and you get six edges. You never had to draw anything.

Second example. Can there be a graph whose five vertices have degrees three, three, three, two and two? Add them: the sum is thirteen. Thirteen is odd. But the degree sum of every graph is even. So no such graph exists. Notice how fast this is. You do not need to try drawing it and fail. The parity tells you at once. You could also reach the same conclusion from the second consequence: there would be three vertices of odd degree, and three is an odd number, which is not allowed.

Third example. A graph is called three-regular when every vertex has degree three. Suppose a three-regular graph has eight vertices. How many edges? The degree sum is eight vertices times three, which is twenty-four. Divide by two, and you get twelve edges.

The same rule both builds answers, as in the three-regular example, and rules out impossible requests. Whether a regular graph can exist at all depends on whether the product of the number of vertices and the common degree comes out even or odd. Work out for yourself which cases are possible; the lab and the questions give you chances to practise.

Let me add one more example of my own in the same style, so you can practise listening and computing. Suppose a graph has six vertices with degrees one, one, two, two, three and three. The sum is one plus one, which is two, plus two plus two, which brings us to six, plus three plus three, which brings us to twelve. Twelve divided by two is six edges. And how many odd-degree vertices are there? The two vertices of degree one, and the two of degree three. Four in total, which is even, so everything is consistent.

A good habit: whenever you are given a list of degrees, check the parity first. If the sum is odd, stop; the graph cannot exist. If the sum is even, divide by two to get the number of edges. In this lesson we use the lemma in two ways: as a filter that rules out impossible degree lists, and as a shortcut that turns a degree list into an edge count.

## Common misconceptions

Two mistakes come up again and again with this material.

The first mistake is to count each edge only once when summing degrees. People add up the degrees and then announce that number as the number of edges. But each edge contributes two to the sum, one at each end. So the degree sum is twice the edge count, and you must divide by two. In the party picture, it is like adding up how many hands everyone shook and forgetting that every handshake was reported by both people. If you ever find yourself with a degree sum and an edge count that are equal, stop and check.

The second mistake is to think that a vertex must have at least one edge. It need not. A vertex of degree zero, an isolated vertex, is a perfectly good vertex. It still belongs to V, it still counts when you count vertices, and it adds zero to the degree sum, which changes nothing in the handshake lemma.

## Recap

A graph G is a pair of sets, the vertices V and the edges E, and in an undirected graph the edge u v is the same as the edge v u. A simple graph has no loops and no double edges, but it may have isolated vertices, and it may even be a single vertex. The degree of a vertex is the number of edges that touch it; degree zero means isolated, and degree one means a leaf. The handshake lemma says the sum of all degrees is twice the number of edges, because each edge has two ends. From it follow two facts you should remember: the degree sum is always even, and the number of odd-degree vertices is always even. In the next lesson we use these ideas to talk about paths, connectivity and trees.
