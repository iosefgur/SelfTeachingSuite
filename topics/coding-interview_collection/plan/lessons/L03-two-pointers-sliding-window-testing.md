---
id: L03
title: "Two pointers, sliding window & testing"
subtopics: [ST04, ST05]
minutes: 60
prerequisites: [L01, L02]
---
> **Method card** (full version in L01) — every worked problem below follows the six steps [S001] and CTCI's flowchart [S005]:
> 1 **Understand** (*Listen*) · 2 **Examples** (*Example*) · 3 **Break down & design** (*Brute force → Optimize → Walk through*)
> 4 **Analyze** (time + space, before code) · 5 **Implement** (*Implement*) · 6 **Test** (*Test*: conceptual → weird code → hot spots → small cases → special cases)
> Today's focus: steps 3 and 6 — a technique that turns O(n²) scans into O(n), and a disciplined way to test.

## Objectives
By the end of this lesson you can:
1. **Apply** opposite-end two pointers on sorted input and **explain** why each pointer move safely discards candidates.
2. **Implement** fixed and variable sliding windows and **state** the monotonicity condition that makes a variable window correct.
3. **Use** sortedness to reach O(n) time and O(1) extra space where a hash set needs O(n) space (reach the BCR, then work on space).
4. **Build** a test list from equivalence partitions and boundary values in the CTCI test order, **write** an assert-style C++ driver, and **recognise** the GoogleTest shape.

## Theory

### Two pointers
Two pointers means keeping two indices that only ever move in one direction each, under an invariant that tells you which one to move [S033]. There are two shapes [S033]:
- **Opposite ends** — `lo` starts at the front, `hi` at the back, and they move toward each other. Classic use: find a pair with a given sum in a *sorted* array. If `a[lo] + a[hi]` is too small, `++lo`; if too big, `--hi`.
- **Same direction** — both start at the front; the pair `[l, r]` marks a range. That is a *sliding window* (next section).

**Why it is linear.** Each pointer moves at most n times and never backs up, so the scan is O(n); a monotonic property guarantees that every move discards only candidates that cannot be the answer [S033]. For the pair sum: if `a[lo] + a[hi] < target`, then `a[lo]` plus *any* remaining element (all ≤ `a[hi]`) is also too small, so `a[lo]` can never be part of an answer and `++lo` loses nothing. The argument needs sorted input: the opposite-ends form usually requires sorting first, which adds O(n log n) [S033].

**The BCR angle.** CTCI walks the "count the elements two sorted arrays have in common" theme from a brute force O(n²) through binary search O(n log n) to a hash set O(n) time / O(n) space — and then notices that the hash solution ignored the word *sorted*. A merge-style two-pointer scan gives O(n) time and **O(1)** space [S005]. Once time has reached the BCR (you must read every element, so O(n)), the next target is space; "BCR with O(1) extra space" means you are done [S005]. This is also the *Listen* lesson: "sorted" was in the statement for a reason [S005].

▶ Check: L03-Q1

### Sliding windows
A window is the range `[l, r]` of a same-direction two-pointer scan [S033].
- **Fixed size k** — slide by adding `a[r]` and removing `a[r - k]`; keep a running aggregate (sum, counts). Each step is O(1), so O(n) in total. For a window minimum or maximum you need extra structure: a sorted multiset costs O(n log n) in total, a monotonic deque O(n) [S033] (deque mechanics: L04).
- **Variable size** — both ends only move right. Extend `r`; while the window is invalid, shrink from `l` [S033]. Examples: the longest run whose total is ≤ t; the longest stretch of distinct values, tracked with a set of the current elements [S033].

CTCI's DIY example is a window idea: to find every place where a permutation of a short string s occurs in a long string b, generating all permutations is O(s!·b), while sliding a length-s window over b and checking "is this window a permutation of s?" is far cheaper [S005]. You find that by doing a big example by hand and noticing you naturally look at windows.

