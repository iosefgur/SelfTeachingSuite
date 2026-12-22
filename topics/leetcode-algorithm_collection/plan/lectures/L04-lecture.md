---
id: L04
title: "Repeated lookup, or a changing minimum/maximum"
minutes: 18
sources: [S003, S020, S021, S022, S023]
---
## Step three: find the contradiction

Welcome to the fourth lecture. Today we reach step three, the one this course calls "Contradiction". Here is the situation. The brute force is correct, but it is too slow, and the reason is almost always the same: it repeats one action again and again. Your job is to name that action. Then you put a container between the data and the loop, a container that does exactly that action fast. We call this container the mediator.

There is a simple habit that makes this work. Write the brute force in one sentence, and underline the verb that repeats. Then choose the container by that verb. Let me give you the whole map now, and we will fill in each part.

If the repeated action is "did value x occur before?", the mediator is an unordered set, at order one on average. If it is "where did x occur?" or "how often did x occur?", it is an unordered map, again order one on average. If the keys have a small range, a frequency vector from lecture two does the same job. If the question is "which key is the nearest one below or above x?", you need an ordered map, at order log n. If the question is "what is the minimum now?" and only the minimum ever leaves, a priority queue, also order log n. And if you need the minimum and the maximum now, and any value may leave, a multiset, order log n. These costs come from the standard library references [S020][S021].

Read this map from the left: first the action, then the container. "I know maps, so I will use a map" is the wrong direction.

## Hash containers

Let us start with the unordered set and the unordered map. A hash function turns a key into a number, and that number picks a bucket, a small group of entries. Only that bucket is searched. When there are few keys per bucket, a lookup takes about the same time whether the container holds ten keys or a million [S022].

That is the average case. If many keys fall into the same bucket, which we call collisions, a lookup must walk through all of them, and in the worst case that is order n [S020][S022]. So be precise: say "order one on average", not simply "order one".

There are three ways to look up a key in a map, and the difference matters a lot [S021]. The member `contains` returns true or false. The member `find` returns an iterator to the entry, or the end iterator if the key is absent; use it when you also need the stored value. And then there is the square-bracket operator. It returns a reference to the value, but if the key is absent, it first inserts that key with a default value, which is zero for an `int`. That is perfect for counting, where you write "plus plus m of k". But it is wrong for a question. If you use square brackets inside a condition, just to ask, you change the map: it grows with every key you asked about.

One more fact: the order of entries in an unordered container is not specified [S021]. Never rely on it, not even for printing.

## Worked problem: two sum

The classic example is LeetCode one, two sum. In our words: you get an unsorted array of numbers and a target. Find the positions of two different elements whose sum equals the target.

Step one: n is up to a hundred thousand, so all pairs would be about five billion steps, too slow. Step two: the data is not sorted, and sorting would lose the positions, which is exactly the trap from lecture two. The value range is too wide for a frequency vector. So step three decides. For each element x, the brute force searches: "did target minus x occur before, and where?" That is a repeated lookup with a position, so the mediator is an unordered map from value to index.

The program walks through the array once. For each element it first asks the map, with `find`, whether target minus the element is already there. If yes, it returns the stored index and the current index. If no, it only then stores the current element with its index.

Step five is about that order. You must look up before you insert. The lesson's last test shows why: the array seven, one, with target fourteen. If you inserted seven first, then seven plus seven would be reported, with one element used twice. Looking first, the program correctly says there is no pair. Another check in step five: target minus x can be about two billion in size, which in our version still fits into a 32-bit `int`, whose maximum is just over two point one billion. The cost is order n time on average and order n space; with many collisions it could degrade to order n squared.

## Ordered keys: the map and its neighbours

Now the ordered map, `std::map`. It keeps its keys sorted. Search, insertion and removal cost order log n [S020]. You pay more than with a hash map, and in return you get neighbours.

The member function `lower_bound` of a map gives you the first entry whose key is greater than or equal to x. The entry just before it, which you get with `std::prev`, is the last key smaller than x. Use the member function, not the free function `std::lower_bound`: on a map the free function must walk step by step, which is linear [S003].

Two guards are always needed. If the result of `lower_bound` is the end of the map, there is no key at or above x, so do not read from it. If the result is the beginning of the map, there is no key below x, so do not step back from it.

The lesson's second example shows both guards. A map holds three stations along a line, at kilometre twelve, called Mill, at thirty-five, called Park, and at fifty, called Harbour. Ask about position forty: below is thirty-five, at or above is fifty, Harbour. Ask about thirty-five: below is twelve, at or above is thirty-five itself. Ask about five: there is nothing below, so the program prints "none". Ask about sixty: there is nothing at or above, again "none". Those two "none" answers are exactly the two guards.

And here is the trap. A hash map cannot answer "nearest key". It has no key order [S021], so you would have to look at all n entries. So if the question contains words like "next", "previous", "nearest" or "between", think of ordered keys. The same example also checks for a duplicate with an unordered set, because that question needs no order at all: it asks `contains`, and inserts only afterwards.

## The heap: only the top matters

Next, the heap. A heap gives you the largest element, or the smallest, and hides everything else. In C++ it is `std::priority_queue` [S020]. Reading the top costs order one; pushing and popping cost order log n. And there is no operation to remove a value from the middle [S020].

Watch the default. A priority queue, as you declare it plainly, is a max-heap: the largest element is on top. Many people assume the opposite. To get a min-heap, you add the comparison `std::greater` as a template argument [S020]. The lesson's small program pushes six, one and ten into both kinds; the max-heap shows ten, the min-heap shows one.

