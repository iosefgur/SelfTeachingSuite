---
id: L15
title: "Combinations: backtracking or BFS?"
minutes: 18
sources: [S001, S005, S013, S017, S031, S046, S052, S056, S057, S059]
---
## Choosing how to enumerate

Welcome to the lecture on combinations. In lesson seven we learned the mechanics: subsets by deciding, for each element, to include it or exclude it; permutations by choosing an unused element, recursing, and then un-choosing it; and the library function `std::next_permutation`, which steps through orderings when you start from a sorted sequence [S017][S046]. Today the question is not how, but which. Principle three on our decision list says: all combinations, permutations or subsets point to backtracking, or to breadth-first search [S059]. The hard part is knowing which of those two, and when neither is right.

We solve problems with the six steps of our method, and we present each choice with a proposal card: signals, candidates, a rejected alternative, the algorithm, the complexity and the tests [S001][S005].

The lecture has four parts. First, the "all" signal and the size hint. Second, the backtracking skeleton. Third, pruning and duplicate handling. Fourth, backtracking versus breadth-first search, and the limits where dynamic programming takes over. Then three worked problems.

## The "all" signal and the size hint

The signal is an output that is a list, or a count, of arrangements: all subsets, every way to place something, all orderings. And it usually comes with a small n, somewhere around ten to twenty [S059][S052].

Think about what that output means. There are two to the n subsets, n factorial permutations, and "n choose k" combinations, and for each result you also pay to build or check it [S052]. So the size table we use in this course does the confirming for us. With n up to ten, n factorial is affordable. With n up to twenty, two to the n times n is affordable [S056]. With n equal to twenty, listing all subsets is about twenty million steps, which is fine [S056].

And the reverse is a useful warning. If n is a hundred thousand and the question seems to say "all", then "all" cannot be the real question. Re-read it.

## The skeleton

Backtracking builds a partial candidate one choice at a time and abandons it as soon as it is clear that it cannot be completed [S052]. The general shape is three moves. First, reject: if no extension of this partial candidate can ever be valid, return immediately, which prunes the whole subtree below it. Second, accept: if the candidate is a complete solution, output it. Third, for each child, meaning each way to extend the candidate by one more choice, call the procedure again [S052].

In C++, a child is usually made with three steps on shared state: choose, recurse, undo. You push a value onto the current vector, recurse, and then pop it back off. Or you mark an element as used, recurse, and unmark it [S052][S017]. The rule that matters is this: every change you make on the way down must be undone on the way back up. Otherwise later branches see a corrupted state and quietly produce wrong answers [S052].

## Pruning and duplicates

The cost of backtracking is the number of nodes visited times the work per node. A reject test that always says "keep going" turns backtracking back into brute force [S052]. So pruning is where the performance comes from, and the source gives four guidelines [S052].

Prune near the root. A cut at depth one removes a far bigger subtree than a cut near the leaves.

Choose the most constrained variable first, the one with the fewest options, so that dead ends show up early.

Reject only when you are certain. A wrong reject silently loses solutions, and no test output will shout at you.

And make sure the children reach every solution exactly once.

That last guideline needs care when the input has repeated values. If you have three identical weights, choosing "the first two" and "the last two" produce the same combination. The standard fix is to sort the input, and then, at one depth, skip a value that is equal to the one you just tried at the same depth. In code the condition reads: the index is past the start of this level, and the value equals the previous value [S052].

For permutations with repeats, there is also a library route. `std::next_permutation`, started from a sorted sequence, lists each distinct arrangement exactly once. The letters A, B, B, A give six distinct orderings, not twenty-four [S046].

## Backtracking or breadth-first search?

Both methods walk the same tree of partial states. They differ in the order of the walk and in memory [S052].

Depth-first backtracking keeps just one path in memory, so its memory is proportional to the depth [S052]. It finds some deep solution first, and it is the right tool to list or count all solutions.

Breadth-first search keeps a whole level of states in memory [S052][S013]. In exchange, the first solution it finds is the shallowest one [S031]. So it is the right tool for the fewest moves or steps.

