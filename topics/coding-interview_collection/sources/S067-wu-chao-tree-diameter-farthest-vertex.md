---
id: S067
title: "A note on Eccentricities, diameters, and radii (excerpt from Spanning Trees and Optimization Problems)"
authors: "Bang Ye Wu, Kun-Mao Chao"
type: paper
location: "https://www.csie.ntu.edu.tw/~kmchao/tree21spr/diameter.pdf (4-page PDF; National Taiwan University course page); book: Chapman & Hall/CRC Press, 2004"
published: "2004 (book); course copy 2021"
accessed: 2026-12-11
reliability: A
subtopics: ["DP-4 BFS/DFS for trees and graphs", "Trees, heaps, tries & graphs"]
---
## Overview
Answers RR-007: a textbook excerpt that proves the farthest-vertex property behind the two-pass tree-diameter algorithm, for trees with positive edge weights (hence also unweighted).

## Key concepts
- **Eccentricity** of v = greatest distance from v to any vertex; **diameter** = greatest eccentricity (also the path realising it). In a tree there is a unique simple path between any two vertices.
- **Fact 1** — if the path v1-v2 is a diameter and r lies on it, every vertex x satisfies d(x,r) <= max(d(r,v1), d(r,v2)); otherwise a path longer than the diameter would exist.
- **Extension** — for r off the diameter, with u the meeting point of the three paths, an endpoint of the diameter is a farthest vertex from r. So for any vertex, one diameter endpoint is a farthest vertex.
- **Lemma 2 (the converse)** — for any vertex r, if v is a farthest vertex from r, then the eccentricity of v equals the diameter (v is an endpoint of some diameter). Proof by case split on where the path from r to v meets the diameter; each case yields another diameter ending at v.
- **TreeDiameter algorithm** — root at arbitrary r, find farthest v, re-root at v, report v's eccentricity. Linear time. Eccentricity computed by a postorder recurrence (max over children of child eccentricity plus edge weight).
- Also: radius/center from a diameter; 2*radius - 1 <= diameter <= 2*radius for unweighted trees.

## Definitions
| Term | Definition |
|---|---|
| Eccentricity | max distance from a vertex to any vertex |
| Diameter | max eccentricity = longest shortest-path |

## Worked examples
Figure 1(b) of the note: a weighted tree with four diameters of length 16, radius 9, centres on the diameters (not reproduced).

## Common misconceptions / pitfalls
The property needs a tree (and nonnegative/positive weights); it fails for general graphs and for trees with negative edges (the note proves it for positive weights; the negative case is not addressed, caution).

## Notable quotes
"Let r be any vertex in a tree T. If v is the farthest vertex to r, the eccentricity of v is the diameter of T." (Lemma 2)

## Conflicts with other sources
None. Search results also listed Codeforces/Medium proofs (not fetched; Codeforces returned 403).

## Usefulness for teaching
L16-Q6: replace `[unsourced]` with [S067]. Difficulty 3 for the proof; the algorithm itself is easy.
