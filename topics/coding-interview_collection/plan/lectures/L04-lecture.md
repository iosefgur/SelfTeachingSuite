---
id: L04
title: "Linked lists, stacks & queues"
minutes: 19
sources: [S005, S011, S012, S018, S032, S033, S047]
---
## Old friends with new rules

Welcome to the fourth lecture. If you come from C, linked lists, stacks and queues are old friends. You have written a node struct with a next pointer more times than you can count. So today is less about what these structures are and more about two things. First, how ownership of nodes works in modern C++, including one nasty pitfall that smart pointers do not save you from. And second, the techniques interviewers love: the runner technique on lists, and invariants that make certain stack and queue queries constant time.

The plan has four parts. Lists in C++ and who owns the nodes. The runner technique, including Floyd's cycle detection. Stacks and queues as the standard library gives them, with the min-stack and the queue built from two stacks. And finally monotonic stacks and deques. Then three worked problems.

## Lists in C++

A linked list gives up constant-time indexing, since reaching the k-th element costs k steps, and in exchange it offers constant-time insertion and removal at the head, or anywhere you already hold the predecessor [S011]. The very first clarifying question for any list problem is: singly or doubly linked? CTCI insists on it [S011]. The standard library has both, forward list for singly linked and list for doubly linked, and the doubly linked list can splice one list into another in constant time [S011, S018]. Inserting into either invalidates no iterators, and erasing invalidates only iterators to the erased elements [S018]. In interviews, though, you usually write the node yourself.

So who frees the nodes? In C you write "remember to free the removed node", and the book itself notes that C and C++ solutions must decide who frees it [S011]. The modern answer is to make ownership part of the structure. Give each node a value and a unique pointer to the next node. Then each node owns its successor, nothing leaks, and you never write delete [S011].

Now the pitfall. When you destroy the head, its unique pointer destroys the next node, whose unique pointer destroys the node after that, and so on, one set of stack frames per node. A GCC contributor diagnosing exactly such a crash put it this way: "the recursion depth is linear WRT list size" [S047]. A long enough list overflows the stack. An optimizing compiler may happen to turn the recursion into a loop, but nothing guarantees it [S047]. The fix is to give the list an iterative destructor: while the head is not null, replace the head with its own next, moved out. Each step destroys one node whose next is already empty, so no recursion happens [S047]. The same problem, and the same fix, applies to deep trees owned through unique pointer children [S047].

The other ownership model is an arena. Keep all nodes in a vector, which owns them, and link them with plain non-owning pointers or with indices. This is useful when links can form a cycle, or when several lists share nodes. One warning: do not push back into the vector after taking pointers to its elements, because reallocation invalidates them [S018].

Next, identity versus value. Two lists intersect when they share a node, meaning the same address, and after that point they share the whole tail. Equal values prove nothing. So compare pointers, and if you use a hash set, store node pointers, not values [S011].

Finally, recursion on a list is often shorter to write, but it costs order n stack space. Mention that in the interview, and prefer the iterative version for long lists [S011].

## The runner technique

The runner technique walks the list with two pointers at once [S011], and it has two variants.

With different speeds, a fast pointer moves two nodes per step and a slow pointer moves one. When the fast pointer runs off the end, the slow one is at the middle. The same pair detects a cycle: inside a loop, the fast pointer gains one node per step on the slow one, so they must eventually meet [S011].

With a fixed gap, you first move one pointer k nodes ahead, then move both one step at a time. When the leader reaches the end, the follower is k nodes from the end [S011]. Clarify whether k equal to one means the last node [S011].

Floyd's algorithm also finds where the cycle starts, and the argument is short enough to follow by ear [S011]. Say the part of the list before the loop has k nodes. When the slow pointer enters the loop, the fast pointer is already k steps into the loop, modulo the loop length. From there the two meet at a point that is k steps before the loop entry. But the head is also k steps from the entry. So put one pointer back at the head, leave the other at the meeting point, and move both one step at a time; they meet exactly at the entry. That is linear time and constant space, compared with linear space for a hash set of visited nodes [S011].

