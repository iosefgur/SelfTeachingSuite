---
id: L01
title: "The 5 steps and the scale filter"
minutes: 19
sources: [S001, S028, S029, S030, S031]
---
## Why a fixed procedure

Welcome to the first lecture of this course on algorithm problems. Most people practise these problems one at a time. They read a task, stare at it, and hope that an idea arrives. Sometimes it does, and often it does not. In this course we do something more reliable. For every problem we ask five questions, always in the same order, and the answers lead us to a method. Today you meet the five questions, and then we spend most of the time on the first one, because the first one is surprisingly powerful on its own.

Before we start, two words that we will use all the time. The letter N means the size of the input, for example the number of elements in a list. And the brute force is the simplest correct solution you can think of: try everything. The brute force is not an enemy. It is the starting point, and very often it tells us exactly what to improve.

## The five steps

Here are the five steps. Step one is Scale. You ask: how large is N, and which methods are fast enough for that size? The answer is a list of methods you may simply forget about.

Step two is Given. You ask: what do I get for free? Is the data sorted? Are there only a few different values? Am I allowed to change the input? The answer is often a cheap tool, such as binary search.

Step three is Contradiction. You ask: which action does the simple solution repeat again and again? The answer is what this course calls a mediator: a container that remembers the result of that action, so that you do not have to repeat it.

Step four is Structure. You ask: what shape does the problem have? Is it about a range of neighbouring elements, about a graph, about a set of choices? The answer is a known pattern.

And step five is Check. You ask: can something overflow? What happens with empty input? Am I copying data I do not need to copy? The answer is code that is right on the first submission.

Usually one of the five steps decides the method, and the other four only confirm it. Today the deciding step is step one, Scale.

## Count steps, do not guess

Complexity tells us how the number of steps grows with N. We write it with a big O, and we ignore constant factors. One loop over N elements is order N. A loop inside a loop is order N squared. And if you halve the data again and again, you get order log N. Why is that so small? Because two to the power twenty is about one million. So about twenty halvings turn a million elements into one.

Now the key number of this lesson. A typical judge lets you do about ten to the eighth simple steps per second, that is, a hundred million [S001]. This is the budget. Take the largest N that the problem allows, put it into your formula, and compare with the budget.

Two examples. Two nested loops with N equal to two thousand: that is about four million steps, comfortably inside the budget. The same two loops with N equal to one hundred thousand: that is ten to the tenth steps, one hundred times over the budget. You do not need to run anything to know this. You only multiply.

The lesson's first program makes this concrete. It counts the pairs of elements whose values differ by at most two, by looking at every pair once. If you have N elements, the first one has N minus one partners, the next one N minus two, and so on, so there are N times N minus one, divided by two, pairs. The program prints that count for two sizes. For two thousand elements it gets just under two million steps and says "fits". For one hundred thousand elements it gets about five billion steps and says "too slow". The code is identical in both cases. Only N changed, and the decision flipped. That is the whole idea of step one.

## The limits table

Now we turn the arithmetic around. Instead of asking "how slow is my method?", we ask "given the largest N, what is the slowest class of method that still fits?" [S001]. Let me walk you through the table from small N to large N.

If N is at most ten or eleven, you can afford N factorial, which means trying all orders of the elements. Ten factorial is a few million.

If N is about twenty, you can afford two to the N times N, which means trying all subsets. That is a few tens of millions of steps.

If N is about four hundred, three nested loops fit: N cubed is about sixty million.

If N is about five thousand, two nested loops fit: N squared is twenty-five million.

If N is between one hundred thousand and half a million, you need N log N, which is typically the cost of sorting. That is a few million steps.

If N is about five million, you can afford only a single pass, order N.

If N is around ten to the fourteenth, even a single pass is impossible, but the square root of N still fits: the square root of ten to the fourteenth is ten million.

And if N is larger still, only order log N or a direct formula remain.

Three remarks about this table. First, it is a rule of thumb, not a law. The source we use allows N up to seventy-five hundred for order N squared; this course uses the more careful value of five thousand [S001]. The square-root row is our own addition, simply from the arithmetic I just did.

Second, a small N does not prove that a slow solution is intended [S001]. The table only removes methods that are too slow. If you find a faster one, that is always welcome.

Third, some steps hide a factor. One operation on an ordered container, such as a map or a set, or on a heap, costs order log N, not order one [S001]. So a loop of N operations on a map is N log N, not N.

## Stop at the square root: divisors and primes

Now let us look at methods for the right-hand end of the table, where N is huge. The first trick is to stop at the square root.

A prime is a number above one whose only divisors are one and itself. The slow test tries every candidate divisor from two up to n minus one. But divisors come in pairs. If d divides n, then n divided by d also divides n. And both members of a pair cannot be larger than the square root of n, because then their product would be larger than n. So if no number up to the square root divides n, no divisor exists at all. This is trial division, and it costs order square root of N [S030].

There is one detail you must get right. The loop condition is written as "i times i is less than or equal to n", so that you never compute a square root in floating point. But i times i can overflow if i is an ordinary `int`, so compute it in `long long` [S030]. Overflow simply means that a result does not fit into its type. And notice the "less than or equal". The number forty-nine is seven times seven. If you write "less than" instead, you never try seven, and you call forty-nine a prime.

What if you need all primes up to n, not just one test? Then do not test each number separately. Use the sieve of Eratosthenes. You keep one flag per number and, for each prime you find, you cross out its multiples. Two details make it fast. You start crossing out at i times i, because every smaller multiple of i has a smaller prime factor and is already crossed out [S030]. And only primes up to the square root of n need to cross out anything [S030]. The total cost is order N log log N, which in practice is almost linear [S030].