**The monotonicity requirement.** A variable window is correct only if validity is monotone: shrinking a valid window keeps it valid, and growing an invalid one keeps it invalid. "Total ≤ t" has that property only when all values are non-negative; with negative numbers, adding an element can make the sum *smaller*, so throwing away the left part may discard the answer and the invariant fails (our note in [S033]). With negatives, go back to prefix sums plus a hash map (L02).

▶ Check: L03-Q2, L03-Q3

### Testing like an interviewer
CTCI's test order, in the order to do it [S005]:
1. **Conceptual test** — read each line as in a code review: does it do what you meant?
2. **Weird-looking code** — `size() - 2`, a loop starting at 1, a `max` you did not expect.
3. **Hot spots** — base cases, integer division, null nodes, the start and end of a traversal. For C/C++ add unsigned arithmetic: `for (std::size_t i = n - 1; i >= 0; --i)` never ends, because an unsigned value is always ≥ 0 [S005, S022].
4. **Small test cases** — 3–4 elements, *not* the big design example: re-tracing that one is slow [S005].
5. **Special cases** — empty, a single element, extremes [S005].

When a test fails, find **why** before you change anything; the first patch that comes to mind usually fixes the symptom and leaves the cause [S005].

What makes a test list good is organisation, not length: interviewers grade whether you *categorise* cases [S022]. For a function, CTCI groups them as **normal** inputs, **extremes** (empty, one element, very large), **null/illegal** inputs, and **strange** inputs (already sorted, reverse sorted); then define the expected result, including side effects such as "the input is untouched" [S022].

Boundary-value analysis makes the "extremes" group systematic [S049]:
- Split the inputs into **equivalence partitions** — sets the program should treat the same; one value from the middle of each is enough.
- Faults cluster at the **boundaries**, so test the minimum and maximum of each partition, one value on each side of every boundary (two cases per boundary), using the smallest step the type allows (1 for integers) [S049].
- When a boundary borders an invalid region, include a value from it to show the program handles it in a controlled way [S049].
- A boundary value must be a real member of a partition, not a value "near the edge" [S049].

▶ Check: L03-Q5, L03-Q6

### Test drivers in C++
In an interview (and in the Study App) the simplest test harness is a few lines of your own: a `check(name, got, want)` helper that prints `PASS name` or `FAIL name got … want …`, called from `main` once per case. That follows S001's advice to write small automated tests rather than only tracing by hand [S001]. Plain `assert` also works, but it stops at the first failure and disappears when `NDEBUG` is defined, so it reports less than a `check` helper (our note).

In a real project you would use **GoogleTest** [S048]. GoogleTest is not installed for the Run button, so this is a fragment to read, not to run:

```
#include <gtest/gtest.h>

TEST(ShortestWindowTest, HandlesEmptyInput) {         // TEST(SuiteName, TestName), no underscores
    EXPECT_EQ(shortest_at_least({}, 8), 0u);          // nonfatal: the test keeps going
}

TEST(ShortestWindowTest, FindsTypicalWindow) {
    std::vector<int> v{1, 4, 2, 2, 5, 1};
    ASSERT_FALSE(v.empty());                          // fatal: nothing below makes sense if this fails
    EXPECT_EQ(shortest_at_least(v, 8), 3u) << "input {1,4,2,2,5,1}, target 8";
}
// link gtest_main, or write main() that calls testing::InitGoogleTest(&argc, argv)
// and returns RUN_ALL_TESTS()
```
The rules worth knowing [S048]:
- `EXPECT_*` failures are **nonfatal** (the test continues and reports more bugs); `ASSERT_*` failures are **fatal** and return from the current function. Prefer `EXPECT_`; use `ASSERT_` only when continuing is pointless or dangerous, e.g. before dereferencing a pointer that may be null.
- `TEST(SuiteName, TestName)` — both names valid identifiers, without underscores.
- A **fixture** (`TEST_F`, a class derived from `testing::Test`) gives every test a *fresh* object; state never carries over between tests.
- `RUN_ALL_TESTS()` returns 0 when everything passed; call it once and return its result.

