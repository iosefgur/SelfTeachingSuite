---
id: L05
title: "Nearest greater or smaller: the monotonic stack"
minutes: 18
sources: [S001, S005, S006, S021]
---
## The signal

Welcome to the fifth lecture. Today is about one pattern, and the pattern has a very clear signal. Some problems ask the same question for every element of an array: which is the nearest later element that is larger than me? The word "nearest" may be replaced by "first", "next" or "previous". The word "larger" may be replaced by "smaller", "warmer", "lower". Whenever you hear "for each element, the nearest larger or smaller one", this lecture is the tool.

Let us start, as always, with the brute force. For each element, walk to the right until you find a larger one. That is correct. But think of a falling array, such as nine, eight, seven, six. Nobody has an answer, so every walk goes all the way to the end. With N equal to a hundred thousand, that is about N squared over two, five billion steps. Step one allows only about a hundred million simple steps per second [S001]. So the brute force is far too slow.

Step three asks: what do we repeat? We walk over the same small elements again and again. And here is the key observation. Once a larger element has arrived, the small elements before it can never be the answer for anybody who comes before them in the scan. They are hidden behind the larger one. So we should forget them. The container that forgets in the right order is a stack: we add and remove only at one end, the top.

## The method: pop, read, push

A monotonic stack is a stack that we keep sorted, by removing elements before each push [S006]. We scan from left to right, and for each new element x we do three things.

First, pop: remove every element on top of the stack that the new element makes useless. Second, read: look at the top. If the stack is empty, there is no answer. Third, push the new element.

Let us take the classic variant: for each position, the nearest earlier element that is strictly smaller. For this variant we pop every value that is greater than or equal to x [S006]. As a result, the stack always grows from bottom to top. That is the invariant.

Why is it safe to pop? A popped value lies to the left of x, and it is not smaller than x. Any later element that could have used it as an answer can use x instead, because x is at least as small, and x is nearer. So the popped value is dominated, and we lose nothing by forgetting it.

Let me trace a short example by ear, with the values zero, eight, four, twelve, two, and indices from zero to four. We ask for the index of the nearest earlier smaller value. Zero arrives: the stack is empty, so no answer, and we push zero. Eight arrives: the top is zero, which is smaller, so nothing pops; the answer for eight is index zero; push. Four arrives: eight is not smaller than four, so it pops; now the top is zero, and the answer for four is index zero; push. Twelve arrives: the top is four, smaller, so the answer is index two; push. Two arrives: twelve pops, four pops, zero stays; the answer is index zero. So the answers are none, zero, zero, two, zero [S006].

Now the cost. The inner while loop looks like a second loop of N steps, which would make the whole thing N squared. But count the pops, not the loops. Each element is pushed exactly once and popped at most once. So there are at most N pushes and N pops in total: order N [S006]. One single element, like the two in our trace, may cause many pops. But it can only do so because many earlier elements caused none. This is the same kind of counting argument as the swaps in lecture three: a while inside a for is not automatically N squared, when the total number of inner steps is limited.

In C++ we use a `std::vector` of `int` as the stack: `back` is the top, `push_back` pushes, `pop_back` pops. Always check that the stack is not empty before you read `back`.

## Two moments for the answer, four variants

There are two different moments at which you can collect answers in one left-to-right scan.

On push: after the pops, the top is the answer for the new element. This gives you the nearest earlier element, as in our trace.

On pop: the new element is the answer for the element that is being popped. This gives you the nearest later element. And elements still on the stack at the end simply have no answer.

That gives four variants. Nearest smaller on the left: pop while the top is greater than or equal to x, and answer on push; the stack is rising. Nearest larger on the left: pop while the top is less than or equal to x, answer on push; the stack is falling. Nearest smaller on the right: pop while the top is strictly greater than x, answer on pop. Nearest larger on the right: pop while the top is strictly less than x, answer on pop. In the two "on the right" variants, equal values are allowed to stay on the stack.

Our source gives the first variant directly. The others follow from it: turn the comparison around for "larger", and read the answer on pop for "on the right" [S006]. Please do not learn these four lines by heart. Ask one question instead: which old elements does x make useless, or which does it answer? Those are the ones you pop.

Here is an example of the last variant, nearest larger on the right, with four, one, three, six. Push four, push one. Then three arrives and pops one, so the next larger of one is three. Push three. Then six arrives, and it pops three and then four, so the next larger of both is six. Nothing ever pops six, so six has no answer.

## Indices, widths and equal values

Three practical details make the difference between a working stack and a buggy one.

First, store indices, not values. The value is always available as a of i. But from a value you cannot get back to its position. If the problem asks for a distance, a width, or a number of days to wait, you need the index [S006]. If you always store indices, you are never wrong.

Second, widths after a pop. Suppose the stack is rising, and the new element at index i pops a bar. Look at the index that is now below it on the stack; call it top. The bar at top is the nearest one on the left that is not higher than the popped bar. Everything strictly between top and i is at least as high as the popped bar: those bars were either popped earlier, or they are the bar itself. So the popped bar can stretch over all indices from top plus one to i minus one, and its width is i minus top minus one. If the stack is empty after the pop, nothing on the left stops it, and the width is simply i.

