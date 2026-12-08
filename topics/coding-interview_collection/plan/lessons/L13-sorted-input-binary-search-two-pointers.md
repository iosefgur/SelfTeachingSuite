---
id: L13
title: "Sorted input & monotone predicates"
subtopics: [ST21]
minutes: 60
prerequisites: [L03, L08, L11]
---
> **Method card (see L01).** 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze (Big O, BCR) · 5 Implement (*Implement*) · 6 Test (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card (see L11).** signals → candidate methods → rejected alternative → algorithm → complexity → tests.

**Principle P2** [S059]: when the input is sorted, or a yes/no question is monotone in a number ("is capacity X enough?"), think of binary search (O(log n) per query) or two pointers (O(n)). Recap: L08 *Binary search variants* (first/last occurrence, `lower_bound`, rotated arrays) and L03 *Two pointers*. Today: the predicate view that makes binary search work on *answers*, and how to choose between two pointers, binary search and hashing.

## Objectives
By the end you can:
1. **Write** binary search in predicate form with the invariants f(l) = 0, f(r) = 1 and a safe midpoint.
2. **Recognise** "minimum X such that …" / "maximise the minimum" and **apply** binary search on the answer with a linear feasibility check; **state** the cost as (log range) × (check).
3. **Choose** between two pointers, per-element binary search and a hash map for pair problems, and **justify** it with order, indices and the number of queries.
4. **Explain** three limits of the "sorted ⇒ binary search / two pointers" rule.

## Theory

### The predicate view
Think of a yes/no function f over positions 0…n−1 that looks like `0 0 … 0 1 1 … 1`. Binary search finds the first 1 [S051]:
- keep two **sentinels** that are never evaluated: l = −1 (treated as 0) and r = n (treated as 1);
- loop while r − l > 1: m = l + (r − l)/2; if f(m) then r = m else l = m;
- **invariants:** f(l) = 0 and f(r) = 1 at all times, so at the end r is the first 1 (r = n means "none") [S051].

The midpoint `l + (r − l) / 2` (or C++20 `std::midpoint`) avoids the overflow of `(l + r) / 2` [S051]. The library versions are predicates in disguise: `lower_bound(k)` = first element with "a[i] ≥ k", `upper_bound(k)` = first with "a[i] > k", `equal_range` = both [S051]. Their precondition is that the range is **partitioned** by the predicate — normally, sorted [S051].

▶ Check: see L13-Q2 and L13-Q5.

### Binary search on the answer
Many optimisation questions hide a monotone predicate: "can it be done with capacity C?" — if C works, every larger C works too. Then search C over a range [lo, hi] and test each probe with a fast **feasibility check**, usually a greedy pass in O(n) [S051]. Cost = (number of probes) × (cost of the check) = O(log(hi − lo) · n) [S051].

The **monotonicity argument** must be written out, because it is what makes the search valid: "a schedule that fits in limit C also fits in any limit C′ > C, since no day's load changes". Signals: "minimum X such that …", "maximise the minimum …", "minimise the maximum …" with a check you can do greedily (ours, from [S051]).

▶ Check: see L13-Q4.

### Two pointers or binary search?
For pair or closest-pair questions on sorted data there are three standard methods:

| Method | Cost | Best when |
|---|---|---|
| two pointers (opposite ends or merge-style) | O(n + m) | one pass answers the whole question [S033] |
| one binary search per element / per query | O(n log m) or O(q log n) | many **independent** queries on fixed sorted data [S051] |
| hash set/map | O(n) expected | input **unsorted**, positions needed, equality only [S021, S039] |

Two pointers are linear because a monotone property lets each move discard candidates safely, and each pointer moves at most n times [S033]. Binary search is O(log n) per query and needs no state between queries [S051].

▶ Check: see L13-Q1.

### Limits
- **Indices:** sorting first loses original positions; "return indices" needs (value, index) pairs or a hash map (ours, derived from [S051]).
- **Output size:** if all pairs must be *listed*, the output can be Θ(n²) and dominates any search (ours, derived from [S051]).
- **Non-monotone checks:** if feasibility can flip from yes back to no, binary search on the answer silently returns garbage (ours, derived from [S051]).
- **Unsorted but searchable:** a peak (an element larger than its neighbours) can be found by binary search in an unsorted array (ours, derived from [S051]).
- **Precondition:** `std::lower_bound` on a range that is not partitioned violates its precondition — undefined behaviour, not "some position" [S051].
- **Two pointers on unsorted data** work only when a monotone invariant exists (e.g. the shrinking range of the container-with-water pattern) [S033].

▶ Check: see L13-Q3.

## Worked examples

### Worked problem 1 — Smallest daily page limit
**Step 1 — Understand.** Documents with page counts `{4, 8, 3, 6, 5, 2, 7}` must be printed **in this order** within D = 3 days; a document is never split across days. Find the smallest daily page limit C that makes this possible. Clarifying questions: can a day be empty (yes)? Is D ≥ 1 (yes)? Are page counts positive (yes)? **Signals:** "smallest C such that …" and a yes/no question ("does C suffice?") that only gets easier as C grows → binary search on the answer (P2) [S051, S059].

**Step 2 — Examples.** C = 13: days {4, 8} = 12, {3, 6} = 9, {5, 2} = 7, {7} → 4 days, infeasible. C = 14: {4, 8} = 12, {3, 6, 5} = 14, {2, 7} = 9 → 3 days, feasible. So the answer is 14. Edge inputs: D = 1 (answer = total), D ≥ number of documents (answer = largest document).

**Step 3 — Break down & design.**
- *Signals:* "smallest limit", fixed order, "no split", D days.
- *Candidates:* (a) linear scan C = max, max+1, … until feasible — O(n · (sum − max)); (b) binary search on C in [max, sum] with a greedy day count (P2) [S051]; (c) DP over (document, day) — O(n² · D) (P7).
- *Rejected:* (a) — for page counts up to 10⁹ the range is astronomically long; (c) works but is slower than (b) and unnecessary because the greedy check is exact. Greedy is safe here: putting a document on the current day whenever it fits never makes later days worse.
- *Monotonicity:* if limit C fits in D days, any C′ > C fits with the same split.
- **Predicate form:** l = max − 1 (infeasible: the largest document does not fit), r = sum (feasible: everything in one day); loop while r − l > 1.
- **BCR:** O(n) to read the documents; we reach O(n log sum).

**Step 4 — Analyze.** n documents, S = total pages. Linear scan: O(n · S) time. Binary search: O(n · log S) time, O(1) extra space.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cassert>
#include <iostream>
#include <numeric>
#include <vector>

// Greedy check: fill each day as much as possible.
bool feasible(const std::vector<long long>& pages, int days, long long cap) {
    int used = 1;
    long long today = 0;
    for (long long p : pages) {
        if (p > cap) return false;
        if (today + p > cap) { ++used; today = 0; }
        today += p;
    }
    return used <= days;
}

long long min_capacity(const std::vector<long long>& pages, int days) {
    long long l = std::ranges::max(pages) - 1;                 // f(l) = 0
    long long r = std::accumulate(pages.begin(), pages.end(), 0LL);   // f(r) = 1
    while (r - l > 1) {
        const long long m = l + (r - l) / 2;
        if (feasible(pages, days, m)) r = m; else l = m;
    }
    return r;
}

long long linear_scan(const std::vector<long long>& pages, int days) {   // rejected: O(n * S)
    long long c = std::ranges::max(pages);
    while (!feasible(pages, days, c)) ++c;
    return c;
}

int main() {
    const std::vector<long long> pages{4, 8, 3, 6, 5, 2, 7};
    std::cout << "feasible(13): " << feasible(pages, 3, 13) << '\n'
              << "feasible(14): " << feasible(pages, 3, 14) << '\n'
              << "min capacity: " << min_capacity(pages, 3) << '\n';

    assert(linear_scan(pages, 3) == 14);
    assert(min_capacity(pages, 1) == 35);                      // one day: everything
    assert(min_capacity(pages, 7) == 8 && min_capacity(pages, 10) == 8);
    assert(min_capacity({5}, 1) == 5);
}
```
Output:
```text
feasible(13): 0
feasible(14): 1
min capacity: 14
```

**Step 6 — Test.** *Conceptual:* the invariants hold at the start (max − 1 cannot work, sum always works) and after every step. *Weird code:* `l` starts *below* the range on purpose; it is never evaluated. *Hot spots:* `today + p > cap` (strict), `used` starts at 1, and `long long` totals. *Small/special:* D = 1 → 35; D ≥ n → 8; one document; the rejected linear scan agrees on the sample.

### Worked problem 2 — Closest pair sum from two sorted arrays
**Step 1 — Understand.** Sorted A = `{1, 4, 6, 10}` and sorted B = `{2, 5, 9, 13}`. For a target t, pick one value from each array so that the sum is as close to t as possible; print the pair and the difference. Targets 12 and 22. Clarifying questions: can an array be empty (then no answer)? Ties (choose any — our targets have unique optima)? **Signals:** two **sorted** inputs, a pair, "closest" → two pointers or binary search (P2) [S033, S051].

**Step 2 — Examples.** t = 12: 10 + 2 = 12, difference 0. t = 22: 10 + 13 = 23, difference 1 (no pair sums to 21 or 22). Edge inputs: one-element arrays, a target below every sum, a target above every sum.

**Step 3 — Break down & design.**
- *Candidates:* brute force over all n · m pairs; (a) for each a in A, `lower_bound(t − a)` in B and check that position and its left neighbour — O(n log m) [S051]; (b) two pointers, i from the start of A and j from the end of B: if the sum is too small move i right, if too big move j left — O(n + m) [S033].
- *Rejected:* a hash set of B — it answers "is t − a present?" exactly but cannot find the *closest* value; closeness needs order [S039].
- *Choice:* one question over the whole data → (b). With 10⁵ separate targets on fixed arrays, both cost about the same per target; with one huge B and a tiny A, (a) wins: n log m < n + m.
- *Invariant of (b):* moving i right discards pairs (A[i], B[k]) for k < j, which are all even smaller; moving j left discards pairs that are all even larger [S033].
- **BCR:** O(n + m) for one target if every value must be looked at.

**Step 4 — Analyze.** n = |A|, m = |B|. Brute O(n · m); binary search O(n log m); two pointers O(n + m) time, O(1) space.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cassert>
#include <cstddef>
#include <iostream>
#include <vector>

struct Best { int a; int b; long long diff; };

long long absdiff(long long x, long long y) { return x > y ? x - y : y - x; }

Best two_pointers(const std::vector<int>& A, const std::vector<int>& B, int t) {
    Best best{A[0], B[0], absdiff(static_cast<long long>(A[0]) + B[0], t)};
    std::size_t i = 0, j = B.size();                  // j is one past the current B index
    while (i < A.size() && j > 0) {
        const long long s = static_cast<long long>(A[i]) + B[j - 1];
        if (absdiff(s, t) < best.diff) best = {A[i], B[j - 1], absdiff(s, t)};
        if (s < t) ++i;
        else if (s > t) --j;
        else break;                                    // exact hit
    }
    return best;
}

Best per_element_search(const std::vector<int>& A, const std::vector<int>& B, int t) {
    Best best{A[0], B[0], absdiff(static_cast<long long>(A[0]) + B[0], t)};
    for (int a : A) {
        const auto it = std::ranges::lower_bound(B, t - a);
        for (auto c : {it, it == B.begin() ? B.end() : it - 1}) {   // candidate and left neighbour
            if (c == B.end()) continue;
            const long long d = absdiff(static_cast<long long>(a) + *c, t);
            if (d < best.diff) best = {a, *c, d};
        }
    }
    return best;
}

int main() {
    const std::vector<int> A{1, 4, 6, 10}, B{2, 5, 9, 13};
    for (int t : {12, 22}) {
        const Best p = two_pointers(A, B, t);
        std::cout << "target " << t << ": " << p.a << " + " << p.b << " (diff " << p.diff << ")\n";
        const Best q = per_element_search(A, B, t);
        assert(q.diff == p.diff);                       // both candidates agree
    }
    assert(two_pointers({5}, {5}, 0).diff == 10);
    assert(two_pointers(A, B, 100).diff == 77 && per_element_search(A, B, -5).diff == 8);
}
```
Output:
```text
target 12: 10 + 2 (diff 0)
target 22: 10 + 13 (diff 1)
```

**Step 6 — Test.** *Conceptual:* every pointer move discards only pairs that cannot beat the current best direction. *Weird code:* `j` is "one past" the B index so the loop can stop at `j > 0` without an unsigned underflow [S005]. *Hot spots:* sums in `long long`; the left neighbour in the binary-search version (`lower_bound` alone misses the closest value below). *Small/special:* one-element arrays, targets below and above every sum; the two candidates agree on all tests.

### Worked problem 3 — Peak without sortedness (the limit)
**Step 1 — Understand.** Given an array with no two equal neighbours, return an index i whose value is greater than its neighbours (outside the array counts as −∞). Arrays `{1, 3, 8, 12, 9, 4, 2}` and `{5, 4, 3}`. **Signals:** nothing is sorted, but "find *a* position with a local property" in better than linear time — the limit of "binary search needs sorted input" [S051].

**Step 2 — Examples.** `{1, 3, 8, 12, 9, 4, 2}` rises to 12 at index 3, then falls → 3. `{5, 4, 3}` falls from the start → 0. Edge inputs: one element (index 0), strictly increasing (last index).

**Step 3 — Break down & design.**
- *Candidates:* linear scan for the first i with a[i] > a[i+1] — O(n); binary search on the predicate f(i) = "a[i] > a[i+1]" with f(n−1) = 1 by definition (P2) [S051].
- *Rejected:* `std::lower_bound` or "sort first" — the array is not sorted, so `lower_bound`'s precondition is broken, and sorting destroys positions [S051].
- *Why it still works:* f is not monotone over the whole array, but the search only needs the invariant f(l) = 0 (a[l] < a[l+1], we are on a rise) and f(r) = 1 (a[r] > a[r+1], we are on a fall). When r = l + 1, a[r] rose from a[l] and falls to a[r+1] → a peak. Sentinels: l = −1, r = n − 1.
- **BCR:** O(log n) is achievable because each probe halves the range.

**Step 4 — Analyze.** n elements. Linear scan O(n); binary search O(log n) time, O(1) space.

**Step 5 — Implement.**
```cpp
#include <cassert>
#include <cstddef>
#include <iostream>
#include <vector>

// Index of a peak; neighbours are distinct; a non-empty.
std::ptrdiff_t peak(const std::vector<int>& a) {
    const auto n = static_cast<std::ptrdiff_t>(a.size());
    std::ptrdiff_t l = -1, r = n - 1;                  // f(l) = 0 (rise), f(r) = 1 (fall or end)
    while (r - l > 1) {
        const std::ptrdiff_t m = l + (r - l) / 2;      // l < m < r <= n - 1, so a[m + 1] exists
        if (a[static_cast<std::size_t>(m)] > a[static_cast<std::size_t>(m + 1)]) r = m; else l = m;
    }
    return r;
}

std::ptrdiff_t peak_linear(const std::vector<int>& a) {   // the O(n) candidate
    std::size_t i = 0;
    while (i + 1 < a.size() && a[i] < a[i + 1]) ++i;
    return static_cast<std::ptrdiff_t>(i);
}

int main() {
    for (const std::vector<int>& a : {std::vector<int>{1, 3, 8, 12, 9, 4, 2}, std::vector<int>{5, 4, 3}}) {
        const std::ptrdiff_t i = peak(a);
        std::cout << "peak index " << i << " (" << a[static_cast<std::size_t>(i)] << ")\n";
        assert(i == peak_linear(a));                    // unique peak here, so both agree
    }
    assert(peak({7}) == 0);
    assert(peak({1, 2, 3, 4}) == 3);
    const std::vector<int> two_peaks{1, 5, 2, 6, 3};    // either 1 or 3 is valid
    const std::ptrdiff_t p = peak(two_peaks);
    assert(p == 1 || p == 3);
}
```
Output:
```text
peak index 3 (12)
peak index 0 (5)
```

**Step 6 — Test.** *Conceptual:* the invariant pair (rise at l, fall at r) survives every step, and r = l + 1 is a peak. *Weird code:* signed `std::ptrdiff_t` indices so l = −1 is representable. *Hot spots:* m < r ≤ n − 1 guarantees `a[m + 1]` exists. *Small/special:* one element, strictly increasing, and an array with two peaks (any one is accepted — the search is not "the" peak).

## Common misconceptions
- **"`(l + r) / 2` is always safe."** It can overflow; use `l + (r − l) / 2` or `std::midpoint` [S051].
- **"`lower_bound` works on any range."** The range must be partitioned (sorted); otherwise it is undefined behaviour [S051].
- **"Binary search needs a sorted array."** It needs a predicate with the 0…0 1…1 shape — or, as with peaks, an invariant that survives halving [S051].
- **"On sorted input always binary search."** A single pair question is two pointers in O(n) [S033].
- **"Sort first, then return the original indices."** Sorting loses positions unless you carry them [S051].

## Summary
- Predicate form: sentinels l = −1, r = n; loop while r − l > 1; invariants f(l) = 0, f(r) = 1; safe midpoint [S051].
- Binary search on the answer: monotone feasibility + greedy check; cost = log(range) × check [S051].
- Pairs on sorted data: two pointers O(n + m) for one question; per-query binary search for many independent queries; hash map when unsorted or indices matter [S033, S051, S039].
- `lower_bound`/`upper_bound`/`equal_range` require a partitioned range [S051].
- Limits: lost indices, output size, non-monotone checks, unsorted-but-searchable peaks [S051, S033].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| Sorted input; "minimum X such that"; "maximise the minimum"; a yes/no check monotone in a number [S051, S059] | predicate binary search, binary search on the answer + greedy check, two pointers, `lower_bound`/`equal_range` [S051, S033] | O(log n) per query; O(n log range) on the answer; O(n) two pointers | original indices needed; check not monotone; output lists all pairs | hash map or (value, index) pairs; DP/other search; output-sized enumeration [S051, S039] |

## Practice problems
1. **Reading speed.** n chapters with page counts must be read in order within H hours; find the minimum pages per hour (a chapter may take several hours, partial hours are rounded up). *Hint:* P2 — binary search on the speed, O(n) check.
2. **Price band.** A sorted list of 10⁶ prices and 10⁵ queries "how many prices lie in [lo, hi]?". *Hint:* P2 — `upper_bound(hi) − lower_bound(lo)` per query.
3. **Threshold day.** A sensor's daily readings never decrease; the log is too large to scan. Find the first day the reading exceeds a threshold. *Hint:* P2 — predicate binary search with sentinels.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [704 Binary Search](https://leetcode.com/problems/binary-search/)
- [35 Search Insert Position](https://leetcode.com/problems/search-insert-position/)
- [34 Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/)
- [33 Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/)
- [153 Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/)
- [162 Find Peak Element](https://leetcode.com/problems/find-peak-element/) — unsorted, still binary search
- [167 Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/)
- [1011 Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)
- [410 Split Array Largest Sum](https://leetcode.com/problems/split-array-largest-sum/)

## Check questions

### L13-Q1
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: **Which technique?** A bakery has n ≤ 2·10⁵ orders in a fixed sequence, each taking tᵢ ≤ 10⁴ minutes, and k ovens. Each oven bakes one consecutive block of orders. Minimise the working time of the busiest oven. Which method set fits best?
- options: A) sort the orders by time and deal them out round-robin B) a table over (orders done, ovens used) filled by trying every block end C) guess a time limit, count the ovens a greedy left-to-right fill needs, and halve the range of limits each time D) a min-ordered container of oven loads, always giving the next order to the least-loaded oven
- answer: C
- grading: 1 = C. "Minimise the maximum" with a check that is monotone in the limit (a limit that works keeps working when raised) → binary search on the answer with an O(n) greedy check: O(n log Σt) [S051]. A breaks the fixed order. B is a correct DP but O(n² · k) — far too slow for n = 2·10⁵ [S056]. D ignores the "consecutive block" constraint.

