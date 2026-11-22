---
id: L02
title: "Arrays, strings & hash tables"
subtopics: [ST03, ST02, ST01]
minutes: 60
prerequisites: [L01]
---
> **Method card** (from L01): 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze · 5 Implement · 6 Test (concept → weird code → hot spots → small → special) [S001, S005]

## Objectives
By the end you can:
- **explain** how a chained hash table works, its average vs worst-case cost, load factor and resizing, and **compare** it with open addressing;
- **choose** between a counting array, `std::unordered_map`/`set` and `std::map`/`set`, stating the character-set assumption;
- **apply** prefix sums + a hash map to count subarrays with a given sum, negatives included;
- **explain** amortized O(1) append and the quadratic cost of naive string building, and **use** `reserve`/`+=`.

## Theory

### Hash tables inside
A hash table turns a key into a **hash code**, maps the code to a **bucket** (`hash % capacity`), and in the chaining design stores a list of (key, value) entries per bucket [S010]. Collisions are unavoidable — there are infinitely many keys and finitely many buckets — so the entry must keep its key to tell colliding keys apart [S010, S016]. With a good hash and few collisions, lookup is O(1) on **average**; in the worst case every key lands in one chain and lookup is O(n) [S010, S018, S039]. Hashing a string key itself costs O(length) [S010].

The **load factor** α = n/m (entries / buckets) controls speed: lower α, faster operations [S039]. When α crosses a threshold the table rehashes into about twice as many buckets; because of the doubling, the occasional O(n) rehash averages out to **amortized O(1)** per insert [S039, S038]. One textbook analysis keeps α ≤ 1 and shows that any sequence of m inserts/removes spends O(m) in total on resizing [S038].

**Open addressing** stores every entry in the bucket array itself and, on a collision, follows a probe sequence: linear probing (step 1 — cache-friendly but forms long runs, *primary clustering*), quadratic probing, or double hashing (a second hash gives the step) [S039]. It cannot exceed α = 1 (practical maximum about 0.6–0.75), while chaining degrades gradually [S039].

Two facts you will meet but that are **[unsourced]** in this course and not tested: deleting under open addressing needs a "tombstone" marker so later probes keep going; and `std::unordered_map` exposes a bucket interface (`bucket_count`, `load_factor`), which in practice steers implementations towards chaining.

▶ Check: L02-Q1

### Choosing the container
| Need | C++ choice | Cost |
|---|---|---|
| Lookup/count by key, order irrelevant | `std::unordered_map` / `unordered_set` | O(1) average, O(n) worst [S018] |
| Keys in sorted order, range queries | `std::map` / `std::set` (balanced tree) | O(log n), ordered iteration [S010, S018] |
| Small known alphabet | `std::array<int, 26>` or `<int, 256>` counting table | O(1) per access, O(c) space, c = alphabet size [S010] |

Always **ask about the character set** — ASCII (128), extended (256) or Unicode — and about case and whitespace; the answer changes the table size and the complexity statement [S010].

C++ trap: `m[key]` on a missing key **inserts** a default-constructed value (an insertion that may even trigger a rehash) [S018]. To test membership use `find`, `contains` (C++20) or `count`.

▶ Check: L02-Q2

### Amortized growth and string building
A dynamic array that **doubles** its capacity when full has occasional O(n) appends, but the copies for n appends total 1 + 2 + 4 + … < 2n, so each append is **amortized O(1)** [S004, S010, S040]. Growing by a **constant** amount instead (say +1 or +100 slots) gives O(n) amortized per append — geometric growth is essential [S040]. "Amortized" is a guarantee over *any* sequence of operations; it involves no probability and is not an average over random inputs [S038, S040].

The same arithmetic explains string building. Joining n words of length x with `s = s + w` copies x + 2x + … + nx characters: O(x·n²) [S010]. In C++, `s = s + w` also builds a temporary; `s += w` (or `append`) on one string, ideally after `s.reserve(total)`, is linear overall [S010]. `std::vector::push_back` is the amortized-doubling array, and `reserve()` pre-sizes it [S010].

▶ Check: L02-Q5

