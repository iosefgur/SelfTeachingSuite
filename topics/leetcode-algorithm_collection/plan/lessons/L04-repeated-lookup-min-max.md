---
id: L04
title: "Repeated lookup, or a changing minimum/maximum"
subtopics: [ST06, ST07]
minutes: 48
prerequisites: [L02]
---
> **Today's step: Step 3, "Where is the contradiction?"** The brute force is correct but too slow, because it repeats
> one action again and again. Name this action. Then put a container between the data and the loop that does the action
> fast. We call this container the **mediator**.

## Objectives
By the end of this lesson you can:
1. **Name** the repeated action of a brute-force solution.
2. **Choose** the container that makes this action fast, and **state** its cost.
3. **Use** `find` and `contains` without inserting keys by accident.
4. **Orient** a heap: min-heap or max-heap, for the K largest or the K smallest values.
5. **Remove** exactly one copy of a value from a `multiset`.

## Theory

### Step 3 as a table
Write the brute force in one sentence and underline the verb that repeats. Then look it up:

| Repeated action | Mediator | Cost per action |
|---|---|---|
| "Did value x occur before?" | `std::unordered_set` | O(1) average |
| "Where, or how often, did x occur?" | `std::unordered_map` | O(1) average |
| The same, but the keys have a small range | frequency vector (L02) | O(1) |
| "Which key is the nearest one below or above x?" | `std::map` | O(log n) |
| "What is the minimum now?", only the minimum leaves | `std::priority_queue` | O(log n) |
| "What are the minimum and maximum now?", any value may leave | `std::multiset` | O(log n) |

The container costs come from [S020][S021]. Read the table from the left: first the action, then the container.
"I know maps, so I use a map" is the wrong direction.

▶ Check: L04-Q3

### Hash containers: `unordered_set` and `unordered_map`
A **hash function** turns a key into a number, and this number picks a **bucket**, a small group of entries. Only this
bucket is searched. With few keys per bucket, a lookup takes about the same time for 10 keys and for a million [S022].

This is the **average** case. If many keys fall into one bucket (**collisions**), a lookup must walk through all of them:
O(n) in the worst case [S020][S022]. So say "O(1) average", not "O(1)".

Three ways to look up a key [S021]:
- `m.contains(k)` returns `true` or `false`.
- `m.find(k)` returns an iterator to the entry, or `m.end()` if the key is absent. Use it when you also need the value.
- `m[k]` returns a reference to the value. **If the key is absent, it first inserts it** with a default value (0 for
  `int`). This is perfect for counting: `++m[k]`. It is wrong for a question: asking changes the map.

The order of the entries in an unordered container is not specified [S021]. Never rely on it.

▶ Check: L04-Q1

### Ordered keys: `std::map`
`std::map` keeps its keys sorted. Search, insertion and removal take O(log n) [S020]. You pay more than with a hash map,
and you get **neighbours**:
- `auto right = m.lower_bound(x)` is the first entry with key ≥ x. Use the **member** function; the free function
  `std::lower_bound` must walk step by step through a map, which is linear [S003].
- `std::prev(right)` is the entry before it: the last key < x.

Two guards are always needed. If `right == m.end()`, there is no key ≥ x, so do not read `right->first`. If
`right == m.begin()`, there is no key < x, so do not call `std::prev`.

**Trap: a hash map cannot answer "nearest key".** It has no key order [S021], so you would have to look at all n entries.
If the question has "next", "previous", "nearest" or "between" in it, think of ordered keys.

▶ Check: L04-Q2

### A heap: only the top matters
A **heap** gives you the largest (or smallest) element and hides the rest. In C++ it is `std::priority_queue` [S020]:
```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <vector>

int main() {
    std::priority_queue<int> max_heap;                                      // default: largest on top
    std::priority_queue<int, std::vector<int>, std::greater<int>> min_heap; // smallest on top
    for (int x : {6, 1, 10}) {
        max_heap.push(x);
        min_heap.push(x);
    }
    std::cout << max_heap.top() << ' ' << min_heap.top() << '\n';
}
```
Output:
```text
10 1
```
`top` is O(1); `push` and `pop` are O(log n). There is **no** operation to erase a value in the middle [S020].

