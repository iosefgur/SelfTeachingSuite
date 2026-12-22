---
id: L07
title: "Recursion, backtracking & dynamic programming"
minutes: 24
sources: [S001, S004, S005, S017, S035, S036, S046]
---
## Why this lesson matters

Welcome to the lecture on recursion, backtracking and dynamic programming. These three ideas belong together. Backtracking is recursion over choices. Dynamic programming is recursion that has learned to remember. If you can draw a call tree, you can reason about all three, and that is the skill this lecture builds.

We will move in four parts. First, how to recognise a recursive problem and how to write backtracking with a clean undo step. Second, how to cost a recursion, both in time and in stack space. Third, the road from plain recursion to memoization, then to a bottom-up table, then to a few rolling variables. And fourth, a recipe for two-dimensional tables, with edit distance, longest common subsequence and the knapsack problem as examples. Along the way we will walk through three worked problems, each one through the six steps of our method: understand, examples, break down and design, analyze, implement, and test [S001, S005].

## Recognising recursion and writing backtracking

Some phrases in a problem statement hint at recursion. "Compute the nth something", "list the first n", or "compute all" are the classic ones. CTCI's experience is that this instinct is right about half the time, so use it, but stay open to other approaches [S017].

There are three ways to build a solution out of subproblems [S017]. The first is bottom-up: solve the simplest case, then extend it from one element to two, then to three, and so on. CTCI calls this technique base case and build [S005]. The second is top-down: split case n into smaller subproblems, and watch out for overlap between them. The third is half-and-half: split the data in two, as binary search and merge sort do [S017].

Backtracking is a depth-first search over choices. It has a rhythm of three beats. Choose: change some shared state, for example push an element onto the current partial answer. Recurse: explore everything that follows from that choice. Undo: reverse the change, so that the next branch starts from a clean state [S017]. The alternative to undoing is to pass a fresh copy of the state into every call, which is simpler but costs more memory. Forgetting the undo is one of the classic bugs [S017].

Here is what that bug looks like in practice. Imagine a permutation generator with two pieces of shared state: a string holding the current arrangement, and an array of flags saying which letters are already used. For each unused letter, it marks the letter as used, appends it, recurses, and then removes the letter from the string. But it never clears the used flag. On the input a, b, c it prints only a, b, c. Why? After the first full path, all three flags are set, so every later branch finds nothing left to choose. The string was restored, but the flags were not. The rule is simple: undo every change to shared state, as a mirror image of the choose step [S017].

## The cost of a recursion

How expensive is a recursive function? Draw its call tree. If each call makes b further calls and the recursion goes d levels deep, the tree has about b to the power d nodes. So the time is big O of branches to the power of depth [S004]. A function that calls itself twice on n minus one is therefore O of 2 to the n, not O of n squared. Three calls on n minus one give 3 to the n, and the base of the exponent matters: 3 to the n is not the same class as 2 to the n [S004].

Space is a different story. Only one path from the root to a leaf is on the stack at any moment. So the stack space is O of the depth, even when the tree is enormous [S004].

Problems whose answer is a big list inherit the size of that list. Listing all subsets costs O of n times 2 to the n, because there are 2 to the n subsets of up to n elements each [S017]. Listing all permutations makes at most n times n factorial calls with O of n work each, so n squared times n factorial is an upper bound [S004].

For a C++ programmer, depth is a real concern. A recursion n levels deep needs at least O of n stack, and C++ does not guarantee tail-call elimination. A deep recursion can overflow the stack, while an iterative, bottom-up version cannot [S017, S004].

The standard library offers a shortcut for permutations. The function `std::next_permutation` rearranges a range into the next permutation in lexicographic order and returns true. When it is already on the last one, the descending order, it wraps around to the ascending order and returns false [S046]. To visit every permutation, sort first, then loop with a do-while around it. If you start on unsorted input, you only see the permutations that come after the starting one. For example, starting from b, c, a, you would print only b c a, c a b and c b a, and then the loop ends. A pleasant bonus: with repeated letters, each distinct arrangement appears exactly once [S046].

