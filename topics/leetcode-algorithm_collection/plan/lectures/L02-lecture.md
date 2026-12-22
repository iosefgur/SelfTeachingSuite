---
id: L02
title: "What is given: sorted input or a narrow value range"
minutes: 18
sources: [S002, S003, S004, S024]
---
## Step two: what do I get for free?

Welcome back. In the first lecture, step one, Scale, told us which classes of method are fast enough. Today we move to step two, which asks: what is given? Two questions matter most here. First: is the input sorted, or am I allowed to sort it? Second: are there only a few different values? A "yes" to either question often decides the whole method, and today you will see four tools that come from those two answers: library binary search, your own binary search, two pointers, and counting by value.

## Sorting, and searching by halving

Sorting a vector with `std::sort` costs order N log N [S004]. From the first lecture you know that this fits up to about half a million elements, so sorting is almost always affordable.

Often you want to sort by your own rule. Then you pass a comparator: a small function that answers one question, "must a stand before b?". In C++ we usually write it as a lambda, a function without a name, right inside the call. Two rules about comparators. First, for two equal elements the answer must be false. So your comparator uses strict "less than" or strict "greater than", never "less than or equal". With "less than or equal" the behaviour is undefined, and the program may even crash [S004]. People think this only affects equal elements, so it cannot matter. But equal elements are exactly the problem. Second, `std::sort` is not stable: elements that count as equal may come out in a different order than they went in [S004].

Once the data is sorted, you can find a position with about log base two of N comparisons [S003]. The library gives you two functions. `lower_bound` returns the first element that is greater than or equal to the key. `upper_bound` returns the first element that is strictly greater than the key. Both return an iterator; subtract the beginning of the vector to get an index. If no such element exists, you get the end iterator, so check before you read from it. And of course the range must be sorted [S003].

Here is a picture to hold in your head. The sorted list is two, four, four, four, seven, nine. For the key four, `lower_bound` lands on index one, the first four. `upper_bound` lands on index four, the seven, which is the first value above four. The difference, four minus one, is three, and that is exactly how many fours there are [S003]. So counting equal values in sorted data costs two binary searches.

The lesson's first worked problem uses exactly this. It is LeetCode thirty-four. In our words: a sorted list may contain repeated values; for a target, return the index of its first copy and of its last copy, or minus one twice if it is absent, and do it in order log N. Step one says N is up to a hundred thousand, so even a linear scan would fit the budget, but the task insists on log N. Step two decides: the list is sorted, so we halve. The first index is `lower_bound`, and the last index is `upper_bound` minus one. Step five catches the trap: if the target is absent, both bounds land on the same position, so we compare them first and only then report. An empty list is covered automatically, because its beginning and end are the same. The same program also sorts a list of players with a comparator: more points first, and when points are equal, the smaller id first. The comparator checks points with "greater than", and only if the points are equal does it fall back to comparing ids with "less than". Both are strict.

## Writing the search yourself: the half-open range

The library needs a container. Later in this course you will search in places where no container exists, for example over possible answers. So you must be able to write the loop yourself, without index errors.

The secret is to use one convention always: the half-open range. We keep two numbers, lo and hi. lo is inside the range, hi is just outside. At the start, lo is zero and hi is n, not n minus one. While lo is less than hi, take the middle, computed as lo plus half the distance from lo to hi. If the middle element is smaller than the key, the middle is too small and can be dropped, so lo becomes middle plus one. Otherwise the middle may be the answer, so we keep it: hi becomes middle. When the loop ends, lo equals hi, and that is the answer.

Why does this work? Remember one sentence, the invariant, which is true before and after every round: everything to the left of lo is smaller than the key, and everything from hi onwards is greater than or equal to the key. At the start both parts are empty, so the sentence is trivially true. Each branch keeps it true: we only move lo past an element that is smaller than the key, and we only move hi to an element that is at least the key. At the end lo and hi meet, so lo is exactly the border, the first element greater than or equal to the key [S003].

Three small questions, and their answers. Why does hi start at n? Because if every element is smaller than the key, the right answer is n, and the loop can only return values between the first lo and the first hi. If hi started at n minus one, the answer n would be impossible. Why compute the middle as lo plus half the distance, instead of lo plus hi divided by two? Because for huge indices, lo plus hi can overflow [S003]. And why does the loop stop? Because the middle is always strictly smaller than hi, so every round makes the range smaller.

Do not simply believe a binary search; test it. The lesson's second program compares its own version against the library for every key from zero to twelve, on four little lists: an empty one, a single element, three equal values, and a longer list with repeats. Fifty-two checks, zero wrong. For key twelve in the last list, which is bigger than every element, it returns seven, the size of the list, exactly as the invariant promised.

## Two pointers from both ends

The third tool. The data is sorted, and you need two elements whose sum is a target T. The brute force tries all pairs, which is order N squared.

Instead, put one pointer, l, on the smallest element and another, r, on the largest. Look at their sum. If it is too small, move l one step to the right. If it is too large, move r one step to the left. If it is equal, you have found the pair.

Why is it safe to leave a value behind for good? Suppose the sum of a at l and a at r is smaller than T. At this moment a at r is the largest value still in the game. So if a at l is too small even with the largest possible partner, it is too small with every partner. We can drop it forever. The other case is the mirror image: if the sum is too large, a at r is too large even with the smallest partner that remains. Every move drops one value, so there are at most N moves in total: order N after sorting [S002]. Notice that the argument needs sorted data. Without sorting, a at r is no longer the largest value, and the whole reasoning collapses.

