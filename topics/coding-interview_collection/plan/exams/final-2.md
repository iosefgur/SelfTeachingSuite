# Final 2 — choosing techniques (cumulative, days 15–30)

Covers the extension L11–L21 (ST19–ST29). 32 questions, ~60 min. Pass mark 70 %.
Code exercises are compiled and run when you submit; there is no output feedback before submission. For
algorithm exercises, correct output with a worse method than the one required earns at most 0.5.
Items marked **Which technique?** name no technique on purpose — choosing it is the task. Proposal-card answers
use the six lines: signals · method set · rejected alternative and why · algorithm (3–6 steps) · time/space · tests.

## Questions

### F2-Q1
- subtopic: ST19
- type: short
- difficulty: 1
- question: A statement allows n ≤ 5·10^5. Using the constraint table (about 10^8 simple operations per second), what is the slowest complexity class among O(n²), O(n√n), O(n log n) and O(n) that is still expected to pass?

### F2-Q2
- subtopic: ST19
- type: mcq
- difficulty: 1
- question: Which signal → method pairing is a correct row of the decision table?
- options: A) "singly linked list, O(1) extra space, where does the loop begin?" → fast and slow pointers B) "list all arrangements" → breadth-first search, because it finds them level by level C) "the K largest values" → always sort everything first D) "many queries asking which stored words start with p" → a hash set of whole words

### F2-Q3
- subtopic: ST19
- type: explain
- difficulty: 2
- question: Read this statement, **list the signals** (quote the words or numbers that trigger each), and map each one to a principle or method; then state the method set you choose and one you reject: "A maze is given as up to 1000 × 1000 characters (`#` wall, `.` floor, `S` start, `T` exit). Moves go up, down, left or right. Print the fewest moves from S to T, or −1 if T cannot be reached."

### F2-Q4
- subtopic: ST20
- type: exercise
- difficulty: 2
- language: cpp
- question: A load balancer must pick the K **least-loaded** servers: lower load first, and on equal load the alphabetically smaller name first. Print the chosen servers in that order as `k=<K>: name(load) …` for K = 3 and K = 5. Required: a heap that never holds more than K servers (O(n log K) time, O(K) extra space) — sorting all servers earns at most 0.5.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <vector>

  struct Server {
      std::string name;
      int load;
  };

  // TODO: bool before(const Server& a, const Server& b)
  // TODO: std::vector<Server> leastLoaded(const std::vector<Server>& servers, std::size_t k)

  int main() {
      const std::vector<Server> servers{{"alpha", 40}, {"bravo", 15}, {"charlie", 27}, {"delta", 15}, {"echo", 33},
                                        {"foxtrot", 8}, {"golf", 27},  {"hotel", 51},  {"india", 15}};
      // for K = 3 and K = 5 print: "k=<K>: name(load) name(load) ..."
  }
  ```

### F2-Q5
- subtopic: ST20
- type: mcq
- difficulty: 1
- question: You read 10^8 numbers one at a time and must keep the 100 **largest** in a heap that never grows beyond 100 entries. Which heap do you keep?
- options: A) A min-heap of size 100: its top is the smallest of the current winners and is replaced when a larger number arrives B) A max-heap of all numbers, popping 100 at the end C) A max-heap of size 100, replacing its top when a larger number arrives D) A min-heap of all numbers, popping until 100 remain

### F2-Q6
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: **Which technique?** A nightly batch job owns a vector of 4·10^6 measurements and may reorder it freely. It needs exactly one value: the one that would stand at position 2·10^6 if the vector were sorted. Nothing else is needed and the job runs once. Which method set fits best?
- options: A) Sort the whole vector and read position 2·10^6 B) `std::nth_element` at position 2·10^6, expected linear time C) A heap of size 2·10^6 filled with every value D) Two heaps (lower and upper half) updated after every measurement

### F2-Q7
- subtopic: ST21
- type: exercise
- difficulty: 2
- language: cpp
- question: Lamps stand in a row; `on[i]` is the day lamp i switches on and it then stays on. On day d you want at least m separate groups of k **adjacent** lamps that are all on (a lamp belongs to at most one group). Print the earliest such day for (k, m) = (2, 3), (3, 2) and (2, 6) as `k=<k> m=<m>: <day>`, or −1 if no day works. Required: binary search over the day with an O(n) check, O(n log D) — trying every day one by one earns at most 0.5.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // TODO: bool feasible(const std::vector<int>& on, int d, int k, int m)   // O(n)
  // TODO: int earliestDay(const std::vector<int>& on, int k, int m)        // -1 if impossible

  int main() {
      const std::vector<int> on{7, 3, 9, 1, 5, 6, 2, 8, 4, 10};
      // print "k=2 m=3: <day>", "k=3 m=2: <day>", "k=2 m=6: <day>"
  }
  ```

### F2-Q8
- subtopic: ST21
- type: explain
- difficulty: 2
- question: The array `{9, 7, 4, 6, 8, 5, 10}` is **not** sorted. You need any index i whose value is smaller than each of its existing neighbours (a "valley"). A colleague says binary search cannot be used because the data is unsorted. Explain which comparison at the midpoint lets you discard half of the range and why a valley is guaranteed to remain in the kept half; then trace the search (lo = 0, hi = 6, midpoint rounded down) and give the index it returns.

### F2-Q9
- subtopic: ST21
- type: true-false
- difficulty: 1
- question: Calling `std::lower_bound(v.begin(), v.end(), x)` with the default comparator on a vector sorted in **decreasing** order is fine: it still returns the first position where x could be inserted.

### F2-Q10
- subtopic: ST22
- type: short
- difficulty: 1
- question: A backtracking search builds permutations of 6 distinct letters with no pruning. How many complete permutations (leaves of the recursion tree) does it reach?

### F2-Q11
- subtopic: ST22
- type: mcq
- difficulty: 2
- question: **Which technique?** A vending machine accepts coins of 1, 2, 5, 10, 20 and 50 cents. In how many different ways (order does not matter) can exactly 500 cents be paid? Only the number is required. Which method set fits best?
- options: A) Backtracking that lists every combination and counts them B) A table where ways[a] is updated coin by coin: ways[a] += ways[a − coin] C) Breadth-first search from 0 cents to 500 cents D) Greedy: use as many large coins as possible, then smaller ones

### F2-Q12
- subtopic: ST22
- type: explain
- difficulty: 2
- question: To list combinations of items that hit a target sum, each item used at most once and the items sorted first, a student writes the duplicate guard `if (i > 0 && a[i] == a[i - 1]) continue;` inside the loop `for (i = start; i < n; ++i)`. Using the items {1, 1, 2} and target 2, show which valid combination this guard loses, explain why the correct guard is `i > start`, and say why the items must be sorted for either guard to work.

