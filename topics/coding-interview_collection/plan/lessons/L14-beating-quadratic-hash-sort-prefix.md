---
id: L14
title: "Beating O(n²): hash, sort or prefix sums?"
subtopics: [ST25]
minutes: 60
prerequisites: [L02, L08, L11]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **spot** the nested-loop signal and **name** the bottleneck: an inner search, repeated range sums, or a pairwise comparison;
- **choose** between a hash map/set and sorting using expected vs worst-case cost, memory, output order and whether original indices are needed;
- **apply** canonical keys, counting arrays and the prefix-sums + hash-map pattern to reach O(n);
- **recognise** when neither hashing nor sorting is the best answer (for example an XOR identity that needs O(1) space).

## Theory

Recap (see L02 *Hash tables* and L08 *Sorting*): a hash table gives expected O(1) insert/lookup; comparison sorting costs O(n log n). This lesson is about **choosing** between them — principle 6 of the decision list: "optimise an O(n²) array problem with a hash map/set or sorting" [S059].

### The nested-loop signal
The signal is a first idea with two nested loops over the same array: "is there a pair…", "is there a duplicate…", "does the complement exist…", "group the equal things…" [S059]. Using BUD, the **bottleneck** is almost always the inner loop, which *searches* for something [S005]. There are two standard ways to remove it [S005, S010]:
- **replace the search with a lookup** — keep what you have seen in a hash set/map, so "have I seen x?" is expected O(1);
- **replace the search with order** — sort first, so equal or close items become **neighbours** and one linear scan (or two pointers, L03) finds them.

With n ≈ 10^5 a double loop is ~10^10 steps; the n table asks for O(n log n) or better, which is exactly what hashing or sorting give [S056].

▶ Check: see L14-Q1.

### Hash or sort?
Both remove the inner loop, but they are not interchangeable. The comparison below is our derivation from the cited facts:

| Question | Hash map/set | Sort (+ scan / two pointers) |
|---|---|---|
| Time | expected O(n); a single operation is O(n) in the worst case (collisions) [S039, S038] | O(n log n) worst case with introsort/heapsort/merge sort [S037] |
| Extra memory | O(n) for the table [S039] | O(1)–O(log n) if sorting in place (heapsort, introsort) [S037] |
| Output order | none — iteration order is unspecified (course rule: sort before printing) | sorted output for free |
| "Within distance w", "closest pair" | answers **equality** only | neighbours in sorted order answer it [S021] |
| Original indices | kept (store value → index) | **lost** unless you sort (value, index) pairs [S051] |
| Determinism | worst case depends on the key distribution | always O(n log n) [S037] |

Rules of thumb (ours, from the table): need original positions or a single pass over a stream → hash; need ordered output, little memory, or "close but not equal" → sort.

▶ Check: see L14-Q2 and L14-Q3.

### Canonical keys and counting
"Group things that are equal up to rearrangement" becomes a hash problem once each item is mapped to a **canonical key**: the sorted characters of a word, or its letter-count signature; equal keys mean equal groups [S010]. When the alphabet is small and fixed, a counting array such as `std::array<int, 26>` replaces the hash map entirely: O(c) space for alphabet size c, no hashing at all [S010]. CTCI's anagram check compares either the sorted strings (simple) or the count arrays (faster) [S010].

Cost of a sorted-character key: O(L log L) per word of length L; a count signature costs O(L + c) per word [S010].

▶ Check: see L14-Q5.

### Prefix sums + hash map (extension)
Prefix sums are an **extension** pattern, not one of the ten rules [S058]. Define `prefix[0] = 0` and `prefix[k] = prefix[k−1] + a[k]`; then the sum of a segment is a difference of two prefixes, so each range query costs O(1) after O(n) preprocessing. The trick works for any invertible operation, e.g. XOR [S058].

Combined with a hash map it answers "how many segments sum to K?" in one pass: at position j, every earlier prefix equal to `prefix[j] − K` starts one such segment, so add `count[prefix[j] − K]` and then record `prefix[j]` [S058, S013]. Two hot spots [S058]:
- **seed the map with prefix 0** (count 1) — otherwise segments that start at index 0 are missed;
- use 64-bit sums when values are large.

