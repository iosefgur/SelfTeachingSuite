---
id: L13
title: "Sorted input & monotone predicates"
minutes: 24
sources: [S001, S005, S033, S039, S051, S059]
---
## Where this lesson fits

Welcome to the lecture on sorted input and monotone predicates. This is one of the lessons about choosing a method, so we are not going to learn a brand new data structure today. Instead we take tools you already have, binary search from lesson eight and two pointers from lesson three, and ask a sharper question: when the problem hands you a signal, which of these tools should you reach for, and when does the obvious rule break down?

The rule we are working with is principle two on our decision list. When the input is sorted, or when a yes or no question is monotone in some number, think of binary search, which costs logarithmic time per query, or two pointers, which cost linear time for a whole pass [S059]. A question like "is a capacity of X enough?" is the typical monotone question: if X is enough, then every larger X is enough too.

As always we solve problems with the six-step method from lesson one: understand, examples, break down and design, analyze, implement, and test [S001][S005]. And we present the choice with the proposal card from lesson eleven: signals, candidate methods, a rejected alternative, the algorithm, the complexity and the tests.

There are five parts. First, the predicate view of binary search. Second, binary search on the answer. Third, the choice between two pointers, binary search and hashing for pair problems. Fourth, the limits of the rule. And fifth, three worked problems that put all of this together.

## The predicate view

Most people learn binary search as "look for a value in a sorted array". That is a special case. The more useful picture is this. Imagine a yes or no function over the positions zero to n minus one, and imagine that its answers look like a row of zeros followed by a row of ones: no, no, no, then yes, yes, yes. Binary search finds the first yes [S051].

Here is the form we use throughout the course. Keep two positions, l and r. They start outside the array: l at minus one, which we treat as a no, and r at n, which we treat as a yes. These two starting positions are sentinels, and the important thing about sentinels is that the function is never evaluated on them [S051]. Then loop as long as r minus l is greater than one. Each time, take the middle m, ask the function about m, and if the answer is yes, move r to m; otherwise move l to m. That is the whole algorithm.

Why does it work? Because of two invariants: the function is no at l and yes at r, at every moment [S051]. At the start that is true by definition of the sentinels. After each step it is still true, because we only move r onto a yes and l onto a no. When the loop ends, l and r are neighbours, so r is the first yes. And if r is still n, there was no yes at all.

One small detail that interviewers love: how to compute the middle. The tempting formula adds l and r and divides by two, and that sum can overflow for large indices. The safe form is l plus half of the distance r minus l, or, in C++20, the library function `std::midpoint` [S051].

Once you see binary search as "first yes of a predicate", the standard library functions become easy to remember. `lower_bound` for a key finds the first element that is greater than or equal to the key. `upper_bound` finds the first element that is strictly greater. And `equal_range` gives you both at once [S051]. They are predicates in disguise. But they come with a precondition: the range must be partitioned by that predicate, which in practice means sorted [S051]. Hold on to that word, precondition. We will come back to it when we talk about limits.

## Binary search on the answer

Now the idea that turns binary search from a lookup tool into an optimisation tool. Many questions ask for the smallest or largest number with some property, and they hide a monotone predicate. "Can the job be done with capacity C?" If capacity C works, any bigger capacity also works. So the answers, as C grows, look like no, no, no, yes, yes, yes, which is exactly the shape binary search needs [S051].

So instead of searching positions in an array, we search values of C in a range from some low value to some high value. For each probe we run a feasibility check, which is usually a single greedy pass over the input in linear time [S051]. The total cost is the number of probes times the cost of the check. The number of probes is the logarithm of the size of the range, so the cost is n times the log of the range [S051].

There is one thing you must say out loud in an interview, and that is the monotonicity argument. It is what makes the search valid. For example: "a schedule that fits within limit C also fits within any larger limit, because no day's load changes." Without that sentence the method is a guess.

How do you spot this pattern? Listen for phrases like "the minimum X such that", "maximise the minimum", or "minimise the maximum", combined with a check you could do greedily if someone told you X [S051]. That combination is the signal.

## Two pointers, binary search, or a hash map

The third part is about pair questions on sorted data, such as "find two values that add up to a target" or "find the pair whose sum is closest". There are three standard methods, and choosing between them is the skill.

The first is two pointers, either from opposite ends of one array or in merge style across two arrays. It costs linear time, n plus m for two arrays, and it is the best choice when one pass answers the whole question [S033]. Why is it linear? Because a monotone property lets each pointer move discard a whole group of candidates safely, and each pointer moves at most n times in total [S033].

The second is one binary search per element or per query. That costs n log m, or q log n for q queries. It is the best choice when you have many independent queries on fixed sorted data, because binary search needs no state carried from one query to the next [S051].

The third is a hash set or hash map. It costs linear expected time, and it is the right tool when the input is not sorted, when you need the original positions, and when the question is about equality only [S039].