### F2-Q13
- subtopic: ST23
- type: exercise
- difficulty: 2
- language: cpp
- question: Tasks 0…6 have dependencies u→v ("u before v"): 5→2, 5→0, 4→0, 4→1, 2→3, 3→1, 6→4. Using DFS with white/grey/black colours (start vertices in ascending order, neighbours in ascending order), print the reversed finish order as `order: …`. Then add the edge 1→5 and print `with 1->5: cycle` if the colours detect a cycle (otherwise print the new order the same way). Required: O(V + E) with colours.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  // TODO: bool topoOrder(int n, const std::vector<std::pair<int, int>>& edges, std::vector<int>& order)
  //       returns false if a cycle is found

  int main() {
      std::vector<std::pair<int, int>> edges{{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}, {6, 4}};
      // print "order: ..." for 7 tasks; then add {1, 5} and print "with 1->5: ..."
  }
  ```

### F2-Q14
- subtopic: ST23
- type: explain
- difficulty: 3
- question: **Which technique?** A map of 500 × 500 cells has roads (entering costs 1) and swamps (entering costs 5). A rover moves up, down, left or right. Find the cheapest total cost from the top-left to the bottom-right cell. Write the proposal card: signals, method set, one rejected alternative and why (at least one "grid" reflex must be rejected), algorithm in 3–6 steps, time/space, two tests.

### F2-Q15
- subtopic: ST23
- type: true-false
- difficulty: 1
- question: A tree traversal that keeps no visited set is safe on any connected **undirected** graph, as long as each call skips the vertex it came from (its parent).

### F2-Q16
- subtopic: ST24
- type: short
- difficulty: 2
- question: Tree: 8 has left child 4 and right child 12; 4 has children 2 (left) and 6 (right); 6 has children 5 and 7; 12 has only a right child 14. An iterative pre-order traversal starts with the stack [8] and, after popping a node, pushes its right child and then its left child. Give the stack contents from **bottom to top** right after 4 has been popped and its children pushed.

### F2-Q17
- subtopic: ST24
- type: explain
- difficulty: 2
- question: Two recursive functions must be made iterative: (a) a depth-first walk that visits all nodes of a "chain" graph of 10^6 nodes (each node links only to the next); (b) a memoised function ways(i) = ways(i − 1) + ways(i − 2) with i up to 10^6. For each, explain why the recursive version is risky, which iterative rewrite you propose (explicit stack of frames vs bottom-up table), and the extra memory of your rewrite.

### F2-Q18
- subtopic: ST25
- type: exercise
- difficulty: 2
- language: cpp
- question: A sequence of daily profits (positive or negative) is given. For k = 3, 0 and 10, find the **longest** contiguous run of days whose total is exactly k; on equal length take the earliest start. Print `k=<k>: length <L> (start <s>)` (0-based start) or `k=<k>: none`. Required: one pass with prefix sums and a hash map, O(n) expected — the double loop over all runs earns at most 0.5.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  struct Segment {
      int length;
      int start;
  };

  // TODO: Segment longestWithSum(const std::vector<int>& a, long long k)

  int main() {
      const std::vector<int> a{2, -1, 3, -2, 4, -3, 1, 2};
      // for k = 3, 0, 10 print "k=<k>: length <L> (start <s>)" or "k=<k>: none"
  }
  ```

### F2-Q19
- subtopic: ST25
- type: mcq
- difficulty: 1
- question: When counting runs with total k using prefix sums and a hash map of earlier prefix values, why is the value 0 inserted (count 1) before the scan starts?
- options: A) So that runs starting at index 0 are counted: they correspond to the empty prefix B) To prevent hash collisions C) Because the values may be negative D) It only speeds the program up; the result is the same without it

### F2-Q20
- subtopic: ST25
- type: mcq
- difficulty: 2
- question: **Which technique?** Two strings of up to 10^6 lowercase English letters are given. Decide whether one is a rearrangement of the other, using as little extra memory as possible. Which method set fits best?
- options: A) Sort copies of both strings and compare, O(n log n) B) An array of 26 counters: add for the first string, subtract for the second, check all zero, O(n) time and O(1) extra space C) An `std::unordered_map<char, int>` of counts, then compare the maps D) For each letter of the first string, search and erase it in the second

