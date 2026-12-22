---
id: L01
title: "The method & Big O"
minutes: 22
sources: [S001, S002, S004, S005, S038, S041]
---
## Why a method at all

Welcome to the first lecture of the coding interview course. Over the coming weeks you will meet arrays, hash tables, trees, graphs, recursion and much more. But today is about two tools that you will use in every single one of those lessons: a method for attacking a problem, and a way of measuring how good your solution is. The method is a six-step routine. The measuring tool is Big O notation. If you get these two right, every later topic becomes a matter of filling in technique.

The single most important message of the method is simple: do not jump straight into code [S001]. Almost everyone who fails a coding interview does it by starting to type too early, getting halfway, discovering a flaw in the idea, and running out of time. The six steps exist to stop that from happening.

This lecture has four parts. First, the six steps and how they line up with the interview flowchart from Cracking the Coding Interview, the book this course leans on and which I will simply call CTCI. Second, the techniques for optimizing a solution, and the idea of a best conceivable runtime. Third, the rules of Big O, for loops and for recursion. And fourth, how interviewers actually judge you. Along the way we will walk through three worked problems.

## The six steps

Here are the six steps of the method: understand, explore examples, break down and design, analyze complexity, implement, and test [S001]. CTCI has its own interview flowchart with seven steps: listen, example, brute force, optimize, walk through, implement, and test. The two map onto each other almost one to one [S001, S005]. Understand is listen. Examples is example. Break down and design covers three of the book's steps: brute force, optimize, and walk through. Analyze is not a single box in the book's chart, because there complexity drives the whole optimize loop. Implement is implement, and test is test.

Let me add what the book contributes at each step, because those details are where the points are won.

In the listen step, the book's advice is that every detail in the problem statement is probably there for a reason [S005]. If the interviewer says the array is sorted, or that the function will be called many times, that detail is often exactly what the optimal solution needs. If you get stuck, go back and ask yourself whether you have used every detail. And ask clarifying questions; the interviewer expects them.

In the example step, the book is strict. Your example should be specific, meaning real numbers rather than abstract symbols. It should be big enough; the book observes that most candidates' examples are roughly half as large as they should be. And it should not be a special case [S005]. A perfectly balanced tree, or an array where every element is equal, hides the pattern you are trying to find.

Now, you may have heard the opposite advice, to start simple. The course's own six-step note does say that, so let us reconcile the two [S001, S005]. Use a big, generic example to discover the algorithm. Use small and edge examples to test it. Both pieces of advice are right, they simply belong to different steps.

In the design step, you state a brute force first, then optimize it with named techniques, then walk through the plan before coding. The book has a nice warning about pseudocode: writing English for-loops on the whiteboard is, in its words, just sloppy code [S005]. Pseudocode is fine for structure, but it is not a substitute for thinking through the variables.

In the implement step, the book asks for modular code, error checks and good names. A helpful trick is to pretend a helper function already exists, call it, and fill it in later [S005].

And in the test step, the book gives an ordered plan, which we will practise in lesson three. First a conceptual read-through, as in a code review. Then look hard at any weird-looking code. Then the hot spots, such as base cases and boundaries. Then small test cases. Then special cases. And when you find a bug, find its root cause before you patch it [S005].

The steps are not strictly a straight line. Analysis often sends you back to design, and testing can send you back to design or to code [S001]. It is also reassuring that this shape is old. The mathematician George Pólya described four phases of problem solving: understand the problem, devise a plan, carry it out, and look back. His look-back phase corresponds to our testing and optimizing [S041]. So this routine is not an arbitrary interview ritual; it is how careful problem solvers have always worked.

## Optimizing and the best conceivable runtime

Once you have a brute force, how do you improve it? CTCI names five techniques [S005].

The first is called BUD, which stands for bottlenecks, unnecessary work, and duplicated work. A bottleneck is one step that dominates the cost, very often a search that is repeated inside a loop. Unnecessary work is computation whose result you never needed. Duplicated work is computing the same thing over and over.

The second technique is DIY, do it yourself. Take a big concrete example, solve it by hand, and then reverse-engineer what your brain did, including the shortcuts it took without asking permission.

The third is simplify and generalize. Relax a constraint, for instance change the data type to something simpler, solve that easier problem, and then adapt the solution back.

The fourth is base case and build. Solve the problem for n equals one, then for two, then build three from the earlier results. This leads naturally to recursion.

The fifth is the data-structure brainstorm. Walk through the structures you know, a list, an array, a tree, a heap, a hash table, and ask of each one whether it would help.

