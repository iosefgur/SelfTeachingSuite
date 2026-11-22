---
id: L08
title: "Sorting, searching & bits"
subtopics: [ST12, ST13, ST01]
minutes: 60
prerequisites: [L01, L02, L03]
---
> **Method card (see L01).** 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze (Big O, BCR) · 5 Implement (*Implement*) · 6 Test (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> Every worked problem below goes through all six steps.

## Objectives
By the end you can:
1. **Compare** sorting algorithms by best/average/worst time, memory and stability, and **pick** the right standard algorithm (`std::sort`, `std::stable_sort`, `std::partial_sort`, `std::nth_element`).
2. **Explain** why quicksort's behaviour on all-equal keys depends on the partition scheme, and when its stack is really O(log n).
3. **Write** binary-search variants (first/last occurrence, first element ≥ x, rotated array) without overflow or off-by-one errors, and **map** them to `lower_bound`/`upper_bound`/`equal_range`.
4. **Solve** interval problems: merge, maximum overlap by an event sweep, and the maximum set of non-overlapping intervals by earliest finish.
5. **Manipulate** bits with unsigned masks and C++20 `<bit>`, and **apply** `n & (n − 1)` and XOR tricks.

## Theory

### Sorting trade-offs
Interview sorting questions are rarely "implement merge sort". They are "notice which property of the data makes sorting cheap or unnecessary". CTCI's advice is to run through the list of algorithms against the data. Ages, for example, fall in a small range, so one bucket per year sorts them in O(n) [S021]. CTCI reviews five algorithms: bubble and selection (O(n²) time, O(1) space), merge sort (O(n log n) always, O(n) extra space), quicksort (O(n log n) on average, O(n²) worst), and radix sort (O(k·n) for k digit passes) [S021].

| Algorithm | Best | Average | Worst | Extra memory | Stable |
|---|---|---|---|---|---|
| Insertion | n | n² | n² | 1 | yes |
| Merge | n log n | n log n | n log n | n | yes |
| Heapsort | n log n | n log n | n log n | 1 | no |
| Quicksort | n log n | n log n | n² | log n (see next section) | no |
| Introsort | n log n | n log n | n log n | log n | no |

(Table from [S037].)

- **Stability** means equal keys keep their input order. It matters when you sort by several keys in turn: sort by name, then *stable*-sort by section, and the names stay ordered inside each section [S037].
- **Lower bound.** No comparison sort beats O(n log n) on average [S037, S021]. Radix and counting sort escape the bound because they never compare two elements [S021, S037].
- **Counting sort** for keys in [0, k]: build a histogram, take prefix sums to get each key's start position, then place the items while scanning the input **backwards**. The backward scan is what makes it stable. It runs in O(n + k) time and space, so it pays off only when k is not much larger than n [S037].
- **Heapsort** builds the heap bottom-up in **O(n)** (Floyd). Building it by inserting one item at a time costs O(n log n) [S037].
- **C++ mapping:** `std::sort` is introsort, O(n log n) worst case, and **not stable**. `std::stable_sort` is stable. `std::partial_sort` gives the top k in order. `std::nth_element` is selection in average O(n) [S021, S037]. Introsort is quicksort that switches to heapsort when the recursion gets too deep. GNU's and LLVM's C++ libraries both use it [S037].
- **Size hints are clues.** "A 20 GB file" signals an external sort: sort memory-sized chunks, then k-way merge them. "4 KB of memory for values up to 32 000" signals a bit vector [S021].

▶ Check: L08-Q1, L08-Q7

### Quicksort, honestly
**The conflict.** CTCI's Big O chapter lists quicksort's best case as O(N) when all elements are equal, and adds that this depends on the implementation [S004]. CTCI's sorting chapter lists its memory as O(log n) [S021]. Both statements hold only for some implementations [S037]:

| Partition scheme | All keys equal | Why |
|---|---|---|
| **Lomuto** (pivot = last element, one left-to-right scan) | **O(n²), the worst case** | every key is ≤ pivot, so each split is (n − 1, 0) [S037] |
| **Hoare** (scans from both ends, stops on equal keys) | O(n log n) | the scans meet in the middle, so splits are even [S037] |
| **Three-way** (Dutch national flag: < / = / >) | **O(n)** | the whole "=" block is finished after one pass [S037] |

So "best case O(N) for all-equal keys" is true only for a three-way partition. With the textbook Lomuto scheme, the same input is the *worst* case [S037].

**Memory.** Quicksort's extra memory is its recursion stack. If it recurses into both sides, a run of (n − 1, 0) splits nests n calls deep, which is O(n) stack. Recursing into the **smaller** side and looping on the larger side keeps the depth at O(log n) even in the worst case [S037]. The book's O(log n) assumes good pivots or this trick [S021, S037].

**Pivot choice.** A first- or last-element pivot is bad on already-sorted input. Use the middle element, a random pivot, or median-of-three [S037].

The program counts comparisons and the deepest recursion level on all-equal input. Doubling n multiplies Lomuto's comparisons by 4, which is the O(n²) signature. Hoare's roughly double (n log n), and three-way's exactly double (n). The "lomuto+small" line uses the same partition with smaller-side-first recursion: the time is still quadratic, but the stack depth stays at 1.

```cpp
#include <cstddef>
#include <iostream>
#include <utility>
#include <vector>

struct Stats {
    long long comparisons = 0;
    int max_depth = 0;
};

// Lomuto: pivot = a[hi]; every key <= pivot moves left. Range [lo, hi] inclusive.
std::size_t lomuto(std::vector<int>& a, std::size_t lo, std::size_t hi, Stats& s) {
    const int pivot = a[hi];
    std::size_t i = lo;
    for (std::size_t j = lo; j < hi; ++j) {
        ++s.comparisons;
        if (a[j] <= pivot) std::swap(a[i++], a[j]);
    }
    std::swap(a[i], a[hi]);
    return i;
}

void quick_lomuto(std::vector<int>& a, std::size_t lo, std::size_t hi, Stats& s, int depth) {
    if (depth > s.max_depth) s.max_depth = depth;
    if (lo >= hi) return;
    const std::size_t p = lomuto(a, lo, hi, s);
    if (p > lo) quick_lomuto(a, lo, p - 1, s, depth + 1);       // recurse on both sides
    if (p + 1 < hi) quick_lomuto(a, p + 1, hi, s, depth + 1);
}

// Same partition: recurse into the smaller side, loop on the larger one.
void quick_lomuto_small_first(std::vector<int>& a, std::size_t lo, std::size_t hi, Stats& s, int depth) {
    if (depth > s.max_depth) s.max_depth = depth;
    while (lo < hi) {
        const std::size_t p = lomuto(a, lo, hi, s);
        if (p - lo < hi - p) {
            if (p > lo) quick_lomuto_small_first(a, lo, p - 1, s, depth + 1);
            lo = p + 1;
        } else {
            if (p + 1 < hi) quick_lomuto_small_first(a, p + 1, hi, s, depth + 1);
            if (p == lo) break;
            hi = p - 1;
        }
    }
}

// Hoare: middle pivot, both scans stop on keys equal to the pivot.
void quick_hoare(std::vector<int>& a, long long lo, long long hi, Stats& s, int depth) {
    if (depth > s.max_depth) s.max_depth = depth;
    if (lo >= hi) return;
    auto at = [&a](long long k) -> int& { return a[static_cast<std::size_t>(k)]; };
    const int pivot = at(lo + (hi - lo) / 2);
    long long i = lo - 1, j = hi + 1;
    while (true) {
        do { ++i; ++s.comparisons; } while (at(i) < pivot);
        do { --j; ++s.comparisons; } while (at(j) > pivot);
        if (i >= j) break;
        std::swap(at(i), at(j));
    }
    quick_hoare(a, lo, j, s, depth + 1);
    quick_hoare(a, j + 1, hi, s, depth + 1);
}

// Three-way: [lo, lt) < pivot, [lt, gt] == pivot, (gt, hi] > pivot.
void quick_3way(std::vector<int>& a, long long lo, long long hi, Stats& s, int depth) {
    if (depth > s.max_depth) s.max_depth = depth;
    if (lo >= hi) return;
    auto at = [&a](long long k) -> int& { return a[static_cast<std::size_t>(k)]; };
    const int pivot = at(lo);
    long long lt = lo, i = lo, gt = hi;
    while (i <= gt) {
        ++s.comparisons;
        if (at(i) < pivot) std::swap(at(lt++), at(i++));
        else if (at(i) > pivot) std::swap(at(i), at(gt--));
        else ++i;
    }
    quick_3way(a, lo, lt - 1, s, depth + 1);
    quick_3way(a, gt + 1, hi, s, depth + 1);
}

int main() {
    for (const int n : {1000, 2000}) {
        const std::vector<int> equal(static_cast<std::size_t>(n), 7);   // all keys equal
        Stats l, ls, h, t;
        std::vector<int> a = equal;
        quick_lomuto(a, 0, a.size() - 1, l, 1);
        a = equal;
        quick_lomuto_small_first(a, 0, a.size() - 1, ls, 1);
        a = equal;
        quick_hoare(a, 0, n - 1, h, 1);
        a = equal;
        quick_3way(a, 0, n - 1, t, 1);
        std::cout << "n=" << n << '\n'
                  << "  lomuto       comparisons=" << l.comparisons << " depth=" << l.max_depth << '\n'
                  << "  lomuto+small comparisons=" << ls.comparisons << " depth=" << ls.max_depth << '\n'
                  << "  hoare        comparisons=" << h.comparisons << " depth=" << h.max_depth << '\n'
                  << "  three-way    comparisons=" << t.comparisons << " depth=" << t.max_depth << '\n';
    }
}
```
Output:
```text
n=1000
  lomuto       comparisons=499500 depth=1000
  lomuto+small comparisons=499500 depth=1
  hoare        comparisons=11862 depth=11
  three-way    comparisons=1000 depth=2
n=2000
  lomuto       comparisons=1999000 depth=2000
  lomuto+small comparisons=1999000 depth=1
  hoare        comparisons=25726 depth=12
  three-way    comparisons=2000 depth=2
```

▶ Check: L08-Q2

### Binary search variants
Binary search is simple in idea and error-prone at the boundaries: `low <= high`, `mid + 1` and `mid - 1` [S021]. Three habits keep it correct:

- **Compute the midpoint without overflow.** `(lo + hi) / 2` can overflow `int` on huge arrays. Use `lo + (hi - lo) / 2` or C++20 `std::midpoint` [S021].
- **Keep searching after a match** for "first" and "last" occurrence. Record the index, then continue left (or right). The standard library already has these variants for sorted ranges: `std::lower_bound` (first ≥ x), `std::upper_bound` (first > x), `std::equal_range` (both ends at once), and `std::binary_search` [S021].
- **Think beyond binary search** [S021]. Sometimes a hash table or a BST is the better search structure. Sometimes the value you binary-search for is the *answer* itself, as in practice problem (a).

In a **rotated sorted array**, at least one half of every split is in normal order. Check whether the target lies inside that ordered half to decide which way to go. With distinct values this is O(log n). With many duplicates, `a[lo] == a[mid]` tells you nothing, you may have to search both halves, and the search degrades to O(n) [S021].

▶ Check: L08-Q3

### Intervals
Two techniques cover most interval questions:

- **Event sweep** [S034]. Turn n intervals into 2n endpoint events tagged +1 (open) or −1 (close), sort them, and walk through them with a counter c of currently open intervals. It costs O(n log n), dominated by the sort [S034]. Changing what you track gives different answers. The union length adds each gap while c > 0 [S034]. *Our derivations from the same sweep* [S034]: the maximum overlap, or minimum number of meeting rooms, is the largest value c reaches; merged intervals end each time c drops back to 0.
- **Ties decide the answer.** At equal coordinates, the order of opens and closes changes the overlap count (not the union length). For half-open [a, b) intervals that may touch, process closes before opens. For closed [a, b] intervals, process opens first [S034].
- **Greedy by earliest finish** [S035]. To pick the largest set of pairwise non-overlapping intervals, sort by end, repeatedly take the interval that finishes first, and skip everything that overlaps it. It is optimal: every interval it skips contains the chosen finish time, so an optimal solution can contain at most one of them. It costs O(n log n) [S035]. Greedy by earliest *start* or by *shortest length* is **not** optimal [S035]. If the intervals have weights, greedy fails and you need DP over the intervals sorted by finish time [S035].

▶ Check: L08-Q4

### Bits for C programmers
This is review for a C developer. The interview value is in the mask recipes and the C/C++ traps that CTCI, a Java book, does not cover [S014].

- **Masks** [S014]: get bit i with `(x >> i) & 1u` (or `(x & (1u << i)) != 0`). Set it with `x | (1u << i)`. Clear it with `x & ~(1u << i)`. Update it to v with `(x & ~(1u << i)) | (v << i)`. CTCI's advice is to derive these from the AND/OR/XOR identities rather than memorize them [S014].
- **Two's complement:** −x = ~x + 1, and all ones is −1 [S014].
- **Shifts** [S014]: C++ has no Java `>>>`. Right-shifting a negative signed value was implementation-defined before C++20 and is arithmetic (it copies the sign bit) since C++20. Shifting by the bit width or more is UB, so `1 << 32` on a 32-bit `int` is UB, and `1 << 31` on `int` overflowed before C++20. **Do bit work on unsigned types** (`1u << i`, `std::uint32_t`).
- **C++20 `<bit>`** [S018, S046]: `std::popcount`, `std::countr_zero`, `std::countl_zero`, `std::has_single_bit` (power-of-two test), `std::bit_width`, `std::rotl`/`std::rotr`. `popcount`, `countr_zero` and `has_single_bit` accept **only unsigned integer types**, so `std::popcount(-1)` with an `int` does not compile [S046]. `std::countr_zero(0)` is defined and returns the bit width (8 for `std::uint8_t`), and `std::has_single_bit(0)` is false [S046]. (GCC's `__builtin_ctz(0)` is undefined — **[unsourced]**, general knowledge.)
- **`n & (n − 1)`** clears the lowest set bit. The result is 0 exactly when n is a power of two **or n = 0** [S014]. A full test is `n && !(n & (n − 1))`, or `std::has_single_bit` [S014, S046]. The same identity gives Kernighan's bit count: loop `c &= c − 1` once per set bit [S014].
- **XOR**: x ^ x = 0 and x ^ 0 = x [S014]. The number of bits to flip to turn a into b is `popcount(a ^ b)` [S014].
- **Bit vectors** store one bit per possible value: `std::bitset<N>` when N is known at compile time, `std::vector<bool>` otherwise [S021, S018].

▶ Check: L08-Q5, L08-Q6

## Worked examples

### Worked problem 1 — Binary-search variants
**Step 1 — Understand.** Input: a sorted `std::vector<int>`, which may contain duplicates, and a target. Outputs: the first and last index of the target (−1 if absent), how many times it occurs, and the index of the first element ≥ x. A second input is a sorted array of *distinct* values rotated by an unknown amount, in which we search for a value. Clarifying questions: can there be duplicates (yes in the first array, no in the rotated one)? Is the array empty? Is −1 an acceptable "not found" result? The detail that matters is **"sorted"**. CTCI says every detail is there for a reason, and a sorted input points to binary search [S005, S021].

**Step 2 — Examples.** `a = {1, 2, 2, 2, 5, 7, 9}`, target 2. The run of 2s covers indices 1..3, so first = 1, last = 3, count = 3. The first element ≥ 6 is 7, at index 5. Rotated array `r = {15, 18, 22, 3, 5, 9, 12}`: 5 is at index 4 and 16 is absent. Edge inputs for step 6: an empty array, one element, a target smaller or larger than every element, and an array that is not rotated.

**Step 3 — Break down & design.** *Brute force:* scan left to right, O(n). *Optimize* (BUD: the scan does unnecessary work, because sorted order lets each comparison discard half the range): use binary search. **BCR** is O(log n) for one lookup in sorted data. *Walk-through:* for "first occurrence", keep `ans = -1`. If `a[mid] < t`, set `lo = mid + 1`. Otherwise record `ans = mid` when `a[mid] == t` and set `hi = mid - 1`, so the search keeps going left. "Last occurrence" mirrors this. Count is `equal_range`, and "first ≥ x" is `lower_bound` [S021]. For the rotated array, find which half is ordered (`r[lo] <= r[mid]` means the left half is), test whether the target falls inside that half's range, and keep that half or the other one [S021].

**Step 4 — Analyze.** Brute force: O(n) time and O(1) space for each query. Optimized: O(log n) time and O(1) space for each query, with n = array length. Rotated search: O(log n) because the values are distinct. With duplicates it could degrade to O(n) [S021].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cassert>
#include <cstddef>
#include <iostream>
#include <vector>

// a[i] with an int index (indices stay int so that hi = -1 is representable).
int at(const std::vector<int>& a, int i) { return a[static_cast<std::size_t>(i)]; }

int first_index(const std::vector<int>& a, int t) {
    int lo = 0, hi = static_cast<int>(a.size()) - 1, ans = -1;   // empty: hi = -1, loop skipped
    while (lo <= hi) {
        const int mid = lo + (hi - lo) / 2;                        // no (lo + hi) overflow
        if (at(a, mid) < t) {
            lo = mid + 1;
        } else {
            if (at(a, mid) == t) ans = mid;
            hi = mid - 1;                                          // keep looking left
        }
    }
    return ans;
}

int last_index(const std::vector<int>& a, int t) {
    int lo = 0, hi = static_cast<int>(a.size()) - 1, ans = -1;
    while (lo <= hi) {
        const int mid = lo + (hi - lo) / 2;
        if (at(a, mid) > t) {
            hi = mid - 1;
        } else {
            if (at(a, mid) == t) ans = mid;
            lo = mid + 1;                                          // keep looking right
        }
    }
    return ans;
}

// Sorted, distinct values, rotated by an unknown amount.
int search_rotated(const std::vector<int>& r, int t) {
    int lo = 0, hi = static_cast<int>(r.size()) - 1;
    while (lo <= hi) {
        const int mid = lo + (hi - lo) / 2;
        if (at(r, mid) == t) return mid;
        if (at(r, lo) <= at(r, mid)) {                             // left half is ordered
            if (at(r, lo) <= t && t < at(r, mid)) hi = mid - 1; else lo = mid + 1;
        } else {                                                   // right half is ordered
            if (at(r, mid) < t && t <= at(r, hi)) lo = mid + 1; else hi = mid - 1;
        }
    }
    return -1;
}

int main() {
    const std::vector<int> a{1, 2, 2, 2, 5, 7, 9};
    const auto [lo_it, hi_it] = std::equal_range(a.begin(), a.end(), 2);
    std::cout << "first 2: " << first_index(a, 2) << '\n'
              << "last 2: " << last_index(a, 2) << '\n'
              << "count 2: " << (hi_it - lo_it) << '\n'
              << "first >= 6: " << (std::lower_bound(a.begin(), a.end(), 6) - a.begin()) << '\n';

    const std::vector<int> r{15, 18, 22, 3, 5, 9, 12};
    std::cout << "rotated find 5: " << search_rotated(r, 5) << '\n'
              << "rotated find 16: " << search_rotated(r, 16) << '\n';

    // Step 6 — small and special cases (silent when they pass).
    assert(first_index({}, 3) == -1 && last_index({}, 3) == -1);
    assert(first_index({4}, 4) == 0 && last_index({4}, 4) == 0);
    assert(first_index(a, 0) == -1 && first_index(a, 10) == -1);
    assert(search_rotated({}, 1) == -1);
    assert(search_rotated({1, 2, 3, 4}, 4) == 3);                  // not rotated at all
    for (int i = 0; i < 7; ++i) assert(search_rotated(r, at(r, i)) == i);
    for (int t = 0; t <= 10; ++t) {                                // cross-check against the library
        const int lb = static_cast<int>(std::lower_bound(a.begin(), a.end(), t) - a.begin());
        assert(first_index(a, t) == (lb < 7 && at(a, lb) == t ? lb : -1));
    }
}
```
Output:
```text
first 2: 1
last 2: 3
count 2: 3
first >= 6: 5
rotated find 5: 4
rotated find 16: -1
```

**Step 6 — Test.** *Conceptual:* each loop either returns or shrinks `[lo, hi]` by at least one, so it terminates. *Weird code:* `hi = size() - 1` is kept in `int` on purpose. With `std::size_t`, an empty array would make it wrap around to a huge value, the unsigned-underflow hot spot [S005]. *Hot spots:* `<` versus `<=` in the two range tests of the rotated search, and the `mid` formula. *Small cases* and *special cases* (empty, one element, out-of-range targets, an unrotated array) are the asserts, plus a cross-check against `std::lower_bound` for every target 0..10. *Refactor:* in production code, call `std::lower_bound`/`std::upper_bound` instead of hand-written loops [S021].

### Worked problem 2 — Interval toolkit
**Step 1 — Understand.** There are three questions over intervals with integer endpoints. (a) Merge overlapping **closed** intervals. (b) How many rooms are needed for **half-open** meetings [s, e), where a meeting ending at 10 frees its room for one starting at 10? (c) What is the largest number of pairwise non-overlapping half-open intervals? Clarifying questions: are the endpoints closed or half-open (this decides the tie-breaking)? Is the input sorted? Can it be empty? The detail that matters is **"half-open"** in (b) and (c) [S034].

**Step 2 — Examples.** (a) `[1,3] [2,6] [8,10] [9,12] [15,18]` merges to `[1,6] [8,12] [15,18]`. (b) `[0,30) [5,10) [10,15) [15,20)`: the long meeting overlaps one short meeting at a time, and the short ones only touch each other, so 2 rooms. (c) `[1,3) [2,5) [4,7) [6,9) [8,10) [9,12)`: take [1,3), then [4,7), then [8,10), which gives 3. Edge inputs for step 6: an empty list, intervals that only touch, one interval that contains all the others, and the counterexample to greedy by earliest start.

**Step 3 — Break down & design.** *Brute force:* (a) repeatedly compare every pair and union the overlapping ones, O(n²) per pass. (b) for every interval, count how many others overlap its start, O(n²). (c) try all subsets, O(2ⁿ·n). *Optimize* (technique: **sort first, then one linear pass**, which is the sweep / greedy pattern) [S034, S035]:
- (a) Sort by start and keep a current interval. If the next start ≤ current end, extend the end. Otherwise emit the current interval and start a new one. This is *our derivation from the sweep*: the counter drops to 0 exactly when the next start is beyond every end seen so far [S034].
- (b) Make events (time, −1 for an end / +1 for a start), sort them so that **ends come before starts at equal times**, sweep, and report the largest counter value (our derivation from [S034]).
- (c) Sort by end. Take an interval if its start ≥ the end of the last interval taken (greedy by earliest finish [S035]).

**BCR:** we must look at all n intervals, so Ω(n). Sorting adds O(n log n), which is optimal for the sweep per [S034].

**Step 4 — Analyze.** Brute force: (a) and (b) O(n²) time, (c) O(2ⁿ·n). Optimized: O(n log n) time for each part. Extra space: O(n) for the event list and the output, and O(1) besides the sort otherwise.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cassert>
#include <iostream>
#include <utility>
#include <vector>

struct Interval {
    int start;
    int end;
};

// (a) closed intervals: [1,2] and [2,3] touch at 2, so they merge.
std::vector<Interval> merge_closed(std::vector<Interval> v) {
    std::vector<Interval> out;
    if (v.empty()) return out;
    std::ranges::sort(v, {}, &Interval::start);
    Interval cur = v.front();
    for (const Interval& iv : v) {
        if (iv.start <= cur.end) {
            cur.end = std::max(cur.end, iv.end);
        } else {
            out.push_back(cur);
            cur = iv;
        }
    }
    out.push_back(cur);
    return out;
}

// (b) half-open [s, e): at equal times, ends (-1) sort before starts (+1).
int rooms_needed(const std::vector<Interval>& v) {
    std::vector<std::pair<int, int>> events;
    for (const Interval& iv : v) {
        events.push_back({iv.start, +1});
        events.push_back({iv.end, -1});
    }
    std::ranges::sort(events);                 // (time, -1) < (time, +1)
    int open = 0, best = 0;
    for (const auto& [time, delta] : events) {
        open += delta;
        best = std::max(best, open);
    }
    return best;
}

// (c) half-open: greedy by earliest finish.
int max_non_overlapping(std::vector<Interval> v) {
    std::ranges::sort(v, {}, &Interval::end);
    int count = 0;
    bool any = false;
    int last_end = 0;
    for (const Interval& iv : v) {
        if (!any || iv.start >= last_end) {    // touching [a,b) [b,c) is compatible
            ++count;
            last_end = iv.end;
            any = true;
        }
    }
    return count;
}

int main() {
    std::cout << "merged:";
    for (const Interval& iv : merge_closed({{1, 3}, {2, 6}, {8, 10}, {9, 12}, {15, 18}})) {
        std::cout << " [" << iv.start << ',' << iv.end << ']';
    }
    std::cout << '\n';
    std::cout << "rooms: " << rooms_needed({{0, 30}, {5, 10}, {10, 15}, {15, 20}}) << '\n';
    std::cout << "max non-overlapping: "
              << max_non_overlapping({{1, 3}, {2, 5}, {4, 7}, {6, 9}, {8, 10}, {9, 12}}) << '\n';

    // Step 6 — special cases.
    assert(merge_closed({}).empty() && rooms_needed({}) == 0 && max_non_overlapping({}) == 0);
    assert(merge_closed({{1, 2}, {2, 3}}).size() == 1);              // closed: touching merges
    assert(rooms_needed({{1, 2}, {2, 3}}) == 1);                     // half-open: touching is free
    assert(rooms_needed({{1, 10}, {2, 3}, {4, 5}}) == 2);            // one container interval
    assert(max_non_overlapping({{0, 10}, {1, 2}, {3, 4}}) == 2);     // earliest START would give 1
}
```
Output:
```text
merged: [1,6] [8,12] [15,18]
rooms: 2
max non-overlapping: 3
```

**Step 6 — Test.** *Conceptual:* each function sorts once and then makes one pass that keeps a single invariant: the current merged interval, the number of open intervals, or the end of the last interval taken. *Weird code:* the `{time, -1}` encoding means the tie-breaking rule lives in the sort order. If it is swapped, (b) returns 3 for the example, so check this line first. *Hot spots:* `<=` in `merge_closed` (closed intervals) against `>=` in the greedy (half-open intervals). *Special cases:* the asserts cover empty input, touching intervals in both conventions, a container interval, and the earliest-start counterexample, where `[0,10)` would block both short meetings [S035].

### Worked problem 3 — Bit toolkit
**Step 1 — Understand.** Given `std::uint32_t x = 180` (binary 1011'0100), compute: the number of set bits (by hand with Kernighan's loop, and with `std::popcount`), the number of trailing zeros, a power-of-two test for 64 and 180 (by hand and with `std::has_single_bit`), x with bit 0 set, and x with bit 7 cleared. Then two classics: the value that appears once in `{4, 1, 2, 1, 2}` when every other value appears twice, and how many bits must flip to turn 29 into 15. Clarifying questions: is the type unsigned (yes, deliberately) and what is its width (32 bits)? Can the input be 0? Zero is the hot spot of the power-of-two test [S014].

**Step 2 — Examples.** `180 = 128 + 32 + 16 + 4`, so 4 bits are set, and the lowest set bit is bit 2, which gives 2 trailing zeros. `64 = 0100'0000` and `63 = 0011'1111`, so `64 & 63 = 0` and 64 is a power of two. `180 & 179 = 1011'0000 ≠ 0`, so 180 is not. Set bit 0: 181. Clear bit 7: 180 − 128 = 52. XOR of {4, 1, 2, 1, 2}: the pairs cancel, leaving 4. `29 ^ 15 = 11101 ^ 01111 = 10010`, which has two set bits, so 2 flips [S014]. Edge inputs for step 6: 0, 1, all ones, and the top bit 1u << 31.

**Step 3 — Break down & design.** *Brute force* for the bit count: test all 32 bits, O(b) with b = bit width. *Optimize:* Kernighan's loop `c &= c - 1` clears one set bit per iteration, so it costs O(number of set bits) [S014]. The standard `std::popcount` does the same job, usually as one instruction (the library form is the idiom to write; how it is implemented is not specified here). The power-of-two test is `x && !(x & (x - 1))`, and the `x &&` is needed to exclude 0 [S014]. The single value: brute force with a counting map is O(n) time and O(n) space. XOR-folding is O(n) time and O(1) space, using the identities `x ^ x = 0` and `x ^ 0 = x` [S014]. Flips: `popcount(a ^ b)` [S014]. *Walk-through:* every mask is built from `1u`, never from a signed `1` [S014].

**Step 4 — Analyze.** Bit count: O(b) for the brute force and O(k) for Kernighan, where k = number of set bits ≤ b. The single value: brute force O(n) time and O(n) space, XOR O(n) time and O(1) space. Every mask operation is O(1).

**Step 5 — Implement.**
```cpp
#include <bit>
#include <cassert>
#include <cstdint>
#include <iostream>
#include <vector>

int kernighan_popcount(std::uint32_t c) {
    int count = 0;
    while (c != 0) {
        c &= c - 1;              // clears the lowest set bit
        ++count;
    }
    return count;
}

bool is_pow2(std::uint32_t x) { return x != 0 && (x & (x - 1)) == 0; }   // x != 0 matters

std::uint32_t set_bit(std::uint32_t x, unsigned i) { return x | (1u << i); }
std::uint32_t clear_bit(std::uint32_t x, unsigned i) { return x & ~(1u << i); }

int single_value(const std::vector<int>& v) {
    int acc = 0;
    for (const int n : v) acc ^= n;   // pairs cancel: n ^ n == 0
    return acc;
}

int main() {
    const std::uint32_t x = 0b1011'0100;   // 180
    std::cout << "popcount: " << kernighan_popcount(x) << ' ' << std::popcount(x) << '\n';
    std::cout << "countr_zero: " << std::countr_zero(x) << '\n';
    std::cout << "pow2 64: " << is_pow2(64u) << ' ' << std::has_single_bit(64u) << '\n';
    std::cout << "pow2 180: " << is_pow2(x) << ' ' << std::has_single_bit(x) << '\n';
    std::cout << "set bit 0: " << set_bit(x, 0) << '\n';
    std::cout << "clear bit 7: " << clear_bit(x, 7) << '\n';
    std::cout << "single: " << single_value({4, 1, 2, 1, 2}) << '\n';
    std::cout << "flips 29->15: " << std::popcount(29u ^ 15u) << '\n';

    // Step 6 — special values.
    assert(!is_pow2(0) && !std::has_single_bit(0u));        // the n & (n-1) trap
    assert(is_pow2(1) && is_pow2(1u << 31));
    assert(kernighan_popcount(0xFFFF'FFFFu) == 32);
    assert(std::countr_zero(std::uint32_t{0}) == 32);       // defined: the bit width
    assert(single_value({7}) == 7);
}
```
Output:
```text
popcount: 4 4
countr_zero: 2
pow2 64: 1 1
pow2 180: 0 0
set bit 0: 181
clear bit 7: 52
single: 4
flips 29->15: 2
```
(`bool` prints as `1`/`0` because `std::boolalpha` is not set.)

**Step 6 — Test.** *Conceptual:* every mask comes from `1u`, so no operation touches a signed type [S014]. *Weird code:* the `x != 0 &&` in `is_pow2` looks redundant but is the fix for the n = 0 trap [S014]. *Hot spots:* `1u << 31` is fine for a 32-bit unsigned, but `1u << 32` would be UB [S014]. *Special cases* (the asserts): 0, 1, the top bit, all ones, and `countr_zero(0)` = 32 [S046]. *Refactor:* in real code, use `std::popcount`/`std::has_single_bit` rather than hand-written loops. They are standard and need no comment [S046].

## Common misconceptions
- **"Quicksort is fastest on all-equal input."** With Lomuto, that input is the O(n²) worst case. Only a three-way partition gets O(n) [S037] (this corrects the best case in [S004]).
- **"Quicksort always uses O(log n) memory."** Only with smaller-side-first recursion (or good pivots). Naive recursion can nest O(n) deep [S037, S021].
- **"`std::sort` is stable."** It is not. Use `std::stable_sort` [S037, S021].
- **"Building a heap is O(n log n)."** Bottom-up heapify is O(n). Only insert-one-by-one is O(n log n) [S037].
- **"`(lo + hi) / 2` is always safe."** It can overflow. Use `lo + (hi - lo) / 2` or `std::midpoint` [S021].
- **"Rotated search stays O(log n) with duplicates."** It can degrade to O(n) [S021].
- **"Greedy by earliest start (or by shortest interval) is optimal."** Only earliest *finish* is optimal [S035].
- **"`std::popcount(int)` compiles."** These `<bit>` functions accept only unsigned types [S046].
- **"Signed right shift is logical in C++."** For negative values it is arithmetic (guaranteed since C++20), and C++ has no `>>>` [S014].
- **"`(n & (n − 1)) == 0` alone tests a power of two."** It also accepts n = 0 [S014].

## Summary
- Choose a sort by its guarantees: stability (`stable_sort`), worst case (introsort/heapsort), memory (merge sort needs O(n)), or non-comparison sorts (counting/radix) when the key range is small [S037, S021].
- Quicksort's case analysis depends on the implementation. All-equal keys give O(n²) with Lomuto, O(n log n) with Hoare and O(n) with three-way partitioning. The stack is O(log n) only with smaller-side-first recursion [S037].
- Binary search: overflow-safe midpoint, keep searching after a match for first/last, prefer `lower_bound`/`upper_bound`/`equal_range`, and remember that duplicates in a rotated array can force O(n) [S021].
- Intervals: sort, then sweep with a counter (decide the tie order from closed vs half-open) or apply greedy by earliest finish, both in O(n log n) [S034, S035].
- Bits: unsigned types, masks built from `1u`, `n & (n − 1)` with the zero check, XOR to cancel pairs, and `<bit>` (`popcount`, `countr_zero`, `has_single_bit`) for unsigned arguments only [S014, S046].

## Practice problems
1. **Integer square root.** Given a `long long n ≥ 0`, return the largest r with r·r ≤ n without calling `sqrt`. *Hint:* binary search on the answer, and compare `mid <= n / mid` to avoid overflow. (Also check L08-Q3.)
2. **Stable score sort.** Sort (name, score) records with scores 0..100 by score and keep the input order for ties. *Hint:* counting sort with prefix sums and backward placement [S037].
3. **Common free time** (d3). Two people's busy times are closed intervals. List the free intervals inside [9, 17]. *Hint:* merge the union by sorting and sweeping, then emit the gaps. (Also check L08-Q4.)
4. **Reverse the bits of a `uint32_t`.** *Hint:* shift the result left and OR in `x & 1u` for 32 rounds. A C17 version is allowed.

## Check questions

### L08-Q1
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: You hold a `std::vector<Student>` that is already sorted by name. You must re-sort it by grade so that students with the same grade stay in alphabetical order. Which call is correct?
- options: A) std::sort by grade — it is O(n log n) worst case, so it is safe B) std::stable_sort by grade C) std::partial_sort by grade over the whole range D) std::nth_element by grade
- answer: B
- grading: 1 = B. Only a stable sort keeps equal keys in input order [S037]. A: `std::sort` is introsort and not stable [S037, S021]. C and D do not guarantee stability either, and D only partitions around one position [S021].

