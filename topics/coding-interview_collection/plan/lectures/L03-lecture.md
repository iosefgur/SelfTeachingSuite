---
id: L03
title: "Two pointers, sliding window & testing"
minutes: 20
sources: [S001, S005, S022, S033, S048, S049]
---
## Two ideas for one lesson

Welcome to the third lecture. Today has two halves that fit together better than you might expect. The first half is a pair of techniques, two pointers and the sliding window, that turn many quadratic scans into linear ones. The second half is testing: how to build a short, well-organised list of test cases, and how to write a small test driver in C++. They belong together because two-pointer code is exactly the kind of code that is full of off-by-one traps, and you need a disciplined way to catch them.

In terms of the six-step method, today focuses on step three, break down and design, and step six, test. We will cover the theory of each technique, then the testing discipline, and then three worked problems.

## Two pointers

Two pointers means keeping two indices that each only ever move in one direction, guided by an invariant that tells you which one to move [S033]. There are two shapes [S033].

In the opposite-ends shape, one index, call it lo, starts at the front, and the other, hi, starts at the back, and they move toward each other. The classic use is finding a pair with a given sum in a sorted array. If the sum of the two elements is too small, move lo forward. If it is too big, move hi backward.

In the same-direction shape, both indices start at the front, and the range between them is a window. That is the sliding window, which we come to shortly.

Why is this linear? Each pointer moves at most n times and never backs up, so the whole scan is order n. And the reason it is correct is a monotonic property: every move discards only candidates that cannot possibly be the answer [S033]. Think about the pair sum. If the front element plus the back element is too small, then the front element plus any other remaining element is also too small, because all the others are no bigger than the back element. So the front element can never be part of an answer, and moving past it loses nothing. Notice that this argument needs sorted input. If the input is not sorted, the opposite-ends form usually means sorting first, which adds n log n [S033].

There is a lovely lesson about the best conceivable runtime hiding here. CTCI walks through a problem: count the elements that two sorted arrays have in common [S005]. The brute force compares everything with everything, quadratic. Binary search improves it to n log n. A hash set brings it to linear time, but with linear extra space. And then the book notices that the hash solution never used the word sorted. A merge-style scan with two pointers gives linear time and constant space [S005]. Once your time has reached the BCR, which here is linear because you must read every element, the next target is space, and reaching the BCR with constant extra space means you are done [S005]. It is also a lesson in listening: the word sorted was in the statement for a reason.

## Sliding windows

A window is the range between the two indices of a same-direction scan [S033]. It comes in two flavours.

A fixed-size window of length k slides by adding the entering element and removing the leaving one, while keeping a running aggregate such as a sum or a set of counts. Each step is constant time, so the whole pass is linear. If you want the minimum or maximum of each window, you need extra structure: a sorted multiset gives n log n in total, and a monotonic deque gives linear time [S033]. We build the deque in the next lesson.

A variable-size window also has both ends moving only to the right. You extend the right end, and while the window is invalid, you shrink it from the left [S033]. Typical examples are the longest stretch whose total is at most some limit, or the longest stretch of distinct values, tracked with a set of the elements currently inside [S033].

CTCI's do-it-yourself technique often leads straight to a window [S005]. Suppose you must find every place in a long string b where some permutation of a short string s occurs. Generating every permutation of s and searching for each costs about s factorial times the length of b. Instead, slide a window of length s over b and ask whether each window is a permutation of s, which is far cheaper. You discover that by doing a big example by hand and noticing that your eyes naturally look at windows.

Now the condition that decides whether a variable window is correct at all. Validity must be monotone: shrinking a valid window keeps it valid, and growing an invalid window keeps it invalid. "Total at most t" has that property only when every value is non-negative [S033]. With negative numbers, adding an element can make the sum smaller, so throwing away the left part may throw away the answer, and the invariant breaks. When negatives appear, go back to prefix sums plus a hash map from the previous lesson.

## Testing like an interviewer