### Prefix sums meet hashing
Let `prefix[j]` be the sum of the first j elements. A subarray `i..j-1` sums to k exactly when `prefix[j] − prefix[i] = k` [S013]. So while scanning, keep a hash map *prefix value → how many times seen*; at each position, the number of earlier prefixes equal to `current − k` is the number of subarrays ending here with sum k. CTCI uses this trick on root-to-node paths of a tree (ch. 4) [S013]; here it is the array version. It works with **negative numbers**, unlike a sliding window, whose shrink-from-the-left rule relies on sums growing monotonically as the window grows (L03) [S033].

▶ Check: L02-Q4

## Worked problems

### Worked problem 1 — Group anagrams
**Step 1 — Understand.** Input: a list of w words, each of length ≤ s. Output: the words grouped so that each group holds rearrangements of the same letters. Questions [S010, S005]: lowercase ASCII only? (yes) Output order? (unspecified — we fix it: words inside a group sorted, groups sorted by their first word, so the output is deterministic) Duplicates? (none here).

**Step 2 — Examples.** `{"listen","stone","silent","notes","enlist","tones","apple"}`. By hand: sorting the letters of each word gives `eilnst`, `enost`, `eilnst`, `enost`, `eilnst`, `enost`, `aelpp` — words with the same sorted form belong together. Edge inputs: empty list; a single word; all words in one group.

**Step 3 — Break down & design.** *Brute force:* compare every pair of words by sorted copies and union them — O(w²) comparisons. *Simplify & generalize* [S005]: "are two words anagrams?" is solved by a canonical form (sorted letters, or a 26-count signature [S010]); generalize from a pair to a group by using that canonical form as a **hash-map key**: `unordered_map<string, vector<string>>`. *BCR:* O(w·s) — every character must be read. The sorted-key version is O(w·s log s); a count signature would reach O(w·s). *Walk-through:* for each word compute the key, append the word to `groups[key]`; afterwards copy groups out and sort (unordered iteration order is unspecified).

**Step 4 — Analyze.** Brute: O(w²·s log s) time (each comparison sorts two words). Hash grouping: O(w·s log s) to build keys plus O(w·s) for hashing; the final output sort adds O(w log w · s) — needed only for deterministic printing. Space O(w·s) [S004, S010].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

std::vector<std::vector<std::string>> group_anagrams(const std::vector<std::string>& words) {
    std::unordered_map<std::string, std::vector<std::string>> groups;
    for (const auto& w : words) {
        std::string key = w;
        std::ranges::sort(key);              // canonical form
        groups[key].push_back(w);            // operator[] insertion is intended here
    }
    std::vector<std::vector<std::string>> out;
    out.reserve(groups.size());
    for (auto& [key, g] : groups) {
        std::ranges::sort(g);                // deterministic inside a group
        out.push_back(std::move(g));
    }
    std::ranges::sort(out);                  // deterministic group order (lexicographic)
    return out;
}