### L08-Q2
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: "An array where every element is equal is quicksort's best case, finishing in O(n)." This holds for any quicksort implementation that uses the textbook Lomuto partition (last element as pivot, keys ≤ pivot go left).
- answer: False
- grading: 1 = False. With Lomuto, every key is ≤ the pivot, so each split is (n − 1, 0) and all-equal input is the **worst** case, O(n²). Only a three-way partition is O(n) here, and Hoare gives O(n log n) [S037]. CTCI's O(N) best case [S004] depends on the implementation.

### L08-Q3
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `long long isqrt(long long n)` that returns the largest r with r·r ≤ n for n ≥ 0 in O(log n) time, using binary search on the answer and no floating point. It must not overflow, even for `n = LLONG_MAX`. Print the results for the values in the starter.
- starter:
  ```cpp
  #include <climits>
  #include <iostream>

  long long isqrt(long long n) {
      // TODO: binary search on r in [1, n]; compare without computing mid * mid
      return n;
  }

  int main() {
      for (const long long n : {0LL, 1LL, 2LL, 15LL, 16LL, 99LL, 1000000000000LL, LLONG_MAX}) {
          std::cout << "isqrt(" << n << ")=" << isqrt(n) << '\n';
      }
  }
  ```
- expected:
  ```
  isqrt(0)=0
  isqrt(1)=1
  isqrt(2)=1
  isqrt(15)=3
  isqrt(16)=4
  isqrt(99)=9
  isqrt(1000000000000)=1000000
  isqrt(9223372036854775807)=3037000499
  ```
