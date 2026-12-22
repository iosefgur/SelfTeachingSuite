---
id: L08
title: "Sorting, searching & bits"
minutes: 21
sources: [S004, S005, S014, S018, S021, S034, S035, S037, S046]
---
## What interviewers really ask

Welcome to the lecture on sorting, searching and bits. Here is a surprise to start with: interview sorting questions are rarely "implement merge sort". Much more often they are "notice which property of the data makes sorting cheap, or unnecessary". CTCI's advice is to run through the list of algorithms you know and test each against the data. Ages, for example, fall in a small range, so one bucket per year sorts them in linear time [S021].

We have five parts today. First, the trade-offs between sorting algorithms and the C++ calls that implement them. Second, an honest look at quicksort, where two statements in CTCI need correcting. Third, binary search and its variants. Fourth, interval problems. And fifth, bit manipulation, which for a C programmer is mostly review plus a set of traps.

## Sorting trade-offs

CTCI reviews five algorithms [S021]. Bubble sort and selection sort take quadratic time and constant extra space. Merge sort is always n log n but needs linear extra space. Quicksort is n log n on average but quadratic in the worst case. And radix sort runs in k times n for k digit passes [S021].

A broader comparison adds a few more [S037]. Insertion sort is linear in the best case, on already sorted input, but quadratic on average; it uses constant space and is stable. Heapsort is n log n in every case with constant extra space, but it is not stable. Introsort, which we will meet in a moment, is n log n in the worst case too, with logarithmic stack, and is not stable [S037].

What does stability mean, and why should you care? A stable sort keeps equal keys in their input order. That matters when you sort by several keys in turn. Say a list of orders is already sorted by date, and you now sort it by customer. With a stable sort, orders from the same customer stay in date order [S037].

There is a lower bound to remember: no sort that works by comparing elements can beat n log n on average [S037, S021]. Radix sort and counting sort escape the bound because they never compare two elements [S021, S037]. Counting sort, for keys between zero and k, works in three passes. Build a histogram of the keys. Turn it into prefix sums, so each key knows where its block starts. Then place the items, scanning the input backwards. The backward scan is what makes it stable. It costs n plus k in time and space, so it pays off only when k is not much larger than n [S037].

One more fact about heaps that surprises people: building a heap bottom-up, Floyd's method, is linear. Building it by inserting the items one at a time costs n log n [S037].

Now the C++ mapping. `std::sort` is introsort: quicksort that switches to heapsort when the recursion gets too deep. It is n log n in the worst case and it is not stable. GNU's and LLVM's libraries both use it [S037]. `std::stable_sort` is the stable one. `std::partial_sort` gives you the top k in order, and `std::nth_element` performs selection in average linear time [S021, S037]. So for the order example, the right call is `stable_sort` by customer; `sort` would scramble the dates within each customer.

Finally, size hints are clues. "A twenty gigabyte file" with two gigabytes of memory signals an external sort: sort memory-sized chunks, then merge them k ways. "Four kilobytes of memory for values up to thirty-two thousand" signals a bit vector, one bit per possible value [S021].

## Quicksort, honestly

Here the sources disagree, and the disagreement is instructive. CTCI's Big O chapter gives quicksort's best case as linear when all the elements are equal, and adds that this depends on the implementation [S004]. CTCI's sorting chapter gives its memory as logarithmic [S021]. Both statements hold only for some implementations [S037].

Let us look at three partition schemes on an array where every key is equal. The Lomuto scheme takes the last element as pivot and scans once from left to right, moving every key that is less than or equal to the pivot to the left. With all keys equal, every key qualifies, so each split is n minus one against zero. That is the worst case, quadratic [S037]. The Hoare scheme scans from both ends and stops on keys equal to the pivot. The two scans meet in the middle, so the splits are even and the cost is n log n [S037]. And the three-way scheme, the Dutch national flag partition, splits into less-than, equal and greater-than. The whole equal block is finished after one pass, so on this input it is linear [S037]. So "linear best case for all-equal keys" is true only for three-way partitioning. With the textbook Lomuto scheme, the same input is the worst case [S037].

Memory is the second correction. Quicksort's extra memory is its recursion stack. If it recurses into both sides, a run of lopsided splits nests n calls deep, which is linear stack. The trick is to recurse into the smaller side and loop on the larger side. Then the depth stays logarithmic even in the worst case [S037]. The book's logarithmic memory assumes good pivots or this trick [S021, S037].

The lesson includes a program that measures all this. It sorts arrays of one thousand and two thousand equal values with four variants and counts comparisons and the deepest recursion level. Doubling n multiplies Lomuto's comparisons by four, from about half a million to about two million, which is the signature of quadratic growth, and its depth equals n. The Lomuto variant with smaller-side-first recursion does exactly the same comparisons, so the time is still quadratic, but its depth stays at one. Hoare's comparisons roughly double, with a depth of eleven or twelve. Three-way's comparisons exactly double, one per element, with a depth of two.

