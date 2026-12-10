---
id: L06
title: "Range queries: prefix sums and XOR"
subtopics: [ST09]
minutes: 48
prerequisites: [L04]
---
## Objectives
By the end you can:
- **build** the array `pref` with n + 1 entries;
- **answer** sum and XOR queries over a range in O(1);
- **count** the subarrays with sum K, also with negative numbers;
- **explain** why the map starts with {0: 1};
- **decide** when a prefix array is the wrong tool.

## Theory

### 1. Prefix sums
A **range query** asks for something about the elements a[L], a[L+1], ..., a[R]. We write this range as a[L..R]; both ends are included. A **prefix** is the beginning of the array: its first k elements.

With Q queries, the brute force adds up to N elements per query, so O(N·Q) in total. For N = Q = 10^5 that is up to 10^10 additions. Step 3 shows what is repeated: we add the same neighbours again and again. The mediator is an array of running totals [S007]:

- `pref[0] = 0` (the sum of no elements)
- `pref[k] = pref[k-1] + a[k-1]` (the sum of the first k elements)
- sum of a[L..R] = `pref[R+1] - pref[L]`

Why does the difference work? `pref[R+1]` contains all elements up to R. `pref[L]` contains exactly those before L. Subtract, and a[L..R] is left.

| k | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| a[k] | 3 | −1 | 4 | 2 | |
| pref[k] | 0 | 3 | 2 | 6 | 8 |

The sum of a[1..3] is pref[4] − pref[1] = 8 − 3 = 5. Check: −1 + 4 + 2 = 5.

Building costs O(N), each query O(1), together O(N + Q) instead of O(N·Q) [S007].

**Why n + 1 entries?** With the 0 in front, the formula also works for L = 0. Without it, you need a special case. Use **one** convention and write it in a comment: `pref[k]` = sum of the first k elements. Mixing conventions gives errors by one [S007].

**Type.** The values fit in `int`, but their sum may not. In our version, 10^5 values of up to 10^9 can add up to 10^14. An `int` holds about 2·10^9. So the prefix array must be `long long`; converting only the result is too late, because the overflow happens while building.

▶ Check: L06-Q1

### 2. Prefix XOR
**XOR** (`^` in C++) compares two numbers bit by bit: equal bits give 0, different bits give 1. For us two facts matter: `x ^ 0 = x` and `x ^ x = 0`.

The prefix trick works for every operation that can be undone [S007]. A sum is undone by subtraction. XOR undoes itself, because x ^ x = 0 [S007]. So:

- `px[0] = 0`, `px[k] = px[k-1] ^ a[k-1]`
- XOR of a[L..R] = `px[R+1] ^ px[L]`

All elements before L appear twice in this expression and cancel. XOR never sets a bit that is in neither number, so it cannot overflow.

▶ Check: L06-Q2

### 3. Counting subarrays with sum K
A **subarray** is a block of neighbouring elements. How many subarrays have the sum K? There are about N²/2 of them, too many for N = 10^5.

Every subarray sum is the difference of two prefixes: p − q, where p is the prefix at the right end and q is an **earlier** prefix. We want p − q = K, so q = p − K. Now the question is: "How often have I already seen the prefix p − K?" That is a repeated lookup, and from L04 you know the mediator: an `unordered_map` from prefix value to count [S007].

For each element:
1. add it to p;
2. add `seen[p - K]` to the answer;
3. count p itself: `seen[p]++`.

**Order matters.** Look first, then insert. Otherwise, for K = 0, the prefix finds itself and counts an empty subarray.

**The start value.** The map starts with {0: 1} [S007]. The empty prefix exists once, before the first element. It stands for q when the subarray starts at index 0.

**Negative numbers are fine**: we only compare prefixes for equality and never assume that sums grow [S007].

**Variant.** For the *longest* subarray with sum K, do not count. Store the **first** index at which each prefix value appears and never overwrite it: the earliest start gives the longest block.

▶ Check: L06-Q4

### 4. The trap: no inverse, or changing data
**Range minimum.** A minimum cannot be undone. If you know the minimum of the first 4 elements and the minimum of the first element, you still do not know the minimum in between [S007]. Two arrays show it:

| | Array | Prefix minima | Minimum of a[1..2] |
|---|---|---|---|
| A | 1, 5, 3 | 1, 1, 1 | 3 |
| B | 1, 2, 7 | 1, 1, 1 | 2 |

The prefix minima are the same, but the answers differ. So no formula can compute the answer from the prefix minima.

**Updates.** If a[i] changes, every prefix that contains a[i] is wrong: `pref[i+1]`, `pref[i+2]`, ..., `pref[n]`. Repairing them costs O(N) per update. With many updates between the queries, the advantage is gone [S007]. That needs other structures, which this course does not cover.

So ask two questions in Step 2 and Step 3: "Can I undo the operation?" and "Does the array stay unchanged between the queries?"

▶ Check: L06-Q3

## Worked examples