- solution:
  ```cpp
  #include <climits>
  #include <iostream>

  long long isqrt(long long n) {
      if (n < 2) return n;                    // 0 and 1 are their own roots
      long long lo = 1, hi = n, ans = 1;
      while (lo <= hi) {
          const long long mid = lo + (hi - lo) / 2;
          if (mid <= n / mid) {               // mid * mid <= n, without overflow
              ans = mid;
              lo = mid + 1;
          } else {
              hi = mid - 1;
          }
      }
      return ans;
  }

  int main() {
      for (const long long n : {0LL, 1LL, 2LL, 15LL, 16LL, 99LL, 1000000000000LL, LLONG_MAX}) {
          std::cout << "isqrt(" << n << ")=" << isqrt(n) << '\n';
      }
  }
  ```
- answer: Binary search on the answer over [1, n]. If `mid <= n / mid`, then mid is feasible: record it and go right. Otherwise go left. Comparing with `n / mid` avoids the overflow of `mid * mid`, and `lo + (hi - lo) / 2` avoids the overflow of `lo + hi` [S021]. O(log n) time, O(1) space.
- grading: 1 = correct output, O(log n), no overflow (division compare), no `sqrt`; 0.5 = correct for small n but overflows at LLONG_MAX, or uses a linear scan; 0 = wrong output or uses floating point.

