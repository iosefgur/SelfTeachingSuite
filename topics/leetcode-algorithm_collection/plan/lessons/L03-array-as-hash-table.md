---
id: L03
title: "The array as its own hash table"
subtopics: [ST05]
minutes: 48
prerequisites: [L02]
---
> **Today's step: Step 2, "What is given?"** In L02 a narrow value range gave you a frequency vector.
> Today the range is even narrower: the values fit the positions of the array itself.
> Then the array can store the notes, and you need no second container.

## Objectives
By the end of this lesson you can:
1. **State** the two preconditions for using an array as its own hash table.
2. **Implement** sign marking and **prove** that duplicates do no harm.
3. **Implement** cyclic placement and **prove** that its swap loop ends after at most n swaps.
4. **Choose** another method when the input must not be changed.

## Theory

### The idea and its two preconditions
A **hash table** answers "have I seen this value?" by turning the value into a position. Sometimes the value already
is a position. If an array has n slots and its values are 1..n, then value v belongs to index v − 1. We call this slot
the **home** of v.

You need both of these [S025][S026]:
1. **The values are in 1..n**, or you can filter out all others because they do not matter.
2. **You may modify the input.** The notes are written into the array itself.

The reward is O(n) time with O(1) **extra space**: memory beyond the input. The result list is not counted [S026].
A separate array of n flags also takes O(n) time, but O(n) space [S025].

If precondition 1 fails (say, values up to 10^9), value v has no home slot. If precondition 2 fails, the method is
simply forbidden. Check both in Step 2, before you write code.

▶ Check: L03-Q1

### Sign marking
Every slot holds a positive number, so its **sign** is a free bit of memory. Use it as a flag: "the value that lives
here was read".

For each slot i: take `v = abs(a[i])`, go to the home slot `v - 1`, and make that number negative if it is still
positive [S026]. At the end, a slot that is still positive belongs to a value that never occurred.

**Invariant** (a statement that is true after every step): *after k values are read, slot v − 1 is negative exactly
when v is among those k values.*

**Proof.**
1. At the start k = 0, nothing is read, and all slots are positive. The statement is true.
2. Reading v makes slot v − 1 negative. No other slot changes, so the statement stays true for all other values.
3. If v was read before, slot v − 1 is already negative. We negate only positive numbers, so it stays negative.
   Without this test, a second v would flip the sign back.
4. A mark changes the sign and never the size of a number. So `abs(a[i])` is always the original value, even if
   slot i was marked before we came to it.

**Limits.** Zero cannot carry a sign. Negative input values look like marks. So the values must really be 1..n.

**Undo.** The sizes are intact, so one more pass, `a[i] = abs(a[i])`, restores the input in O(n). This follows from
point 4.

▶ Check: L03-Q3, then L03-Q4

### Cyclic placement
Sign marking writes a note at home. **Cyclic placement** sends the value itself home. At slot i, swap `a[i]` with the
number in its home slot. Repeat until slot i holds a value that cannot or need not move [S026]:
- the value is outside 1..n: it has no home, leave it;
- the home slot already holds the same value: the value is at home, or it is a duplicate.

The second rule matters. With a duplicate, the loop would swap two equal numbers for ever [S026].

**Proof that it ends.** We swap only if the home slot of v does not hold v yet. After the swap it does, and it never
loses it: a slot that holds its own value is not swapped again. So each swap makes at least one more slot correct. There
are n slots, so there are **at most n swaps in total**, for all i together. The inner `while` looks like O(n²), but the
whole method is O(n).

**Proof that the result is right.** When the loop leaves slot i, the value there has no home or its home slot already
holds the same value. Correct slots stay correct. So at the end, slot v − 1 holds v exactly when v occurs in the input.

Use placement when the array may contain zeros, negatives or large values and only 1..n matters. Sign marking would
need an extra cleaning pass first [S025].

**Store the home index in a variable before you swap.** In a swap by hand, `a[i]` changes after the first assignment,
and `a[a[i] - 1]` then means another slot.

▶ Check: L03-Q2