int main() {
    const std::vector<std::string> words{"listen", "stone", "silent", "notes", "enlist", "tones", "apple"};
    for (const auto& g : group_anagrams(words)) {
        for (std::size_t i = 0; i < g.size(); ++i)
            std::cout << (i ? " " : "") << g[i];
        std::cout << '\n';
    }
}
```
Output:
```
apple
enlist listen silent
notes stone tones
```

**Step 6 — Test.** *Conceptual:* `groups[key]` deliberately inserts — the one place where `operator[]`'s insertion is what we want [S018]. *Hot spot:* printing straight from the `unordered_map` would give an unspecified order; we sort first. *Small/special cases:* `{}` → no lines; `{"a"}` → `a`; `{"ab","ba"}` → one group. Refactor: a 26-count key would remove the `s log s` factor.

### Worked problem 2 — Count subarrays with sum k
**Step 1 — Understand.** Input: n integers (**negatives allowed**) and k. Output: the number of contiguous, non-empty subarrays whose sum is k. Questions: can sums overflow `int`? (use `long long`) Is an empty array valid? (yes → 0) [S001, S005]

**Step 2 — Examples.** `{1, 2, 3, -2, 2, 1}`, k = 3. Prefix sums (with the leading 0): 0, 1, 3, 6, 4, 6, 7. Every pair of prefixes (earlier, later) that differ by 3 is one subarray: (0,3) → `[1,2]`; (3,6) → `[3]`; (1,4) → `[2,3,-2]`; (3, the second 6) → `[3,-2,2]`; (4,7) → `[2,1]` → **5**. Listing by hand was slow and error-prone; the prefix view is already the algorithm. Edge inputs: `{}` with k = 0; `{0, 0}` with k = 0 (three subarrays: `[0]`, `[0]`, `[0,0]`).

**Step 3 — Break down & design.** *Brute force:* for each start, extend the end and keep a running sum — O(n²). *BUD — duplicated work* [S005]: every start re-adds the same elements; prefix sums compute them once, and a hash map of prefix counts turns "how many earlier i have prefix[i] = current − k?" into one O(1) average lookup [S013]. *BCR:* O(n). *Walk-through:* `count[0] = 1` (the empty prefix); for each element: `sum += x; answer += count[sum − k]; ++count[sum];` — look up **before** inserting the current prefix.

**Step 4 — Analyze.** Brute O(n²) time, O(1) space. Prefix + hash: O(n) average time, O(n) space [S004, S010].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <unordered_map>
#include <vector>

long long brute(const std::vector<int>& a, long long k) {
    long long count = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        long long sum = 0;
        for (std::size_t j = i; j < a.size(); ++j) {
            sum += a[j];
            if (sum == k) ++count;
        }
    }
    return count;
}

long long prefix_hash(const std::vector<int>& a, long long k) {
    std::unordered_map<long long, long long> seen{{0, 1}};   // empty prefix: hot spot
    long long sum = 0, count = 0;
    for (int x : a) {
        sum += x;
        if (auto it = seen.find(sum - k); it != seen.end()) count += it->second;
        ++seen[sum];                                         // insert after lookup
    }
    return count;
}

int main() {
    const std::vector<int> a{1, 2, 3, -2, 2, 1};
    std::cout << "brute: " << brute(a, 3) << '\n';
    std::cout << "prefix+hash: " << prefix_hash(a, 3) << '\n';
    std::cout << "empty: " << prefix_hash({}, 0) << '\n';
    std::cout << "zeros: " << prefix_hash({0, 0}, 0) << '\n';
}
```
Output:
```
brute: 5
prefix+hash: 5
empty: 0
zeros: 3
```

**Step 6 — Test.** *Conceptual:* lookup before insert, otherwise k = 0 would count the empty subarray at every position. *Hot spot:* the seed `{0, 1}` — drop it and every subarray starting at index 0 is missed. *Small/special:* the empty and all-zero cases in `main`; the brute force cross-checks the optimized answer [S005].

### Worked problem 3 — Why amortized O(1)?
**Step 1 — Understand.** Measure the element copies a growable array performs for 16 pushes, starting at capacity 1, under two growth policies: double, or +1. We count copies ourselves; `std::vector::capacity()` growth is implementation-defined, so it is not printed.

**Step 2 — Examples.** Doubling: resizes happen when pushing elements 2, 3, 5, 9, copying 1, 2, 4, 8 elements.

**Step 3 — Break down & design.** One class with a growth policy; `push` copies the old elements into a new buffer whenever size = capacity.

**Step 4 — Analyze (before running).** Doubling: 1 + 2 + 4 + 8 = 15 copies — fewer than 16, so O(1) amortized per push [S004, S040]. Grow by one: every push after the first copies all existing elements: 1 + 2 + … + 15 = 15·16/2 = 120 — O(n) per push, O(n²) in total [S040].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <memory>
#include <utility>

class GrowArray {
public:
    explicit GrowArray(bool doubling) : doubling_(doubling), data_(std::make_unique<int[]>(1)) {}

    void push(int value) {
        if (size_ == cap_) {
            std::size_t new_cap = doubling_ ? cap_ * 2 : cap_ + 1;
            auto bigger = std::make_unique<int[]>(new_cap);
            for (std::size_t i = 0; i < size_; ++i) { bigger[i] = data_[i]; ++copies_; }
            data_ = std::move(bigger);
            cap_ = new_cap;
        }
        data_[size_++] = value;
    }
    long long copies() const { return copies_; }

private:
    bool doubling_;
    std::unique_ptr<int[]> data_;
    std::size_t size_ = 0, cap_ = 1;
    long long copies_ = 0;
};

