---
id: L17
title: "Recursion to iteration with an explicit stack"
minutes: 20
sources: [S001, S005, S012, S013, S017, S047, S053, S059]
---
## Why this lesson exists

Welcome to the lecture on turning recursion into iteration with an explicit stack. You already know the ingredients. From lesson four: a stack is last in, first out, with constant-time push and pop. In C++, `std::stack` has a separate `top` and `pop`, and calling `top` on an empty stack is undefined behaviour [S012]. From lesson five: pre-order visits a node first, in-order visits it between its two subtrees, and post-order visits it last [S013].

Today's rule is principle five on our decision list: a recursion that could be deep, or that must be paused, becomes a loop over an explicit stack [S059]. As always, we solve with the six-step method and justify the choice with a proposal card [S001][S005].

There are five parts. Why convert at all. What the call stack actually stores. The three tree traversals written iteratively. Frame objects that carry a stage, which is the general recipe. And the limits. Then three worked problems.

## Why convert

A recursive tree walk keeps one frame for each ancestor whose work is not finished. So it needs stack space proportional to the height of the tree. For a balanced tree that is the logarithm of n, which is tiny. But for a skewed tree, one that is really a long chain, it is n [S053]. Cracking the Coding Interview states the general rule: a recursion that goes n levels deep costs at least order n stack memory, and any recursion can be made iterative, sometimes at the price of more complex code [S017].

C++ adds two traps. The first is size. Deep recursion, on a skewed tree or a long list, risks overflowing the call stack, so a recursion two hundred thousand levels deep can crash, where a heap-allocated `std::vector` holding the same information would be perfectly fine [S053].

The second trap is hidden recursion in destructors. If each node of a structure owns its child through a `unique_ptr`, then destroying the head destroys its child, which destroys its child, and so on. A message on the gcc mailing list points out that the recursion depth of that destruction grows linearly with the length of the list [S047]. Optimised builds sometimes hide the crash by turning the last call into a jump, but that is not guaranteed [S047].

So what are the signals for principle five? The input can be a long chain, such as a skewed tree, a long list or deep nesting. The statement gives a depth or recursion limit. The interviewer says "do it iteratively". Or the caller wants results one at a time, like an iterator that pauses and resumes [S059][S053].

## What the call stack stores

To replace the call stack, we must know what it holds. Each pending call is a frame with three things: the arguments, the local variables, and the return point, which is where to continue when the callee returns [S053][S012]. In a tree walk, the pending frames are exactly the ancestors whose work is not yet finished [S053].

An explicit stack can hold the same information in a vector on the heap. And that explains an important fact about memory: it is still proportional to the height. We moved the frames; we did not remove them [S053]. The chapter on stacks in Cracking the Coding Interview names converting recursion to iteration as one of the typical uses of a stack [S012].

## Three traversals, iteratively

Pre-order is the easiest. Push the root. Then repeatedly pop a node, visit it, push its right child, and then push its left child. The order of the two pushes matters: the stack reverses things, so pushing right first leaves the left child on top, and it pops first. If you push left first, you get node, right, left, which is wrong [S053].

In-order walks down the left spine. Starting from the current node, keep going left, pushing every node on the way. When you cannot go further, pop a node, visit it, and move to its right child, then repeat. The loop must continue while the stack is not empty or there is still a current node [S053].

Post-order is the hardest, because a node is visited after both of its subtrees. The one-stack version goes like this. Descend to the left, pushing nodes. Then look at the top of the stack without popping. If it has a right child, and that right child is not the node you visited last, go into that right subtree. Otherwise, visit the top, pop it, and remember it as the last node visited [S053]. That "last visited" marker is what stops you from re-entering the right subtree forever. A second common version runs a pre-order in the order root, right, left, and reverses the result [S053].

And for completeness: level order uses a queue instead of a stack, and its memory is the widest level [S053].

## Frame objects with a stage

Now the general recipe, which is our derivation from the source [S053]. Turn every recursive call into a frame object holding the arguments and a stage. The stage says where in the function body you are; it is the return point made explicit.

Pre-order needs no stage, because all of its work happens before the children. Post-order work does need a stage, because the parent must wait until both children are finished [S053].

