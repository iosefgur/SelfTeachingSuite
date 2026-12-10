---
id: L02
title: "What is given: sorted input or a narrow value range"
subtopics: [ST03, ST04]
minutes: 50
prerequisites: [L01]
---
## Objectives
By the end you can:
- **use** `std::sort`, `std::lower_bound` and `std::upper_bound`, and count equal values with them;
- **write** a binary search on a half-open range without index errors;
- **run** two pointers from both ends and **explain** why each move is safe;
- **choose** between a frequency vector, `std::bitset`, and sorting or a map.

## Theory

Step 1 told you which classes fit. Today is **Step 2: what is given?** Ask two questions. Is the input sorted, or
may I sort it? Are there only a few different values? A "yes" often decides the method.

### 1. Sort, then search by halving
`std::sort(a.begin(), a.end())` costs O(N log N) [S004]. From L01 you know that this fits up to about 5·10^5
elements.

To sort by your own rule, pass a **comparator**: a small function that answers "must a stand before b?". We write it
as a lambda, a function without a name:

`[](const auto& a, const auto& b) { return a.second > b.second; }`

- For equal elements the answer must be `false`. So use `<` or `>`, never `<=` or `>=`; otherwise the behaviour is
  undefined [S004].
- `std::sort` is **not stable**: elements that count as equal may change their order [S004].

In sorted data you find a position with about log2(N) comparisons [S003]:

- `std::lower_bound(first, last, key)`: the first element **≥ key**;
- `std::upper_bound(first, last, key)`: the first element **> key**.

Both return an iterator. Subtract `a.begin()` to get an index. If no such element exists, you get `a.end()`, so check
before you read. The range must be sorted [S003].

For `{2, 4, 4, 4, 7, 9}` and key 4, `lower_bound` gives index 1 and `upper_bound` gives index 4. Their difference,
3, is the number of fours [S003].

▶ Check question: L02-Q1 asks for one position.

### 2. Write the search yourself: half-open range
The library needs a container. Later you will search in places where no container exists, so you must be able to write
the loop. We always use the **half-open** range `[lo, hi)`: lo is inside, hi is outside.

```cpp
int lo = 0, hi = n;                     // hi = n, not n - 1
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;       // no overflow
    if (a[mid] < key) lo = mid + 1;     // mid is too small: drop it
    else              hi = mid;         // mid may be the answer: keep it
}
return lo;
```

Remember the **invariant**, a sentence that is true before and after every round:

> Everything left of lo is < key. Everything from hi on is ≥ key.

At the start both parts are empty, so it is true. Each branch keeps it true. At the end lo == hi, so lo is the
border: the first element ≥ key [S003].

- Why `hi = n`? If all elements are smaller than the key, the right answer is n. The loop can only return
  values from lo to hi, so n must be possible.
- Why `lo + (hi - lo) / 2`? For huge indices, `lo + hi` can overflow [S003].
- Why does it stop? mid is always smaller than hi, so every round makes the range smaller.

▶ Check question: L02-Q2 counts values in a range with both bounds.

### 3. Two pointers from both ends
Task: the data is sorted; find two elements with sum T. The brute force tries all pairs, O(N²).

Put l on the smallest element and r on the largest:

- sum too small → `++l`
- sum too large → `--r`
- sum equal to T → found

Is it safe to leave a value behind? Suppose `a[l] + a[r] < T`. Then `a[r]` is the **largest** value still in the game.
If a[l] is too small even with the largest partner, it is too small with every partner. So a[l] can be dropped for
good. The other case is the mirror image: a[r] is too large even with the smallest partner.

Every move drops one value, so there are at most N moves: O(N) after sorting [S002]. Without sorted data the argument
breaks, because a[r] is no longer the largest value.

▶ Check question: L02-Q3 asks for this argument.

### 4. Narrow range: the value is the index
If all values lie in a small range, you do not need to search at all. Use the value as an index into a
**frequency vector**: `++freq[value]`. One step per element, O(N) in total.

- Lowercase letters: `freq[c - 'a']` with 26 entries. `'a'` becomes 0 and `'z'` becomes 25.
- Negative values: add an **offset**. For values from −50 to 50 use 101 entries and `freq[value + 50]`. The smallest
  value lands on index 0 and the largest on index 100, so no index is out of range. Program P4 tests this.

Reading the vector from left to right gives the values in sorted order, for free.

▶ Check question: L02-Q4 compares two words with one vector.