Third, equal values. The comparison decides who pops whom [S006]. Take "nearest strictly larger on the left" for six, four, four, and look at the last four. If we pop while the top is less than or equal to x, the first four is popped, the top is six, and the answer is six: correct. If we pop only while the top is strictly less than x, the first four stays, and the answer is four. But four is not larger than four, so that is wrong. The rule is: when the answer is read on push, equal values must be popped if the problem says "strictly". When the answer is read on pop, equal values must stay, because an equal element is not an answer yet.

## Worked problem: next greater element

The lesson's first example is LeetCode four hundred ninety-six. In our words: you get an array of distinct values, and a list of queries, each of which is one of those values. For each query, report the first larger value to the right of its place in the array, or minus one.

Step one: N up to a hundred thousand, so N squared is too slow. Step two: the values are distinct, so a value can serve as a key. Step three decides: the brute force walks over the same small values for every query. The mediator is a monotonic stack that answers all values in one scan, plus an unordered map from each value to its answer.

The program scans the array once. While the top of the stack is smaller than the new value, the new value is the answer for the top, so it is written into the map and the top is popped. Then the new value is pushed. Afterwards, each query is looked up in the map. Step five: a value that is never popped has no answer, and gets minus one. And use `find` for the lookup, because the square-bracket operator would insert every missing key [S021]. For the array four, one, three, six, five, two, eight and the queries one, four, five and eight, the answers are three, six, eight, and minus one. Let me trace that scan, so you hear the pops happen. Four arrives: push. One arrives: one is not smaller than four, so nothing pops; push. Three arrives: it pops one, so the answer for one is three; four stays; push three. Six arrives: it pops three and then four, so both get six; push six. Five arrives: six is not smaller, so push five. Two arrives: push two. Eight arrives: it pops two, five and six, and all three get eight. At the end only eight is on the stack, so eight has no answer. Count the pops: six in total, for seven elements. Never more pops than pushes.

Here storing values on the stack is fine, because the task asks for a value, and all values are distinct. The cost is order N plus Q on average, with order N memory.

## Worked problem: the largest rectangle in a histogram

The second example is harder and more beautiful: LeetCode eighty-four. In our words: bars of width one stand side by side, and you know their heights. Find the largest area of an upright rectangle that lies completely inside the bars.

First an observation. The best rectangle is exactly as high as one of its bars; otherwise we could make it higher. So for each bar we ask: how far can it stretch to the left and to the right? It stops at the nearest smaller bar on each side. That is the signal of today, on both sides at once.

Step one: N up to a hundred thousand, and stretching every bar by hand is order N squared. Step two: the order matters, so we may not sort. Step three decides: for each bar we would search the nearest smaller bar on both sides again and again. The mediator is one rising stack of indices. When a bar is popped, both of its borders are known at that moment: the right border is the new element that popped it, and the left border is the index now below it. Width is i minus top minus one, or i if the stack is empty, exactly as we said.

Step five has two checks. The area can be a hundred thousand times a billion, ten to the fourteenth, which is far too large for an `int`, so the area is a `long long`. And bars left on the stack at the end must still be measured. The neat solution is a sentinel: an extra bar of height zero after the last one. A sentinel is an extra value that saves you a special case. Height zero pops everything that is left.

Let us trace the heights two, five, three, four, one, three. Index zero, height two: push. Index one, height five: push. Index two, height three: it pops the five, whose left neighbour on the stack is index zero, so its width is two minus zero minus one, one, and the area is five. Push. Index three, height four: push. Index four, height one: now three bars pop. The four gets width one, area four. The three gets width four minus zero minus one, which is three, so its area is nine. Notice that this bar of height three also covers index one, where the higher bar was popped long ago. Then the two pops with an empty stack below, so its width is four and its area eight. Push. Index five, height three: push. Then the sentinel pops the three, area three, and the one, with width six, area six. The best area is nine.

What about equal bars? With "greater than or equal" in the pop condition, the first of two equal bars is popped early and gets a width that is too small. That does no harm: the last of the equal bars has the same height and gets the full width. Three bars of height four give twelve, as they should. The cost is order N time and order N memory.

## The trap: when the stack is the wrong tool

Two warnings. First, a moving window. "The maximum of every block of k neighbours" sounds similar, but there old elements expire: they leave the window on the left. Take eight, two, five, with k equal to two. After the five, a falling stack holds eight and five. But the window now contains only two and five, so the eight must go. And the eight is at the bottom, while a stack removes only from the top. You need a structure that can remove at both ends, a deque [S005]. You will meet it in lecture seven.

Second, too much tool. "Is there any smaller element before me?" does not ask for the nearest one. A single variable holding the smallest value so far is enough: order N time, order one memory.

## Recap

The signal is: for each element, the nearest larger or smaller one. The loop is always the same: pop what the new element makes useless, read the top, push the new index [S006]. Each index is pushed once and popped at most once, so the whole scan is order N, even with a while inside the for. Read the answer on push for the nearest earlier element, and on pop for the nearest later one; the width after a pop is i minus top minus one, or i when the stack is empty. Store indices, choose the comparison carefully for equal values, and switch to a deque when old elements expire [S005].
