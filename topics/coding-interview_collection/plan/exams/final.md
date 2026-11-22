# Final exam — Coding Interview (day 14)

Covers all lessons L01–L10 (ST01–ST18). 40 questions, ~55 min. Pass mark 70 %.
Code exercises are compiled and run when you submit; there is no output feedback before submission. For
algorithm exercises, correct output with a worse complexity than the one asked for earns at most 0.5.
Some problems do not name the technique — choosing it is part of the task.

## Questions

### F-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: You are about to **design** an algorithm for a new problem on the whiteboard. Which example is the most useful to work through by hand first?
- options: A) The smallest possible input, e.g. an empty array or one element B) A specific, reasonably large example that is not a special case (not sorted, no symmetric values) C) An already sorted example, because it is easiest to trace D) No example — go straight to the brute force

### F-Q2
- subtopic: ST01
- type: explain
- difficulty: 3
- question: **Solve it (no code required).** Given an array of n integers, return an array `out` where `out[i]` is the product of all elements **except** `a[i]`. You may not use division (the array may contain zeros). Give the 6-step outline: clarifying questions, a non-special example of your own, the brute force with time and space, the optimization (name the technique), the optimized time and space and the BCR, and three test cases with expected outputs.

### F-Q3
- subtopic: ST02
- type: short
- difficulty: 1
- question: Give the Big O time of this loop in terms of n: `for (long long i = 1; i < n; i *= 3) ++steps;`

### F-Q4
- subtopic: ST02
- type: explain
- difficulty: 2
- question: A hand-written dynamic array grows when full. Policy P1 adds room for **100 more** elements each time; policy P2 makes the new capacity **1.5×** the old one (rounded up). For n appends starting from capacity 1, derive the total number of element copies for each policy (Big O is enough, show the sum) and the amortized cost per append. Which policy gives amortized O(1), and why does "amortized" here **not** mean "average over random inputs"?

### F-Q5
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `std::size_t longest_zero_sum(const std::vector<int>& a)` returning the length of the longest contiguous subarray whose elements sum to 0 (0 if there is none). Values may be negative. Required: **O(n) expected time**. Print the five results as in the starter.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  std::size_t longest_zero_sum(const std::vector<int>& a) {
      // TODO
      (void)a;
      return 0;
  }

  int main() {
      std::cout << "mixed: " << longest_zero_sum({3, -1, 4, -3, -2, 5, -6, 1}) << '\n';
      std::cout << "empty: " << longest_zero_sum({}) << '\n';
      std::cout << "no zero: " << longest_zero_sum({1, 2}) << '\n';
      std::cout << "single zero: " << longest_zero_sum({0}) << '\n';
      std::cout << "alternating: " << longest_zero_sum({4, -4, 4, -4}) << '\n';
  }
  ```

### F-Q6
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: In a hash table with separate chaining, a lookup is O(1) even in the worst case, because the hash function sends the key directly to its bucket.

### F-Q7
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: Which problem is solved **correctly** by the plain variable sliding window (extend right; shrink from the left while the window violates the condition)?
- options: A) Longest subarray with sum ≤ t when all values are ≥ 0 B) Longest subarray with sum ≤ t when values may be negative C) Number of subarrays with sum exactly t when values may be negative D) Shortest subarray with sum ≥ t when values may be negative

### F-Q8
- subtopic: ST04
- type: short
- difficulty: 2
- question: Opposite-end two pointers search the sorted array `{-4, -1, 2, 5, 7, 11}` for two values with sum 6: start with `l` at −4 and `r` at 11; if the sum is too small move `l` right, if too big move `r` left. Which pair of values is reported? (Answer as two numbers, smaller first.)

### F-Q9
- subtopic: ST05
- type: mcq
- difficulty: 1
- question: In GoogleTest, what is the difference between `ASSERT_EQ(a, b)` and `EXPECT_EQ(a, b)` when the values differ?
- options: A) None — they are aliases B) `ASSERT_EQ` records the failure and returns from the current test function; `EXPECT_EQ` records it and continues C) `EXPECT_EQ` aborts the whole test program; `ASSERT_EQ` only prints a warning D) `ASSERT_EQ` is checked only in debug builds

### F-Q10
- subtopic: ST05
- type: explain
- difficulty: 2
- question: You wrote `std::optional<int> second_largest(std::span<const int> v)` (largest value strictly smaller than the maximum; `nullopt` if none). List test inputs with their expected results, organised by the four groups normal / extreme / illegal-or-degenerate / strange, at least two per group, and point out which of them are **boundary values** of the "how many distinct values" partition.

### F-Q11
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: Two singly linked lists may merge into a shared tail. How do you decide that they **intersect**?
- options: A) Some node of list 1 has the same value as some node of list 2 B) The two lists have the same length C) Some node of list 1 *is* (same address as) a node of list 2 — in particular, the last nodes are the same node D) The first nodes have equal values

### F-Q12
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `std::unique_ptr<Node> merge(std::unique_ptr<Node> a, std::unique_ptr<Node> b)` that merges two sorted lists into one sorted list by **relinking the existing nodes** (no new nodes, no copying values, no raw `new`/`delete`). Required: O(m + n) time, O(1) extra space. Print the three merges as in the starter.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <utility>
  #include <vector>

  struct Node {
      int val;
      std::unique_ptr<Node> next;
  };

  std::unique_ptr<Node> build(const std::vector<int>& v) {
      std::unique_ptr<Node> head;
      for (auto it = v.rbegin(); it != v.rend(); ++it) head = std::make_unique<Node>(Node{*it, std::move(head)});
      return head;
  }

  void print(const std::unique_ptr<Node>& h) {
      if (!h) std::cout << "(empty)";
      for (const Node* p = h.get(); p; p = p->next.get()) std::cout << p->val << (p->next ? " " : "");
      std::cout << '\n';
  }

  std::unique_ptr<Node> merge(std::unique_ptr<Node> a, std::unique_ptr<Node> b) {
      // TODO
      (void)a; (void)b;
      return nullptr;
  }

  int main() {
      print(merge(build({1, 4, 6, 9}), build({2, 3, 6, 10, 12})));
      print(merge(build({}), build({5})));
      print(merge(build({}), build({})));
  }
  ```

### F-Q13
- subtopic: ST07
- type: true-false
- difficulty: 1
- question: After `std::stack<int> s; s.push(3); s.push(8);`, the line `int x = s.pop();` compiles and stores 8 in `x`.