### 5. Presence or count? And how narrow is "narrow"?
`std::bitset<N>` stores N bits. Each bit says yes or no: seen or not seen.

- `b.set(i)` switches bit i on, `b.test(i)` reads it, `b.count()` counts the bits that are on [S024].
- N must be known at compile time. For a size that you read at run time, use `std::vector<bool>` [S024].
- One bit cannot count. If a value occurs three times, the bit is simply on [S024]. To count, use a frequency vector.

When is a range narrow enough? Compute the memory: range × 4 bytes for `int`.

| Values up to | Frequency vector | Decision |
|---|---|---|
| 26 | 104 bytes | vector |
| 10^6 | 4 MB | vector |
| 10^9 | 4 GB | too much: sort, or use a hash map (L04) |

It is the range of the **values** that matters here, not N.

▶ Check questions: L02-Q5 (what a bitset cannot do) and L02-Q6 (a range that is too wide).

## Worked examples

### Program P1: LC 34, first and last position
**Task** ([LeetCode 34](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/),
restated): a sorted list may contain equal values. For a given target, return the index of its first and of its last
copy, or (−1, −1) if it is absent. The search must take O(log N) steps. In our version, N ≤ 10^5, and the list may be
empty.

- **Step 1 Scale:** N ≤ 10^5. One scan, O(N), would fit the budget, but the task asks for O(log N).
- **Step 2 Given (decides):** the list is **sorted**. So halving works: `lower_bound` and `upper_bound`.
- **Step 3 Contradiction:** none. No container is needed.
- **Step 4 Structure:** none needed.
- **Step 5 Check:** target absent → `lower_bound` still returns a position, perhaps `end()`. Compare the two bounds
  before you use them. An empty list gives begin == end, so it is covered too.

The same program sorts pairs with a comparator: more points first, and the smaller id first when points are equal.

```cpp
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

std::pair<int, int> first_last(const std::vector<int>& a, int target) {
    const auto low = std::lower_bound(a.begin(), a.end(), target);   // first >= target
    const auto up = std::upper_bound(a.begin(), a.end(), target);    // first > target
    if (low == up) return {-1, -1};                                  // no copy at all
    return {static_cast<int>(low - a.begin()), static_cast<int>(up - a.begin()) - 1};
}

int main() {
    const std::vector<int> a{2, 4, 4, 4, 7, 9};
    for (int target : {4, 9, 5, 10}) {
        const auto [first, last] = first_last(a, target);
        std::cout << "target " << target << ": " << first << ' ' << last << '\n';
    }
    const auto none = first_last({}, 4);
    std::cout << "empty list: " << none.first << ' ' << none.second << '\n';

    std::vector<std::pair<int, int>> players{{7, 30}, {2, 50}, {5, 30}, {9, 10}};   // (id, points)
    std::sort(players.begin(), players.end(), [](const auto& x, const auto& y) {
        if (x.second != y.second) return x.second > y.second;        // more points first
        return x.first < y.first;                                    // then the smaller id
    });
    for (const auto& [id, points] : players) std::cout << id << ':' << points << ' ';
    std::cout << '\n';
}
```
Output:
```
target 4: 1 3
target 9: 5 5
target 5: -1 -1
target 10: -1 -1
empty list: -1 -1
2:50 5:30 7:30 9:10
```
**Complexity:** O(log N) time for each search, O(1) memory.