## Worked problem one: subsets and distinct permutations

Our first worked problem has two parts. Part one: given a list of distinct integers, list every subset. Part two: given a string that may repeat letters, list every distinct rearrangement. In step one we ask clarifying questions. Does the output order matter? We fix one: exclude-first for subsets, lexicographic for permutations. Is the empty subset included? Yes. Can n be zero [S005]?

In step two we build examples. The set one, two, three has 2 cubed, which is eight, subsets. The string a, a, b has three factorial divided by two factorial, which is three, distinct arrangements: a a b, a b a and b a a. Not six, because duplicates must not appear. Edge inputs are the empty set, which has exactly one subset, the empty one, and a string of identical letters, which has one arrangement.

Step three is design. The brute force for subsets enumerates all 2 to the n bit masks and maps the set bits to elements [S017]. The brute force for permutations generates all n factorial orders and removes duplicates with a set, which is wasteful when many letters repeat [S017]. The better idea for subsets is base case and build: the subsets of one through n are the subsets of two through n, each taken once without the first element and once with it [S005, S017]. That is a binary choice per element, which we write as backtracking. Exclude the element and recurse. Then push it, recurse, and pop it. For distinct permutations, `std::next_permutation` on sorted input steps through each distinct arrangement exactly once [S046]. The best conceivable runtime is bounded by the output itself: 2 to the n subsets of up to n elements, so O of n times 2 to the n cannot be beaten.

In step four, subsets cost O of n times 2 to the n time and O of n recursion depth plus the output [S017, S004]. Permutations cost O of n times n factorial time and O of n extra space; the brute force with a deduplicating set has the same time but needs O of n times n factorial memory for the set [S004, S046].

The implementation keeps one shared vector called `current`. The recursive function receives the index of the element being decided. When the index reaches the end, every element has been decided, so it copies `current` into the output. Otherwise it first recurses without the element, then pushes the element, recurses again, and pops it. The permutation function takes the string by value, sorts it, and then collects each arrangement in a do-while loop driven by `next_permutation`. The program prints the eight subsets in exclude-first order, starting with the empty one and ending with one, two, three, and then the three arrangements a a b, a b a and b a a.

In step six we test. Each level decides exactly one element, and the pop mirrors the push. The hot spots are the base-case comparison and the sort before `next_permutation`: without the sort, starting from a b a, only a b a and b a a would be printed [S046].

## From recursion to dynamic programming

CTCI's one-line definition is worth quoting: dynamic programming is "mostly just a matter of taking a recursive algorithm and finding the overlapping subproblems (that is, the repeated calls)" [S017]. The workflow has four steps [S017]. One: write the plain recursion and draw its call tree. Two: if the same calls recur, cache the results by their arguments. That is memoization, the top-down form. Three: optionally fill the same table bottom-up, starting from the base cases. That is tabulation. Four: if each entry depends only on the last few entries, keep only those. That is space reduction.

Fibonacci is the textbook walk through these four steps. Plain recursion is O of 2 to the n, or more tightly about 1.6 to the n. With a memo, the tree collapses to a spine of roughly 2n calls, so it becomes O of n. Bottom-up, it is O of n time and O of n space. With two rolling variables, it is O of n time and O of 1 space [S017, S004].

A note on words. CTCI calls both memoization and tabulation "dynamic programming", while many textbooks reserve that name for the bottom-up form [S017]. Do not let this confuse you: they are two implementations of one idea, not two different algorithms.

When does a cache actually help? Only when the same calls with the same arguments recur in different branches, that is, when subproblems overlap. If every call is new, the cache only costs memory [S017].

