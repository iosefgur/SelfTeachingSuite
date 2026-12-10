---
id: L07
title: "Sliding window, and when it fails"
subtopics: [ST10]
minutes: 48
prerequisites: [L05, L06]
---
## Objectives
By the end you can:
- **check** the monotone condition before you write a window;
- **write** a window for "longest valid" and for "shortest valid";
- **keep** the minimum or maximum of a moving window in a deque;
- **explain** why a window is O(N);
- **switch** to prefix sums when the condition is broken.

## Theory

### 1. First the condition, then the window
A **sliding window** is a block of neighbouring elements `[left, right]`. Both ends move only to the right [S002]. Step 4 asks for the structure, and the structure here is: "the best block of neighbours that fulfils a rule". A block that fulfils the rule is called **valid**.

There are about N²/2 blocks. The window looks at only a few of them, so it must be **allowed** to skip the rest. That is the question to ask first:

- **Longest valid block:** is every smaller block inside a valid block valid too?
- **Shortest valid block:** is every larger block around a valid block valid too?

If the answer is yes, the condition is **monotone**. Here is why we need it. Take "longest". If `[left, right]` is invalid, then every block that starts at `left` and ends further right contains it. By the rule, all of them are invalid too. So we may drop `left` for ever. Without the rule, one of those longer blocks could be valid, and we would never look at it.

Examples:

| Rule for the block | Values | Monotone? |
|---|---|---|
| no letter twice | letters | yes: a smaller block has no new repeats |
| sum ≤ t | zero or positive | yes: a smaller block never has a larger sum |
| sum ≤ t | negative possible | **no**: removing −5 makes the sum larger |
| sum = K exactly | negative possible | **no** |

So a sum rule needs non-negative values [S002].

▶ Check: L07-Q1

### 2. Two templates
**Longest valid block:** add on the right, then shrink **while the block is invalid**. After that it is valid; record its length.

```text
for right = 0 .. n-1:
    add a[right]
    while block is invalid:
        remove a[left]; left = left + 1
    best = max(best, right - left + 1)
```

**Shortest valid block:** add on the right, then shrink **while the block is valid**. Record *before* each removal, because afterwards the block may be invalid.

```text
for right = 0 .. n-1:
    add a[right]
    while block is valid:
        best = min(best, right - left + 1)
        remove a[left]; left = left + 1
```

The templates differ in two places: the `while` condition, and the place where you record. Also choose a start value: 0 for "longest", "infinity" (or n + 1) for "shortest". Then "no valid block exists" is easy to see at the end.

**Cost.** `right` moves N times. `left` moves at most N times in the whole run, because it never goes back. Together at most 2N moves: O(N) [S002]. This is the counting argument from L05.

The length of `[left, right]` is `right - left + 1`, since both ends are included.

▶ Check: L07-Q2

### 3. The last-seen version
For "no letter twice" we can jump instead of stepping. Remember for each letter the index where it was **last seen**. If the new letter was last seen at index p, the block must start after p:

`left = max(left, p + 1)`

The `max` is important. The old position p may lie **before** the window already. Then this letter is no problem, and `left` must stay where it is. A window end never moves backwards.

▶ Check: L07-Q4

### 4. Fixed size, and the window minimum
If the size k is fixed, there is no `while`: add one element on the right and drop one on the left. For a sum this is easy: plus the new one, minus the old one.

A minimum cannot be undone (L06), so we need a helper. L05 ended with this problem: the stack cannot remove old elements at the bottom. A **deque** (`std::deque`, double-ended queue) removes at both ends. The **monotonic deque** stores the indices of all elements that can still become the minimum [S005]. For each new index `i`:

1. **Expire:** if the front index has left the window (`front == i - k`), remove it at the front.
2. **Pop:** remove from the back all elements that are not smaller than the new one. They are older *and* not smaller, so they can never be the minimum again.
3. **Push** `i` at the back.
4. **Read:** the front is the minimum, as soon as the first full window exists (`i >= k - 1`).

Each index is pushed once and removed at most once, so the total is O(N) [S005]. A single step can be longer; the O(1) per element is an average over the whole run [S005]. For the window **maximum**, turn the comparison in rule 2 around.

▶ Check: L07-Q3 (after you have read the trap below)

## Worked examples