So the decision runs like this. Is the data sorted and is there one question? Two pointers. Are there many separate questions on fixed sorted data? Binary search per query. Is the data unsorted, or do you need original indices, and is the question exact equality? Hash map.

## Limits of the rule

The rule "sorted means binary search or two pointers" is a good first thought, but it has limits, and naming them is part of a strong answer.

The first limit is indices. If the input is not sorted and you sort it first, you lose the original positions. When the question says "return the indices", you need to sort pairs of value and index, or use a hash map instead (our derivation from [S051]).

The second limit is output size. If the question asks you to list every pair with some property, the output itself can be quadratic in size, and then no clever search can make the whole algorithm faster than the output (our derivation from [S051]).

The third limit is a check that is not monotone. If feasibility can flip from yes back to no as the number grows, binary search on the answer will quietly return garbage (our derivation from [S051]).

The fourth limit goes the other way: binary search does not always need sorted data. A peak, an element larger than its neighbours, can be found by binary search in an unsorted array (our derivation from [S051]). We will see how in the third worked problem.

The fifth limit is the precondition we flagged earlier. Calling `std::lower_bound` on a range that is not partitioned breaks its precondition, and that is undefined behaviour, not "some position" [S051].

And finally, two pointers on unsorted data work only when there is some other monotone invariant, such as the shrinking range in the container-with-water pattern [S033].

## Worked problem one: the smallest daily page limit

Let us put the ideas to work. We have seven documents with page counts four, eight, three, six, five, two and seven. They must be printed in this order within three days, and a document is never split across two days. What is the smallest daily page limit that makes this possible?

Step one, understand. We ask a few clarifying questions: can a day be empty? Yes. Is the number of days at least one? Yes. Are page counts positive? Yes. And we note the signals: "smallest limit such that", and a yes or no question, "is this limit enough?", that only gets easier as the limit grows. That is principle two, binary search on the answer [S051][S059].

Step two, examples. Try a limit of thirteen. Greedily, day one takes four and eight, twelve pages; day two takes three and six, nine pages; day three takes five and two, seven pages; and the final seven needs a fourth day. Four days: not feasible. Now try fourteen. Day one takes four and eight; day two takes three, six and five, exactly fourteen; day three takes two and seven. Three days: feasible. So the answer is fourteen. Two edge inputs are worth remembering. With one day, the answer is the total of all pages. With at least as many days as documents, the answer is the largest single document.

Step three, design. There are three candidates. We could scan limits upward one at a time, starting from the largest document, until one works. We could binary search the limit between the largest document and the total, with a greedy day count as the check. Or we could write a dynamic programme over documents and days. We reject the linear scan, because if page counts can be as large as a billion, the range of limits is astronomically long. We reject the dynamic programme, because it is correct but slower than the binary search, and unnecessary, since the greedy check is exact. Greedy is safe here because putting a document on the current day whenever it fits never makes the later days worse. The monotonicity sentence is: if a limit fits in the given days, any larger limit fits with the same split.

In predicate form the sentinels are clean. Set l to the largest document minus one, which can never work because the largest document does not fit. Set r to the total, which always works, because everything fits in one day. Then loop while r minus l is greater than one.

Step four, analyze. With n documents and a total of S pages, the linear scan costs n times S. The binary search costs n times log S, with constant extra space. The best conceivable runtime is linear, because we must at least read the documents.

Step five, implement. The program has a feasibility function that walks the documents, keeps a running total for today, and starts a new day whenever the next document would push the total over the limit. It also returns false straight away if a single document exceeds the limit. The search function sets up the two sentinels and runs the predicate loop. The program also keeps the rejected linear scan, but only as a checker. When it runs it reports that thirteen is not feasible, fourteen is, and the minimum capacity is fourteen.

Step six, test. Conceptually, the invariants hold at the start and after every step. One line looks weird: l starts below the range on purpose, and it is never evaluated. The hot spots are the comparison that decides when to start a new day, which must be strict; the day counter, which starts at one, not zero; and the totals, which use a 64-bit type. Then small and special cases: one day gives thirty-five, seven or more days give eight, a single document gives its own size, and the linear scan agrees on the sample.

## Worked problem two: closest pair sum from two sorted arrays

The second problem has two sorted arrays: one, four, six, ten; and two, five, nine, thirteen. For a target, pick one value from each array so that their sum is as close to the target as possible. We try targets twelve and twenty-two.

Clarifying questions: can an array be empty? Then there is no answer. What about ties? Any pair is fine, though our targets have a unique best. The signals are two sorted inputs, a pair, and the word "closest". That points at two pointers or binary search [S033][S051].

Examples. For twelve, ten plus two gives exactly twelve, a difference of zero. For twenty-two, nothing sums to twenty-one or twenty-two, and ten plus thirteen gives twenty-three, a difference of one.

