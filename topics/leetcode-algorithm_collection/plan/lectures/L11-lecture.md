---
id: L11
title: "Binary search on the answer; the pre-submit check"
minutes: 18
sources: [S001, S003, S031, S032, S033]
---
## Searching among answers

Welcome to lesson eleven, the last lesson with new material. It has two halves. The first half is one more method: binary search on the answer. In lesson two you searched for a key in a sorted array. Today there is no sorted array at all. You search among the possible answers. The second half is step five of our procedure, the check you run before you press Submit. At the end we walk once through the whole five-step procedure, so that you can carry it into the review days and the final exam.

## A monotone answer

Many tasks ask for "the smallest X such that something holds". Turn the task around. Guess a value X and ask a yes-or-no question: is X enough? Call this question `ok` of X. It is a function that returns true or false.

Binary search works when `ok` is monotone, which means it changes at most once as X grows [S003]. Picture the values of X from one to seven in a row, and under them the answers of `ok`: false, false, false, then true, true, true, true. The answer to the task is the switch, the first true, here at four. Notice what has to be sorted. The input array does not have to be sorted at all. Only this row of yes and no answers must look like that: first all no, then all yes.

The cost is the number of guesses times the cost of one check [S003]. The number of guesses is about the base-two logarithm of the range. For a range of a million, that is about twenty guesses. If one check costs O(N), the total is O(N times the log of the range).

And here is a habit that prevents most errors. Before you code, say one sentence that proves the monotonicity. For example: "If speed X is enough, a higher speed is enough too." If you cannot say such a sentence, you have not earned the right to binary search.

## Two loops to know

Keep two bounds, `lo` and `hi`, around the switch. The answer always stays inside the range from `lo` to `hi` [S003]. There are two versions of the loop, and the difference between them is a classic source of infinite loops.

The first version minimises: it looks for the first true, and `ok` of `hi` must be true at the start. While `lo` is smaller than `hi`, take the middle, rounded down. If the middle is ok, it may be the answer, so `hi` becomes the middle. If it is not ok, the middle is too small, so `lo` becomes the middle plus one.

The second version maximises: it looks for the last true, and `ok` of `lo` must be true at the start. Now take the middle rounded up. If it is ok, `lo` becomes the middle. If it is not, `hi` becomes the middle minus one.

Why round up in the second loop? Take `lo` equal to four and `hi` equal to five. Rounded down, the middle is four. If `ok` of four is true, `lo` becomes four, which changes nothing, and the loop never ends. Rounding up gives five, and the range always shrinks.

One more detail about the middle. Write it as `lo` plus half of the difference between `hi` and `lo`, not as the sum of both divided by two. The sum can overflow for large bounds [S003].

How do you choose the bounds? `lo` is the smallest answer that makes sense. `hi` is a value that is surely enough. A `hi` that is far too large costs only a few extra guesses. A `hi` that is too small gives a wrong answer. So when in doubt, go big.

And a small arithmetic tool you will need: ceiling division. How many trips of size x do you need for p things? That is p divided by x, rounded up. In integers you write p plus x minus one, divided by x, for p at least zero and x positive. The reason: adding x minus one lifts every non-zero remainder to the next whole number, while a remainder of zero stays where it is.

## Koko Eating Bananas

The first worked example is LeetCode 875, Koko Eating Bananas. In our words: there are N piles of bananas and H hours. In one hour you work on one pile and eat up to X bananas from it. If the pile runs out earlier, the rest of that hour is lost. Find the smallest X that empties all piles in time. In our version there are up to ten thousand piles, each with up to a billion bananas.

Step one, scale: trying every speed up to a billion, for all piles, is ten to the thirteen steps, far too slow. But a few dozen guesses times ten thousand piles fits easily. Step two: the piles are not sorted, and sorting would not help. Step three: there is no repeated search; one check is already a simple loop. Step four: if speed X is enough, X plus one is enough too. The answer is monotone, so binary search on the answer. Step five: at speed one the sum of hours can reach ten to the thirteen, so it needs `long long`. The hours per pile use ceiling division. And `hi` is the largest pile, because at that speed every pile takes one hour.

The program prints every guess. With the piles nine, five, fourteen and twenty, and a limit of nine hours, it starts at speed ten, which needs six hours: ok. Then speed five needs ten hours: too slow. Speed eight needs eight hours: ok. Speed seven needs eight hours: ok. Speed six needs ten hours: too slow. So the answer is seven. Finally the program shows that three piles of a billion bananas at speed one need three billion hours, a number that is already too big for an `int`.

## A full five-step run: Split Array Largest Sum

The second example is LeetCode 410, Split Array Largest Sum, and the lesson writes it as a dialogue through all five steps. In our words: cut a list of N numbers, none negative, into exactly M consecutive non-empty parts. The cost is the largest part sum. Make this cost as small as possible. Our version has N up to a thousand and numbers up to a million. As you listen, try to answer each question before I do.

Step one, scale. How large is N, and what fits? N is a thousand. All the ways to place the cuts are far too many. O(N squared) fits, and so does O(N times the log of the range).

Step two, given. Is the input sorted? May I change it? The parts must be consecutive, so I may not sort. But one useful fact is given: no number is negative, so a longer part never has a smaller sum.

Step three, contradiction. Which action does brute force repeat? It sums the same ranges again and again. Prefix sums from lesson six would help, but there would still be too many ways to cut. This step does not decide.