The same idea works on tree paths (CTCI 4.12: running sum along the root path plus a map of prefix counts, undone on return) [S013]. A sliding window would *not* work here once values can be negative, because growing the window no longer only increases the sum (L03) [S033].

▶ Check: see L14-Q4 and L14-Q6.

### When neither is best
Sometimes an identity beats both. If every value appears twice except one, XOR-ing all values gives the odd one out, because x ^ x = 0 and x ^ 0 = x [S014]: O(n) time, O(1) space, no table, no sort. Likewise, two **already sorted** huge files can be intersected by a merge-style walk with O(1) memory — a hash set would need memory for a whole file (practice problem d).

## Worked examples

### Worked problem 1 — Two readings within w

**Step 1 — Understand.** A sensor writes the timestamps (seconds, integers) of its readings in arbitrary order. Question: are there two readings whose timestamps differ by **at most w**? If yes, print one such pair. Clarifying questions: how many readings (assume up to 10^5)? Can timestamps repeat (yes; a difference of 0 counts)? Is w ≥ 0? Which pair to print if several (we print the first in sorted order)? The detail that matters is **"at most w"**: closeness, not equality [S005].

**Step 2 — Examples.** `{50, 12, 33, 90, 41, 7}`. Sorted: 7, 12, 33, 41, 50, 90; neighbour gaps 5, 21, 8, 9, 40. With w = 5 → yes (7, 12); with w = 4 → no. Edge inputs for step 6: fewer than two readings, two equal timestamps, w = 0.

**Step 3 — Break down & design.**
- *Signals:* "two readings" (pairs) over an unordered array with n up to 10^5 → the nested loop is 5·10^9 pair checks, too slow by the n table [S056]; "differ by at most w" → a closeness test.
- *Candidates:* (a) P6 with a **hash set** of timestamps; (b) P6 with **sorting** + a neighbour scan [S059].
- *Rejected:* the hash set answers "is t − d present?" for one d at a time; to test "within w" it must probe 2w + 1 values per reading, O(n·w), which explodes when w is large [S039]. Sorting makes close values adjacent: if any pair is within w, then some **adjacent** pair in sorted order is too (the gap to the nearest neighbour is never larger) [S021].
- *BCR:* every reading must be read, O(n); sorting gives O(n log n), which is fine for 10^5 [S056].
- *Outline:* copy, sort, scan neighbours, stop at the first gap ≤ w.

**Step 4 — Analyze.** n readings: brute force O(n²) time, O(1) space; sort + scan O(n log n) time, O(n) for the copy (O(1) if the caller lets us sort in place) [S037].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <optional>
#include <utility>
#include <vector>

// First pair (in sorted order) of timestamps that differ by at most w.
std::optional<std::pair<int, int>> close_pair(std::vector<int> t, int w) {  // by value: we sort a copy
    if (t.size() < 2) return std::nullopt;                                   // edge case first
    std::ranges::sort(t);
    for (std::size_t i = 1; i < t.size(); ++i)
        if (t[i] - t[i - 1] <= w) return std::pair{t[i - 1], t[i]};
    return std::nullopt;
}