### When the method is forbidden: choose another one
| Situation | Method | Extra space |
|---|---|---|
| Values 1..n, may modify | sign marking | O(1) |
| Mixed values, only 1..n matters, may modify | cyclic placement | O(1) |
| Read-only, extra memory allowed | one flag per value (L02) | O(n) |
| Read-only, O(1) space, one value repeats | Floyd's cycle finding (see Trap) | O(1) |
| Values up to 10^9 | sort a copy (L02), or the hash containers of L04 | O(n) |

You can also copy the input and change the copy [S025]. That is correct, but the copy costs O(n) space, so a flag
vector is usually simpler.

▶ Check: L03-Q1 (read the options again: which precondition does each one break?)

## Worked examples

### Example 1: LC 448, Find All Numbers Disappeared in an Array
[Problem page](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/) (Easy). An array has n slots,
and each slot holds a number from 1 to n. Some numbers appear more than once, so others are absent. List the absent
numbers without extra memory that grows with n; the list itself does not count. In our version, n <= 10^5 and the
array may be changed.

- Step 1 Scale: n = 10^5, so O(n log n) or O(n). For each of n numbers, a scan of the array is 10^10 steps: too slow.
- **Step 2 Given (decides):** values are 1..n and we may modify. Both preconditions hold → sign marking.
- Step 3 Contradiction: brute force repeats "does v occur?". The sign of slot v − 1 answers it in O(1).
- Step 4 Structure: none needed.
- Step 5 Check: read with `abs`; negate only positive numbers; n = 1 gives an empty list.

```cpp
#include <cstdlib>
#include <iostream>
#include <vector>

void print(const std::vector<int>& a) {
    for (int x : a) std::cout << ' ' << x;
    std::cout << '\n';
}

std::vector<int> find_absent(std::vector<int>& a) {
    for (size_t i = 0; i < a.size(); ++i) {
        const int v = std::abs(a[i]);                  // slot i may be marked already
        const size_t home = static_cast<size_t>(v - 1);
        if (a[home] > 0) a[home] = -a[home];           // negate only once
        std::cout << "read " << v << ':';
        print(a);
    }
    std::vector<int> absent;
    for (size_t i = 0; i < a.size(); ++i)
        if (a[i] > 0) absent.push_back(static_cast<int>(i) + 1);
    return absent;
}

int main() {
    std::vector<int> a{5, 2, 6, 2, 1, 5};
    const std::vector<int> absent = find_absent(a);
    std::cout << "absent:";
    print(absent);
    for (int& x : a) x = std::abs(x);                  // undo the marks
    std::cout << "restored:";
    print(a);
}
```
Output:
```text
read 5: 5 2 6 2 -1 5
read 2: 5 -2 6 2 -1 5
read 6: 5 -2 6 2 -1 -5
read 2: 5 -2 6 2 -1 -5
read 1: -5 -2 6 2 -1 -5
read 5: -5 -2 6 2 -1 -5
absent: 3 4
restored: 5 2 6 2 1 5
```
Look at the fourth line: the second 2 changes nothing. In the fifth line the slot holds −1, and `abs` gives back 1.
Complexity: O(n) time, O(1) extra space. (Printing the array after each mark costs O(n²); it is here for you to
follow the trace. Remove it before you submit.)

