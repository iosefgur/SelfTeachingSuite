---
id: L09
title: "Backtracking and bitmasks"
minutes: 18
sources: [S017, S018, S019, S031, S034]
---
## When the output is the cost

Welcome to lesson nine. Until now, almost every lesson was about making a slow solution fast. Today is different. Some problems say "list every arrangement" or "print all the ways". Then the output itself is the main cost, and no clever trick can make it smaller than the output. So the first job today is not to find a fast method. The first job is to count how many results there are, and decide whether listing them fits the budget at all.

We have five parts. First, counting the results. Second, backtracking, with its pattern of choose, recurse, undo. Third, the three typical kinds of choice: combinations, permutations and partitions. Fourth, subsets as integers, called bitmasks, and the submasks of a mask. And fifth, a trap: a question that asks "how many" is not a question that asks "list them all".

## First the size, then the code

This is step one of our procedure, the scale filter, applied to the output. Learn four counts.

The subsets of n items: there are two to the power n of them [S017]. For ten items, that is one thousand and twenty-four. The combinations, where you pick k of n items and the order does not matter: the number is written C of n and k, read "n choose k" [S017]. For n equal to ten and k equal to five it is two hundred and fifty-two. The permutations, all orders of n items: n factorial [S017]. For ten items that is already three million six hundred and twenty-eight thousand eight hundred. And the ways to cut a word of n letters into pieces: two to the power n minus one.

That last count has a simple reason. Between n letters there are n minus one gaps, and each gap is either cut or not cut. Two choices, n minus one times, gives two to the power n minus one.

How do you compute n choose k by hand? Choose k items in order, then divide by the k factorial orders of the same items. For example, seven choose three is seven times six times five, which is two hundred and ten, divided by three times two times one, which gives thirty-five.

And do not forget the cost of writing each result. Copying one result takes up to n steps, so listing all subsets costs O(two to the n, times n).

## Backtracking: choose, recurse, undo

Backtracking builds a result step by step. When a half-built result clearly cannot be completed, we give it up at once. This early rejection is called pruning, and it removes a whole branch of the search in one go [S017].

The skeleton is always the same, so let me describe it in words. A search function receives the current state. If the state is complete, it outputs the result and returns. Otherwise it loops over every possible next choice. If a choice is not allowed, it skips it; that is the early rejection. If it is allowed, it makes the choice, which changes the state, then calls itself recursively, and then undoes the choice, restoring the state exactly as it was.

The undo step must restore everything that the choose step changed: the path, any flags that say an item is used, a running sum, whatever you touched [S017]. All branches of the search share one single path object. If one branch leaves something behind, the next branch starts from a wrong state. A common belief is that the recursion restores the path by itself. It does not. A shared path keeps every change until you undo it [S017].

There is also a performance rule. Pass the path by reference. A copy in every call costs O(n) each time. Copy the path only at a leaf, at the moment a result is complete and you want to keep it.

And a warning: backtracking does not make an exponential problem fast. Pruning helps, but a search that never rejects anything is simply brute force [S017]. That is why we check the size first.

## Three typical choices

The art of backtracking is to decide what "the next choice" means. There are three typical answers.

For combinations, the question is: which item comes next? In a set the order does not matter, so the set one, two and the set two, one are the same. The trick is a start index. After you have taken item x, you try only items that come after x. Then every set is built in exactly one order, the increasing one [S034]. Without a start index, each set of k items is built in all its k factorial orders. Some people plan to remove the duplicates later. That still builds every set k factorial times, which wastes the work. Avoid the duplicates instead [S034].

The lesson's first program is LeetCode 77, Combinations. In our words: list every way to pick k different numbers from one to n, where the order inside a pick does not matter. Our version has n up to sixteen, so there are at most sixteen choose eight results, twelve thousand eight hundred and seventy, which is fine to list. The function keeps a path. When the path has k numbers, it copies the path into the result; that is the only place that copies. Otherwise it tries each number from the start index upwards: push it, recurse with the start index one larger than this number, and pop it again. There is a small pruning step too. The loop stops early when too few numbers are left to fill the remaining places. For n equal to five and k equal to two, it prints ten combinations, from one-two to four-five, each in increasing order.

For permutations, the question is different: which item goes into this position? Every item that is not used yet is possible. So we keep a flag per item, saying whether it is already in the path [S017]. The program for LeetCode 46, Permutations, tries every unused item, sets its flag, pushes it, recurses, and then undoes two things: it pops the item and clears the flag. Forgetting one of the two is a classic bug.

The C++ library offers an alternative: `std::next_permutation`. It rearranges a sequence into the next order in dictionary order, and returns false after the last order. You use it in a do-while loop. But you must sort first. If you start from an unsorted sequence, you miss all orders that come before the starting one [S018]. The lesson's program runs both methods on the numbers seven, two, five. The flag version follows the input order, so it starts with seven, two, five. The library version, after sorting, starts with two, five, seven and goes in dictionary order. Both print three factorial, which is six orders.

For partitions, the question is: where does the next piece end? To cut a word, choose the length of the next piece, then solve the rest of the word in the same way. If the pieces must pass a test, for example being palindromes, test each piece before the recursive call. A bad piece then removes its whole branch at once. The lesson's program cuts the word "code" in every possible way. Four letters have three gaps, so we expect two to the three, eight ways, and the program prints exactly eight, from four single letters to the whole word as one piece. The word is passed as a const reference, so no call copies it.

## Subsets as integers