### Example 1: LC 3 Longest Substring Without Repeating Characters
[LeetCode 3](https://leetcode.com/problems/longest-substring-without-repeating-characters/), in our words: you get a text. Find the length of the longest piece of neighbouring characters in which no character occurs twice. In our version N ≤ 10^5, and all characters are ASCII (codes 0 to 127).

- Step 1 Scale: all N² pieces are too many. We need about O(N).
- Step 2 Given: only 128 different characters, so a small array can replace a hash map.
- Step 3 Contradiction: brute force checks each piece for repeats again. A last-seen array answers "where was this letter?" in O(1).
- **Step 4 Structure: the longest valid block, and "no repeat" is monotone: sliding window.**
- Step 5 Check: empty text gives 0. `left` may not move backwards. Convert `char` to `unsigned char` before you use it as an index, because `char` can be negative.

```cpp
#include <algorithm>
#include <array>
#include <iostream>
#include <string>

int longest_unique(const std::string& s) {
    std::array<int, 128> last;      // last index of each character
    last.fill(-1);
    int left = 0;
    int best = 0;
    const int n = static_cast<int>(s.size());
    for (int right = 0; right < n; ++right) {
        const auto c = static_cast<unsigned char>(s[right]);
        left = std::max(left, last[c] + 1);   // never backwards
        last[c] = right;
        best = std::max(best, right - left + 1);
    }
    return best;
}

int main() {
    std::cout << longest_unique("banana") << '\n';
    std::cout << longest_unique("keyboard") << '\n';
    std::cout << longest_unique("zzz") << '\n';
    std::cout << longest_unique("") << '\n';
}
```
Output:
```text
3
8
1
0
```
**Complexity:** O(N) time, O(1) memory (always 128 entries).

### Example 2: LC 76 Minimum Window Substring
[LeetCode 76](https://leetcode.com/problems/minimum-window-substring/), in our words: you get a text s and a list of needed characters t. Find the shortest piece of s that contains every character of t, each at least as often as in t. If there is none, return an empty text. In our version both have up to 10^5 ASCII characters.

- Step 1 Scale: N² pieces are too many. About O(N) is needed.
- Step 2 Given: 128 possible characters: a count vector for the needs.
- Step 3 Contradiction: we would compare all counts again for each piece. One number, `missing`, remembers how many needed characters are still absent.
- **Step 4 Structure: the shortest valid block, and a larger block around a valid one stays valid: sliding window.**
- Step 5 Check: t can contain a letter twice, so count; presence is not enough. No solution: return "".

`need[c]` says how many `c` are still missing. A negative value means: we have more than we need.

```cpp
#include <array>
#include <iostream>
#include <string>

std::string min_window(const std::string& s, const std::string& t) {
    std::array<int, 128> need{};
    for (char c : t) ++need[static_cast<unsigned char>(c)];
    int missing = static_cast<int>(t.size());
    const int n = static_cast<int>(s.size());
    int left = 0;
    int best_start = 0;
    int best_len = n + 1;                       // "infinity"
    for (int right = 0; right < n; ++right) {
        int& in = need[static_cast<unsigned char>(s[right])];
        if (in > 0) --missing;                  // a needed character arrived
        --in;
        while (missing == 0) {                  // valid: record, then shrink
            if (right - left + 1 < best_len) {
                best_len = right - left + 1;
                best_start = left;
            }
            int& out = need[static_cast<unsigned char>(s[left])];
            ++out;
            if (out > 0) ++missing;             // now one is absent
            ++left;
        }
    }
    return best_len > n ? "" : s.substr(best_start, best_len);
}

int main() {
    std::cout << '[' << min_window("bxabcyacxbb", "abc") << "]\n";
    std::cout << '[' << min_window("bxabcyacxbb", "bba") << "]\n";
    std::cout << '[' << min_window("xyz", "zz") << "]\n";
}
```
Output:
```text
[abc]
[bxab]
[]
```
In the second call t needs **two** b. The piece "ab" has both letters but only one b, so it is not valid.

**Complexity:** O(|s| + |t|) time, O(1) extra memory.

### Example 3: the minimum of every window of size k
Our own exercise, with the four rules of section 4.

```cpp
#include <cstddef>
#include <deque>
#include <iostream>
#include <vector>

std::vector<int> window_min(const std::vector<int>& a, std::size_t k) {
    std::deque<std::size_t> dq;   // indices; values rise from front to back
    std::vector<int> result;
    for (std::size_t i = 0; i < a.size(); ++i) {
        if (!dq.empty() && dq.front() + k == i) dq.pop_front();       // expire
        while (!dq.empty() && a[dq.back()] >= a[i]) dq.pop_back();    // pop
        dq.push_back(i);                                              // push
        if (i + 1 >= k) result.push_back(a[dq.front()]);              // read
    }
    return result;
}

int main() {
    for (int x : window_min({4, 2, 6, 5, 3, 7}, 3)) std::cout << x << ' ';
    std::cout << '\n';
}
```
Output:
```text
2 2 3 3 
```
| i | a[i] | Expire | Pop at the back | Deque as values | Minimum |
|---|---|---|---|---|---|
| 0 | 4 | – | – | 4 | |
| 1 | 2 | – | 4 | 2 | |
| 2 | 6 | – | – | 2 6 | 2 |
| 3 | 5 | – | 6 | 2 5 | 2 |
| 4 | 3 | 2 | 5 | 3 | 3 |
| 5 | 7 | – | – | 3 7 | 3 |

We write `dq.front() + k == i` and not `i - k`, because `i - k` would wrap around for `std::size_t` when `i < k`.

### The trap: negative numbers
[LeetCode 862](https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/), in our words: find the length of the shortest block whose sum is at least K. The values **may be negative**. The "shortest" template looks perfect. Try it on 5, −4, 1, 6 with K = 7:

| right | Sum after adding | Sum ≥ 7? | Action |
|---|---|---|---|
| 0 | 5 | no | |
| 1 | 1 | no | |
| 2 | 2 | no | |
| 3 | 8 | yes | record length 4; remove 5, sum 3; stop |

The window reports **4**. The right answer is **2**: the block 1, 6 has the sum 7. What went wrong? After removing 5 the sum was 3, so the template stopped. But the next value, −4, *pulls the sum down*. Removing it too gives 7, which is valid again. A larger block around the valid block 1, 6 has a smaller sum, so the condition is not monotone.

You know a second case: LC 560 from L06 asks for sum exactly K with negative values. There a window is wrong too.

**The fix:** go back to prefix sums. Every block sum is a difference of two prefixes, whatever the signs are.
- Sum **exactly** K: prefix sums + `unordered_map` (L06).
- **Shortest** block with sum **at least** K: prefix sums + monotonic deque (program in the optional part).

## Common misconceptions
- **"Contiguous block means sliding window."** Only with a monotone condition. Check the signs of the values first [S002].
- **"`left = last + 1` is enough."** The old position may lie before the window; then `left` would jump backwards.
- **"For LC 76, a set of letters is enough."** Letters can be needed more than once. Count them.
- **"Two loops, so O(N²)."** `left` moves at most N times in the whole run [S002].

## Summary
- Check first: longest → smaller blocks stay valid; shortest → larger blocks stay valid.
- Longest: shrink while invalid, then record. Shortest: while valid, record and shrink.
- Both ends only move right: O(N).
- Window minimum or maximum: monotonic deque of indices; expire, pop, push, read.
- Negative numbers in a sum rule: use prefix sums with a map or a deque.

## Optional practice
Ungraded. Submit your own solutions on leetcode.com:
- [3 Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)
- [76 Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/)
- [209 Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) (first do L07-Q2)
- [239 Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) (first do the quiz)
- [862 Shortest Subarray with Sum at Least K](https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/)

**Program for LC 862.** The deque holds positions in `pref`, with rising prefix values. Two reasons make it correct:
- *Front:* if `pref[j] - pref[front] >= K`, record the length and remove the front. A later j can only give a longer block with the same start.
- *Back:* if `pref[back] >= pref[j]`, remove the back. Position j is later and not larger, so it is a better start for every future end.

- Step 1 Scale: N ≤ 10^5 in our version, so about O(N) or O(N log N).
- Step 2 Given: negative values. This rules out the plain window.
- Step 3 Contradiction: for each end we search a start again. Mediator: prefix sums.
- **Step 4 Structure: the shortest block, but not monotone in the sum; a monotonic deque over the prefixes.**
- Step 5 Check: `long long` prefixes; return −1 if there is no such block.

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <vector>

int shortest_at_least(const std::vector<int>& a, long long k) {
    const int n = static_cast<int>(a.size());
    std::vector<long long> pref(a.size() + 1, 0);
    for (int i = 0; i < n; ++i) pref[i + 1] = pref[i] + a[i];
    std::deque<int> dq;                 // positions; prefix values rise
    int best = n + 1;
    for (int j = 0; j <= n; ++j) {
        while (!dq.empty() && pref[j] - pref[dq.front()] >= k) {
            best = std::min(best, j - dq.front());
            dq.pop_front();
        }
        while (!dq.empty() && pref[dq.back()] >= pref[j]) dq.pop_back();
        dq.push_back(j);
    }
    return best > n ? -1 : best;
}

int main() {
    std::cout << shortest_at_least({5, -4, 1, 6}, 7) << '\n';
    std::cout << shortest_at_least({1, -2, 1}, 5) << '\n';
}
```
Output:
```text
2
-1
```

## Check questions

### L07-Q1
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: Which task has a monotone condition, so that a sliding window is allowed?
- options: A) The longest block with sum ≤ t; values may be negative B) The longest block with sum ≤ t; all values are zero or positive C) The number of blocks with sum exactly K; values may be negative D) The shortest block with sum ≥ t; values may be negative
- answer: B
- grading: 1 = B. With non-negative values, a smaller block never has a larger sum, so a valid block stays valid when it shrinks [S002]. In A, C and D a negative value can move the sum in the wrong direction.

### L07-Q2
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: [LeetCode 209 Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/), in our words: all values are positive. Return the length of the shortest block of neighbours whose sum is at least `target`, or 0 if there is none. In our version N ≤ 10^5, so O(N²) is too slow.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int shortest_block(const std::vector<int>& a, long long target) {
      const int n = static_cast<int>(a.size());
      int best = n + 1;   // "infinity"
      long long sum = 0;
      // your code
      return best > n ? 0 : best;
  }

  int main() {
      std::cout << shortest_block({1, 4, 2, 6, 3, 1, 8}, 9) << '\n';
      std::cout << shortest_block({3, 3, 3}, 9) << '\n';
      std::cout << shortest_block({1, 2, 1}, 10) << '\n';
      std::cout << shortest_block({2, 12, 5}, 11) << '\n';
  }
  ```
- expected:
  ```
  2
  3
  0
  1
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int shortest_block(const std::vector<int>& a, long long target) {
      const int n = static_cast<int>(a.size());
      int best = n + 1;   // "infinity"
      long long sum = 0;
      int left = 0;
      for (int right = 0; right < n; ++right) {
          sum += a[right];
          while (sum >= target) {
              best = std::min(best, right - left + 1);
              sum -= a[left];
              ++left;
          }
      }
      return best > n ? 0 : best;
  }

  int main() {
      std::cout << shortest_block({1, 4, 2, 6, 3, 1, 8}, 9) << '\n';
      std::cout << shortest_block({3, 3, 3}, 9) << '\n';
      std::cout << shortest_block({1, 2, 1}, 10) << '\n';
      std::cout << shortest_block({2, 12, 5}, 11) << '\n';
  }
  ```
- answer: The "shortest" template: add a[right]; while the sum is at least target, record the length, then remove a[left]. It is allowed because all values are positive: a larger block around a valid one stays valid [S002]. O(N).
- hint: Shrink while the block is valid, and record before you remove.
- grading: 1 = right output in O(N); 0.5 = right output in O(N²) or O(N log N), or one small bug (records after the removal, `if` instead of `while`); 0 = otherwise.

### L07-Q3
- subtopic: ST10
- type: explain
- difficulty: 2
- question: You search a block with sum exactly K using a window: grow while the sum is too small, shrink while it is too large. Give a short array with a negative number where this misses an existing block. Say why, and name the right method.
- answer: Example: a = [3, −2, 2], K = 1. The block [3, −2] has the sum 1. The window adds 3, sees 3 > 1 and removes it at once. The remaining sums are −2 and 0, so it never finds 1. The reason: a sum that is too large can become smaller again when the window grows by a negative value, so the condition is not monotone and the window drops a start it still needs. Right method: prefix sums with an `unordered_map` of earlier prefixes (look for p − K), O(N) on average [S007].
- grading: 1 = a correct counterexample, the reason (not monotone with negative values), and prefix sums + map; 0.5 = two of the three; 0 = otherwise. Accept every array for which the described window really misses the block.

### L07-Q4
- subtopic: ST10
- type: short
- difficulty: 2
- question: What is the length of the longest run of neighbouring letters without a repeated letter in `pqrpsqt`? Answer with one number.
- answer: 5, the piece "rpsqt".
- accept: 5 | five | 5 (rpsqt) | 5 rpsqt | rpsqt
- hint: Follow `left`: it becomes 1 at the second p, and then?
- grading: 1 = 5; 0.5 = names "rpsqt" but counts wrongly; 0 = otherwise (4 stops at "qrps").