Some C++ advice from the same chapter [S017]. Use a vector of `long long` for a dense memo and an unordered map for sparse or compound keys. Counts grow fast: CTCI's stair-counting problem overflows a 32-bit int at about n equals 37, so use 64-bit integers or modular arithmetic. And read and write the cache with the same key, so the two cannot drift apart.

## Worked problem two: fewest coins

Here is a problem where the obvious greedy answer is wrong. You have coin denominations, with an unlimited supply of each, and an amount. Return the smallest number of coins that sum exactly to the amount, or minus one if it is impossible. Clarifying questions: are the denominations positive and distinct? Is a coin of value one guaranteed? No, so minus one is possible. What about amount zero? The answer is zero. What are the size limits [S005]?

For examples, take coins one, four and six, and amount eight. By hand, four plus four is two coins. For the edge cases, amount zero gives zero, and coins five and ten with amount three give minus one.

In step three we apply a CTCI technique: solve it incorrectly, then fix it [S005]. Greedy takes the largest coin that fits: six, then one, then one, three coins. But four plus four is only two. So greedy is wrong for arbitrary coin sets. The brute-force recursion says: the best for amount a is one plus the minimum, over all coins not larger than a, of the best for a minus that coin. That recursion re-solves the same amounts again and again, which makes it exponential. But notice that the subproblems overlap. The best for four is needed both when we subtract four from eight and along several other paths. So we cache, which is memoization, and then fill the table bottom-up from zero [S017]. The memoized version marks uncomputed entries with a sentinel and writes the result into the same slot it reads from [S017].

In step four, with a for the amount and k for the number of coin types, both the memo and the bottom-up version take O of a times k time and O of a space. The memoized version also uses up to a levels of stack, since a coin of one recurses a times, and the bottom-up loop avoids that [S017].

The bottom-up implementation creates a vector of size amount plus one, filled with an "impossible" marker equal to the maximum int, and sets the entry for zero to zero. For each amount from one upwards, it tries every coin that fits; if the smaller amount is reachable, it takes the minimum of the current best and that entry plus one. At the end, it returns minus one if the target is still impossible. Two details deserve attention. First, the code checks that the smaller entry is not the impossible marker before adding one, because adding one to the maximum int is signed overflow, which is undefined behaviour. Second, the table has amount plus one entries, which is CTCI's classic n versus n plus one off-by-one [S017]. The program prints three for greedy, two for the table, zero for amount zero, and minus one for the impossible case.

## The two-dimensional DP recipe

For problems on two sequences, or with a capacity, write the DP down in six parts [S036]. State: what the cell at row i, column j means. Recurrence: how a cell is computed from others. Base cases. Fill order: every cell's dependencies must be filled before it. Space reduction. And traceback: walking back through the table to rebuild an optimal solution, not only its value.

Our first example is edit distance, also called Levenshtein distance: the minimum number of single-character inserts, deletes and substitutions that turn string a into string b. The cell at i, j holds the distance between the first i characters of a and the first j characters of b. Row zero and column zero are base cases: turning i characters into nothing takes i deletions, and turning nothing into j characters takes j insertions. Every other cell is the minimum of three options: the cell above plus one, for a deletion; the cell to the left plus one, for an insertion; and the diagonal cell plus zero if the two current characters match, or plus one if they do not. This is the Wagner–Fischer table, with time and space proportional to m times n. You can cut the space to two rows, but then you can no longer trace back the actual edit script [S036].

Our second example is the longest common subsequence. A subsequence keeps the order of the characters but, unlike a substring, need not be contiguous [S036]. If the last characters match, the cell is the diagonal plus one; otherwise it is the larger of the cell above and the cell to the left. That is again O of m times n. The traceback starts at the bottom-right corner, moves diagonally on a match and otherwise toward the larger neighbour [S036].