### F-Q14
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: Daily temperatures are given in order. For each day, output how many days you have to wait for a **strictly warmer** day (0 if none). Required: **O(n)** time — the O(n²) "scan forward from every day" earns at most 0.5. Print the three results as in the starter.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <stack>
  #include <vector>

  std::vector<int> wait_warmer(const std::vector<int>& t) {
      // TODO
      return std::vector<int>(t.size(), 0);
  }

  void show(const std::vector<int>& t) {
      const auto r = wait_warmer(t);
      if (r.empty()) std::cout << "(empty)";
      for (std::size_t i = 0; i < r.size(); ++i) std::cout << (i ? " " : "") << r[i];
      std::cout << '\n';
  }

  int main() {
      show({30, 28, 31, 29, 27, 33, 32, 35});
      show({5, 4, 3});
      show({});
  }
  ```

### F-Q15
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: What is the time to build a binary heap from n unordered elements with the bottom-up (Floyd) heapify, compared with inserting them one at a time?
- options: A) Both O(n log n) B) Heapify O(n); n inserts O(n log n) C) Heapify O(log n); n inserts O(n) D) Heapify O(n log n); n inserts O(n)

### F-Q16
- subtopic: ST08
- type: exercise
- difficulty: 3
- language: cpp
- question: A shop records sale prices one at a time. After **each** sale, print the **lower median** of all prices so far (for an odd count the middle value; for an even count the smaller of the two middle values) — an integer. Required: O(log n) per sale and O(1) per median query; re-sorting after each sale earns at most 0.5. Print the medians on one line separated by spaces.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // TODO: a structure with add(int) and lower_median()

  int main() {
      const std::vector<int> sales{10, 30, 20, 50, 40, 5, 60, 1};
      // print the lower median after each sale, space-separated, one line
  }
  ```

### F-Q17
- subtopic: ST08
- type: true-false
- difficulty: 2
- question: The tree `10( 5( 2, 12 ), 15 )` (notation `v(left, right)`) is a valid binary search tree, because every node's left child is smaller and its right child is larger than the node itself.

### F-Q18
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: A chess knight moves in an "L" (2 squares one way, 1 square perpendicular). Write `int knight_moves(int n, std::string_view from, std::string_view to)` that returns the minimum number of moves on an n × n board (squares named like `a1`, file letter then rank digit; n ≤ 9), or −1 if `to` cannot be reached. Required: O(n²) per query. Print the four queries as in the starter.
- starter:
  ```cpp
  #include <iostream>
  #include <queue>
  #include <string_view>
  #include <vector>

  int knight_moves(int n, std::string_view from, std::string_view to) {
      // TODO
      (void)n; (void)from; (void)to;
      return -1;
  }

  int main() {
      std::cout << "8x8 a1->h8: " << knight_moves(8, "a1", "h8") << '\n';
      std::cout << "8x8 a1->b2: " << knight_moves(8, "a1", "b2") << '\n';
      std::cout << "8x8 a1->a1: " << knight_moves(8, "a1", "a1") << '\n';
      std::cout << "3x3 a1->b2: " << knight_moves(3, "a1", "b2") << '\n';
  }
  ```

### F-Q19
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: Match the tasks to algorithms: (1) fewest flight legs between two airports; (2) cheapest route when every ticket price is ≥ 0; (3) an order in which to compile modules with "must be compiled before" dependencies; (4) cables are added one by one — report the first cable that connects two already-connected machines. Which line is correct?
- options: A) 1 Dijkstra, 2 BFS, 3 union-find, 4 topological sort B) 1 BFS, 2 Dijkstra, 3 topological sort, 4 union-find C) 1 DFS, 2 BFS, 3 Dijkstra, 4 topological sort D) 1 BFS, 2 BFS, 3 topological sort, 4 DFS from scratch after every cable

### F-Q20
- subtopic: ST09
- type: explain
- difficulty: 3
- question: A teammate's Dijkstra stores `std::priority_queue<std::pair<long long, int>> pq;` with pairs (distance, vertex), pushes `(dist[v], v)` whenever an edge improves `dist[v]`, and processes every popped pair by relaxing all outgoing edges of its vertex. (a) Find the two bugs and describe what each one does to correctness or running time. (b) Give the corrected declaration and the extra check. (c) State the resulting time complexity for n vertices and m edges. (d) Why would plain BFS not be a correct replacement for this weighted graph, and what property of the weights does Dijkstra itself rely on?

### F-Q21
- subtopic: ST10
- type: short
- difficulty: 2
- question: Sorting `"aabb"` and then calling `std::next_permutation` in a `do … while` loop prints each **distinct** arrangement exactly once. How many lines are printed? (Answer with a number.)

### F-Q22
- subtopic: ST10
- type: short
- difficulty: 2
- question: A backtracking routine builds strings of length 4 over the letters `a` and `b`, appending one letter at a time and abandoning any partial string that contains `bb`. How many complete strings does it print? (Answer with a number.)

### F-Q23
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: Which description is **memoization**?
- options: A) Filling a table from the smallest subproblems up to the full problem in a loop B) Keeping the plain top-down recursion but caching each subproblem's result the first time it is computed C) Trying every choice and undoing it after the recursive call D) Always taking the locally best choice

### F-Q24
- subtopic: ST11
- type: exercise
- difficulty: 3
- language: cpp
- question: Two product codes must be made **identical by deleting characters** (from either or both strings; no insertions or replacements). Write `int min_deletions(std::string_view a, std::string_view b)` returning the minimum total number of deletions. Required: O(m·n) time. Print the four results as in the starter.
- starter:
  ```cpp
  #include <iostream>
  #include <string_view>
  #include <vector>

  int min_deletions(std::string_view a, std::string_view b) {
      // TODO
      (void)a; (void)b;
      return 0;
  }

  int main() {
      std::cout << "spring/sprint: " << min_deletions("spring", "sprint") << '\n';
      std::cout << "sea/eat: " << min_deletions("sea", "eat") << '\n';
      std::cout << "dynamic/mechanic: " << min_deletions("dynamic", "mechanic") << '\n';
      std::cout << "abc/(empty): " << min_deletions("abc", "") << '\n';
  }
  ```

### F-Q25
- subtopic: ST11
- type: explain
- difficulty: 2
- question: Coins are `{1, 5, 7}` and the amount is 10. (a) What does "always take the largest coin that fits" give, and what is the optimum? (b) Write the DP state, recurrence and base case for the fewest coins, including how "impossible" is represented. (c) State the time and space for amount A and k coin types.

