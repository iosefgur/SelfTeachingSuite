---
id: L12
title: "Top-K: heap, selection or sort?"
subtopics: [ST20]
minutes: 60
prerequisites: [L05, L08, L11]
---
> **Method card (see L01).** 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze (Big O, BCR) · 5 Implement (*Implement*) · 6 Test (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card (see L11).** signals → candidate methods → rejected alternative → algorithm → complexity → tests.

**Principle P1** [S059]: when the answer is only K items (or the K-th item) out of n, or the items arrive as a stream, think of a heap of size K before sorting everything. Heaps themselves were taught in L05 (*Heaps*) and the selection calls in L08 (*Sorting trade-offs*); today is about choosing between them.

## Objectives
By the end you can:
1. **Recognise** the K signal (top / K-th / closest K, streams, repeated "take the largest") and **choose** among full sort, size-K heap, `nth_element`, `partial_sort` and a binary-search window.
2. **Implement** a size-K heap with the correct orientation and a custom comparator with tie-breaks.
3. **Merge** K sorted sequences with a heap of heads and **state** O(N log K).
4. **Justify** the choice from n, K, streaming and memory, and **name** the case where a heap is the wrong tool.

## Theory

### The K signal and four tools
Recap (L05, L08): a binary heap gives the top in O(1) and push/pop in O(log size) [S018]. For "top K" or "K-th" there are four standard tools [S050]:

| Tool | Time | Memory | Output | Notes |
|---|---|---|---|---|
| full sort, then take K | Θ(n log n) | the whole input | all sorted | simplest; reusable for other K [S050] |
| size-K heap | O(n log k) | O(k) | the K winners | works on a **stream** [S050] |
| `std::nth_element` | average O(n) | in place | K-th in position; both sides **unordered** | mutates the input; no worst-case linear promise on the page read [S050] |
| `std::partial_sort` | about n log m (m = K) | in place | the first m **sorted** | usually a heap of the m best, then sorted [S050] |

The Wikipedia comparison adds quickselect's O(n²) worst case with bad pivots, and introselect as the fix [S050].

▶ Check: see L12-Q1 and L12-Q2.

### Orientation and comparators
For the **K largest**, the heap must be a **min-heap** of size K: its top is the weakest of the current winners, so a new item only needs to beat the top (our derivation from [S050]). `std::priority_queue` is a **max-heap** by default; `std::greater<>` makes it a min-heap. Its comparator means "less means output later": the element that compares greatest is on top [S018].

With ties, encode the full order in the comparator. For "most frequent words, ties alphabetical", the weakest item is the one with the lower count, or with the same count and the alphabetically *later* word — that one must sit on top of the size-K heap.

▶ Check: see L12-Q3 and L12-Q5.

### K-way merge and running statistics
To merge K sorted sequences, keep one head per sequence in a min-heap of (value, source, position); pop the smallest, push that source's next element. Each of the N elements goes through the heap once, so the cost is O(N log K) time and O(K) heap memory (our derivation from [S050]; heap operations from [S018]). Concatenating and sorting costs O(N log N) and throws away the fact that each input is already sorted.

A **running median** uses two heaps: a max-heap for the lower half and a min-heap for the upper half, kept within one element of each other (see L05) [S013].

### When not to use a heap
- **Sorted input:** the K closest values to x form a contiguous window; find its start with `lower_bound` and expand left/right — O(log n + K) instead of O(n log K) [S050, S051].
- **K close to n:** a size-K heap is no better than sorting; sort [S050].
- **One-off K-th value, memory to spare, input may be reordered:** `nth_element`, average O(n) [S050].

▶ Check: see L12-Q4.

## Worked examples

### Worked problem 1 — Four ways to the K largest
**Step 1 — Understand.** Given `{15, 3, 22, 8, 41, 7, 19, 30, 2, 11}` and K = 4, print the 4 largest values, largest first. Clarifying questions: can K exceed n (then print all)? Can K be 0? Are the values in memory and may we reorder them? **Signals:** "4 largest" — only K items (P1) [S059]. Nothing says "stream", so all four tools are candidates.

**Step 2 — Examples.** The answer is 41 30 22 19. Edge inputs: K = 0, K = n, K > n, duplicates among the winners (e.g. two 30s).

**Step 3 — Break down & design.** *Signals:* "K largest", in memory, may reorder. *Candidates:* full sort (P6-style sort) vs size-K min-heap (P1) vs `nth_element` vs `partial_sort` [S050]. *Rejected:* none is wrong here; the program runs all four to compare them. The trap is printing straight after `nth_element`: the front K are the right **set** but in no particular order, so it must be followed by a sort of the front [S050]. A max-heap of everything is the wrong orientation: O(n log n) and O(n) memory [S050]. **BCR:** O(n) — every value must be looked at. **Outline (heap):** push each value; if the heap exceeds K, pop the minimum; pop the rest and reverse.

**Step 4 — Analyze.** n = 10, k = 4. Sort: O(n log n) time. Heap: O(n log k) time, O(k) space. `nth_element`: average O(n) + O(k log k) to sort the front. `partial_sort`: about O(n log k). For n = 10⁷ and k = 10 the heap and `nth_element` are the real contenders; only the heap also works when the data does not fit in memory [S050].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <functional>
#include <iostream>
#include <queue>
#include <string>
#include <vector>

void print(const std::string& label, const std::vector<int>& v) {
    std::cout << label << ':';
    for (int x : v) std::cout << ' ' << x;
    std::cout << '\n';
}

std::vector<int> by_sort(std::vector<int> v, std::size_t k) {
    std::ranges::sort(v, std::greater{});
    v.resize(std::min(k, v.size()));
    return v;
}

std::vector<int> by_heap(const std::vector<int>& v, std::size_t k) {
    std::priority_queue<int, std::vector<int>, std::greater<int>> heap;   // min-heap
    for (int x : v) {
        if (heap.size() < k) heap.push(x);
        else if (k > 0 && x > heap.top()) { heap.pop(); heap.push(x); }
    }
    std::vector<int> out;
    while (!heap.empty()) { out.push_back(heap.top()); heap.pop(); }
    std::ranges::reverse(out);                                           // largest first
    return out;
}

std::vector<int> by_nth_element(std::vector<int> v, std::size_t k) {
    k = std::min(k, v.size());
    if (k == 0) return {};
    std::nth_element(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(k - 1), v.end(), std::greater{});
    v.resize(k);                                  // the right set, but unordered
    std::ranges::sort(v, std::greater{});
    return v;
}

std::vector<int> by_partial_sort(std::vector<int> v, std::size_t k) {
    k = std::min(k, v.size());
    std::partial_sort(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(k), v.end(), std::greater{});
    v.resize(k);
    return v;
}

int main() {
    const std::vector<int> v{15, 3, 22, 8, 41, 7, 19, 30, 2, 11};
    const std::size_t k = 4;
    print("sort", by_sort(v, k));
    print("heap", by_heap(v, k));
    print("nth_element", by_nth_element(v, k));
    print("partial_sort", by_partial_sort(v, k));
}
```
Output:
```text
sort: 41 30 22 19
heap: 41 30 22 19
nth_element: 41 30 22 19
partial_sort: 41 30 22 19
```

**Step 6 — Test.** *Conceptual:* the heap never exceeds k items and its top is the weakest winner. *Weird code:* `k - 1` in `by_nth_element` would underflow for k = 0 — hence the early return [S005]. *Hot spots:* `std::greater{}` in all three library calls (without it they return the 4 *smallest*). *Small/special cases:* k = 0 returns empty in all four; k > n is clamped; duplicates (`{30, 30, 1}`, k = 2) give `30 30`.

### Worked problem 2 — K most frequent words with a tie rule
**Step 1 — Understand.** Words: `red blue red green blue red yellow green blue black`; print the K = 3 most frequent with their counts, highest count first, ties in alphabetical order. **Signals:** "most frequent" → count first (P6: hash map); "K most" → K items (P1); "ties alphabetical" → the order has two keys [S059].

**Step 2 — Examples.** Counts: red 3, blue 3, green 2, yellow 1, black 1. Order: blue 3, red 3 (tie → alphabetical), green 2. Edge inputs: K larger than the number of distinct words; all words equal.

**Step 3 — Break down & design.** *Signals:* counts + top K + tie rule. *Candidates:* (a) count with `std::unordered_map`, then sort all (word, count) pairs by (count desc, word asc) — O(n + d log d) for d distinct words; (b) count, then a size-K heap with the same two-key order — O(n + d log k) [S050, S039]. *Rejected:* printing straight from the `unordered_map` — its iteration order is unspecified, so neither the ranking nor the tie rule would hold [S039]. For small d both (a) and (b) are fine; (b) wins when d is huge and K small. **Comparator:** the heap's top must be the *weakest* entry: a lower count, or an equal count with the alphabetically later word. **BCR:** O(n) to read the words.

**Step 4 — Analyze.** n words, d distinct, k = 3. Counting O(n) expected time, O(d) space [S039]; heap O(d log k) time, O(k) space; full sort O(d log d).

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <queue>
#include <sstream>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

using Entry = std::pair<int, std::string>;   // (count, word)

// "a is stronger than b": higher count, or same count and alphabetically earlier.
// priority_queue puts the element that is "greatest" under the comparator on top,
// so with this comparator the WEAKEST entry is on top — what a size-K heap needs.
struct Stronger {
    bool operator()(const Entry& a, const Entry& b) const {
        if (a.first != b.first) return a.first > b.first;
        return a.second < b.second;
    }
};

std::vector<Entry> top_k_words(const std::string& text, std::size_t k) {
    std::unordered_map<std::string, int> count;
    std::istringstream in(text);
    for (std::string w; in >> w;) ++count[w];

    std::priority_queue<Entry, std::vector<Entry>, Stronger> heap;
    for (const auto& [word, c] : count) {
        heap.emplace(c, word);
        if (heap.size() > k) heap.pop();             // drop the weakest
    }
    std::vector<Entry> out;
    while (!heap.empty()) { out.push_back(heap.top()); heap.pop(); }
    std::ranges::reverse(out);                       // strongest first
    return out;
}

int main() {
    const std::string text = "red blue red green blue red yellow green blue black";
    for (const auto& [c, w] : top_k_words(text, 3)) std::cout << w << ' ' << c << '\n';
}
```
Output:
```text
blue 3
red 3
green 2
```

**Step 6 — Test.** *Conceptual:* every distinct word enters the heap once; the heap holds at most k + 1 entries. *Weird code:* the comparator's `>` on counts looks backwards — it is what makes the weakest entry rise to the top. *Hot spots:* the tie key: with `a.second > b.second` the output would be `red 3, blue 3`. *Small/special cases:* k = 10 prints all 5 words in rank order; a text of one repeated word prints one line. The unordered map's iteration order never reaches the output.

### Worked problem 3 — Merge K sorted lists
**Step 1 — Understand.** Merge `{1, 4, 9}`, `{2, 3, 10}`, `{0, 7}` and `{}` into one ascending sequence. **Signals:** K **sorted** sources; output in global order; "repeatedly take the smallest head" [S059].

**Step 2 — Examples.** Heads 1, 2, 0 → emit 0; heads 1, 2, 7 → emit 1; … → `0 1 2 3 4 7 9 10`. Edge inputs: an empty list, all lists empty, one list.

**Step 3 — Break down & design.** *Signals:* K sorted inputs, need merged order. *Candidates:* (a) concatenate and sort, O(N log N); (b) min-heap of one head per list, O(N log K) (P1); (c) merge lists pairwise, O(N · K) in the naive order. *Rejected:* (a) — it ignores that each list is already sorted and is O(N log N) [S050]; on files too big for memory it is not even possible. **BCR:** O(N) to output everything. **Outline:** push (value, list, index) for every non-empty list; pop the smallest, print it, push the next element of the same list.

**Step 4 — Analyze.** N total elements, K lists. Heap merge: O(N log K) time, O(K) heap memory. Concatenate + sort: O(N log N) time, O(N) memory.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <functional>
#include <iostream>
#include <queue>
#include <tuple>
#include <vector>

std::vector<int> merge_k(const std::vector<std::vector<int>>& lists) {
    using Head = std::tuple<int, std::size_t, std::size_t>;      // (value, list, index)
    std::priority_queue<Head, std::vector<Head>, std::greater<Head>> heap;
    for (std::size_t i = 0; i < lists.size(); ++i)
        if (!lists[i].empty()) heap.emplace(lists[i][0], i, 0);

    std::vector<int> out;
    while (!heap.empty()) {
        const auto [value, li, idx] = heap.top();
        heap.pop();
        out.push_back(value);
        if (idx + 1 < lists[li].size()) heap.emplace(lists[li][idx + 1], li, idx + 1);
    }
    return out;
}

std::vector<int> concat_sort(const std::vector<std::vector<int>>& lists) {   // rejected: O(N log N)
    std::vector<int> all;
    for (const auto& l : lists) all.insert(all.end(), l.begin(), l.end());
    std::ranges::sort(all);
    return all;
}

int main() {
    const std::vector<std::vector<int>> lists{{1, 4, 9}, {2, 3, 10}, {0, 7}, {}};
    const std::vector<int> merged = merge_k(lists);
    for (std::size_t i = 0; i < merged.size(); ++i) std::cout << (i ? " " : "") << merged[i];
    std::cout << '\n';
    if (merged != concat_sort(lists)) std::cout << "MISMATCH\n";              // silent cross-check
}
```
Output:
```text
0 1 2 3 4 7 9 10
```

**Step 6 — Test.** *Conceptual:* the heap always holds the smallest unread element of every non-empty list, so its top is the global minimum. *Weird code:* `std::greater<Head>` turns the max-heap into a min-heap over tuples (value first). *Hot spots:* `idx + 1 < size()` before pushing the successor; empty lists are skipped when seeding. *Small/special:* the cross-check against concatenate-and-sort prints nothing when they agree; all-empty input gives an empty line.

### Worked problem 4 — K closest on sorted input (the counter-example)
**Step 1 — Understand.** Sorted `{1, 3, 4, 7, 9, 12, 15}`, x = 8, K = 3: print the 3 values closest to x in ascending order; on equal distance prefer the smaller value. **Signals:** "K closest" points to P1, but "**sorted**" points to P2 — the counter-signal in the decision table [S050, S051].

**Step 2 — Examples.** Distances to 8: 7, 5, 4, 1, 1, 4, 7. The closest are 7 and 9 (distance 1); the third is a tie between 4 and 12 (distance 4) → 4. Answer `4 7 9`.

**Step 3 — Break down & design.** *Candidates:* (a) size-K max-heap keyed by (distance, value) over all n values — O(n log K) (P1); (b) `lower_bound(x)` and expand a window left/right K times — O(log n + K) (P2) [S050, S051]. *Rejected:* the heap — correct, but it ignores sortedness and reads all n values. **Window walk-through:** `r = lower_bound(x)`, `l = r − 1`; K times take the closer of a[l] and a[r] (left on ties, since it is smaller). The answer is the window (l, r).

**Step 4 — Analyze.** n values, k = 3. Heap: O(n log k) time, O(k) space. Window: O(log n + k) time, O(1) extra space.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>

int dist(int a, int x) { return a > x ? a - x : x - a; }

// P2: sorted input -> lower_bound, then grow a window.
std::vector<int> window(const std::vector<int>& a, int x, std::size_t k) {
    std::size_t r = static_cast<std::size_t>(std::ranges::lower_bound(a, x) - a.begin());
    std::size_t l = r;                       // window is [l, r)
    while (r - l < k && r - l < a.size()) {
        if (l == 0) ++r;
        else if (r == a.size()) --l;
        else if (dist(a[l - 1], x) <= dist(a[r], x)) --l;   // tie -> smaller (left) value
        else ++r;
    }
    return {a.begin() + static_cast<std::ptrdiff_t>(l), a.begin() + static_cast<std::ptrdiff_t>(r)};
}

// P1: size-k max-heap of (distance, value); its top is the worst kept value.
std::vector<int> heap(const std::vector<int>& a, int x, std::size_t k) {
    std::priority_queue<std::pair<int, int>> h;
    for (int v : a) {
        h.emplace(dist(v, x), v);
        if (h.size() > k) h.pop();
    }
    std::vector<int> out;
    while (!h.empty()) { out.push_back(h.top().second); h.pop(); }
    std::ranges::sort(out);
    return out;
}

void print(const std::string& label, const std::vector<int>& v) {
    std::cout << label << ':';
    for (int x : v) std::cout << ' ' << x;
    std::cout << '\n';
}

int main() {
    const std::vector<int> a{1, 3, 4, 7, 9, 12, 15};
    print("window", window(a, 8, 3));
    print("heap", heap(a, 8, 3));
}
```
Output:
```text
window: 4 7 9
heap: 4 7 9
```

**Step 6 — Test.** *Conceptual:* the window always holds the closest values seen so far because the next-closest value is always at one of its two borders. *Weird code:* `r - l < a.size()` stops the loop when K > n. *Hot spots:* the tie rule `<=` (left wins) and the heap's pair order (distance, value), which pops the *larger* value first on equal distance. *Small/special:* x below every value (window grows right only), x above every value, K = n.

## Common misconceptions
- **"Use a max-heap of everything for the K largest."** That is O(n log n) time and O(n) memory; a size-K min-heap is O(n log k) and O(k) [S050].
- **"`priority_queue` is a min-heap."** It is a max-heap by default; use `std::greater<>` for a min-heap [S018].
- **"`nth_element` sorts the first K."** It only partitions: the front is the right set, unordered [S050].
- **"`nth_element` is guaranteed linear."** It is average O(n); quickselect's worst case is O(n²) [S050].
- **"A heap is always best for K problems."** Sorted input → binary-search window; K ≈ n → sort [S050, S051].

## Summary
- The K signal: top / K-th / closest K / stream / repeatedly take the largest [S059].
- Four tools: sort Θ(n log n); size-K heap O(n log k), O(k), streams; `nth_element` average O(n), unordered sides, mutates; `partial_sort` ≈ n log m, sorted front [S050].
- K largest → min-heap of size K; `priority_queue` is a max-heap, `std::greater<>` flips it; put the full tie order in the comparator [S018, S050].
- K sorted sources → heap of heads, O(N log K) [S050, S018].
- Sorted input → `lower_bound` window, O(log n + K); K ≈ n → just sort [S050, S051].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| Only K items / K-th / closest K / stream / repeatedly the largest [S059] | size-K heap (right orientation), `nth_element`, `partial_sort`, heap of heads for K-way merge [S050, S018] | O(n log k) time, O(k) memory; avg O(n) select [S050] | input already sorted; K ≈ n; one-off K-th with memory to spare | `lower_bound` window O(log n + K); sort; `nth_element` [S050, S051] |

## Practice problems
1. **Slow responses.** A log of 10⁶ response times is read once; report the K-th smallest. *Hint:* P1 — size-K max-heap on the stream; `nth_element` only if the whole log may be held and reordered.
2. **Best averages.** Rows (name, score) with several rows per student; print the K students with the best average. *Hint:* P6 grouping (hash map of sum and count) + P1 heap of size K.
3. **Live scoreboard.** Scores arrive one by one; after each, print the current 3rd best (or "-" while fewer than 3). *Hint:* P1 — size-3 min-heap; its top is the answer.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [215 Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)
- [347 Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [973 K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/)
- [703 Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/)
- [692 Top K Frequent Words](https://leetcode.com/problems/top-k-frequent-words/)
- [658 Find K Closest Elements](https://leetcode.com/problems/find-k-closest-elements/) — the sorted-input counter-example
- [23 Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)
- [295 Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)

## Check questions

### L12-Q1
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: **Which technique?** A product database holds 2·10⁶ ratings in an array in memory; the array may be reordered. Once, you need the value that would stand at position 1 000 if the ratings were listed from highest to lowest. Which method set has the best expected running time?
- options: A) `std::nth_element` with `std::greater{}` at position 999 B) a min-ordered container capped at 1 000 items over all ratings C) sort all ratings descending and index 999 D) a max-ordered container of all ratings, then remove 999 items
- answer: A
- grading: 1 = A. One-off K-th value, in memory, reordering allowed → selection in average O(n) [S050]. B is correct and O(n log k) — the right choice for a stream, slower here. C is Θ(n log n) [S050]. D builds a heap of all n and pops 999 times: O(n + k log n) — not wrong, but not the best for this K and it is the "heap of everything" habit [S050].

