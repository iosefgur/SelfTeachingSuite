---
id: L05
title: "Nearest greater or smaller: the monotonic stack"
subtopics: [ST08]
minutes: 48
prerequisites: [L01, L04]
---
## Objectives
By the end you can:
- **recognise** the signal "for each element, the nearest larger (or smaller) one";
- **write** the stack loop with indices;
- **explain** why the loop is O(N) although it has a `while` inside a `for`;
- **choose** between `>` and `>=` (or `<` and `<=`) when values can be equal;
- **compute** widths and distances from the indices on the stack.

## Theory

### 1. The signal and the repeated action
Some problems ask the same question for **every** element: "Which is the nearest later element that is larger than me?" The word *nearest* may be replaced by *first*, *next* or *previous*. *Larger* may be replaced by *smaller*, *warmer* or *lower*.

The brute force starts at each element and walks until it finds the answer. In a falling array such as 9, 8, 7, 6 nobody has an answer, so every walk goes to the end. With N = 10^5 that is about N²/2 = 5·10^9 steps. Step 1 allows only about 10^8 simple steps per second [S001].

Step 3 asks: what do we repeat? We walk over the **same small elements** again and again. Once a larger element has arrived, those small elements can never be the answer for anybody who comes before them. So we should forget them. The mediator that forgets in the right order is a **stack**: we add and remove only at one end, the top.

▶ Check: L05-Q1

### 2. The method: pop, read, push
A **monotonic stack** is a stack that we keep sorted by removing elements before each push [S006]. For each new element `x`, scanning from left to right:

1. **Pop** every element on top that the new element makes useless.
2. **Read** the top. If the stack is empty, there is no answer.
3. **Push** the new element.

**The invariant.** For "nearest earlier smaller" we pop every value that is greater than or equal to `x` [S006]. So the stack always grows from bottom to top. Why is it safe to pop? A popped value is on the left of `x` and not smaller than `x`. Any later element that could use it can use `x` instead, and `x` is nearer.

**The cost.** The inner `while` looks like a second loop of N steps, but count the pops, not the loops. Each element is pushed once and popped at most once, so there are at most N pushes and N pops in total: O(N) [S006]. One single element may cause many pops. It can only do so because many earlier elements caused none.

In C++ we use a `std::vector<int>` as the stack: `back()` is the top, `push_back` pushes, `pop_back` pops. Always test `!st.empty()` before `back()`.

▶ Check: L05-Q4

### 3. Two moments for the answer, four variants
There are two ways to collect answers in one left-to-right scan:

- **On push:** after the pops, the top is the answer **for the new element**. This gives the nearest *earlier* element.
- **On pop:** the new element is the answer **for the element that is popped**. This gives the nearest *later* element. Elements still on the stack at the end have no answer.

| Strictly ... and ... | Pop while | Answer | Stack, bottom to top |
|---|---|---|---|
| smaller, on the left | `a[top] >= x` | on push: the top | rising |
| larger, on the left | `a[top] <= x` | on push: the top | falling |
| smaller, on the right | `a[top] > x` | on pop: `x` | rising, equals allowed |
| larger, on the right | `a[top] < x` | on pop: `x` | falling, equals allowed |

S006 gives the first row. The other rows follow from it: turn the comparison around for "larger", and read the answer on pop for "on the right" [S006]. Do not learn the table by heart. Ask: "Which old elements does `x` make useless, or answer?" Those are popped.

Example for the last row with 4, 1, 3, 6. Push 4, push 1. Then 3 pops 1, so the next larger of 1 is 3. Push 3. Then 6 pops 3 and 4, so the next larger of both is 6. Nothing pops 6, so it has no answer.

▶ Check: L05-Q3

### 4. Indices, widths and equal values
**Store indices.** The value is always available as `a[i]`, but from a value you cannot get back to its position. If the problem asks for a distance, a width or a number of days, you need the index [S006]. If you always store indices, you are never wrong.