▶ Check: L03-Q7

## Worked problems

### Worked problem 1 — Pair sum in a sorted array, and common elements of two sorted arrays

**Step 1 — Understand** (*Listen*). Input: a sorted `std::vector<int>` and a target. Output: one pair of values whose sum is the target, or "none". Clarifying questions: sorted ascending? (yes — this is the detail that matters [S005]); may the same element be used twice? (no — two different positions); any pair or all pairs? (any one); can values be negative? (yes, it does not hurt this method). Second part: given two sorted arrays of distinct values, **count** the values they share.

**Step 2 — Examples** (*Example*). Design example: `{1, 3, 4, 6, 8, 11}`, target 10 — six elements, answer in the middle, not a special case [S005]. Trace:

| lo | hi | a[lo] + a[hi] | move |
|---|---|---|---|
| 1 | 11 | 12 > 10 | `--hi` |
| 1 | 8 | 9 < 10 | `++lo` |
| 3 | 8 | 11 > 10 | `--hi` |
| 3 | 6 | 9 < 10 | `++lo` |
| 4 | 6 | 10 | found |

Common elements of that array and `{2, 3, 6, 9, 11, 13}`: 3, 6, 11 → count 3. Edge inputs for step 6: one element (no pair), a pair made of equal values (`{2, 2}`, target 4).

**Step 3 — Break down & design** (*Brute force → Optimize → Walk through*). Brute force: try every pair i < j, O(n²). Optimize with **BUD**: the bottleneck is the inner search for `target - a[i]`; a hash set of seen values removes it (O(n) time, O(n) space). That reaches the BCR — every element must be read, so O(n) — but ignores the **unused information** "sorted" [S005]. Two pointers use it and drop the extra space [S005, S033]. Walk-through: invariant "no pair outside `[lo, hi]` can be an answer"; each step moves exactly one pointer inward. For the common count: `i` in `a`, `j` in `b`; advance the one with the smaller value; on equality count and advance both — a merge-style scan [S005].

**Step 4 — Analyze.** Pair sum: brute force O(n²) time, O(1) space; hash set O(n) / O(n); two pointers O(n) time, O(1) space. Common elements with sizes n and m: brute O(n·m); binary search O(n log m); hash set O(n + m) time, O(m) space; two pointers O(n + m) time, O(1) space [S005].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <optional>
#include <utility>
#include <vector>

// Returns some pair (a[lo], a[hi]) with lo < hi and a[lo] + a[hi] == target; requires a sorted ascending.
std::optional<std::pair<int, int>> pair_with_sum(const std::vector<int>& a, int target) {
    if (a.size() < 2) return std::nullopt;            // edge case first: no pair possible
    std::size_t lo = 0;
    std::size_t hi = a.size() - 1;                    // safe: size() >= 2 here
    while (lo < hi) {
        const long long sum = static_cast<long long>(a[lo]) + a[hi];   // no int overflow
        if (sum == target) return std::pair{a[lo], a[hi]};
        if (sum < target) ++lo;                       // a[lo] is too small for every remaining partner
        else --hi;                                    // a[hi] is too big for every remaining partner
    }
    return std::nullopt;
}

// Counts values present in both sorted arrays of distinct values (merge-style scan).
std::size_t count_common(const std::vector<int>& a, const std::vector<int>& b) {
    std::size_t i = 0, j = 0, count = 0;
    while (i < a.size() && j < b.size()) {
        if (a[i] < b[j]) ++i;
        else if (a[i] > b[j]) ++j;
        else { ++count; ++i; ++j; }
    }
    return count;
}

void print_pair(const char* label, const std::optional<std::pair<int, int>>& p) {
    std::cout << label;
    if (p) std::cout << p->first << ' ' << p->second << '\n';
    else std::cout << "none\n";
}