### L13-Q2
- subtopic: ST21
- type: short
- difficulty: 2
- question: Sorted a = {5, 12, 19, 30, 30, 41, 57, 60} (n = 8). Predicate f(i) = "a[i] ≥ 30". Run the predicate-form search with l = −1, r = 8, loop while r − l > 1, m = l + (r − l) / 2 (integer division truncating toward zero), "if f(m) then r = m else l = m". List the probed indices m in order, separated by commas.
- answer: 3, 1, 2 — (l, r) = (−1, 8) → m = 3, f = 1, r = 3; (−1, 3) → m = 1, f = 0, l = 1; (1, 3) → m = 2, f = 0, l = 2; stop with r = 3, the first 30 [S051].
- accept: 3, 1, 2 | 3,1,2 | 3 1 2
- grading: 1 = 3, 1, 2; 0 = any other sequence (a closed-interval lo/hi template probes different indices — the question asks for the sentinel form).

### L13-Q3
- subtopic: ST21
- type: true-false
- difficulty: 1
- question: Calling `std::lower_bound` on an unsorted `std::vector<int>` is safe: it simply returns some position in the vector.
- answer: False
- grading: 1 = False. `lower_bound` requires the range to be partitioned with respect to the value (normally sorted); violating the precondition is undefined behaviour, so no result is promised [S051]. 0 = True.