### Example 1: LC 303 Range Sum Query - Immutable
[LeetCode 303](https://leetcode.com/problems/range-sum-query-immutable/), in our words: write a class. Its constructor receives an array, which never changes after that. A member function then receives L and R many times and returns the sum of a[L..R]. In our version N and Q are up to 10^5, and values go up to 10^9 in size.

- Step 1 Scale: N·Q = 10^10 is too slow. O(N + Q) fits.
- Step 2 Given: the array never changes. This is the permission for prefix sums.
- **Step 3 Contradiction: every query adds the same neighbours again. Mediator: prefix sums.**
- Step 4 Structure: none needed.
- Step 5 Check: sums can reach 10^14, so `long long`. Test L = 0 and L = R.

```cpp
#include <cstddef>
#include <iostream>
#include <vector>

class RangeSum {
public:
    explicit RangeSum(const std::vector<int>& a) : pref(a.size() + 1, 0) {
        for (std::size_t i = 0; i < a.size(); ++i) pref[i + 1] = pref[i] + a[i];
    }
    long long sum(std::size_t l, std::size_t r) const {   // both ends included
        return pref[r + 1] - pref[l];
    }

private:
    std::vector<long long> pref;   // pref[k] = sum of the first k elements
};

int main() {
    const RangeSum rs({3, -1, 4, 2, -6, 5});
    std::cout << rs.sum(1, 3) << '\n';   // -1 + 4 + 2
    std::cout << rs.sum(0, 5) << '\n';   // the whole array
    std::cout << rs.sum(4, 4) << '\n';   // one element
}
```
Output:
```text
5
7
-6
```
**Complexity:** O(N) for the constructor, O(1) per query, O(N) memory.

### Example 2: prefix XOR, checked against a loop
Our own exercise. The second function is slow but simple. Comparing a fast solution with a simple one on small data is a good habit.

```cpp
#include <cstddef>
#include <iostream>
#include <utility>
#include <vector>

int slow_xor(const std::vector<int>& a, std::size_t l, std::size_t r) {
    int x = 0;
    for (std::size_t i = l; i <= r; ++i) x ^= a[i];
    return x;
}

int main() {
    const std::vector<int> a{6, 1, 7, 7, 12, 3};
    std::vector<int> px(a.size() + 1, 0);   // px[k] = XOR of the first k elements
    for (std::size_t i = 0; i < a.size(); ++i) px[i + 1] = px[i] ^ a[i];

    const std::vector<std::pair<std::size_t, std::size_t>> queries{
        {0, 5}, {2, 3}, {1, 4}, {5, 5}};
    for (auto [l, r] : queries) {
        const int fast = px[r + 1] ^ px[l];
        std::cout << l << ".." << r << ": " << fast
                  << (fast == slow_xor(a, l, r) ? " ok" : " WRONG") << '\n';
    }
}
```
Output:
```text
0..5: 8 ok
2..3: 0 ok
1..4: 13 ok
5..5: 3 ok
```
The range 2..3 holds 7 and 7, and they cancel to 0.

### Example 3: LC 560 Subarray Sum Equals K
[LeetCode 560](https://leetcode.com/problems/subarray-sum-equals-k/), in our words: you get an array that may contain negative numbers, and a number K. Count the blocks of neighbouring elements whose sum is exactly K. Two blocks at different places count separately. In our version N ≤ 10^5.

- Step 1 Scale: all blocks would be about 5·10^9. Too slow.
- Step 2 Given: not sorted; order matters, so do not sort. Negative values are allowed.
- **Step 3 Contradiction: for each right end we search a matching start again. Mediator: prefix sums plus an `unordered_map` from prefix to count.**
- Step 4 Structure: none needed.
- Step 5 Check: `long long` for the prefix **and** for the answer (with only zeros and K = 0, all 5·10^9 blocks count). Start with {0: 1}. Look before you insert.

```cpp
#include <iostream>
#include <unordered_map>
#include <vector>

long long count_subarrays(const std::vector<int>& a, long long k) {
    std::unordered_map<long long, int> seen{{0, 1}};   // the empty prefix
    long long p = 0;
    long long count = 0;
    for (int x : a) {
        p += x;
        auto it = seen.find(p - k);      // look first
        if (it != seen.end()) count += it->second;
        ++seen[p];                       // then insert
    }
    return count;
}

int main() {
    std::cout << count_subarrays({2, -1, 1, 2}, 2) << '\n';
    std::cout << count_subarrays({0, 0, 0}, 0) << '\n';
    std::cout << count_subarrays({1, 2, 3}, 7) << '\n';
}
```
Output:
```text
4
6
0
```
Trace of the first call, K = 2:

| x | p | Look for p − 2 | Found | Count | `seen` after |
|---|---|---|---|---|---|
| start | 0 | | | 0 | {0: 1} |
| 2 | 2 | 0 | 1 | 1 | {0: 1, 2: 1} |
| −1 | 1 | −1 | 0 | 1 | {0: 1, 1: 1, 2: 1} |
| 1 | 2 | 0 | 1 | 2 | {0: 1, 1: 1, 2: 2} |
| 2 | 4 | 2 | 2 | 4 | {0: 1, 1: 1, 2: 2, 4: 1} |

In the last row two earlier prefixes have the value 2, so two blocks end here: {2} and {−1, 1, 2}.

We use `find`, because `seen[p - k]` would insert every key that we only ask about [S021].

**Complexity:** O(N) on average, O(N) memory.

## Common misconceptions
- **"sum of a[L..R] = pref[R] − pref[L]."** With n + 1 entries this loses a[R]. Test a range with one element: L = R must give a[L], not 0.
- **"The map starts empty."** Then all blocks that start at index 0 are missed.
- **"`int` is enough, because all values are `int`."** The sum of many values needs a wider type.
- **"A prefix array answers every range query."** Only if the operation can be undone [S007].

## Summary
- `pref[k]` = sum of the first k elements; `pref[0] = 0`; use `long long`.
- Sum of a[L..R] = `pref[R+1] - pref[L]`: O(N + Q) for all queries.
- XOR works in the same way, because x ^ x = 0.
- Sum exactly K: count earlier prefixes equal to p − K, start with {0: 1}, look before you insert.
- No prefix array for a range minimum or maximum, or when the array changes.

## Optional practice
Ungraded. Submit your own solutions on leetcode.com:
- [303 Range Sum Query - Immutable](https://leetcode.com/problems/range-sum-query-immutable/)
- [560 Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)

## Check questions

### L06-Q1
- subtopic: ST09
- type: short
- difficulty: 1
- question: pref = [0, 4, 2, 9, 10], where pref[k] is the sum of the first k elements. What is the sum of a[1..3]? Indices start at 0 and both ends are included.
- answer: 6. pref[4] - pref[1] = 10 - 4 = 6. (The array is 4, −2, 7, 1, and −2 + 7 + 1 = 6.)
- accept: 6 | +6 | six
- hint: The formula uses R + 1.
- grading: 1 = 6; 0.5 = writes pref[4] − pref[1] but calculates wrongly; 0 = otherwise (5 = pref[3] − pref[1] is the error by one).

### L06-Q2
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `range_xor`. It returns, for each query (L, R), the XOR of a[L..R], both ends included. In our version the array and the query list have up to 10^5 entries, so a loop per query is too slow. Build one prefix array, then answer each query in O(1).
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  using Query = std::pair<std::size_t, std::size_t>;   // (L, R)

  std::vector<int> range_xor(const std::vector<int>& a,
                             const std::vector<Query>& queries) {
      std::vector<int> result;
      // your code
      return result;
  }

  int main() {
      const std::vector<int> a{9, 4, 4, 10, 5, 1, 8};
      for (int x : range_xor(a, {{0, 2}, {1, 2}, {3, 5}, {0, 6}}))
          std::cout << x << '\n';
  }
  ```
- expected:
  ```
  9
  0
  14
  15
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  using Query = std::pair<std::size_t, std::size_t>;   // (L, R)

  std::vector<int> range_xor(const std::vector<int>& a,
                             const std::vector<Query>& queries) {
      std::vector<int> result;
      std::vector<int> px(a.size() + 1, 0);
      for (std::size_t i = 0; i < a.size(); ++i) px[i + 1] = px[i] ^ a[i];
      for (auto [l, r] : queries) result.push_back(px[r + 1] ^ px[l]);
      return result;
  }

  int main() {
      const std::vector<int> a{9, 4, 4, 10, 5, 1, 8};
      for (int x : range_xor(a, {{0, 2}, {1, 2}, {3, 5}, {0, 6}}))
          std::cout << x << '\n';
  }
  ```
- answer: px[0] = 0 and px[k] = px[k-1] ^ a[k-1]; the answer for (L, R) is px[R+1] ^ px[L], because the elements before L appear twice and cancel [S007]. O(N + Q).
- hint: Undo the part before L with the same operation.
- grading: 1 = right output in O(N + Q); 0.5 = right output with a loop per query, O(N·Q), or one index error; 0 = otherwise.

### L06-Q3
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: The array never changes. Which query can a single prefix array **not** answer?
- options: A) The minimum of a[L..R] B) The sum of a[L..R] C) The XOR of a[L..R] D) The number of even values in a[L..R]
- answer: A
- grading: 1 = A. The minimum cannot be undone: the prefix minima do not determine the minimum of a later range [S007]. D works: it is a prefix sum over ones (even) and zeros (odd).

### L06-Q4
- subtopic: ST09
- type: explain
- difficulty: 2
- question: You count the subarrays with sum K using prefix sums and a map. Why does the map start with {0: 1}? Show with a small example what is missed if it starts empty.
- answer: A block that starts at index 0 has the sum p − 0. The "earlier prefix" is then the empty prefix with value 0, which exists once before the first element. It must be in the map. Example: a = [3, 1], K = 3. After the first element p = 3 and we look for p − K = 0. With {0: 1} we count the block [3]. With an empty map we find nothing, and the answer is 0 instead of 1 [S007].
- grading: 1 = connects 0 with the empty prefix (blocks that start at index 0) and gives an example with the missed block; 0.5 = only one of the two; 0 = otherwise, for example "to avoid a crash".
