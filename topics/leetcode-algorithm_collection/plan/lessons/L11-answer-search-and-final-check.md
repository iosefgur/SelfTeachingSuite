---
id: L11
title: "Binary search on the answer; the pre-submit check"
subtopics: [ST17, ST18]
minutes: 50
prerequisites: [L02, L10]
---
## Objectives
By the end you can:
- **recognise** a task whose answer is monotone;
- **choose** the bounds and **write** the check function;
- **run** the five-point checklist of Step 5 before you submit;
- **solve** a problem through all 5 steps without help.

In L02 you searched for a key in a sorted array. Today there is no sorted array. You search among the possible *answers*.

## Theory

### A monotone answer
Many tasks ask for "the smallest X such that ...". Turn the task around: guess X and ask **"is X enough?"** Call this question `ok(X)`. It is a function that returns true or false.

Binary search works when `ok` is **monotone**: it changes at most once as X grows [S003].

```text
X:      1     2     3     4     5     6     7
ok(X):  false false false true  true  true  true
                          ^ the answer is the switch
```

The array itself does not have to be sorted. Only the row of `ok` values must look like this.

**Cost** = number of guesses × cost of one check [S003]. The number of guesses is about log2 of the range. For a range of 10^9 this is about 30. If one check costs O(N), the total is O(N log(range)).

Before you code, say **one sentence** that proves monotonicity. For example: "If speed X is enough, a higher speed is enough too."

▶ Check: L11-Q1

### Two loops to know
Keep `lo` and `hi` around the switch [S003]. The answer always stays inside [lo, hi].

```cpp
// Minimise: the first true. ok(hi) must be true.
while (lo < hi) {
    const long long mid = lo + (hi - lo) / 2;
    if (ok(mid)) hi = mid;          // mid may be the answer
    else         lo = mid + 1;      // mid is too small
}

// Maximise: the last true. ok(lo) must be true.
while (lo < hi) {
    const long long mid = lo + (hi - lo + 1) / 2;   // rounded up
    if (ok(mid)) lo = mid;          // mid may be the answer
    else         hi = mid - 1;      // mid is too large
}
```

Why is `mid` rounded **up** in the second loop? Take lo = 4 and hi = 5. Rounded down, mid = 4. If `ok(4)` is true, `lo = mid` changes nothing, and the loop never ends.

Write `lo + (hi - lo) / 2`, not `(lo + hi) / 2`: the sum can overflow for large bounds [S003].

**Bounds.** `lo` is the smallest answer that makes sense. `hi` is a value that is surely enough. A `hi` that is far too large costs only a few more guesses, but a `hi` that is too small gives a wrong answer.

**Ceiling division.** "How many trips of size x for p things?" is p / x rounded up: `(p + x - 1) / x` for p >= 0 and x > 0. The reason: adding x − 1 lifts every non-zero rest to the next whole number, but a rest of 0 stays.

▶ Check: L11-Q2, L11-Q3

### Step 5: the pre-submit checklist
Your method is right. Now check these five points **before** you press Submit.

**(1) Can a sum or a product leave `int`?** On our compiler `int` ends at 2 147 483 647, about 2·10^9 (P3 prints it). Signed overflow is undefined behaviour: the program may do anything [S031]. Widen **before** the operation: in `1LL * a * b` the first factor is `long long`, so the whole product is `long long` [S031]. Widening a finished `int` result is too late.

**(2) Is there a `size()` in the arithmetic?** `v.size()` is unsigned. For an empty vector, `v.size() - 1` is not −1 but a huge number [S032]. Use `static_cast<int>(v.size()) - 1`. When an `int` and a `size()` value meet in a comparison, the `int` is converted to unsigned [S032]. Also remember: `/` cuts towards zero, and `%` takes the sign of the left operand [S031]. So `-9 / 4` is `-2` and `-9 % 4` is `-1`.

**(3) Edge cases.** Go through three inputs in your head: **empty**, **one element**, **all elements equal**. They find many wrong loop bounds.