int main() {
    const std::vector<int> a{1, 3, 4, 6, 8, 11};
    const std::vector<int> b{2, 3, 6, 9, 11, 13};
    print_pair("pair: ", pair_with_sum(a, 10));
    std::cout << "common: " << count_common(a, b) << '\n';
    // step 6: special cases
    print_pair("pair in {5}: ", pair_with_sum({5}, 10));
    print_pair("pair in {2 2} for 4: ", pair_with_sum({2, 2}, 4));
}
```
Output:
```
pair: 4 6
common: 3
pair in {5}: none
pair in {2 2} for 4: 2 2
```

**Step 6 — Test.** Conceptual: each branch moves exactly one pointer, so the loop ends after at most n − 1 iterations. Weird-looking code: `a.size() - 1` — on an empty vector that is a huge `size_t`, which is why the `size() < 2` guard comes first [S005]. Hot spots: the loop condition `lo < hi` (not `<=`, which would pair an element with itself) and `int + int` overflow, avoided by summing in `long long`. Small/special cases: `{5}` → none; `{2, 2}` → the two equal values at different positions are a valid pair. Refactor note: `count_common` is a reusable merge loop — the same skeleton merges two sorted arrays [S001].

### Worked problem 2 — Longest substring without repeating characters

**Step 1 — Understand.** Input: a string (bytes; any of the 256 `char` values). Output: the length of the longest contiguous substring with no repeated character. Questions: substring (contiguous) or subsequence? (contiguous); case-sensitive? (yes); empty string? (answer 0).

**Step 2 — Examples.** Design example `"interview"`: scanning by hand, the window grows to `interv`; the second `i` forces the left edge past the first `i`, giving `ntervi` (6); the second `e` moves the left edge past the first `e`, giving `rvie`, then `rview` (5). Answer 6. Edge inputs for step 6: `"aaaa"`, `""`, and `"abba"` (a repeat whose last occurrence is *left of* the current window).

**Step 3 — Break down & design.** Brute force: check every substring for duplicates — O(n²) substrings × O(n) check = O(n³). Optimize (DIY: what did your hand do? it kept a window and jumped the left edge) → a **variable sliding window** [S033, S005]: extend `r`; if `s[r]` was last seen at position p inside the window, move `l` to p + 1. Store "last seen" in `std::array<int, 256>` (space-for-time). Invariant: `[l, r]` has no repeats. Hot spot spotted during walk-through: the left edge must never move **backwards** — `l = max(l, last[c] + 1)`.

**Step 4 — Analyze.** Brute force O(n³) time (O(n²) with an incremental check), O(alphabet) space. Window: `r` moves n times and `l` only forwards, so O(n) time; O(alphabet) = O(256) space, i.e. constant for bytes [S033].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <iostream>
#include <string_view>

int longest_unique(std::string_view s) {
    std::array<int, 256> last{};                       // last index where each byte was seen
    last.fill(-1);
    int best = 0;
    int l = 0;                                         // window is [l, r]
    for (int r = 0; r < static_cast<int>(s.size()); ++r) {
        const auto c = static_cast<unsigned char>(s[static_cast<std::size_t>(r)]);  // no negative index
        l = std::max(l, last[c] + 1);                  // never move the left edge backwards
        last[c] = r;
        best = std::max(best, r - l + 1);
    }
    return best;
}

int main() {
    for (std::string_view s : {"interview", "aaaa", "", "abba"}) {
        std::cout << (s.empty() ? "<empty>" : s) << ' ' << longest_unique(s) << '\n';
    }
}
```
Output:
```
interview 6
aaaa 1
<empty> 0
abba 2
```

**Step 6 — Test.** Conceptual: after each iteration `[l, r]` holds no repeat, and `best` is the largest such window seen. Weird code: the `unsigned char` cast — a plain `char` can be negative, and `last[negative]` is out of bounds (a C habit worth keeping). Hot spot: `max(l, …)`. Small case `"abba"`: at the final `a`, `last['a'] + 1 = 1` but `l` is already 2; with the naive `l = last[c] + 1` the window would jump back to `bba` and report 3 — a wrong answer only a test with an *old* repeat exposes [S005]. Special cases: `""` (loop never runs → 0) and `"aaaa"` (window stays at length 1).