One more practical point: a first-element or last-element pivot is bad on already sorted input. Use the middle element, a random pivot, or the median of three [S037].

## Binary search variants

Binary search is simple in idea and error-prone at the boundaries: whether the loop condition is less-than or less-than-or-equal, and whether you move to mid plus one or mid minus one [S021]. Three habits keep it correct.

First, compute the midpoint without overflow. Adding low and high and halving can overflow an int on a huge array. Write low plus half of high minus low, or use C++20's `std::midpoint` [S021]. Second, for the first or last occurrence, keep searching after a match: record the index, then continue to the left, or to the right. The standard library already offers these variants for sorted ranges. `lower_bound` finds the first element not less than x, `upper_bound` finds the first element greater than x, `equal_range` gives both ends at once, and `binary_search` simply answers yes or no [S021]. Third, think beyond binary search. Sometimes a hash table or a search tree is the better structure, and sometimes the thing you binary-search over is the answer itself [S021]. The lesson's integer square root exercise is an example: you search for the largest r whose square does not exceed n, and you have to make the comparison itself overflow-safe; work out how in the exercise.

A harder variant is the rotated sorted array, such as fifteen, eighteen, twenty-two, three, five, nine, twelve. At every split, at least one half is in normal order. Check whether the target lies inside that ordered half and go that way; otherwise go the other way. With distinct values this stays logarithmic. With many duplicates, a low element equal to the middle element tells you nothing, you may have to search both halves, and the search degrades to linear [S021].

## Worked problem one: binary search in practice

In the first worked problem we take a sorted array that may contain duplicates: one, two, two, two, five, seven, nine. We want the first and last index of the target two, how often it occurs, and the index of the first element at least six. We also search the rotated array we just met. The detail that matters in the statement is the word "sorted". CTCI says every detail is there for a reason, and sorted input points to binary search [S005, S021].

By hand: the run of twos covers indices one to three, so first is one, last is three, and the count is three. The first element at least six is seven, at index five. In the rotated array, five is at index four, and sixteen is absent.

The brute force is a linear scan. Binary search does better because sorted order lets each comparison discard half the range. For "first occurrence" we keep an answer variable starting at minus one. If the middle element is smaller than the target, we move low past it. Otherwise, if it equals the target we record it, and in either case we move high below it, so the search keeps going left. "Last occurrence" mirrors this. The count comes from `equal_range` and "first at least x" from `lower_bound` [S021]. Each query costs logarithmic time and constant space.

One implementation detail is worth hearing in words. The indices are kept as signed ints on purpose. With an unsigned size type, high would be "size minus one", and for an empty array that wraps around to a huge value. That is the unsigned underflow hot spot from the testing step [S005]. The test step uses assertions for the empty array, a single element, targets outside the range and an unrotated array, and it cross-checks the hand-written search against `lower_bound` for every target from zero to ten. In production, you would simply call the library functions [S021].

## Intervals

Two techniques cover most interval questions. The first is the event sweep. Turn n intervals into 2n endpoint events, tagged plus one for an opening and minus one for a closing. Sort them, and walk through them with a counter of currently open intervals. The cost is n log n, dominated by the sort [S034]. Changing what you track gives different answers. The total length of the union adds each gap while the counter is positive [S034]. As our own derivations from the same sweep, the largest value the counter reaches is the maximum overlap, which is also the minimum number of meeting rooms, and a merged interval ends each time the counter drops back to zero [S034].

Ties decide the answer. At equal coordinates, the order of openings and closings changes the overlap count, though not the union length. For half-open intervals that may touch, process closings before openings. For closed intervals, process openings first [S034].

The second technique is greedy by earliest finish. To pick the largest set of pairwise non-overlapping intervals, sort by end time, repeatedly take the interval that finishes first, and skip everything that overlaps it. It is optimal: every interval it skips contains the chosen finish time, so any solution can contain at most one of them. It costs n log n [S035]. Greedy by earliest start, or by shortest length, is not optimal. And if the intervals carry weights, greedy fails and you need dynamic programming over the intervals sorted by finish time [S035].

## Worked problem two: the interval toolkit

The second worked problem asks three questions. One: merge overlapping closed intervals. Two: how many rooms do half-open meetings need, where a meeting ending at ten frees its room for one starting at ten? Three: what is the largest number of pairwise non-overlapping half-open intervals? The crucial clarifying question is whether the endpoints are closed or half-open, because that decides the tie-breaking [S034].

For merging, one to three, two to six, eight to ten, nine to twelve and fifteen to eighteen become one to six, eight to twelve and fifteen to eighteen. For the rooms, a meeting from zero to thirty overlaps one short meeting at a time, while the short meetings only touch each other, so two rooms suffice. For the third question, six intervals allow a best choice of three.

