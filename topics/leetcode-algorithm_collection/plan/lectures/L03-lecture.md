---
id: L03
title: "The array as its own hash table"
minutes: 19
sources: [S025, S026, S027]
---
## When the values fit the positions

Welcome to the third lecture. We are still in step two, "what is given?". In the last lecture a narrow value range gave us a frequency vector: a second array, indexed by value. Today the range is even narrower. The values fit the positions of the array itself. And when that happens, the array can store its own notes, and you need no second container at all.

Let me first remind you what a hash table does. It answers the question "have I seen this value?" by turning the value into a position. Usually that takes a hash function. But sometimes the value already is a position. If an array has n slots and its values are the numbers from one to n, then the value v belongs naturally at index v minus one. We call that slot the home of v.

There are two preconditions, and you need both of them [S025][S026]. First: the values are in the range one to n, or you can filter out all the others because they do not matter. Second: you are allowed to modify the input, because the notes are written into the array itself.

The reward is order n time with order one extra space, meaning memory beyond the input; the list of results you return does not count [S026]. Compare that with a separate array of n flags: it is also order n time, but it costs order n extra space [S025].

If the first precondition fails, say the values go up to a billion, then a value has no home slot. If the second precondition fails, the method is simply forbidden. So check both in step two, before you write any code.

## Sign marking

The first technique is sign marking. Every slot holds a positive number, so the sign of each number is a free bit of memory. We use it as a flag that says: the value whose home is here has been read.

The procedure is short. For each slot i, take the absolute value of what is stored there; call it v. Go to the home slot, v minus one. If the number there is still positive, make it negative [S026]. When you have done this for every slot, any slot that is still positive belongs to a value that never occurred.

Why should we trust this? There is an invariant, a statement that stays true after every step: after k values have been read, slot v minus one is negative exactly when v is among those k values. Let me argue it in four short points.

One: at the start nothing has been read and every slot is positive, so the statement holds.

Two: reading v makes slot v minus one negative and changes no other slot, so the statement remains true for every other value.

Three: if v was already read before, its home slot is already negative. We only negate positive numbers, so it stays negative. This is why the test "only if positive" matters. Without it, a second copy of v would flip the sign back, and v would look absent.

Four: a mark changes the sign of a number, never its size. So the absolute value of any slot is always the original value, even if that slot was itself marked before we reached it. That is why we always read with the absolute value. If you read a slot directly, you may get a negative number and compute a negative index [S026].

There are limits. Zero cannot carry a sign, and a negative input value would look like a mark. So the values really must be one to n.

And there is a nice bonus. Because the sizes are untouched, one more pass that replaces every number by its absolute value restores the input exactly, in order n. That follows directly from point four.

## Worked problem: the disappeared numbers

The lesson's first example is LeetCode four hundred forty-eight. In our words: an array has n slots, each holding a number from one to n. Some numbers appear more than once, so others are missing. List the missing numbers, without extra memory that grows with n. The array may be changed.

Step one: n is up to a hundred thousand. Scanning the whole array for each candidate number would be ten to the tenth steps, too slow. Step two decides: the values are one to n, and we may modify, so both preconditions hold and we use sign marking. Step three: the brute force keeps asking "does v occur?", and the sign of slot v minus one now answers it in constant time. Step five: read with the absolute value, negate only positive numbers.

Let me trace the lesson's run by ear. The array is five, two, six, two, one, five. We read five and negate slot four, which held one, so it becomes minus one. We read two and negate slot one. We read six and negate slot five. We read the second two: slot one is already negative, so nothing changes. Next, slot four holds minus one; its absolute value is one, so we negate slot zero. Finally we read the last five; slot four is already negative. Now look at which slots are still positive: slots two and three. So the missing numbers are three and four. One last pass with absolute values gives back the original array. Total cost: order n time and order one extra space. The lesson's version prints the array after every mark so that you can follow it; that printing costs order n squared and must be removed before you submit.

## Cyclic placement

The second technique goes one step further. Sign marking writes a note at home. Cyclic placement sends the value itself home.

At slot i, you swap the value there with the number in its home slot. You repeat this, still at slot i, until slot i holds a value that cannot move or need not move [S026]. There are two such cases. Either the value is outside one to n, so it has no home and we leave it. Or the home slot already holds the same value, which means the value is at home, or it is a duplicate.

That second stopping rule is essential. Without it, a duplicate would make the loop swap two equal numbers forever [S026]. A common wrong version only tests "slot i does not yet hold i plus one". That version runs forever on duplicates, and it also tries to send values outside the range to slots that do not exist. Test the range first, then compare with the home slot.

Does the loop end? Here is the argument. We swap only when the home slot of v does not hold v yet. After the swap, it does. And it never loses it, because a slot that holds its own value is never swapped again. So every swap makes at least one more slot correct. There are n slots, so there are at most n swaps in total, for all values of i together. The inner while loop looks like it could make the whole thing order n squared, but count the total work, not the shape of the loops. The whole method is order n.

Is the result right? When the loop leaves slot i, the value there either has no home, or its home already holds the same value. Correct slots stay correct. So at the end, slot v minus one holds v exactly when v occurs in the input.

One practical warning. Store the home index in a variable before you swap. If you swap by hand, the value at slot i changes after the first assignment, and the expression for its home then points somewhere else.

