---
id: L12
title: "Top-K: heap, selection or sort?"
minutes: 18
sources: [S001, S005, S013, S018, S039, S050, S051, S059]
---
## The K signal

Welcome to the lecture on top-K problems. The principle of the day is P1 from the decision table: when the answer is only K items, or the K-th item, out of n, or when the items arrive as a stream, think of a heap of size K before you sort everything [S059]. You already know heaps from the core course, and you have met the selection functions of the standard library. Today is about choosing between them.

The K signal has several faces. "The top ten." "The K-th largest." "The K closest points." "Data arriving as a stream." And "repeatedly take the largest" [S059]. When you hear any of them, four tools come to mind, and the skill is knowing which one wins in which situation.

We go in four parts. First, the four tools and their costs. Second, heap orientation and comparators, which is where most bugs live. Third, the K-way merge and running statistics. And fourth, when not to use a heap at all. Four worked problems, each through the six steps of the method, tie it together [S001, S005].

## Four tools and their costs

A quick recap. A binary heap shows its top element in constant time, and push and pop cost logarithmic time in its size [S018]. With that, here are the four standard tools for "top K" or "K-th" [S050].

The first tool is the full sort, then take K. It costs n log n, needs the whole input, and gives you everything in order. It is the simplest, and it is reusable if you later need a different K [S050].

The second tool is a heap of size K. It costs n log k time and only k memory, it hands you exactly the K winners, and it is the one tool that works on a stream [S050].

The third is `std::nth_element`. It is linear on average and works in place. It puts the K-th element in its final position, with nothing larger before it in the order you asked for, but both sides stay unordered. It also mutates the input, and the reference page offers no worst-case linear promise [S050]. Quickselect, the classic algorithm behind it, has a quadratic worst case with bad pivots, and introselect is the fix [S050].

The fourth is `std::partial_sort`. It costs about n log m, where m is K, works in place, and gives you the first m elements sorted. It is usually implemented as a heap of the m best followed by a sort [S050].

Here is a typical choice. A log holds eight hundred thousand request latencies in memory, the array may be reordered, and once, you need the value that would stand at position forty thousand in descending order. Selection wins, with linear expected time. A capped heap is correct and the right choice for a stream, but slower here. A full sort is n log n. And building a heap of all the latencies and popping thirty-nine thousand nine hundred and ninety-nine times is not wrong, but it is the "heap of everything" habit [S050].

## Orientation and comparators

Now the part where most mistakes happen. For the K largest, the heap must be a min-heap of size K. Why? Its top is the weakest of the current winners, so a new item only has to beat the top to get in; this is our derivation from the selection material [S050]. Mirror it for the K smallest: a max-heap, whose top is the largest of the current winners.

In C++, `std::priority_queue` is a max-heap by default. Supplying `std::greater` as the comparator makes it a min-heap. The way to read its comparator is: "less means output later". The element that compares greatest under the comparator sits on top [S018].

Let us trace a min-heap capped at three items over the stream six, two, nine, four, eleven, seven, one. After six, two and nine it holds all three. Four arrives: the heap briefly holds four values, the top, two, is popped, leaving four, six, nine. Eleven arrives and pushes out four, leaving six, nine, eleven. Seven pushes out six, leaving seven, nine, eleven. One is pushed and immediately popped again. At the end, the top is seven, which is exactly the third largest value of the stream [S050, S018]. That is the beauty of the orientation: the answer to "K-th largest" is simply the top.

With ties, encode the full order in the comparator. Suppose you want the most frequent words, with ties broken alphabetically. The weakest item is the one with the lower count, or, at the same count, the alphabetically later word. That one must sit on top of the size-K heap, so that it is evicted first.

## K-way merge and running statistics

To merge K sorted sequences, keep one head per sequence in a min-heap, each entry holding the value, the source and the position. Pop the smallest, output it, and push the next element of the same source. Each of the N elements passes through the heap once, so the cost is N log K time and K heap memory; this is our derivation from the selection material, with the heap operations from the containers reference [S050, S018]. Concatenating everything and sorting costs N log N, and it throws away the fact that each input is already sorted.

A running median uses two heaps: a max-heap for the lower half and a min-heap for the upper half, kept within one element of each other [S013].

## When not to use a heap

Three situations call for something else. On sorted input, the K values closest to x form a contiguous window. Find its start with `lower_bound` and expand to the left and right, in log n plus K time instead of n log K [S050, S051]. When K is close to n, a size-K heap is no better than sorting, so sort [S050]. And for a one-off K-th value, with memory to spare and an input that may be reordered, use `nth_element`, linear on average [S050].

Two contrasting cases make this concrete. A billion log lines stream past once, and you must report the hundred with the largest latency. A min-heap of size one hundred does it in n log k with memory for a hundred items; a sort would need all billion lines in memory, which rejects it by memory alone [S050]. Now a hundred thousand numbers in memory, and you must output the ninety thousand largest in descending order. K is close to n, so just sort descending and take the front. A heap would cost about the same n log n anyway, would still need sorting for the output, and has worse constants [S050].

## Worked problem one: four ways to the K largest

Take the values fifteen, three, twenty-two, eight, forty-one, seven, nineteen, thirty, two and eleven, and K equals four. Print the four largest, largest first. Clarifying questions: can K exceed n? Then print everything. Can K be zero? Are the values in memory, and may we reorder them? The signal is "four largest", P1 [S059]. Nothing says "stream", so all four tools are candidates.