### F-Q26
- subtopic: ST12
- type: explain
- difficulty: 3
- question: Your service sorts 10⁶ records by status code; 99 % of them have the **same** code. It uses a hand-written quicksort with **Lomuto** partitioning (last element as pivot), and it became dramatically slower than on varied data — it also crashed once with a stack overflow. Explain both symptoms. Then compare what Hoare partitioning and a three-way partition do on this input, and give the change that bounds the recursion depth by O(log n). (A textbook told you equal elements are quicksort's *best* case — say when that is true.)

### F-Q27
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: Jobs need a machine for the half-open time interval [start, end) (a job ending at t frees its machine for a job starting at t). Process jobs by start time (ties by input order) and give each job the **lowest-numbered free machine**, opening a new machine (next number) only when none is free. Print the machine of each job **in input order**, then the number of machines used. Required: O(n log n).
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  struct Job { int start; int end; };

  int main() {
      const std::vector<Job> jobs{{1, 4}, {2, 5}, {4, 7}, {3, 6}, {6, 8}, {5, 9}};
      // print:
      // assignment: <machine of job 0> <machine of job 1> ...
      // machines: <n>
  }
  ```

### F-Q28
- subtopic: ST12
- type: short
- difficulty: 2
- question: For `std::vector<int> v{2, 4, 4, 4, 7};`, give the **indices** returned by `std::lower_bound(v.begin(), v.end(), 4) - v.begin()` and `std::upper_bound(v.begin(), v.end(), 4) - v.begin()`, separated by a space.

### F-Q29
- subtopic: ST13
- type: short
- difficulty: 1
- question: What does `std::countr_zero(std::uint32_t{0})` return?

### F-Q30
- subtopic: ST13
- type: explain
- difficulty: 2
- question: Find the bugs in `bool is_pow2(int n) { return (n & (n - 1)) == 0; }` — give a concrete input for each wrong or dangerous result — and rewrite it the way you would in C++20.

### F-Q31
- subtopic: ST14
- type: explain
- difficulty: 2
- question: An interview book recommends declaring variables shared between threads `volatile`. A colleague writes:
  ```cpp
  volatile bool done = false;
  int result = 0;
  // worker thread:  result = compute(); done = true;
  // main thread:    while (!done) {}  std::cout << result;
  ```
  Explain what the C++ standard says about this program, why `volatile` does not help (and where the belief comes from), and give two correct fixes.

### F-Q32
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: `struct Base { ~Base(); /* not virtual */ virtual void run(); };` `struct Derived : Base { std::string name; };` What happens at the end of the scope of `std::unique_ptr<Base> p = std::make_unique<Derived>();`?
- options: A) `~Derived` and then `~Base` run, because `unique_ptr` remembers the real type B) Only `~Base` runs, and that is fine because `Derived` adds only a string C) Undefined behaviour: deleting a `Derived` through a `Base*` whose destructor is not virtual D) Compile error: `unique_ptr<Base>` cannot hold a `Derived`

### F-Q33
- subtopic: ST15
- type: exercise
- difficulty: 3
- language: cpp
- question: Three accounts start with 1000 each. Thread i (i = 0, 1, 2) performs 100 transfers of (i + 1) units from account i to account (i + 1) % 3. The first version locks the two account mutexes one after the other:
  ```cpp
  void transfer(Account& from, Account& to, int amount) {
      std::lock_guard a(from.m);
      std::lock_guard b(to.m);          // can deadlock
      from.balance -= amount; to.balance += amount;
  }
  ```
  Explain in one comment line why this can deadlock, then write a version that **cannot** deadlock, run the three threads, and print the final balances and the total after all threads have joined.
- starter:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  struct Account {
      std::mutex m;
      int balance = 1000;
  };

  void transfer(Account& from, Account& to, int amount) {
      // TODO: deadlock-free locking
      (void)from; (void)to; (void)amount;
  }

  int main() {
      std::array<Account, 3> acc;
      // TODO: start 3 threads, join, then print "A0=... A1=... A2=... total=..."
  }
  ```

### F-Q34
- subtopic: ST15
- type: true-false
- difficulty: 1
- question: If one thread writes a plain `int` and another thread reads it, with no mutex, atomic or thread start/join between them, the C++ memory model guarantees that the reader soon sees the new value.

### F-Q35
- subtopic: ST16
- type: short
- difficulty: 2
- question: Give gcd(126, 90) and lcm(126, 90), separated by a space.

### F-Q36
- subtopic: ST16
- type: explain
- difficulty: 2
- question: A candidate says: "Rolling two fair dice, P(at least one six) = 1/6 + 1/6 = 1/3." Explain the mistake using the terms *independent* and *mutually exclusive*, and compute the correct probability in two different ways.

### F-Q37
- subtopic: ST17
- type: explain
- difficulty: 2
- question: A design document says: "Our replicated key-value store picks **CA** from the CAP theorem — consistent and available — so we don't need partition tolerance." Explain what is wrong with "pick any two", state the CAP trade-off precisely (define C and A as CAP uses them), and say what this store must decide to do during a network partition.

### F-Q38
- subtopic: ST17
- type: explain
- difficulty: 3
- question: An editor shows a "Recent files" menu with at most k entries, most recently opened first. `open(path)` moves an existing entry to the top or inserts a new one at the top (dropping the oldest entry if there are already k); `forget(path)` removes an entry; `menu()` lists the entries in order. Design it: the classes/objects involved, the data structures, how each operation works, and the time of each operation. `open` and `forget` must be O(1) on average.

### F-Q39
- subtopic: ST18
- type: short
- difficulty: 1
- question: Fill in the blank (one word): besides how optimal your solution is and how fast you got there, interviewers judge your analytical skill by how much ____ you needed.

### F-Q40
- subtopic: ST18
- type: explain
- difficulty: 2
- question: Critique this answer to "Tell me about a time you resolved a hard bug" and rewrite it in STAR form (keep it to ~6 sentences and say roughly how much of the answer each part should take): *"Our team had this really complex legacy billing system written in C, with lots of modules, a custom allocator and a weird build, and it ran on old servers in two data centres. There was a crash once a week. We looked into it and eventually we fixed it. It was a memory issue. Everyone was happy."*

## Answer Key

### F-Q1
- answer: B
- grading: 1 = B. To *discover* the algorithm use a specific, big-enough, non-special example; small and edge examples are for *testing* in step 6 [S005, S001]. A and C are the misconception "small or special examples are best for designing" [S005]; D skips step 2.

### F-Q2
- answer: Clarify: can n be 0 or 1 (for n = 1 the product of nothing is 1)? Can products overflow (use `long long`)? Zeros allowed (yes — that is why division is banned)? Is the output array excluded from the space count? Example: `{2, 3, 0, 4, 5}` → `{0, 0, 120, 0, 0}`; a zero-free one: `{3, 1, 2, 4}` → `{8, 24, 12, 6}`. Brute force: for each i multiply all other elements: O(n²) time, O(1) extra. Optimize by **precomputing** (BUD: each brute-force product repeats almost all of the previous one): `prefix[i]` = product of a[0..i−1], `suffix[i]` = product of a[i+1..n−1], `out[i] = prefix[i] · suffix[i]`; or fill `out` with prefix products left-to-right and then multiply in a running suffix product right-to-left. O(n) time, O(1) extra besides the output (O(n) with explicit prefix/suffix arrays). BCR O(n): every element influences every output, and the output has n entries [S005]. Tests: `{3, 1, 2, 4}` → `{8, 24, 12, 6}`; `{2, 3, 0, 4, 5}` → `{0, 0, 120, 0, 0}`; `{0, 7, 0}` → `{0, 0, 0}`; `{9}` → `{1}`.
- grading: 1 = clarifying questions + example + O(n²) brute force + prefix/suffix with a named technique (precompute / BUD) + O(n) time and correct space + BCR + 3 correct tests (incl. a zero case); 0.5 = correct algorithm but brute force, BCR or tests missing, or wrong handling of zeros in the tests; 0 = uses division or no workable algorithm.

### F-Q3
- answer: O(log n)
- accept: O(log n) | O(logn) | O(log_3 n) | O(log3 n) | log n
- grading: 1 = O(log n): i takes the values 1, 3, 9, …, so about log₃ n iterations; the base of the logarithm only changes a constant and is dropped [S004]. 0 = O(n/3) or O(n).

### F-Q4
- answer: P1 (+100): a copy of everything happens at sizes 1, 101, 201, …, so total copies ≈ 1 + 101 + 201 + … + n ≈ n²/200 = **O(n²)**, i.e. **O(n) amortized per append** — a constant growth step is not enough no matter how big the constant [S040, S004]. P2 (×1.5): copies at capacities c, c/1.5, c/1.5², … form a geometric series ≤ c · 1/(1 − 2/3) = 3c with c < 1.5n, so **O(n) total, O(1) amortized** per append (doubling gives < 2n copies) [S004, S038]. "Amortized" is a worst-case guarantee over **any sequence** of n operations — the expensive resizes are paid for by the many cheap appends before them; no randomness or input distribution is involved (that would be expected/average-case) [S038, S040].
- grading: 1 = both sums and per-append costs correct + P2 identified + correct meaning of amortized; 0.5 = right verdict without the sums, or sums right but "amortized = average over random inputs"; 0 = claims both policies are amortized O(1) (misconception "any growth policy gives amortized O(1)" [S040]).

### F-Q5
- expected:
  ```
  mixed: 7
  empty: 0
  no zero: 0
  single zero: 1
  alternating: 4
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  std::size_t longest_zero_sum(const std::vector<int>& a) {
      std::unordered_map<long long, std::size_t> first;   // prefix sum -> first prefix length with that sum
      first[0] = 0;                                        // the empty prefix
      long long sum = 0;
      std::size_t best = 0;
      for (std::size_t i = 0; i < a.size(); ++i) {
          sum += a[i];
          const std::size_t len = i + 1;                   // prefix length
          auto [it, inserted] = first.try_emplace(sum, len);
          if (!inserted) best = std::max(best, len - it->second);
      }
      return best;
  }

  int main() {
      std::cout << "mixed: " << longest_zero_sum({3, -1, 4, -3, -2, 5, -6, 1}) << '\n';
      std::cout << "empty: " << longest_zero_sum({}) << '\n';
      std::cout << "no zero: " << longest_zero_sum({1, 2}) << '\n';
      std::cout << "single zero: " << longest_zero_sum({0}) << '\n';
      std::cout << "alternating: " << longest_zero_sum({4, -4, 4, -4}) << '\n';
  }
  ```
- answer: Two equal prefix sums P[i] = P[j] mean a[i..j−1] sums to 0. Keep the **first** prefix length at which each sum appears (seeded with sum 0 at length 0) and measure `len − first[sum]` whenever a sum repeats [S013 prefix-sum technique, S010]. For the mixed array the prefix sum returns to 0 after 7 elements → 7. O(n) expected time, O(n) space; the sliding window is not applicable because values can be negative [S033]. `long long` sums avoid overflow.
- grading: 1 = output matches, prefix sums + hash map storing the *first* index, seed for the empty prefix; 0.5 = correct output with O(n²) prefix pairs, or a version that stores the last index and passes by luck elsewhere; 0 = misses the seed (gives 6 or less for "mixed"), wrong output, or doesn't compile.

### F-Q6
- answer: False
- grading: 1 = False. The hash picks the bucket in O(1), but collisions are unavoidable; in the worst case all keys land in one chain and a lookup is O(n). O(1) is the average/expected cost with a good hash and a bounded load factor [S010, S039]. 0 = True (misconception "hash lookup is always O(1)").

### F-Q7
- answer: A
- grading: 1 = A. With non-negative values, extending the window can only raise the sum and shrinking can only lower it, so the window condition is monotonic and the two-pointer argument holds [S033]. B and D break with negative numbers (the misconception "sliding window works with negative numbers" [S033]); C is the prefix-sum + hash map problem (L02).

### F-Q8
- answer: -1 7
- accept: -1 7 | −1 7 | -1, 7 | (-1, 7)
- grading: 1 = `-1 7`. −4 + 11 = 7 > 6 → move r to 7; −4 + 7 = 3 < 6 → move l to −1; −1 + 7 = 6 → found. Each move discards a value that cannot be part of any remaining pair, which is why the scan is O(n) and correct on sorted input [S033, S005]. 0 = any other pair (e.g. `2 4`, which is not in the array).

### F-Q9
- answer: B
- grading: 1 = B. `ASSERT_*` is a fatal failure that returns from the current function (skipping the rest of it, including cleanup after it); `EXPECT_*` is non-fatal and the test continues — prefer `EXPECT_` and use `ASSERT_` when continuing makes no sense, e.g. before dereferencing a possibly null pointer [S048]. Misconception: "use `ASSERT_*` everywhere".

### F-Q10
- answer: Normal: `{5, 1, 4}` → 4; `{10, 20, 30, 40}` → 30 (even size, sorted ascending also counts as strange). Extreme: `{}` → nullopt; `{7}` → nullopt; a large input such as 10⁶ elements; values `INT_MIN`/`INT_MAX`, e.g. `{INT_MIN, INT_MAX}` → `INT_MIN`. Illegal/degenerate: all equal `{3, 3, 3}` → nullopt (no value strictly below the maximum); `{9, 9, 2}` → 2 (duplicate maximum must not be returned) [S022]. Strange: already sorted `{1, 2, 3}` → 2; reverse sorted `{3, 2, 1}` → 2; negatives only `{-5, -2, -9}` → −5 [S022]. Boundary values of the partition "number of distinct values" (0 or 1 distinct → nullopt; ≥ 2 → a value): exactly 1 distinct (`{7}`, `{3, 3, 3}`) and exactly 2 distinct (`{9, 9, 2}`, `{INT_MIN, INT_MAX}`) sit on both sides of the boundary [S049]. Also check the side effect: the input span is unchanged.
- grading: 1 = all four groups with ≥ 2 correct cases each + the boundary pair 1 vs 2 distinct values identified; 0.5 = groups present but expected results wrong for duplicates, or no boundary reasoning; 0 = a few random cases only.

### F-Q11
- answer: C
- grading: 1 = C. Intersection is about node **identity**: lists that merge share the very same nodes, so compare addresses (if the last nodes are the same node, they intersect) [S011]. A is the misconception "intersection by equal values"; B and D are irrelevant.

### F-Q12
- expected:
  ```
  1 2 3 4 6 6 9 10 12
  5
  (empty)
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <utility>
  #include <vector>

  struct Node {
      int val;
      std::unique_ptr<Node> next;
  };

  std::unique_ptr<Node> build(const std::vector<int>& v) {
      std::unique_ptr<Node> head;
      for (auto it = v.rbegin(); it != v.rend(); ++it) head = std::make_unique<Node>(Node{*it, std::move(head)});
      return head;
  }

  void print(const std::unique_ptr<Node>& h) {
      if (!h) std::cout << "(empty)";
      for (const Node* p = h.get(); p; p = p->next.get()) std::cout << p->val << (p->next ? " " : "");
      std::cout << '\n';
  }

  std::unique_ptr<Node> merge(std::unique_ptr<Node> a, std::unique_ptr<Node> b) {
      std::unique_ptr<Node> head;
      std::unique_ptr<Node>* tail = &head;                 // the link to fill next
      while (a && b) {
          std::unique_ptr<Node>& smaller = (b->val < a->val) ? b : a;   // ties from a: stable
          *tail = std::move(smaller);                      // move the node into the result
          smaller = std::move((*tail)->next);              // advance that input list
          tail = &(*tail)->next;
      }
      *tail = a ? std::move(a) : std::move(b);             // append the rest
      return head;
  }

  int main() {
      print(merge(build({1, 4, 6, 9}), build({2, 3, 6, 10, 12})));
      print(merge(build({}), build({5})));
      print(merge(build({}), build({})));
  }
  ```
- answer: Keep a pointer to the **link** that must receive the next node (`std::unique_ptr<Node>* tail`), repeatedly move the smaller head into it and advance that list; when one list runs out, append the other in one move [S011]. Nodes are relinked by moving `unique_ptr`s, so ownership stays unique and nothing is allocated: O(m + n) time, O(1) extra space. (A dummy head node also works.) For very long lists, destroying the result should be iterative (see L04) [S047].
- grading: 1 = output matches, relinks nodes by moving `unique_ptr`s, O(1) extra; 0.5 = correct output but copies values into new nodes or a vector, or recursive merge (O(m + n) stack); 0 = raw owning pointers / `release()` leaks, wrong output or doesn't compile.

### F-Q13
- answer: False
- grading: 1 = False. `std::stack::pop()` returns `void`, so the line does not compile; read `s.top()` first (after checking `!s.empty()`), then `pop()` [S012, S018]. 0 = True (misconception "`stack.pop()` returns the value").

### F-Q14
- expected:
  ```
  2 1 3 2 1 2 1 0
  0 0 0
  (empty)
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <stack>
  #include <vector>

  std::vector<int> wait_warmer(const std::vector<int>& t) {
      std::vector<int> ans(t.size(), 0);
      std::stack<std::size_t> pending;          // indices still waiting; temperatures non-increasing upward
      for (std::size_t i = 0; i < t.size(); ++i) {
          while (!pending.empty() && t[pending.top()] < t[i]) {
              ans[pending.top()] = static_cast<int>(i - pending.top());
              pending.pop();
          }
          pending.push(i);
      }
      return ans;                               // indices left on the stack keep 0
  }

  void show(const std::vector<int>& t) {
      const auto r = wait_warmer(t);
      if (r.empty()) std::cout << "(empty)";
      for (std::size_t i = 0; i < r.size(); ++i) std::cout << (i ? " " : "") << r[i];
      std::cout << '\n';
  }

  int main() {
      show({30, 28, 31, 29, 27, 33, 32, 35});
      show({5, 4, 3});
      show({});
  }
  ```
- answer: Monotonic stack of indices whose answer is still unknown: a new warmer day pops every colder pending day and fixes its wait `i − j`; then it is pushed [S032; the "next greater" use of the invariant is the course's derivation]. Each index is pushed and popped once → O(n) total, O(n) space. Strict `<` matters: an equal temperature is not "warmer".
- grading: 1 = output matches, monotonic stack, O(n); 0.5 = correct output with the O(n²) forward scan; 0 = wrong output (e.g. `<=` makes equal days count) or doesn't compile.

### F-Q15
- answer: B
- grading: 1 = B. Bottom-up heapify sifts down from the last internal node; most nodes are near the bottom and move little, which sums to O(n); n successive inserts cost O(log n) each → O(n log n) [S037, S013]. A is the misconception "building a heap is O(n log n)".

### F-Q16
- expected:
  ```
  10 10 20 20 30 20 30 20
  ```
- solution:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <queue>
  #include <vector>

  class LowerMedian {
      std::priority_queue<int> low_;                                        // max-heap: smaller half
      std::priority_queue<int, std::vector<int>, std::greater<>> high_;     // min-heap: larger half
  public:
      void add(int x) {
          if (low_.empty() || x <= low_.top()) low_.push(x);
          else high_.push(x);
          if (low_.size() > high_.size() + 1) {          // keep |low| == |high| or |high| + 1
              high_.push(low_.top());
              low_.pop();
          } else if (high_.size() > low_.size()) {
              low_.push(high_.top());
              high_.pop();
          }
      }
      int lower_median() const { return low_.top(); }    // precondition: at least one value
  };

  int main() {
      const std::vector<int> sales{10, 30, 20, 50, 40, 5, 60, 1};
      LowerMedian m;
      bool first = true;
      for (int s : sales) {
          m.add(s);
          std::cout << (first ? "" : " ") << m.lower_median();
          first = false;
      }
      std::cout << '\n';
  }
  ```
- answer: Two heaps: a **max-heap** of the lower half and a **min-heap** of the upper half, rebalanced so the lower half has the same size or one more; the lower median is then the top of the max-heap [S005 data-structure brainstorm, S018]. Note `std::priority_queue` is a max-heap by default; the upper half needs `std::greater<>` [S018]. O(log n) per add, O(1) per query, O(n) space.
- grading: 1 = output matches, two heaps with correct directions and balance rule; 0.5 = correct output by inserting into a sorted vector (O(n) per sale) or `std::multiset` with an iterator walk; 0 = upper median printed for even counts (e.g. `10 30 20 30 …`), wrong output, or doesn't compile.

### F-Q17
- answer: False
- grading: 1 = False. 12 is in the **left subtree** of 10, so it must be smaller than 10; the children-only check passes but the BST property is about every node in the subtree. Correct check: pass down (min, max) bounds — 12 must lie in (−∞, 10) [S013]. 0 = True (misconception "checking children is enough for a BST").

### F-Q18
- expected:
  ```
  8x8 a1->h8: 6
  8x8 a1->b2: 4
  8x8 a1->a1: 0
  3x3 a1->b2: -1
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <queue>
  #include <string_view>
  #include <utility>
  #include <vector>

  int knight_moves(int n, std::string_view from, std::string_view to) {
      const int sx = from[0] - 'a', sy = from[1] - '1';
      const int tx = to[0] - 'a', ty = to[1] - '1';
      if (sx == tx && sy == ty) return 0;
      const auto idx = [n](int x, int y) { return static_cast<std::size_t>(x * n + y); };
      std::vector<int> dist(static_cast<std::size_t>(n * n), -1);
      std::queue<std::pair<int, int>> q;
      dist[idx(sx, sy)] = 0;                       // mark on enqueue
      q.push({sx, sy});
      constexpr std::array<std::pair<int, int>, 8> steps{{{1, 2}, {2, 1}, {-1, 2}, {-2, 1}, {1, -2}, {2, -1}, {-1, -2}, {-2, -1}}};
      while (!q.empty()) {
          const auto [x, y] = q.front();
          q.pop();
          for (const auto& [dx, dy] : steps) {
              const int nx = x + dx, ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= n || ny >= n || dist[idx(nx, ny)] != -1) continue;
              dist[idx(nx, ny)] = dist[idx(x, y)] + 1;
              if (nx == tx && ny == ty) return dist[idx(nx, ny)];
              q.push({nx, ny});
          }
      }
      return -1;
  }

  int main() {
      std::cout << "8x8 a1->h8: " << knight_moves(8, "a1", "h8") << '\n';
      std::cout << "8x8 a1->b2: " << knight_moves(8, "a1", "b2") << '\n';
      std::cout << "8x8 a1->a1: " << knight_moves(8, "a1", "a1") << '\n';
      std::cout << "3x3 a1->b2: " << knight_moves(3, "a1", "b2") << '\n';
  }
  ```
- answer: The squares are vertices of an implicit unweighted graph whose edges are knight moves, so BFS from the start gives the fewest moves; mark squares when enqueuing; −1 when the target is never reached (the centre of a 3×3 board has no knight moves) [S031, S013]. O(n²) time and space per query (8 neighbours per square). DFS over all move sequences would be exponential.
- grading: 1 = output matches, BFS with visited/dist marks on enqueue; 0.5 = correct output but marks on dequeue (duplicates in the queue) or recomputes with DFS + depth limit; 0 = wrong output (e.g. 3x3 loops or returns 0) or doesn't compile.

### F-Q19
- answer: B
- grading: 1 = B. Fewest legs = unweighted shortest path → BFS [S031]; non-negative prices → Dijkstra [S031]; "before" dependencies → topological sort [S013]; incremental connectivity / first redundant edge → union-find [S030]. D is correct for 1 and 3 but BFS ignores weights (misconception "BFS gives shortest paths in weighted graphs" [S031]) and re-running DFS per cable is O(m·(n + m)).

### F-Q20
- answer: (a) Bug 1: `std::priority_queue` is a **max-heap**, so it pops the *largest* distance first. The algorithm then finalizes vertices in the wrong order: results can still come out right only after many re-relaxations, and the running time can become exponential in bad cases — the greedy invariant "the popped vertex has its final distance" no longer holds [S031, S018]. Bug 2: no **stale-entry check**: a vertex can be in the queue several times with old, larger distances; processing every popped pair relaxes its edges again, wasting work (up to O(m) extra relaxations per stale entry) [S031]. (b) `std::priority_queue<std::pair<long long, int>, std::vector<std::pair<long long, int>>, std::greater<>> pq;` and after popping `(d, v)`: `if (d != dist[v]) continue;` (lazy deletion) [S031]. (c) O(m log n) (each of at most m pushes and pops costs O(log m) = O(log n)) [S031]. (d) BFS minimises the **number of edges**, not the sum of weights — a two-edge path of weight 1 + 1 beats a one-edge path of weight 5 [S031]. Dijkstra relies on all weights being **non-negative**: then no later path can make an already popped vertex cheaper [S031].
- grading: 1 = both bugs with consequences + correct declaration and check + O(m log n) + both parts of (d); 0.5 = one bug missed, or (d) missing; 0 = believes `priority_queue` pops the smallest and finds no bug.

### F-Q21
- answer: 6
- accept: 6 | six
- grading: 1 = 6 = 4! / (2!·2!): `aabb abab abba baab baba bbaa`. Starting from the sorted string, `next_permutation` visits each distinct arrangement once in lexicographic order [S046]. 0 = 24 (counts duplicates).

### F-Q22
- answer: 8
- accept: 8 | eight
- grading: 1 = 8: `aaaa aaab aaba abaa abab baaa baab baba`. The counts for lengths 1, 2, 3, 4 are 2, 3, 5, 8 (each valid string ends in `a` — append anything — or in `b` — append only `a`) [S017 base case & build, S005]. Pruning at the first `bb` keeps the search far smaller than the 2⁴ = 16 leaves of the full tree. 0 = 16 or 7.

### F-Q23
- answer: B
- grading: 1 = B — top-down recursion plus a cache [S017]. A is tabulation (bottom-up DP); C is backtracking; D is greedy. CTCI calls both A and B "dynamic programming" [S017].

### F-Q24
- expected:
  ```
  spring/sprint: 2
  sea/eat: 2
  dynamic/mechanic: 9
  abc/(empty): 3
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string_view>
  #include <vector>

  int min_deletions(std::string_view a, std::string_view b) {
      const std::size_t m = a.size(), n = b.size();
      // lcs[i][j] = longest common subsequence of a[0..i) and b[0..j)
      std::vector<std::vector<int>> lcs(m + 1, std::vector<int>(n + 1, 0));
      for (std::size_t i = 1; i <= m; ++i)
          for (std::size_t j = 1; j <= n; ++j)
              lcs[i][j] = a[i - 1] == b[j - 1] ? lcs[i - 1][j - 1] + 1
                                               : std::max(lcs[i - 1][j], lcs[i][j - 1]);
      return static_cast<int>(m + n) - 2 * lcs[m][n];
  }

  int main() {
      std::cout << "spring/sprint: " << min_deletions("spring", "sprint") << '\n';
      std::cout << "sea/eat: " << min_deletions("sea", "eat") << '\n';
      std::cout << "dynamic/mechanic: " << min_deletions("dynamic", "mechanic") << '\n';
      std::cout << "abc/(empty): " << min_deletions("abc", "") << '\n';
  }
  ```
- answer: What survives the deletions is a common subsequence, and we want to keep as much as possible: answer = m + n − 2·LCS(a, b) [S036]. 2-D table over prefixes with the LCS recurrence (match → diagonal + 1, else max of top/left), base row/column 0; O(m·n) time, O(m·n) space (two rows suffice for the length) [S036]. "spring"/"sprint": LCS `sprin` = 5 → 12 − 10 = 2; "dynamic"/"mechanic": LCS length 3 (e.g. `nic`) → 15 − 6 = 9. A direct DP on deletions (`d[i][j] = 1 + min(d[i−1][j], d[i][j−1])` on mismatch) is equally correct.
- grading: 1 = output matches with an O(m·n) DP (LCS-based or direct); 0.5 = correct output with memoized recursion missing a cache for some states, or exponential recursion that happens to finish; 0 = uses edit distance with substitutions (gives 1 for spring/sprint), wrong output, or doesn't compile.

### F-Q25
- answer: (a) Greedy: 7 + 1 + 1 + 1 = **4 coins**; optimum 5 + 5 = **2 coins** — greedy is not optimal for arbitrary coin systems ("solve it incorrectly, then fix" [S005]). (b) `best[x]` = fewest coins that make amount x; `best[0] = 0`; `best[x] = 1 + min over coins c ≤ x of best[x − c]`, skipping entries that are impossible; represent impossible as a sentinel such as `INT_MAX` (or A + 1) and return −1 if `best[A]` is still the sentinel [S017]. (c) O(A·k) time, O(A) space [S017].
- grading: 1 = both numbers + correct state/recurrence/base + impossible handling + O(A·k)/O(A); 0.5 = recurrence right but no impossible handling or wrong complexity; 0 = claims greedy is optimal.

### F-Q26
- answer: **Slowness**: Lomuto puts all elements equal to the pivot on one side, so on (almost) all-equal input every partition step removes only the pivot: the recursion has depth ≈ n and the total work is O(n²) — all-equal input is Lomuto's *worst* case [S037]. **Stack overflow**: with naive recursion the stack depth equals that recursion depth, O(n) ≈ 10⁶ frames [S037]. **Hoare** partitioning scans from both ends and swaps equal elements, so it splits equal keys roughly in half: O(n log n). A **three-way** (<, =, >) partition gathers all keys equal to the pivot in the middle and never recurses into them: one pass, O(n) for all-equal keys, so it is the right fix for this data [S037]. **Depth bound**: recurse into the smaller part and loop on the larger one → O(log n) stack even in the worst case [S037, S021]. The textbook's "equal elements are the best case, O(n)" is true only for three-way partitioning; it depends on the implementation [S004, S037]. (In production, `std::sort` — introsort — avoids the O(n²) case altogether.)
- grading: 1 = both symptoms explained + Hoare and three-way costs + smaller-side-first rule + when the textbook claim holds; 0.5 = slowness explained but the stack fix or one scheme missing; 0 = "quicksort is fastest on all-equal input" or blames the data size only.

### F-Q27
- expected:
  ```
  assignment: 0 1 0 2 2 1
  machines: 3
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <functional>
  #include <iostream>
  #include <numeric>
  #include <queue>
  #include <utility>
  #include <vector>

  struct Job { int start; int end; };

  int main() {
      const std::vector<Job> jobs{{1, 4}, {2, 5}, {4, 7}, {3, 6}, {6, 8}, {5, 9}};
      std::vector<std::size_t> order(jobs.size());
      std::iota(order.begin(), order.end(), std::size_t{0});
      std::stable_sort(order.begin(), order.end(),
                       [&](std::size_t a, std::size_t b) { return jobs[a].start < jobs[b].start; });

      using Busy = std::pair<int, int>;                                       // (end time, machine)
      std::priority_queue<Busy, std::vector<Busy>, std::greater<>> busy;     // earliest end on top
      std::priority_queue<int, std::vector<int>, std::greater<>> free_m;     // lowest free machine on top
      std::vector<int> machine(jobs.size());
      int opened = 0;
      for (std::size_t j : order) {
          while (!busy.empty() && busy.top().first <= jobs[j].start) {    // half-open: end <= start frees it
              free_m.push(busy.top().second);
              busy.pop();
          }
          int m;
          if (free_m.empty()) {
              m = opened++;
          } else {
              m = free_m.top();
              free_m.pop();
          }
          machine[j] = m;
          busy.push({jobs[j].end, m});
      }
      std::cout << "assignment:";
      for (int m : machine) std::cout << ' ' << m;
      std::cout << "\nmachines: " << opened << '\n';
  }
  ```
- answer: Sort by start (stable, so ties keep input order), then sweep: a min-heap of (end, machine) releases every machine whose job ended at or before the current start (half-open intervals: `end <= start`), and a min-heap of free machine numbers hands out the lowest one [S034 sweep, S018 min-heap idiom; the assignment variant is the course's derivation]. Trace: job 0 → m0, job 1 → m1, job 3 (t = 3) → m2, job 2 (t = 4, m0 freed at 4) → m0, job 5 (t = 5, m1 freed) → m1, job 4 (t = 6, m2 freed) → m2. Three machines = the maximum overlap. O(n log n) time, O(n) space.
- grading: 1 = output matches, sort + heap(s), half-open tie rule; 0.5 = correct output with an O(n²) scan over machines for each job; 0 = closed-interval rule (opens a 4th machine), wrong order, or doesn't compile.

### F-Q28
- answer: 1 4
- accept: 1 4 | 1, 4
- grading: 1 = `1 4`: `lower_bound` = first element ≥ 4 (index 1), `upper_bound` = first element > 4 (index 4); their difference 3 is the count, as `equal_range` returns [S021, S018]. 0 = `1 3` (confuses upper_bound with "last occurrence").

### F-Q29
- answer: 32
- accept: 32
- grading: 1 = 32 — for zero, `countr_zero` returns the bit width of the type (well defined, unlike some compiler builtins) [S046, S018]. 0 = 0, −1 or "undefined".

### F-Q30
- answer: Bugs: (1) **n = 0**: `0 & −1 == 0`, so it returns true, but 0 is not a power of two [S014]. (2) **Signed type**: for `INT_MIN`, `n − 1` overflows — undefined behaviour for signed `int` [S014]. Negative inputs are never powers of two, yet the function's answer for them depends on two's-complement bit patterns rather than on a deliberate rule; an unsigned parameter removes the whole question. (3) Precedence is fine here thanks to the parentheses, but `n & n − 1 == 0` without them would parse as `n & ((n − 1) == 0)` — a classic slip. C++20: take an unsigned value and use the library: `bool is_pow2(std::uint32_t n) { return std::has_single_bit(n); }` or `return n != 0 && (n & (n - 1)) == 0;` [S046, S014]. `std::has_single_bit` rejects `int` arguments at compile time, which forces the unsigned decision [S046].
- grading: 1 = the n = 0 bug + the signed/overflow issue + a correct unsigned C++20 rewrite; 0.5 = only the n = 0 bug with a correct fix; 0 = "the function is correct".

### F-Q31
- answer: The two threads access `done` and `result` concurrently, at least one access is a write, and nothing orders them: that is a **data race, which is undefined behaviour** [S045]. `volatile` only tells the compiler that each access to that object must be performed (for memory-mapped I/O); it gives **no atomicity and no inter-thread ordering** — the compiler and the CPU may still make `result = compute()` visible after `done = true`, and the program has no happens-before edge between the write of `result` and its read [S045, S028]. The belief comes from MSVC's non-standard default `/volatile:ms` semantics on x86, which add acquire/release ordering to `volatile`; that is not standard C++ and not portable [S045]. (CTCI 12.6 repeats the old advice [S023].) Fixes: (1) `std::atomic<bool> done{false};` with `done.store(true, std::memory_order_release)` in the worker and `while (!done.load(std::memory_order_acquire)) {}` in main — the release/acquire pair publishes `result` [S045]; (2) protect both with a `std::mutex` and wait on a `std::condition_variable` with a predicate, or simply `join()` the worker before reading `result` (thread completion happens-before join returns) [S028].
- grading: 1 = data race = UB + why `volatile` gives neither atomicity nor ordering + MSVC origin + two correct fixes; 0.5 = correct verdict and one fix, origin missing; 0 = "volatile is correct here" (CTCI's claim).

### F-Q32
- answer: C
- grading: 1 = C. `unique_ptr<Base>`'s default deleter calls `delete` on a `Base*`; deleting a derived object through a base pointer whose destructor is not virtual is undefined behaviour — in practice `~Derived` does not run and `name` leaks [S023]. Make `~Base()` virtual. A is false for `unique_ptr` (its deleter uses the static type); B is the misconception "fine if the derived class has few members"; D is false.

### F-Q33
- expected:
  ```
  A0=1200 A1=900 A2=900 total=3000
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  struct Account {
      std::mutex m;
      int balance = 1000;
  };

  // The ring 0->1, 1->2, 2->0 lets each thread hold "from" while waiting for "to": circular wait -> deadlock.
  void transfer(Account& from, Account& to, int amount) {
      std::scoped_lock lock(from.m, to.m);      // locks both with a deadlock-avoidance algorithm
      from.balance -= amount;
      to.balance += amount;
  }

  int main() {
      std::array<Account, 3> acc;
      std::vector<std::thread> threads;
      for (std::size_t i = 0; i < 3; ++i) {
          threads.emplace_back([&acc, i] {
              for (int k = 0; k < 100; ++k)
                  transfer(acc[i], acc[(i + 1) % 3], static_cast<int>(i) + 1);
          });
      }
      for (auto& t : threads) t.join();         // print only after every thread has finished
      std::cout << "A0=" << acc[0].balance << " A1=" << acc[1].balance << " A2=" << acc[2].balance
                << " total=" << acc[0].balance + acc[1].balance + acc[2].balance << '\n';
  }
  ```
- answer: Deadlock: thread 0 holds account 0 and waits for 1, thread 1 holds 1 and waits for 2, thread 2 holds 2 and waits for 0 — mutual exclusion, hold-and-wait, no preemption and a **circular wait** are all present [S024]. `std::scoped_lock(from.m, to.m)` acquires both mutexes with a deadlock-avoidance algorithm, removing hold-and-wait/circular wait [S028]; equally correct: always lock the lower-numbered account first (a global lock order breaks the circular wait) [S024]. Balances: A0 = 1000 − 100 + 300, A1 = 1000 + 100 − 200, A2 = 1000 + 200 − 300; the total stays 3000. Results are printed only after `join()`, so the output is deterministic.
- grading: 1 = output matches, `scoped_lock` or a consistent global order, comment names the circular wait, printing after join; 0.5 = correct output with one global mutex for all accounts (no parallelism, but no deadlock) or a try-lock/back-off loop (livelock risk [S024]); 0 = keeps the two sequential `lock_guard`s in opposite orders, `std::lock_guard(m);` unnamed temporaries, prints from the threads, or doesn't compile.

### F-Q34
- answer: False
- grading: 1 = False. Without synchronization the conflicting accesses form a data race (UB); visibility and ordering between threads require a happens-before edge — mutex unlock→lock, release→acquire atomics, or thread start/join [S045, S028]. This corrects CTCI 15.1's "immediately visible to sibling threads" [S024]. 0 = True.

### F-Q35
- answer: 18 630
- accept: 18 630 | 18, 630
- grading: 1 = `18 630`. 126 = 2·3²·7 and 90 = 2·3²·5 → gcd = 2·3² = 18; lcm = 126·90 / 18 = 630 (compute as `126 / 18 * 90` to avoid overflow on large inputs; `std::gcd`/`std::lcm` in `<numeric>`) [S015]. 0 = anything else.

### F-Q36
- answer: Adding probabilities, P(A or B) = P(A) + P(B), is valid only for **mutually exclusive** events. "Die 1 shows six" and "die 2 shows six" can happen together, so they are not mutually exclusive — they are **independent** (one tells nothing about the other), and two events with non-zero probability cannot be both [S015]. Correct: (1) inclusion–exclusion: P(A or B) = P(A) + P(B) − P(A and B) = 1/6 + 1/6 − 1/36 = **11/36**; (2) complement with independence: 1 − P(no six on either) = 1 − (5/6)·(5/6) = 1 − 25/36 = **11/36** [S015]. (Counting: 36 outcomes, 11 contain a six.)
- grading: 1 = mistake named with both terms + 11/36 by two methods; 0.5 = 11/36 by one method only, or explanation without the correct terms; 0 = 1/3 or "independent = mutually exclusive".

### F-Q37
- answer: In a distributed store network partitions **cannot be ruled out** — messages between replicas can be lost or delayed whether you plan for it or not — so "giving up P" is not a real option; Brewer himself (2012) called "pick any two of three" misleading [S044]. Precise CAP: **C** = every read sees the most recent write or returns an error (not ACID's C); **A** = every request to a non-failing node gets a non-error response (possibly stale); **P** = the system keeps operating despite lost or delayed messages. *During a partition* the system must give up either C or A; when there is no partition it can provide both [S044, S043]. So the store must decide, per operation or configuration, what happens during a partition: refuse or error on requests that cannot reach a quorum (**CP**), or answer from local replicas and reconcile later, e.g. eventual consistency (**AP**). PACELC adds that, else, it trades latency against consistency [S044].
- grading: 1 = partitions unavoidable + precise C/A + "trade-off only during a partition" + a concrete partition-time decision; 0.5 = correct critique but definitions vague or no decision; 0 = accepts "CA" as a valid choice.

### F-Q38
- answer: OOD steps [S016]: users = the editor UI; core objects = `RecentFiles` (the menu model) holding entries (a path, maybe a display name); relationships = `RecentFiles` owns its entries; actions = open / forget / menu. Data structures (the LRU-cache pattern [S020]): a `std::list<std::string>` ordered most recent first, plus `std::unordered_map<std::string, std::list<std::string>::iterator>` from path to its list node. `open(p)`: if `p` is in the map, `splice` its node to the front (O(1), iterators stay valid); otherwise push it to the front, insert it in the map, and if the size exceeds k, erase the back node and its map entry. `forget(p)`: look up the iterator, erase the node and the map entry. `menu()`: walk the list, O(k). Time: `open` and `forget` O(1) average (hashing a path costs O(path length)) [S010], `menu` O(k); space O(k). A plain vector would make moves and removals O(k); a map from path to timestamp would need a sort for every `menu()`.
- grading: 1 = objects/responsibilities + list + hash map of iterators + correct operations including eviction + complexities; 0.5 = correct structures but eviction or `forget` missing, or O(k) moves; 0 = no O(1) design.

### F-Q39
- answer: help
- accept: help | hints | hint | assistance
- grading: 1 = help/hints: analytical skill is judged by how much help you needed, how optimal your solution was and how fast you got there [S002]. Evaluation is relative to other candidates who got the same question [S002, S005]. 0 = anything else.

### F-Q40
- answer: Critique: the answer is almost all **Situation** (system details that don't matter), the Task is missing, the **Action** — the part that shows your skills — is one vague sentence, and it says "we" so the interviewer cannot tell what *you* did; the Result has no specifics or lesson [S042, S003]. STAR shares: Situation ≈ 15 %, Task ≈ 10 %, Action ≈ 50 %, Result ≈ 25 % [S042] (S.A.R. folds the Task into the Situation [S003]). Example rewrite: (S) "Our C billing service crashed about once a week in production, and nobody could reproduce it." (T) "I owned the fix because I maintained its custom allocator." (A) "I added crash dumps and allocation logging, saw that every crash followed a refund batch, wrote a stress test that replayed refund batches, and under AddressSanitizer found a use-after-free in the refund path, where a buffer was released back to the allocator while a callback still held it. I fixed the ownership so the callback holds the buffer until it finishes, and added the stress test to CI." (R) "No crashes in the following six months; I also wrote a short guide on the allocator's ownership rules that the team now uses in code review."
- grading: 1 = names the Situation-heavy / vague-Action / "we" problems + gives the STAR split + a rewrite where Action dominates and uses "I" with a concrete result; 0.5 = rewrite fine but no critique, or critique without a usable rewrite; 0 = keeps the Situation as the main part (misconception "the Situation is the main part of a story").