Step four, structure. Is it a window, a graph, a set of choices, all solutions, or a monotone answer? "Make the largest sum as small as possible" is exactly "the smallest X such that ...". If a limit X is enough, X plus one is enough too. So we search for the answer. This step decides.

How do we check one X? Greedily. Fill the current part until the next number does not fit, then start a new part. This is safe: if some other plan cuts earlier, move its cut to the right as far as X allows, and the next part only gets smaller. That is the exchange argument from lesson ten. X is enough if this needs at most M parts. Fewer than M is also fine, because you can cut some part again, and since no number is negative, no sum grows.

Which bounds? `lo` is the largest number, since it must fit into some part. `hi` is the total of all numbers, which is one single part.

Step five, check. The total is at most a billion. That fits an `int`, but `long long` costs nothing and survives larger limits. M equal to one gives the total. M equal to N gives the largest number. And the helper takes the list by const reference.

The program uses the list eight, three, five, nine, two, six, four. A limit of thirteen needs four parts, but a limit of fourteen needs only three. So for M equal to three the answer is fourteen, with the parts eight and three, five and nine, and two, six and four, whose sums are eleven, fourteen and twelve. For M equal to one the answer is the total, thirty-seven, and for M equal to seven it is the largest number, nine.

## The trap: an answer that is not monotone

Change Koko's task a little: is there a speed that needs exactly nine hours? From the run we just heard, speed six needs ten hours and speed seven needs eight. No speed needs exactly nine. "At most nine hours" is monotone; "exactly nine hours" is not.

The same happens with any check whose answers go true, false, true. Binary search does not notice this. It still stops and returns something, but not always the answer. That is why you say your monotonicity sentence before you write the loop, and if you cannot prove it, you go back to step four. Sometimes an "exactly" can be changed into an "at most", with a reason. We did that in the split problem: fewer than M parts can always be cut further.

## Step five: the pre-submit checklist

Your method is right. Now check five points before you press Submit.

Point one: can a sum or a product leave the range of `int`? On our compiler `int` ends at two billion one hundred forty-seven million and some, about two times ten to the nine. Signed overflow is undefined behaviour, so the program may do anything [S031]. Widen before the operation. If you multiply with a first factor of one as a `long long`, then the whole product is computed in `long long` [S031]. Widening a finished `int` result is too late. A common misconception is that declaring the result variable as `long long` is enough. It is not: the product of two `int` values is still computed in `int`, and only then stored [S031]. The lesson's program multiplies seventy thousand by fifty thousand correctly, after widening, and gets three and a half billion, which is too big for an `int`.

Point two: is there a `size` call in the arithmetic? The size of a vector is unsigned. For an empty vector, size minus one is not minus one, but a huge number [S032]. So cast the size to `int` first, and then subtract. When an `int` and a size value meet in a comparison, the `int` is converted to unsigned [S032]. Also remember how division works on negative numbers: it cuts towards zero, and the remainder takes the sign of the left operand [S031]. So minus nine divided by four is minus two, and minus nine modulo four is minus one.

Point three: edge cases. Go through three inputs in your head: empty, one element, and all elements equal. They find many wrong loop bounds. The lesson's program counts equal neighbours, with the size cast to `int` before subtracting one: it gives zero for an empty list, zero for one element, and two for three equal elements.

Point four: does a helper copy a big parameter? Small types like `int` go by value. Vectors, strings and maps that you only read go by const reference [S033]. This matters most in a recursive helper: an O(N) copy in each of N calls costs O(N squared) [S033]. The lesson's program shows it with a structure that counts its own copies. A recursive sum over a hundred numbers that takes the structure by value makes a hundred and one copies, which means more than ten thousand numbers copied. The same sum by reference makes no copies at all. With ten thousand numbers, the by-value version would copy about a hundred million. Note that this rule is for your own helpers. LeetCode fixes the signature of the main function, so leave that one as it is. And const references everywhere is not the goal either: for an `int`, a plain value is better [S033].

Point five: is the "not found" case returned? Read the task again. Does it want minus one, zero, an empty list? Check that every path through your function returns the agreed value.

## The whole procedure, once more

Let us finish by saying the five steps in one breath. Step one, scale: how large is N, and which complexity class fits into about ten to the eight steps? As rough rules of thumb: up to about ten or eleven allows N factorial, up to twenty allows two to the N times N, up to a few hundred allows N cubed, up to five thousand allows N squared, up to half a million allows N log N, and up to a few million allows linear time [S001]. Step two, given: is the input sorted or sortable, are the values narrow, may I change the input? Step three, contradiction: which action does brute force repeat, and which helper structure removes the repetition, such as a hash map, a heap, a monotonic stack or prefix sums? Step four, structure: is it a window with a monotone condition, a graph, a choice between greedy and DP, a list of all solutions, or a monotone answer for binary search? And step five, the check: widen before multiplying, cast the size, test empty, one and all equal, use const references in your own helpers, and return the "not found" value.

## Recap

When a task asks for the smallest or largest X such that something holds, test whether the yes-or-no check is monotone, and say one sentence that proves it. To find the first true, round the middle down; to find the last true, round it up, or the loop can run for ever. Choose `lo` as the smallest sensible answer and `hi` as a value that is surely enough; the cost is the log of the range times the cost of one check. An "exactly" question is usually not monotone, so binary search on it gives a wrong answer without warning. And before you submit, run the five checks: overflow, `size` and division, edge cases, copies, and the "not found" value.