int main() {
    const std::vector<int> stamps{50, 12, 33, 90, 41, 7};
    for (int w : {5, 4}) {
        std::cout << "w=" << w << ": ";
        if (auto p = close_pair(stamps, w))
            std::cout << "yes (" << p->first << ", " << p->second << ")\n";
        else
            std::cout << "no\n";
    }
}
```

**Step 6 — Test.** *Conceptual:* the loop compares only neighbours, which is enough because of the sorted order. *Weird-looking code:* the parameter is taken by value on purpose — the caller's data is not reordered. *Hot spots:* `i` starts at 1 so `t[i − 1]` is valid; `std::size_t` counts upwards, so no unsigned-underflow loop [S005]. *Small / special cases:* one reading → no; two equal stamps with w = 0 → yes. Output:
```
w=5: yes (7, 12)
w=4: no
```

### Worked problem 2 — Longest run of consecutive integers

**Step 1 — Understand.** Given unsorted integers, find the length of the longest set of values that form a run x, x+1, …, x+L−1 (positions in the array do not matter), and its first value. Clarifying questions: duplicates (count once)? Empty input (length 0)? Ties (print the smallest start)? n up to 10^6?

**Step 2 — Examples.** `{14, 3, 15, 2, 100, 4, 13, 16, 1, 5}`: runs 1–5 (length 5), 13–16 (length 4), 100 (length 1). Answer: 5, from 1. Edge inputs: empty, all equal, two runs of equal length.

**Step 3 — Break down & design.**
- *Signals:* "consecutive values" over an **unsorted** array; n up to 10^6 → O(n log n) or O(n) [S056].
- *Candidates:* (a) P6 **sort** and scan for steps of +1 (skipping duplicates); (b) P6 **hash set**: start a count only at an x whose x − 1 is absent, then walk x+1, x+2, … [S059].
- *Rejected:* the brute force "for each x, search for x+1, x+2, … by scanning the array" is O(n²) or worse. Between the two candidates neither is wrong: sorting is O(n log n) and needs no extra memory if we may reorder the data; the hash set is O(n) *expected* but uses O(n) memory and has an O(n) per-operation worst case [S039, S037]. We implement both and compare.
- *BCR:* O(n) — every value must be seen.
- *Outline (hash):* put all values in an `std::unordered_set`; for each value x of the input with x − 1 absent, walk up while x + len is present; keep the best (longest, then smallest start).

**Step 4 — Analyze.** n values: sort version O(n log n) time; hash version O(n) expected time — each value is visited by the inner walk at most once, because a walk starts only at the bottom of a run — and O(n) space [S039].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <unordered_set>
#include <utility>
#include <vector>

using Run = std::pair<int, int>;  // {length, first value}

bool better(const Run& a, const Run& b) {          // longer wins; tie -> smaller start
    return a.first > b.first || (a.first == b.first && a.second < b.second);
}

Run by_sort(std::vector<int> v) {
    if (v.empty()) return {0, 0};
    std::ranges::sort(v);
    Run best{1, v[0]};
    int len = 1, start = v[0];
    for (std::size_t i = 1; i < v.size(); ++i) {
        if (v[i] == v[i - 1]) continue;              // duplicate: run unchanged
        if (v[i] == v[i - 1] + 1) ++len;
        else { len = 1; start = v[i]; }
        if (better({len, start}, best)) best = {len, start};
    }
    return best;
}

Run by_hash(const std::vector<int>& v) {
    if (v.empty()) return {0, 0};
    const std::unordered_set<int> seen(v.begin(), v.end());
    Run best{0, 0};
    for (int x : v) {                                // iterate the vector, not the set: deterministic
        if (seen.contains(x - 1)) continue;          // not the bottom of a run
        int len = 1;
        while (seen.contains(x + len)) ++len;
        if (better({len, x}, best)) best = {len, x};
    }
    return best;
}

int main() {
    const std::vector<int> values{14, 3, 15, 2, 100, 4, 13, 16, 1, 5};
    const auto [ls, fs] = by_sort(values);
    const auto [lh, fh] = by_hash(values);
    std::cout << "sort: " << ls << " (from " << fs << ")\n";
    std::cout << "hash: " << lh << " (from " << fh << ")\n";
}
```

**Step 6 — Test.** *Conceptual:* both functions use the same tie rule, so they must agree. *Weird-looking code:* the hash loop iterates the input vector — iterating an `unordered_set` would make tie-breaking depend on an unspecified order. *Hot spots:* `x + len` could overflow for values near `INT_MAX` (state the range assumption); duplicates in the sort version must not reset the run. *Small / special cases:* `{7, 7, 7}` → 1 from 7 in both. Output:
```
sort: 5 (from 1)
hash: 5 (from 1)
```
Refactor note: if the data may be reordered and memory is tight, prefer the sort version [S037].

### Worked problem 3 — Longest balanced 0/1 segment

**Step 1 — Understand.** A line of 0/1 flags (for example pass/fail results). Find the longest contiguous segment with as many 0s as 1s; print its length and start index. Clarifying questions: empty input (0)? Ties (earliest start)? n up to 10^6 → O(n) wanted.

