---
id: L10
title: "DP or greedy?"
minutes: 18
sources: [S013, S014, S015, S016, S031]
---
## The best one, or how many

Welcome to lesson ten. In lesson nine you listed all solutions of a problem. Today the task asks only for the best solution, or for the number of solutions. Then you often do not need the whole list, and two families of methods take over: dynamic programming and greedy algorithms. Both answer "best" questions, and the hard part is choosing between them. Many learners decide by a single word: they see "minimum" or "maximum" and write a table. That is not a rule. By the end of this lecture you will have a real test, made of a proof, a counter-example and a question about repetition.

There are four parts. First, when dynamic programming works, and a five-line recipe. Second, two-dimensional tables. Third, greedy algorithms and how to prove them. And fourth, a trap where a natural greedy rule fails.

## When dynamic programming works

Dynamic programming, DP for short, solves small versions of the task first, stores their answers, and builds the big answer from them. It needs two properties [S013].

The first is optimal substructure: the best answer to the big task is made from best answers to smaller tasks. The second is overlapping subproblems: the same small tasks appear again and again. Without this overlap, storing the answers saves nothing.

Here is the payoff. A plain recursion repeats the small tasks over and over, and can cost O(two to the N). Storing each answer once can bring this down to O(N) [S016].

Before you write any code, write five lines. Line one, the state: what does `best` of i mean, in one full sentence? Line two, the transition: which smaller states lead to `best` of i? Line three, the base case: which state is known without any work? Line four, the order: are the smaller states ready when I need them? Line five, the answer: which cell holds the final result? In this course we use the pull form: we compute the current state from earlier ones [S016].

Two more details. The first is infinity. When the task asks for a minimum, fill the table with infinity first, because at the start no way is known yet [S016]. Never use the largest `int` for this. Adding one to it is signed overflow, which is undefined behaviour [S016][S031]. Take a number that is larger than every real answer, but still small enough that you can add to it.

The second detail is counting. If the task asks "how many ways", replace the minimum or maximum by a sum. The reason is that the last step splits all ways into separate groups, and no way belongs to two groups. A classic example: you climb stairs with steps of one or two. Every way to reach stair i ends either with a one-step or with a two-step. So the number of ways to reach stair i is the number of ways to reach stair i minus one, plus the number of ways to reach stair i minus two.

## House Robber: a one-dimensional table

The first worked example is LeetCode 198, House Robber. In our words: a row of houses holds some money each. You may empty any houses you like, but never two that stand side by side. Return the largest total. Our version has up to a thousand houses, each with zero to a thousand.

Let us run the five steps. Scale: trying "take or skip" for each house is two to the N, impossible for a thousand houses. Given: nothing is sorted, and sorting would destroy the neighbours. Contradiction: the recursion asks "what is the best for the first i houses?" many times, so a table is the mediator. Structure: a choice per house that depends only on shorter prefixes, so a one-dimensional DP. Check: the total is at most a million, so `int` is fine, no houses gives zero, and one house gives its amount.

Now the five lines. State: `best` of i is the largest total from the first i houses. Transition: either skip house i, and keep `best` of i minus one, or take it, and add its amount to `best` of i minus two, because its neighbour must be skipped. Base: `best` of zero is zero, and `best` of one is the amount of the first house. Order: i upwards. Answer: `best` of N.

For the street four, nine, six, one, eight, let us fill the table by ear. `best` of zero is zero, and `best` of one is four. For two houses, skip the nine and keep four, or take the nine on top of zero: nine wins. For three houses, skip the six and keep nine, or take six on top of four, which is ten: ten wins. For four houses, skip the one and keep ten, or take one on top of nine, which is also ten: ten. For five houses, skip the eight and keep ten, or take eight on top of ten: eighteen. So the table reads zero, four, nine, ten, ten, eighteen. The answer is eighteen: four plus six plus eight. Since each cell needs only the two cells before it, the program also has a version with two variables instead of a whole table, which uses constant memory and gives the same eighteen.

This example also kills two tempting shortcuts. "Take the largest amount first" picks nine, which blocks four and six, then picks eight: seventeen, less than eighteen. And "take all even positions or all odd positions" fails on the street five, one, one, five. The best answer is ten, the two fives, and that skips two houses in a row.

## Two-dimensional tables

Some tasks need two numbers to describe a state.

The first shape is two words. Use one index for each word: `best` of i and j is the answer for the first i letters of word A and the first j letters of word B. For the longest common subsequence, LCS for short, there are three rules [S015]. An empty prefix gives zero. If the last letters are equal, the cell is one plus the cell diagonally before it, with both prefixes one letter shorter. If the last letters are different, the cell is the larger of two neighbours: drop the last letter of A, or drop the last letter of B. The cost is O(N times M) [S015].

Be clear about the words. A subsequence keeps the order of the letters but may skip letters. A substring may not skip anything [S015].

The worked example is LeetCode 1143, Longest Common Subsequence. In our words: given two words, find the length of the longest letter sequence that appears in both in the same order, where letters in between may be skipped. Our version has words of up to a thousand letters. Scale: N times M is a million steps, which fits, while all two to the N subsequences do not. Given: counting letters is not enough, because the order matters. Contradiction: brute force compares the same pair of prefixes again and again, so a table is the mediator. Structure: a state is a pair of prefixes, so a two-dimensional DP. Check: an empty word gives zero, and the words are passed by const reference.

