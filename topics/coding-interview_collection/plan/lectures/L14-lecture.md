---
id: L14
title: "Beating O(n²): hash, sort or prefix sums?"
minutes: 20
sources: [S001, S005, S010, S013, S014, S021, S033, S037, S039, S051, S056, S058, S059]
---
## The most common optimisation in interviews

Welcome to the lecture on beating quadratic time. If you have done a few practice interviews, you know the moment: you have a correct first idea, it has two nested loops over the same array, and the interviewer asks, "can you do better?" This lesson is about that moment. We already know the tools. Lesson two gave us hash tables, with expected constant-time insert and lookup, and lesson eight gave us sorting, at n log n for comparison sorts. Today's question is which one to pick, and when to pick something else entirely. That is principle six on our decision list: optimise a quadratic array problem with a hash map or set, or with sorting [S059].

We work with the usual six steps, understand, examples, break down and design, analyze, implement and test, and we present our choice with the proposal card [S001][S005].

There are five parts. First, the nested-loop signal and its bottleneck. Second, a careful comparison of hashing and sorting. Third, canonical keys and counting arrays. Fourth, the prefix sums plus hash map pattern. And fifth, cases where neither hashing nor sorting is the best answer. Then three worked problems.

## The nested-loop signal

The signal is a first idea made of two nested loops over the same array. The question usually sounds like one of these: is there a pair with some property, is there a duplicate, does the complement of this value exist, or can you group the equal things [S059].

Use the BUD idea from lesson one, which stands for bottlenecks, unnecessary work and duplicated work. Here the bottleneck is almost always the inner loop, and the inner loop is almost always searching for something [S005]. There are two standard ways to remove a search [S005][S010].

The first way is to replace the search with a lookup. Keep everything you have already seen in a hash set or hash map, so the question "have I seen x?" costs expected constant time.

The second way is to replace the search with order. Sort the data first, so that equal or close items become neighbours, and then one linear scan, or two pointers from lesson three, finds them.

Why bother? With n around a hundred thousand, a double loop is around ten to the ten steps. The table of input sizes we use in this course says that size calls for n log n or better, and that is exactly what hashing and sorting give [S056].

## Hash or sort?

Both tricks remove the inner loop, but they are not interchangeable. Let us compare them along six questions. The comparison itself is our own derivation from the cited facts.

Time. A hash map gives expected linear time over the whole input, but a single operation can be linear in the worst case, when many keys collide [S039]. Sorting with introsort, heapsort or merge sort is n log n even in the worst case [S037].

Extra memory. The hash table needs memory proportional to n [S039]. Sorting in place, with heapsort or introsort, needs only constant or logarithmic extra memory [S037].

Output order. Hash iteration order is unspecified. That is why this course has a rule: sort before you print anything from a hash container. Sorting, of course, gives you ordered output for free.

Closeness. Questions like "within distance w" or "closest pair" cannot be answered by hashing, which only knows about equality. In sorted order, close values are neighbours, and neighbours answer the question [S021].

Original indices. A hash map keeps them, because you can store value to index. Sorting loses them, unless you sort pairs of value and index [S051].

Determinism. The worst case of hashing depends on how the keys happen to be distributed. Sorting is always n log n [S037].

From this we get two rules of thumb. If you need the original positions, or you must process a stream in a single pass, use a hash. If you need ordered output, little memory, or "close but not equal", sort.

## Canonical keys and counting arrays

A whole family of problems says "group the things that are equal up to rearrangement". Anagrams are the classic example. These become hash problems as soon as each item is mapped to a canonical key, a representative that is the same for every member of the group. For a word, the canonical key can be its letters in sorted order, or its letter-count signature. Equal keys mean the same group [S010].

When the alphabet is small and fixed, say twenty-six lowercase letters, you do not even need a hash map. A counting array with one slot per letter replaces it, using space proportional to the alphabet and no hashing at all [S010]. The anagram check in Cracking the Coding Interview is solved both ways: by comparing the sorted strings, which is simple, or by comparing count arrays, which is faster [S010].

Mind the cost of the key. Sorting the characters of a word of length L costs L log L. Building a count signature costs L plus the alphabet size [S010].

## Prefix sums with a hash map

The next pattern is an extension. It is not one of the ten rules on our decision list, but it appears often enough to deserve its own place [S058].

