---
id: L05
title: "Trees, BSTs, heaps & tries"
minutes: 18
sources: [S004, S005, S013, S018, S037, S047]
---
## Trees hide assumptions

Welcome to the fifth lecture. Trees are the favourite playground of interviewers, and the reason is not that tree algorithms are especially hard. It is that tree questions are full of hidden assumptions. The word tree can mean a binary tree, a binary search tree, a balanced tree, a complete tree, and each of those changes the solution. So today's focus is step one of our method, understanding the problem through the right clarifying questions, and the data-structure brainstorm from step three.

We have four parts. Tree vocabulary and the questions to ask. Traversals and the stack space that recursion costs. Heaps, including the C++ trap with priority queue. And tries, the prefix trees. Then three worked problems: validating a binary search tree, keeping a running median, and counting words by prefix.

## Trees and the questions to ask

A tree is a root with zero or more child subtrees, and no cycles; in graph terms, it is a connected acyclic graph [S013]. Here are the questions to ask before you design anything [S013].

First: binary tree or binary search tree? A binary tree only limits each node to at most two children. A binary search tree, a BST, requires that for every node, all of its left descendants are less than or equal to the node, and all of its right descendants are greater. Pay attention to the word descendants. The property is about entire subtrees, not just the immediate children. And the convention for equal values varies, so ask how duplicates are handled [S013].

Second: is it balanced? In interviews, balanced means not terribly imbalanced. It means balanced enough to guarantee logarithmic insert and find, as red-black trees and AVL trees do. It does not mean perfectly symmetric [S013].

Third, know three shape words. A complete tree has every level full except possibly the last, which is filled from the left. A full tree has every node with either zero or two children. A perfect tree is both full and complete, and has exactly two to the k minus one nodes. Do not assume a tree is perfect; it is a special case [S013].

And fourth: are parent pointers available? [S013]

## Traversals and recursion depth

There are three depth-first orders [S013]. In-order visits the left subtree, then the node, then the right subtree. Pre-order visits the node first, so the root comes first. Post-order visits the node last, so the root comes last. A handy fact: an in-order traversal of a BST visits the values in ascending order [S013].

Recursive tree code uses one stack frame per level of the tree, so its extra space is order h, where h is the height. For a balanced tree that is log n. But for a degenerate tree, for instance one built by inserting already sorted values, the tree is really a list and the height is n. In C++ that is a real risk of stack overflow on large inputs [S013]. And trees do not automatically imply logarithms. Visiting every node is linear, even in a perfectly balanced BST. CTCI makes the point that a binary search tree does not mean there is a log in the runtime [S004].

On ownership in C++: giving each node unique pointers to its left and right children means each node owns its children and nothing leaks. But destroying a very deep tree recurses exactly like the long list in the previous lesson, one frame per level [S047].

## Heaps

A binary min-heap is a complete binary tree in which every node is less than or equal to its children, so the root is the minimum [S013]. Because the tree is complete, it fits neatly in an array, where the children of index i sit at two i plus one and two i plus two [S013].

To insert, put the new element in the next free slot at the bottom and bubble it up: swap it with its parent as long as it is smaller than the parent. That costs log n [S013]. To extract the minimum, take the root, move the last element into the root's place, and bubble it down, always swapping with the smaller of its two children. Also log n [S013].

How long does it take to build a heap from n elements? Inserting them one by one costs n log n. But there is a better way, Floyd's bottom-up construction: sift down every internal node, starting from the last one and moving back to the root. That runs in linear time [S037]. Many people get this wrong in interviews and say n log n.

Now the C++ translation trap. CTCI's heaps are min-heaps. But the standard priority queue is a max-heap by default: it uses less-than comparison, and top returns the largest element [S018, S013]. To get a min-heap you must pass the greater comparator as the third template argument, with a vector as the second [S018]. Top is constant time, push and pop are log n, and there is no decrease-key operation [S018]. The algorithm header also offers make heap, push heap and pop heap, which work on a plain vector [S013].