### Worked problem 3 — Shortest subarray with sum ≥ target, with a test driver

**Step 1 — Understand.** Input: an array of **positive** integers and a target > 0. Output: the length of the shortest contiguous subarray with sum ≥ target, or 0 if none exists. Ask: are all values positive? (yes — this is what makes a window valid, see *monotonicity*); what to return when no subarray qualifies? (0); what if target ≤ 0? (illegal input — return 0 and say so).

**Step 2 — Examples.** `{1, 4, 2, 2, 5, 1}`, target 8: grow to `1 4 2 2` (9, length 4); shrink to `4 2 2` (8, length 3); shrink → 4, too small; grow with 5 → `2 2 5` (9, length 3); and so on. Answer 3.

**Step 3 — Break down & design.** Brute force: every start, extend until the sum reaches the target, O(n²). Optimize: a **variable window** — extend `r`, and while the sum is ≥ target record the length and shrink from `l` [S033]. It is correct because all values are positive: shrinking can only lower the sum, growing only raise it (the monotonicity condition) [S033].

**Step 4 — Analyze.** Brute force O(n²) time, O(1) space; window O(n) time (each index enters and leaves once), O(1) space.

**Step 5 — Implement.** The function is short; the test driver is the point of this problem.
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <span>
#include <string_view>
#include <vector>

// Shortest length of a contiguous subarray with sum >= target; 0 if none. Requires positive values.
std::size_t shortest_at_least(std::span<const int> a, int target) {
    if (a.empty() || target <= 0) return 0;            // empty and illegal input first
    const std::size_t none = a.size() + 1;
    std::size_t best = none;
    std::size_t l = 0;
    long long sum = 0;
    for (std::size_t r = 0; r < a.size(); ++r) {
        sum += a[r];
        while (sum >= target) {                        // window [l, r] is valid: record, then shrink
            best = std::min(best, r - l + 1);
            sum -= a[l++];
        }
    }
    return best == none ? 0 : best;
}

void check(std::string_view name, std::size_t got, std::size_t want) {
    std::cout << (got == want ? "PASS " : "FAIL ") << name;
    if (got != want) std::cout << " (got " << got << ", want " << want << ')';
    std::cout << '\n';
}