### L12-Q2
- subtopic: ST20
- type: true-false
- difficulty: 1
- question: After `std::nth_element(v.begin(), v.begin() + 3, v.end())`, the elements `v[0]`, `v[1]`, `v[2]` are in ascending order.
- answer: False
- grading: 1 = False. `nth_element` puts the right element at position 3 and partitions: everything before it is not greater, but there is no order inside either side [S050]. 0 = True.

### L12-Q3
- subtopic: ST20
- type: short
- difficulty: 1
- question: You keep the 20 **smallest** values of a stream in a heap capped at 20 items. Must that heap be a min-heap or a max-heap? (One word: min or max.)
- answer: max — the top must be the largest of the current 20 winners, so a new value only needs to be compared with it (our derivation from [S050], the mirror of "K largest → min-heap").
- accept: max | max-heap | max heap | maxheap
- grading: 1 = max; 0 = min (the orientation slip this question targets).

### L12-Q4
- subtopic: ST20
- type: explain
- difficulty: 2
- question: Two situations: (1) 10⁹ log lines stream past once and you must report the 100 with the largest latency; (2) 10⁵ numbers in memory and you must output the 90 000 largest in descending order. For each, choose between a size-K heap and a full sort, give the time and memory of your choice, and say why the other loses.
- answer: (1) Size-100 min-heap: O(n log k) = 10⁹ · ~7 steps, O(k) = 100 items of memory. A sort needs all 10⁹ lines in memory and Θ(n log n) — rejected by memory alone [S050]. (2) K = 90 000 is close to n = 10⁵: sort descending and take the first 90 000, Θ(n log n), O(1) extra if sorted in place. A size-K heap gives O(n log k) ≈ O(n log n) anyway, still needs sorting for the output, and has worse constants [S050]. (`partial_sort` with m = 90 000 is also acceptable.)
- grading: 1 = heap for (1) with O(n log k)/O(k) and a memory/stream reason, sort for (2) with "K close to n" reasoning; 0.5 = both choices right but no costs or reasons, or one choice wrong; 0 = sort for the stream and heap "because K".