**Step 2 — Examples.** `{1, 1, 0, 1, 0, 0, 1, 1, 1}`. Map 0 → −1: `1 1 −1 1 −1 −1 1 1 1`; prefixes (with prefix[0] = 0): `0 1 2 1 2 1 0 1 2 3`. Equal prefixes at positions 0 and 6 → segment [0, 6) of length 6. Other pairs (1 and 7, 2 and 8) also give 6 but start later. Edge inputs: all ones (0), `{0, 1}` (2), empty (0).

**Step 3 — Break down & design.**
- *Signals:* "contiguous segment" + "equal counts" → a segment property that is a **difference of prefixes**; values effectively ±1, so a sliding window has no monotone rule to shrink it [S033].
- *Candidates:* (a) brute force over all segments with a running tally, O(n²); (b) **prefix sums + hash map** of the *first* index where each prefix value appeared (extension pattern [S058]).
- *Rejected:* sorting — it destroys the "contiguous" structure; positions matter here [S051]. The O(n²) brute force is kept only as a checker.
- *BCR:* O(n).
- *Outline:* running sum p (1 → +1, 0 → −1); map `first[p]` seeded with `first[0] = 0`; at position i, if p was seen at j, the segment [j, i) is balanced; keep the longest, updating only on a strictly longer one.

**Step 4 — Analyze.** n flags: brute O(n²) time, O(1) space; prefix + hash O(n) expected time, O(n) space for the map. (Since p ∈ [−n, n], a `std::vector<int>` of size 2n+1 would also work — a counting array instead of a hash map, as in *Canonical keys* [S010].)

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <unordered_map>
#include <vector>

struct Seg { int length; int start; };

Seg brute(const std::vector<int>& a) {
    Seg best{0, 0};
    for (std::size_t i = 0; i < a.size(); ++i) {
        int tally = 0;
        for (std::size_t j = i; j < a.size(); ++j) {
            tally += a[j] == 1 ? 1 : -1;
            const int len = static_cast<int>(j - i + 1);
            if (tally == 0 && len > best.length) best = {len, static_cast<int>(i)};
        }
    }
    return best;
}

Seg prefix_hash(const std::vector<int>& a) {
    std::unordered_map<int, int> first{{0, 0}};   // seed: prefix 0 at position 0
    Seg best{0, 0};
    int p = 0;
    for (int i = 1; i <= static_cast<int>(a.size()); ++i) {
        p += a[static_cast<std::size_t>(i - 1)] == 1 ? 1 : -1;
        if (auto it = first.find(p); it != first.end()) {
            if (i - it->second > best.length) best = {i - it->second, it->second};
        } else {
            first[p] = i;                          // keep only the FIRST occurrence
        }
    }
    return best;
}

