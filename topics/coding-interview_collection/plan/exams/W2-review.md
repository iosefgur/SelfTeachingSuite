# Week 2 review — graphs, recursion & DP, sorting & searching, bits (+ cumulative) (day 11)

Covers L06–L08 (ST09–ST13) plus cumulative mixed problems on ST03, ST04 and ST07. 18 questions, ~45 min.
Pass mark 70 %. Code exercises are compiled and run when you submit; there is no output feedback before
submission. For algorithm exercises, correct output with a worse complexity than the one asked for earns at
most 0.5. Questions 16–18 are **mixed problems**: the technique is not named — choosing it is part of the task.

## Questions

### W2-Q1
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: In a BFS over a graph, when should a vertex be marked as visited so that no vertex is ever in the queue twice?
- options: A) When it is dequeued, just before its neighbours are examined B) When it is enqueued C) After all of its neighbours have been enqueued D) Marks are unnecessary in BFS because the queue already processes vertices in order

### W2-Q2
- subtopic: ST09
- type: short
- difficulty: 2
- question: Run Dijkstra's algorithm from vertex 0 on this directed graph with edges given as (from→to, weight): (0→1, 7) (0→2, 2) (2→1, 3) (1→3, 1) (2→3, 8) (3→4, 2) (2→4, 10). Give the final distances of vertices 0, 1, 2, 3, 4 in that order, separated by spaces.

### W2-Q3
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: People 0..7 in a chat app become friends one pair at a time, in this order: (0,4) (1,5) (4,6) (2,7) (5,1) (6,0). Friend groups are the connected components. Implement a union-find (disjoint set union) with **path compression and union by size**, process the pairs in order, and print: the number of groups, the size of the largest group, and the pairs that joined two people who were already in the same group (in processing order, as `a-b`). Required: near-constant amortized time per operation.
- starter:
  ```cpp
  #include <iostream>
  #include <numeric>
  #include <utility>
  #include <vector>

  // TODO: struct Dsu { ... find(x), unite(a, b) returning false if already joined ... };

  int main() {
      const std::vector<std::pair<int, int>> pairs{{0, 4}, {1, 5}, {4, 6}, {2, 7}, {5, 1}, {6, 0}};
      // print:
      // groups: <n>
      // largest: <n>
      // redundant: <a-b a-b ...>
  }
  ```

### W2-Q4
- subtopic: ST09
- type: explain
- difficulty: 2
- question: Tasks 0..5 have dependencies (u→v means u must finish before v): 3→1, 4→1, 1→0, 0→5, 4→2. (a) Run Kahn's algorithm, always taking the **smallest-numbered** ready task (min-heap of ready tasks), and write the order produced. (b) Now the edge 5→1 is added. Run the algorithm again: which tasks are output, which remain, and why does a non-empty remainder prove there is a cycle?

### W2-Q5
- subtopic: ST10
- type: true-false
- difficulty: 1
- question: `std::string s = "bca"; do { std::cout << s << ' '; } while (std::next_permutation(s.begin(), s.end()));` prints all 6 permutations of the three letters.