int main() {
    const std::vector<int> typical{1, 4, 2, 2, 5, 1};
    const std::vector<int> empty{};
    const std::vector<int> single{9};
    const std::vector<int> none{1, 1};
    const std::vector<int> whole{2, 2, 2, 2};
    check("typical", shortest_at_least(typical, 8), 3);   // normal partition
    check("empty", shortest_at_least(empty, 8), 0);       // extreme: n = 0
    check("single", shortest_at_least(single, 8), 1);     // extreme: n = 1, one element reaches the target
    check("none", shortest_at_least(none, 5), 0);         // no window at all
    check("whole", shortest_at_least(whole, 8), 4);       // answer is the whole array (upper boundary)
}
```
Output:
```
PASS typical
PASS empty
PASS single
PASS none
PASS whole
```

**Step 6 — Test.** This is where the problem lives. Partition the input space by *what the answer looks like* [S049, S022]:

| Partition | Representative | Why |
|---|---|---|
| normal: answer strictly inside | `{1,4,2,2,5,1}`, 8 → 3 | the middle of the main partition [S049] |
| extreme: empty input | `{}` → 0 | CTCI's "extremes" group [S022] |
| single element reaching the target | `{9}`, 8 → 1 | smallest possible answer (lower boundary of "answer length") |
| no window exists | `{1,1}`, 5 → 0 | the "not found" partition |
| answer is the whole array | `{2,2,2,2}`, 8 → 4 | largest possible answer (upper boundary) |

Natural additions, two per boundary [S049]: a single element just *missing* the target (`{7}`, 8 → 0), and the whole array summing to exactly target − 1 (`{2,2,2,1}`, 8 → 0); an illegal target (`0` or negative) [S022]. Hot spots: `r - l + 1` (off by one), `a[l++]`, and the `none` sentinel. A GoogleTest version of the "empty" and "typical" cases is the fragment in *Test drivers in C++* above [S048].

## Common misconceptions
- **"Two pointers work on unsorted input."** The opposite-ends move rule relies on order; without it a move can discard the answer — sort first or use a hash set [S033].
- **"A sliding window works with negative numbers."** A variable window needs monotone validity; negatives break it, so use prefix sums + hash map [S033].
- **"A hash set is always the best answer."** It reaches the time BCR but costs O(n) space; when the input is sorted, two pointers give the same time in O(1) space [S005].
- **"Testing = a long list of cases."** Interviewers grade how you organise cases into categories [S022].
- **"Re-trace the big design example to test."** It is slow; use a conceptual read-through and small cases [S005].
- **"A boundary value is any value near the edge."** It must be the minimum or maximum of a real partition, with one value on each side of the boundary [S049].
- **"Use `ASSERT_*` everywhere."** Fatal assertions hide the failures after them; prefer `EXPECT_*` [S048].
- **"Patch the first symptom."** Find the root cause first [S005].

## Summary
- Opposite-end two pointers on sorted data: each move discards only impossible candidates, so the scan is O(n) — plus O(n log n) if you must sort [S033].
- After reaching the time BCR, optimize space: the sorted two-pointer scan matches the hash set's O(n) time with O(1) space [S005].
- Fixed windows: add the entering element, remove the leaving one. Variable windows: extend right, shrink left — correct only when validity is monotone (e.g. non-negative values) [S033].
- Test in CTCI's order (conceptual → weird code → hot spots → small → special), group cases into normal / extreme / illegal / strange, and fix root causes [S005, S022].
- Partitions plus two values per boundary give a short, complete test list; write it as a `check()` driver here and as GoogleTest `EXPECT_EQ` cases in a project [S049, S048].

## Practice problems
1. *Steady temperatures.* Given daily temperatures sorted ascending and a band width w, find the longest stretch of consecutive entries whose max − min ≤ w. Hint: variable window — on sorted data max − min is just `a[r] - a[l]`.
2. *Cheap pairs.* Count the pairs i < j in a sorted array with `a[i] + a[j] < target` in O(n). Hint: opposite-end two pointers; when the sum is small, every partner between `lo` and `hi` works too (see L03-Q4).
3. *Clamp tests.* Write six boundary-value tests for `int clamp_percent(int v)`, which maps any int into [0, 100]. Hint: three partitions, two boundaries, two values per boundary (see L03-Q7).

## Check questions

### L03-Q1
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: In the opposite-ends pair-sum scan on a sorted array, `a[lo] + a[hi]` is smaller than the target. Why is `++lo` safe — why can no answer use `a[lo]`?
- options: A) Every remaining partner of `a[lo]` is at most `a[hi]`, so every sum with `a[lo]` is at most the current one, which is already too small B) Because the array contains no duplicates C) Because moving `hi` instead would make the loop quadratic D) It is not safe; the scan can miss pairs and is only a heuristic
- answer: A
- grading: 1 = A. Sortedness makes the sum monotone in each pointer, so the move discards only impossible candidates [S033]. B is irrelevant (duplicates are fine); D is the "two pointers are a heuristic" misconception.

### L03-Q2
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: The variable sliding window "extend right; while the total exceeds t, shrink from the left" correctly finds the longest subarray with total ≤ t even when the array contains negative numbers.
- answer: False
- grading: 1 = False, with or without a reason. With negatives, adding an element can lower the total, so validity is no longer monotone and shrinking can discard the answer (our note in [S033]); use prefix sums + a hash map or another method.

### L03-Q3
- subtopic: ST04
- type: short
- difficulty: 2
- question: In Worked problem 2, suppose the line `l = std::max(l, last[c] + 1);` is replaced by `if (last[c] >= 0) l = last[c] + 1;`. What does `longest_unique("abba")` return then? (a number)
- answer: 3
- accept: 3
- hint: Trace the last character: where was the previous `a`, and where is `l` at that moment?
- grading: 1 = 3. At the final `a`, `last['a'] = 0` so `l` jumps back from 2 to 1 and the window `bba` (length 3) is counted although it repeats `b` — the left edge moved backwards [S033, S005]. 0 = 2 (that is the correct program's answer).

### L03-Q4
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `count_pairs_below(const std::vector<int>& a, int target)` that counts the pairs i < j of a **sorted** array with `a[i] + a[j] < target` in **O(n)** time and O(1) extra space (opposite-end two pointers: when `a[lo] + a[hi]` is small enough, what can you say about every partner between `lo` and `hi`?). `main` prints one labelled line per test, as in the expected output.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  long long count_pairs_below(const std::vector<int>& a, int target) {
      // TODO: two pointers, O(n)
      return 0;
  }

  int main() {
      std::cout << "typical " << count_pairs_below({1, 2, 3, 5, 8, 13}, 10) << '\n';
      std::cout << "empty " << count_pairs_below({}, 10) << '\n';
      std::cout << "single " << count_pairs_below({4}, 10) << '\n';
      std::cout << "all " << count_pairs_below({1, 1, 1}, 3) << '\n';
      std::cout << "equal-not-less " << count_pairs_below({5, 6}, 11) << '\n';
  }
  ```
