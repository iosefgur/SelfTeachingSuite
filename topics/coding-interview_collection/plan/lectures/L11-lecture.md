---
id: L11
title: "Signals, constraints & the decision table"
minutes: 18
sources: [S001, S002, S005, S010, S011, S012, S013, S017, S018, S031, S032, S033, S035, S036, S037, S039, S041, S050, S051, S052, S053, S054, S055, S056, S057, S058, S059]
---
## From techniques to choices

Welcome to the first lecture of the extension. Everything from the core course is assumed: two pointers, heaps, graphs, backtracking, dynamic programming, binary search. Those lessons taught you the techniques. From today on, the lessons teach which technique to pick, and why the others lose.

We have five parts. Why the choice comes before the code. The decision table that maps signals in a problem statement to method sets. How the size of the input decides which complexities can pass. Where each rule misleads. And how to state your choice in a short proposal. Three worked problems show the whole process.

## Why choose before coding

Step three of our method, break down and design, is where the algorithm is chosen. CTCI gives two tools for it. BUD: look for bottlenecks, unnecessary work and duplicated work. And the data-structure brainstorm: run through the structures you know and ask which one fits [S005]. The six-step method deliberately puts this choice before implementation, because a wrong method discovered while coding costs the whole interview slot [S001]. Pólya asked the same question in general form: do you know a related problem? Look at the unknown, and recall a problem with the same unknown [S041]. And interviewers judge how you reached the answer as well as the answer itself, so a choice that you stated and compared earns credit even before any code exists [S002].

The extension makes the brainstorm systematic. Read the statement for signals. Look the signals up in a table. Write down two candidates. Reject one of them with a reason.

## The decision table

The course uses ten decision principles, recorded in a catalogue of practice problems [S059]. Each principle gives a method set, not an algorithm; the design work of steps three and four still has to be done [S005]. Since you are listening rather than reading, we will go through them in pairs.

Principle one, P1, is the K signal: only K items, the K-th item, the closest K, or a stream. The method set is a heap of size K, `nth_element`, `partial_sort`, or a plain sort [S050, S018]. The heap costs n log k; selection is linear on average [S050]. The counter-signal is input that is already sorted, where a binary-search window does better [S050, S051]. Principle two, P2, is sorted input, or a yes-or-no property that is monotone in a number. The method set is predicate binary search, binary search on the answer, or two pointers, at logarithmic cost per query or linear for two pointers [S051, S033]. It fails when the original indices are needed, or when the check is not monotone [S051].

P3 is "list or count all arrangements" with n around ten to twenty. The tools are backtracking with pruning and bitmask enumeration, at 2 to the n or n factorial times the work per item [S052, S017]. If only the best value or the count is needed and states repeat, move to dynamic programming. P4 is a grid, a network, a tree, "fewest steps" or "connected": breadth-first or depth-first search, and Dijkstra when edges have weights [S013, S031]. Breadth-first search is linear in vertices plus edges, and it is wrong as soon as edge weights differ [S031].

P5 is deep recursion, or "no recursion allowed": use an explicit stack and iterative traversals, at the same cost as the recursion [S053, S012]. If the depth is small and clear, keep the recursion. P6 is a double loop over pairs, "duplicate", or "pair with a given sum or difference": a hash map or set, expected linear, or sort first, n log n [S039, S037]. When keys need order or worst-case bounds, sort or use an ordered map.

P7 is "maximum", "minimum" or "number of ways" with choices that interact: dynamic programming, costing the number of states times the cost of a transition [S057, S036]. The counter-signals are a locally best choice that is provably safe, which means greedy, and shortest paths, which mean breadth-first search or Dijkstra [S057]. P8 is common substrings or prefixes: a hash map of substrings, or a trie, linear in the total length [S054, S010]; for whole-word lookups a plain hash set suffices [S054].

P9 is many words, prefix search or autocomplete: a trie, linear in the word length per operation [S054, S013], with a hash set instead when no prefix queries exist [S054]. And P10 is a linked list, or a sequence where the next value is a function of the current one, with constant extra space: Floyd's fast and slow pointers, in time proportional to the tail length plus the cycle length and constant space [S055, S011]. If extra memory is allowed and simpler, a visited set will do.