### F2-Q21
- subtopic: ST26
- type: exercise
- difficulty: 3
- language: cpp
- question: From a number n you may (a) subtract 1, (b) divide by 2 if n is even, (c) divide by 3 if n is divisible by 3. Find the fewest operations to reach 1. Implement the greedy rule "divide by 3 if possible, else by 2 if possible, else subtract 1" and a bottom-up DP; print `n=<n>: greedy <g>, dp <d>` for n = 10 and n = 27, then `first failure: <n>` (smallest n in 1…100 where greedy is worse) and `failures in 1..100: <count>`. Required: DP O(N) for all n ≤ N = 100 computed once.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  // TODO: int greedySteps(int n)
  // TODO: std::vector<int> dpSteps(int limit)   // best[n] for n = 0..limit

  int main() {
      // "n=10: greedy <g>, dp <d>", "n=27: ...", "first failure: <n>", "failures in 1..100: <count>"
  }
  ```

### F2-Q22
- subtopic: ST26
- type: explain
- difficulty: 2
- question: To book the most talks into one hall (talks are half-open intervals [start, end); all talks count equally), a colleague proposes "repeatedly take the **shortest** talk that does not overlap those already taken". Refute the rule with a counter-example of three talks (give the greedy result and the optimum), name the greedy rule that is provably optimal, and sketch its exchange argument in 2–3 sentences.

### F2-Q23
- subtopic: ST26
- type: mcq
- difficulty: 1
- question: Which pair of properties tells you that dynamic programming will pay off?
- options: A) Optimal substructure and overlapping subproblems B) A sorted input and a monotone predicate C) A greedy choice property and a matroid structure D) Small n and a recursive formulation

### F2-Q24
- subtopic: ST27
- type: explain
- difficulty: 2
- question: A spell checker only ever asks "is this exact word in the 10^5-word dictionary?". A teammate proposes a trie with 26 child pointers per node instead of a `std::unordered_set<std::string>`. Compare the two for the cost of one lookup of a word of length m, memory, and what each can do that the other cannot. Then say which you would ship and what change in the requirements would make you switch.

### F2-Q25
- subtopic: ST27
- type: mcq
- difficulty: 2
- question: **Which technique?** An editor's word list grows while you type: new words are added between queries, often thousands per minute. For each typed text p the editor must show **all** stored words beginning with p, in alphabetical order. Which method set fits best?
- options: A) A trie: insert in O(word length); walk to p, then visit the subtree in letter order B) A sorted `std::vector<std::string>` kept sorted by inserting each new word at its place, plus `lower_bound` for p C) An `std::unordered_set` of words, scanning all of them for each query and sorting the matches D) An `std::unordered_map` from every prefix to the unsorted list of words that start with it

### F2-Q26
- subtopic: ST27
- type: short
- difficulty: 1
- question: A trie stores N keys. In Big O, how long does searching for a key of length m take? (Give the answer in terms of m and/or N.)

### F2-Q27
- subtopic: ST28
- type: exercise
- difficulty: 2
- language: cpp
- question: The sequence x₀, f(x₀), f(f(x₀)), … uses f(x) = (x·x + 3) mod 13. For x₀ = 1, 2 and 5 print `x0=<x0>: mu <μ> lambda <λ>`, where μ is the index of the first value on the cycle and λ is the cycle length. Required: Floyd's three phases, O(μ + λ) time and O(1) extra memory — a set or map of seen values earns at most 0.5.
- starter:
  ```cpp
  #include <iostream>

  int f(int x) { return (x * x + 3) % 13; }

  // TODO: struct CycleInfo { int mu; int lambda; };  CycleInfo floyd(int x0);

  int main() {
      for (int x0 : {1, 2, 5}) {
          // print "x0=<x0>: mu <mu> lambda <lambda>"
      }
  }
  ```

### F2-Q28
- subtopic: ST28
- type: mcq
- difficulty: 1
- question: In Floyd's cycle detection, the slow and the fast pointer have just met for the first time. What do you know?
- options: A) The meeting node is the first node of the cycle B) The meeting node lies somewhere on the cycle; restarting one pointer from the beginning and moving both one step at a time leads them to meet at the cycle's first node C) The number of steps taken so far equals the cycle length D) The list has no cycle unless they meet a second time

### F2-Q29
- subtopic: ST29
- type: exercise
- difficulty: 3
- language: cpp
- question: A hiker crosses a height map from the top-left to the bottom-right cell moving up, down, left or right. Find the **smallest limit L** such that a route exists on which every single step changes the height by at most L. Print `min limit: <L>`, then `reachable(<L−1>): <0/1>` for the map below, then `flat: <L>` for a 2 × 2 map whose cells are all 4. Required: combine two methods so the total is O(R·C·log H) for H = max height − min height; checking every L from 0 upwards earns at most 0.5.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <cstdlib>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  using Grid = std::vector<std::vector<int>>;

  // TODO: bool reachable(const Grid& h, int limit)
  // TODO: int minLimit(const Grid& h)

  int main() {
      const Grid h{{1, 3, 8, 9}, {2, 9, 4, 2}, {5, 6, 3, 7}, {9, 8, 2, 1}};
      // print "min limit: <L>", "reachable(<L-1>): <0/1>", then "flat: <L>" for {{4, 4}, {4, 4}}
  }
  ```

### F2-Q30
- subtopic: ST29
- type: explain
- difficulty: 3
- question: **Which technique?** A library keeps 10^6 loan records (book id, day number from 1 to 3650). Then 10^5 questions arrive, each "how many loans happened between day a and day b inclusive?". Give **two** valid method sets, compare them on time and memory, choose one, and write the proposal card for it: signals, method set, rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

### F2-Q31
- subtopic: ST29
- type: explain
- difficulty: 3
- question: **Which technique?** A warehouse has 10^4 junctions joined by 5·10^4 one-way corridors, each with a travel time in seconds (positive integers). Up to 100 junctions are charging stations. For **every** junction, report the shortest time for a robot standing there to reach the nearest charging station (or "never"). Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

### F2-Q32
- subtopic: ST29
- type: explain
- difficulty: 3
- question: **Which technique?** A dictionary holds 5·10^4 words of length ≤ 20. A text of 10^5 letters has lost its spaces. Decide whether the text can be cut into dictionary words and, if so, the **fewest** words needed. Write the proposal card: signals, method set (it needs two methods), one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.

## Answer Key

### F2-Q1
- answer: O(n log n)
- accept: O(n log n) | n log n | O(nlogn) | nlogn | O(n log(n))
- grading: 1 = O(n log n). The table lists n ≤ 5·10^5 → O(n log n) (≈ 10^7 operations); O(n√n) ≈ 3.5·10^8 belongs to n ≤ 7·10^4 and O(n²) = 2.5·10^11 is far too slow [S056]. 0 = O(n) (too pessimistic: that is the *fastest*, not the slowest feasible) or O(n√n)/O(n²).

### F2-Q2
- answer: A
- grading: 1 = A. Linked structure + O(1) extra space + "where does the loop begin" is the fast/slow row [S055] (rules recorded in [S059]). B: BFS stores whole levels — "all arrangements" is a backtracking signal [S052]. C: for K items a size-K heap or `nth_element` usually beats a full sort [S050]. D: prefix queries call for a trie; a hash set answers whole-word equality only [S054]. 0 = other.

### F2-Q3
- answer: Signals: "maze … characters", "up, down, left or right" → an implicit graph whose vertices are cells and edges are moves (P4) [S013, S031]; "fewest moves" with every move costing the same → BFS, which reaches cells in order of distance [S031]; "−1 if T cannot be reached" → the BFS ends without reaching T; "up to 1000 × 1000" → 10^6 cells, so O(cells) ≈ 4·10^6 edge checks is fine [S056], and a recursive DFS could be 10^6 frames deep → use a queue/explicit stack, not recursion (P5) [S053]. Choose BFS from S with a distance array. Reject DFS (finds *a* path, not the shortest [S013]) and Dijkstra (correct but an unnecessary log factor for equal weights [S031]).
- grading: 1 = at least four signals quoted and mapped, BFS chosen, a valid rejection, the depth/size observation; 0.5 = BFS chosen but signals not tied to the text, or no rejection; 0 = DFS or DP as the final choice.

