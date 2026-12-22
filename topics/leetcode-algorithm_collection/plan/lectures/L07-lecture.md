---
id: L07
title: "Sliding window, and when it fails"
minutes: 20
sources: [S002, S005]
---
## A window over neighbours

Welcome to lesson seven. Today's method is one of the best known on LeetCode, the sliding window. It is also one of the most misused ones. Many people see the words "contiguous subarray" or "substring" and write a window at once. Sometimes that is right, and sometimes it gives a wrong answer that passes the small examples and then fails a hidden test. So today we do it in a fixed order. First we check a condition. Only then do we write the window. At the end we look at a case where the condition is broken, and at what to do instead.

There are four parts. First, the monotone condition, and why the window needs it. Second, the two templates, one for the longest valid block and one for the shortest. Third, the window that keeps a minimum or a maximum with a deque. And fourth, the trap with negative numbers.

## First the condition, then the window

A sliding window is a block of neighbouring elements, from an index called `left` to an index called `right`, both ends included. Both ends only ever move to the right [S002]. In our five-step procedure, this belongs to step four, the structure step. The structure we recognise is this: we want the best block of neighbours that fulfils some rule. A block that fulfils the rule is called valid.

Think about how many blocks there are. An array of N elements has about N squared over two blocks. A window looks at only a few of them, roughly two N. So it skips almost all blocks without looking at them. The real question is: is it allowed to skip them? That depends on the rule, and there are two forms of the question.

If you want the longest valid block, ask: is every smaller block inside a valid block also valid? If you want the shortest valid block, ask: is every larger block around a valid block also valid? If the answer is yes, we call the condition monotone.

Here is why we need this. Take the longest case. Suppose the block from `left` to `right` is invalid. Every block that starts at the same `left` and ends further to the right contains this invalid block. If smaller blocks of valid blocks are always valid, then turning it around, a block that contains an invalid block must be invalid too. So all of those longer blocks are invalid, and we may drop `left` for ever. Without the monotone rule, one of those longer blocks might be valid, and the window would never look at it.

Let us test four rules. The rule "no letter appears twice" is monotone: if a block has no repeated letter, a smaller block inside it cannot suddenly have one. The rule "the sum is at most t" is monotone when all values are zero or positive: a smaller block can never have a larger sum. But the same rule with negative values is not monotone. If you remove a minus five from a block, the sum goes up, so a smaller block can break the rule that the larger one fulfilled. And the rule "the sum is exactly K", with negative values allowed, is not monotone either. So the short lesson is: a sum rule needs non-negative values before a window is safe [S002].

## Two templates

Now the code, explained in words. There are two templates, and they differ in only two places.

The template for the longest valid block goes like this. Move `right` from the first index to the last. At each step, add the new element on the right. Then, as long as the block is invalid, remove the element at `left` and move `left` one step to the right. When this inner loop stops, the block is valid again, and you record its length if it is the best so far.

The template for the shortest valid block looks almost the same. Again you move `right` and add the new element. But now the inner loop runs as long as the block is valid. Inside the loop you first record the length, and only then remove the element at `left` and move `left` on. The order matters: you record before each removal, because after the removal the block may no longer be valid.

So the two differences are the condition of the inner loop, invalid versus valid, and the place where you record the answer. There is also a start value to choose. For the longest block, start the best value at zero. For the shortest block, start it at a kind of infinity, for example N plus one. Then, at the end, if the best value is still that infinity, you know that no valid block exists.

A small detail that causes many off-by-one errors: the length of the block from `left` to `right` is `right` minus `left` plus one, because both ends are included.

Now the cost. There are two nested loops, so it looks like N squared. It is not. The index `right` moves N times. The index `left` also moves at most N times, but in the whole run, not per step of `right`, because it never moves back. Together that is at most two N moves, so the window is O(N) [S002]. This is the same counting argument you met with the monotonic stack in lesson five: do not multiply the loop bounds; count how often each index can move in total.