The third example is the zero-one knapsack. Each item can be taken once. The best value with the first i items and capacity w equals the best without item i, if item i is too heavy; otherwise it is the larger of leaving it out and taking it, which adds its value to the best for the remaining capacity. With zero items, the value is zero. The running time is O of n times W, which looks polynomial but is not. It is pseudo-polynomial: W is written with only about log W bits, so the running time is exponential in the length of the input [S036]. The decision version of the problem remains weakly NP-complete [S036]. Two rows bring the memory down to O of W [S036]. As a derivation of our own, which is not tested, a single array also works if you iterate the capacity downward for each item, so that each item is used at most once.

Finally, a one-dimensional relative: weighted interval scheduling. Sort the intervals by finish time; the best value up to interval i is the larger of skipping it, or taking its weight plus the best up to the last interval compatible with it. The greedy rule that works for the unweighted version fails once intervals have weights [S035].

## Worked problem three: edit distance and LCS

Let us make this concrete. Take the strings "monday" and "money". We want the edit distance with unit costs, and the longest common subsequence. Clarifying questions: is the comparison case-sensitive? Yes. Are all costs one? Yes. If several longest subsequences exist, which one should we return? Any; our test pair has a unique one, so the output is deterministic [S036].

By hand: substitute the d with an e, and delete the a. That is two edits. The longest common subsequence is m, o, n, y, of length four. The letter e does not occur in "monday", so no other subsequence of length four exists. Edge inputs: if one string is empty, the distance is the other's length and the subsequence is empty; identical strings give distance zero and the whole string.

The brute force compares the last characters and branches three ways, which is about 3 to the power m plus n calls. But each call is fully determined by the pair of prefix lengths, so there are only m plus one times n plus one distinct subproblems. We tabulate them with the recipe [S036, S017]. The table approach is O of m times n, the standard result for this problem [S036].

The implementation builds a table of m plus one rows and n plus one columns, fills row zero and column zero with their base values, and then fills the rest row by row, left to right, each cell from its upper, left and upper-left neighbours. A second version keeps only two rows, a previous and a current one, and swaps them after each row, which costs constant time. The LCS function fills its own table with zeros on the borders and then walks back from the bottom-right corner, collecting matching characters, and finally reverses them. The program prints an edit distance of two, the subsequence m o n y with length four, and two again for the two-row version.

When testing, notice that table index i means "the first i characters", so the character itself is at position i minus one. And watch the traceback loop: it counts down with unsigned counters but stops while both are still above zero, so it never wraps around below zero, which is the classic unsigned loop trap [S005]. A small refactor would remove duplication: both edit-distance functions share the same cell formula, so a tiny helper could hold it [S001].

## Misconceptions to avoid

Let us close with the traps this lesson is designed to catch. Naive recursive Fibonacci is not O of n squared; it has two branches and depth n, so it is exponential. Draw the tree [S004, S017]. Memoization and DP are not different algorithms; they are top-down and bottom-up versions of the same idea [S017]. Greedy coin change is not always optimal; with coins one, four and six, amount eight needs two coins, not three [S005]. The knapsack table is pseudo-polynomial, not polynomial [S036]. A subsequence is not a substring [S036]. The two-row edit-distance table gives the distance but not the edit script [S036]. `next_permutation` on unsorted input does not list every permutation [S046]. And deep recursion is not free in C++: each level costs stack, so prefer a bottom-up loop when the depth can be large [S017].

## Recap

Recursion builds answers from subproblems, bottom-up, top-down or half-and-half, and backtracking is the rhythm of choose, recurse, undo [S017, S005]. A recursion costs about branches to the power of depth in time but only its depth in stack space [S004]. Dynamic programming is recursion plus a cache for overlapping subproblems, which you can then turn into a bottom-up table and shrink to a few rolling values [S017]. For two-dimensional problems, name the state, recurrence, base cases, fill order, space reduction and traceback, and remember that edit distance and LCS are O of m times n [S036]. Finally, sort before `next_permutation`, and treat the O of n W knapsack as pseudo-polynomial [S046, S036].