### L13-Q4
- subtopic: ST21
- type: explain
- difficulty: 2
- question: In worked problem 1 the check was "all documents fit into D days with daily limit C". (a) Explain why this check is monotone in C. (b) A colleague wants to binary-search C with the check "the greedy fill uses **exactly** D days". Show with the documents `{4, 8, 3, 6, 5, 2, 7}` and D = 3 why that check breaks binary search.
- answer: (a) If a split into ≤ D days respects limit C, the very same split respects any C′ > C — no day's total changes — so once the check is true it stays true: the 0…0 1…1 shape binary search needs [S051]. (b) "Exactly D days" is not monotone: with the greedy fill, C = 13 uses 4 days (false), C = 14 uses 3 (true), but C = 35 uses 1 day (false again). The predicate is 0…0 1…1 0…0, so a probe that lands in the final zeros moves the search the wrong way and the result depends on the probe order [S051].
- grading: 1 = monotonicity argued with "same split still works" and a concrete non-monotone sequence (true then false again); 0.5 = (a) right but (b) only asserted without values, or vice versa; 0 = claims both checks are monotone.

### L13-Q5
- subtopic: ST21
- type: short
- difficulty: 2
- question: For the sorted a = {2, 4, 4, 4, 7, 9}, give the indices returned by `lower_bound(a, 4)` and `upper_bound(a, 4)` (0-based), written as "lower, upper".
- answer: 1, 4 — the first element ≥ 4 is at index 1; the first element > 4 is 7 at index 4; their difference 3 is the number of 4s [S051].
- accept: 1, 4 | 1,4 | 1 4 | (1, 4)
- grading: 1 = 1, 4; 0 = 1, 3 (the "last 4" confusion — upper_bound is one past the run) or anything else.