### W2-Q6
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: Print every set of **three distinct numbers from 1..7** whose sum is 12, each set in increasing order and the sets in lexicographic order, then the count. Use backtracking (choose → recurse → undo) and prune branches that already exceed the sum.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // TODO: void search(int next, int remaining_count, int remaining_sum, std::vector<int>& chosen, int& count)

  int main() {
      // print each set as "a b c", then "count: <n>"
  }
  ```

### W2-Q7
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: The standard 0/1 knapsack DP runs in O(n·W) time for n items and capacity W. Why is it called **pseudo-polynomial**?
- options: A) Because it uses memoization instead of tabulation B) Because W is a numeric value: the input stores W in about log W bits, so O(n·W) is exponential in the size of the input C) Because it is only an approximation of the optimal value D) Because the table has two dimensions

### W2-Q8
- subtopic: ST11
- type: explain
- difficulty: 2
- question: A robot walks on an R × C grid of non-negative cell costs from the top-left to the bottom-right cell, moving only right or down; the cost of a path is the sum of the cells it visits. Using the DP recipe, give (a) the state, (b) the recurrence, (c) the base cases (first row and first column), (d) a valid fill order, (e) the time and space, and (f) how to reduce space to one row of C values — and what you lose by doing so.

### W2-Q9
- subtopic: ST11
- type: exercise
- difficulty: 3
- language: cpp
- question: A climber can carry at most W kg. Items (index: weight kg, value): 0: 3, 30 · 1: 4, 50 · 2: 5, 60 · 3: 2, 15. Each item is taken at most once. Write a **2-D table** DP that computes the best total value for a capacity and **reconstructs which items** to take (traceback through the table). Print the results for W = 9, W = 5 and W = 0 exactly as in the starter comment. Required: O(n·W) time.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  struct Item { int weight; int value; };

  // TODO: best value + chosen item indices (ascending) for capacity W

  int main() {
      const std::vector<Item> items{{3, 30}, {4, 50}, {5, 60}, {2, 15}};
      // print for W = 9, 5, 0:
      // W=9: best 110 items 1 2      <- format only; compute the real values
  }
  ```

### W2-Q10
- subtopic: ST11
- type: short
- difficulty: 2
- question: What is the length of the longest common **subsequence** of `STONE` and `LONGEST`? (Answer with a number.)

### W2-Q11
- subtopic: ST12
- type: explain
- difficulty: 3
- question: A study guide claims: "Quicksort's best case is O(n), reached when all elements are equal, and quicksort always needs only O(log n) extra memory." Correct both claims. Your answer must cover the three partition schemes on all-equal input (Lomuto, Hoare, three-way), what the stack depth is with naive recursion in the worst case, and the implementation rule that guarantees O(log n) stack.

### W2-Q12
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: Parcels with weights `{4, 8, 3, 6, 2, 9, 5}` must be shipped **in this order** by one truck over D days; each day the truck takes a contiguous run of the next parcels whose total weight does not exceed the truck capacity C. Write `int min_capacity(const std::vector<int>& w, int days)` returning the smallest C that ships everything within `days` days. Required: O(n · log(sum of weights)) — trying every capacity one by one earns at most 0.5. Print the answers for D = 3, 7 and 1.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  int min_capacity(const std::vector<int>& w, int days) {
      // TODO
      (void)w; (void)days;
      return 0;
  }

  int main() {
      const std::vector<int> w{4, 8, 3, 6, 2, 9, 5};
      for (int d : {3, 7, 1}) std::cout << "days " << d << ": " << min_capacity(w, d) << '\n';
  }
  ```

### W2-Q13
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: You sort employee records by department and need employees of the same department to **keep their previous (alphabetical) order**. Which standard algorithm guarantees this?
- options: A) `std::sort` B) `std::stable_sort` C) `std::nth_element` D) `std::partial_sort`

### W2-Q14
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: Given `#include <bit>` and `int i = 40; unsigned u = 40u;`, which **one** of these calls compiles?
- options: A) `std::popcount(i)` B) `std::has_single_bit(-8)` C) `std::countr_zero(u)` D) `std::popcount(40)`

### W2-Q15
- subtopic: ST13
- type: short
- difficulty: 1
- question: What does this print? `std::uint32_t x = 88; std::cout << (x & (x - 1)) << ' ' << std::countr_zero(x) << '\n';`

### W2-Q16
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: A poll records one vote per voter as a candidate number. A candidate **wins** only with **strictly more than half** of all votes. Write `std::optional<int> winner(const std::vector<int>& votes)` and print the result for the four polls in the starter (`none` when nobody wins). Required: O(n) time.
- starter:
  ```cpp
  #include <iostream>
  #include <optional>
  #include <vector>

  std::optional<int> winner(const std::vector<int>& votes) {
      // TODO
      (void)votes;
      return std::nullopt;
  }

  int main() {
      for (const auto& v : std::vector<std::vector<int>>{{3, 1, 3, 3, 2, 3, 3}, {1, 2, 1, 2}, {}, {9}}) {
          const auto w = winner(v);
          if (w) std::cout << "winner " << *w << '\n';
          else std::cout << "none\n";
      }
  }
  ```