## Stacks and queues

A stack is last in, first out, and a queue is first in, first out, and both perform their basic operations in constant time [S012]. Stacks hold state while you backtrack, and they let you turn recursion into iteration. Queues hold the frontier of a breadth-first search, which we use heavily in the graph lesson [S012].

In C++ both are container adaptors, built on top of a deque by default [S012, S018]. The stack offers push, top, pop and empty. Here is the trap every C programmer and every Java programmer falls into: pop returns void. You must read top first, then pop [S012, S018]. The queue offers push at the back, front, back, and pop at the front. And calling top, front or pop on an empty adaptor is undefined behaviour, not an exception as in the book's Java code. So always check empty first [S012].

Now two classic designs where a stack carries a guarantee.

The min-stack must answer "what is the minimum?" in constant time. The key observation is that the minimum only changes when a smaller value is pushed, and a pop returns the stack to an earlier state whose minimum was already known. So store, with each element, the minimum of that element and everything below it, as pairs of value and minimum. Push, pop and min are then constant time in the worst case [S012, S032]. A single member variable holding the minimum is not enough: popping the minimum would force a linear rescan [S012]. A space-saving variant keeps a second stack of minima and pushes onto it when the new value is less than or equal to its top. It must be less than or equal: with strictly less, a duplicate minimum gets lost [S012].

The queue from two stacks pushes onto an in stack and pops from an out stack. Only when the out stack is empty does it move everything from in to out, which reverses the order so the oldest element ends up on top. Each element is moved at most once, so every operation is constant amortized time [S012, S032], even though one particular pop can cost order n.

## Monotonic stacks and deques

A monotonic deque keeps only the elements that can still be the answer, in sorted order [S032]. Take the minimum of a sliding window. When a new element arrives, pop every larger element from the back, because none of them can ever be the minimum while the new, smaller one is still in the window. The front of the deque is the current minimum, and you pop the front when it leaves the window [S032]. Store indices rather than values, so you can tell when the front has left [S033]. Each index enters and leaves the deque once, so a whole pass is linear, constant amortized per element, even though a single push may pop many [S032]. The maximum works the same way with the comparison reversed [S033]. And note that the deque does not hold every element of the window, only the candidates [S032].

The next greater element problem, which asks for each position the first larger value to its right, follows from the same invariant [S032]. Scan from left to right with a stack of indices whose values decrease from bottom to top. A new value pops, and thereby answers, every smaller value on top, and is then pushed itself. Each index is pushed and popped once, so the whole thing is linear.

## Worked problem one: reverse a list and find its middle

The input is a singly linked list of ints, owned through unique pointers. We want to reverse it in place and find the middle node's value. Clarify: singly linked, yes [S011]. For an even length, which middle? We define it as the second of the two, so a list of one and two has middle two. May we allocate new nodes? No, we relink the existing ones.

With the list one to five, reversing relinks every next pointer backwards to give five down to one, and the middle is three. Keep the one-node list, the two-node list and the empty list for testing.

For reversal, walk once while holding a previous pointer. For each node, detach its next, point the node at previous, and advance. With unique pointers this is three moves: ownership changes hands, nothing is copied or freed. For the middle, the brute force counts the nodes and then walks half way, two passes. The runner technique does it in one pass [S011]: fast moves two, slow moves one, and the loop runs while fast and fast's next are both non-null, which stops slow on the second middle for an even length. Both are linear; the runner's real advantage is the single pass, and the same pair also detects cycles [S011]. And the list gets an iterative destructor, so a long list cannot overflow the stack [S047].

The program builds the list by keeping a pointer to the slot where the next node goes, a pointer to a unique pointer, which is the C++ version of the C idiom of a pointer to a pointer. It prints the reversed list five, four, three, two, one, then the middles three, one, and two. In testing, notice that reaching fast's next's next is safe only because the loop condition already checked fast's next, and that the middle function returns null for an empty list, so the caller must check. And remember the special case of a million-node list, which with the default destructor would recurse once per node [S047].