When do you prefer placement to marking? When the array may contain zeros, negatives or large values, and only the range one to n matters. Sign marking would need an extra cleaning pass first [S025].

## Worked problem: the first missing positive

That brings us to the lesson's second example, LeetCode forty-one, rated hard. In our words: you get n whole numbers in any order, including negatives, zeros and large values. Find the smallest positive number that is not in the array, in order n time and order one extra space.

At first the method seems not to fit, because the values are not one to n. But the answer is. The n slots hold at most n different positive numbers. If they are exactly one to n, the answer is n plus one. Otherwise, one of one to n is absent, and the smallest absent one is the answer [S026]. So zeros, negatives and values above n can be ignored. We filter into one to n, and cyclic placement does exactly that, because it leaves out-of-range values where they are.

Let me trace the first test of the lesson: four, minus two, one, three, nine, three. At slot zero we find four. Its home is slot three, which holds three, so we swap. Now slot zero holds three. Its home is slot two, which holds one, so we swap again. Now slot zero holds one, which is at home. We move on. Minus two has no home. One is placed, three is placed, four is placed. Nine is too large. The last three finds its home already holding three, so it is a duplicate and stays put. Now we scan: slot zero holds one, good; slot one holds minus two, not two. So the answer is two. Two other tests are worth hearing: one, two, three in any order gives four, which is n plus one, and an empty array gives one. In total, at most n swaps plus one scan: order n time, order one extra space.

## One problem, three ways

It helps to see one task solved with all three ideas side by side. Take a yes-or-no task: values one to n, and we only ask whether any value occurs more than once.

The first way is a separate array of n flags. You walk through the input and set the flag for each value; the moment a flag is already on, you answer yes. It is order n time and order n extra space, and it does not touch the input at all [S025]. If the input is read-only and memory is allowed, this is the simplest correct answer.

The second way is sign marking, as we traced: a value whose home slot is already negative is a repeat. Order n time, order one extra space, and the input is changed, though it can be restored [S026].

The third way is cyclic placement. You send every value home, and duplicates stop where they are. Afterwards, by the correctness argument we just made, slot v minus one holds v exactly when v occurs. So a slot that does not hold its own value betrays a repeat somewhere [S026]. Again order n time and order one extra space.

So which one would you choose? The answer depends only on the two preconditions, and on what the caller needs afterwards. That is the whole lesson in one example: the algorithm follows from what is given.

## When the method is forbidden

Now the most important judgement of the day: what do you do when a precondition fails? If the values are one to n but the input is read-only and extra memory is allowed, simply use one flag per value, as in the last lecture: order n space. If the values go up to a billion, sort a copy, or use the hash containers of the next lecture. You can always copy the input and change the copy [S025], which is correct but costs order n space, so a flag vector is usually simpler. And remember the misconception "order one space is always better". It costs you the input. If the caller still needs the array, you must undo the marks, or pay for a copy [S025].

There is one special case where you cannot change the input and still want order one space: when exactly one value repeats. That is the lesson's trap.

## The trap: the duplicate you may not touch

The problem is LeetCode two hundred eighty-seven. In our words: an array holds n plus one numbers, each from one to n. One value is repeated, possibly several times, and no other value is. Find it with order one extra space and without changing the array.

The values one to n invite you to mark signs. But marking changes the array, and sorting in place does too. The second precondition fails. A set of seen values would cost order n space, which is not allowed either.

The way out is Floyd's cycle finding [S027]. Read the array as a map: from index i, go to index a of i. Start at index zero. There are only finitely many indices, so this walk must eventually enter a cycle. Index zero is not on that cycle, because no value is zero, so nothing ever leads back to zero. The first index of the cycle, its entrance, is therefore reached from two different slots: one from the path leading into the cycle, and one from the last index of the cycle. Two slots hold the same value, and that value is the entrance. So the entrance is the duplicate.

How do you find the entrance without memory [S027]? In phase one, a slow walker takes one step at a time, and a fast walker takes two steps at a time, until they meet somewhere inside the cycle. In phase two, put the slow walker back at index zero, and now let both take one step at a time. They meet exactly at the entrance.

Why does phase two work? If the slow walker made t steps when they met, the fast one made two t. They stand on the same index, so the difference, t, is a whole number of rounds of the cycle. Let m be the number of steps from zero to the entrance. After m more steps, the fast walker has made two t plus m steps, which is m steps plus a whole number of rounds. So it stands at the entrance, and the slow walker, after exactly m steps from zero, is there too.

The lesson's example array is four, one, three, six, three, two, five. The walk from zero goes zero, four, three, six, five, two, and back to three. So the cycle is three, six, five, two, and its entrance is three. Indeed slots four and two both hold three. The program takes the array by constant reference, so the compiler itself forbids any change. Cost: order n time, order one extra space.

## Recap

A value v in the range one to n has a home at index v minus one, and you also need permission to modify the input; check both preconditions in step two [S025][S026]. Sign marking flags a value by negating its home slot: read with the absolute value and negate only positive numbers, and one extra pass undoes everything. Cyclic placement swaps each value home and stops when it is out of range or its home already holds the same value, so there are at most n swaps in total, and the first missing positive is always between one and n plus one [S026]. When the input is read-only, use a flag vector, or, if one value repeats and space must be constant, Floyd's two walkers [S027].