### F2-Q4
- expected:
  ```
  k=3: foxtrot(8) bravo(15) delta(15)
  k=5: foxtrot(8) bravo(15) delta(15) india(15) charlie(27)
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string>
  #include <vector>

  struct Server {
      std::string name;
      int load;
  };

  // a is served before b: lower load, then name A..Z
  bool before(const Server& a, const Server& b) {
      if (a.load != b.load) return a.load < b.load;
      return a.name < b.name;
  }

  std::vector<Server> leastLoaded(const std::vector<Server>& servers, std::size_t k) {
      if (k == 0) return {};
      // max-heap by "before": the top is the worst of the K kept so far
      auto cmp = [](const Server& a, const Server& b) { return before(a, b); };
      std::priority_queue<Server, std::vector<Server>, decltype(cmp)> heap(cmp);
      for (const auto& s : servers) {
          if (heap.size() < k) {
              heap.push(s);
          } else if (before(s, heap.top())) {
              heap.pop();
              heap.push(s);
          }
      }
      std::vector<Server> out;
      while (!heap.empty()) {
          out.push_back(heap.top());
          heap.pop();
      }
      std::reverse(out.begin(), out.end());
      return out;
  }

  int main() {
      const std::vector<Server> servers{{"alpha", 40}, {"bravo", 15}, {"charlie", 27}, {"delta", 15}, {"echo", 33},
                                        {"foxtrot", 8}, {"golf", 27},  {"hotel", 51},  {"india", 15}};
      for (std::size_t k : {3u, 5u}) {
          std::cout << "k=" << k << ':';
          for (const auto& s : leastLoaded(servers, k)) std::cout << ' ' << s.name << '(' << s.load << ')';
          std::cout << '\n';
      }
  }
  ```
- answer: For the K *smallest*, keep a **max**-heap of size K ordered by (load, name): its top is the worst server kept, replaced when a better one arrives — the mirror of "K largest ⇒ min-heap" (our derivation from [S050]); `std::priority_queue` with the "less means output later" comparator `before` gives exactly that [S018]. O(n log K) time, O(K) space [S050]. The tie at load 15 decides K = 3: bravo and delta (alphabetically before india) win.
- grading: 1 = output matches, heap capped at K with the right orientation and tie-break; 0.5 = output matches with a full sort or a heap of all n; 0 = india chosen for K = 3, wrong order, or doesn't compile.

### F2-Q5
- answer: A
- grading: 1 = A. For the K largest from a stream, a size-K **min**-heap keeps the current winners with the weakest on top: O(n log K) time, O(K) memory [S050]. B and D store all 10^8 numbers (O(n) memory, O(n log n)) [S050]; C has the wrong orientation — its top is the largest winner, so comparing a new number with it cannot tell whether the new number belongs in the top 100 [S050, S018]. 0 = other.

### F2-Q6
- answer: B
- grading: 1 = B. One-off K-th value, input may be reordered, memory to spare → `nth_element`, expected O(n) [S050]. A works but costs Θ(n log n) [S050]; C is O(n log n) time and holds half the data in a heap; D is the streaming running-median design, unnecessary when all data is present and only one answer is needed [S050, S013]. 0 = other (A earns no credit in mcq form).

### F2-Q7
- expected:
  ```
  k=2 m=3: 7
  k=3 m=2: 8
  k=2 m=6: -1
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // Can we form at least m runs of k adjacent lamps that are all on by day d?
  bool feasible(const std::vector<int>& on, int d, int k, int m) {
      int groups = 0, run = 0;
      for (int day : on) {
          if (day <= d) {
              if (++run == k) {
                  ++groups;
                  run = 0;
              }
          } else {
              run = 0;
          }
      }
      return groups >= m;
  }

  int earliestDay(const std::vector<int>& on, int k, int m) {
      if (static_cast<long long>(k) * m > static_cast<long long>(on.size())) return -1;
      int lo = 0;                                          // day 0: nothing is on (infeasible, m >= 1)
      int hi = *std::max_element(on.begin(), on.end());    // last day: everything is on (feasible)
      while (hi - lo > 1) {
          const int mid = lo + (hi - lo) / 2;
          if (feasible(on, mid, k, m)) hi = mid;
          else lo = mid;
      }
      return hi;
  }

  int main() {
      const std::vector<int> on{7, 3, 9, 1, 5, 6, 2, 8, 4, 10};
      std::cout << "k=2 m=3: " << earliestDay(on, 2, 3) << '\n';
      std::cout << "k=3 m=2: " << earliestDay(on, 3, 2) << '\n';
      std::cout << "k=2 m=6: " << earliestDay(on, 2, 6) << '\n';
  }
  ```
- answer: "At least m groups by day d" is monotone in d — lamps only switch on — so binary-search d with invariants f(lo) = 0, f(hi) = 1 and a greedy left-to-right count of complete groups of k as the O(n) check [S051]. Day 7: lamps 0–1 and 3–6 are on → groups {0,1}, {3,4}, {5,6} = 3. Day 8 for k = 3: lamps 3–8 are on → two groups of three. k·m = 12 > 10 lamps → −1 without searching. Total O(n log D) [S051].
- grading: 1 = output matches with binary search on the day and an O(n) greedy check; 0.5 = output matches with a linear scan over days (O(n·D)) or an O(n²) check; 0 = wrong output (typical: counting overlapping groups) or doesn't compile.

### F2-Q8
- answer: Compare a[mid] with a[mid + 1]. If a[mid] < a[mid + 1], keep [lo, mid]: walking left from mid + 1 the values go down at least once, and a strictly descending walk inside a finite range must stop at a valley (or reach index lo, which is then a valley because the left border counts as higher). Otherwise (a[mid] > a[mid + 1]) keep [mid + 1, hi] by the mirror argument. This is the "unsorted but still binary-searchable" case: the search needs a monotone decision, not a sorted array — the mirror image of peak finding [S051]. Trace: lo = 0, hi = 6 → mid = 3: a[3] = 6 < a[4] = 8 → hi = 3; mid = 1: a[1] = 7 > a[2] = 4 → lo = 2; mid = 2: a[2] = 4 < a[3] = 6 → hi = 2; lo = hi = 2 → **index 2** (value 4). (Index 5, value 5, is also a valley; the search returns one valley, not all.) O(log n).
- grading: 1 = correct comparison rule + why a valley remains + correct trace ending at index 2; 0.5 = correct rule and answer but no argument, or a trace slip; 0 = claims sorting is needed or answers by linear scan only.

### F2-Q9
- answer: False
- grading: 1 = False. `std::lower_bound` requires the range to be partitioned with respect to `element < x`; a decreasing range is not (the small elements are at the end), so the call breaks its precondition and the result is meaningless/undefined [S051]. Pass `std::greater<>{}` so the comparator matches the order. 0 = True.

### F2-Q10
- answer: 720
- accept: 720 | 6! | 6!=720
- grading: 1 = 720 = 6!. The permutation tree has n! leaves; at n ≤ ~10 the table still allows O(n!) [S052, S056]. 0 = 64 (subsets) or 36.