Design. The brute force tries all n times m pairs. The first real candidate is: for each value a in the first array, use `lower_bound` to find target minus a in the second array, and check both that position and its left neighbour. That costs n log m [S051]. The second candidate is two pointers: one pointer starts at the beginning of the first array and one at the end of the second. If the current sum is too small, move the first pointer right; if it is too big, move the second pointer left. That costs n plus m [S033].

What about a hash set of the second array? It answers "is target minus a present?" exactly, but it cannot tell you the closest value, because closeness needs order. So we reject it [S039].

We have one question over the whole data, so we choose two pointers. But note how the choice would change. With a hundred thousand separate targets on fixed arrays, both methods cost about the same per target. With a huge second array and a tiny first array, the binary search version wins, because n log m is smaller than n plus m.

Why are the pointer moves safe? Moving the first pointer right discards pairs of the current small value with the values to the left of the second pointer, and those sums are all even smaller. Moving the second pointer left discards pairs that are all even larger [S033]. Nothing that could beat the current best is thrown away.

Analyze: brute force is n times m, binary search is n log m, two pointers are n plus m in time and constant space.

The implementation keeps a small record of the best pair and its difference. In the two-pointer function, the index into the second array is kept as "one past the current element". That looks odd, but it lets the loop stop when that index reaches zero, without an unsigned value wrapping around below zero [S005]. The binary search function, for each value of the first array, looks at the position `lower_bound` returns and at the element just before it, because `lower_bound` alone misses the closest value below the target. Sums are computed in 64 bits. The program prints, for twelve, ten plus two with difference zero, and for twenty-two, ten plus thirteen with difference one, and it checks that the two methods always agree. Further tests cover one-element arrays and targets below and above every possible sum.

## Worked problem three: a peak without sortedness

The last problem shows the limit of the rule. Given an array where no two neighbours are equal, return the index of a peak: an element greater than both neighbours, where anything outside the array counts as minus infinity. Our examples are one, three, eight, twelve, nine, four, two, and also five, four, three.

The first array rises to twelve at index three and then falls, so the answer is three. The second array falls from the very start, so the answer is index zero. Edge cases: a single element gives index zero, and a strictly increasing array gives the last index.

Nothing here is sorted, yet we want better than linear time. The linear candidate is easy: scan for the first position whose value is greater than the next one. The interesting candidate is binary search on the predicate "the value at i is greater than the value at i plus one", where the last position counts as yes by definition [S051]. We reject `std::lower_bound` and "sort first" outright: the array is not sorted, so `lower_bound`'s precondition is broken, and sorting would destroy the positions we must return [S051].

Here is the subtle point. This predicate is not monotone over the whole array; it can switch between yes and no several times. But binary search does not really need global monotonicity. It needs the invariant. At l, the function is no, which means we are on a rise: the value at l is smaller than the value after it. At r, the function is yes, which means we are on a fall, or at the end. When r is right next to l, the value at r rose from l and falls after r, so r is a peak. The sentinels are l at minus one and r at n minus one.

Each probe halves the range, so the cost is logarithmic time and constant space, against linear time for the scan.

In the implementation, the indices use a signed type, `std::ptrdiff_t`, so that minus one is representable. The middle is always strictly between l and r, and r is at most n minus one, so the element after the middle always exists. That is the hot spot to check. The program prints peak index three, value twelve, for the first array, and peak index zero, value five, for the second. Tests include a single element, a strictly increasing array, and an array with two peaks, where either peak is accepted. That last test reminds us that the search finds a peak, not the peak.

## Common misconceptions

Let us close with five misconceptions. First, "adding l and r and halving is always safe". It can overflow; use l plus half the distance, or `std::midpoint` [S051]. Second, "`lower_bound` works on any range". The range must be partitioned, normally sorted, or the behaviour is undefined [S051]. Third, "binary search needs a sorted array". It needs a predicate shaped like zeros then ones, or, as with peaks, an invariant that survives halving [S051]. Fourth, "on sorted input, always binary search". A single pair question is solved by two pointers in linear time [S033]. And fifth, "sort first, then return the original indices". Sorting loses positions unless you carry them along [S051].

## Recap

Binary search in predicate form keeps sentinels at minus one and n, loops while they are more than one apart, and preserves the invariant that the function is no at l and yes at r, with a safe midpoint. Binary search on the answer needs a monotone feasibility check, usually a greedy linear pass, and costs the log of the range times the check, and you must state the monotonicity argument. For pairs on sorted data, two pointers answer one question in linear time, per-query binary search suits many independent queries, and a hash map is for unsorted data, exact equality or original indices. Remember the limits: lost indices, quadratic output, non-monotone checks, the precondition of `lower_bound`, and the peak, which shows that binary search can work without sorted data.