The lesson shows this with subtree sums. Each frame holds a node index and a stage number. Stage zero means the children have not been started: set the stage to one and, if there is a left child, push a frame for it. That push is the "call" to the left subtree. Stage one means the left subtree is done: set the stage to two and push a frame for the right child. Stage two means both children are done: this is the "return". Add the node's value to the stored sums of its children, store the result, and pop the frame. On the lesson's eight-node tree the total comes out as four hundred.

There is one C++ hot spot in that program. The loop holds a reference to the frame at the back of the vector, and pushing onto a vector may reallocate it, which makes that reference dangle. So the code updates the stage first, and only then pushes. After a push, the reference is never used again.

## Limits

Three limits. First, not every recursion should become frame simulation. A memoised dynamic-programming recursion is usually much clearer rewritten as bottom-up tabulation, filling the table from the base cases, as in lesson seven [S053][S017]. Second, there are traversals that use constant extra space, using parent pointers or a technique called Morris threading; we only name them here [S053]. Third, the explicit stack does not improve the Big O. It moves the frames from the small call stack to the heap [S053].

## Worked problem one: all three traversals

The input is a binary tree stored in an arena, a vector of nodes where each child is an index and minus one means no child. The output is the pre-order, in-order and post-order lists of values, computed without recursion, plus a check that they match the recursive versions.

Understand. Can the tree be empty? Then return empty lists. Are values unique? It does not matter for traversal. May I use extra memory proportional to the height? Yes [S005][S013].

Examples. The tree has root fifty. Its left child is thirty, whose children are twenty and forty, and forty has a left child, thirty-five. The root's right child is seventy, which has only a right child, eighty, which has a left child, seventy-five. This tree is deliberately not perfect: it has a node with only a left child, one with only a right child, and a leaf on the deepest level, so it exercises every branch of the code. By hand, the pre-order is fifty, thirty, twenty, forty, thirty-five, seventy, eighty, seventy-five. The in-order is the values in ascending order, from twenty up to eighty. And the post-order is twenty, thirty-five, forty, thirty, seventy-five, eighty, seventy, fifty.

Design. The signals are "without recursion" in the statement, three visiting orders as the output, and a tree as the input. Candidate one: recursive DFS, three tiny functions. Candidate two: an explicit stack for each order. Candidate three: one generic loop with staged frames that emits the value at stage zero, one or two depending on the order. We reject the recursive version as the solution, because it violates the stated constraint and its depth is the height, which is n on a chain [S053]; but we keep it as the reference to compare against. The generic loop works, but it is heavier than three specialised loops for a first version.

Analyze. Each node is pushed and popped once per traversal, so linear time. The stack never holds more than the height plus one entries, which is the same as the recursive version's call stack [S053].

Implement. The program has the three recursive reference functions, and then the three iterative ones exactly as described: pre-order pushing right then left; in-order with the inner loop that pushes the left spine; and post-order with the "last visited" marker. It prints the three lists and then a line saying whether iterative equals recursive, which prints one, meaning true.

Test. Every push has a matching pop. The in-order loop condition covers two situations: a spine still to push, and ancestors still to visit. The weird-looking line is a "continue" in post-order, which skips the inspection of the stack top while we are still descending. The hot spots are the comparison against the last visited node, without which the loop re-enters the right subtree forever [S053], and the push order in pre-order. Special cases: an empty tree gives empty lists, and a single node gives the same one value in all three orders.

## Worked problem two: a tree two hundred thousand levels deep

The input is a degenerate tree with two hundred thousand nodes, each having only a right child, with values one to two hundred thousand. The output is the number of nodes and the sum of the values.

Understand. Can the sum overflow a 32-bit integer? Yes, it is about two times ten to the ten, so we use a 64-bit type. Is the shape known in advance? No, so the code must work for any shape [S005].

Examples. A small chain of four nodes, one to four, gives four nodes and a sum of ten. The real input has the same shape with n equal to two hundred thousand, so the sum is n times n plus one over two, which is twenty billion one hundred thousand. Edge inputs: an empty tree, one node, and a balanced tree, which must give the same kind of answer.

Design. The signals are "two hundred thousand deep" and "only a right child", so the depth equals n, and the sum overflows 32 bits. Candidate one is a recursive DFS sum. Candidate two is a DFS with an explicit stack. Candidate three is BFS with a queue. We reject the recursive sum: depth two hundred thousand means two hundred thousand frames on the call stack, which is a likely stack overflow [S017][S053]. The lesson shows it only as a fragment that is never run. BFS would also be safe. We choose the stack because the order does not matter and a stack keeps memory proportional to the height instead of the width of the tree [S053]; for this particular chain, both hold just one node at a time. And storing the nodes in an arena vector also avoids the recursive `unique_ptr` destruction we talked about earlier [S047].

