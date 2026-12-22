---
id: L20
title: "Fast & slow pointers"
minutes: 20
sources: [S001, S005, S011, S037, S039, S051, S055, S056, S059]
---
## What today is about

Welcome to the lecture on fast and slow pointers. You already met the runner technique in the lesson on linked lists: two pointers walk the same list, either at different speeds or with a fixed gap between them [S011]. Today is not about learning the runner again. It is about recognising when it is the right tool, including in problems that do not look like linked lists at all, and about deciding honestly when a plain hash set would do just as well.

In the course's list of decision principles this is principle P10. Its signals are: a singly linked list, the word "cycle", a middle, the k-th element from the end, a palindrome, or a requirement of constant extra space [S059]. Keep that list in your head; we will hear each of those signals again.

We will cover Floyd's three phases and why they work, then implicit lists, then the middle and gap variants, then the choice between a hash set and two pointers, and the limits of the method. After that come three worked problems, each following the six steps of the method card: understand, examples, break down and design, analyze, implement and test [S001, S005].

## Floyd's three phases

Picture any sequence x zero, x one equal to f of x zero, x two equal to f of x one, and so on, which at some point starts repeating. Two numbers describe its shape. Mu, written with the Greek letter, is the index of the first element that lies on the cycle; you can think of it as the length of the tail before the loop. Lambda is the length of the cycle itself. For a linked list, the function f is simply "go to the next node" [S055].

Phase one is the meeting. A tortoise moves one step at a time and a hare moves two, until they hold the same value. They must meet inside the cycle, because once both are on it, the hare closes the distance by one position on every step [S055]. There is a more precise fact behind this: for indices at or beyond mu, the element at position i equals the element at position two i exactly when i is a multiple of lambda [S055].

Phase two finds mu. Put the tortoise back at the start, and now move both pointers one step at a time. The first place where they are equal is the cycle start, index mu [S055]. Why does that work? At the meeting, the tortoise has made i steps, and i is a multiple of lambda. After mu more steps, the restarted tortoise is at x mu, and the other pointer is at position i plus mu. Adding a multiple of the cycle length while you are on the cycle brings you back to the same element, so that is also x mu. And they cannot be equal earlier, because before that point the restarted tortoise is still on the tail and the other pointer is on the cycle (that is our explanation of [S055]).

Phase three finds lambda. Leave the tortoise standing on the cycle start and step the hare around until it comes back. The number of steps is lambda [S055].

Altogether, Floyd's algorithm takes order mu plus lambda steps and only constant memory, just two pointers and a counter [S055].

## Lists in disguise

Here is the idea that makes P10 far more useful than it first looks. You do not need a node pointer to use it. Any sequence produced by applying the same function, again and again, to values from a finite set must eventually repeat, and once it repeats, it cycles forever. That is exactly Floyd's setting [S055].

So listen for two kinds of signals. The first is "apply this rule repeatedly; does it loop?". Digit sums, pseudo-random generators and state machines all fit. The second is an array used as next-pointers: read each index i as pointing to index a of i. The research summary for this lesson lists both of these, a function iterated until it repeats and an array used as next-pointers, as signals for this principle [S055].

## Middles, gaps and palindromes

Three variants come up again and again.

To find the middle, move a fast pointer two nodes and a slow pointer one. When the fast one runs off the end, the slow one is at the middle [S011, S055]. For a list of even length there are two middles, and the loop condition decides which one you get. If you loop while fast is not null and fast's next is not null, starting both at the head, the slow pointer stops at the second middle. If you stop instead when the node two steps ahead of fast is null, the slow pointer stops at the end of the first half, which is exactly what the palindrome check needs. That is an observation you can verify by tracing a four-node list on paper.

To find the k-th node from the end, move a leader k nodes ahead, then move leader and follower together one step at a time. When the leader runs off the end, the follower is k from the end. That is one pass and constant space [S011, S055]. Do ask whether k equal to one means the last node; that convention varies [S011].