### L12-Q5
- subtopic: ST20
- type: explain
- difficulty: 2
- question: A min-heap capped at 3 items processes the stream 6, 2, 9, 4, 11, 7, 1 (push; if the size exceeds 3, pop the top). List the heap's contents (as a set) after each value, and say what the top holds at the end.
- answer: 6 → {6}; 2 → {2, 6}; 9 → {2, 6, 9}; 4 → push gives {2, 4, 6, 9}, pop 2 → {4, 6, 9}; 11 → {4, 6, 9, 11}, pop 4 → {6, 9, 11}; 7 → pop 6 → {7, 9, 11}; 1 → {1, 7, 9, 11}, pop 1 → {7, 9, 11}. The top is 7, the 3rd largest value of the stream (our derivation from [S050]; heap operations [S018]).
- grading: 1 = all seven states correct and top = 7 identified as the 3rd largest; 0.5 = final set correct but one intermediate state wrong, or the trace right without explaining the top; 0 = a max-heap trace (ends with the 3 smallest).

### L12-Q6
- subtopic: ST20
- type: exercise
- difficulty: 3
- language: cpp
- question: A depot is at (0, 0). Delivery points are given by integer coordinates; print the indices of the K points closest to the depot, nearest first, comparing **squared** distances (no floating point) and breaking ties by the smaller index. Required: **O(n log k) time and O(k) extra space** with a heap capped at K. Sorting all points (O(n log n)) earns half credit.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  struct Point { int x; int y; };

  std::vector<std::size_t> k_closest(const std::vector<Point>& pts, std::size_t k) {
      // TODO: heap of (squared distance, index) capped at k; its top is the worst kept point
      (void)pts; (void)k;
      return {};
  }

  void print(const std::vector<std::size_t>& v) {
      std::cout << "closest:";
      if (v.empty()) std::cout << " none";
      for (std::size_t i : v) std::cout << ' ' << i;
      std::cout << '\n';
  }

  int main() {
      const std::vector<Point> pts{{3, 4}, {1, 1}, {-2, 2}, {5, 0}, {0, -3}, {2, -2}, {-1, 0}, {4, 4}};
      print(k_closest(pts, 4));
      print(k_closest(pts, 2));
      print(k_closest(pts, 0));
      print(k_closest({{6, 8}, {-8, 6}}, 5));
  }
  ```
- expected:
  ```
  closest: 6 1 2 5
  closest: 6 1
  closest: none
  closest: 0 1
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  struct Point { int x; int y; };

  std::vector<std::size_t> k_closest(const std::vector<Point>& pts, std::size_t k) {
      if (k == 0) return {};
      using Item = std::pair<long long, std::size_t>;          // (squared distance, index)
      std::priority_queue<Item> heap;                           // max-heap: worst kept on top
      for (std::size_t i = 0; i < pts.size(); ++i) {
          const long long dx = pts[i].x, dy = pts[i].y;
          heap.emplace(dx * dx + dy * dy, i);
          if (heap.size() > k) heap.pop();
      }
      std::vector<std::size_t> out;
      while (!heap.empty()) { out.push_back(heap.top().second); heap.pop(); }
      std::ranges::reverse(out);                                // nearest first
      return out;
  }

  void print(const std::vector<std::size_t>& v) {
      std::cout << "closest:";
      if (v.empty()) std::cout << " none";
      for (std::size_t i : v) std::cout << ' ' << i;
      std::cout << '\n';
  }

  int main() {
      const std::vector<Point> pts{{3, 4}, {1, 1}, {-2, 2}, {5, 0}, {0, -3}, {2, -2}, {-1, 0}, {4, 4}};
      print(k_closest(pts, 4));
      print(k_closest(pts, 2));
      print(k_closest(pts, 0));
      print(k_closest({{6, 8}, {-8, 6}}, 5));
  }
  ```
- answer: K **closest** = K smallest distances → a **max**-heap capped at K, ordered by (squared distance, index) so that on equal distance the larger index is evicted first (our derivation from [S050]; `priority_queue` is a max-heap by default [S018]). Pop everything and reverse for nearest-first. Squared distances in `long long` avoid `sqrt` and overflow. O(n log k) time, O(k) space [S050]. Distances: 25, 2, 8, 25, 9, 8, 1, 32 → 6 (1), 1 (2), 2 (8), 5 (8, tie with 2 → smaller index first).
- grading: 1 = correct output with a heap capped at K and correct tie order; 0.5 = correct output by sorting all points, or a heap of all n; 0 = wrong output (e.g. min-heap orientation keeps the farthest), floating-point comparisons that break ties, or doesn't compile.