## The last-seen version

For the rule "no letter twice" there is a faster way to shrink. Instead of stepping `left` forward one by one, we can jump. Keep, for each letter, the index where it was last seen. When the new letter on the right was last seen at some position p, the block must start after p, so the new `left` is p plus one.

But there is a catch. The correct update is: `left` becomes the maximum of the old `left` and p plus one. Why the maximum? Because the old position p may already lie before the window. Then this earlier copy of the letter is no longer inside the block, it causes no problem, and `left` must stay where it is. If you wrote just "p plus one", `left` would jump backwards, and a window end must never move backwards.

The lesson's first worked example is LeetCode problem 3, Longest Substring Without Repeating Characters. In our words: you get a text, and you want the length of the longest piece of neighbouring characters in which no character occurs twice. Our version has up to a hundred thousand characters, all from the ASCII range. Let us run the five steps quickly. Scale: all N squared pieces are too many, so we need about O(N). Given: there are only a hundred and twenty-eight possible characters, so a small array of a hundred and twenty-eight integers can replace a hash map. Contradiction: brute force would check each piece for repeats again and again, and the last-seen array answers "where was this letter?" in constant time. Structure: we want the longest valid block, and "no repeat" is monotone, so a sliding window. Check: the empty text must give zero, `left` must never move backwards, and a C++ detail. A `char` can be negative, so convert it to `unsigned char` before you use it as an array index.

The program fills the last-seen array with minus one, meaning "never seen". Then for each position on the right it moves `left` to the maximum we just discussed, stores the new position of the letter, and updates the best length. For the word "banana" it prints three, for the word "keyboard" eight, because all eight letters are different, for "zzz" one, and for the empty text zero. The time is O(N), and the memory is constant, always a hundred and twenty-eight entries.

## The shortest valid block: Minimum Window Substring

The second worked example is LeetCode 76, Minimum Window Substring, a classic "shortest" problem. In our words: you get a text s and a list of needed characters t. Find the shortest piece of s that contains every character of t, each at least as often as it appears in t. If there is none, return an empty text.

The structure step says: shortest valid block, and a larger block around a valid one stays valid, because adding characters never removes a needed one. So the shortest template applies. The check step warns us that t can contain a letter twice. A set of letters is therefore not enough. We must count.

The program keeps a count array called `need`. At the start, `need` of a character says how many copies of it are still missing. A negative value means we have more copies than we need. There is also one number called `missing`, the total of needed characters that are still absent. This single number is the mediator from step three: instead of comparing all hundred and twenty-eight counts for each piece, we only ask whether `missing` is zero.

When a character enters on the right, we look at its count. If it was still positive, a needed character has arrived, so `missing` goes down by one. Either way the count goes down. Then, as long as `missing` is zero, the block is valid. We record its length if it is the shortest so far, and then remove the character at `left`: its count goes up, and if the count becomes positive again, one needed character is now absent, so `missing` goes up.

The program tries three cases. In the text "bxabcyacxbb" with the needed letters "abc", the answer is the piece "abc". With the needed letters "bba", the answer is "bxab". Notice why the shorter piece "ab" is not enough: it has both letters, but only one b, and t needs two. With the text "xyz" and the needed letters "zz", there is no answer, so the program returns an empty text. The time is the length of s plus the length of t, and the extra memory is constant.

## Fixed size, and the window minimum

Sometimes the window has a fixed size k. Then there is no inner loop at all: each step adds one element on the right and drops one on the left. For a sum this is easy. Add the new value and subtract the old one.

But what if you need the minimum of each window? A minimum cannot be undone. When the smallest element leaves the window, you do not know the new minimum without looking again. In lesson five the monotonic stack almost helped, but a stack cannot remove old elements at its bottom. The answer is a deque, a double-ended queue, which in C++ is `std::deque`. It can remove elements at both ends.

The monotonic deque stores the indices of all elements that can still become the minimum of some future window [S005]. For each new index there are four rules, and they are worth learning by heart: expire, pop, push, read.