The data-structure brainstorm is how CTCI arrives at a neat solution for the median of a growing stream [S005]. Go through the structures you know, an array, a list, a BST, a heap, and ask what each one makes cheap. The answer that emerges is two heaps: a max-heap of the lower half and a min-heap of the upper half. Their two roots are exactly the two middle values [S005].

## Tries

A trie, or prefix tree, is a tree whose edges are characters. A path from the root spells out a prefix, and an end-of-word marker, either a flag or a special child, says that the path spells a complete word [S013]. A trie answers "is this a prefix of any word?" in time proportional to the length of the string, call it K. Notice that hashing the same string also costs order K. So a trie has no advantage for exact lookup; its advantage is prefix queries [S013]. When you extend a prefix one character at a time, say M, then MA, then MAN, keep a pointer to the current node rather than restarting from the root each time [S013].

In C++, for lowercase words, a node can hold an array of twenty-six unique pointers to children, plus a boolean end flag [S013]. Add a counter in each node for the number of words passing through it, and you can answer "how many words start with this prefix?" in order K.

## Worked problem one: is it a valid BST?

Step one, understand. You get the root of a binary tree of ints, and must say whether it is a BST. Clarifying questions [S013]: duplicates allowed, and on which side? We use left less-or-equal, right strictly greater. Is an empty tree valid? Yes. Can values be the minimum or maximum int? Yes, which rules out sentinel bounds.

Step two, examples. Tree A has root eight. Its left child is three, with children one and six, and six has children four and seven. Eight's right child is ten. It is deliberately not a perfect tree [S005]. Every left descendant of eight is at most eight, and every node in three's right subtree is greater than three, so tree A is valid. Tree B has root eight, left child three, right child ten, and three has children one and nine. Nine is a correct right child of three, but it sits in eight's left subtree even though nine is greater than eight. So tree B is invalid.

Step three, design. The naive idea checks each node only against its children, and tree B passes that check, which is exactly the misconception [S013]. A correct brute force scans each node's entire left and right subtrees, quadratic on a degenerate tree. Using BUD, the duplicated work is that every scan re-reads the same descendants. Instead, pass the allowed range down the tree. The root can be anything. Going left, the node's value becomes the upper bound. Going right, it becomes the lower bound [S013]. Use optional ints for the bounds, so a missing bound is genuinely missing and no real value can collide with a sentinel [S013].

Step four: linear time, since each node is checked once, and order h recursion space, which is log n when balanced and n when degenerate [S013].

The program builds both trees, prints the in-order traversal of tree A, one, three, four, six, seven, eight, ten, which is sorted as expected, then reports that A is valid and B is not. It also runs the naive children-only check on tree B, which wrongly reports it valid, proving the point.

In step six, the hot spots are the null base case, the side on which duplicates are allowed, and values equal to the int limits, which sentinel-based code gets wrong [S013]. A duplicate as a left child must pass, and as a right child must fail. And a degenerate tree of a hundred thousand nodes would recurse a hundred thousand levels deep [S013].

## Worked problem two: the running median

Integers arrive one at a time. After each arrival, report the median of everything so far; for an even count, the mean of the two middle values, as a double. Clarify how many values arrive, whether the median is wanted after every insert, and note that averaging two large ints could overflow, so compute in double.

The stream is five, fifteen, one, three, eight, seven, nine, ten. The medians after each step are five, ten, five, four, five, six, seven, and seven and a half.

The brute force keeps a sorted vector and inserts each value at its place, which costs linear time per insert because of shifting. Now the data-structure brainstorm [S005]. A hash table keeps no order. A BST gives log n insert if balanced, but finding the middle needs subtree sizes. A single heap gives only the minimum or the maximum. Two heaps, a max-heap called lower holding the smaller half and a min-heap called upper holding the larger half, expose exactly the two middle values [S005]. Keep two invariants: everything in lower is at most everything in upper, and lower has either the same size as upper or one more. To insert, push into lower if the value is at most lower's top, otherwise into upper, then move one root across if the sizes drift [S005, S018]. Each insert is log n, and each median query is constant time [S018].