The answer is forty-one, thirty, twenty-two, nineteen. None of the four tools is wrong here, and the program runs all of them to compare. The trap is printing straight after `nth_element`: the front four are the right set, but in no particular order, so a sort of the front must follow [S050]. A max-heap of everything is the wrong orientation, at n log n time and linear memory [S050]. The best conceivable runtime is linear, because every value must be looked at.

The sort version sorts descending and truncates to K. The heap version keeps a min-heap: while it has fewer than K items it pushes, and otherwise it replaces the top only when the new value is larger, then pops everything and reverses. The selection version calls `nth_element` with a greater-than comparator at position K minus one, truncates, and sorts the front. The partial-sort version calls `partial_sort` up to position K and truncates. All four print forty-one, thirty, twenty-two, nineteen. For ten million values and K equals ten, the heap and selection are the real contenders, and only the heap works when the data does not fit in memory [S050].

The test step finds two hot spots. In the selection version, K minus one would underflow for K equals zero, since the type is unsigned, so the function returns early [S005]. And all three library calls need the greater-than comparator; without it they return the four smallest.

## Worked problem two: most frequent words with a tie rule

The words are: red, blue, red, green, blue, red, yellow, green, blue, black. Print the three most frequent with their counts, highest count first, ties in alphabetical order. The signals are "most frequent", which means count first with a hash map, P6; "three most", P1; and "ties alphabetical", an order with two keys [S059].

The counts are red three, blue three, green two, yellow one, black one. So the answer is blue three, red three, because of the alphabetical tie rule, then green two.

The candidates: count with an unordered map and then sort all distinct words by count descending and word ascending, or count and then keep a size-K heap with the same two-key order [S050, S039]. For a small number of distinct words both are fine; the heap wins when there are many distinct words and K is small. Rejected: printing straight from the unordered map, because its iteration order is unspecified, so neither the ranking nor the tie rule would hold [S039].

The comparator is the interesting part. It answers "is a stronger than b?": a higher count, or the same count and an alphabetically earlier word. Because the priority queue puts whatever compares greatest on top, this comparator puts the weakest entry on top, which is exactly what a size-K heap needs. Each distinct word is pushed, and whenever the heap exceeds three entries, the weakest is popped. The survivors are popped and reversed to put the strongest first. The program prints blue three, red three, green two. If you flipped the tie comparison, it would print red before blue, and that is the line to check first.

## Worked problem three: merge K sorted lists

Merge the lists one, four, nine; two, three, ten; zero, seven; and an empty list into one ascending sequence. The signals: K sorted sources, output in global order, "repeatedly take the smallest head" [S059].

Walk through it. The heads are one, two and zero, so emit zero. The heads become one, two and seven, so emit one, and so on, to zero, one, two, three, four, seven, nine, ten.

The candidates are concatenate and sort, a min-heap of heads, and merging lists pairwise, which costs N times K in the naive order. Concatenate and sort is rejected: it ignores that each list is already sorted, costs N log N, and on files too big for memory it is not even possible [S050]. The heap merge seeds one entry per non-empty list, a tuple of value, list number and index, in a min-heap built with a greater-than comparator over tuples. It then pops the smallest, appends it, and pushes the successor from the same list if one exists. That costs N log K time and K heap memory. The program cross-checks its result against concatenate-and-sort and prints a warning only if they disagree.

## Worked problem four: K closest on sorted input

The last problem is the counterexample. The input is sorted: one, three, four, seven, nine, twelve, fifteen. With x equal to eight and K equal to three, print the three values closest to x in ascending order, preferring the smaller value on equal distance. "K closest" points to P1, but "sorted" points to P2, the counter-signal in the table [S050, S051].

The distances to eight are seven, five, four, one, one, four and seven. The closest are seven and nine, at distance one. The third is a tie between four and twelve at distance four, and the smaller value wins, so the answer is four, seven, nine.

The candidates are a size-K max-heap keyed by distance and value over all n values, at n log K, or `lower_bound` on x followed by expanding a window left or right K times, at log n plus K [S050, S051]. The heap is correct but rejected, because it ignores sortedness and reads every value. The window starts empty at the lower bound position. K times, it compares the value just left of the window with the value just right of it and grows toward the closer one, going left on a tie because that value is smaller. When one side runs out, it grows the other. The window always holds the closest values seen so far, because the next-closest value is always at one of its two borders. Both versions print four, seven, nine.

## Practising the choice

Three practice problems from the lesson let you rehearse the decision rather than the code: one about a K-th smallest value over a long log, one about the K best students by some score over repeated rows, and one about a running answer after each new score. For each, say the proposal card out loud before coding: the signals, two candidates, the one you reject and why, the algorithm, its cost, and two tests. Then compare with the questions.

## Misconceptions to avoid

A max-heap of everything for the K largest costs n log n time and linear memory, while a size-K min-heap costs n log k and k memory [S050]. `priority_queue` is a max-heap by default, not a min-heap [S018]. `nth_element` does not sort the first K; it only partitions [S050]. It is not guaranteed linear either; it is linear on average, and quickselect's worst case is quadratic [S050]. And a heap is not always best for K problems: sorted input calls for a window, and K close to n calls for a sort [S050, S051].

## Recap

The K signal shows up as top K, K-th, closest K, a stream, or "repeatedly take the largest" [S059]. The four tools are a full sort at n log n, a size-K heap at n log k with k memory that also works on streams, `nth_element` at linear average time with unordered sides, and `partial_sort` with a sorted front [S050]. For the K largest, use a min-heap of size K; `priority_queue` is a max-heap until you give it `std::greater`, and the full tie order belongs in the comparator [S018, S050]. K sorted sources merge through a heap of heads in N log K [S050, S018]. And when the input is sorted, use a `lower_bound` window, and when K is close to n, just sort [S050, S051].