The lesson's third worked problem builds on this. It is LeetCode fifteen, often called three sum. In our words: from a list of integers, report every group of three elements at different positions whose sum is zero, and report each group of three values only once. In our version N is at most two thousand. Step one: three nested loops visit about one point three billion groups, which is too many, but N squared is four million, which fits. Step two decides: the list is not sorted, but it is sortable, because the task wants values, not positions. And sorting costs less than N squared. Step three: the brute force's third loop searches for one value again and again; two pointers on the sorted rest replace both the second and the third loop. So the program fixes the first value with an ordinary loop, and then runs the two pointers on everything to its right. Step five: equal values must be skipped, or the same group appears twice. So if the first value equals the previous first value, we skip it; and after finding a group, we move the left pointer past any copies of the same second value. Sums stay within a few hundred thousand, so `int` is enough. On a list containing several repeats, the program finds four groups, for instance minus three, minus two and five. A list of five zeros gives exactly one group, and a list of only two elements gives none.

## Narrow range: the value is the index

Now the second question of step two: are there only a few different values? If all values lie in a small range, you do not need to search at all. You use the value itself as an index into a frequency vector, and you add one to the entry for that value. One step per element, order N in total.

For lowercase letters, the vector has twenty-six entries, and the index is the character minus the letter a. So a becomes zero and z becomes twenty-five. What about negative values? You add an offset. Suppose scores go from minus thirty to thirty. Use sixty-one entries and store each value at the value plus thirty. Then minus thirty lands on index zero and thirty lands on index sixty, and no index is out of range. The lesson's fourth program does both: it counts the letters of the word "bookkeeper", and finds three e's, two k's and two o's. Then it counts days per temperature, with its own offset. And here is a free gift: when you read the frequency vector from left to right, the values come out in sorted order, although you never called sort.

## Presence or count, and how narrow is narrow?

Sometimes you only need to know whether a value was seen, not how often. Then a `std::bitset` is enough. It stores a fixed number of bits, and each bit says yes or no. You switch a bit on with `set`, read it with `test`, and count the bits that are on with `count` [S024]. The size of a bitset must be known when you compile. For a size you read at run time, use a vector of bool instead [S024].

But one bit cannot count. If a value occurs three times, its bit is simply on [S024]. The lesson's fifth program shows this. It checks a code in which each digit from one to nine may appear at most once, which is a typical "seen before" question, and a bitset of nine bits does it neatly. Then it calls `set` four times on the digits four, four, seven, four, and asks for `count`. The answer is two, not four. So the rule is: a bitset for yes or no, a frequency vector for how many.

When is a range narrow enough? Compute the memory: the size of the value range times four bytes for an `int`. Values up to twenty-six: about a hundred bytes, no problem. Values up to a million: about four megabytes, still fine. Values up to a billion: four gigabytes, far too much. Then you sort instead, or you use a hash map, which comes in lecture four. And note: it is the range of the values that matters here, not N.

## The trap: I can sort it, so I will

Let me end with the most common mistake of step two. Sortable means: sorting does not lose the answer. Suppose a task asks for the original positions of two values. After `std::sort` you still have the values, but their positions are gone [S004]. There are two ways out. You can sort pairs of value and index, so that each value carries its position along [S004]. Or you do not sort at all, and remember the values in a container, which is step three and the subject of lecture four.

So before you sort, ask: does the answer contain an index, or does it depend on the original order?

## Putting step two together

Let me run step two aloud on a few short situations, so that you hear how the questions lead to a tool.

First situation. You get a sorted list of a hundred thousand values and many questions of the form "how many values lie between x and y?". The list is sorted, so we halve. The values at or above x start at `lower_bound` of x. The values above y start at `upper_bound` of y. The difference of the two positions is the count, and each question costs two binary searches [S003].

Second situation. You get a list of words in lowercase letters and must tell, for each word, which letter appears most often. The alphabet is a narrow range of twenty-six values, so a frequency vector of twenty-six entries per word does it in one pass, with no sorting and no map.

Third situation. You get two hundred thousand numbers up to a billion and must find the smallest difference between any two of them. The range is far too wide for a frequency vector: four gigabytes. But the answer contains no position, so the list is sortable. After sorting, the closest pair must stand next to each other, and one pass over neighbouring differences answers the question, in order N log N [S004].

Fourth situation. Same numbers, but now you must report the positions of the two closest values. Sorting the plain values would lose the positions. So either sort pairs of value and index [S004], or wait for the containers of lecture four.

Notice the pattern. In every case, the deciding question was not "which algorithm do I know?" but "what does the input give me, and what does the answer need?".

## Recap

Step two asks two questions: is the input sorted or sortable, and is the value range narrow? `lower_bound` gives the first element at or above the key, `upper_bound` the first above it, and their difference counts the copies, on sorted data only [S003]. When you write the search yourself, use the half-open range with hi starting at n, compute the middle without overflow, and remember the invariant. Two pointers from both ends work because each move drops a value that cannot be part of any further answer, so the scan is linear after sorting [S002]. For a narrow range, count with a frequency vector and mark presence with a bitset, which cannot count [S024]; and never sort when the answer needs the original positions [S004].