### W2-Q17
- subtopic: ST04
- type: explain
- difficulty: 3
- question: **Solve it (no code required).** You get a **sorted** array of n integers that may include negatives, e.g. `{-7, -3, -1, 2, 4, 8}`. Return the squares of all elements, also in sorted order. Give: two clarifying questions, the brute force with time and space, an algorithm in **O(n) time** with O(1) extra space besides the output (and why it is correct), and three test cases with expected outputs.

### W2-Q18
- subtopic: ST07
- type: explain
- difficulty: 2
- question: For each day i of a price list, report how many days you must wait until a day with a **strictly lower** price (0 if it never comes). Example: `{8, 6, 9, 7, 5}` → `{1, 3, 1, 1, 0}`. State the brute force and its Big O, then describe an O(n) algorithm: which structure you keep, what invariant it maintains, what happens when a new price arrives, and why the total work is O(n) even though one step can pop many elements.

## Answer Key

### W2-Q1
- answer: B
- grading: 1 = B. Mark a vertex visited when it is enqueued; marking on dequeue lets the same vertex be enqueued several times by different neighbours before it is processed [S013, S031]. A is the "mark when dequeuing" misconception; D is the misconception that BFS doesn't need visited marks — on a graph with cycles it would loop forever [S013].

### W2-Q2
- answer: 0 5 2 6 8
- accept: 0 5 2 6 8 | 0, 5, 2, 6, 8
- grading: 1 = exact. Pop 0 (dist 0): relax 1 → 7, 2 → 2. Pop 2 (2): 1 → 5, 3 → 10, 4 → 12. Pop 1 (5): 3 → 6. Pop 3 (6): 4 → 8. Pop 4 (8). The stale queue entries (1, 7), (3, 10), (4, 12) are skipped when popped [S031]. 0 = `0 7 2 8 12` (stops after the first relaxation, BFS-style thinking) or any other vector.

### W2-Q3
- expected:
  ```
  groups: 4
  largest: 3
  redundant: 5-1 6-0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <numeric>
  #include <utility>
  #include <vector>

  struct Dsu {
      std::vector<int> parent, size;
      explicit Dsu(int n) : parent(static_cast<std::size_t>(n)), size(static_cast<std::size_t>(n), 1) {
          std::iota(parent.begin(), parent.end(), 0);
      }
      int find(int x) {
          while (parent[static_cast<std::size_t>(x)] != x) {
              auto& p = parent[static_cast<std::size_t>(x)];
              p = parent[static_cast<std::size_t>(p)];      // path halving (a form of path compression)
              x = p;
          }
          return x;
      }
      bool unite(int a, int b) {
          a = find(a);
          b = find(b);
          if (a == b) return false;
          if (size[static_cast<std::size_t>(a)] < size[static_cast<std::size_t>(b)]) std::swap(a, b);
          parent[static_cast<std::size_t>(b)] = a;                 // union by size
          size[static_cast<std::size_t>(a)] += size[static_cast<std::size_t>(b)];
          return true;
      }
  };

  int main() {
      const std::vector<std::pair<int, int>> pairs{{0, 4}, {1, 5}, {4, 6}, {2, 7}, {5, 1}, {6, 0}};
      const int n = 8;
      Dsu dsu(n);
      int groups = n;
      std::vector<std::pair<int, int>> redundant;
      for (auto [a, b] : pairs) {
          if (dsu.unite(a, b)) --groups;
          else redundant.push_back({a, b});
      }
      int largest = 0;
      for (int v = 0; v < n; ++v)
          if (dsu.find(v) == v) largest = std::max(largest, dsu.size[static_cast<std::size_t>(v)]);
      std::cout << "groups: " << groups << '\n';
      std::cout << "largest: " << largest << '\n';
      std::cout << "redundant:";
      for (auto [a, b] : redundant) std::cout << ' ' << a << '-' << b;
      std::cout << '\n';
  }
  ```