Some patterns outside the ten are used in this course too: prefix sums for repeated range sums and topological order for dependencies [S058], the monotonic stack for "next greater" questions [S032], and sort plus greedy for interval selection [S035]. And one problem often fits several rows; the catalogue itself lists problems under more than one principle [S059]. That is why you always name two candidates.

## Constraints decide complexity

A modern judge runs roughly ten to the eight simple operations per second, a little more with good constants [S056]. The USACO guide turns the size of the input into the largest complexity class that still fits [S056]. For n up to ten, factorial time fits. Up to twenty, 2 to the n times n. Up to four hundred, cubic. Up to seven and a half thousand, quadratic. Up to half a million, n log n. Up to five million, linear. And for numbers as large as ten to the eighteen, only logarithmic or constant time [S056]. For instance, with n up to four hundred, a cubic algorithm does about sixty-four million steps, which fits.

As our own derivation from that table, here is how sizes map to principles [S056]. If n is at most twenty, think enumeration or backtracking, P3. If n is up to a few thousand, a quadratic dynamic program is fine, P7. If n is around a hundred thousand, you need n log n: sorting, a heap, binary search or hashing, which are P1, P2 and P6. And "constant extra space" points to two pointers or Floyd, P2 and P10.

Two traps. First, ordered containers and heaps hide a log factor: each operation on a map or a priority queue is logarithmic, not constant [S056]. Second, interview statements often omit n. Then ask, or state your assumption out loud: "I'll assume up to a hundred thousand items, so quadratic is out." [S056, S001]

## When a rule misleads

Every row of the table is a heuristic, and each has a classic failure.

"Maximum or minimum means DP" fails for picking the most non-overlapping meetings, which a greedy rule, earliest finish, solves [S035]. Unweighted shortest paths are breadth-first search and weighted ones Dijkstra [S057, S031]. Dynamic programming is needed only when choices interact and subproblems repeat [S057]. "Sorted means binary search" fails when the original indices must be reported, because sorting loses them unless you carry them along, while a hash map keeps positions in one pass [S051]. In the other direction, a peak can be found by binary search in an unsorted array, and a check that is not monotone breaks binary search even on sorted data [S051]. "K means heap" fails on sorted input, where the K values closest to x form a window that `lower_bound` finds more cheaply than any heap [S050]. And "small n means brute force is intended" is wrong too: a small limit does not prove that a slow solution is the expected one [S056].

A classic counterexample for the greedy trap: coins of value one, five and eight, and an amount of ten. Taking the largest coin first gives eight, one and one, three coins, while five and five is two. Dynamic programming is always correct here, because the problem has optimal substructure and overlapping subproblems, and greedy is safe only when a locally best choice is provably safe [S057].

## The proposal card

The proposal card has six lines: signals, candidates, the rejected alternative, the algorithm, the complexity, and tests. It is steps one to four of the method compressed so you can say it in two minutes [S001, S005]. Say it aloud before coding. The interviewer can correct a wrong direction early, and the thinking is what they grade [S002]. A card that names a rejected method with a concrete reason, such as a constraint, a counterexample, memory, or a broken precondition, shows that the choice was a decision, not a guess.

## Worked problem one: one array, three questions

Take one unsorted array: nine, four, seven, one, eight, two, six. Three questions about it. A: the three largest values, largest first. B: is there a pair summing to ten? Report the first pair that is completed while scanning from left to right. C: the largest total of values with no two taken from adjacent positions. The signals differ. "Three largest" is the K signal, P1. "Pair summing to", with unsorted data and "first pair completed while scanning", says that order and positions matter, P6. "Largest total" with a constraint between neighbouring choices says that choices interact, P7 [S059].

By hand: A is nine, eight, seven. For B, scan: nine, then four, which would need six, no; seven would need three, no; one needs nine, yes, so the pair is nine and one. For C, taking positions zero, two, four and six gives nine plus seven plus eight plus six, thirty.