### L13-Q6
- subtopic: ST21
- type: exercise
- difficulty: 3
- language: cpp
- question: Given positive integers a and a budget T, find the **smallest** integer divisor d ≥ 1 such that Σ ceil(aᵢ / d) ≤ T, or print `impossible` if no d works (that happens when T < n). Required: **binary search on the answer** with an O(n) check, O(n log max(a)) time. Trying d = 1, 2, 3, … earns half credit. Use integer arithmetic only: ceil(x / d) = (x + d − 1) / d.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long smallest_divisor(const std::vector<long long>& a, long long t) {
      // TODO: return -1 if impossible; otherwise binary search d in [1, max(a)]
      (void)a; (void)t;
      return -1;
  }

  int main() {
      const std::vector<long long> a{7, 15, 4, 22, 9};
      for (long long t : {12LL, 5LL, 57LL, 4LL}) {
          const long long d = smallest_divisor(a, t);
          std::cout << "T=" << t << ": ";
          if (d < 0) std::cout << "impossible\n"; else std::cout << "d=" << d << '\n';
      }
  }
  ```
- expected:
  ```
  T=12: d=6
  T=5: d=22
  T=57: d=1
  T=4: impossible
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  long long cost(const std::vector<long long>& a, long long d) {
      long long s = 0;
      for (long long x : a) s += (x + d - 1) / d;           // ceil(x / d)
      return s;
  }

  long long smallest_divisor(const std::vector<long long>& a, long long t) {
      if (a.empty()) return 1;
      if (static_cast<long long>(a.size()) > t) return -1;  // even d = max gives n parts
      long long l = 0;                                      // f(0) treated as false (sentinel)
      long long r = std::ranges::max(a);                    // f(max) = n <= t: true
      while (r - l > 1) {
          const long long m = l + (r - l) / 2;
          if (cost(a, m) <= t) r = m; else l = m;
      }
      return r;
  }

  int main() {
      const std::vector<long long> a{7, 15, 4, 22, 9};
      for (long long t : {12LL, 5LL, 57LL, 4LL}) {
          const long long d = smallest_divisor(a, t);
          std::cout << "T=" << t << ": ";
          if (d < 0) std::cout << "impossible\n"; else std::cout << "d=" << d << '\n';
      }
  }
  ```
- answer: Σ ceil(aᵢ / d) never increases as d grows, so "cost(d) ≤ T" is 0…0 1…1 over d — binary search on the answer [S051]. Sentinels: l = 0 (never evaluated), r = max(a) (every term is 1, total n ≤ T). Each probe is an O(n) pass, so O(n log max(a)) time and O(1) space [S051]. With T < n even the largest useful d gives n > T → impossible. Checks: d = 6 gives 2+3+1+4+2 = 12 ≤ 12, d = 5 gives 13; T = 5 = n needs d = 22; T = 57 = Σa allows d = 1.
- grading: 1 = correct output with binary search on d and the impossible case; 0.5 = correct output by a linear scan over d, or binary search with floating-point ceil; 0 = wrong output (e.g. d = 0 evaluated → division by zero), or doesn't compile.