- answer: Groups {0, 4, 6}, {1, 5}, {2, 7}, {3} → 4 groups, largest 3. (5,1) repeats (1,5) and (6,0) closes the triangle 0–4–6, so `unite` returns false for both. Path compression (or halving) + union by size give amortized O(α(n)) per operation [S030]; the answer counts groups by decrementing on every successful union.
- grading: 1 = output matches, both path compression (or halving/splitting) and union by size/rank present; 0.5 = output matches but one of the two heuristics missing (O(log n) or worse), or BFS over an adjacency list recomputed per pair; 0 = wrong output or doesn't compile.

### W2-Q4
- answer: (a) In-degrees: 0:1, 1:2, 2:1, 3:0, 4:0, 5:1. Ready {3, 4} → take 3 (1 drops to 1) → take 4 (1 → 0, 2 → 0; ready {1, 2}) → take 1 (0 → 0; ready {0, 2}) → take 0 (5 → 0; ready {2, 5}) → take 2 → take 5. **Order: 3 4 1 0 2 5.** (b) With 5→1, task 1 has in-degree 3. Take 3 (1 → 2), take 4 (1 → 1, 2 → 0), take 2; the ready set is now empty. **Output 3 4 2; tasks 0, 1, 5 remain.** Every remaining task has an unfinished predecessor that is itself remaining, so following predecessors inside the remainder never ends — in a finite set that means a cycle (here 1 → 0 → 5 → 1). A DAG always has a task with in-degree 0, so Kahn's algorithm can only get stuck on a cycle [S013].
- grading: 1 = correct order for (a) + correct output/remainder for (b) + the "every remaining node has a remaining predecessor ⇒ cycle" argument; 0.5 = one of the two traces wrong (e.g. ignores the smallest-first rule) or no argument; 0 = no valid topological order.

### W2-Q5
- answer: False
- grading: 1 = False. `std::next_permutation` steps to the next permutation in **lexicographic** order and returns false (after resetting to the first permutation) when there is none; starting from `"bca"` it prints only `bca cab cba` — start from a sorted range to list them all [S046]. 0 = True (misconception "`next_permutation` on unsorted input lists all permutations").

### W2-Q6
- expected:
  ```
  1 4 7
  1 5 6
  2 3 7
  2 4 6
  3 4 5
  count: 5
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  void search(int next, int remaining_count, int remaining_sum, std::vector<int>& chosen, int& count) {
      if (remaining_count == 0) {
          if (remaining_sum == 0) {
              for (std::size_t i = 0; i < chosen.size(); ++i) std::cout << (i ? " " : "") << chosen[i];
              std::cout << '\n';
              ++count;
          }
          return;
      }
      for (int v = next; v <= 7 && v <= remaining_sum; ++v) {   // prune: v would overshoot the sum
          chosen.push_back(v);                                   // choose
          search(v + 1, remaining_count - 1, remaining_sum - v, chosen, count);   // recurse
          chosen.pop_back();                                     // undo
      }
  }

  int main() {
      std::vector<int> chosen;
      int count = 0;
      search(1, 3, 12, chosen, count);
      std::cout << "count: " << count << '\n';
  }
  ```
- answer: Choose the next number larger than the previous one (keeps sets increasing and avoids duplicates), recurse with one fewer slot and a smaller remaining sum, undo by `pop_back` [S017, S005 base case & build]. Pruning when `v > remaining_sum` cuts dead branches. Without pruning the tree has C(7,3) = 35 leaves; in general choosing k of n is bounded by O(C(n,k)·k).
- grading: 1 = output matches, recursive choose/recurse/undo, some pruning; 0.5 = output matches via three nested loops (no backtracking) or no pruning at all; 0 = duplicates/permutations of the same set printed, wrong count, or doesn't compile.