To check whether a list is a palindrome in constant extra space, find the middle, reverse the second half in place, compare the two halves, and then reverse the second half back, so the caller's list is unchanged [S011]. The simpler alternative, with linear extra space, pushes the first half onto a stack [S011].

## Hash set or two pointers?

Now the honest question. The hash-table alternative to Floyd is correct. You store every value, or every node address, and stop at the first one you have already seen. It takes mu plus lambda steps, but it also needs order mu plus lambda memory, and the values must be hashable or at least orderable [S055]. So the choice between the two is a decision about constraints, not about correctness.

Choose Floyd when extra space must be constant, or when the sequence is huge, say millions of states on a small device. Choose a hash set when memory is fine and you want the first repeated value directly, with less code to get wrong; a map from value to first index even gives you mu and lambda in one pass. And there is one specific case worth remembering: a read-only array of n plus one values, each between one and n. There, Floyd on the indices works in constant space and leaves the input untouched, while sorting would modify the input and a hash set would cost linear space. A third option is binary search over the range of values: count how many entries are at most the middle value, and if that count exceeds the middle value, the repeated value is in the lower half. That costs n log n time and constant space (our derivation from [S051], because "the count of entries at most mid is greater than mid" is a monotone predicate).

The course's table of input sizes points the same way: when n is around a million, or the problem demands constant extra space, it maps to single-pass methods such as two pointers and Floyd [S056].

## Limits of the method

Four limits to keep in mind. First, null checks. Phase one assumes there is a cycle. On a list without one, the hare must check both itself and its next node before every double step, or it will dereference a null pointer [S055]. Second, the meeting point is not the cycle start. Phase two is needed to find the start, and the number of steps in phase one is a multiple of lambda, not lambda itself, which is why phase three exists [S055]. Third, Floyd is not the only option. Brent's algorithm, which we only name here, teleports one pointer at powers of two and finds lambda directly [S055]. And fourth, not every pair of pointers is P10. Two pointers moving inward from both ends of a sorted array is principle P2, a different tool from an earlier lesson.

## Worked problem one: the cycle of an iterated function

A generator produces codes by the rule: next code equals x squared plus one, modulo eleven, starting from three. We want mu, the number of codes before the repeating block, and lambda, the block's length. In the understand step, ask whether the set of values is finite. It is, the numbers zero to ten, so the sequence must repeat [S055]. And ask about memory; assume it is tiny, constant extra space.

Now compute by hand. Three squared plus one is ten. Ten squared plus one is a hundred and one, which leaves two modulo eleven. Then five, then twenty-six, which leaves four, then seventeen, which leaves six, then thirty-seven, which leaves four again. So the value four, first seen at index four, repeats: mu is four and lambda is two. Notice that this is not a convenient example; the tail is longer than the cycle, which is good for testing.

The signals are "the same rule applied repeatedly to a finite set", "cycle start and length" and "constant extra memory". Two candidates fit. One is a hash map from each value to the index where it first appeared; the first value seen twice gives mu as its first index, and lambda as the current index minus mu [S055]. The other is Floyd's three phases. The hash map is correct but uses memory proportional to mu plus lambda, which breaks the stated limit, so it is kept only as a checker [S055].

Let us trace Floyd. Phase one starts after one move: tortoise at ten, hare at two. Then tortoise at two, hare at four. Then tortoise at five, hare at four. Then tortoise at four, hare at four: they meet after four steps, and four is indeed a multiple of the cycle length two. Phase two puts the tortoise back at three, and both step once at a time: ten and six, then two and four, then five and six, then four and four. They meet after four steps, so mu is four. Phase three starts on four and steps around: six, then four again, so lambda is two.

The lesson's program runs both methods and prints the same mu and lambda from each. Its test step points out two hot spots. Phase one must start after one move, because if both pointers started at the same value, the loop would stop immediately. And phase three starts its counter at one with the hare already one step ahead, so a fixed point, where f of x equals x, correctly gives a lambda of one, not zero.

## Worked problem two: the repeated value in a read-only array