CTCI gives a testing order, and the order matters [S005]. First, a conceptual test: read each line as if you were doing a code review and ask whether it does what you meant. Second, look at weird-looking code: a size minus two, a loop starting at one, a max you did not expect. Third, check the hot spots: base cases, integer division, null nodes, the start and end of a traversal. For C and C++, add unsigned arithmetic to the hot spots. A loop that counts a size t index down while it is greater than or equal to zero never ends, because an unsigned value is always at least zero [S005, S022]. Fourth, run small test cases of three or four elements, not the big design example, which is slow to re-trace. Fifth, the special cases: empty, a single element, extremes [S005].

When a test fails, find out why before you change anything. The first patch that comes to mind usually fixes the symptom and leaves the cause in place [S005].

What makes a test list good is organisation, not length; interviewers notice whether you categorise your cases [S022]. CTCI suggests four groups. Normal inputs. Extremes, such as empty, one element, or very large. Null or illegal inputs. And strange inputs, such as data that is already sorted or sorted in reverse. Then define the expected result for each, including side effects such as "the input is left untouched" [S022].

Boundary-value analysis makes the extremes group systematic [S049]. Split the possible inputs into equivalence partitions, which are sets of inputs the program should treat the same way, and pick one value from the middle of each. Faults cluster at the boundaries, so test the minimum and maximum of each partition, with one value on each side of every boundary, two cases per boundary, using the smallest step the type allows, which for integers is one. When a boundary borders an invalid region, include a value from that region to show the program handles it in a controlled way. And remember that a boundary value must be a real member of a partition, not just some value near the edge [S049].

## Test drivers in C++

In an interview, and in the Study App, the simplest test harness is a few lines of your own: a check helper that takes a name, the value you got and the value you wanted, and prints pass or fail with both values. Main calls it once per case. That follows the course's six-step note, which advises writing small automated tests instead of only tracing by hand [S001].

In a real project you would use GoogleTest [S048]. The lesson shows a fragment for reading rather than running, because GoogleTest is not installed for the Run button. A test is declared with a macro called TEST, which takes a suite name and a test name; both must be valid identifiers without underscores [S048]. Inside, you write expectations such as EXPECT_EQ, with the value you got and the value you wanted.

The key distinction is between EXPECT and ASSERT [S048]. A failed EXPECT is nonfatal: the test keeps going and can report more bugs. A failed ASSERT is fatal and returns from the current function. So prefer EXPECT, and use ASSERT only when continuing would be pointless or dangerous, for instance when the lines after the check cannot make sense once it has failed. A fixture, declared with TEST_F and a class derived from the testing base class, gives every test a fresh object, so state never carries over from one test to the next. And RUN_ALL_TESTS returns zero when everything passed; you call it once and return its result from main [S048].

## Worked problem one: pair sum, and common elements

Step one, understand. You get a sorted array and a target, and you must return one pair of values that sums to the target, or report none. Clarify: sorted ascending? Yes, and that is the detail that matters [S005]. May the same element be used twice? No. Any pair or all pairs? Any one. Negatives? Allowed. The second part: given two sorted arrays of distinct values, count how many values they share.

Step two, the example: one, three, four, six, eight, eleven, with target ten. Start with one and eleven, twelve, too big, so move hi back. One and eight make nine, too small, move lo forward. Three and eight make eleven, too big. Three and six make nine, too small. Four and six make ten, found. For the second part, compare with two, three, six, nine, eleven, thirteen: the common values are three, six and eleven, a count of three.

Step three, design. The brute force tries every pair. Using BUD, the bottleneck is the inner search for the complement, and a hash set removes it, reaching linear time but with linear space. It ignores the unused information, sorted [S005]. Two pointers use it and drop the extra space [S005, S033]. The invariant is that no pair outside the current range can be an answer. For the common count, walk an index through each array, advance the one with the smaller value, and on equality count it and advance both, a merge-style scan [S005]. Step four: two pointers give linear time and constant space; for two arrays of sizes n and m, the merge scan is n plus m time and constant space [S005].

The program, in words, first returns nothing if the array has fewer than two elements. Only then does it set hi to the size minus one, which is safe because the size is at least two. It loops while lo is strictly less than hi, sums the two elements as a long long to avoid overflow, and moves exactly one pointer per step. A second function does the merge-style count. Main prints the pair four and six, the count three, none for a single-element array, and the pair two and two for the array two, two with target four.