### W2-Q7
- answer: B
- grading: 1 = B. Running time is polynomial in the numeric value W, but W occupies only O(log W) bits of input, so the algorithm is exponential in the input length — "pseudo-polynomial" [S036]. A, C, D are unrelated (misconception "O(nW) knapsack is polynomial").

### W2-Q8
- answer: (a) `best[r][c]` = minimum cost of a path from (0, 0) to (r, c), including both cells. (b) `best[r][c] = cost[r][c] + min(best[r−1][c], best[r][c−1])` — the last move came from above or from the left. (c) `best[0][0] = cost[0][0]`; first row `best[0][c] = best[0][c−1] + cost[0][c]` (only reachable from the left); first column `best[r][0] = best[r−1][0] + cost[r][0]`. (d) Row by row, left to right (every cell's top and left neighbours are done first). (e) O(R·C) time, O(R·C) space. (f) Keep one array `row[c]`: before the update `row[c]` holds the value from the row above and `row[c−1]` already holds the current row's left neighbour, so `row[c] = cost[r][c] + min(row[c], row[c−1])`; space O(C). You lose the table needed for the **traceback**, so you get the cost but cannot reconstruct the path [S036].
- grading: 1 = all six parts correct; 0.5 = recurrence + base cases right but fill order or space reduction missing/wrong, or claims the one-row version still gives the path; 0 = no correct recurrence.

### W2-Q9
- expected:
  ```
  W=9: best 110 items 1 2
  W=5: best 60 items 2
  W=0: best 0 items
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  struct Item { int weight; int value; };

  void solve(const std::vector<Item>& items, int W) {
      const std::size_t n = items.size();
      const auto cap = static_cast<std::size_t>(W);
      // best[i][w] = best value using the first i items with capacity w
      std::vector<std::vector<int>> best(n + 1, std::vector<int>(cap + 1, 0));
      for (std::size_t i = 1; i <= n; ++i) {
          const auto wi = static_cast<std::size_t>(items[i - 1].weight);
          for (std::size_t w = 0; w <= cap; ++w) {
              best[i][w] = best[i - 1][w];                                   // skip item i-1
              if (wi <= w) best[i][w] = std::max(best[i][w], best[i - 1][w - wi] + items[i - 1].value);
          }
      }
      std::vector<std::size_t> chosen;                                       // traceback
      for (std::size_t i = n, w = cap; i > 0; --i) {
          if (best[i][w] != best[i - 1][w]) {
              chosen.push_back(i - 1);
              w -= static_cast<std::size_t>(items[i - 1].weight);
          }
      }
      std::reverse(chosen.begin(), chosen.end());
      std::cout << "W=" << W << ": best " << best[n][cap] << " items";
      for (std::size_t idx : chosen) std::cout << ' ' << idx;
      std::cout << '\n';
  }

  int main() {
      const std::vector<Item> items{{3, 30}, {4, 50}, {5, 60}, {2, 15}};
      for (int W : {9, 5, 0}) solve(items, W);
  }
  ```
- answer: State `best[i][w]` = best value with the first i items and capacity w; recurrence: skip item i or, if it fits, take it: `max(best[i−1][w], best[i−1][w − wᵢ] + vᵢ)`; base row/column 0 = 0; fill i ascending [S036]. Traceback: walking i from n down, item i−1 was taken exactly when `best[i][w] != best[i−1][w]`. W = 9: items 1 and 2 (4 + 5 kg, 50 + 60); W = 5: item 2 alone (60 beats 30 + 15 and 50). O(n·W) time and space — pseudo-polynomial [S036].
- grading: 1 = output matches, 2-D table, traceback from the table; 0.5 = correct values but items found by brute-force subset enumeration, or no traceback (items hard-coded); 0 = wrong values (e.g. 125 from taking items more than once) or doesn't compile.

### W2-Q10
- answer: 3
- accept: 3 | three
- grading: 1 = 3 (e.g. `ONE`: S-T-**O**-**N**-**E** and L-**O**-**N**-G-**E**-S-T). A subsequence need not be contiguous; `ON` (2) is the longest common *substring*-style answer and earns 0 (misconception "subsequence = substring" [S036]). `ST` is also common but only length 2, and no length-4 subsequence exists.

### W2-Q11
- answer: Best case: it **depends on the partition scheme** [S037]. On all-equal input **Lomuto** puts every element on one side, so each call removes only the pivot: O(n²) — the *worst* case, not the best. **Hoare** partitioning swaps equal elements from both ends and splits evenly: O(n log n). Only a **three-way** (<, =, >) partition puts all equal keys in the middle group and finishes in one pass: O(n). So "best case O(n) on equal elements" holds only for three-way partitioning; the general best case of a simple quicksort is O(n log n) [S037, S004]. Memory: with naive recursion on both sides the stack depth equals the recursion depth, which is O(n) in the worst case (unbalanced splits). The O(log n) bound holds only if you **recurse on the smaller part first and loop (tail-iterate) on the larger one** — each recursive call then handles at most half the elements [S037, S021].
- grading: 1 = all three schemes with correct costs + O(n) naive worst-case stack + the smaller-side-first rule; 0.5 = memory part or one scheme missing/wrong; 0 = repeats the claims (misconceptions "quicksort is fastest on all-equal input", "quicksort always uses O(log n) memory").

### W2-Q12
- expected:
  ```
  days 3: 14
  days 7: 9
  days 1: 37
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <numeric>
  #include <vector>

  // Greedy check: number of days needed with capacity cap (cap >= max weight).
  int days_needed(const std::vector<int>& w, int cap) {
      int days = 1, load = 0;
      for (int x : w) {
          if (load + x > cap) {
              ++days;
              load = 0;
          }
          load += x;
      }
      return days;
  }

  int min_capacity(const std::vector<int>& w, int days) {
      if (w.empty()) return 0;
      int lo = *std::max_element(w.begin(), w.end());   // must carry the heaviest parcel
      int hi = std::accumulate(w.begin(), w.end(), 0);  // everything in one day
      while (lo < hi) {                                 // first capacity that is feasible
          const int mid = lo + (hi - lo) / 2;
          if (days_needed(w, mid) <= days) hi = mid;
          else lo = mid + 1;
      }
      return lo;
  }

  int main() {
      const std::vector<int> w{4, 8, 3, 6, 2, 9, 5};
      for (int d : {3, 7, 1}) std::cout << "days " << d << ": " << min_capacity(w, d) << '\n';
  }
  ```
- answer: Binary search **on the answer**: feasibility is monotonic in C (if C works, every larger C works), so search the first feasible C in [max weight, total weight]; each check is a greedy O(n) pass that starts a new day when the next parcel doesn't fit [S021 "think beyond plain binary search"]. With C = 13 the loads are 12 | 11 | 9 | 5 (4 days), with C = 14: 12 | 11 | 14 (3 days) → 14. D = 7 → 9 (the heaviest parcel), D = 1 → 37 (the sum). O(n log S) time, O(1) space; `lo + (hi − lo) / 2` avoids overflow [S021].
- grading: 1 = output matches, binary search over capacity with a greedy check, correct bounds; 0.5 = correct output by trying capacities linearly from max to sum (O(n·S)); 0 = wrong output (often off-by-one from `while (lo <= hi)` without the right update) or doesn't compile.

### W2-Q13
- answer: B
- grading: 1 = B. `std::stable_sort` keeps equal elements in their original relative order; `std::sort` (introsort) is not stable, and `nth_element`/`partial_sort` make no such promise [S037]. Misconception: "`std::sort` is stable".

### W2-Q14
- answer: C
- grading: 1 = C. The `<bit>` counting and power-of-two functions accept only **unsigned** integer types; `int` arguments (A, B and the literal `40` in D, which is an `int`) are rejected at compile time [S046, S018]. Use `std::popcount(40u)` or cast to `unsigned`. Misconception: "`std::popcount(int)` compiles".

### W2-Q15
- answer: 80 3
- accept: 80 3
- grading: 1 = `80 3`. 88 = 0b101'1000; `x & (x − 1)` clears the lowest set bit → 0b101'0000 = 80 [S014]; three trailing zeros → `countr_zero` = 3 [S046]. 0 = anything else.

### W2-Q16
- expected:
  ```
  winner 3
  none
  none
  winner 9
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <optional>
  #include <unordered_map>
  #include <vector>

  std::optional<int> winner(const std::vector<int>& votes) {
      std::unordered_map<int, std::size_t> count;
      for (int v : votes) {
          if (++count[v] * 2 > votes.size()) return v;   // strictly more than half
      }
      return std::nullopt;
  }

  int main() {
      for (const auto& v : std::vector<std::vector<int>>{{3, 1, 3, 3, 2, 3, 3}, {1, 2, 1, 2}, {}, {9}}) {
          const auto w = winner(v);
          if (w) std::cout << "winner " << *w << '\n';
          else std::cout << "none\n";
      }
  }
  ```
- answer: Count votes in a hash map and report a candidate as soon as its count × 2 exceeds n (comparing `count * 2 > n` avoids the rounding trap of `n / 2`) [S010, S018]. O(n) expected time, O(k) space for k candidates. Sorting and checking the middle element also works but needs a verification pass and costs O(n log n) (max 0.5 here). `{1, 2, 1, 2}` has a tie at exactly half → none; empty → none.
- grading: 1 = output matches, O(n), strict majority test; 0.5 = O(n log n) sort-based or O(n²) counting, or a "most votes" answer that happens to print correctly only because of these inputs; 0 = prints a winner for `{1, 2, 1, 2}` or `{}`, or doesn't compile.

### W2-Q17
- answer: Clarify: can the array be empty? Is overflow of `x*x` possible (use `long long`)? May I write a new output array? Brute force: square every element, then sort: O(n log n) time, O(n) for the output (O(1) or O(log n) extra for an in-place sort). Optimized — **two pointers from both ends** using the sortedness ("unused information" [S005]): the largest square is always at one of the two ends (the most negative or the most positive value). Keep `l = 0`, `r = n − 1`, and fill the output from the back: put the larger of `a[l]²` and `a[r]²` at position `k` (k from n − 1 down) and move that pointer inward. Each step places one final element, so n steps: **O(n) time, O(1) extra** besides the output [S033]. Tests: `{-7, -3, -1, 2, 4, 8}` → `{1, 4, 9, 16, 49, 64}`; `{}` → `{}`; `{-5, -2}` (all negative) → `{4, 25}`; `{0}` → `{0}`.
- grading: 1 = clarifying questions + brute force with O(n log n) + two-pointer-from-ends with the reason it is correct + O(n) + 3 correct tests; 0.5 = correct idea but missing brute force or tests, or starts the pointers at the zero crossing without handling one side running out; 0 = sorts the squares and calls it O(n), or no workable algorithm.

### W2-Q18
- answer: Brute force: for each i scan forward until a lower price: O(n²) time worst case (e.g. increasing prices), O(1) extra. O(n): keep a **stack of indices whose answer is not known yet**; their prices are non-decreasing from bottom to top (monotonic stack). When day j arrives, while the stack is non-empty and `price[top] > price[j]`, pop `top` and set `answer[top] = j − top`; then push j. Indices left on the stack at the end get 0. Every index is pushed once and popped at most once, so all the pops together cost at most n — O(n) total (amortized O(1) per day) and O(n) space [S032]. Trace for `{8, 6, 9, 7, 5}`: 6 pops 8 (1); 7 pops 9 (1); 5 pops 7 (1) and 6 (3); 5 stays → 0.
- grading: 1 = brute force + O(n²), monotonic stack with the correct invariant and pop condition (strictly lower), amortized argument; 0.5 = correct structure but no complexity argument or uses ≥ instead of > without noticing; 0 = no O(n) idea.