Now the candidates. For A, a full sort versus a min-heap of size three. Both are fine for seven numbers; on a stream, the sort is rejected because it needs all the data in memory, while the heap keeps three items [S050]. For B, a hash set of values seen so far, expected linear [S039], versus sorting with two pointers. Sorting is rejected: it destroys the scan order that defines "first pair completed", and it costs n log n [S051]. For C, a dynamic program over prefixes, where the best for a prefix is the larger of the best without the last element, and the best two elements back plus the last element. Versus a greedy rule: take the largest available value, then block its neighbours. Greedy is rejected with a counterexample: on five, six, five it takes six and blocks both fives, for a total of six, while five plus five is ten. Choices interact and prefix subproblems repeat, which is exactly when dynamic programming is needed [S057].

The implementation of A keeps a min-heap and pops whenever it holds more than three values; at the end it pops the survivors from smallest to largest and fills the output from the back. B keeps an unordered set and, for each value, checks whether ten minus the value was already seen before inserting it, so a value never pairs with itself. C keeps two rolling 64-bit values. The program prints nine eight seven, the pair nine and one, and thirty, and its assertions confirm that greedy gives six on the counterexample while the DP gives ten.

## Worked problem two: constraint first

Split a list of task durations into two groups, every task in exactly one group, so that the difference between the group totals is as small as possible. Here the constraint decides the method, so ask for it. In version A, n is at most twenty and durations go up to a billion. In version B, n is up to a thousand, but every duration is at most a hundred [S059, S056].

For version A, enumerate all 2 to the n subsets: 2 to the twenty times twenty is about twenty million steps, feasible by the table [S056]. For version B, use a subset-sum DP over reachable totals. The total is at most a hundred thousand, so the table costs at most a thousand times a hundred thousand, ten to the eight simple steps, which is feasible [S036, S056]. Each method is rejected for the other version: enumeration of 2 to the thousand subsets for B is hopeless, and a table of totals up to twenty billion does not fit for A [S056]. Same question, different constraint, different method. In both, for any group total s, the difference is the absolute value of the total minus twice s, and you minimize that.

For example, three, one, four, two, two has total twelve and can be split six and six, difference zero. Seven, three, two, nine has an odd total, twenty-one, so the best is ten against eleven, difference one. The program runs both methods on both inputs and they agree, which is a built-in cross-check. In the DP, the inner loop over totals runs backwards so that one task is not added twice.

## Worked problem three: maximum without DP

One meeting room, and meetings as half-open intervals, so a meeting ending at three and one starting at three do not clash. Host as many meetings as possible. The input has nine meetings, including a long one from zero to twenty. "As many as possible" suggests dynamic programming, but the objects are intervals and each choice only blocks the overlapping ones: the interval scheduling pattern [S035, S057].

The candidates are a DP over subsets or over sorted intervals, which works but is heavier than needed, and greedy: sort by end time, and take every meeting that starts at or after the end of the last one taken [S035]. Earliest start is rejected: the long meeting starts first and blocks all others, giving one meeting. A plausible greedy rule can be wrong, so the safe rule needs a proof [S057]. The proof is an exchange argument. Suppose an optimal schedule differs from the greedy one at its first meeting. The greedy meeting ends no later, so swapping it in keeps every later meeting compatible and the count unchanged; repeat for each position [S057].

The program prints five for earliest end, one for earliest start, and five for a brute force over all 2 to the nine subsets, which serves as the checker. The comparison "start at or after the free time", not strictly after, is what makes touching meetings compatible.

## Recap

Choose before coding: read the signals, look them up in the table, name two candidates and reject one with a reason [S005, S001, S041]. The decision table maps signals to the method sets P1 to P10, plus prefix sums, topological order, the monotonic stack and sort-plus-greedy [S059, S058, S032, S035]. The size of n decides what can pass, at about ten to the eight operations per second, so ask for n when it is missing [S056]. Every rule has a known failure: greedy and graph algorithms for some optimization problems, indices and non-monotone checks for sorted input, and sorted input for the K signal [S057, S051, S050]. And the proposal card condenses steps one to four, so say it aloud before you write code [S001, S002].