## Worked problem two: cycle detection and the entry point

Now the input is the head of a list that may be corrupt: some next pointer may point back to an earlier node. Report the node where the cycle starts, or say there is none. We may not modify the nodes, and we aim for constant extra memory. There is an ownership question too. With unique pointer links, a cycle would mean a node indirectly owning itself, and it would never be destroyed. So the nodes live in an arena vector that owns them, and next is a plain pointer.

The example: nodes zero to six in a row, with six pointing back to three. That gives a prefix of three nodes and a loop of four, deliberately not the nice case where the two are equal. Slow visits zero, one, two, three, four. Fast visits zero, two, four, six, four. They meet at node four after four steps. Reset one pointer to zero and step both: zero and four, one and five, two and six, three and three. The entry is three.

The brute force walks the list with a hash set of visited addresses, and the first address seen twice is the entry [S011]. To drop that linear space, use Floyd's meeting followed by the reset step [S011]. Both are linear in time; Floyd uses constant space. The program prints that the cycle starts at three, and for a list without a cycle it prints no cycle.

In testing, check that the meeting test comes after moving, since both pointers start equal at the head. And compare addresses, not stored ids or values, which would be the identity-versus-value bug [S011]. Good extra cases are a single node pointing to itself, a cycle through the head, and a one-node list with no cycle.

## Worked problem three: next greater element and window maximum

The input is the array two, seven, three, five, four, six, eight, and a window size of three. First, for each position, find the first larger value to its right. By hand: two goes to seven, seven to eight, three to five, five to six, four to six, six to eight, and eight to minus one. Notice what your eye did when it reached six: it answered both four and five at once, because the values waiting for an answer were decreasing. Second, the maximum of each window of three: seven, seven, five, six, eight.

The brute force scans right from each position, quadratic, and scans each window, n times k. Using BUD, the duplicated work is rescanning values already known to be dominated. For the first task, use the monotonic stack of indices with decreasing values [S032]. For the second, use a monotonic deque of indices with decreasing values: pop smaller-or-equal values from the back, push the new index, drop the front when it falls out of the window, and read the maximum at the front [S032, S033]. Every index is pushed and popped at most once, so both are linear, with linear space for the stack and space proportional to k for the deque [S032].

The program prints the next-greater line, seven, eight, five, six, six, eight, minus one, and the window maximum line, seven, seven, five, six, eight. A detail in the code: the test for "the front has left the window" adds k to the front index rather than subtracting k from the current index, so unsigned subtraction can never wrap around [S005]. The comparisons are hot spots too. The next-greater stack uses strictly less, because equal values are not greater. The deque uses less-or-equal, because of two equal values the newer one outlives the older, so dropping the older is safe.

## Traps to avoid

A few misconceptions are worth saying out loud. Smart pointers make ownership safe, but they do not make destroying a long list safe; the destruction depth is linear unless the destructor is iterative [S047]. Two lists with equal values do not intersect; intersection is about shared nodes, so compare addresses [S011]. Stack pop does not return the value [S012, S018]. A min-stack cannot get by with a single minimum variable, and the second stack of minima needs less-or-equal, not strictly less [S012]. The monotonic deque does not store every element of the window [S032]. And the two-stack queue and the queue with a minimum are constant time amortized, not in the worst case; a single operation can cost order n [S032].

## Recap

For lists, ask singly or doubly linked, compare nodes by address, and remember that recursion on a list costs linear stack [S011]. Own nodes with unique pointers plus an iterative destructor, or with an arena vector and non-owning links when cycles or sharing are possible [S047, S018]. The runner technique finds the middle and, with Floyd's reset step, the cycle entry in linear time and constant space, and a fixed gap finds the k-th node from the end [S011]. C++ stacks and queues are adaptors whose pop returns void and whose empty access is undefined; a min-stack stores the minimum with each element, and a queue from two stacks transfers lazily for constant amortized cost [S012, S018, S032]. Monotonic stacks and deques discard dominated elements and store indices, giving linear time because each element enters and leaves once [S032, S033].