### F2-Q11
- answer: B
- grading: 1 = B. "How many ways" with a large answer is the signal to count with DP instead of listing every combination; processing coin by coin counts each multiset once, O(amount × coins) [S052, S057, S036]. A lists a huge number of combinations just to count them [S052]; C finds the fewest coins, not the number of ways; D produces one way. 0 = other.

### F2-Q12
- answer: Sorted items {1, 1, 2}, target 2: valid combinations {1, 1} and {2}. With `i > 0`, the recursion at depth 1 starts at start = 1 and meets i = 1, where a[1] == a[0] → skipped, so **{1, 1} is lost**. The guard should only stop an equal value being chosen *again at the same depth* — i.e. as an alternative to the previous sibling — which is exactly `i > start`; taking the second 1 *one level deeper* (after the first 1) is a different combination and must be allowed [S052]. Sorting puts equal values next to each other; without it, equal values at the same depth are not adjacent and the guard misses duplicates [S052].
- grading: 1 = {1, 1} named as the lost combination + the same-depth vs deeper-level distinction + the sorting reason; 0.5 = correct guard but the example or the sorting reason missing; 0 = claims `i > 0` is correct.

### F2-Q13
- expected:
  ```
  order: 6 5 4 2 3 1 0
  with 1->5: cycle
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  enum class Colour { White, Grey, Black };

  // returns false if a back edge (cycle) is found
  bool dfs(int v, const std::vector<std::vector<int>>& adj, std::vector<Colour>& colour, std::vector<int>& finished) {
      colour[static_cast<std::size_t>(v)] = Colour::Grey;
      for (int w : adj[static_cast<std::size_t>(v)]) {
          const Colour c = colour[static_cast<std::size_t>(w)];
          if (c == Colour::Grey) return false;   // edge back to an unfinished ancestor
          if (c == Colour::White && !dfs(w, adj, colour, finished)) return false;
      }
      colour[static_cast<std::size_t>(v)] = Colour::Black;
      finished.push_back(v);
      return true;
  }

  bool topoOrder(int n, const std::vector<std::pair<int, int>>& edges, std::vector<int>& order) {
      std::vector<std::vector<int>> adj(static_cast<std::size_t>(n));
      for (auto [u, v] : edges) adj[static_cast<std::size_t>(u)].push_back(v);
      for (auto& list : adj) std::sort(list.begin(), list.end());   // ascending neighbour order
      std::vector<Colour> colour(static_cast<std::size_t>(n), Colour::White);
      order.clear();
      for (int v = 0; v < n; ++v)
          if (colour[static_cast<std::size_t>(v)] == Colour::White && !dfs(v, adj, colour, order)) return false;
      std::reverse(order.begin(), order.end());
      return true;
  }

  void report(const char* label, int n, const std::vector<std::pair<int, int>>& edges) {
      std::vector<int> order;
      std::cout << label << ':';
      if (!topoOrder(n, edges, order)) {
          std::cout << " cycle\n";
          return;
      }
      for (int v : order) std::cout << ' ' << v;
      std::cout << '\n';
  }

  int main() {
      std::vector<std::pair<int, int>> edges{{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}, {6, 4}};
      report("order", 7, edges);
      edges.push_back({1, 5});
      report("with 1->5", 7, edges);
  }
  ```
- answer: Finish order: 0 (no out-edges), 1, then DFS(2) → 3 (→ 1 already black) finishes 3, 2; 4 (0, 1 black), 5 (0, 2 black), 6 (4 black) → finished 0 1 3 2 4 5 6, reversed 6 5 4 2 3 1 0; every edge points forward [S058]. With 1→5, DFS(1) → 5 → 2 → 3 → 1 meets a grey vertex: back edge 3→1, cycle 1 → 5 → 2 → 3 → 1. A plain visited flag would not detect it; colours do (our derivation from [S058]). O(V + E).
- grading: 1 = output matches with grey/black colours (or an equivalent on-stack flag); 0.5 = correct order but cycle detection missing or done separately in O(V·(V + E)), or Kahn's algorithm with a different (valid) order and a note; 0 = invalid order, "cycle" missed, or doesn't compile.