Define a prefix array. The first prefix is zero, and each next prefix is the previous one plus the next element. Now the sum of any contiguous segment is simply the difference of two prefixes, so after linear preprocessing every range-sum query costs constant time. The trick works for any operation that can be undone, for example exclusive or [S058].

Combine prefix sums with a hash map and you can answer "how many segments sum to K?" in a single pass. Walk through the array keeping the running prefix. At each position, every earlier prefix equal to the current prefix minus K marks the start of a segment that sums to K. So you add the stored count for that value, and then record the current prefix in the map [S058][S013].

There are two hot spots [S058]. First, seed the map with prefix zero, with a count of one. Without the seed, segments that start at the very first element are missed. Second, use 64-bit sums when the values are large.

The same idea works on trees. In the paths-with-sum problem from Cracking the Coding Interview, you keep a running sum along the path from the root and a map of prefix counts, and you undo your entry on the way back up [S013].

Why not a sliding window, from lesson three? Because once values can be negative, growing the window no longer only increases the sum, and the window has no safe rule for when to shrink [S033].

## When neither is best

Sometimes an identity beats both tools. Suppose every value appears exactly twice except one. Exclusive-or all the values together, and the result is the odd one out, because x exclusive-or x is zero, and x exclusive-or zero is x [S014]. That is linear time, constant space, no table and no sort.

A second example: two huge files that are already sorted, and you want the values they share. Ask which of the structures from the table the sortedness and the memory limit point to. The lesson leaves this one as a practice problem.

## Worked problem one: two readings within w

A sensor writes the timestamps of its readings, whole seconds, in arbitrary order. Are there two readings whose timestamps differ by at most w? If so, print one such pair.

Understand. We ask: how many readings? Up to a hundred thousand. Can timestamps repeat? Yes, and a difference of zero counts. Is w at least zero? Yes. If several pairs qualify, which do we print? The first one in sorted order. And we underline the detail that matters most: "at most w". This is closeness, not equality [S005].

Examples. Take fifty, twelve, thirty-three, ninety, forty-one and seven. Sorted, they are seven, twelve, thirty-three, forty-one, fifty and ninety, and the gaps between neighbours are five, twenty-one, eight, nine and forty. With w equal to five, the answer is yes, seven and twelve. With w equal to four, the answer is no.

Design. The signals are pairs over an unordered array with up to a hundred thousand items, so the nested loop would be around five billion pair checks, too slow [S056]. And "differ by at most w" is a closeness test. The two candidates are a hash set of timestamps and sorting with a neighbour scan [S059]. The hash set can answer "is this exact value present?" for one difference at a time, so to test "within w" it would probe up to two w plus one values per reading. That is n times w, which explodes when w is large [S039]. So we reject it. Sorting makes close values adjacent, and here is the key argument: if any pair is within w, then some adjacent pair in sorted order is too, because the gap to your nearest neighbour is never larger than the gap to anyone further away [S021].

The best conceivable runtime is linear, since every reading must be read. Sorting gives n log n, which is fine for a hundred thousand [S056].

Analyze. Brute force is quadratic time and constant space. Sort and scan is n log n time, plus linear space for a copy, or constant if the caller lets us sort their data in place [S037].

Implement. The function takes the timestamps by value, so it sorts its own copy and the caller's data is not reordered. It returns nothing if there are fewer than two readings. Then it sorts and walks the neighbours from the second element on, returning the first pair whose gap is at most w. The program prints "yes, seven and twelve" for w five, and "no" for w four.

Test. The loop compares only neighbours, which is enough because of the sorted order. The index starts at one, so the previous element always exists, and it counts upward, so there is no unsigned underflow [S005]. Special cases: one reading gives no; two equal stamps with w zero give yes.

## Worked problem two: the longest run of consecutive integers

Given unsorted integers, find the longest set of values that form a run, x, x plus one, x plus two, and so on, regardless of their positions in the array, and report its length and first value.

Clarifying questions: duplicates count once; empty input gives length zero; ties go to the smallest start; and n can reach a million.

Example: fourteen, three, fifteen, two, a hundred, four, thirteen, sixteen, one, five. The runs are one to five, of length five; thirteen to sixteen, of length four; and a hundred alone. The answer is length five, starting at one.