**(4) Does a helper copy a big parameter?** Small types like `int` go by value. Vectors, strings and maps that you only read go by `const std::vector<int>&` [S033]. In a recursive helper this matters most: an O(N) copy in each of N calls costs O(N²) [S033]. This rule is for **your own** helpers. LeetCode fixes the signature of the main function, so leave that one as it is.

**(5) Is the "not found" case returned?** Read the task again: −1, 0, an empty list? Check that every path returns the agreed value.

▶ Check: L11-Q4, L11-Q5, L11-Q6

## Worked examples

### P1 — LC 875, Koko Eating Bananas
[LeetCode 875](https://leetcode.com/problems/koko-eating-bananas/) in our words: there are N piles of bananas and H hours. In one hour you work on one pile and eat up to X bananas from it. If the pile runs out earlier, the rest of the hour is lost. Find the smallest X that empties all piles in time. In our version, N <= 10 000, a pile has 1 to 10^9 bananas, and H >= N.

- Step 1 Scale: trying every speed up to 10^9 for all piles is 10^13 steps. Too slow. 30 guesses × 10^4 piles fit easily.
- Step 2 Given: the piles are not sorted, and sorting does not help.
- Step 3 Contradiction: none. One check is already a simple O(N) loop.
- **Step 4 Structure: if speed X is enough, X + 1 is enough too. The answer is monotone, so binary search on the answer.**
- Step 5 Check: the sum of hours can reach 10^13 at speed 1, so use `long long`. Ceiling division. `hi` = the largest pile.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

long long hours_needed(const std::vector<int>& piles, long long speed) {
    long long hours = 0;
    for (int p : piles) hours += (p + speed - 1) / speed;   // ceiling division
    return hours;
}

int smallest_speed(const std::vector<int>& piles, long long limit) {
    int lo = 1;
    int hi = *std::max_element(piles.begin(), piles.end()); // surely enough
    while (lo < hi) {
        const int mid = lo + (hi - lo) / 2;
        const long long hours = hours_needed(piles, mid);
        std::cout << "  speed " << mid << ": " << hours << " hours -> "
                  << (hours <= limit ? "ok" : "too slow") << '\n';
        if (hours <= limit) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int main() {
    std::cout << "limit 9 hours\n";
    const int speed = smallest_speed({9, 5, 14, 20}, 9);
    std::cout << "answer " << speed << '\n';
    std::cout << "3 piles of 1000000000 at speed 1: "
              << hours_needed({1000000000, 1000000000, 1000000000}, 1) << " hours\n";
}
```
Output:
```
limit 9 hours
  speed 10: 6 hours -> ok
  speed 5: 10 hours -> too slow
  speed 8: 8 hours -> ok
  speed 7: 8 hours -> ok
  speed 6: 10 hours -> too slow
answer 7
3 piles of 1000000000 at speed 1: 3000000000 hours
```

The last line is already too big for `int`. Complexity: O(N log(largest pile)) time, O(1) extra memory.

### P2 — LC 410, Split Array Largest Sum: a full 5-step run
[LeetCode 410](https://leetcode.com/problems/split-array-largest-sum/) in our words: cut a list of N numbers (none negative) into exactly M consecutive, non-empty parts. The *cost* is the largest part sum. Make this cost as small as possible. In our version, M <= N <= 1 000 and each number is at most 10^6.

This time we write down the dialogue. Cover the answers and try each question first.

**Step 1 Scale. What do I ask?** *How large is N, and what fits?*
N = 1 000. All ways to choose the cuts are far too many. O(N²) fits, and so does O(N log(range)).

**Step 2 Given. What do I ask?** *Sorted? Narrow values? May I change the input?*
The parts must be consecutive, so I may not sort. One useful fact: no number is negative, so a longer part never has a smaller sum.

**Step 3 Contradiction. What do I ask?** *Which action does brute force repeat?*
It sums the same ranges again and again. Prefix sums (L06) would help, but there would still be too many ways to cut. This step does not decide.

**Step 4 Structure. What do I ask?** *Window, graph, choices, all solutions, or a monotone answer?*
"Make the largest sum as small as possible": this is "the smallest X such that ...". **If limit X is enough, X + 1 is enough too, so I search for the answer.** This step decides.

*How do I check one X?* Greedy: fill the current part until the next number does not fit, then start a new part. This is safe: if another plan cuts earlier, move its cut to the right as far as X allows; the next part only gets smaller (the exchange argument of L10). X is enough if this needs at most M parts. Fewer than M is also fine: I can cut some part again, and because no number is negative, no sum grows.

*Which bounds?* `lo` = the largest number, since it must fit into some part. `hi` = the total, which is one single part.

**Step 5 Check. What do I ask?** *Overflow, edge cases, copies?*
The total is at most 10^9. That fits `int`, but `long long` costs nothing and survives larger limits. M = 1 gives the total, M = N gives the largest number. The helper takes a const reference.

```cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int parts_needed(const std::vector<int>& a, long long limit) {
    int parts = 1;
    long long sum = 0;
    for (int x : a) {
        if (sum + x > limit) {   // x does not fit: start a new part
            ++parts;
            sum = 0;
        }
        sum += x;
    }
    return parts;
}

long long smallest_largest_sum(const std::vector<int>& a, int m) {
    long long lo = *std::max_element(a.begin(), a.end());
    long long hi = std::accumulate(a.begin(), a.end(), 0LL);
    while (lo < hi) {
        const long long mid = lo + (hi - lo) / 2;
        if (parts_needed(a, mid) <= m) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int main() {
    const std::vector<int> a{8, 3, 5, 9, 2, 6, 4};
    std::cout << "limit 13 needs " << parts_needed(a, 13) << " parts\n";
    std::cout << "limit 14 needs " << parts_needed(a, 14) << " parts\n";
    for (int m : {1, 3, 7})
        std::cout << "M = " << m << ": " << smallest_largest_sum(a, m) << '\n';
}
```
Output:
```
limit 13 needs 4 parts
limit 14 needs 3 parts
M = 1: 37
M = 3: 14
M = 7: 9
```

For M = 3 the parts are [8, 3], [5, 9], [2, 6, 4] with the sums 11, 14, 12. Complexity: O(N log(total)) time, O(1) extra memory.

### P3 — the checklist in code
```cpp
#include <cstddef>
#include <iostream>
#include <limits>
#include <vector>

int equal_neighbours(const std::vector<int>& v) {
    int pairs = 0;
    for (int i = 0; i < static_cast<int>(v.size()) - 1; ++i)   // cast first, then minus
        if (v[i] == v[i + 1]) ++pairs;
    return pairs;
}

int index_of(const std::vector<int>& v, int key) {
    for (int i = 0; i < static_cast<int>(v.size()); ++i)
        if (v[i] == key) return i;
    return -1;                                                 // the "not found" path
}

int main() {
    const long long int_max = std::numeric_limits<int>::max();
    const int a = 70000, b = 50000;
    const long long product = 1LL * a * b;                     // widen before multiplying
    std::cout << "largest int:   " << int_max << '\n';
    std::cout << "70000 * 50000: " << product << (product > int_max ? " (too big for int)" : "") << '\n';

    const std::vector<int> empty;
    const bool huge = empty.size() - 1 == std::numeric_limits<std::size_t>::max();
    std::cout << "empty.size() - 1 is the largest size_t: " << (huge ? "yes" : "no") << '\n';

    std::cout << "equal neighbours: empty " << equal_neighbours(empty) << ", one "
              << equal_neighbours({5}) << ", all equal " << equal_neighbours({5, 5, 5}) << '\n';
    std::cout << "-9 / 4 = " << -9 / 4 << ", -9 % 4 = " << -9 % 4 << '\n';
    std::cout << "index of 8: " << index_of({3, 8}, 8) << ", of 4: " << index_of({3, 8}, 4) << '\n';
}
```
Output:
```
largest int:   2147483647
70000 * 50000: 3500000000 (too big for int)
empty.size() - 1 is the largest size_t: yes
equal neighbours: empty 0, one 0, all equal 2
-9 / 4 = -2, -9 % 4 = -1
index of 8: 1, of 4: -1
```

### P4 — counting copies in a recursive helper
The struct counts how often it is copied. Both helpers add up the same numbers.

```cpp
#include <iostream>
#include <utility>
#include <vector>

struct Data {
    std::vector<int> values;
    static inline int copies = 0;
    explicit Data(std::vector<int> v) : values(std::move(v)) {}
    Data(const Data& other) : values(other.values) { ++copies; }
    Data& operator=(const Data&) = delete;
};

int sum_by_value(Data d, int i) {                       // copies all values in every call
    if (i == static_cast<int>(d.values.size())) return 0;
    return d.values[i] + sum_by_value(d, i + 1);
}

int sum_by_reference(const Data& d, int i) {            // copies nothing
    if (i == static_cast<int>(d.values.size())) return 0;
    return d.values[i] + sum_by_reference(d, i + 1);
}

int main() {
    const Data d(std::vector<int>(100, 2));
    int sum = sum_by_value(d, 0);
    std::cout << "by value:     sum " << sum << ", copies " << Data::copies
              << ", numbers copied " << Data::copies * 100 << '\n';
    Data::copies = 0;
    sum = sum_by_reference(d, 0);
    std::cout << "by reference: sum " << sum << ", copies " << Data::copies << '\n';
}
```
Output:
```
by value:     sum 200, copies 101, numbers copied 10100
by reference: sum 200, copies 0
```

With N = 100 numbers there are N + 1 calls, so about N² = 10 000 numbers are copied. With N = 10 000 it would be 10^8.

## The trap: the answer is not monotone
Change the task of P1 a little: "Is there a speed that needs **exactly** 9 hours?" Speed 6 needs 10 hours and speed 7 needs 8 hours. No speed needs exactly 9. "At most 9 hours" is monotone; "exactly 9 hours" is not.

The same happens with a check that gives true, false, true. Binary search does not notice this. It still stops and returns *something*, but not always the answer. So always say your one monotonicity sentence before you write the loop. If you cannot prove it, go back to Step 4.

Sometimes "exactly" can be changed to "at most" with a reason. We did this in P2: fewer than M parts can always be cut further.

## Common misconceptions
- **"Binary search needs a sorted array."** It needs a question that switches only once [S003].
- **"Both loops use the same `mid`."** For the last true, round up; otherwise the loop can run forever.
- **"`long long` on the left side is enough."** In `long long p = a * b;` the product is still computed in `int` [S031].
- **"`i < v.size() - 1` is fine, the vector is never empty."** The empty case is one of the first things to test [S032].
- **"Const references everywhere."** For an `int` a plain value is better [S033], and LeetCode's main signature stays unchanged.

## Summary
- "Smallest X such that ..." or "largest X such that ...": test whether `ok(X)` is monotone.
- First true: `mid` rounded down. Last true: `mid` rounded up.
- `lo` is the smallest sensible answer, `hi` is surely enough.
- Cost = log(range) × cost of one check.
- Step 5 has five points: overflow, `size()` and division, edge cases, copies, "not found".

### The whole procedure on one page
| Step | Ask | Rules |
|---|---|---|
| **1 Scale** | How large is N? Which class fits into about 10^8 steps? | N ≤ 10–11: N!. N ≤ 20: 2^N · N, but **not** N!. N ≤ 400: N³. N ≤ 5 000: N². N ≤ 5·10^5: N log N. N ≤ 5·10^6: N. Much larger: √N, log N or a formula. These are rules of thumb [S001]. |
| **2 Given** | Sorted or sortable? Narrow values? May I change the input? | Sorted: binary search or two pointers. Narrow range: frequency vector; `bitset` only for "present or not". Values that map to indices: use the array itself, but only if you may change it. |
| **3 Contradiction** | Which action does brute force repeat? | Lookup: `unordered_map`, O(1) on average, O(N) in the worst case. Changing min or max: heap; with deletions `multiset`, and erase **one** copy by iterator. Nearest greater or smaller: monotonic stack. Range sums: prefix sums, without updates and not for min or max. |
| **4 Structure** | Window, graph, choices, all solutions, monotone answer? | Window: only if growing and shrinking move the condition in one direction. Shortest path: BFS without weights, Dijkstra for weights ≥ 0. Cycles: DSU only for undirected graphs, Kahn or three colours for directed ones. List all: backtracking. Best or count: a **proved** greedy, otherwise DP. "Smallest X such that": binary search on the answer. |
| **5 Check** | What can still go wrong? | Widen before multiplying. Cast `size()`. Empty, one, all equal. Const references in your own helpers. The "not found" value. |

## Optional practice
Ungraded, outside the 60 minutes.
- Submit on leetcode.com: [875](https://leetcode.com/problems/koko-eating-bananas/), [410](https://leetcode.com/problems/split-array-largest-sum/).
- Take any earlier problem of the course. Write an empty 5-step card and fill it without looking at the lesson.

## Check questions

### L11-Q1
- subtopic: ST17
- type: mcq
- difficulty: 1
- question: For which question is the answer monotone in X, so that binary search on X works?
- options: A) Is there a subarray whose sum is exactly X, if negative numbers are allowed? B) Can a truck that carries at most X kg per day deliver all parcels within 5 days? C) Is X a divisor of 360? D) Is the number of elements equal to X even?
- answer: B
- grading: 1 = B: if X kg are enough, X + 1 kg are enough too, so the checks read false ... false true ... true [S003]. In A, C and D the result can switch many times as X grows (360 is divisible by 6, not by 7, again by 8).

### L11-Q2
- subtopic: ST17
- type: exercise
- difficulty: 2
- language: cpp
- question: Several machines run at the same time. Machine i needs `t[i]` seconds for one item. Complete `least_time` so that it returns the smallest number of seconds in which all machines together make at least `m` items. Write the binary search yourself and use `long long`. There is at least one machine, `m >= 1`, and `m` times the fastest time fits `long long`. Required: O(N log(range)).
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  long long least_time(const std::vector<int>& t, long long m) {
      // your code: bounds, check, loop
      return 0;
  }

  int main() {
      std::cout << least_time({4, 7, 9}, 10) << '\n';
      std::cout << least_time({5}, 1) << '\n';
      std::cout << least_time({1000000000, 1000000000}, 1000000000) << '\n';
  }
  ```
- expected:
  ```
  21
  5
  500000000000000000
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  long long items_made(const std::vector<int>& t, long long seconds) {
      long long items = 0;
      for (int one : t) items += seconds / one;
      return items;
  }

  long long least_time(const std::vector<int>& t, long long m) {
      long long lo = 1;
      long long hi = m * *std::min_element(t.begin(), t.end());  // fastest machine alone
      while (lo < hi) {
          const long long mid = lo + (hi - lo) / 2;
          if (items_made(t, mid) >= m) hi = mid;
          else lo = mid + 1;
      }
      return lo;
  }

  int main() {
      std::cout << least_time({4, 7, 9}, 10) << '\n';
      std::cout << least_time({5}, 1) << '\n';
      std::cout << least_time({1000000000, 1000000000}, 1000000000) << '\n';
  }
  ```
- answer: With more time the machines never make fewer items, so "enough items after X seconds" is monotone: search the first true. In X seconds machine i makes X / t[i] whole items. hi = m · (fastest time), because the fastest machine alone is enough. After 20 s the first test has 5 + 2 + 2 = 9 items, after 21 s it has 5 + 3 + 2 = 10 [S003].
- hint: How many whole items does one machine make in X seconds?
- grading: 1 = right output with a hand-written binary search, O(N log(range)), `long long` everywhere; 0.5 = right output in a slower class, or one small bug (`int` overflow, a loop that ends one too early); 0 = otherwise, for example counting the seconds up one by one so that the last test never ends.

### L11-Q3
- subtopic: ST17
- type: short
- difficulty: 2
- question: Take [LeetCode 875](https://leetcode.com/problems/koko-eating-bananas/) with the piles [6, 11, 4]. The number of hours is at least the number of piles. What is the smallest upper bound `hi` for the speed that is enough for **every** such number of hours?
- answer: 11
- accept: 11 | hi = 11 | hi=11 | 11 (the largest pile) | the largest pile, 11
- hint: At which speed does every pile take exactly one hour?
- grading: 1 = 11, the largest pile: each pile then takes one hour, and a higher speed saves nothing. 0.5 = 21 (the sum) with the remark that it is safe but larger than needed. 0 = a smaller value; with 3 hours it would be too slow.

### L11-Q4
- subtopic: ST18
- type: exercise
- difficulty: 2
- language: cpp
- question: This function should add up the products of all neighbours, `v[0]*v[1] + v[1]*v[2] + ...`. It has two serious bugs: one for large values and one for the empty vector. It also copies its input. Write a repaired version in the editor. An empty vector and a single element give 0. Keep it O(N).
  ```cpp
  int sum_of_products(std::vector<int> v) {
      int sum = 0;
      for (int i = 0; i < v.size() - 1; ++i)
          sum += v[i] * v[i + 1];
      return sum;
  }
  ```
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long sum_of_products(const std::vector<int>& v) {
      long long sum = 0;
      // your repaired loop
      return sum;
  }

  int main() {
      std::cout << sum_of_products({}) << '\n';
      std::cout << sum_of_products({5}) << '\n';
      std::cout << sum_of_products({2, 3, 4}) << '\n';
      std::cout << sum_of_products({100000, 100000, 100000}) << '\n';
  }
  ```
- expected:
  ```
  0
  0
  18
  20000000000
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  long long sum_of_products(const std::vector<int>& v) {
      long long sum = 0;
      const int n = static_cast<int>(v.size());
      for (int i = 0; i < n - 1; ++i)
          sum += 1LL * v[i] * v[i + 1];
      return sum;
  }

  int main() {
      std::cout << sum_of_products({}) << '\n';
      std::cout << sum_of_products({5}) << '\n';
      std::cout << sum_of_products({2, 3, 4}) << '\n';
      std::cout << sum_of_products({100000, 100000, 100000}) << '\n';
  }
  ```
- answer: Bug 1: the product (and the sum) is computed in `int` and overflows, which is undefined; write 1LL * v[i] * v[i + 1] and keep a `long long` sum [S031]. Bug 2: size() is unsigned, so size() - 1 is huge for an empty vector and the loop reads outside the array; cast first [S032]. The parameter becomes a const reference [S033].
- hint: The product is computed before it is added. Which type does it have at that moment?
- grading: 1 = right output in O(N), widened before the multiplication, and no unsigned subtraction; 0.5 = one of the two bugs is left, for example (long long)(v[i] * v[i + 1]); 0 = both bugs are left.

### L11-Q5
- subtopic: ST18
- type: short
- difficulty: 2
- question: What are the values of `-7 / 2` and `-7 % 2` in C++? Write the two numbers in this order, separated by a space.
- answer: -3 -1
- accept: -3 -1 | -3, -1 | -3,-1 | -3 and -1 | -3; -1
- grading: 1 = -3 and -1: the division cuts towards zero, and % takes the sign of the left operand. Check: -3 · 2 + (-1) = -7 [S031]. 0.5 = one of the two values is right. 0 = -4 and 1 (rounding down).

### L11-Q6
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: `a` and `b` are `int` variables with values up to 10^9. Which line computes the product safely?
- options: A) `long long p = a * b;` B) `long long p = (long long)(a * b);` C) `long long p = 1LL * a * b;` D) `int p = a * b;`
- answer: C
- grading: 1 = C: the first factor is `long long`, so the multiplication is done in `long long`. In A and B the product is computed in `int` first and can overflow; widening the result is too late [S031].