- expected:
  ```
  typical 7
  empty 0
  single 0
  all 3
  equal-not-less 0
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  long long count_pairs_below(const std::vector<int>& a, int target) {
      if (a.size() < 2) return 0;
      std::size_t lo = 0;
      std::size_t hi = a.size() - 1;
      long long count = 0;
      while (lo < hi) {
          if (static_cast<long long>(a[lo]) + a[hi] < target) {
              count += static_cast<long long>(hi - lo);   // a[lo] pairs with every index in (lo, hi]
              ++lo;
          } else {
              --hi;                                       // a[hi] is too big for every remaining partner
          }
      }
      return count;
  }

  int main() {
      std::cout << "typical " << count_pairs_below({1, 2, 3, 5, 8, 13}, 10) << '\n';
      std::cout << "empty " << count_pairs_below({}, 10) << '\n';
      std::cout << "single " << count_pairs_below({4}, 10) << '\n';
      std::cout << "all " << count_pairs_below({1, 1, 1}, 3) << '\n';
      std::cout << "equal-not-less " << count_pairs_below({5, 6}, 11) << '\n';
  }
  ```
- answer: If `a[lo] + a[hi] < target`, then `a[lo] + a[k] < target` for every k in (lo, hi] because `a[k] ≤ a[hi]`; add `hi - lo` at once and advance `lo`. Otherwise `a[hi]` is too big for every remaining `lo`, so `--hi`. Each step moves one pointer: O(n) time, O(1) space [S033].
- grading: 1 = compiles, output matches, O(n) two-pointer count (no nested loop), guard for size < 2; 0.5 = correct output with an O(n²) double loop or O(n log n) binary search; 0 = wrong output or doesn't compile.

### L03-Q5
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: A shop gives free shipping for orders of **100 or more** whole euros; below that shipping is charged. Which pair of order totals tests the boundary between the two partitions, as boundary-value analysis prescribes?
- options: A) 98 and 102 B) 99 and 100 C) 100 and 100.5 D) 0 and 100
- answer: B
- grading: 1 = B. One value on each side of the boundary with the smallest step of the type (1 euro): 99 is the maximum of "charged", 100 the minimum of "free" [S049]. A is "near the edge" but not the boundary members; C uses a value the type cannot hold; D mixes another boundary in.