Expire: if the index at the front has left the window, remove it at the front. Pop: remove from the back every element that is not smaller than the new one. These elements are older and not smaller, so as long as the new element is in the window, they can never be the minimum again. Push: put the new index at the back. Read: as soon as the first full window exists, the element at the front is the minimum.

Because of the pop rule, the values in the deque rise from the front to the back, and that is why the front always holds the minimum. And the cost: each index is pushed once and removed at most once, so the total work is O(N) [S005]. One single step can take longer, when many elements are popped at once, so the constant cost per element is an average over the whole run [S005]. For the window maximum, simply turn the comparison in the pop rule around.

Let us walk through the lesson's example by ear. The values are four, two, six, five, three, seven, and the window size is three. Index zero, value four: the deque holds four. Index one, value two: four is not smaller than two, so it is popped, and the deque holds two. Index two, value six: nothing to pop, the deque holds two and six, and the first full window is complete, so we read the minimum two. Index three, value five: six is popped, the deque holds two and five, minimum two. Index four, value three: now the front, the two at index one, has left the window, so it expires. Then five is popped, the deque holds three, minimum three. Index five, value seven: nothing to pop, the deque holds three and seven, minimum three. So the output is two, two, three, three.

One C++ detail from the program. The indices are of type `size_t`, which is unsigned. The expire test is written as "front plus k equals i", not "front equals i minus k", because i minus k would wrap around to a huge number when i is smaller than k.

## The trap: negative numbers

Now the case where the window fails. LeetCode 862, in our words: find the length of the shortest block whose sum is at least K. The values may be negative. The shortest template looks perfect for this. Let us try it on the values five, minus four, one, six, with K equal to seven.

After adding five, the sum is five, not enough. After adding minus four, the sum is one. After adding one, the sum is two. After adding six, the sum is eight, which is at least seven. So the template records the length four, removes the five, and the sum drops to three. That is too small, so the template stops. It reports four.

The right answer is two: the block one, six has the sum seven. What went wrong? After removing the five, the sum was three, and the template gave up. But the next element at the left, minus four, pulls the sum down. Removing it too gives seven, which is valid again. In other words, a larger block around the valid block one, six has a smaller sum. The condition is not monotone, and the window silently skipped the right answer.

You have already met a second case of this kind. LeetCode 560 from lesson six asks for blocks whose sum is exactly K, with negative values allowed. A window is wrong there too.

The fix is to go back to prefix sums. Every block sum is the difference of two prefix sums, whatever the signs of the values are. For a sum of exactly K, use prefix sums with an `unordered_map`, as in lesson six. For the shortest block with a sum of at least K, use prefix sums with a monotonic deque. The lesson's optional program does exactly that. It keeps positions of prefix sums in a deque, with rising prefix values. At the front, while the current prefix minus the front prefix is at least K, it records the length and removes the front, because a later end could only give a longer block with the same start. At the back, it removes every position whose prefix is not smaller than the current one, because the current position is later and not larger, so it is a better start for every future end. On our example five, minus four, one, six it prints two, and on one, minus two, one with K equal to five it prints minus one, meaning no such block. The prefix sums are stored as `long long`, because sums of many large values can leave the range of `int`.

So the habit for today is short. Before you write a window, look at the signs of the values. "Contiguous" alone does not mean "window" [S002].

## Recap

A sliding window needs a monotone condition: for the longest block, smaller blocks inside a valid one must stay valid, and for the shortest block, larger blocks around a valid one must stay valid. For the longest block, shrink while the block is invalid and then record; for the shortest, record and shrink while it is valid. Both ends only move to the right, so the whole run is O(N), and in the last-seen version you must take the maximum so that `left` never moves backwards. For the minimum or maximum of a moving window, keep a monotonic deque of indices with the four rules expire, pop, push and read. And when a sum rule meets negative values, the window is wrong, so switch to prefix sums with a map or with a deque.