The same flowchart lists a few more moves: look for information you have not used yet, trade space for time, precompute or sort the data, and reach for a hash table [S005].

Now an idea that will shape how you think about every problem: the best conceivable runtime, abbreviated BCR. The BCR is the best running time you can imagine for the problem itself, judged from its inputs and outputs [S005]. For example, if the answer depends on every element of an array, you must at least read every element, so the BCR is linear. Be careful with the name. The BCR is unrelated to best-case runtime. Best case is about a particular lucky input; BCR is about the problem. And the BCR may not be achievable at all.

The BCR helps in three ways [S005]. It gives you a target. It tells you that any work at or below it is, in a sense, free: if the BCR is linear, then spending linear time to build a hash table costs you nothing in Big O terms. And once you reach it, you can stop improving time and start working on space instead. One short phrase from the book is worth memorising: "Derive, don't guess." [S005] Never state a runtime because it feels right; work it out.

## The rules of Big O

Big O describes the rate of growth, not the speed [S004]. A constant-time method can lose to a linear one on small inputs, and still win easily once the input grows. Keep that in mind whenever someone argues from a stopwatch.

There are four rules to know by heart [S004]. First, drop constants: two times n is just order n, and counting individual machine instructions is pointless at this level. Second, drop non-dominant terms: n squared plus n is order n squared. But be careful, a sum of different variables stays. If the cost is b squared plus a, you cannot simplify it without knowing how a and b relate. Third, add versus multiply. If the code does A and then does B, the cost is A plus B. If, for each step of A, it does B, the cost is A times B. Fourth, name your variables by meaning. Two nested loops over two different arrays are order a times b, not order n squared.

Here is an example from the book that catches many people [S004]. Suppose you have a strings, each of length at most s. You sort each string, and then you sort the array of strings. Sorting one string is s log s, so all of them together is a times s log s. Sorting the array does a log a comparisons, but each comparison of two strings costs up to s. So that part is s times a log a. Together you get a times s times the sum of log a and log s. The lesson: a string comparison is not free.

There is also a difference between what academics and what industry mean by Big O. Formally, big O of f is a set: all functions g that stay below some constant times f once n is large enough [S038]. In that strict sense, big O is only an upper bound, so printing an array is technically also order n squared. Omega is a lower bound and Theta a tight bound. In industry and in interviews, though, Big O means the tightest description, which is close to the academic Theta [S004]. This course grades in the industry sense unless a question says otherwise.

And one more distinction. Best case, worst case and expected case describe inputs. O, Omega and Theta describe bounds. These are unrelated ideas, so the slogan "best case is Omega and worst case is O" is simply wrong [S004]. Which inputs are best or worst even depends on the implementation; quicksort's bad cases change with its partition scheme, something we return to in lesson eight [S004].

## Logarithms, recursion and space

Where do logarithms come from? If every step halves the problem, then after k steps you have two to the k equal to n, so k is log base two of n. That is binary search, and that is a lookup in a balanced binary search tree [S004].

The base of a logarithm does not matter in Big O, because logs of different bases differ only by a constant factor. But the base of an exponent does matter. Eight to the n is two to the three n, which is two to the n times two to the two n, and that extra factor is not a constant [S004]. People mix these two up constantly, in both directions.

Now recursion. Imagine a function that calls itself twice on n minus one, and stops at zero. Many people say order n squared, because they see two calls. In fact the calls form a binary tree with depth n, and a full binary tree of that depth has two to the n plus one, minus one, nodes. So the time is order two to the n [S004]. The general rule is that time is roughly branches raised to the depth.

The space of the same function is only order n. Why? Because space counts the stack, not the calls. At any moment only one path from the root of the call tree down to a leaf is on the stack [S004]. And if you call a function n times one after another from a loop, the stack never grows beyond one frame. In C and C++ there is no guarantee that the compiler will eliminate tail calls, so deep recursion really does consume stack [S004].

Finally, for quick estimates, memorise a handful of powers of two. Two to the tenth is about a thousand, a kilobyte. Two to the twentieth is about a million, a megabyte. Two to the thirtieth is about a billion, a gigabyte. Two to the thirty-second is about four billion, and two to the fortieth is about a trillion [S005].

## How you are judged

Here is something that relieves a lot of anxiety. Answers in a coding interview are not simply right or wrong. Interviewers weigh how optimal your solution is, how long it took you, how much help you needed, and how good your code is, and they compare all of that with other candidates who were given the same question [S005, S002]. Usually only about one problem fits into a forty-five minute slot, and the overall judgement is a gut feeling rather than a points system [S002].