### F2-Q14
- answer: **Signals:** grid of cells with moves → implicit graph (P4) [S013]; "cheapest total cost" with entry costs 1 or 5 → weighted shortest path, all weights positive → Dijkstra [S031]; moves in **four** directions → paths can turn back, so dependencies have cycles; 2.5·10^5 cells, ≤ 10^6 edges → O(E log V) ≈ 2·10^7, fine [S056]. **Method set:** Dijkstra with a `std::priority_queue` min-heap (`std::greater<>`) of (cost, cell) and lazy deletion [S031, S018]. **Rejected:** (1) BFS counting moves — minimises the number of moves, not the cost; a detour over roads can beat a straight line through swamp [S031]. (2) The "grid ⇒ DP table" reflex (right/down fill) — only valid when moves go right/down; with four directions there is no fill order [S057]. **Algorithm:** (1) dist = ∞, dist[start] = cost of the start cell if the statement counts it (state the assumption), push it; (2) pop the smallest (d, cell), skip if d > dist[cell]; (3) for each of 4 neighbours relax dist[nb] = d + cost(nb) and push; (4) stop when the target is popped. **Complexity:** O(R·C·log(R·C)) time, O(R·C) space. **Tests:** a 3 × 3 map whose middle column is swamp except the bottom cell (the best route bends around); a map of only roads (answer = Manhattan distance, as BFS would say); 1 × 1 map (0 or the cell's cost by the stated assumption).
- grading: 1 = signals + Dijkstra with min-heap + both reflexes rejected (or one with a sharp reason) + complexity + tests including a detour case; 0.5 = Dijkstra but no rejection or wrong complexity, or "0-1"/BFS variant without handling cost 5; 0 = BFS or right/down DP as the proposal.

### F2-Q15
- answer: False
- grading: 1 = False. Skipping the parent is enough only on a tree. A connected undirected graph with a cycle (e.g. a triangle 0–1–2) lets the walk return to a vertex through a different neighbour and loop forever; graphs need a visited set [S013]. 0 = True.

### F2-Q16
- answer: 12 6 2
- accept: 12 6 2 | 12, 6, 2 | 12,6,2 | [12, 6, 2]
- grading: 1 = exact. Pop 8 → push 12, then 4 → [12, 4]; pop 4 → push 6, then 2 → [12, 6, 2] (bottom→top); the left child is on top, so it is visited next [S053]. 0 = `12 2 6` (pushes the left child first — the classic pre-order mistake) or other.

### F2-Q17
- answer: (a) The recursion depth equals the chain length, 10^6 frames — far beyond a typical thread stack, so it can overflow [S053]. Rewrite with an explicit `std::vector` used as a stack of nodes (or of small frame objects if work must happen after the children — our derivation from [S053]); extra memory O(h) = O(n) in the worst case, but on the heap, which can hold it [S053]. For a chain, a simple loop following "next" even needs O(1). (b) The memoised recursion also goes 10^6 calls deep and keeps an O(n) cache; simulating its frames would be clumsy. Rewrite bottom-up: fill ways[0], ways[1], … in increasing i — tabulation, not frame simulation [S053, S017]; since only the last two values are needed, O(1) extra memory [S017].
- grading: 1 = depth risk explained for both + explicit stack for (a) + bottom-up table (with the O(1) remark) for (b); 0.5 = correct rewrites but no memory statement, or frame simulation for (b); 0 = "the compiler removes the recursion" or no rewrite.

### F2-Q18
- expected:
  ```
  k=3: length 6 (start 0)
  k=0: length 4 (start 3)
  k=10: none
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  struct Segment {
      int length;
      int start;
  };

  Segment longestWithSum(const std::vector<int>& a, long long k) {
      std::unordered_map<long long, int> first;   // prefix value -> first index where it occurred
      first[0] = 0;                               // empty prefix before index 0
      long long prefix = 0;
      Segment best{0, -1};
      for (std::size_t j = 0; j < a.size(); ++j) {
          prefix += a[j];
          const int end = static_cast<int>(j) + 1;   // prefix covers a[0..j]
          auto it = first.find(prefix - k);
          if (it != first.end() && end - it->second > best.length) best = {end - it->second, it->second};
          first.try_emplace(prefix, end);            // keep only the FIRST occurrence
      }
      return best;
  }

  int main() {
      const std::vector<int> a{2, -1, 3, -2, 4, -3, 1, 2};
      for (long long k : {3LL, 0LL, 10LL}) {
          const Segment s = longestWithSum(a, k);
          std::cout << "k=" << k << ": ";
          if (s.length == 0) std::cout << "none\n";
          else std::cout << "length " << s.length << " (start " << s.start << ")\n";
      }
  }
  ```
- answer: Prefix sums P = 0, 2, 1, 4, 2, 6, 3, 4, 6. A run [i, j) has total P[j] − P[i]; for the **longest** run ending at j, the start must be the *first* index with P[i] = P[j] − k, so the map stores only first occurrences (seeded with P[0] = 0 at index 0) [S058, S013]. k = 3: P[6] − P[0] = 3 → length 6 from 0. k = 0: P[3] = P[7] = 4 → length 4 from 3. k = 10: no pair. Updating only on a strictly longer run keeps the earliest start. O(n) expected time, O(n) space [S039]. A window would fail because values can be negative.
- grading: 1 = output matches with one pass and a first-occurrence map; 0.5 = output matches with the O(n²) double loop, or the map overwritten with later indices but fixed another way; 0 = wrong output (overwriting gives shorter runs) or doesn't compile.

### F2-Q19
- answer: A
- grading: 1 = A. A run from index 0 to j has total P[j] − P[0] with P[0] = 0, the empty prefix; without the seed those runs are missed [S058]. B, C and D are wrong: the seed has nothing to do with collisions or signs, and it changes the result. 0 = other.

### F2-Q20
- answer: B
- grading: 1 = B. A fixed small alphabet means a counting array: O(n) time, 26 counters of extra space [S010]. A is correct but O(n log n) and needs copies (or destroys the inputs) [S037]; C is correct but carries hashing overhead and node memory for no gain [S039]; D is O(n²) ≈ 10^12 for 10^6 letters [S056]. 0 = other.

### F2-Q21
- expected:
  ```
  n=10: greedy 4, dp 3
  n=27: greedy 3, dp 3
  first failure: 10
  failures in 1..100: 39
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  int greedySteps(int n) {
      int steps = 0;
      while (n > 1) {
          if (n % 3 == 0) n /= 3;
          else if (n % 2 == 0) n /= 2;
          else n -= 1;
          ++steps;
      }
      return steps;
  }

  std::vector<int> dpSteps(int limit) {   // best[n] = fewest operations from n down to 1
      std::vector<int> best(static_cast<std::size_t>(limit) + 1, 0);
      for (int n = 2; n <= limit; ++n) {
          const auto un = static_cast<std::size_t>(n);
          int b = best[un - 1] + 1;
          if (n % 2 == 0) b = std::min(b, best[un / 2] + 1);
          if (n % 3 == 0) b = std::min(b, best[un / 3] + 1);
          best[un] = b;
      }
      return best;
  }

  int main() {
      const int limit = 100;
      const auto best = dpSteps(limit);
      for (int n : {10, 27})
          std::cout << "n=" << n << ": greedy " << greedySteps(n) << ", dp " << best[static_cast<std::size_t>(n)] << '\n';
      int first = -1, failures = 0;
      for (int n = 1; n <= limit; ++n)
          if (greedySteps(n) != best[static_cast<std::size_t>(n)]) {
              ++failures;
              if (first == -1) first = n;
          }
      std::cout << "first failure: " << first << '\n';
      std::cout << "failures in 1..100: " << failures << '\n';
  }
  ```
- answer: Greedy on 10: 10 → 5 → 4 → 2 → 1 (4 steps); optimum 10 → 9 → 3 → 1 (3 steps) — subtracting first sets up a division by 3, so the locally best move is not safe [S057]. The problem has optimal substructure and overlapping subproblems (many paths reach the same number), so DP fits: best[1] = 0, best[n] = 1 + min(best[n − 1], best[n/2] if even, best[n/3] if divisible), filled for n = 2…N, O(N) time and space [S057, S017]. The scan over 1…100 is the counter-example search that shows the greedy rule fails often (39 times).
- grading: 1 = output matches with bottom-up DP and the stated greedy; 0.5 = output matches but the optimum is computed by exponential recursion or per-n BFS; 0 = wrong output or doesn't compile.

### F2-Q22
- answer: Counter-example: [1, 5), [4, 7), [6, 10). The shortest talk is [4, 7) (length 3); it overlaps both others, so the rule books **1** talk, while [1, 5) and [6, 10) fit together → optimum **2**. The provably optimal rule is **earliest end time first** (sort by end, take each talk that starts no earlier than the last taken one ends) [S035]. Exchange argument: let O be an optimal schedule and g the talk with the earliest end; replacing O's first talk by g keeps O valid (g ends no later, so it cannot overlap O's second talk) and keeps its size; repeat on the remaining talks [S057, S035].
- grading: 1 = a valid counter-example with both counts + earliest-end rule + a correct exchange sketch; 0.5 = two of the three; 0 = no valid counter-example and no correct rule.