So the rule of thumb is: "fewest presses" or "minimum number of moves", where every move costs the same, means breadth-first search. You treat states as vertices and moves as edges. The first time the search reaches a state, it has reached it along a path with the fewest edges, and an array of parents lets you rebuild that path [S031]. Listing all combinations by breadth-first search is legal, but it stores an entire level at once, which is exponential memory for no gain [S052].

## Limits: when to stop enumerating

There is a third answer, which is neither of the two. If the question is "how many ways" or "what is the best value", and the same sub-states keep recurring, then enumeration does exponential work that memoisation would avoid. That is dynamic programming, from lessons seven and eighteen [S052][S057].

Our decision test, derived from the comparison source, goes like this. If a local choice is provably safe, use greedy. If choices interact and the subproblems repeat, use dynamic programming. If you must list every solution, use backtracking [S057].

## Worked problem one: combinations hitting a target, with duplicates

A box holds weights two, five, two, one and two. Values may repeat. List every distinct multiset of weights that totals exactly five, using each physical weight at most once.

Understand. Is two, two, one the same as one, two, two? Yes, so we print each answer sorted. Are values positive? Yes, and that will let us prune. How many items? At most twenty. And we mark the detail that matters: the word "distinct". Three physical twos must not produce three copies of the same answer [S005].

Examples. Sorted, the weights are one, two, two, two, five. The distinct answers are one-two-two, and five on its own. If we picked by position instead, one-two-two could be formed from three different pairs of twos, giving four results in total. Edge inputs: a target of zero gives one empty answer; there may be no solution at all; all items may be equal.

Design. The signals are "list every combination" with n at most twenty, so enumeration is feasible, about a million subsets [S056]. Repeated values plus "distinct" means duplicate skipping. Candidate one is depth-first backtracking on the sorted items, with the same-depth duplicate skip. Candidate two is to generate all two to the n subsets by position and then deduplicate them with a set of sorted vectors [S059][S017]. We reject candidate two: it builds every positional copy first and needs memory for all results in order to deduplicate, which with many repeats is far more work [S052]. We also reject breadth-first search, because we need all answers, not the shallowest [S052].

The outline: sort; then a recursive procedure takes a start index and the remaining amount. If the remaining amount is zero, output the current choice. Otherwise loop from the start index. Skip a value equal to its predecessor at the same depth. If a value exceeds the remaining amount, stop the loop entirely, because the items are sorted and positive, so everything after it is too big as well. Otherwise choose it, recurse from the next index with less remaining, and undo.

Analyze. In the worst case the cost is two to the n times n, because there are up to two to the n subset nodes and copying an answer costs n. The recursion depth is n, plus the space for the output. In practice the early stop and the duplicate skip cut most of the tree [S052].

Implement. The program runs the search twice, once with the duplicate skip and once without. With the skip it prints one-two-two and five; without the skip it reports four results.

Test. The duplicate condition compares the index against the start of the current level, not against zero. That is crucial: it skips a repeat only among siblings, so one-two-two, where the two twos sit at different depths, is still found. The weird-looking line is the use of "break" rather than "continue", which is valid only because the items are sorted and positive. The hot spot is the pop that undoes the choice: it must run after every recursive call. Special case: a target of zero gives one empty answer.

## Worked problem two: the fewest button presses

A counter shows one. Button A doubles it; button B adds three. Values above fifty are not allowed, because the display overflows. What is the fewest number of presses to show twenty-five, and what is one such sequence?

Understand. Is twenty-five always reachable? We report minus one if not. If several sequences are equally short, which do we show? We explore button A before button B and keep the first discovery.

Examples. Work layer by layer. From one we reach two and four. From those, five, eight and seven. Then ten, sixteen, eleven and fourteen. Then a layer that includes twenty-two, among others. And from twenty-two, button B gives twenty-five. So five presses: one, four, eight, eleven, twenty-two, twenty-five. Edge inputs: a target equal to the start needs zero presses, and some targets are unreachable.