### L08-Q4
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: Two people's busy times are given as **closed** intervals in hours (they may extend outside the working day). Write `free_slots(a, b)` that returns the free intervals inside the working day [9, 17], printed as `[s,e]`, or `none`. Touching busy intervals such as [9,10] and [10,11] leave no gap. Aim for O((n + m) log(n + m)).
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  struct Interval { int start; int end; };

  std::vector<Interval> free_slots(const std::vector<Interval>& a, const std::vector<Interval>& b) {
      // TODO: combine, sort by start, sweep with a cursor that starts at 9
      (void)a; (void)b;
      return {};
  }

  void print(const std::vector<Interval>& v) {
      std::cout << "free:";
      if (v.empty()) std::cout << " none";
      for (const Interval& iv : v) std::cout << " [" << iv.start << ',' << iv.end << ']';
      std::cout << '\n';
  }

  int main() {
      print(free_slots({{9, 10}, {12, 13}, {16, 17}}, {{10, 11}, {12, 14}, {15, 16}}));
      print(free_slots({}, {{13, 14}}));
      print(free_slots({{8, 12}}, {{11, 18}}));
  }
  ```
- expected:
  ```
  free: [11,12] [14,15]
  free: [9,13] [14,17]
  free: none
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  struct Interval { int start; int end; };

  std::vector<Interval> free_slots(const std::vector<Interval>& a, const std::vector<Interval>& b) {
      constexpr int day_start = 9, day_end = 17;
      std::vector<Interval> busy(a);
      busy.insert(busy.end(), b.begin(), b.end());
      std::ranges::sort(busy, {}, &Interval::start);

      std::vector<Interval> out;
      int cursor = day_start;                       // everything before cursor is busy or outside the day
      for (const Interval& iv : busy) {
          const int gap_end = std::min(iv.start, day_end);
          if (gap_end > cursor) out.push_back({cursor, gap_end});
          cursor = std::max(cursor, iv.end);
      }
      if (cursor < day_end) out.push_back({cursor, day_end});
      return out;
  }

  void print(const std::vector<Interval>& v) {
      std::cout << "free:";
      if (v.empty()) std::cout << " none";
      for (const Interval& iv : v) std::cout << " [" << iv.start << ',' << iv.end << ']';
      std::cout << '\n';
  }

  int main() {
      print(free_slots({{9, 10}, {12, 13}, {16, 17}}, {{10, 11}, {12, 14}, {15, 16}}));
      print(free_slots({}, {{13, 14}}));
      print(free_slots({{8, 12}}, {{11, 18}}));
  }
  ```
- answer: Combine both lists, sort by start, and sweep with a `cursor` that starts at 9 and means "busy up to here". For each interval, if its start (clipped to 17) is past the cursor, emit the gap [cursor, start]. Then set cursor = max(cursor, end). After the loop, emit [cursor, 17] if cursor < 17. This is the merge sweep from worked problem 2 (our derivation from [S034]). O((n + m) log(n + m)) for the sort and O(n + m) extra space.
- grading: 1 = correct output for all three cases including clipping to [9,17] and touching intervals, sort + single sweep; 0.5 = correct output with an O((n+m)²) approach, or misses clipping in one case; 0 = wrong output or doesn't compile.

### L08-Q5
- subtopic: ST13
- type: short
- difficulty: 2
- question: Let `std::uint32_t n = 104;` (binary 0110'1000). What is the decimal value of `n & (n - 1)`?
- answer: 96. `n - 1 = 0110'0111`, and the AND clears the lowest set bit (bit 3), which leaves 0110'0000 = 96 [S014].
- accept: 96 | 0b01100000 | 0x60
- grading: 1 = 96; 0 = anything else (104 − 1 = 103 is the usual slip of forgetting the AND).