Step six. The weird-looking code is size minus one: on an empty vector that would be a huge unsigned number, which is why the size check comes first [S005]. The hot spots are the loop condition, strictly less than rather than less-or-equal, which would pair an element with itself, and integer overflow in the sum. And the two equal values at different positions are a legitimate pair. As a refactoring note, the counting loop is a reusable merge skeleton [S001].

## Worked problem two: longest substring without repeats

Given a string of bytes, find the length of the longest contiguous substring with no repeated character. Clarify: substring, not subsequence; case-sensitive; and an empty string gives zero.

Do the design example by hand with the word interview. The window grows to i, n, t, e, r, v. The second i forces the left edge past the first i, giving n, t, e, r, v, i, length six. The second e then pushes the left edge past the first e. The answer is six. Keep a tricky edge case for later: a, b, b, a, where a repeat's last occurrence is to the left of the current window.

The brute force checks every substring for duplicates, cubic time. What did your hand do? It kept a window and jumped the left edge, so this is a variable sliding window [S033, S005]. Extend the right end; if the new character was last seen at a position inside the window, move the left edge just past it. Store the last-seen positions in an array of two hundred fifty-six ints, trading space for time. During the walk-through you discover a hot spot: the left edge must never move backwards, so the new left edge is the maximum of its current value and one past the last occurrence. The right end moves n times and the left only forwards, so the time is linear, and the space is a constant two hundred fifty-six slots [S033].

The program fills the last-seen array with minus one, then loops the right end over the string. It casts each character to unsigned char before using it as an index, because a plain char can be negative, a C habit worth keeping. It updates the left edge with the max rule, records the position, and updates the best length. Main prints six for interview, one for four a's, zero for the empty string, and two for a, b, b, a.

That last case is the reason the max rule exists. At the final a, one past its last occurrence is position one, but the left edge is already at two. Without the max, the window would jump back and report three, a wrong answer that only a test with an old repeat exposes [S005].

## Worked problem three: the shortest subarray with a large enough sum

Given an array of positive integers and a positive target, return the length of the shortest contiguous subarray whose sum is at least the target, or zero if none exists. Ask: are all values positive? Yes, and that is what makes a window valid. What if the target is zero or negative? Treat it as illegal input and return zero.

With the array one, four, two, two, five, one and target eight: grow to one, four, two, two, sum nine, length four. Shrink to four, two, two, sum eight, length three. Shrink again and the sum is too small, so grow with five, and so on. The answer is three.

The brute force tries every start and extends until the target is reached, quadratic. The variable window extends the right end and, while the sum is at least the target, records the length and shrinks from the left [S033]. It is correct because every value is positive: shrinking can only lower the sum, and growing can only raise it [S033]. Linear time, constant space.

The function is short; the test driver is the point. Main calls the check helper for five cases. A typical array, expecting three. An empty array, expecting zero. A single nine with target eight, expecting one. One, one with target five, expecting zero, the "no window" case. And four twos with target eight, expecting four, where the answer is the whole array. All five print pass.

Look at how those cases were chosen: by partitioning the input space according to what the answer looks like [S049, S022]. The typical case represents the middle of the main partition. The empty array is CTCI's extreme group [S022]. The single element that reaches the target is the smallest possible answer, and the whole array is the largest, the lower and upper boundaries of the answer length. And no window at all is the not-found partition. Boundary analysis suggests natural additions, two per boundary: a single element that just misses, such as seven with target eight, and a whole array that sums to exactly one less than the target. And an illegal target [S049, S022].

## Recap

Opposite-end two pointers on sorted data are linear because each move discards only impossible candidates, plus n log n if you must sort first [S033]. After you reach the time BCR, work on space: the sorted two-pointer scan matches the hash set's linear time with constant space [S005]. Fixed windows add the entering element and remove the leaving one, while variable windows extend right and shrink left, and they are correct only when validity is monotone, for example with non-negative values [S033]. Test in CTCI's order, conceptual read, weird code, hot spots, small cases, special cases; group your cases into normal, extreme, illegal and strange; and fix root causes, not symptoms [S005, S022]. Equivalence partitions with two values per boundary give a short, complete test list, which you write as a check driver here and as GoogleTest EXPECT cases in a real project [S049, S048].