**Width after a pop.** Suppose the stack is rising, and the new element at index `i` pops a bar. Call the index below it `top`. The bar at `top` is the nearest one on the left that is not higher. Everything between `top` and `i` is at least as high as the popped bar: such bars were popped earlier, or they are the bar itself. So the popped bar can stretch over the indices `top + 1 ... i - 1`, and its width is `i - top - 1`. If the stack is empty after the pop, nothing on the left stops it, and the width is `i`.

**Equal values.** The comparison decides who pops whom [S006]. Take "nearest strictly larger on the left" for 6, 4, 4, and look at the last 4:

| Pop while | Stack before the push | Answer for the last 4 | Correct? |
|---|---|---|---|
| `a[top] <= x` | 6 | 6 | yes |
| `a[top] < x` | 6 4 | 4 | no: 4 is not larger than 4 |

Rule: when the answer is read **on push**, equal values must go if the problem says "strictly". When it is read **on pop**, equal values must stay, because an equal element is not an answer yet.

▶ Check: L05-Q2

## Worked examples

### Example 1: LC 496 Next Greater Element I
[LeetCode 496](https://leetcode.com/problems/next-greater-element-i/), in our words: you get an array `nums` with distinct values, and a list of queries. Each query is a value from `nums`. For each query, report the first larger value to the right of its place in `nums`, or −1. In our version, `nums` has up to 10^5 values.

- Step 1 Scale: N = 10^5, so O(N²) = 10^10 is too slow. O(N log N) or O(N) fits.
- Step 2 Given: not sorted. The values are distinct, so a value can serve as a key.
- **Step 3 Contradiction: brute force walks over the same small values for every query. Mediator: a monotonic stack that answers all values in one scan, plus an `unordered_map` from value to answer.**
- Step 4 Structure: none needed.
- Step 5 Check: the queries are values, not indices. A value that is never popped gets −1. Use `find`, because `operator[]` inserts missing keys [S021].

```cpp
#include <iostream>
#include <unordered_map>
#include <vector>

std::vector<int> next_greater(const std::vector<int>& queries,
                              const std::vector<int>& nums) {
    std::unordered_map<int, int> answer;   // value -> next greater value
    std::vector<int> st;                   // values that still wait
    for (int x : nums) {
        while (!st.empty() && st.back() < x) {
            answer[st.back()] = x;         // x answers the popped value
            st.pop_back();
        }
        st.push_back(x);
    }
    std::vector<int> result;
    for (int q : queries) {
        auto it = answer.find(q);
        result.push_back(it == answer.end() ? -1 : it->second);
    }
    return result;
}

int main() {
    std::vector<int> nums{4, 1, 3, 6, 5, 2, 8};
    std::vector<int> queries{1, 4, 5, 8};
    for (int r : next_greater(queries, nums)) std::cout << r << ' ';
    std::cout << '\n';
}
```
Output:
```text
3 6 8 -1 
```
**Complexity:** O(N + Q) on average, O(N) memory. Here values are enough on the stack, because the task asks for a value and all values are distinct.

### Example 2: LC 84 Largest Rectangle in Histogram
[LeetCode 84](https://leetcode.com/problems/largest-rectangle-in-histogram/), in our words: bars of width 1 stand side by side, and you know their heights. Find the biggest area of an upright rectangle that lies completely inside the bars. In our version, N ≤ 10^5 and heights are from 0 to 10^9.

The best rectangle is exactly as high as one of its bars; otherwise we could make it higher. So for each bar we ask: how far can it stretch to the left and to the right? It stops at the nearest smaller bar on each side.

- Step 1 Scale: N = 10^5. Stretching every bar by hand is O(N²), too slow.
- Step 2 Given: not sorted. The order matters, so we may not sort.
- **Step 3 Contradiction: for each bar we search the nearest smaller bar on both sides again. Mediator: one rising stack. When a bar is popped, both borders are known.**
- Step 4 Structure: none needed.
- Step 5 Check: the area can be 10^5 · 10^9 = 10^14, too large for `int`, so use `long long`. Bars left on the stack at the end must be popped too: add a last bar of height 0, a **sentinel** (an extra value that saves a special case).

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

long long largest_rectangle(const std::vector<int>& h) {
    const int n = static_cast<int>(h.size());
    std::vector<int> st;                        // indices, heights rising
    long long best = 0;
    for (int i = 0; i <= n; ++i) {
        const int cur = (i == n) ? 0 : h[i];    // sentinel at the end
        while (!st.empty() && h[st.back()] >= cur) {
            const long long height = h[st.back()];
            st.pop_back();
            const int width = st.empty() ? i : i - st.back() - 1;
            best = std::max(best, height * width);
        }
        st.push_back(i);                        // index n is never read: loop ends
    }
    return best;
}

int main() {
    std::cout << largest_rectangle({2, 5, 3, 4, 1, 3}) << '\n';
    std::cout << largest_rectangle({4, 4, 4}) << '\n';   // equal bars
    std::cout << largest_rectangle({}) << '\n';
    std::cout << largest_rectangle({1000000000, 1000000000, 1000000000}) << '\n';
}
```
Output:
```text
9
12
0
3000000000
```
Trace for heights 2, 5, 3, 4, 1, 3 (the stack shows indices):

| i | height | Popped bar: height × width = area | Stack after push |
|---|---|---|---|
| 0 | 2 | – | 0 |
| 1 | 5 | – | 0 1 |
| 2 | 3 | 5 × (2 − 0 − 1) = 5 | 0 2 |
| 3 | 4 | – | 0 2 3 |
| 4 | 1 | 4 × (4 − 2 − 1) = 4; 3 × (4 − 0 − 1) = **9**; 2 × 4 = 8 | 4 |
| 5 | 3 | – | 4 5 |
| 6 | 0 (sentinel) | 3 × (6 − 4 − 1) = 3; 1 × 6 = 6 | 6 |

Look at i = 4: the bar of height 3 (index 2) gets width 3. It also covers index 1, where the higher bar was popped long ago.

**Equal bars:** with `>=`, the first of two equal bars is popped early and gets a width that is too small. This does no harm: the last of the equal bars has the same height and gets the full width.

**Complexity:** O(N) time, O(N) memory.

### The trap: when the stack is the wrong tool
**Moving window.** "The maximum of every block of k neighbours" sounds similar, but there old elements **expire**: they leave the window on the left. Take 5, 3, 4 with k = 2. After the 4, the falling stack holds 5, 4. The window is now only {3, 4}, and the 5 must go. But the 5 is at the bottom, and a stack removes only from the top. You need a structure that can remove at both ends, a **deque** [S005]. You will meet it in L07.

**Too much tool.** "Is there *any* smaller element before me?" does not ask for the nearest one. One variable with the smallest value so far is enough: O(N) time and O(1) memory.

## Common misconceptions
- **"A `while` inside a `for` means O(N²)."** Not when the total number of inner steps is limited. Here each element is popped at most once [S006].
- **"I store the values, that is shorter."** Then widths and waiting times are lost. Store indices [S006].
- **"The comparison does not matter."** A wrong direction gives the wrong kind of neighbour. `<` instead of `<=` gives wrong answers for equal values [S006].
- **"Elements left on the stack are a bug."** They simply have no answer. Give them the default value, or flush them with a sentinel.

## Summary
- Signal: for **each** element, the **nearest** larger or smaller one.
- Loop: pop what is useless, read the top, push the new index.
- Each index is pushed once and popped at most once: O(N).
- Nearest earlier: answer on push. Nearest later: answer on pop.
- Width after a pop: `i - top - 1`, or `i` if the stack is empty.

## Optional practice
Ungraded. Submit your own solutions on leetcode.com:
- [496 Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/)
- [739 Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) (first do L05-Q2)
- [84 Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/)

## Check questions

### L05-Q1
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: Which of these requests is the signal for a monotonic stack?
- options: A) For many pairs (L, R), the sum of a[L..R] B) The K largest values of the whole array C) For each element, the first later element that is larger D) For each element, whether the same value occurred before
- answer: C
- grading: 1 = C. "For each element, the nearest larger or smaller one" is the signal [S006]. A sum over a range, the K largest values and "seen before?" have other mediators (a heap and a hash set for the last two, see L04).

### L05-Q2
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: cpp
- question: [LeetCode 739 Daily Temperatures](https://leetcode.com/problems/daily-temperatures/), in our words: `t[i]` is the temperature of day i. For each day, compute how many days you must wait for a **strictly warmer** day. Write 0 if no warmer day comes. In our version N ≤ 10^5, so O(N²) is too slow. Use a stack of indices.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  std::vector<int> waiting_days(const std::vector<int>& t) {
      std::vector<int> wait(t.size(), 0);
      std::vector<int> st;   // indices of days that still wait
      // your code
      return wait;
  }

  void show(const std::vector<int>& v) {
      for (int x : v) std::cout << x << ' ';
      std::cout << '\n';
  }

  int main() {
      show(waiting_days({61, 58, 64, 64, 55, 70, 69}));
      show(waiting_days({30, 20, 10}));
      show(waiting_days({15, 15, 16}));
  }
  ```
- expected:
  ```
  2 1 3 2 1 0 0
  0 0 0
  2 1 0
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  std::vector<int> waiting_days(const std::vector<int>& t) {
      std::vector<int> wait(t.size(), 0);
      std::vector<int> st;   // indices of days that still wait
      const int n = static_cast<int>(t.size());
      for (int i = 0; i < n; ++i) {
          while (!st.empty() && t[st.back()] < t[i]) {
              wait[st.back()] = i - st.back();
              st.pop_back();
          }
          st.push_back(i);
      }
      return wait;
  }

  void show(const std::vector<int>& v) {
      for (int x : v) std::cout << x << ' ';
      std::cout << '\n';
  }

  int main() {
      show(waiting_days({61, 58, 64, 64, 55, 70, 69}));
      show(waiting_days({30, 20, 10}));
      show(waiting_days({15, 15, 16}));
  }
  ```
- answer: Keep the indices of waiting days on a stack. A warmer day i pops every colder day j and sets wait[j] = i - j. An equal day does not pop, because it is not warmer. Days that stay on the stack keep 0. O(N) time [S006].
- hint: The new day is the answer for the days that it pops. Which condition makes a day pop?
- grading: 1 = right output in O(N) with a stack of indices; 0.5 = right output in O(N²), or one small bug such as popping equal days; 0 = otherwise.

### L05-Q3
- subtopic: ST08
- type: short
- difficulty: 2
- question: You search the next greater element on the right with a stack of values. You scan 5, 3, 4, 2 from left to right. What is on the stack, from bottom to top, right after 2 is pushed? Write the values with spaces between them.
- answer: 5 4 2
- accept: 5 4 2 | 5, 4, 2 | 5,4,2 | [5, 4, 2] | [5,4,2] | [5 4 2] | 5-4-2
- hint: Which value does the 4 pop?
- grading: 1 = 5 4 2 (the 4 pops the 3; the 2 pops nothing); 0.5 = right values in the order top to bottom (2 4 5); 0 = otherwise, for example 5 3 4 2 (nothing popped).

### L05-Q4
- subtopic: ST08
- type: explain
- difficulty: 2
- question: The monotonic stack has a `while` loop inside a `for` loop over N elements. Why is it still O(N) and not O(N²)?
- answer: Count the work of the `while` over the whole run, not per element. Every step of the `while` pops one element. Each element is pushed exactly once, so it can be popped at most once. All `while` steps together are at most N, and with the N pushes this is at most about 2N operations: O(N) [S006]. A single element may cause many pops, but only if many earlier elements were left on the stack.
- grading: 1 = "each element is pushed once and popped at most once, so at most N pops in total"; 0.5 = says that the inner loop is "usually short" or amortized, without the counting argument; 0 = says it is O(N²), or no argument.