Design. The signals are consecutive values over an unsorted array with up to a million elements, which asks for n log n or linear time [S056]. Candidate one: sort, then scan for steps of plus one, skipping duplicates. Candidate two: a hash set, where you start counting only at a value whose predecessor is absent, and then walk up through x plus one, x plus two, and so on [S059]. The brute force, which for each value searches the array for the next value, is quadratic or worse, and is rejected. Between the two real candidates, neither is wrong. Sorting is n log n and needs no extra memory if we may reorder the data. The hash set is linear expected time but uses linear memory and has a linear worst case per operation [S039][S037]. So the lesson implements both and compares them.

Why is the hash version linear? Because a walk starts only at the bottom of a run, so every value is visited by an inner walk at most once [S039].

Implement. Both versions use the same tie rule: longer wins, and on equal length the smaller start wins. The sort version skips a duplicate without resetting the run, extends the run on a step of exactly one, and otherwise starts a new run. The hash version builds an `unordered_set` from the input, and then, importantly, iterates over the input vector, not over the set. Iterating the set would make the tie-breaking depend on an unspecified order. Both print length five, from one.

Test. One hot spot is the expression x plus length, which could overflow for values near the largest integer, so state your range assumption. Another is that duplicates must not reset the run in the sort version. A special case: seven, seven, seven gives length one, from seven, in both versions. A refactoring note: if the data may be reordered and memory is tight, prefer the sort version [S037].

## Worked problem three: the longest balanced zero-one segment

We have a line of zero and one flags, for example pass and fail results. Find the longest contiguous segment with as many zeros as ones, and print its length and start index. Empty input gives zero, ties go to the earliest start, and n can reach a million, so we want linear time.

Here is the transformation that makes it easy: map every zero to minus one. Now a segment is balanced exactly when its sum is zero. Take the flags one, one, zero, one, zero, zero, one, one, one. With zeros as minus one and the prefix starting at zero, the prefixes are zero, one, two, one, two, one, zero, one, two, three. Positions zero and six have equal prefixes, so the segment from position zero up to position six, of length six, is balanced. Other equal pairs also give length six but start later.

Design. The signals are "contiguous segment" and "equal counts", a segment property that is a difference of prefixes. The values are effectively plus and minus one, so a sliding window has no monotone rule for shrinking [S033]. The brute force tries all segments with a running tally, quadratic time. The real candidate is prefix sums plus a hash map that stores the first position where each prefix value appeared [S058]. Sorting is rejected because it destroys the contiguous structure; positions matter here [S051]. The brute force is kept only as a checker.

The outline: keep a running sum, plus one for a one and minus one for a zero. Seed the map so that prefix zero was first seen at position zero. At each position, if the current prefix was seen before, the segment from that earlier position to here is balanced; keep the longest, updating only on a strictly longer one. If the prefix is new, record its position.

Analyze. Brute force is quadratic time and constant space; prefix plus hash is linear expected time and linear space. And notice that the prefix always lies between minus n and n, so a plain vector of size two n plus one could replace the hash map: a counting array instead of a hash, just as with canonical keys [S010].

Implement and test. The map stores only the first index of each prefix, which is the weird-looking line: overwriting it would shorten the segments. The seed is a hot spot, because without it segments starting at position zero are lost [S058]. The strict comparison gives the earliest start among ties in both functions. Small cases: one, one gives zero; zero, one gives two, starting at zero. Both functions print length six, start zero.

## Common misconceptions

Five misconceptions to avoid. "Hash lookups are always constant time": they are expected constant, and a single operation can be linear in the worst case [S039]. "Hashing always beats sorting": sorting wins on memory when done in place, on ordered output, and on a guaranteed worst case [S039][S037]. "Sorting keeps the original positions": it loses them, so sort value and index pairs or use a hash map when indices are the output [S051]. "The prefix map needs no seed": without prefix zero, segments starting at the first element are missed [S058]. And "I can print the hash set's contents as the answer": iteration order is unspecified, so sort the output first, by the course rule.

## Recap

When your first idea is a nested loop over one array, the inner loop is a search, and you remove it either with a lookup in a hash container or with order from sorting. Hashing is expected linear time with linear memory, no order and kept indices; sorting is n log n, can work in place, gives order, and makes close values neighbours. Canonical keys, such as sorted letters or count signatures, turn "equal up to rearrangement" into a hash key, and small alphabets need only a counting array. Prefix sums with a hash map count segments with a given sum in one pass, as long as you seed the map with prefix zero. And sometimes an identity like exclusive-or, or a merge walk over sorted data, beats both on memory.