All three brute forces compare pairs or try subsets. All three optimized versions follow one pattern: sort first, then make one linear pass [S034, S035]. To merge, sort by start, keep a current interval, extend its end while the next start does not exceed it, and otherwise emit it and start a new one; this is our derivation from the sweep [S034]. For rooms, build the events, sort them so that a closing comes before an opening at the same time, sweep, and report the largest counter value; the implementation encodes a closing as minus one, so a plain sort of time-and-delta pairs puts it first. For the third question, sort by end and take an interval whenever its start is at least the end of the last one taken [S035].

The tests show why details matter. Closed intervals that touch, such as one to two and two to three, merge into one. Half-open meetings that touch need only one room. One long interval containing two short ones needs two rooms. And the earliest-start counterexample, a long interval from zero to ten with two short ones inside it, gives one interval greedily by start but two by finish [S035]. If you swap the tie rule in the event encoding, the room count for the example becomes three, so that line is the first thing to check.

## Bits for C programmers

For a C developer, bit manipulation is review. The interview value lies in the mask recipes and in the C and C++ traps that CTCI, written for Java, does not cover [S014].

The masks first. To read bit i, shift right by i and AND with unsigned one. To set it, OR with one shifted left by i. To clear it, AND with the complement of that mask. To update it to a value v, clear it and then OR in v shifted by i. CTCI's advice is to derive these from the AND, OR and XOR identities rather than memorize them [S014]. In two's complement, minus x equals the complement of x plus one, and all ones is minus one [S014].

Now the shifts, where C++ differs from Java. C++ has no unsigned shift operator like Java's triple right shift. Right-shifting a negative signed value was implementation-defined before C++20 and is arithmetic since C++20, so it copies the sign bit: minus sixty-four shifted right by three gives minus eight. Shifting by the bit width or more is undefined behaviour, so shifting a 32-bit int by thirty-two or more is undefined, and left shifts that push a bit into the sign position of a signed int overflowed before C++20. The cure is simple: do bit work on unsigned types, with masks built from unsigned one and fixed-width types such as `uint32_t` [S014].

C++20's `<bit>` header adds ready-made tools [S018, S046]: `popcount` counts set bits, `countr_zero` and `countl_zero` count trailing and leading zeros, `has_single_bit` tests for a power of two, and `bit_width` and the rotations round it out. Three of these, `popcount`, `countr_zero` and `has_single_bit`, accept only unsigned integer types, so calling `popcount` on minus one as an int does not compile [S046]. Two edge cases are defined: `countr_zero` of zero returns the bit width, and `has_single_bit` of zero is false [S046].

The classic identity is n AND n minus one, which clears the lowest set bit. The result is zero exactly when n is a power of two, or when n is zero [S014]. So the full test is "n is non-zero and n AND n minus one is zero", or simply `has_single_bit` [S014, S046]. The same identity gives Kernighan's bit count: keep clearing the lowest set bit and count the rounds, one per set bit [S014]. For example, one hundred and four is binary 0110 1000; AND it with one hundred and three and bit three disappears, leaving ninety-six.

XOR has two key identities: x XOR x is zero, and x XOR zero is x [S014]. They give two classics. If every value in a list appears twice except one, XOR all of them; the pairs cancel and the single value remains, in linear time and constant space. And the number of bits you must flip to turn a into b is the population count of a XOR b. For twenty-nine and fifteen that is two [S014]. Finally, a bit vector stores one bit per possible value: `std::bitset` when the size is known at compile time, a vector of bool otherwise [S021, S018].

The third worked problem applies all of this to the value one hundred and eighty, binary 1011 0100. It has four set bits, two trailing zeros, and it is not a power of two, while sixty-four is. Setting bit zero gives one hundred and eighty-one, and clearing bit seven gives fifty-two. The tests check zero, one, the top bit and all ones, and confirm that `countr_zero` of a 32-bit zero is thirty-two [S046].

## Recap

Choose a sort by what it guarantees: stability with `stable_sort`, a worst-case bound with introsort or heapsort, memory, or a non-comparison sort when the key range is small [S037, S021]. Quicksort's behaviour depends on its implementation: all-equal keys are quadratic with Lomuto, n log n with Hoare and linear with three-way partitioning, and the stack is logarithmic only with smaller-side-first recursion [S037]. For binary search, use an overflow-safe midpoint, keep searching after a match, prefer the library's bound functions, and remember that duplicates can make rotated search linear [S021]. For intervals, sort and then sweep with a counter, with ties decided by closed versus half-open, or take greedily by earliest finish [S034, S035]. And for bits, use unsigned types, guard the power-of-two test against zero, and let XOR cancel pairs [S014, S046].