So, think out loud, so that your process is visible. Accept hints, they are normal. And if you have already heard the question before, say so; it is honest, and it earns you credit [S002, S005]. Experienced engineers still get algorithm questions, and their answers about design and about their hardest bug are judged against the experience they claim [S002].

## Worked problem one: a pair with a given sum

Let us run the six steps on a real problem. You get an array of integers and a target. Find the indices of two different elements that add up to the target, or report that there is no pair.

Step one, understand. Good clarifying questions are: can values be negative? Yes. Can there be duplicates? Yes. May one element be used twice? No; an array holding a single four, with target eight, has no pair. If several pairs exist, which one? Any one will do. And is the array sorted? No, and if it were, that detail would matter [S001, S005].

Step two, examples. Take three, eight, one, six, with target seven. Three needs four, not seen yet. Eight needs minus one. One needs six, not seen yet. Six needs one, which we saw at index two, so the pair is indices two and three. Notice what your head did: for every value it asked, have I already seen its complement? That question is the algorithm [S001].

Step three, design. The brute force checks every pair, order n squared time and constant space. The bottleneck is the inner search for the complement, and a data-structure brainstorm says: a hash map from value to index answers "have I seen it" in constant time on average [S005, S001]. The BCR is linear, since every element must be read, and the hash solution reaches it [S005].

The program, in words, loops once over the array. For each element it computes the needed complement as a long long, so that the subtraction cannot overflow an int. It looks the complement up in the map, and only after that inserts the current value. That order, lookup before insert, is exactly what prevents using one element twice. A small driver then prints the result for the design example, for an empty array, for the single four with target eight, and for an array with a negative value. Step four, the analysis: linear average time and linear space for the hash version.

In step six, the interesting hot spot is that order. Swap the insert and the lookup, and the single four with target eight would wrongly pair element zero with itself.

## Worked problem two: pairs with difference k

Second problem. You have an array of distinct integers and a positive k. Count the pairs whose difference is exactly k. Take the array four, ten, six, one, eight, three, thirteen, with k equal to three. By hand: one goes with four, three with six, ten with thirteen, so the answer is three. And again, notice the mental move: for each x, is x plus k present? [S005]

The brute force compares all n times n minus one over two pairs. Applying BUD, the bottleneck is the search for x plus k repeated inside a loop [S005]. A first improvement is to sort once and then binary search for each x plus k, giving n log n. A second improvement puts every value into a hash set, so each search becomes constant time on average, and the whole thing is linear, which matches the BCR [S004, S005].

The program implements all three versions side by side, and the brute force counts its comparisons. For seven elements it reports twenty-one comparisons, which is exactly seven times six over two, confirming the formula [S004]. Because the values are distinct and k is positive, looking only for x plus k, never x minus k, counts each pair once. One hot spot to mention aloud: x plus k could overflow an int near the maximum value.

## Worked problem three: derive, then count

The last example is an analysis drill. We take four code shapes, predict their counts before running anything, and then let a program confirm the predictions [S004].

An inner loop that starts at i plus one, inside an outer loop over n, runs n times n minus one over two times; for n equal to eight that is twenty-eight, so order n squared. Two nested loops over arrays of sizes three and five run fifteen times, order a times b. A loop that starts at one thousand twenty-four and halves until it reaches one runs ten times, log base two of one thousand twenty-four. And the doubly recursive function from before, called with five, makes sixty-three calls, which is two to the sixth minus one [S004].

The program has one small function per shape, each incrementing a counter, and a main that prints the four counts. Every printed number equals the prediction, and that agreement is the test. If you change the recursive call from five to ten, the count becomes two thousand and forty-seven, doubling with every extra level, which is exactly what exponential growth looks like [S004].

## Recap

Every problem in this course goes through six steps: understand, examples, break down and design, analyze, implement, and test, and they line up with CTCI's listen-to-test flowchart [S001, S005]. Design with a big, generic example and test with small and special ones. State a brute force with its Big O, then optimize with BUD, DIY, simplify and generalize, base case and build, or a data-structure brainstorm until you reach the best conceivable runtime, and after that work on space [S005]. Big O measures growth: drop constants and minor terms, add sequential work and multiply nested work, keep different variables apart, and remember that recursion costs roughly branches to the depth in time but only the depth in stack space [S004]. Finally, interviewers judge your whole process relative to other candidates, so think out loud [S005, S002].
