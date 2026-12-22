---
id: L06
title: "Range queries: prefix sums and XOR"
minutes: 18
sources: [S007, S021]
---
## Adding the same neighbours again

Welcome to the sixth lecture. Today is about range queries. A range query asks for something about a block of neighbouring elements: a of L, a of L plus one, and so on up to a of R. We write that as a from L to R, and both ends are included. And a prefix is simply the beginning of the array: its first k elements.

Here is the typical task. You get an array, and then many queries, each asking for the sum of one range. The brute force adds up to N elements for every query, so with Q queries it costs order N times Q. With N and Q both a hundred thousand, that is up to ten to the tenth additions. Far too slow.

Step three asks what is repeated, and the answer is plain: we add the same neighbours again and again. Every query that covers the middle of the array adds the middle again. So the mediator is an array of running totals, called prefix sums [S007].

## Prefix sums

The prefix array has one more entry than the input. Entry zero is zero: the sum of no elements at all. And each next entry is the previous entry plus the next element, so entry k is the sum of the first k elements. Then the sum of a from L to R is the prefix at R plus one, minus the prefix at L [S007].

Why does that difference work? The prefix at R plus one contains all elements up to and including R. The prefix at L contains exactly the elements before L. Subtract one from the other, and only the block from L to R is left.

Let us do one by ear. The array is three, minus one, four, two. The prefix array is zero, then three, then two, then six, then eight. Now the sum from index one to index three: take the prefix at four, which is eight, minus the prefix at one, which is three. That gives five. Check it directly: minus one, plus four, plus two, is five. It works.

Building the prefix array costs order N, and then each query costs order one. Together that is order N plus Q, instead of N times Q [S007].

Two details deserve your attention. First, why N plus one entries? Because with the zero in front, the formula also works for L equal to zero, without any special case. Use one convention, and write it in a comment next to the array: "entry k is the sum of the first k elements". Mixing conventions, for example sometimes counting from one and sometimes from zero, is the classic source of off-by-one errors [S007]. A very common slip is to write the prefix at R minus the prefix at L. With our convention, that loses a of R. There is an easy test: ask for a range of one element, with L equal to R. You must get that element back, not zero.

Second, the type. The values may fit in an `int`, but their sum may not. In our version, a hundred thousand values of up to a billion each can add up to ten to the fourteenth, while an `int` holds only about two billion. So the prefix array itself must be `long long`. Converting only the final result is too late, because the overflow already happened while you were building the array.

## Worked problem: range sum, immutable

The lesson's first example is LeetCode three hundred three. In our words: write a class whose constructor receives an array that never changes afterwards. A member function then receives L and R, many times, and returns the sum from L to R.

Step one: N times Q would be ten to the tenth, too slow, while N plus Q fits. Step two: the array never changes, and that is precisely the permission we need for prefix sums. Step three decides: every query adds the same neighbours again, so the mediator is a prefix array. Step five: sums can reach ten to the fourteenth, so `long long`; and test both L equal to zero and L equal to R.

The class stores a vector of `long long` with one more entry than the input, fills it in the constructor in one pass, and each query returns one subtraction. For the array three, minus one, four, two, minus six, five, the sum from one to three is five, the whole array gives seven, and the single element at index four gives minus six. The constructor is order N, each query order one, and the memory order N.

## Prefix XOR

Now a close relative. XOR, written with the caret in C++, compares two numbers bit by bit: equal bits give zero, different bits give one. For us only two facts matter. Any number XOR zero is the number itself. And any number XOR itself is zero.

Here is the general principle behind prefix sums: the trick works for every operation that can be undone [S007]. A sum is undone by subtraction. XOR undoes itself, because x XOR x is zero [S007]. So we build a prefix XOR array exactly as before: entry zero is zero, and each next entry is the previous one XOR the next element. Then the XOR of a from L to R is the prefix at R plus one, XOR the prefix at L. All the elements before L appear twice in that expression, and they cancel out. As a pleasant side effect, XOR never sets a bit that is in neither number, so it cannot overflow.

The lesson's second program builds such an array for six, one, seven, seven, twelve, three, and answers four queries. And it does something I want you to copy as a habit: it checks every fast answer against a slow loop that simply XORs the elements one by one. On small data, comparing a fast solution with a simple one catches almost every mistake. All four answers agree. Let me build the prefix XOR array with you, because it shows the cancelling nicely. Start with zero. Zero XOR six is six. Six XOR one is seven. Seven XOR seven is zero. Zero XOR seven is seven again. Seven XOR twelve is eleven. And eleven XOR three is eight. So the array reads zero, six, seven, zero, seven, eleven, eight. The whole array, from index zero to five, is the last entry XOR the first: eight XOR zero, which is eight. The range from one to four is entry five XOR entry one: eleven XOR six, which is thirteen. And the range from index two to three holds seven and seven, and its XOR is entry four XOR entry two, seven XOR seven, which is zero, because the two sevens cancel.

## Counting subarrays with sum K

Now the most important idea of the day. A subarray is a block of neighbouring elements. How many subarrays have a sum of exactly K? There are about N squared over two subarrays, so for N equal to a hundred thousand we cannot look at each one.