The input is n plus one integers, each between one and n, so at least one value must repeat. The array may not be modified and extra space must be constant. Return the repeated value. In the understand step, confirm that only one distinct value repeats, and that the array really is read-only, because that rules out sorting in place or marking entries.

Take the array three, one, three, four, two, and read each index as pointing to the index stored in it. Starting at index zero: zero points to three, three points to four, four points to two, two points to three, and we are back in a loop. The loop is entered at three, and three is the repeated value, because two different indices, zero and two, both point at it.

The signals are "read-only", "constant extra space" and "values from one to n where indices from zero to n exist". That is an array used as next-pointers, an implicit list [S055]. Four candidates come to mind. Sorting and then comparing neighbours costs n log n [S037]. A hash set of seen values runs in linear time [S039]. Floyd runs on the index sequence [S055]. And binary search over the value range, as described earlier, runs in n log n time with constant space. Sorting modifies the input, and a sorted copy would need linear space; the hash set needs linear space [S055]. Both break a stated constraint. Binary search on the value is valid but slower than Floyd.

Why does Floyd's cycle start give the duplicate? Because no entry holds zero, index zero has no predecessor, so it lies on the tail. The cycle entry is the one node reached from two places, one on the tail and one on the cycle. And two indices holding the same value means exactly that this value is reached twice. So the value at mu is the answer (our derivation from [S055]). The cost is linear time and constant space.

In the test step, the important hot spot is that phase two restarts at index zero, the head of the implicit list, not at the value stored at index zero. And the function returns the meeting index, which is the repeated value; a comment in the code should say that, because it looks odd at first. The smallest case is n equal to one with the array one, one, which gives one.

## Worked problem three: a palindrome list in constant space

The input is a singly linked list of integers, whose nodes live in a vector, with indices as links. Decide whether it reads the same both ways, with constant extra space, and leave the caller's list looking unchanged. Ask whether an empty list counts as a palindrome, which it does, and whether you may modify the list temporarily, which you may, if you restore it.

Examples: one, two, three, two, one has odd length; the first half ends at the middle three, the second half, two then one, reversed reads one then two, and that matches the start, so yes. One, two, two, one is even and also yes. One, two, three, one compares one and two against one and three, so no.

The signals are "singly linked", "same forwards and backwards" and "constant extra space" [S059]. So the plan is: use slow and fast pointers to reach the end of the first half; reverse the chain after it; walk both halves, comparing; then reverse the second half again and link it back [S011]. That is three linear passes, so linear time and constant space.

The test step makes two good points. The compare loop is driven by the second half, which is never longer than the first, so it never runs off. The middle element of an odd list stays in the first half and is never compared, which is correct, since it matches itself. The program prints the list after each check to prove it was restored. Two further design points, which of the stopping conditions for slow suits even lengths and what changes about the guarantees you give the caller, are worth working out yourself in the lesson's questions.

## Common misconceptions

Five beliefs to drop. "The meeting point is the cycle start." It is just some node on the cycle; phase two finds the start [S055]. "Checking only fast's next is enough." On a list with no cycle, fast itself can become null, so check both [S055]. "Fast and slow pointers only work on linked lists." Any iterated function on a finite set, and any array read as next-pointers, is a list in disguise [S055]. "Phase one gives the cycle length." Its step count is a multiple of lambda; phase three measures lambda [S055]. And "the hash-set method is wrong." It is correct and simpler; its price is memory proportional to mu plus lambda and hashable values [S055].

## Recap

Principle P10 is signalled by a singly linked list, a cycle, a middle, a k-th element from the end, a palindrome, or a demand for constant extra space [S059]. Floyd's algorithm meets with one step against two, resets one pointer and moves both by one to find the cycle start, then laps once to find the length, all in linear time and constant space [S055]. Iterated functions and arrays used as next-pointers are lists in disguise, and in an array of n plus one values from one to n, the repeated value is the cycle entry. The middle comes from a fast and slow pair, the k-th from the end from a gap of k, and a palindrome check from middle, reverse, compare and restore [S011]. When memory allows, a hash set is the correct and simpler choice; choose Floyd when space must be constant or the input is read-only [S055].