### F2-Q23
- answer: A
- grading: 1 = A. DP needs optimal substructure and overlapping subproblems [S057]. B is the binary-search signal [S051]; C describes when **greedy** is provably optimal [S057]; D is not sufficient — small n alone does not imply any method [S056]. 0 = other.

### F2-Q24
- answer: **Lookup cost:** both are O(m) for a word of length m — the hash set hashes and compares the word (expected O(m)), the trie follows m links; the trie's cost does not depend on the number of words [S054, S013]. In practice the hash set is usually faster on plain random lookups [S054]. **Memory:** the trie with 26 pointers per node wastes most of them (mostly null), often far more than the strings themselves; the hash set stores each word once plus bucket overhead [S054, S039]. **Abilities:** only the trie enumerates words by prefix, in alphabetical order, and supports longest-prefix match; the hash set gives only exact membership (with expected, not worst-case, O(1) probes) [S054, S039]. **Decision:** ship the hash set — the requirement is exact lookup only. Switch to a trie (or a compressed trie) if the product adds autocomplete, "words starting with …" or ordered listing [S054].
- grading: 1 = same O(m) stated, memory trade-off, abilities of each, hash set chosen with a correct switching condition; 0.5 = choice right but claims the trie is asymptotically faster, or memory not discussed; 0 = recommends the trie for exact lookup because "tries are faster".

### F2-Q25
- answer: A
- grading: 1 = A. Prefix enumeration in alphabetical order with frequent inserts: a trie inserts in O(word length) and lists a prefix's subtree in letter order [S054]. B answers each query well (`lower_bound` then scan [S051]) but each insertion into a sorted vector shifts O(n) elements — bad with thousands of inserts per minute. C scans the whole list per query; D stores every prefix of every word explicitly (O(total length²) characters in the worst case) and still needs sorting per query (our derivation from [S054]). 0 = other.

### F2-Q26
- answer: O(m)
- accept: O(m) | m | O(length) | O(key length) | O(m), independent of N
- grading: 1 = O(m): one link per character, independent of the number of stored keys [S054]. 0 = O(N), O(log N) or O(m log N) (the balanced-BST cost [S054]).

### F2-Q27
- expected:
  ```
  x0=1: mu 1 lambda 5
  x0=2: mu 2 lambda 5
  x0=5: mu 3 lambda 5
  ```
- solution:
  ```cpp
  #include <iostream>

  int f(int x) { return (x * x + 3) % 13; }

  struct CycleInfo {
      int mu;
      int lambda;
  };

  CycleInfo floyd(int x0) {
      // phase 1: tortoise 1 step, hare 2 steps, until they meet inside the cycle
      int tortoise = f(x0), hare = f(f(x0));
      while (tortoise != hare) {
          tortoise = f(tortoise);
          hare = f(f(hare));
      }
      // phase 2: restart the tortoise; both move 1 step; they meet at index mu
      int mu = 0;
      tortoise = x0;
      while (tortoise != hare) {
          tortoise = f(tortoise);
          hare = f(hare);
          ++mu;
      }
      // phase 3: walk once around the cycle
      int lambda = 1;
      hare = f(tortoise);
      while (tortoise != hare) {
          hare = f(hare);
          ++lambda;
      }
      return {mu, lambda};
  }

  int main() {
      for (int x0 : {1, 2, 5}) {
          const CycleInfo c = floyd(x0);
          std::cout << "x0=" << x0 << ": mu " << c.mu << " lambda " << c.lambda << '\n';
      }
  }
  ```
- answer: Sequences: from 1: 1, 4, 6, 0, 3, 12, 4, … → cycle {4, 6, 0, 3, 12}, μ = 1, λ = 5. From 2: 2, 7, 0, 3, 12, 4, 6, 0, … → μ = 2, λ = 5. From 5: 5, 2, 7, 0, … → μ = 3, λ = 5. Phase 1 meets inside the cycle; phase 2 restarts one pointer at x₀ and the first equality is at index μ; phase 3 walks once around for λ — O(μ + λ) time, O(1) memory [S055]. A set of seen values also works but uses O(μ + λ) memory [S055].
- grading: 1 = output matches using the three phases and no container; 0.5 = output matches with a set/map of seen values (or phase 1 step count used as λ and corrected another way); 0 = wrong μ (e.g. treats the meeting point as the cycle start) or doesn't compile.

### F2-Q28
- answer: B
- grading: 1 = B. The first meeting point is inside the cycle but generally not its start; phase 2 (restart one pointer, move both one step) meets at index μ, the cycle's first node [S055]. A is the classic misconception; C — phase 1 does not give λ directly (phase 3 walks around the cycle) [S055]; D is wrong — one meeting already proves a cycle. 0 = other.

### F2-Q29
- expected:
  ```
  min limit: 3
  reachable(2): 0
  flat: 0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <cstdlib>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  using Grid = std::vector<std::vector<int>>;

  // BFS check: can we walk from the top-left to the bottom-right using steps whose height change is <= limit?
  bool reachable(const Grid& h, int limit) {
      const int rows = static_cast<int>(h.size()), cols = static_cast<int>(h[0].size());
      std::vector<std::vector<bool>> seen(h.size(), std::vector<bool>(h[0].size(), false));
      std::queue<std::pair<int, int>> q;
      q.push({0, 0});
      seen[0][0] = true;
      const int dr[4] = {-1, 1, 0, 0};
      const int dc[4] = {0, 0, -1, 1};
      while (!q.empty()) {
          auto [r, c] = q.front();
          q.pop();
          if (r == rows - 1 && c == cols - 1) return true;
          for (int k = 0; k < 4; ++k) {
              const int nr = r + dr[k], nc = c + dc[k];
              if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
              const auto ur = static_cast<std::size_t>(nr), uc = static_cast<std::size_t>(nc);
              if (seen[ur][uc]) continue;
              if (std::abs(h[ur][uc] - h[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)]) > limit) continue;
              seen[ur][uc] = true;
              q.push({nr, nc});
          }
      }
      return false;
  }

  int minLimit(const Grid& h) {
      int maxH = 0, minH = h[0][0];
      for (const auto& row : h)
          for (int x : row) {
              maxH = std::max(maxH, x);
              minH = std::min(minH, x);
          }
      int lo = -1, hi = maxH - minH;   // hi always works; lo = -1 never does
      while (hi - lo > 1) {
          const int mid = lo + (hi - lo) / 2;
          if (reachable(h, mid)) hi = mid;
          else lo = mid;
      }
      return hi;
  }

  int main() {
      const Grid h{{1, 3, 8, 9}, {2, 9, 4, 2}, {5, 6, 3, 7}, {9, 8, 2, 1}};
      const int best = minLimit(h);
      std::cout << "min limit: " << best << '\n';
      std::cout << "reachable(" << best - 1 << "): " << reachable(h, best - 1) << '\n';
      const Grid flat{{4, 4}, {4, 4}};
      std::cout << "flat: " << minLimit(flat) << '\n';
  }
  ```
