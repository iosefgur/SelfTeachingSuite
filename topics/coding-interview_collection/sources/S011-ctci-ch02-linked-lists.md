---
id: S011
title: "Cracking the Coding Interview, 6th ed. — Chapter 2: Linked Lists (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 2"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Linked lists", "Recursion & dynamic programming", "Big O / complexity", "C/C++ interview questions", "Problem-solving method"]
---
## Overview
Chapter 2 covers singly vs doubly linked lists, node deletion, the **runner (two-pointer) technique** and recursion on lists, followed by eight problems (extract lines ~4566–4740; solutions ~10807–12034). The solutions repeatedly contrast a hash-table version with a no-extra-memory version and a recursive version with an iterative one. For a C programmer this is home turf; the C++ angle is ownership (who deletes removed nodes) and the standard containers `std::forward_list` / `std::list`.

## Key concepts
- **Linked list vs array** — no O(1) indexing (k-th element costs k steps), but O(1) insert/remove at the head (and anywhere you already hold the predecessor). Always establish whether the list is **singly or doubly** linked.
- **Wrapper vs bare nodes** — a bare `Node` used as "the list" breaks if callers keep a pointer to the old head when it changes; a `LinkedList` wrapper holding the head avoids that.
- **Deleting a node** — find the predecessor, relink `prev->next = n->next` (plus `next->prev` for doubly linked). Remember (1) null checks and (2) updating head/tail. The book explicitly notes that in C/C++ you must decide whether to free the removed node.
- **Runner technique** — iterate with two pointers, either a fixed distance apart (k-th from end) or at different speeds (fast moves 2 per slow's 1 → slow ends at the midpoint; also cycle detection). Example in the chapter: interleaving the two halves of an even-length list after finding the middle with a fast/slow pair.
- **Recursion on lists** — often shorter, but costs O(n) stack space; every recursive algorithm can be made iterative.
- **Returning two values from recursion** — several solutions need a node *and* a counter/flag. Java needs a wrapper class; the book points out that C++ can pass by reference / pointer-to-pointer. Modern C++: return a `struct` or `std::pair`, or use structured bindings.
- **Dummy/sentinel nodes and "grow at head and tail"** — partitioning can build two sublists (before/after) and splice them, or build a new list by pushing small values at the head and large at the tail.

## Definitions
| Term | Definition |
|---|---|
| Singly / doubly linked list | Nodes with a `next` pointer only / with `next` and `prev`. |
| Runner (fast/slow pointers) | Two simultaneous traversal pointers with an offset or speed difference. |
| Intersection (of lists) | Two lists sharing the same node *by identity* (address), after which they share the tail. |
| Circular (corrupt) list | A list where some `next` points back to an earlier node, forming a loop. |
| Stable partition | Elements keep their original relative order within each side. |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 2.1 | Remove duplicate values | Drop repeated values from an unsorted list | Hash set of seen values in one pass; without buffer: current + runner scanning ahead | O(N)/O(N); or O(N²)/O(1) | 1 |
| 2.2 | k-th from the end | Find the k-th last node of a singly linked list | Recursive count on unwind (needs two return values); iterative: advance one pointer k ahead, then move both | O(n) / O(1) iterative | 1 |
| 2.3 | Delete given only the node | Remove an interior node with no access to head | Copy successor's data into it, unlink successor; impossible for last node — say so | O(1) / O(1) | 1 |
| 2.4 | Partition around x | Values < x before values ≥ x | Two sublists then concatenate (stable), or head/tail insertion into a new list (unstable) | O(n) / O(1) | 2 |
| 2.5 | Add digit lists | Sum two numbers stored as digit lists (reverse order; follow-up forward order) | Digit-by-digit addition with carry (recursive or iterative); forward order: pad shorter list with zeros, recurse and return (partial sum, carry) | O(max(m,n)) / O(max(m,n)) | 2 |
| 2.6 | List palindrome | Same forwards and backwards? | (a) reverse a copy and compare first half; (b) fast/slow runner pushing first half onto a stack, then compare (mind odd length); (c) recursion passing length−2 and returning (node, bool) | O(n) / O(n) | 2 |
| 2.7 | Shared node of two lists | Do two lists intersect (by reference), and where? | Walk both to get tails and lengths; different tails → none; else advance the longer by the length difference, then step together until pointers are equal | O(A+B) / O(1) | 2 |
| 2.8 | Start of the loop | Find the node where a cycle begins | Floyd: fast (2 steps) and slow (1 step) meet inside the loop k nodes before its start; reset one pointer to head, move both 1 step, they meet at the loop start | O(n) / O(1) | 3 |

## Worked examples
1. **k-th from end, iterative (2.2):** place p1 k nodes into the list, p2 at head; step both until p1 runs off the end; p2 is then k from the end. Clarify whether k = 1 or k = 0 means the last element — the book accepts either.
2. **Floyd's cycle start (2.8), the argument in our words:** let the non-loop prefix have k nodes. When slow enters the loop, fast is k steps (mod loop size) into it, i.e. LOOP_SIZE−K behind slow; it closes one step per move, so they meet after LOOP_SIZE−K moves, at a spot K steps before the loop start. Head is also k (≡ K mod loop size) steps from the start, so two pointers moving at the same speed from head and from the meeting point collide at the start. Also explains why fast cannot "jump over" slow.
3. **Intersection (2.7):** draw the lists with *different* lengths — the book warns that drawing equal lengths hides the special case.
4. **Forward-order sum (2.5):** 617 + 295 as 6→1→7 and 2→9→5: pad to equal length, recurse to the tail, return the carry upward, prepend digits on the way back.

## Common misconceptions / pitfalls
- Assuming singly vs doubly linked without asking.
- Not updating head/tail or not handling null/one-node lists.
- C/C++: leaking or double-freeing the removed node; in modern C++ prefer `std::unique_ptr<Node>` for `next` (watch recursive destructor depth on very long lists) or use `std::forward_list` (`erase_after`, `remove_if`, `unique`, `splice_after`) when the exercise allows.
- 2.3 can't delete the tail; the "copy next" trick also invalidates external pointers to the successor.
- Intersection is by identity, not value — compare addresses, not data (a hash set must store node pointers).
- Recursive solutions use O(n) stack — on a long list this can overflow; mention it.
- Overflowing a fixed-width integer by converting the lists to numbers in 2.5 — the digit-wise method avoids it.

## Notable quotes (≤ 2, attributed, with page/section)
- "you must understand whether it is a singly linked list or a doubly linked list." — McDowell, ch. 2, "Creating a Linked List".

## Conflicts with other sources
None found.

## Usefulness for teaching
Best source for the linked-list day and the canonical home of the **runner / fast–slow pointer** pattern (reused for palindromes and cycle detection). Pairs well with C++ ownership discussion (subtopic 13). Difficulty 1–3; 2.8 is the hardest to justify verbally — good open-answer exam item. C++ library mapping: `std::forward_list` (singly), `std::list` (doubly; O(1) `splice`).