Now a completely different way to list subsets, without recursion. A bitmask is an integer whose bits say which items are in a set [S019]. Item i is in the set if bit i is one. To test it, you shift the mask right by i and look at the lowest bit.

With n items, the masks from zero up to two to the n minus one are exactly all the subsets. A loop over all masks, with an inner loop over the bits, costs O(two to the n, times n) [S019]. A small example: with three items, mask five is one-zero-one in binary, so items zero and two are in the set.

The lesson's program for LeetCode 78, Subsets, takes the numbers four, six and nine, and for each mask from zero to seven collects the numbers whose bit is set. Mask zero is the empty subset, mask five gives four and nine, and mask seven gives all three. For our limit of sixteen items there are sixty-five thousand five hundred and thirty-six subsets, and about a million steps. That fits, and no method can be faster than writing the output. The step five check is short: zero items gives one result, the empty subset, and shifting an unsigned one by at most sixteen places is safe.

There is a second way to list subsets, and the lesson suggests it as practice: a recursion that, for each item in turn, makes two choices, take it or skip it. When the recursion has decided about every item, the path is one subset. It is the same choose, recurse, undo pattern as before, with exactly two choices per level, so it also produces two to the n results. The masks and the recursion give the same subsets, but usually in a different order, and comparing the two orders is a good exercise for your own understanding.

Two C++ details matter here. First, counting bits. The function `std::popcount` from the header `<bit>` needs an unsigned type. With a plain `int` it does not compile [S018]. Second, the width of the number one. The literal one is an `int`. With a thirty-two-bit `int`, shifting one left by thirty-one gives a negative number, and shifting by thirty-two is undefined behaviour, because you may not shift by the width of the type or more [S031]. So when i can reach thirty-one, write the one as a `long long` before the shift [S019]. And note a related misconception: storing the result in a `long long` variable does not help. The shift is computed in the type of the left side, `int`, and only afterwards stored [S031].

## Submasks of a mask

Sometimes you need all subsets of a given set m. These are called the submasks of m. There is a famous short loop that visits every non-empty submask exactly once, in decreasing order [S019]. Start with s equal to m. In each step, subtract one from s, and then keep only the bits that belong to m, using a bitwise and with m. Stop when s becomes zero.

Why does this work? Subtracting one clears the lowest one-bit and sets all the bits below it. The and with m then throws away every bit that is not part of m. The result is the next smaller submask. The empty set, zero, is not visited by the loop, so handle it separately.

The lesson's program prints the submasks of six, which is one-one-zero in binary: six, four, two, and then zero separately. Let us follow the loop by ear. We start with s equal to six. Six minus one is five, which is one-zero-one; anded with six, one-one-zero, only the middle bit survives, so the next s is four. Four minus one is three, which is zero-one-one; anded with six, it gives two. Two minus one is one; anded with six, it gives zero, and the loop stops. Six, four, two: every non-empty subset of the items one and two, each exactly once, from the largest down.

How much work is this over all masks m of n items? For each item there are three cases: it is not in m; it is in m but not in s; or it is in both m and s. So there are three to the n pairs of mask and submask in total [S019]. For n equal to three this gives twenty-seven, and the program counts exactly twenty-seven.

One trap: the stopping rule. If you write the loop with a signed s and the condition "s is at least zero", the last round needs careful thought [S019]. Work it out on paper: what does the update do to s when s is zero?

## N-Queens: pruning with three masks

The last worked example combines both ideas. LeetCode 51, N-Queens, in our words: place n queens on an n by n chessboard so that no two share a row, a column or a diagonal. Our version has n up to nine; we count the solutions and draw one board.

Scale: one queen per row, all in different columns, gives at most nine factorial complete placements, about three hundred and sixty thousand, and early rejection leaves far fewer. Contradiction: the repeated question is "is this square attacked?" Checking all earlier queens costs O(n) each time. Three bitmasks answer it in constant time. Structure: we place step by step, and every step restricts the next, so backtracking, one row at a time.

The three masks describe the current row: which columns are attacked straight down, which along one diagonal, and which along the other. When we go down one row, an attack along one diagonal moves to the next smaller column, which is a shift right by one, and along the other diagonal to the next larger column, a shift left by one. For each column, if any of the three masks has its bit set, the square is attacked and we skip it. Otherwise we choose the column, recurse into the next row with the updated masks, and undo.

Here is a subtle and useful point. The path of chosen columns is shared by all calls, so it needs an undo. The masks, however, are passed by value. Each call has its own copy, so the old values are still there after the call returns, and they need no undo. The program finds one solution for n equal to one, none for two, two for four, four for six, where it also draws a board, and ninety-two for eight.

## Trap: "how many" is not "list all"

Finally, the trap. Imagine the question: "How many subsets of these hundred numbers have the sum S?" It looks like "generate all subsets". But two to the hundred subsets will never fit any budget. Read the question again: only the count is asked, not the list. Then we do not have to visit every subset one by one. Dynamic programming, the topic of the next lesson, counts them in groups.

So the rule is: generate only when the output itself is the list, or when n is so small that the number of results fits the budget.

## Recap

Before you write any search, count the results: two to the n subsets, n choose k combinations, n factorial permutations, and two to the n minus one cuts of a word. Backtracking means choose, recurse, undo; reject early, and copy the path only at a leaf. A start index gives combinations without duplicates, a used flag or a sorted `next_permutation` gives permutations, and choosing the next cut gives partitions. A subset can be an integer, tested bit by bit, with unsigned types and a wide enough one before shifting, and the submask loop visits three to the n pairs in total. And when only a count is asked and n is large, do not generate at all; think of dynamic programming.
