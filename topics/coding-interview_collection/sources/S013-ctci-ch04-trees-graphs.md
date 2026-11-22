---
id: S013
title: "Cracking the Coding Interview, 6th ed. — Chapter 4: Trees and Graphs (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 4"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Trees, heaps, tries & graphs", "Recursion & dynamic programming", "Stacks & queues", "Arrays & strings & hash tables", "Big O / complexity", "Problem-solving method"]
---
## Overview
The longest data-structure chapter (extract lines ~5008–5562; solutions ~12949–15043). It defines tree vocabulary (binary vs BST, balanced, complete, full, perfect), the three depth-first traversals, binary min-heaps, tries, graph representations, DFS, BFS and bidirectional search, then twelve problems ranging from simple traversal to the prefix-sum-with-hash-map trick. The chapter stresses that tree/graph questions are full of ambiguous assumptions to clarify.

## Key concepts
- **Tree** — root with zero or more children recursively; no cycles; may or may not have parent links. A tree is a connected acyclic graph. Interviews rarely need a `Tree` wrapper class.
- **Ask before assuming**: binary tree or BST? balanced? duplicates allowed and on which side? parent pointers available?
- **BST property** must hold for *all descendants*, not only immediate children (left descendants ≤ n < right descendants; equality convention varies — clarify).
- **Balanced** ≈ "not terribly imbalanced": enough to guarantee O(log n) insert/find (red-black, AVL), not perfectly symmetric.
- **Complete** (all levels full except possibly the last, filled left to right), **full** (every node has 0 or 2 children), **perfect** (full and complete; exactly 2^k − 1 nodes — don't assume it).
- **Traversals** — in-order (left, node, right; ascending order on a BST), pre-order (node first; root first), post-order (node last; root last).
- **Binary min-heap** — complete binary tree with each node ≤ its children; root is the min. Insert: place at the next bottom-right slot and **bubble up** (swap with parent). Extract-min: move the last element to the root and **bubble down**, swapping with the *smaller* child. Both O(log n). C++: `std::priority_queue` is a **max-heap by default**; min-heap via `std::greater<T>` (S018); also `std::make_heap/push_heap/pop_heap`.
- **Trie (prefix tree)** — n-ary tree with characters on nodes; a terminator marker (special child or `bool` flag) denotes complete words. Answers "is this a prefix of any word?" in O(K) for a K-length string — the same as hashing the string, which is also O(K). Optimization: keep a pointer to the current trie node while extending a prefix (M → MA → MAN …) instead of restarting from the root. C++: `std::array<std::unique_ptr<Node>,26>` or `std::unordered_map<char, std::unique_ptr<Node>>` children.
- **Graphs** — directed/undirected, possibly disconnected (hence a `Graph` holding all nodes), cyclic or acyclic. **Adjacency list** (most common; undirected edges stored twice) vs **adjacency matrix** (N×N booleans; symmetric if undirected; enumerating neighbours costs O(N)). C++: `std::vector<std::vector<int>>`.
- **DFS** — go deep on each branch first; recursive; must mark visited (unlike tree traversal) or risk infinite loops. Preferred for visiting every node; simpler code.
- **BFS** — level by level from the source using a **queue** (not recursion — the book calls assuming BFS is recursive the main tripping point). Better for shortest path / any nearby path (friend-of-friend example). Mark when enqueuing.
- **Bidirectional search** — two BFSs from source and target meeting in the middle: with branching factor k and distance d, about O(k^(d/2)) nodes instead of O(k^d) — roughly doubling the path length you can afford.
- **Topological sort** (derived in 4.7), Dijkstra, AVL and red-black trees are referenced to the book's Advanced Topics.

## Definitions
| Term | Definition |
|---|---|
| Leaf | Node with no children. |
| Binary search tree | Binary tree where for every node, all left descendants ≤ node < all right descendants (convention varies). |
| Complete / full / perfect binary tree | See Key concepts. |
| In-order successor | Next node visited by an in-order traversal. |
| Min-heap | Complete binary tree with heap order (parent ≤ children). |
| Trie | Character tree supporting prefix queries. |
| Adjacency list / matrix | Per-node neighbour list / N×N edge-presence table. |
| Topological order | Linear order of a DAG's vertices such that every edge (a,b) has a before b. |
| First common ancestor | Deepest node having both given nodes in its subtree (LCA). |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 4.1 | Reachability | Is there a directed path between two nodes? | BFS (or DFS) from one, marking visited; BFS finds shortest | O(V+E) / O(V) | 1 |
| 4.2 | Minimal-height BST from sorted array | Build a BST of minimal height | Recursive: middle element is root, recurse on halves (avoid repeated insert-from-root) | O(n) / O(log n) stack | 1 |
| 4.3 | Nodes per depth | One list per tree level | Modified pre-order DFS passing level, or level-by-level BFS; both O(N) and output dominates space | O(N) / O(N) | 1 |
| 4.4 | Height-balanced check | Subtree heights differ ≤ 1 everywhere? | Naive height at every node O(N log N); better: one post-order pass returning height or an error sentinel (e.g. INT_MIN) | O(N) / O(H) | 2 |
| 4.5 | Is it a BST? | Validate the ordering property | In-order traversal tracking last value (fails with duplicates); better: pass down (min, max) bounds, narrowing on each branch | O(N) / O(log N) balanced | 2 |
| 4.6 | In-order successor | Next node given parent links | If right subtree: its leftmost node; else climb until you come up from a left child; none if you reach the root from the right | O(h) / O(1) | 2 |
| 4.7 | Build order | Order projects respecting dependencies, or report impossibility | Topological sort: Kahn-style (repeatedly take zero-in-degree nodes, decrement children) or DFS with BLANK/PARTIAL/COMPLETED states, prepending on finish; PARTIAL revisit = cycle | O(P+D) / O(P+D) | 2 |
| 4.8 | Lowest common ancestor (binary tree) | First common ancestor without extra storage | With parent links: like list intersection (depth difference), or climb from p checking newly uncovered sibling subtrees; without: recurse on which side covers both; optimized single pass bubbling up found nodes, with a flag for "node not in tree" | O(n) / O(h) | 3 |
| 4.9 | All insertion orders of a BST | Every array that could build this BST | Root first; recursively get sequences for left and right subtrees; **weave** them in all order-preserving interleavings (backtracking on a shared prefix) | output-size (exponential) | 3 |
| 4.10 | Subtree check | Is T2 an exact subtree of huge T1? | Pre-order strings **with null markers** + substring test O(n+m) time/space; or search T1 and call a match routine at nodes equal to T2's root, O(n + km) time, O(log n + log m) space | see gist | 2 |
| 4.11 | Uniform random node | getRandomNode with equal probability in a custom BST class | Store subtree **size** in each node; draw i in [0, size); go left if i < leftSize, return node if i == leftSize, else go right with i − leftSize − 1 | O(depth) / O(1) extra | 3 |
| 4.12 | Count downward paths with target sum | Paths starting/ending anywhere, going downward | Brute force from every node O(N log N) balanced, O(N²) skewed; optimal: DFS with running sum and a hash map of prefix-sum counts, look up runningSum − target, undo the map entry on return | O(N) / O(log N) balanced | 3 |

## Worked examples
1. **BFS vs DFS order:** on the chapter's example graph DFS visits 0,1,3,2,4,5 while BFS visits 0,1,4,5,3,2 (neighbours taken in numeric order) — good quiz item.
2. **Heap insert:** inserting 2 into a min-heap appends it at the bottom-right, then swaps it with 7, then with 4, stopping below the root — trace in a lesson with an array layout (children of i at 2i+1, 2i+2; our addition).
3. **Why in-order + "sorted" fails for 4.5 with duplicates:** two trees with the same in-order sequence, one valid and one not. The min/max-bounds method avoids it; note in C++ use `std::optional<int>` or `long long`/pointer bounds rather than INT_MIN/INT_MAX sentinels that collide with real values.
4. **Prefix sums on a path (4.12):** treat a root-to-node path as an array; a subpath i+1..j sums to target iff prefix[j] − prefix[i] = target. Maintain `std::unordered_map<long long,int>` counts of prefixes on the current root path; increment on entry, decrement on exit (backtracking).
5. **Topological sort (4.7):** the book stresses drawing an example with random labels, multiple components, and an edge to a node that can't come immediately after — to avoid misleading special cases.

## Common misconceptions / pitfalls
- Assuming a binary tree is a BST, balanced, complete or perfect.
- Checking BST only against immediate children.
- Graph DFS without a visited mark → infinite loop on cycles.
- Writing BFS recursively; forgetting to mark nodes when enqueued (duplicates in queue).
- 4.10: in-order strings can't identify a subtree; pre-order without null markers is ambiguous.
- 4.11: picking a random depth or a 50/50 left/right walk does not give a uniform distribution.
- 4.8 optimized recursion returns a misleading node when one target is absent — handle explicitly.
- Off-by-one errors in middle-index recursion (4.2); null/base cases in all recursive tree code.
- Recursion depth is O(h), which is O(n) for a degenerate tree — matters for stack size in C++.

## Notable quotes (≤ 2, attributed, with page/section)
- "The main tripping point is the (false) assumption that BFS is recursive. It's not." — McDowell, ch. 4, "Breadth-First Search".

## Conflicts with other sources
- The book's heap discussion is a min-heap; `std::priority_queue` defaults to a max-heap (S018). Not a contradiction but a common translation bug — flag it in lessons.
- BST equality convention: the book uses left ≤ node < right but says other conventions are equally valid.

## Usefulness for teaching
Probably the richest chapter for the course; could span two days (trees/heaps/tries; graphs/search). Strong worked material for traversal, BFS/DFS, topological sort and the prefix-sum pattern. Dijkstra/AVL/red-black are only pointed to (Advanced Topics, outside this researcher's range) — gap unless another researcher covers them. Difficulty spans 1–3.