The lesson runs it on the words "MARKET" and "MAKER". Follow one row by ear: the row for the first two letters, "MA", against the prefixes of "MAKER". Against nothing it is zero. Against "M", the M matches, so one. Against "MA", the A matches the A, so one plus the diagonal cell, two. Against "MAK", "MAKE" and "MAKER", no new match helps, so the row stays at two. The program fills the full table, with an extra row and column of zeros for the empty prefixes, so that the index i minus one is never negative. The bottom right cell holds four, and the common subsequence is "MAKE". By contrast, the longest common substring has only two letters, "MA" or "KE". If you only need the length, the lesson's optional program shows that the previous row is enough, so two rows replace the whole table [S015].

The same table shape also answers "how far apart are two words?", the edit distance [S015]. Defining its state and transition is an exercise for the questions.

The second two-dimensional shape is the zero-one knapsack. There are items, each with a weight and a value, and a bag with capacity W. Each item can be used at most once. Let `best` of i and w be the best value you can get from the first i items with capacity w [S015]. If item i is too heavy for w, the cell equals the cell above it, without that item. Otherwise it is the larger of two options: leave the item out, or take it, adding its value to the best value for the first i minus one items with capacity w minus its weight. The cost is O(N times W) [S015].

Each row needs only the row before it, so one row is enough. But then you must go through the capacities downwards, from W down to the item's weight [S015]. Why? Ask which cells still hold the values from before this item was considered at the moment you read them, and what would change if you visited the capacities in the other direction. So the direction is not a detail; it is what makes "each item at most once" true [S015].

## Greedy: one choice, no table

A greedy algorithm takes the choice that looks best right now and never changes it. It is short and fast, but it needs a proof [S013]. Examples can only break a greedy rule; they can never prove it [S013].

The usual proof is an exchange argument [S013]. Take any optimal solution. Replace its first choice by the greedy choice. Show that the solution is still valid and not worse. Then the greedy choice is always safe, and you repeat the same argument for the rest of the task.

The classic example is choosing the most intervals that do not overlap. The correct rule is: take the interval that ends first, drop everything that overlaps it, and repeat [S014]. The interval that ends first leaves the most room for all the others. Turning that intuition into a proof with the recipe above is an exercise for the questions. The cost is O(N log N), for the sort [S014].

The lesson's worked example is LeetCode 435, Non-overlapping Intervals: remove as few intervals as possible so that the rest do not overlap, where intervals that only touch, like two to four and four to seven, do not count as overlapping. "Remove fewest" is the same as "keep most". The program keeps an interval if it starts at or after the end of the last kept one; it uses "greater than or equal" because touching is allowed. On the intervals one to ten, two to four, three to five, four to seven and eight to nine, sorting by end keeps three and removes two. Sorting by start, as a wrong rule, takes one to ten first, and that one interval blocks everything else: keep one, remove four. Sorting by length fails too [S014]. Take the intervals one to six, five to eight and seven to twelve. The shortest is five to eight, and it blocks both others, although one to six and seven to twelve could both be kept.

A small change in the task can break a proof. If the intervals carry values and you want the largest total value, earliest finish fails [S014]. The fallback is a DP over the intervals sorted by their end [S014]. Writing its five lines is a good exercise for the questions.

## The test: greedy or DP?

So how do you decide? Ask these questions in this order [S013]. One: can I prove that the local choice is safe? Then use greedy. Two: if not, can I find a small counter-example? Try two to four items. If one exists, greedy is dead. Three: do smaller versions of the task repeat? Then use DP. Four: must I list all solutions? Then use backtracking, as in lesson nine. And remember: the words "minimum" and "maximum" do not decide anything [S013].

## The trap: Coin Change

The last example is LeetCode 322, Coin Change. In our words: you have coin values, and as many coins of each value as you like. Pay an amount with the fewest coins, or return minus one if it cannot be paid.

"Take the largest coin first" is the natural rule, and it works for the coins in many wallets. But it is not true for every coin set. With coins one, three and four, and the amount six, greedy pays four plus one plus one, three coins, while three plus three needs only two [S013]. That is the small counter-example, so greedy is dead.

Smaller amounts repeat, so we use a one-dimensional DP. The state: `best` of a is the fewest coins that pay the amount a. The base: zero coins pay zero. The transition: for each coin c that is not larger than a, one coin plus `best` of a minus c. The infinity here is the amount plus one, because no real answer needs more coins than the amount itself. If the final cell is still infinity, the amount cannot be paid, and we return minus one. The cost is the amount times the number of coins.

The program compares both methods. Amount six with coins one, three and four: greedy three, DP two. Amount nine with coins three and five: greedy takes a five, is left with four, takes a three, and is stuck with one, so it does not even find a way, while DP finds three threes. Amount seven with coins four and six: both say minus one, because it is impossible. Amount zero: both say zero.

The trap teaches two things at once. "Minimum" alone does not mean DP: the interval problem was a minimum task, and greedy solved it. And a choice that looks local does not mean greedy: here greedy fails.

## Recap

Dynamic programming needs optimal substructure and overlapping subproblems, and before any code you write five lines: state, transition, base case, order and answer. Use a safe infinity instead of the largest `int`, and replace minimum by a sum when you count ways. One prefix gives a one-dimensional table; two words, or items and a capacity, give a two-dimensional one, and a one-row knapsack must run its capacities downwards. A greedy rule needs a proof, usually an exchange argument, as with the interval that ends first. When there is no proof, look for a small counter-example, and if smaller tasks repeat, use DP.