### Program P2: your own lower bound against the library
Do not believe a binary search, test it: every key from below the smallest to above the largest value.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int my_lower_bound(const std::vector<int>& a, int key) {
    int lo = 0;
    int hi = static_cast<int>(a.size());          // half-open: hi is outside
    while (lo < hi) {
        const int mid = lo + (hi - lo) / 2;
        if (a[mid] < key) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

int main() {
    const std::vector<std::vector<int>> tests{{}, {5}, {3, 3, 3}, {1, 4, 4, 6, 8, 8, 11}};
    int checked = 0;
    int wrong = 0;
    for (const auto& a : tests) {
        for (int key = 0; key <= 12; ++key) {
            const auto it = std::lower_bound(a.begin(), a.end(), key);
            ++checked;
            if (my_lower_bound(a, key) != static_cast<int>(it - a.begin())) ++wrong;
        }
    }
    std::cout << "checked " << checked << ", wrong " << wrong << '\n';
    std::cout << "key 12 in the last list: index " << my_lower_bound(tests[3], 12) << " (= size)\n";
}
```
Output:
```
checked 52, wrong 0
key 12 in the last list: index 7 (= size)
```

### Program P3: LC 15, 3Sum
**Task** ([LeetCode 15](https://leetcode.com/problems/3sum/), restated): from a list of integers, report every group of
three elements at different positions whose sum is 0. Two groups with the same three values count as one. In our
version, N ≤ 2 000 and every value is between −10^5 and 10^5.

- **Step 1 Scale:** three loops visit about 1.3·10^9 groups, too many. N² = 4·10^6 fits.
- **Step 2 Given (decides):** not sorted, but **sortable**: the task wants values, not positions. Sorting costs less
  than N².
- **Step 3 Contradiction:** the third loop searches for one value again and again. Two pointers on the sorted rest
  replace loops two and three; no container is needed.
- **Step 4 Structure:** none needed.
- **Step 5 Check:** equal values: skip them, or a group is printed twice. Sums stay within ±3·10^5, so `int` is
  enough.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

std::vector<std::vector<int>> zero_triples(std::vector<int> a) {   // a copy, because we sort it
    std::sort(a.begin(), a.end());
    std::vector<std::vector<int>> result;
    const int n = static_cast<int>(a.size());
    for (int i = 0; i < n; ++i) {
        if (i > 0 && a[i] == a[i - 1]) continue;                   // same first value: skip
        int l = i + 1;
        int r = n - 1;
        while (l < r) {
            const int sum = a[i] + a[l] + a[r];
            if (sum < 0) ++l;
            else if (sum > 0) --r;
            else {
                result.push_back({a[i], a[l], a[r]});
                ++l;
                --r;
                while (l < r && a[l] == a[l - 1]) ++l;             // same second value: skip
            }
        }
    }
    return result;
}

int main() {
    for (const auto& t : zero_triples({3, -2, 5, -1, 4, -2, -3, 1, 3}))
        std::cout << t[0] << ' ' << t[1] << ' ' << t[2] << '\n';
    std::cout << "all zero: " << zero_triples({0, 0, 0, 0, 0}).size() << " group\n";
    std::cout << "two elements: " << zero_triples({1, -1}).size() << " groups\n";
}
```
Output:
```
-3 -2 5
-3 -1 4
-2 -2 4
-2 -1 3
all zero: 1 group
two elements: 0 groups
```
**Complexity:** O(N²) time: N first values, and O(N) pointer moves for each. The copy takes O(N) memory.

### Program P4: frequency vector, with letters and with an offset
```cpp
#include <iostream>
#include <string>
#include <vector>

int main() {
    const std::string word = "bookkeeper";
    std::vector<int> freq(26);                          // 26 zeros
    for (char c : word) ++freq[c - 'a'];
    for (int i = 0; i < 26; ++i)
        if (freq[i] >= 2) std::cout << static_cast<char>('a' + i) << freq[i] << ' ';
    std::cout << '\n';

    const int offset = 50;                              // values from -50 to 50
    const std::vector<int> temperature{-3, 12, 0, -50, 12, 50, -3, 12};
    std::vector<int> days(2 * offset + 1);              // 101 entries
    for (int t : temperature) ++days[t + offset];
    for (int i = 0; i < static_cast<int>(days.size()); ++i)
        if (days[i] > 0) std::cout << i - offset << " C: " << days[i] << '\n';
}
```
Output:
```
e3 k2 o2
-50 C: 1
-3 C: 2
0 C: 1
12 C: 3
50 C: 1
```
The temperatures come out sorted, although we never called `sort`.

### Program P5: bitset for seen digits
A code may use each digit from 1 to 9 at most once. A dot means "not filled in yet".

```cpp
#include <bitset>
#include <iostream>
#include <string>

bool no_repeat(const std::string& code) {
    std::bitset<9> seen;                         // all bits off
    for (char c : code) {
        if (c == '.') continue;
        const int d = c - '1';                   // '1' -> 0, ..., '9' -> 8
        if (seen.test(d)) return false;          // second time
        seen.set(d);
    }
    return true;
}

int main() {
    for (const char* code : {"38..1.74.", "38..1.73.", "........."})
        std::cout << code << (no_repeat(code) ? " ok" : " repeat") << '\n';

    std::bitset<9> used;
    for (int d : {4, 4, 7, 4}) used.set(d);
    std::cout << "set() called 4 times, count() = " << used.count() << '\n';
}
```
Output:
```
38..1.74. ok
38..1.73. repeat
......... ok
set() called 4 times, count() = 2
```
The last line shows the limit of a bitset: bit 4 was set three times, but it is still one bit.

### The trap: "I can sort it, so I will"
**Sortable** means: sorting does not lose the answer. Suppose the task asks for the *original positions* of two values.
After `std::sort` you still have the values, but their positions are gone [S004]. Two ways out:

- sort pairs `(value, index)`, so that each value carries its position [S004];
- do not sort; remember the values in a container. That is Step 3, and you learn it in L04.

So ask before you sort: "Does the answer contain an index, or does it depend on the order?"

## Common misconceptions
- **"`<=` in a comparator is fine, it only affects equal elements."** Equal elements are exactly the problem: the
  comparator must return false for them. With `<=` the behaviour is undefined, and the program may crash [S004].
- **"With `hi = n - 1` the half-open loop can still return n."** It cannot. The result always lies between the first
  lo and the first hi, so a key above all elements gets the wrong index.
- **"A bitset counts how often a value occurs."** `count()` tells how many *bits* are on, not how many times you set
  one [S024].

## Summary
- Step 2 asks: sorted or sortable? Narrow value range? Often this decides the method.
- `lower_bound` = first ≥ key, `upper_bound` = first > key, difference = number of copies. Sorted data only [S003].
- Your own search: `[lo, hi)`, `hi = n`, `mid = lo + (hi - lo) / 2`. Know the invariant.
- Two pointers: each move drops a value that cannot be in any further answer. O(N) after sorting [S002].
- Narrow range: frequency vector to count, bitset for yes/no. Values up to 10^9: sort, or use a hash map.

## Optional practice
Ungraded, outside the 60 minutes. Write the 5-step card before the code.
- Submit [LC 34](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) and
  [LC 15](https://leetcode.com/problems/3sum/).
- After the check questions: [LC 242](https://leetcode.com/problems/valid-anagram/). After the quiz:
  [LC 36](https://leetcode.com/problems/valid-sudoku/).

## Check questions

### L02-Q1
- subtopic: ST03
- type: short
- difficulty: 1
- question: The vector is `{1, 3, 3, 5, 8}`. Which index does `std::lower_bound` give for the key 4?
- answer: 3
- accept: 3 | index 3 | three
- grading: 1 = 3. The first element ≥ 4 is 5, at index 3. It does not matter that 4 itself is absent [S003]. 0 = otherwise (2 is the last element < 4).

### L02-Q2
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: You get an **unsorted** list and several queries (lo, hi). For each query, count the elements x with lo ≤ x ≤ hi. With many queries, a scan per query is too slow. Sort once, then answer each query with `std::lower_bound` and `std::upper_bound`.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <utility>
  #include <vector>

  std::vector<int> count_in_ranges(std::vector<int> a, const std::vector<std::pair<int, int>>& queries) {
      std::vector<int> result;
      if (a.empty() || queries.empty()) return result;
      // TODO: sort a once, then two binary searches per query
      return result;
  }

  int main() {
      const std::vector<int> a{14, 3, 9, 3, 27, 9, 9, 1, 20};
      const std::vector<std::pair<int, int>> queries{{3, 9}, {10, 13}, {1, 27}, {9, 9}, {28, 40}};
      for (int c : count_in_ranges(a, queries)) std::cout << c << ' ';
      std::cout << '\n';
  }
  ```
- expected:
  ```
  5 0 9 3 0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <utility>
  #include <vector>

  std::vector<int> count_in_ranges(std::vector<int> a, const std::vector<std::pair<int, int>>& queries) {
      std::vector<int> result;
      std::sort(a.begin(), a.end());
      for (const auto& [lo, hi] : queries) {
          const auto first = std::lower_bound(a.begin(), a.end(), lo);   // first >= lo
          const auto last = std::upper_bound(a.begin(), a.end(), hi);    // first > hi
          result.push_back(static_cast<int>(last - first));
      }
      return result;
  }

  int main() {
      const std::vector<int> a{14, 3, 9, 3, 27, 9, 9, 1, 20};
      const std::vector<std::pair<int, int>> queries{{3, 9}, {10, 13}, {1, 27}, {9, 9}, {28, 40}};
      for (int c : count_in_ranges(a, queries)) std::cout << c << ' ';
      std::cout << '\n';
  }
  ```
- answer: Sort once in O(N log N) [S004]. For each query, `lower_bound(lo)` is the first element inside the range and `upper_bound(hi)` is the first one after it; the difference is the count, in O(log N) [S003]. If nothing lies in the range, both iterators are equal and the count is 0.
- grading: 1 = right output, sorted once, O((N + Q) log N); 0.5 = right output with a scan per query (O(N · Q)) or a sort inside the query loop, or one wrong bound; 0 = otherwise.

### L02-Q3
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: You search for a pair with sum T in sorted data, with l on the left and r on the right. Now `a[l] + a[r] < T`, so you do `++l`. Why may `a[l]` be dropped **for good**?
- options: A) Because `a[l]` was already compared with every other element B) Because sorted data contains no equal values C) Because the sum grows when r moves to the left D) Because `a[r]` is the largest value left, so `a[l]` is too small with every other partner too
- answer: D
- grading: 1 = D. `a[r]` is the best remaining partner; if even that sum is too small, all others are too [S002]. A is false: only a few partners were tried, the others follow from the order. B is false: equal values are allowed. C is false: the sum gets smaller or stays equal when r moves left.

### L02-Q4
- subtopic: ST04
- type: exercise
- difficulty: 1
- language: cpp
- question: ([LeetCode 242, Valid Anagram](https://leetcode.com/problems/valid-anagram/), restated.) Two words use only the letters a to z. Return true if one word can be rearranged into the other, that is, if both contain every letter equally often. Use **one** `std::vector<int>` with 26 entries.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  bool same_letters(const std::string& s, const std::string& t) {
      // TODO: one frequency vector with 26 entries
      return s == t;
  }

  int main() {
      std::cout << same_letters("night", "thing") << '\n';
      std::cout << same_letters("apple", "pale") << '\n';
      std::cout << same_letters("aab", "abb") << '\n';
      std::cout << same_letters("", "") << '\n';
  }
  ```
- expected:
  ```
  1
  0
  0
  1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  bool same_letters(const std::string& s, const std::string& t) {
      std::vector<int> freq(26);
      for (char c : s) ++freq[c - 'a'];
      for (char c : t) --freq[c - 'a'];
      for (int f : freq) {
          if (f != 0) return false;
      }
      return true;
  }

  int main() {
      std::cout << same_letters("night", "thing") << '\n';
      std::cout << same_letters("apple", "pale") << '\n';
      std::cout << same_letters("aab", "abb") << '\n';
      std::cout << same_letters("", "") << '\n';
  }
  ```
- answer: Step 2 decides: only 26 different values. Count the letters of the first word up and those of the second word down. The words match exactly when all 26 entries are 0. This takes O(N) time and 26 numbers of memory. Words of different length cannot give all zeros, so no extra check is needed.
- hint: Count up for one word and down for the other. What must the vector look like at the end?
- grading: 1 = right output in O(N) with one frequency vector; 0.5 = right output by sorting both words (O(N log N)), or one small bug such as a missing check for negative entries; 0 = otherwise.

### L02-Q5
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: All values lie between 0 and 999. For which task is a `std::bitset<1000>` **not** enough?
- options: A) Tell how often each value occurs B) Tell whether the value 17 occurs C) Count how many different values occur D) Find the smallest value that does not occur
- answer: A
- grading: 1 = A. One bit stores only seen / not seen; to count you need a frequency vector [S024]. B is `test(17)`, C is `count()`, and D is a loop that looks for the first bit that is off.

### L02-Q6
- subtopic: ST04
- type: explain
- difficulty: 2
- question: A list has N ≤ 10^5 integers between 0 and 10^9, and you must find out how often each value occurs. Explain with numbers why a frequency vector is a bad choice here. Then name two alternatives with their complexity.
- answer: The vector needs one entry for every possible value: 10^9 · 4 bytes = 4 GB. At most 10^5 entries would be used. The range of the values decides, not N. Alternatives: (1) sort and count runs of equal neighbours, O(N log N) [S004]; (2) a map from value to count, which stores only the values that occur: a hash map (L04), about O(N) on average. Sorting and then `upper_bound` − `lower_bound` for each value is also fine [S003].
- grading: 1 = about 4 GB (or 10^9 entries for at most 10^5 values) and two workable alternatives with their complexity; 0.5 = only "too much memory" without a number, or only one alternative, or no complexity; 0 = suggests a bitset, or says that the vector fits because N is small.