- answer: Two methods combined: **binary search on the answer** — "a route exists with steps ≤ L" is monotone in L (a larger limit only adds allowed steps) [S051] — and **BFS** as the feasibility check on the grid graph, keeping only edges with |Δh| ≤ L [S031]. Search L in [0, max − min]; cost O(R·C·log H) [S051]. Route for L = 3: 1 → 2 → 5 → 6 → 3 → 2 → 1 (largest step 3); with L = 2 the start region {1, 3, 2} has no further allowed step. Other valid combinations: Dijkstra where a path's cost is its largest step, or union-find adding edges in increasing |Δh| until the corners join — both acceptable in discussion [S031, S030].
- grading: 1 = output matches with binary search + BFS/DFS check (or a correct minimax Dijkstra / sorted-edges union-find); 0.5 = output matches with a linear scan over L; 0 = wrong output (e.g. ordinary shortest-path sum instead of the largest step) or doesn't compile.

### F2-Q30
- answer: **Candidate 1 — sort + binary search:** sort the 10^6 loan days once (O(n log n)); each question = `upper_bound(b) − lower_bound(a)`, O(log n) [S051]. Total O(n log n + q log n), O(n) memory. **Candidate 2 — counting + prefix sums:** days are bounded (1…3650), so count loans per day in an array, build running totals P (P[0] = 0), answer P[b] − P[a − 1] in O(1) [S058]. Total O(n + D + q), O(D) = 3651 counters. **Choose candidate 2** (bounded day range, smaller memory, O(1) per question); candidate 1 would win if days were unbounded (e.g. timestamps up to 10^12). **Proposal card — Signals:** many range-count questions over a fixed data set; the key (day) has a small bounded range; "between a and b inclusive". **Method set:** per-day counts + prefix sums (extension of P6) [S058]. **Rejected:** scanning all records per question — 10^6 × 10^5 = 10^11 operations [S056]; (and candidate 1 as above, valid but slower and O(n) memory). **Algorithm:** (1) cnt[d]++ for each record; (2) P[d] = P[d − 1] + cnt[d] for d = 1…3650; (3) answer P[b] − P[a − 1], clamping a, b to [1, 3650] and returning 0 if a > b. **Complexity:** O(n + D + q) time, O(D) space; 64-bit totals are safe. **Tests:** a = b = a day with no loans → 0; a = 1, b = 3650 → 10^6 (all records); a > b → 0; off-by-one check with loans exactly on day a and on day b.
- grading: 1 = both candidates with correct costs + a justified choice + complete card with the off-by-one test; 0.5 = only one valid candidate with a correct card, or both but the comparison is wrong; 0 = per-question scan as the proposal or no workable algorithm.

### F2-Q31
- answer: **Signals:** junctions and one-way corridors → directed graph (P4); travel times positive → weighted shortest paths → Dijkstra [S031]; "for every junction … nearest station" → many sources/targets at once; V = 10^4, E = 5·10^4. **Method set (two methods combined):** reverse every corridor, then one **multi-source Dijkstra** on the reversed graph starting from all stations at distance 0 with a min-heap [S031, S018]; in the reversed graph, the distance from the nearest station to a junction equals the robot's time from that junction to the station. **Rejected:** Dijkstra from every junction — 10^4 runs × O(E log V) ≈ 10^4 × 7·10^5 = 7·10^9 operations [S056]; BFS — ignores the weights [S031]; (one reversed Dijkstra per station = 100 runs works but costs 100× more). **Algorithm:** (1) build the reversed adjacency lists; (2) dist = ∞, push (0, s) for every station s; (3) standard Dijkstra pop/relax with stale-entry skipping; (4) print dist[v] or "never" if ∞. **Complexity:** O((V + E) log V) ≈ 10^6 operations, O(V + E) memory [S031]. **Tests:** a junction that can reach a station only through a long chain while a nearer station is unreachable because of direction (catches "forgot to reverse"); a station itself → 0; a junction with no outgoing corridor → "never".
- grading: 1 = signals + reversal + multi-source Dijkstra + a valid rejection with numbers + complexity + a direction-sensitive test; 0.5 = 100 separate Dijkstras (correct, suboptimal) or forgets the reversal but otherwise sound; 0 = BFS or one Dijkstra per junction as the proposal.

### F2-Q32
- answer: **Signals:** "can it be cut" / "fewest words" over a string → optimisation over prefixes of the text with overlapping subproblems (the same position is reached by many cuttings) → DP over positions (P7) [S057, S017]; many dictionary words, matched as prefixes of the remaining text → a trie (P8/P9) [S054]; text 10^5, word length ≤ 20 → about 2·10^6 steps. **Method set:** DP best[i] = fewest words covering the first i letters + a trie walk from each reachable position i that enumerates every dictionary word starting at i [S054, S017]. **Rejected:** backtracking over all cuttings — exponential on texts like "aaaa…ab" where many cuttings share suffixes [S052, S057]; (a hash set of words probing all lengths 1…20 at each i also works, but hashes up to 20 substrings per position — O(n·L²) characters — versus O(n·L) for the trie walk [S039, S054]). **Algorithm:** (1) build a trie of the dictionary; (2) best[0] = 0, others ∞; (3) for i = 0…n−1 with best[i] < ∞, walk the trie along text[i…]; at each node marking a word end at position j, best[j] = min(best[j], best[i] + 1); stop at a missing child or after 20 letters; (4) answer best[n] or "impossible". **Complexity:** O(n·L) time with L = 20, trie memory O(total dictionary length) nodes, O(n) for best [S054]. **Tests:** dictionary {a, ab, abc, cd} with text "abcd" → 2 (ab + cd; the greedy longest match "abc" fails); text "aaaa…ab" with dictionary {a, aa} → impossible quickly; empty text → 0.
- grading: 1 = signals + DP over positions combined with trie (or hash) matching + a valid rejection + O(n·L)-type complexity + a test where greedy longest-match fails; 0.5 = correct DP but word matching cost ignored/wrong, or no rejection; 0 = backtracking or greedy longest match as the proposal.