The program prints the eight medians on one line. Its size comparison is written as upper's size plus one rather than a subtraction, to avoid unsigned wrap-around. The big hot spot is the heap direction: swap the comparators and every median is wrong, the classic translation bug [S018]. Useful additional tests are three equal values, and a strictly decreasing stream, which forces a rebalance on every insert.

## Worked problem three: prefix counts with a trie

You get a dictionary of lowercase words, then queries: how many words start with a prefix, and is a given word in the dictionary? Clarify: only a to z? Yes. Duplicates? No. Is a word a prefix of itself? Yes, so car counts for the prefix car.

The dictionary is car, card, care, cat and dog. Prefix car matches three words, ca matches four, do matches one, and z matches none. As a whole word, ca is not in the dictionary, it is only a prefix, while card is.

The brute force scans every word for each query. Since the dictionary is fixed and the queries are many, precompute: build a trie in which each node stores a pass counter, the number of words whose path goes through it, plus the end flag [S013]. A query walks K characters and reads the pass counter, and a missing child means zero. Building costs time and space proportional to the total number of characters; each query costs order K, the same as hashing the query [S013], but a hash set of words could not answer prefix counts without storing every prefix.

The program inserts the five words and prints six answers: three, four, one, zero for the prefix queries, then zero for the word ca and one for the word card. A shared find helper serves both kinds of query, rather than duplicating the walk [S005]. In testing, the important hot spot is that ca must report zero as a word but four as a prefix, which is what the end flag is for. And computing the child index as the character minus a means any non-lowercase byte would index out of range, so that precondition must be checked or documented.

## Traps to avoid

Let me gather the misconceptions this lesson targets, because each of them shows up in real interviews.

The first is treating binary tree and binary search tree as the same thing. A binary tree only limits the number of children; whether the values are ordered is a separate question, and you should ask it [S013].

The second is believing that checking each node against its two children proves a tree is a BST. The property is about all descendants, and tree B from our first worked problem passes the children-only check while being invalid [S013].

The third is assuming that a tree algorithm must be logarithmic. Any algorithm that visits every node is linear, even on a balanced BST [S004].

The fourth is saying that building a heap takes n log n. That is true only if you insert the elements one at a time; bottom-up heapify is linear [S037].

The fifth is assuming the standard priority queue pops the smallest element. It is a max-heap by default, and you need the greater comparator for a min-heap [S018].

The sixth is claiming a trie beats a hash table for exact lookup. Both cost time proportional to the length of the key; the trie wins only on prefix questions [S013].

And the seventh is saying that tree recursion uses logarithmic stack space. It uses space proportional to the height, which is linear for a degenerate tree [S013].

The lesson closes with three practice problems that reuse today's ideas: a k-th smallest value in a BST, the k largest scores of a stream, and the height of a binary tree without recursion. Choose the structure and the traversal for each yourself, and check your reasoning in the questions. The third one is a preview of breadth-first search, which is the heart of the next lesson on graphs.

## Recap

Before coding a tree problem, clarify whether it is a binary tree or a BST, whether it is balanced, how duplicates are handled and whether there are parent links, and never assume a perfect tree [S013]. In-order traversal of a BST is sorted, and a BST is validated by passing bounds down the tree in linear time and order h space, not by checking children [S013]. Heaps bubble up and down in log n, bottom-up heapify is linear, and the standard priority queue is a max-heap unless you pass the greater comparator [S013, S037, S018]. The data-structure brainstorm leads to two heaps for a running median, with log n inserts and constant-time medians [S005]. Tries answer prefix questions in time proportional to the prefix length, and per-node counters turn them into prefix counts [S013].