int main() {
    GrowArray dbl(true), one(false);
    for (int i = 0; i < 16; ++i) { dbl.push(i); one.push(i); }
    std::cout << "doubling: " << dbl.copies() << " copies for 16 pushes\n";
    std::cout << "grow-by-one: " << one.copies() << " copies for 16 pushes\n";
}
```
Output:
```
doubling: 15 copies for 16 pushes
grow-by-one: 120 copies for 16 pushes
```

**Step 6 — Test.** The printed numbers equal the step-4 sums. Try 1024 pushes: doubling gives 1023 copies, grow-by-one 523 776 — linear vs quadratic [S040]. The C analogue is a `realloc` growth strategy [S010].

## Common misconceptions
- "Hash lookup is always O(1)." Average only; worst case O(n) [S010, S039].
- "Amortized = average over random inputs." It is a bound over any sequence [S038, S040].
- "Any growth policy gives amortized O(1)." Constant increments give O(n) per append [S040].
- "`m[key]` is a harmless read." It inserts a default value when the key is missing [S018].
- "A sliding window works for any subarray-sum problem." Not with negative numbers [S033].
- "No need to ask about the character set." It decides the table size and the complexity [S010].
- "`s = s + w` in a loop is linear." It is O(x·n²) [S010].

## Summary
- Chained hash table: hash → bucket → chain; average O(1), worst O(n); resize by doubling ⇒ amortized O(1); open addressing probes inside the array and needs α < 1 [S010, S038, S039].
- Pick `unordered_*` for lookup, `map`/`set` for order, a counting array for a known small alphabet — after asking about the character set [S010, S018].
- `operator[]` inserts; use `find`/`contains` to test [S018].
- Doubling growth gives amortized O(1); constant growth and `s = s + w` loops are quadratic [S004, S010, S040].
- Prefix sums + a map of prefix counts count subarrays with sum k in O(n), negatives included; seed with prefix 0 [S013].

## Practice problems
(a) Find the index of the first character that occurs exactly once in a log line. *Hint: counting array, two passes.* (→ L02-Q3)
(b) Given two shopping lists, print the items that appear on both, sorted. *Hint: hash set, then sort the output.*
(c) Find the length of the longest run of consecutive integers present in an unsorted array. *Hint: hash set; start counting only at numbers whose predecessor is absent — O(n).* (→ L02-Q6)

## Check questions

### L02-Q1
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: A chained hash table holds n entries and a terrible hash function sends every key to the same bucket. What is the cost of one lookup?
- options: A) O(1) — hash tables are constant-time B) O(log n) C) O(n) D) O(1) amortized because of resizing
- answer: C
- grading: 1 = C. All entries sit in one chain, which is scanned linearly: the O(n) worst case [S010, S039]. A is the "always O(1)" misconception; D confuses amortized resizing with lookup cost.

### L02-Q2
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: For `std::unordered_map<std::string, int> m;`, the test `if (m["cpu"] == 0) { ... }` leaves the map unchanged when `"cpu"` is not a key.
- answer: False
- grading: 1 = False: `operator[]` inserts `{"cpu", 0}` (an insertion that may rehash); use `m.contains("cpu")` or `find` [S018]. 0.5 = False without reason.

### L02-Q3
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: Practice problem (a): return the index of the first character that occurs **exactly once** in a string of ASCII characters, or -1 if there is none. Use a counting array (`std::array<int, 256>`), two passes, O(n) time and O(1) extra space (256 counters).
- starter:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <string_view>

  int first_unique(std::string_view s) {
      // your code
      return -1;
  }

  void show(std::string_view s) {
      int i = first_unique(s);
      if (i < 0) std::cout << "first unique: none\n";
      else std::cout << "first unique: " << i << " (" << s[static_cast<std::size_t>(i)] << ")\n";
  }

  int main() {
      show("abacabad");
      show("aabb");
  }
  ```