Now a fact that sounds wrong at first: to keep the K largest values, you need a min-heap. Here is the reason. You keep the K best values you have seen so far. A new value has to beat the weakest of them to get in. So the one you need to see, all the time, is the smallest of your K. So you push each new value, and whenever the heap holds more than K elements, you pop the smallest [S020]. At the end, the top is the K-th largest value. For the K smallest values, turn everything around: a max-heap of size K.

## Worked problem: the K-th largest element

The lesson applies this to LeetCode two hundred fifteen. In our words: return the value that would stand at place K if you sorted the array from large to small; equal values count separately.

Step one: n is up to a hundred thousand, so a full sort, at n log n, would fit. Step three decides anyway. We need one element, and a sort orders all of them. The repeated action is "which of my K best values is the weakest?", so the mediator is a min-heap of size K. Step five: get the orientation right with `std::greater`; do not use a set, because equal values must count separately; and K equal to n works.

Let me trace it by ear, with the values fourteen, three, eight, twenty, eight, eleven, and K equal to three. After fourteen the top is fourteen. After three the top is three. After eight the heap has three elements and the top is still three. Then twenty arrives: the heap would have four, so the smallest, three, is popped, and the top becomes eight. The second eight arrives: the smallest of the four is an eight, which is popped, and the top stays eight. Eleven arrives: an eight is popped, and the top becomes eleven. So the third largest value is eleven. The cost is order n log K time and order K space. And the real gain over sorting is this: the heap works even when the values arrive one by one and you cannot store them all.

## The multiset: minimum, maximum, and any value leaving

The last container is `std::multiset`. It is a sorted container that may hold equal values. Its first element is the minimum, and the element just before its end is the maximum, as long as it is not empty. Insertion and search cost order log n [S020][S023].

How do you choose between a heap and a multiset? By what may leave. If only the top ever leaves, a heap is enough. If any value may leave, you need a multiset.

And here is the trap that catches almost everyone. Erasing by value, by calling `erase` with x, removes every element equal to x, not just one. To remove one copy, pass an iterator: first `find` x, then erase what `find` returned [S023]. And if x might be absent, check that `find` did not return the end, because erasing the end is not allowed [S023].

The lesson's fourth example makes this visible. Prices enter and leave a list, and after each change we print the minimum and the maximum. We start with thirty and twelve. We add forty-five, then another twelve. Then thirty leaves, a value from the middle, which a heap could not do; the multiset now holds twelve, twelve and forty-five. Now the two versions side by side. On a copy, the program calls erase with the value twelve: both twelves vanish, and the minimum jumps to forty-five, although one twelve should still be there. On another copy, it erases the iterator returned by `find`: exactly one twelve leaves, and the minimum stays twelve. Each change costs order log n.

## Two heaps: the running median

The lesson closes with an optional problem that combines two heaps: LeetCode two hundred ninety-five, the median of a data stream. Numbers arrive one at a time, and at any moment you may be asked for the median: the middle value of the sorted order, or the average of the two middle values if the count is even.

Sorting again after each number would be more than ten to the tenth steps for a hundred thousand numbers, and you cannot sort once, because the data is not complete at the start. The repeated action is "what is the largest of the lower half, and the smallest of the upper half?". So the mediator is two heaps: a max-heap for the lower half and a min-heap for the upper half.

Each new number first goes into the lower heap. Then the largest of the lower heap moves up into the upper heap. This guarantees that no number in the lower half is larger than any number in the upper half. Finally, if the upper half has become bigger, its smallest moves back down, so that the lower half keeps the extra element. Then the median is either the top of the lower heap, or the average of both tops. Add the two tops as a double, so that the sum cannot overflow and the half is not lost. For the numbers five, sixteen, one, three, eight, the medians come out as five, ten and a half, five, four, and five. Each insertion costs order log n, and each median query order one.

## Practising the verb

Let me finish with a short drill, because the skill of step three is really the skill of hearing the repeated verb. I will say a brute force in one sentence, and then name the mediator.

"For each new booking, check whether it overlaps the booking that starts just before it or just after it." The verb is "find the nearest key below and above", so it is an ordered map, with `lower_bound` and the two guards [S020].

"For each word in a text, count how often it has appeared so far." The verb is "how often", and the keys are words, not a small range, so it is an unordered map, and here the square brackets are exactly right, because we want to insert and count.

"For each number in a long stream, keep the ten largest seen so far." The verb is "which of my ten is the weakest?", so it is a min-heap of size ten [S020].

"Keep a window of recent prices; prices leave in any order; after each change, report the cheapest and the dearest." Any value may leave and we need both ends, so it is a multiset, and we remove with `erase` of `find` [S023].

"For each element, did its exact value appear earlier?" No order is needed and no position, so it is an unordered set.

If you can do this drill quickly, step three becomes almost mechanical. The hard part of most problems is not the container. It is noticing the sentence.

## Recap

Step three means: name the action the brute force repeats, then choose the mediator for exactly that action. "Seen before?" calls for an unordered set, "where or how often?" for an unordered map, and both are order one only on average, because collisions can make them linear [S021][S022]. "Nearest key" needs an ordered map with its member `lower_bound` and two guards [S003][S020]. Ask with `find` or `contains`, because square brackets insert absent keys [S021]. A priority queue is a max-heap by default, so the K largest values need a min-heap of size K [S020]; and when any value may leave, use a multiset, where erasing the result of `find` removes one copy, but erasing by value removes them all [S023].