int main() {
    const std::vector<int> flags{1, 1, 0, 1, 0, 0, 1, 1, 1};
    const Seg b = brute(flags);
    const Seg h = prefix_hash(flags);
    std::cout << "brute: " << b.length << " (start " << b.start << ")\n";
    std::cout << "prefix+hash: " << h.length << " (start " << h.start << ")\n";
}
```

**Step 6 — Test.** *Conceptual:* equal prefixes at j < i mean the segment [j, i) sums to 0, i.e. equal counts. *Weird-looking code:* the map stores only the first index of each prefix — overwriting it would shorten segments. *Hot spots:* the seed `{0, 0}` (without it, segments starting at 0 are lost [S058]); the strict `>` gives the earliest start among ties in both functions. *Small / special cases:* `{1, 1}` → 0; `{0, 1}` → 2 (start 0). Output:
```
brute: 6 (start 0)
prefix+hash: 6 (start 0)
```

## Common misconceptions
- **"Hash lookups are always O(1)."** Expected O(1); a single operation is O(n) in the worst case [S039].
- **"Hashing always beats sorting."** Sorting wins on memory (in place), ordered output and a guaranteed worst case [S039, S037].
- **"Sorting keeps the original positions."** It loses them; sort (value, index) pairs or use a hash map when indices are the output [S051].
- **"The prefix map needs no seed."** Without prefix 0 (count 1 / first index 0), segments starting at the first element are missed [S058].
- **"I can print the hash set's contents as the answer."** Iteration order is unspecified; sort the output first (course rule).

## Summary
- Nested loop over one array → the inner loop is a search; remove it with a lookup (hash) or with order (sort) [S005, S059].
- Hash: expected O(n), O(n) memory, no order, keeps indices; sort: O(n log n), in place, ordered, neighbours for closeness [S039, S037].
- Canonical keys (sorted letters, count signatures) turn "equal up to rearrangement" into a hash key; small alphabets use counting arrays [S010].
- Prefix sums + hash map: count earlier prefixes equal to current − K; seed with 0; also for XOR [S058, S013].
- Identities (XOR) and merge-walks over sorted data can beat both on memory [S014].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| Two nested loops over one array: pair / duplicate / complement / group / segment sum | hash map/set (lookup), or sort + scan / two pointers, or prefix sums + hash map | O(n) expected / O(n log n) | "within w" or ordered output (hash fails); indices needed (sort loses them); O(1) memory | sort for closeness and order; hash or (value, index) pairs for indices; identity (XOR) or merge-walk for O(1) memory |

## Practice problems
- **(a) First repeat.** Order IDs arrive one by one; report the first ID that has appeared before, reading as little of the stream as possible. *Hint:* P6 — hash set, stop at the first hit.
- **(b) Same parts.** Group product codes that are rearrangements of each other's characters. *Hint:* P6 — canonical key (sorted characters or count signature).
- **(c) Masked segments.** Count segments of a sensor log whose XOR equals a given mask. *Hint:* extension — prefix XOR + hash map of counts [S058].
- **(d) Common lines.** Two huge files of sorted integers; print the values in both, using O(1) extra memory. *Hint:* not hash — a merge-style two-pointer walk over sorted input.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [1 — Two Sum](https://leetcode.com/problems/two-sum/) (Easy)
- [217 — Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (Easy)
- [242 — Valid Anagram](https://leetcode.com/problems/valid-anagram/) (Easy)
- [49 — Group Anagrams](https://leetcode.com/problems/group-anagrams/) (Medium)
- [349 — Intersection of Two Arrays](https://leetcode.com/problems/intersection-of-two-arrays/) (Easy)
- [128 — Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) (Medium)
- [560 — Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) (Medium)
- [238 — Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) (Medium)
- [136 — Single Number](https://leetcode.com/problems/single-number/) (Easy)

## Check questions

### L14-Q1
- subtopic: ST25
- type: mcq
- difficulty: 2
- question: **Which technique?** A depot records the weights of 200,000 parcels (integers up to 10^9) in arrival order. The loader asks whether two different parcels weigh exactly 1,000,000 together, and if so, at which two positions in the arrival list they are. Which method set fits best?
- options: A) Sort the weights, move two pointers inward from both ends, and report the positions in the sorted array B) One pass with a hash map from weight to arrival position, looking up 1,000,000 − w before inserting w C) Two nested loops over all pairs of parcels D) For each parcel, binary-search the arrival list for its complement
- answer: B
- grading: 1 = B: one pass, expected O(n), and the map keeps the original positions [S039, S059]. A finds the pair but reports sorted positions — sorting loses the original indices unless (value, index) pairs are sorted [S051]; C is ~2·10^10 checks, too slow for n = 2·10^5 [S056]; D breaks binary search's precondition (the list is unsorted) [S051].

### L14-Q2
- subtopic: ST25
- type: explain
- difficulty: 2
- question: Two lists of 10^6 integers each must be reduced to the distinct values that occur in both, printed in increasing order, on an embedded device with very little spare RAM. Compare a hash-set approach with a sort-based approach on (1) time, (2) extra memory, (3) worst case and (4) output order, and choose one.
- answer: Hash: put list A in an `unordered_set`, scan B — expected O(a + b) time, but O(a) extra memory, an O(n) per-operation worst case, and the result must still be sorted (O(r log r)) because hash iteration order is unspecified [S039]. Sort: sort both in place (O((a + b) log(a + b)), O(1)–O(log n) extra with heapsort/introsort) and walk them with two pointers, which yields the common values already in order and skips duplicates easily; guaranteed worst case [S037]. With little RAM and ordered output required, choose **sort + merge walk**; the hash approach would be the choice only if memory were plentiful and order did not matter.
- grading: 1 = all four criteria compared correctly and sort chosen with the memory/order reasons; 0.5 = correct choice with two or three criteria, or all criteria but hash chosen without addressing memory; 0 = claims hashing is always better or wrong costs.

### L14-Q3
- subtopic: ST25
- type: true-false
- difficulty: 1
- question: `std::unordered_set<int>::contains` runs in O(1) time even in the worst case.
- answer: False
- grading: 1 = False. Lookup is O(1) on average (expected) but O(n) in the worst case, when many keys collide [S039, S038].

### L14-Q4
- subtopic: ST25
- type: short
- difficulty: 2
- question: Trace the prefix-sum + hash-map count of segments with sum K = 3 on `{1, 2, -1, 2, -2, 3}`. The map starts as {0: 1}; at each element add it to the running sum p, add `count[p − 3]` to the answer, then increment `count[p]`. What is the final answer?
- accept: 4
- answer: 4. Running sums: 1, 3, 2, 4, 2, 5. Lookups of p − 3: −2 → 0; 0 → 1 (segment `1 2`); −1 → 0; 1 → 1 (`2 -1 2`); −1 → 0; 2 → 2 (p = 2 was recorded twice: segments `2 -2 3` and `3`). Total 0 + 1 + 0 + 1 + 0 + 2 = 4 [S058].
- grading: 1 = 4; 0 = 3 (either the {0: 1} seed was forgotten, losing segment `1 2`, or the repeated prefix value 2 was counted once).

### L14-Q5
- subtopic: ST25
- type: short
- difficulty: 2
- question: n words, each of length at most L (lowercase), are grouped by using each word's **sorted letters** as the key of a hash map. Give the expected time in Big O using n and L.
- accept: O(n L log L) | O(nL log L) | O(n*L*log L) | O(n * L * log L) | O(n·L·log L) | O(n·L log L) | O(n L logL) | O(nLlogL) | O(n*L*logL) | O(n L log(L)) | O(n*L*log(L))
- answer: O(n·L·log L) expected: sorting each word costs O(L log L), and hashing/comparing the key costs O(L), dominated by the sort; the map operations are expected O(1) each [S010, S039]. A 26-entry count signature instead of sorting brings it to O(n·L) (plus O(26) per key) [S010].
- grading: 1 = O(n·L·log L) in any equivalent notation; 0.5 = O(n·L) with the count-signature explanation (correct for a different key); 0 = O(n log n) or O(n²).

### L14-Q6
- subtopic: ST25
- type: exercise
- difficulty: 3
- language: cpp
- question: Count the contiguous segments whose XOR equals a given value x, in O(n) expected time and O(n) extra space (no double loop). Fill in `count_xor_segments`. The program prints the count for two test arrays.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long count_xor_segments(const std::vector<int>& a, int x) {
      // your code: prefix XOR + hash map of counts
      return 0;
  }

  int main() {
      std::cout << "x=4: " << count_xor_segments({5, 1, 4, 3, 7, 2, 6}, 4) << '\n';
      std::cout << "x=8: " << count_xor_segments({8, 8, 8}, 8) << '\n';
  }
  ```