Analyze. Linear time. In general the explicit stack holds at most the height plus one entries, but here at most one, because each node has a single child, and it lives on the heap anyway. The recursive version would need n frames [S053].

Implement. The function pushes the root onto a vector used as a stack, then repeatedly pops an index, counts the node, adds its value to the 64-bit sum, and pushes any children. The main program builds the chain, where each node's right child is the next index and the last node has none. It prints two hundred thousand nodes and the sum twenty billion one hundred thousand.

Test. Conceptually, no function calls itself, so depth no longer matters. The hot spots are the 64-bit sum, since a 32-bit integer overflows above about two point one billion, and the expression that gives the last node no child. Reserving the vector's capacity is an optimisation, not a correctness need. Special cases: an empty root gives zero and zero, and the four-node chain gives four and ten.

## Worked problem three: nested repeat strings

The input is a string of lowercase letters, digits and brackets, where a number followed by a bracketed part means "repeat that part this many times", and brackets can nest. The output is the expanded string.

Understand. Is the input always well-formed? Assume yes. Can a count have several digits? Yes. Can text follow a closing bracket? Yes [S005].

Examples. Take "two, open bracket, a b, three, open bracket, c, close, close, x". The inner part, three times c, gives c c c. Then a b followed by c c c gives a b c c c, and repeated twice that is a b c c c a b c c c. Finally an x is appended. A second example combines three z's with twice "y followed by one w", which gives z z z y w y w. Edge inputs: a string with no brackets, a two-digit count such as ten, and nesting three levels deep.

Design. The signals are the words "nest" and brackets, where the last opened bracket closes first, which is the classic stack shape [S012]. Candidate one is recursive descent: a function that decodes until it meets a closing bracket and then returns. Candidate two is an explicit stack of pairs, each holding the text built so far and the repeat count, which is our derivation from the stack uses in the source [S012]. Neither is wrong, and recursion is acceptable for shallow nesting. We pick the explicit stack because a hostile input with a hundred thousand nested brackets would make the recursive version as deep as the nesting, while the stack version is limited only by heap memory.

The outline: keep a current string for the current level and a count of the digits read so far. On an opening bracket, push the pair of current string and count, and start a fresh level with an empty string and a zero count. On a closing bracket, pop the saved prefix and count, and set the current string to the prefix followed by the current string repeated that many times. Digits extend the count, and letters extend the current string.

Analyze. Time is roughly proportional to the output length. Strictly, in this simple version each character can be copied once per nesting level, so it is the output length times the depth, which a rope or a reverse construction could improve. Extra space is one frame per nesting level plus the strings.

Implement and test. The program prints the two examples with their expansions. Each opening bracket pushes exactly one frame and each closing bracket pops one. The weird-looking detail is that after moving the current string into the stack, the code clears it, because a moved-from string is valid but its value is unspecified. The hot spots are multi-digit counts, built by multiplying by ten and adding the digit, and resetting the count at each opening bracket. Special cases: a string with no brackets comes back unchanged and never touches the stack, and one times w gives w.

## Common misconceptions

Five misconceptions to drop. "Push the left child first in iterative pre-order": the stack reverses the order, so push right, then left [S053]. "The iterative version uses asymptotically less memory": it still needs space proportional to the height; the frames just moved to the heap [S053]. "Post-order is as easy as pre-order": it needs a stage or a last-visited marker, or the loop re-enters the right subtree [S053]. "Convert every recursion by simulating frames": memoised dynamic programming is clearer as bottom-up tabulation [S053][S017]. And "a recursive destructor is always fine": a long `unique_ptr` chain is destroyed with one frame per node and can overflow the stack [S047].

## Recap

An explicit stack stores exactly what the call stack stored: the unfinished ancestors, with their arguments, locals and return point. Iterative pre-order pushes right then left, in-order walks the left spine, and post-order needs a last-visited marker or a reversed root-right-left pre-order. Frame objects with a stage turn any post-order recursion into a loop, as long as you never use a reference into the vector after pushing. Converting does not change the Big O, which is still proportional to the height, but it removes the small fixed limit of the call stack. And when the recursion is memoised dynamic programming, rewrite it as bottom-up tabulation instead.