**The K largest values need a min-heap.** It sounds wrong, so here is the reason. Keep the K best values seen so far. A
new value has to beat the **weakest** of them, so you need the smallest of the K on top. Push the new value, and if the
heap has more than K elements, pop the smallest [S020]. At the end, the top is the K-th largest. For the K smallest
values, turn everything round: a max-heap of size K.

▶ Check: L04-Q5

### A multiset: minimum, maximum, and removing any value
`std::multiset` is a sorted container that may hold equal values. `*ms.begin()` is the minimum and
`*std::prev(ms.end())` is the maximum; the set must not be empty. Insertion and search are O(log n) [S020][S023].

Choose by what may **leave**: only the top → heap; any value → multiset.

**Trap: erase by value.** `ms.erase(x)` removes **every** element equal to x. To remove one copy, pass an iterator:
`ms.erase(ms.find(x))` [S023]. If x may be absent, test `ms.find(x) != ms.end()` first, because erasing `end()` is not
allowed [S023].

▶ Check: L04-Q4, then L04-Q6

## Worked examples

### Example 1: LC 1, Two Sum
[Problem page](https://leetcode.com/problems/two-sum/) (Easy). You get an unsorted array of numbers and a target. Find
the **positions** of two different elements whose sum is the target. In our version, n <= 10^5, values and target are
between −10^9 and 10^9, and we print −1 −1 if there is no such pair.

- Step 1 Scale: n = 10^5. All pairs are about 5 · 10^9 steps: too slow. We need O(n log n) or O(n).
- Step 2 Given: not sorted. Sorting loses the positions (L02, Trap), and the value range is too wide for a vector.
- **Step 3 Contradiction (decides):** for each x, brute force searches "did target − x occur before, and where?". This
  is a repeated lookup with a position → `unordered_map` from value to index.
- Step 4 Structure: none needed.
- Step 5 Check: look up **before** inserting x, or an element can pair with itself. `target - x` is at most 2 · 10^9 in
  size, which still fits into a 32-bit `int` (maximum 2 147 483 647) in our version.

```cpp
#include <iostream>
#include <unordered_map>
#include <utility>
#include <vector>

std::pair<int, int> two_sum(const std::vector<int>& a, int target) {
    std::unordered_map<int, int> index_of;              // value -> index
    for (int i = 0; i < static_cast<int>(a.size()); ++i) {
        const auto it = index_of.find(target - a[i]);   // find does not insert
        if (it != index_of.end()) return {it->second, i};
        index_of[a[i]] = i;                             // only now add a[i]
    }
    return {-1, -1};
}

int main() {
    const auto [i, j] = two_sum({7, 4, 10, 3}, 14);
    std::cout << i << ' ' << j << '\n';
    const auto [p, q] = two_sum({5, 8, 5}, 10);
    std::cout << p << ' ' << q << '\n';
    const auto [r, s] = two_sum({7, 1}, 14);
    std::cout << r << ' ' << s << '\n';
}
```
Output:
```text
1 2
0 2
-1 -1
```
The last test shows why the order of the two steps matters: if we inserted 7 first, 7 + 7 = 14 would be reported with
one element used twice. Complexity: O(n) average time, O(n) space. With many collisions it can reach O(n²).

### Example 2: "seen before?" and "nearest key"
Two small questions about the same kind of data. The first needs no order, so a hash set is enough. The second asks for
neighbours, so it needs a map.

```cpp
#include <iostream>
#include <iterator>
#include <map>
#include <string>
#include <unordered_set>
#include <vector>

bool has_duplicate(const std::vector<int>& a) {
    std::unordered_set<int> seen;
    for (int x : a) {
        if (seen.contains(x)) return true;
        seen.insert(x);
    }
    return false;
}

void print_neighbours(const std::map<int, std::string>& m, int x) {
    const auto right = m.lower_bound(x);             // first key >= x
    std::cout << x << ": below ";
    if (right == m.begin()) std::cout << "none";
    else std::cout << std::prev(right)->first;
    std::cout << ", at or above ";
    if (right == m.end()) std::cout << "none\n";
    else std::cout << right->first << " (" << right->second << ")\n";
}

int main() {
    std::cout << std::boolalpha << has_duplicate({4, 9, 2, 9}) << ' ' << has_duplicate({4, 9, 2}) << '\n';
    const std::map<int, std::string> stations{{12, "Mill"}, {35, "Park"}, {50, "Harbour"}};
    for (int x : {40, 35, 5, 60}) print_neighbours(stations, x);
}
```
Output:
```text
true false
40: below 35, at or above 50 (Harbour)
35: below 12, at or above 35 (Park)
5: below none, at or above 12 (Mill)
60: below 50, at or above none
```
The two "none" answers are the two guards. Cost: O(n) average for the duplicate check, O(log n) for each neighbour query.

### Example 3: LC 215, Kth Largest Element in an Array
[Problem page](https://leetcode.com/problems/kth-largest-element-in-an-array/) (Medium). You get an unsorted array and a
number K. Return the value that would stand at place K if you sorted the array from large to small; equal values count
separately. In our version, 1 <= K <= n <= 10^5.

- Step 1 Scale: n = 10^5, so O(n log n) fits. A full sort is already fast enough here.
- Step 2 Given: not sorted; the value range may be wide.
- **Step 3 Contradiction (decides):** we need one element, and a sort orders all of them. The repeated action is "which of
  my K best values is the weakest?" → min-heap of size K.
- Step 4 Structure: none needed.
- Step 5 Check: heap orientation (`std::greater`); equal values count separately, so no set; K = n works.

```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <vector>

int kth_largest(const std::vector<int>& a, size_t k) {
    std::priority_queue<int, std::vector<int>, std::greater<int>> best;   // min-heap
    for (int x : a) {
        best.push(x);
        if (best.size() > k) best.pop();                // drop the weakest
        std::cout << "after " << x << ": size " << best.size() << ", top " << best.top() << '\n';
    }
    return best.top();
}

int main() {
    const int answer = kth_largest({14, 3, 8, 20, 8, 11}, 3);
    std::cout << "3rd largest: " << answer << '\n';
}
```
Output:
```text
after 14: size 1, top 14
after 3: size 2, top 3
after 8: size 3, top 3
after 20: size 3, top 8
after 8: size 3, top 8
after 11: size 3, top 11
3rd largest: 11
```
Complexity: O(n log K) time, O(K) space. The heap also works when the values arrive one by one and you cannot store them
all. That is the real gain over a sort.

### Example 4: minimum and maximum while values come and go
Prices enter and leave a list. After each change we need the minimum and the maximum. Any price may leave, so a heap is
not enough: we use a `multiset`. The last two lines show the erase trap side by side.

```cpp
#include <iostream>
#include <iterator>
#include <set>

void print(const char* label, const std::multiset<int>& ms) {
    std::cout << label;
    for (int x : ms) std::cout << ' ' << x;
    std::cout << " | min " << *ms.begin() << ", max " << *std::prev(ms.end()) << '\n';
}

int main() {
    std::multiset<int> prices{30, 12};
    print("start:", prices);
    prices.insert(45);
    print("add 45:", prices);
    prices.insert(12);
    print("add 12:", prices);
    prices.erase(prices.find(30));              // a value in the middle
    print("remove 30:", prices);

    std::multiset<int> wrong = prices;
    wrong.erase(12);                            // removes ALL copies of 12
    print("wrong, erase(12):", wrong);
    std::multiset<int> right = prices;
    right.erase(right.find(12));                // removes ONE copy of 12
    print("right, erase(find(12)):", right);
}
```
Output:
```text
start: 12 30 | min 12, max 30
add 45: 12 30 45 | min 12, max 45
add 12: 12 12 30 45 | min 12, max 45
remove 30: 12 12 45 | min 12, max 45
wrong, erase(12): 45 | min 45, max 45
right, erase(find(12)): 12 45 | min 12, max 45
```
After the wrong call, the minimum jumps from 12 to 45 although one 12 should still be there. Each change costs O(log n).

## Common misconceptions
- **"`priority_queue` is a min-heap."** By default the largest element is on top. Add `std::greater<int>` for a min-heap
  [S020].
- **"`m[k]` in a condition only reads."** On an absent key it inserts the key, and the map grows [S021].
- **"Hash lookups are always O(1)."** That is the average. With many collisions a lookup is O(n) [S022].
- **"`ms.erase(x)` removes one x."** It removes all of them [S023].
- **"K largest → max-heap."** A max-heap shows the best value. You need the weakest of your K, so use a min-heap.

## Summary
- Step 3: name the repeated action of the brute force, then choose the mediator for exactly this action.
- "Seen before?" → `unordered_set`; "where / how often?" → `unordered_map`; "nearest key?" → `map` with its member
  `lower_bound` and two guards.
- `find` and `contains` only ask; `operator[]` inserts absent keys.
- `priority_queue` is a max-heap by default; the K largest need a min-heap of size K.
- Any value may leave → `multiset`; `erase(find(x))` removes one copy, `erase(x)` removes all.

## Optional practice
Ungraded, outside the 60 minutes. Submit on leetcode.com:
[LC 1](https://leetcode.com/problems/two-sum/),
[LC 215](https://leetcode.com/problems/kth-largest-element-in-an-array/) (remove the trace printing first),
[LC 729](https://leetcode.com/problems/my-calendar-i/) (after check question L04-Q2), and LC 295 below.

### LC 295, Find Median from Data Stream
[Problem page](https://leetcode.com/problems/find-median-from-data-stream/) (Hard). Numbers arrive one at a time. After
any of them you may be asked for the **median**: the number in the middle of the sorted order, or the average of the two
middle ones if the count is even. In our version, at most 10^5 numbers arrive.

- Step 1 Scale: 10^5 numbers. Sorting again after each one is more than 10^10 steps: too slow.
- Step 2 Given: the data are not complete at the start, so you cannot sort once.
- **Step 3 Contradiction (decides):** the repeated action is "what is the largest of the lower half and the smallest of
  the upper half?" → two heaps: a max-heap for the lower half, a min-heap for the upper half.
- Step 4 Structure: none needed.
- Step 5 Check: after each insertion the sizes differ by at most one; add the two tops as `double`, so the sum cannot
  overflow and the .5 is not lost.

```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <vector>

class MedianFinder {
public:
    void add(int x) {
        lower_.push(x);                       // 1. through the lower half ...
        upper_.push(lower_.top());            // 2. ... its largest goes up
        lower_.pop();
        if (upper_.size() > lower_.size()) {  // 3. lower_ keeps the extra element
            lower_.push(upper_.top());
            upper_.pop();
        }
    }
    double median() const {
        if (lower_.size() > upper_.size()) return lower_.top();
        return (static_cast<double>(lower_.top()) + upper_.top()) / 2.0;
    }
private:
    std::priority_queue<int> lower_;                                      // max-heap
    std::priority_queue<int, std::vector<int>, std::greater<int>> upper_; // min-heap
};

int main() {
    MedianFinder finder;
    for (int x : {5, 16, 1, 3, 8}) {
        finder.add(x);
        std::cout << "add " << x << ": median " << finder.median() << '\n';
    }
}
```
Output:
```text
add 5: median 5
add 16: median 10.5
add 1: median 5
add 3: median 4
add 8: median 5
```
Lines 1 and 2 of `add` make sure that no number in the lower half is larger than a number in the upper half. Cost:
O(log n) per insertion, O(1) per median.

## Check questions

### L04-Q1
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: `m` is a `std::unordered_map<int, int>` and the key `k` is not in it. What does `if (m[k] > 0)` do?
- options: A) It throws an exception, because the key is absent B) It inserts `k` with the value 0, and the condition is false C) The condition is false and the map does not change D) It reads an undefined value, and the map does not change
- answer: B
- hint: `operator[]` must return a reference to a value. Where does this value live if the key is absent?
- grading: 1 = B: `operator[]` inserts a default value for an absent key, so the map grows by one entry; use `find` or `contains` to ask only [S021]. A mixes it up with `at`; C is the common misconception "reading never changes a container"; D confuses it with an index outside a vector. 0 = any other option.

### L04-Q2
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp
- question: [LC 729](https://leetcode.com/problems/my-calendar-i/), My Calendar I. A room gets booking requests one after another. A request (s, e) uses the room from time s up to, but **not including**, time e. Write `book`: if the request overlaps no accepted booking, store it and return `true`; otherwise change nothing and return `false`. One booking may start exactly when another one ends. In our version, there are up to 10^5 requests and s < e, so each call must take O(log n). The map `calendar` stores start → end.
- starter:
  ```cpp
  #include <iostream>
  #include <iterator>
  #include <map>
  #include <utility>
  #include <vector>

  std::map<int, int> calendar;   // start -> end of every accepted booking

  bool book(int s, int e) {
      // TODO: look only at the two neighbours of s
      return s > e;              // placeholder: replace it
  }

  int main() {
      const std::vector<std::pair<int, int>> requests{
          {20, 30}, {25, 40}, {30, 35}, {5, 20}, {0, 6}, {34, 50}, {35, 50}, {0, 60}, {1, 5}, {60, 61}};
      for (const auto& [s, e] : requests)
          std::cout << s << '-' << e << ' ' << (book(s, e) ? "yes" : "no") << '\n';
      std::cout << calendar.size() << " bookings\n";
  }
  ```
- expected:
  ```
  20-30 yes
  25-40 no
  30-35 yes
  5-20 yes
  0-6 no
  34-50 no
  35-50 yes
  0-60 no
  1-5 yes
  60-61 yes
  6 bookings
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <iterator>
  #include <map>
  #include <utility>
  #include <vector>

  std::map<int, int> calendar;   // start -> end of every accepted booking

  bool book(int s, int e) {
      const auto next = calendar.lower_bound(s);          // first start >= s
      if (next != calendar.end() && next->first < e) return false;
      if (next != calendar.begin() && std::prev(next)->second > s) return false;
      calendar[s] = e;
      return true;
  }

  int main() {
      const std::vector<std::pair<int, int>> requests{
          {20, 30}, {25, 40}, {30, 35}, {5, 20}, {0, 6}, {34, 50}, {35, 50}, {0, 60}, {1, 5}, {60, 61}};
      for (const auto& [s, e] : requests)
          std::cout << s << '-' << e << ' ' << (book(s, e) ? "yes" : "no") << '\n';
      std::cout << calendar.size() << " bookings\n";
  }
  ```
- answer: Step 3 decides: the repeated action is "which bookings are next to s?", so ordered keys → `std::map`. `next = calendar.lower_bound(s)` is the first booking that starts at or after s; it conflicts if it starts before e. The booking before it conflicts if it ends after s. Accepted bookings never overlap each other, so no other booking has to be checked. O(log n) per call [S020][S003].
- hint: `next = calendar.lower_bound(s)`. When does `next` overlap the request? When does the booking before it? Guard `end()` and `begin()`.
- grading: 1 = output matches, O(log n) per call with the member `lower_bound` and both guards. 0.5 = output matches but all bookings are scanned (O(n) per call), or one small bug such as `<=` at a boundary or a missing guard. 0 = otherwise.

### L04-Q3
- subtopic: ST06
- type: short
- difficulty: 1
- question: The repeated action of your brute force is "have I seen this value before?". You need no order and no counts, and the values go up to 10^9. Which standard container gives O(1) average per lookup?
- answer: std::unordered_set
- accept: std::unordered_set | unordered_set | std::unordered_set<int> | unordered_set<int> | `std::unordered_set` | an unordered_set | a std::unordered_set
- grading: 1 = `std::unordered_set` [S020]. 0.5 = `std::unordered_map` (works, but stores a value nobody needs) or "hash set" without the C++ name. 0 = `std::set` (O(log n)), a vector or a bitset (range too wide).

### L04-Q4
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: A scale logs weights: `'+'` puts a weight on, `'-'` takes **one** item of this weight off. After each operation the program must print the largest weight minus the smallest weight. The starter compiles, but its output is wrong when two items have the same weight. Find the bug and repair it. Each operation must stay O(log n). The log never removes an absent weight and never leaves the scale empty.
- starter:
  ```cpp
  #include <iostream>
  #include <iterator>
  #include <set>
  #include <utility>
  #include <vector>

  std::vector<int> spreads(const std::vector<std::pair<char, int>>& log) {
      std::multiset<int> scale;
      std::vector<int> result;
      for (const auto& [op, w] : log) {
          if (op == '+') scale.insert(w);
          else scale.erase(w);
          result.push_back(*std::prev(scale.end()) - *scale.begin());
      }
      return result;
  }

  int main() {
      const std::vector<std::pair<char, int>> log{
          {'+', 4}, {'+', 9}, {'+', 4}, {'-', 4}, {'+', 6}, {'-', 9}, {'+', 6}, {'-', 4}};
      for (int d : spreads(log)) std::cout << d << ' ';
      std::cout << '\n';
  }
  ```
- expected:
  ```
  0 5 5 5 5 2 2 0
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <iterator>
  #include <set>
  #include <utility>
  #include <vector>

  std::vector<int> spreads(const std::vector<std::pair<char, int>>& log) {
      std::multiset<int> scale;
      std::vector<int> result;
      for (const auto& [op, w] : log) {
          if (op == '+') scale.insert(w);
          else scale.erase(scale.find(w));     // one copy only
          result.push_back(*std::prev(scale.end()) - *scale.begin());
      }
      return result;
  }

  int main() {
      const std::vector<std::pair<char, int>> log{
          {'+', 4}, {'+', 9}, {'+', 4}, {'-', 4}, {'+', 6}, {'-', 9}, {'+', 6}, {'-', 4}};
      for (int d : spreads(log)) std::cout << d << ' ';
      std::cout << '\n';
  }
  ```
- answer: `scale.erase(w)` removes all items of weight w. Write `scale.erase(scale.find(w))`: the iterator version removes exactly one element. The log guarantees that w is present, so `find` never returns `end()` here [S023].
- hint: Trace the fourth operation. How many items of weight 4 are on the scale before and after it?
- grading: 1 = output matches and one copy is removed in O(log n) (`erase(find(w))`, or a `map` with counts). 0.5 = output matches but the fix is slower, for example a sorted vector or a full scan. 0 = otherwise, or the expected numbers are printed directly.

### L04-Q5
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: Numbers arrive in a stream, and you must always know the K largest so far. Which heap do you keep, and why?
- options: A) A max-heap of size K, because the largest value must be on top B) A max-heap of all values, because then `top()` is the K-th largest C) A min-heap of all values, because it keeps the stream sorted D) A min-heap of size K, because its top is the weakest of the K best, the next one to drop
- answer: D
- hint: A new value arrives. With which of your K values must you compare it?
- grading: 1 = D: a new value must beat the smallest of the K kept values, so this one must be on top [S020]. A shows the best value, not the one to drop; B's top is the largest, not the K-th largest; C: a heap does not keep all values sorted, and its size grows without limit. 0 = any other option.

### L04-Q6
- subtopic: ST07
- type: explain
- difficulty: 2
- question: Values are inserted and arbitrary values are deleted, in any order. After each change you need the current minimum. Compare three ideas: (1) a vector that is sorted once at the start, (2) a `priority_queue` as a min-heap, (3) a `multiset`. Which one do you choose, and what is the problem with the other two?
- answer: Choose the `multiset`: insert, find and erase of any value are O(log n), and the minimum is `*begin()`; delete one copy with `erase(find(x))` [S020][S023]. (1) A sorted vector is right only until the first change: each insertion or deletion moves up to n elements, O(n), or you sort again, O(n log n). (2) The heap gives the minimum in O(1) and inserts in O(log n), but it can remove only the top; there is no erase for a value in the middle [S020]. (A heap can be repaired with "lazy deletion": note the deleted values and skip them when they reach the top. That is more code.)
- hint: For each idea, check the three operations one by one: insert, delete any value, read the minimum.
- grading: 1 = multiset with O(log n) operations, plus the correct weakness of both others (sorted vector: O(n) per change; heap: no arbitrary erase). Choosing a heap with a correct lazy deletion also earns 1. 0.5 = multiset, but only one weakness or no costs. 0 = chooses another structure without solving arbitrary deletion.