### L03-Q6
- subtopic: ST05
- type: explain
- difficulty: 2
- question: A candidate tests `longest_unique` (Worked problem 2) by running `"interview"` again plus `"algorithm"`, `"datastructure"` and `"programming"`, all pass, and declares it done. Using CTCI's test order and equivalence partitions, explain what is wrong with this test plan and give a better list of at least five cases, naming the partition or boundary each one covers.
- answer: Re-running the big design example is slow and mostly re-confirms what was designed; all four inputs are from the same "long normal word" partition, so they add little [S005, S049]. Better: first a conceptual read-through and the hot spots (`max(l, …)`, the `unsigned char` cast) [S005]; then small/special cases by partition [S022, S049]: `""` (empty → 0); `"a"` (single → 1); `"aaaa"` (all equal → 1); `"abcd"` (all distinct → whole string, 4); `"abba"` (repeat whose previous position is left of the window → 2); a repeat at the very end, e.g. `"abca"` (→ 3); optionally a byte ≥ 128 to test the cast (strange input).
- grading: 1 = names the problem (same partition / re-tracing the design example) AND ≥ 5 cases covering empty, single, all-equal, all-distinct and an old-repeat case like "abba"; 0.5 = good list without the critique, or critique with < 5 or unorganised cases; 0 = only more long words.

### L03-Q7
- subtopic: ST05
- type: exercise
- difficulty: 3
- language: cpp
- question: `clamp_percent(int v)` must return 0 for v < 0, 100 for v > 100, and v otherwise. Implement it and write a `check(name, got, want)` driver with **at least six** tests chosen by boundary-value analysis (two values per boundary, one value from the middle of the valid partition, and the extremes of `int`). Print one `PASS`/`FAIL` line per test and put a comment next to each test naming its partition or boundary. (No fixed output — the test choice is graded.)
- starter:
  ```cpp
  #include <climits>
  #include <iostream>
  #include <string_view>

  int clamp_percent(int v) {
      // TODO
      return v;
  }

  void check(std::string_view name, int got, int want) {
      // TODO: print PASS/FAIL name
  }

  int main() {
      // TODO: at least six boundary-value tests
  }
  ```
- solution:
  ```cpp
  #include <climits>
  #include <iostream>
  #include <string_view>

  int clamp_percent(int v) {
      if (v < 0) return 0;
      if (v > 100) return 100;
      return v;
  }

  void check(std::string_view name, int got, int want) {
      std::cout << (got == want ? "PASS " : "FAIL ") << name;
      if (got != want) std::cout << " (got " << got << ", want " << want << ')';
      std::cout << '\n';
  }

  int main() {
      check("-1 below lower boundary", clamp_percent(-1), 0);      // max of the "too low" partition
      check("0 lower boundary", clamp_percent(0), 0);               // min of the valid partition
      check("50 middle", clamp_percent(50), 50);                    // middle of the valid partition
      check("100 upper boundary", clamp_percent(100), 100);         // max of the valid partition
      check("101 above upper boundary", clamp_percent(101), 100);   // min of the "too high" partition
      check("INT_MIN", clamp_percent(INT_MIN), 0);                  // extreme of the type
      check("INT_MAX", clamp_percent(INT_MAX), 100);                // extreme of the type
  }
  ```
- answer: Three partitions (v < 0, 0 ≤ v ≤ 100, v > 100) and two boundaries; test −1 and 0, 100 and 101 (two per boundary, step 1), a middle value such as 50, and `INT_MIN`/`INT_MAX` as type extremes [S049, S022]. A `check` helper reports every failure instead of stopping at the first one.
- grading: 1 = correct clamp, compiles, ≥ 6 tests including −1, 0, 100, 101, a middle value and at least one `int` extreme, each commented with its partition; 0.5 = correct clamp but tests miss one side of a boundary or are uncommented; 0 = clamp wrong or doesn't compile.