Think about it with prefixes. Every subarray sum is the difference of two prefixes: p, the prefix at its right end, minus q, an earlier prefix. We want p minus q to equal K. Rearranged, that means q equals p minus K. So, standing at the right end, the question becomes: how often have I already seen the prefix value p minus K? That is a repeated lookup, and from lecture four you know the mediator: an unordered map from prefix value to how many times it has occurred [S007].

The loop is three lines. For each element: add it to the running prefix p. Then add the count stored for p minus K to the answer. Then count p itself, by increasing its entry in the map.

Two details make or break this. First, the order: look first, then insert. Otherwise, for K equal to zero, the current prefix finds itself and counts an empty subarray that does not exist.

Second, the start value. The map does not start empty. It starts with the prefix value zero, counted once [S007]. The empty prefix exists exactly once, before the first element, and it plays the role of q whenever the subarray starts at index zero. If you start with an empty map, you miss every subarray that begins at the start of the array.

And one more pleasant fact: negative numbers are fine. We only compare prefixes for equality, and we never assume that sums grow [S007]. That is a real advantage over methods that rely on sums only increasing.

There is also a variant. For the longest subarray with sum K, you do not count. Instead you store the first index at which each prefix value appears, and you never overwrite it, because the earliest start gives the longest block.

Let me show you that variant once, with our own small example, and I will number the prefixes by how many elements they contain, so prefix number zero is the empty prefix. The array is one, minus one, five, minus two, three, and K is three. Prefix zero has the value zero; we record "value zero first seen at prefix zero". Prefix one has the value one; we look for one minus three, minus two, which we have never seen, and record "one first seen at prefix one". Prefix two has the value zero again. We look for minus three, nothing. And here is the point of the variant: zero was already seen at prefix zero, so we do not overwrite it. Prefix three has the value five. We look for two, nothing, and record five. Prefix four has the value three. We look for zero, which was first seen at prefix zero, so the block from prefix zero to prefix four has sum three, and its length is four elements: one, minus one, five, minus two. Prefix five has the value six. We look for three, first seen at prefix four, which gives a block of length one: just the element three. The longest block is therefore four elements long. If we had overwritten the zero with prefix two, we would have found only a block of length two. That is why the variant keeps the first occurrence.

## Worked problem: subarray sum equals K

The lesson's third example is LeetCode five hundred sixty. In our words: the array may contain negative numbers; count the blocks of neighbouring elements whose sum is exactly K. Two blocks at different places count separately.

Step one: about five billion blocks, too many. Step two: the order matters, so we must not sort, and negative values are allowed. Step three decides: for each right end, the brute force searches again for a matching start. The mediator is prefix sums plus an unordered map from prefix value to count. Step five: `long long` for the prefix, and also for the answer. Think of an array of only zeros with K equal to zero: every one of the five billion blocks counts. Start the map with zero counted once, and look before you insert.

Let us trace the array two, minus one, one, two, with K equal to two. At the start, p is zero and the map knows zero once. The first element, two: p becomes two. We look for p minus K, which is zero; it was seen once, so the count becomes one. Then we record two. The next element, minus one: p becomes one; we look for minus one, not seen; the count stays one; we record one. The next element, one: p is two again; we look for zero, seen once, so the count becomes two; and now two has been seen twice. The last element, two: p becomes four; we look for two, which has been seen twice, so we add two, and the count is four. Those last two blocks are the single element two, and the block minus one, one, two. The final answer is four.

For the lookup, the program uses `find`, not square brackets, because square brackets would insert every key we merely ask about [S021]. The other two tests are worth remembering: three zeros with K equal to zero give six blocks, and one, two, three with K equal to seven give none. The cost is order N on average, with order N memory.

## The trap: no inverse, or changing data

Finally, the two situations where prefix arrays are the wrong tool.

First, an operation that cannot be undone, like the minimum. If you know the minimum of the first four elements and the minimum of the first element, you still do not know the minimum in between [S007]. Two small arrays show it. One is one, five, three. The other is one, two, seven. Both have the same prefix minima: one, one, one. But the minimum from index one to two is three in the first array and two in the second. Same prefix information, different answers, so no formula can get the answer from prefix minima.

Second, updates. If one element changes, every prefix that contains it becomes wrong, from the next entry all the way to the end. Repairing them costs order N per update. With many updates between the queries, the advantage disappears [S007]. That needs other structures, which this course does not cover.

So in step two and step three, ask two questions: can I undo the operation? And does the array stay unchanged between the queries?

## A step-five checklist for prefix problems

Before we close, let me collect the step-five checks of today into one list you can say to yourself before every submission. One: does entry k mean "the first k elements", and is that written in a comment? Two: is the prefix array, and the counter of the answer, `long long`? Three: does a range of a single element give back that element? Four: if there is a map, does it start with zero counted once, and do I look before I insert? Five: do I use `find` for questions, so that the map does not grow with keys I only asked about [S021]? These five questions take less than a minute, and they catch nearly every bug we have seen in today's examples.

## Recap

A prefix array has one more entry than the input, with entry zero equal to zero and entry k holding the sum of the first k elements, stored as `long long`. The sum from L to R is the prefix at R plus one minus the prefix at L, so all queries together cost order N plus Q [S007]. XOR works the same way, because a number XOR itself is zero. To count subarrays with sum K, count the earlier prefixes equal to p minus K in a map that starts with zero counted once, and always look before you insert [S007][S021]. And do not use prefix arrays for a range minimum or maximum, or when the array changes between queries.