Design. The signals are "fewest presses", every press costs the same, and the state space is small, the values one to fifty. That is a shortest path in an implicit unweighted graph [S031]. Candidate one is breadth-first search over states, with a parent array. Candidate two is depth-first enumeration of press sequences, keeping the shortest one that hits twenty-five [S059]. We reject candidate two: the number of sequences grows like two to the depth, and depth-first search has no shortest-first guarantee, so it must explore every sequence up to the best depth, or use iterative deepening [S052][S031]. Breadth-first search visits each of at most fifty states once.

The outline: start a queue at one. A parent value of minus one marks a state as unvisited. Generate neighbours in a fixed order, doubling first, then adding three, and skip anything above fifty. Mark a state as visited when it is put in the queue, not when it is taken out. Stop when twenty-five is taken out, then walk the parents back to the start and reverse the path.

Analyze. With a limit of fifty, the search costs time and space proportional to fifty. The depth-first enumeration costs two to the depth of the answer, if it does not remember visited states.

Implement and test. One weird-looking line sets the parent of the start to the start itself, which marks it as visited without a separate array. The limit test must come before the parent array is indexed. The fixed neighbour order makes the printed path deterministic. Conceptually, breadth-first search takes states out in layers, so the first time twenty-five comes out of the queue, its depth is minimal [S031]. The program prints five presses and the path one, four, eight, eleven, twenty-two, twenty-five. A start equal to the target gives zero presses and a path of just one.

## Worked problem three: arrangements with no neighbouring consecutive numbers

List the orderings of one to n in which no two adjacent values differ by exactly one. For larger n, only count them.

Understand. n is at most ten for listing, and the list should be in lexicographic order.

Examples. For n equal to four there are twenty-four orderings, and checking by hand only two qualify: two, four, one, three; and three, one, four, two. For n equal to three there are none. Edge cases: n equal to one has a single ordering, and n equal to two or three have none.

Design. The signals are "all orderings" and a constraint between neighbours, with n at most ten, so even n factorial, about three point six million, is feasible [S056]. Candidate one is backtracking that rejects a value at the first bad neighbour. Candidate two runs `std::next_permutation` over all orderings and filters them afterwards [S046]. For larger n we reject candidate two: it builds every ordering in full before checking, whereas backtracking cuts a prefix such as one, two after only two choices, removing all its completions at once [S052]. For n equal to four both are fine, but the gap grows quickly with n.

The outline: keep a used flag per value. Place values left to right, trying candidates in increasing order of value, which gives lexicographic output. Reject a value whose distance from the last placed value is one. On return, undo both the flag and the placed value.

Analyze. The worst case is n factorial times n in time and linear space, and pruning makes the visited tree much smaller than n factorial in practice [S052].

Implement and test. The used flags are stored as a vector of plain bytes, not a vector of booleans, to avoid the proxy references of the boolean specialisation. Both changes, the flag and the pushed value, must be undone. The absolute-value function needs its header. The program prints the two orderings for n equal to four, a count of two, and a count of fourteen for n equal to five. Small checks: n equal to one gives one, and n equal to three gives zero.

## Common misconceptions

Five misconceptions to leave behind. "Backtracking is useless because it is exponential": with small n and pruning near the root, it is often the intended solution [S052][S056]. "Forgetting to undo is harmless": state changed on the way down must be restored, or later branches are wrong [S052]. "Breadth-first search is fine for listing all combinations": it stores a whole level of partial states, while depth-first search needs only the depth [S052]. "Count the ways, so enumerate them": if sub-states repeat, memoise instead [S052][S057]. And "`next_permutation` from any start lists all permutations": only from a sorted start; otherwise it visits only the later ones [S046].

## Recap

When the output is all arrangements and n is small, around twenty or less, backtracking is the tool, and you check its cost of two to the n or n factorial against the size table. Its skeleton is reject, accept, and then children made by choose, recurse and undo. Prune near the root, reject only when certain, and for distinct results sort the input and skip equal values at the same depth. When the question asks for the fewest steps with equal-cost moves, use breadth-first search over states, with parents recorded at first discovery. And when the question asks how many ways or what is best, and sub-states repeat, switch to dynamic programming.