### Example 2: LC 41, First Missing Positive
[Problem page](https://leetcode.com/problems/first-missing-positive/) (Hard). You get n whole numbers in any order,
including negative numbers, zeros and large ones. Find the smallest number from 1, 2, 3, ... that is not in the array.
The time must be O(n) and the extra space O(1). In our version, n <= 10^5 and the array may be changed.

**Why does it fit?** The values are not in 1..n, but the **answer** is in 1..n+1. The n slots hold at most n different
positive numbers. If they are exactly 1..n, the answer is n + 1. Otherwise one of 1..n is absent [S026]. So zeros,
negatives and values above n can be ignored: we filter into 1..n.

- Step 1 Scale: n = 10^5 allows a sort, but the problem asks for O(n).
- **Step 2 Given (decides):** only values 1..n matter, and we may modify → cyclic placement.
- Step 3 Contradiction: brute force repeats "is v in the array?". After placing, one look at slot v − 1 answers it.
- Step 4 Structure: none needed.
- Step 5 Check: duplicates must stop the loop; test the range **before** computing the home index; all of 1..n
  present → n + 1; empty array → 1.

```cpp
#include <iostream>
#include <utility>
#include <vector>

void print(const std::vector<int>& a) {
    for (int x : a) std::cout << ' ' << x;
    std::cout << '\n';
}

int first_missing(std::vector<int>& a) {
    const int n = static_cast<int>(a.size());
    for (int i = 0; i < n; ++i) {
        while (a[i] >= 1 && a[i] <= n) {
            const int home = a[i] - 1;          // store it before swapping
            if (a[home] == a[i]) break;         // at home, or a duplicate
            std::swap(a[i], a[home]);
            std::cout << "  i=" << i << ':';
            print(a);
        }
    }
    for (int i = 0; i < n; ++i)
        if (a[i] != i + 1) return i + 1;
    return n + 1;
}

int main() {
    std::vector<std::vector<int>> tests{{4, -2, 1, 3, 9, 3}, {3, 1, 2}, {1, 1}, {}};
    for (auto& a : tests) {
        std::cout << "start:";
        print(a);
        const int answer = first_missing(a);
        std::cout << "  answer " << answer << '\n';
    }
}
```
Output:
```text
start: 4 -2 1 3 9 3
  i=0: 3 -2 1 4 9 3
  i=0: 1 -2 3 4 9 3
  answer 2
start: 3 1 2
  i=0: 2 1 3
  i=0: 1 2 3
  answer 4
start: 1 1
  answer 2
start:
  answer 1
```
In the first test, slot 0 needs two swaps: 4 goes home, then 3 goes home, and 1 arrives. The last 3 is a duplicate, so
it stays where it is. Complexity: at most n swaps plus one scan, O(n) time, O(1) extra space.

### Trap: LC 287, Find the Duplicate Number
[Problem page](https://leetcode.com/problems/find-the-duplicate-number/) (Medium). An array holds n + 1 numbers, each
from 1 to n. One value is repeated (two or more times), and no other value is. Find it with O(1) extra space and
**without changing the array**. In our version, n <= 10^5.

The values 1..n invite you to mark signs. But marking changes the array, and sorting it in place does too. Precondition 2
fails. (Brute force compares all pairs: O(n²).)

**Floyd's cycle finding.** Read the array as a map: from index i go to index `a[i]` [S027]. Start at index 0. There are
finitely many indices, so the walk must enter a **cycle**. Index 0 is not in it, because no value is 0. So the first
index of the cycle, its **entrance**, is reached from two different slots: from the path before the cycle, and from the
last index of the cycle. Two slots hold the same value, and this value is the entrance. It is the duplicate.

How to find the entrance [S027]:
1. A slow walker makes 1 step and a fast walker makes 2 steps, until they meet inside the cycle.
2. Put the slow walker back to index 0. Now both make 1 step at a time. They meet at the entrance.

Why phase 2 works **(reason)**: if the slow walker made t steps, the fast one made 2t. They stand on the same index, so
the difference t is a whole number of rounds. Let m be the number of steps from 0 to the entrance. After m more steps the
fast walker has made 2t + m steps, which is m steps plus whole rounds: it stands at the entrance, and so does the slow one.

- Step 1 Scale: n = 10^5, so O(n log n) or better.
- **Step 2 Given (decides):** values 1..n, but read-only and O(1) space → no marking, no sorting; Floyd.
- Step 3 Contradiction: "have I seen this value?" needs a set, and that is O(n) space: not allowed.
- Step 4 Structure: the hidden structure is a path that ends in a cycle.
- Step 5 Check: take the array by `const` reference, so the compiler forbids changes; n = 1 gives {1, 1}.

```cpp
#include <iostream>
#include <vector>

int find_duplicate(const std::vector<int>& a) {   // const: the array cannot be changed
    int slow = 0, fast = 0;
    do {                                          // phase 1: meet inside the cycle
        slow = a[slow];
        fast = a[a[fast]];
    } while (slow != fast);
    std::cout << "meet at index " << slow << '\n';
    slow = 0;                                     // phase 2: walk to the entrance
    while (slow != fast) {
        slow = a[slow];
        fast = a[fast];
    }
    return slow;
}

int main() {
    const std::vector<int> a{4, 1, 3, 6, 3, 2, 5};
    std::cout << "walk:";
    for (int i = 0, step = 0; step < 8; ++step, i = a[i]) std::cout << ' ' << i;
    std::cout << '\n';
    const int duplicate = find_duplicate(a);
    std::cout << "duplicate " << duplicate << '\n';
    const int smallest = find_duplicate({1, 1});
    std::cout << "duplicate " << smallest << '\n';
}
```
Output:
```text
walk: 0 4 3 6 5 2 3 6
meet at index 5
duplicate 3
meet at index 1
duplicate 1
```
The walk is 0 → 4 → 3 → 6 → 5 → 2 → 3: the cycle is 3, 6, 5, 2 and its entrance is 3. Slots 4 and 2 both hold 3.
Complexity: O(n) time, O(1) extra space.

## Common misconceptions
- **"I can read `a[i]` directly."** Slot i may be marked already. Without `abs`, you compute a negative index [S026].
- **"The swap loop can test only `a[i] != i + 1`."** This runs for ever on duplicates and leaves the array on values
  outside 1..n. Test the range, then compare with the home slot [S026].
- **"It works for all integers."** With values up to 10^9 there is no home slot in an array of n elements [S026].
- **"O(1) space is always better."** It costs you the input. If the caller still needs the array, undo the marks or pay
  for a copy [S025].
- **"A loop inside a loop is O(n²)."** Count the total work: all swaps together are at most n.

## Summary
- Value v in 1..n has the home index v − 1. You also need permission to modify the input.
- Sign marking: slot v − 1 is negative exactly when v was read. Use `abs`, and negate only positive numbers.
- Cyclic placement: swap each value home; stop if it is out of range or its home holds the same value; at most n swaps.
- The first missing positive is always in 1..n+1.
- Read-only input: use a flag vector with O(n) space, or Floyd when one value repeats and space must be O(1).

## Optional practice
Ungraded, outside the 60 minutes. Submit on leetcode.com; say the two preconditions aloud before you code:
- [LC 448](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/): remove the trace printing first.
- [LC 442](https://leetcode.com/problems/find-all-duplicates-in-an-array/): after check question L03-Q2.
- [LC 41](https://leetcode.com/problems/first-missing-positive/): try it without looking at the program.
- [LC 287](https://leetcode.com/problems/find-the-duplicate-number/): draw the walk for your own small array first.

## Check questions

### L03-Q1
- subtopic: ST05
- type: mcq
- difficulty: 1
- question: You must find values that repeat, in O(n) time and O(1) extra space. In which situation is sign marking allowed?
- options: A) n values from 1 to n, passed as `const std::vector<int>&` B) n values from 1 to 10^9, and you may change the array C) n values from 1 to n, and you may change the array D) n values from −n to n, and you may change the array
- answer: C
- hint: There are two preconditions. One is about the values, the other about your permissions.
- grading: 1 = C. A breaks "may modify"; in B most values have no home slot; in D zero cannot carry a sign and negative values look like marks [S026]. 0 = any other option.

### L03-Q2
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: [LC 442](https://leetcode.com/problems/find-all-duplicates-in-an-array/), Find All Duplicates in an Array. An array has n numbers from 1 to n. Each number that occurs at all occurs once or twice. Write `find_twice`, which returns the numbers that occur twice. You may change the array. In our version, n <= 10^5. Use O(n) time and O(1) extra space; the result list does not count. `main` sorts your result before printing, so you may return it in any order.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstdlib>
  #include <iostream>
  #include <vector>

  std::vector<int> find_twice(std::vector<int>& a) {
      std::vector<int> twice;
      for (size_t i = 0; i < a.size(); ++i) {
          // TODO: mark home slots by sign; what does an already negative slot tell you?
      }
      return twice;
  }

  int main() {
      std::vector<std::vector<int>> tests{{6, 3, 1, 3, 7, 6, 2}, {2, 2}, {3, 1, 2}, {1}};
      for (auto& a : tests) {
          std::vector<int> twice = find_twice(a);
          std::sort(twice.begin(), twice.end());
          std::cout << "twice:";
          for (int v : twice) std::cout << ' ' << v;
          std::cout << '\n';
      }
  }
  ```
- expected:
  ```
  twice: 3 6
  twice: 2
  twice:
  twice:
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstdlib>
  #include <iostream>
  #include <vector>

  std::vector<int> find_twice(std::vector<int>& a) {
      std::vector<int> twice;
      for (size_t i = 0; i < a.size(); ++i) {
          const int v = std::abs(a[i]);
          const size_t home = static_cast<size_t>(v - 1);
          if (a[home] < 0) twice.push_back(v);   // v was read before
          else a[home] = -a[home];
      }
      return twice;
  }

  int main() {
      std::vector<std::vector<int>> tests{{6, 3, 1, 3, 7, 6, 2}, {2, 2}, {3, 1, 2}, {1}};
      for (auto& a : tests) {
          std::vector<int> twice = find_twice(a);
          std::sort(twice.begin(), twice.end());
          std::cout << "twice:";
          for (int v : twice) std::cout << ' ' << v;
          std::cout << '\n';
      }
  }
  ```
- answer: Step 2 decides: the values are 1..n and we may modify. For each slot take `v = abs(a[i])`. If slot v − 1 is already negative, v was read before, so it occurs twice; otherwise negate the slot. O(n) time, O(1) extra space [S026].
- hint: When you come to a home slot that is already negative, somebody was there before you.
- grading: 1 = output matches with O(n) time and O(1) extra space (sign marking or cyclic placement). 0.5 = output matches but sorting, a flag vector or a hash set is used (slower or O(n) space), or one small bug such as a missing `abs`. 0 = otherwise.

### L03-Q3
- subtopic: ST05
- type: short
- difficulty: 2
- question: Sign marking runs over the array [3, 1, 3, 4]. What does the array contain after all four values are read? Write the four numbers in order, separated by spaces.
- answer: -3 1 -3 -4
- accept: -3 1 -3 -4 | -3, 1, -3, -4 | -3,1,-3,-4 | [-3, 1, -3, -4] | [-3,1,-3,-4] | [-3 1 -3 -4] | −3 1 −3 −4 | −3, 1, −3, −4
- hint: Read 3 → slot 2; read 1 → slot 0; then read `abs(a[2])`.
- grading: 1 = all four numbers right: 3 marks slot 2, 1 marks slot 0, the second 3 finds slot 2 already marked, 4 marks slot 3. Slot 1 stays positive, so 2 is absent. 0.5 = signs of exactly one slot wrong. 0 = otherwise.

### L03-Q4
- subtopic: ST05
- type: explain
- difficulty: 3
- question: Sign marking runs over an array with values 1..n. Explain why, after the pass, the sign of slot v − 1 says exactly whether v was read, even when the array contains duplicates. Also say why the values can still be read correctly after some slots were marked.
- answer: At the start all slots are positive and nothing was read. Reading v makes slot v − 1 negative and changes no other slot, so only v itself can mark this slot: negative means "v was read". A duplicate v finds the slot already negative. Because we negate only positive numbers, it stays negative; an unconditional flip would turn it back to positive after the second v. If v never occurs, nobody touches slot v − 1 and it stays positive. Marking changes only the sign, never the size, so `abs(a[i])` is always the original value [S026].
- hint: Say what is true before the first step, then what one step changes. Treat "v is new" and "v was read before" separately.
- grading: 1 = (a) only v marks slot v − 1, so positive means never read, (b) duplicates do no harm because only positive numbers are negated, and (c) `abs` recovers the value because sizes do not change. 0.5 = two of the three, or a correct example without the general reason. 0 = only describes the code.