- expected:
  ```
  x=4: 6
  x=8: 4
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  long long count_xor_segments(const std::vector<int>& a, int x) {
      std::unordered_map<int, long long> count{{0, 1}};   // seed: empty prefix
      long long total = 0;
      int p = 0;
      for (int v : a) {
          p ^= v;
          if (auto it = count.find(p ^ x); it != count.end()) total += it->second;
          ++count[p];
      }
      return total;
  }

  int main() {
      std::cout << "x=4: " << count_xor_segments({5, 1, 4, 3, 7, 2, 6}, 4) << '\n';
      std::cout << "x=8: " << count_xor_segments({8, 8, 8}, 8) << '\n';
  }
  ```
- answer: XOR is its own inverse, so the XOR of segment (i, j] is `p[j] ^ p[i]`; it equals x exactly when `p[i] = p[j] ^ x`. Keep counts of earlier prefix XORs (seeded with 0 → 1) and add `count[p ^ x]` at each step: O(n) expected time, O(n) space [S058, S014]. For `{8, 8, 8}` the segments are the three single 8s and the whole array.
- grading: 1 = correct output, single pass with a seeded hash map (or equivalent array), no double loop; 0.5 = correct output with an O(n²) double loop; 0 = wrong output (a missing seed loses the segments that start at index 0) or doesn't compile.