So the rule is simple. One number: trial division. All numbers up to n: the sieve. The lesson's third program does both and checks that they agree for every number up to one hundred; they find twenty-five primes. It also shows a number that looks prime but is not: ninety-one, which is seven times thirteen. Keep in mind that the sieve needs one flag per number. That fits when n is a few million, but not when n is ten to the fourteenth. For a single huge number, trial division is the tool.

## Formulas, gcd and lcm

The next family of methods replaces a loop with a formula.

Euclid's algorithm finds the greatest common divisor of two numbers. The rule is: the gcd of a and b equals the gcd of b and the remainder of a divided by b, and you repeat until the second number is zero. The cost is order log of the smaller number [S029]. Let us do one by ear. Start with forty-eight and eighteen. Forty-eight divided by eighteen leaves twelve, so we go to eighteen and twelve. Eighteen divided by twelve leaves six, so we go to twelve and six. Twelve divided by six leaves zero, so we go to six and zero. The gcd is six. In C++ you do not even write this yourself: `std::gcd` from the numeric header does it [S029].

The least common multiple is a divided by the gcd, then multiplied by b. The order matters. Divide first. The product a times b may not fit into your type, even when the final answer does [S029].

Now a formula that replaces a whole loop. How many numbers from one to N are divisible by a or by b? A loop needs N steps. But think. Every a-th number is divisible by a, so there are N divided by a of them, rounded down. Likewise N divided by b numbers are divisible by b. A number divisible by both was counted twice, and those are exactly the multiples of the lcm. So subtract them once. The answer is N over a, plus N over b, minus N over the lcm. This kind of argument is called inclusion and exclusion. The lesson's fourth program checks the formula against the loop for small N, with a equal to four and b equal to six, and gets the same answers: ten for thirty, three hundred thirty-three for one thousand. Then it trusts the formula for N equal to ten to the fifteenth, where no loop could ever finish.

## Fast power: one squaring per bit

The last tool of today is fast power. Suppose you need x to the power thirteen. It looks like twelve multiplications. But write thirteen in binary: one, one, zero, one. That means thirteen is eight plus four plus one, so x to the thirteenth is x to the eighth, times x to the fourth, times x. And each of the powers x, x squared, x to the fourth, x to the eighth is the square of the one before it.

So the loop goes over the bits of the exponent [S028]. In each round you do three things. If the lowest bit of the exponent is one, multiply the result by the current power. Then square the current power. Then drop the lowest bit by shifting the exponent right by one. Let us trace three to the thirteenth. Round one: the lowest bit is one, so the result becomes three; the power becomes nine. Round two: the bit is zero, the result stays three; the power becomes eighty-one. Round three: the bit is one, the result becomes three times eighty-one, two hundred forty-three; the power becomes sixty-five hundred and sixty-one. Round four: the bit is one, the result becomes about one point six million, which is indeed three to the thirteenth.

There is one round per bit, so the cost is order log N [S028]. For an exponent of one thousand, that is ten rounds, because one thousand has ten bits.

Many problems want the answer modulo some number p, often around one billion. Then you must reduce after every single multiplication, not once at the end [S028]. Here is why. Two numbers that are already reduced are each below about a billion, so their product is at most about ten to the eighteenth, and a `long long` holds that, because its maximum is about nine point two times ten to the eighteenth. If you wait until the end, the product has overflowed long before.

## A worked problem: power with a negative exponent

Let us run the five steps on one real problem, LeetCode fifty, called Pow. In our own words: you get a real number x and an integer n, and you must compute x to the power n yourself, without the library function. The exponent may be negative.

Step one, Scale, decides. The absolute value of n can be about two billion. One multiplication per unit of n is twenty times over the budget. Even a single pass fails, so we need order log N, and that means fast power.

Step two, Given: nothing special; the input is two numbers, not a list. Step three, Contradiction: the brute force multiplies by the same x over and over; squaring reuses the previous power, so a single variable is the mediator. Step four, Structure: nothing needed.

Step five, Check, is where the real trap hides. For a negative n, you use one over x and the positive exponent minus n. But the smallest `int` has no positive partner in `int`. Its negation does not fit. And signed overflow in C++ is undefined behaviour, which means the program may do anything at all [S031]. So the fix is to copy n into a `long long` first, and only then negate it [S028]. The lesson's program does exactly that, and its test raises minus one to the power of the smallest `int` and correctly gets one. An exponent of zero needs no special case: the loop simply never runs, and the result stays one. The whole function takes at most thirty-two rounds for any `int` exponent.

## The trap: which everything?

Let me end with the most common mistake of step one. A problem says N is at most eighteen. Eighteen looks tiny, so you think: try everything. But there are two very different kinds of "everything".

All subsets means: for each element, take it or skip it. That is two to the eighteenth, about a quarter of a million, times eighteen steps of work each, roughly five million. That fits [S001].

All orders means: every permutation. Eighteen factorial is about six times ten to the fifteenth. At a hundred million steps per second, that takes about two years. All orders fit only up to N of ten or eleven [S001].

So before you write "try everything", say which everything, and compute the number.

## Recap

Every problem in this course goes through five steps: Scale, Given, Contradiction, Structure, Check. The budget is about a hundred million simple steps per second, so put the largest N into your formula before you write any code [S001]. N of eighteen allows all subsets, but never all orders. For huge N, trial division up to the square root works to about ten to the fourteenth, and beyond that you need order log N methods such as gcd and fast power, or a direct formula [S028][S029][S030]. And whenever you square an index or multiply two large numbers, use `long long` and reduce modulo p after every multiplication.