- expected:
  ```
  first unique: 3 (c)
  first unique: none
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <string_view>

  int first_unique(std::string_view s) {
      std::array<int, 256> count{};
      for (char c : s) ++count[static_cast<unsigned char>(c)];      // pass 1: count
      for (std::size_t i = 0; i < s.size(); ++i)                    // pass 2: first count == 1
          if (count[static_cast<unsigned char>(s[i])] == 1) return static_cast<int>(i);
      return -1;
  }

  void show(std::string_view s) {
      int i = first_unique(s);
      if (i < 0) std::cout << "first unique: none\n";
      else std::cout << "first unique: " << i << " (" << s[static_cast<std::size_t>(i)] << ")\n";
  }

  int main() {
      show("abacabad");
      show("aabb");
  }
  ```
- answer: Count every character in a 256-entry table, then scan again and return the first index whose count is 1. O(n) time, O(c) = O(1) space for a fixed alphabet [S010]. Cast `char` to `unsigned char` before indexing — plain `char` may be signed.
- grading: 1 = counting table, two passes, correct output; 0.5 = correct output but O(n²) (re-count per character) or indexing with a possibly negative `char`; 0 = wrong output or doesn't compile.

### L02-Q4
- subtopic: ST03
- type: short
- difficulty: 2
- question: The prefix-sum + hash-map counter for "subarrays with sum k" is run on `{2, -2, 2}` with k = 0 — but the programmer **forgot to seed** the map with prefix 0 → count 1. What number does the buggy version return? (The correct answer is 2.)
- answer: 1. Prefixes after each element: 2, 0, 2. Without the seed, the prefix 0 at position 2 finds no earlier 0, so `[2, -2]` is missed; only the repeated prefix 2 (`[-2, 2]`) is counted [S013].
- accept: 1 | one
- hint: Write down the prefix after each element and look up "current − k" before inserting.
- grading: 1 = 1, ideally naming the missed subarray `[2, -2]`; 0 = any other number.

### L02-Q5
- subtopic: ST02
- type: explain
- difficulty: 2
- question: A colleague's C-style buffer grows by a fixed 64 elements whenever it is full. She says: "push is O(1) amortized, just like `std::vector`, because 63 of every 64 pushes are cheap." Is she right? Explain with the total copy count for n pushes.
- answer: No. With +64 growth the copies total about 64 + 128 + 192 + … ≈ n²/128, which is O(n²) for n pushes, i.e. O(n) amortized per push. Only geometric growth (e.g. doubling) makes the copies a geometric series < 2n and so O(1) amortized [S040, S004]. The constant 64 only shrinks the factor.
- grading: 1 = "no" with the quadratic total (or arithmetic-series argument) and the geometric-growth requirement; 0.5 = "no" without the copy count; 0 = agrees.

### L02-Q6
- subtopic: ST01
- type: explain
- difficulty: 3
- question: **Solve it with the 6 steps** (no code required) — practice problem (c): given an unsorted array of n integers, return the length of the longest run of consecutive integers present (e.g. `{9, 1, 4, 7, 3, 2, 8}` → 4 for 1, 2, 3, 4). Give clarifying questions, the brute force and its Big O, the technique you use and the optimized Big O, and three test cases.
- answer: Clarify: duplicates possible? (count once) empty array → 0? negatives? Brute force: sort and scan runs, O(n log n) — or, without sorting, for each x count x+1, x+2, … by linear search, O(n³) worst case. Technique: data-structure brainstorm → hash set for O(1) "is v present?", plus avoiding duplicated work: start counting only at x where x − 1 is absent, so each run is walked once [S005]. Optimized: O(n) average time, O(n) space; BCR O(n) reached. Tests: the example → 4; `{}` → 0; `{5, 5, 5}` → 1; `{-1, 0, 1}` → 3.
- grading: 1 = clarifications, a brute force with Big O, hash set with the "start only at run beginnings" idea, O(n), sensible tests; 0.5 = hash-set idea without the start-only rule (O(n²) worst case) or missing brute force/tests; 0 = no workable algorithm.