### L08-Q6
- subtopic: ST13
- type: explain
- difficulty: 2
- question: A C programmer ports this helper to C++20: `int get_bit(int x, int i) { return (x >> i) & 1; }` and calls it with `x = -16` and `i` from 0 to 31, and also writes `int mask = 1 << i;` elsewhere. Explain what `-16 >> 2` gives in C++20, why the code is fragile, and how you would rewrite it.
- answer: Since C++20 (two's complement is mandated), right-shifting a negative signed value is arithmetic: it copies the sign bit, so `-16 >> 2 == -4`, and before C++20 the result was implementation-defined. C++ has no `>>>` [S014]. Fragility: `1 << 31` on `int` overflowed before C++20, and a shift by ≥ 32 is UB on any type [S014]. Rewrite with unsigned types: `unsigned get_bit(std::uint32_t x, unsigned i) { return (x >> i) & 1u; }` with masks `1u << i` and `i < 32`. Then the shifts are logical and well-defined [S014].
- grading: 1 = −4/arithmetic, names at least one UB or implementation-defined trap (shift width or signed overflow), and rewrites with unsigned types and 1u; 0.5 = recommends unsigned without explaining the signed behaviour; 0 = claims the shift is logical or that the code is fine.

### L08-Q7
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: Which detail in a problem statement is the strongest signal to reach for an external merge sort or a bit vector instead of an in-memory hash set?
- options: A) "the input contains only positive integers" B) "the file is 20 GB but you have 2 GB of RAM" / "you have 4 KB of memory" C) "the input may contain duplicates" D) "the function will be called many times"
- answer: B
- grading: 1 = B. Memory limits that are smaller than the data signal chunked external sorting (sort memory-sized chunks, then k-way merge) or a one-bit-per-value bit vector [S021]. Every detail is there for a reason [S005]: "called many times" (D) suggests precomputing, and "sorted" would suggest binary search, but neither forces out-of-memory techniques.
