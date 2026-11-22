# Week 1 review — method, Big O, arrays & hashing, two pointers, testing, lists, stacks, trees (day 7)

Covers L01–L05 (ST01–ST08). 18 questions, ~45 min. Pass mark 70 %.
Code exercises are compiled and run when you submit; there is no output feedback before submission.
For algorithm exercises, correct output with a worse complexity than the one asked for earns at most 0.5.

## Questions

### W1-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: You must decide whether two **unsorted** arrays of sizes a and b share at least one value. What is the best conceivable runtime (BCR) for this problem?
- options: A) O(1) — in the best case the first two elements already match B) O(a + b) — every element of both arrays may have to be looked at C) O(a · b) — every pair has to be compared D) O(log(a + b)) — binary search is the fastest way to find anything

### W1-Q2
- subtopic: ST01
- type: short
- difficulty: 1
- question: CTCI's problem-solving flowchart starts with **Listen**. Which step of the course's 6-step method does *Listen* correspond to (give its name)?

### W1-Q3
- subtopic: ST01
- type: explain
- difficulty: 3
- question: **Solve it (no code required).** You get an unsorted array of n integers (sensor readings) and an integer k ≥ 0. Report whether there are two **equal** readings whose indices differ by at most k. Give the 6-step outline: (1) at least two clarifying questions, (2) a non-special example of your own and two edge inputs, (3) the brute force with its time and space, (4) the optimization and the technique it comes from, (5) the optimized time and space using n and k (not one "N"), and (6) three test cases with their expected answers.

### W1-Q4
- subtopic: ST02
- type: mcq
- difficulty: 1
- question: What is the time complexity of this fragment, where `a.size() == A` and `b.size() == B`?
  ```cpp
  long long sum = 0, prod = 1;
  for (int x : a) sum += x;
  for (int y : b) prod *= y;
  ```
- options: A) O(A · B) B) O(A + B) C) O(N), where N is the bigger size, so the two sizes never need separate names D) O(2N) — more precise than O(N) because there are two loops

### W1-Q5
- subtopic: ST02
- type: explain
- difficulty: 2
- question: Derive the time complexity of `count_known`, using **meaningful variable names**. There are p orders, each with at most q item IDs, and the catalog has r entries. Then state the extra space it uses and explain why "O(n² log n)" is not an acceptable answer.
  ```cpp
  #include <algorithm>
  #include <vector>

  int count_known(const std::vector<std::vector<int>>& orders, std::vector<int> catalog) {
      std::sort(catalog.begin(), catalog.end());
      int found = 0;
      for (const auto& order : orders)
          for (int item : order)
              if (std::binary_search(catalog.begin(), catalog.end(), item)) ++found;
      return found;
  }
  ```

### W1-Q6
- subtopic: ST02
- type: true-false
- difficulty: 2
- question: The function below makes about 3ⁿ calls in total for `spread(n)`, so it also needs O(3ⁿ) memory for the call stack.
  ```cpp
  int spread(int n) {
      if (n <= 0) return 1;
      return spread(n - 1) + spread(n - 1) + spread(n - 1);
  }
  ```

### W1-Q7
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: `std::unordered_map<std::string, int> freq;` currently has no key `"error"`. What does `if (freq["error"] > 0) { /* … */ }` do?
- options: A) Throws `std::out_of_range` B) Undefined behaviour — the key does not exist C) Inserts `"error"` with value 0, so `freq.size()` grows by one, and the condition is false D) Returns 0 without modifying the map

### W1-Q8
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `long long count_pairs(const std::vector<int>& a, int t)` that returns the number of index pairs i < j with `a[i] + a[j] == t`. Values may be negative and may repeat. Required: **O(n) expected time** (one pass with a hash map of counts). Print the four results exactly as in the starter.
- starter:
  ```cpp
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  long long count_pairs(const std::vector<int>& a, int t) {
      // TODO: one pass, hash map value -> how many times seen so far
      (void)a; (void)t;
      return 0;
  }

  int main() {
      std::cout << "mixed: " << count_pairs({2, 5, 3, 5, 4, 1, 3, 2}, 7) << '\n';
      std::cout << "negatives: " << count_pairs({-1, 8, 8, 0, 7}, 7) << '\n';
      std::cout << "empty: " << count_pairs({}, 7) << '\n';
      std::cout << "triple: " << count_pairs({4, 4, 4}, 8) << '\n';
  }
  ```

### W1-Q9
- subtopic: ST03
- type: explain
- difficulty: 2
- question: A colleague stores 10⁶ URLs (strings of up to L characters) in a chained hash table and says: "Lookups are O(1), full stop — no matter what the keys look like or how full the table gets." Give **three** separate reasons why this statement is too strong, and say what the honest description of the lookup cost is.

### W1-Q10
- subtopic: ST04
- type: true-false
- difficulty: 2
- question: The "extend right, then shrink left while the sum is ≥ t" sliding window is linear because each index enters and leaves the window at most once. Therefore it returns the correct shortest length for `{2, -1, 2, 5}` with t = 7.

### W1-Q11
- subtopic: ST04
- type: exercise
- difficulty: 3
- language: cpp
- question: A conveyor carries items labelled with integer kinds. A packer can hold at most **two different kinds** at once. Write `int longest_two_kinds(const std::vector<int>& a)` returning the length of the longest contiguous stretch that contains at most two distinct kinds. Required: **O(n)** time. Then complete the test driver: the five named tests in the starter must each print `PASS <name>` (or `FAIL <name> …`). Choose the expected values yourself from the problem statement.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <unordered_map>
  #include <vector>

  int longest_two_kinds(const std::vector<int>& a) {
      // TODO: variable-size window
      (void)a;
      return 0;
  }

  void check(const std::string& name, int got, int want) {
      if (got == want) std::cout << "PASS " << name << '\n';
      else std::cout << "FAIL " << name << " got " << got << " want " << want << '\n';
  }

  int main() {
      // TODO: fill in the expected values
      // check("typical", longest_two_kinds({1, 2, 1, 3, 3, 2, 2, 4}), ?);
      // check("empty",   longest_two_kinds({}), ?);
      // check("single",  longest_two_kinds({7}), ?);
      // check("same",    longest_two_kinds({5, 5, 5}), ?);
      // check("three",   longest_two_kinds({1, 2, 3}), ?);
  }
  ```

### W1-Q12
- subtopic: ST05
- type: explain
- difficulty: 2
- question: `bool valid_pin_length(int len)` must return true exactly for lengths 4 to 8 inclusive. (a) Name the equivalence partitions of `int` inputs. (b) List the boundary values you would test (two per boundary) with the expected result of each. (c) Name one "illegal/strange" input you would also try and what you would ask the interviewer about it.

### W1-Q13
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: A singly linked list uses `struct Node { int v; std::unique_ptr<Node> next; };` and the list object holds only `std::unique_ptr<Node> head;` with the compiler-generated destructor. A program builds a list of 2 000 000 nodes and crashes when the list goes out of scope. What is the most likely cause?
- options: A) `unique_ptr` deletes each node twice B) Destroying `head` destroys its `next`, which destroys its `next`, … — one nested destructor call per node, so the call stack overflows C) Destruction is O(n²) and the program hits a time limit D) `unique_ptr` cannot free nodes that are reachable from another node

### W1-Q14
- subtopic: ST06
- type: exercise
- difficulty: 3
- language: cpp
- question: Write `bool is_palindrome(List& list)` for a singly linked list owned through `std::unique_ptr` (no raw `new`/`delete`). Required: **O(n) time and O(1) extra space** — no copying values into a vector or string. The list must be **restored** to its original order before the function returns (the driver prints it again). Also give `List` a destructor that cannot overflow the stack on long lists.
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

  struct List {
      std::unique_ptr<Node> head;
      // TODO: destructor safe for long lists
      // (declaring a destructor removes the implicit move operations: default them,
      //  because make_list returns a List by value)
  };

  List make_list(const std::vector<int>& v) {
      List l;
      for (auto it = v.rbegin(); it != v.rend(); ++it)
          l.head = std::make_unique<Node>(Node{*it, std::move(l.head)});
      return l;
  }

  void print(const List& l) {
      for (const Node* p = l.head.get(); p; p = p->next.get()) std::cout << p->val << ' ';
  }

  bool is_palindrome(List& list) {
      // TODO
      (void)list;
      return false;
  }

  int main() {
      for (const auto& v : std::vector<std::vector<int>>{{1, 2, 3, 2, 1}, {4, 7, 7, 4}, {1, 2, 3}, {9}, {}, {1, 2}}) {
          List l = make_list(v);
          const bool ok = is_palindrome(l);
          std::cout << '[';
          print(l);
          std::cout << "] " << (ok ? "yes" : "no") << '\n';
      }
  }
  ```

### W1-Q15
- subtopic: ST07
- type: short
- difficulty: 2
- question: A queue is built from two stacks: `push` goes onto the *in* stack; `pop` takes from the *out* stack and, only when *out* is empty, first moves **all** elements from *in* to *out*. Starting empty, run: push 1, push 2, push 3, pop, push 4, pop, pop, pop. How many single-element moves from *in* to *out* happen in total? (Answer with a number.)

### W1-Q16
- subtopic: ST07
- type: exercise
- difficulty: 3
- language: cpp
- question: Write `std::vector<int> window_min(const std::vector<int>& a, std::size_t k)` that returns the minimum of every window of k consecutive elements (empty result if k == 0 or k > n). Required: **O(n) time regardless of k** — an O(n·k) rescan of every window earns at most 0.5. Print the results as in the starter.
- starter:
  ```cpp
  #include <cstddef>
  #include <deque>
  #include <iostream>
  #include <vector>

  std::vector<int> window_min(const std::vector<int>& a, std::size_t k) {
      // TODO
      (void)a; (void)k;
      return {};
  }

  void show(const std::vector<int>& a, std::size_t k) {
      std::cout << "k=" << k << ':';
      const auto r = window_min(a, k);
      if (r.empty()) std::cout << " (none)";
      for (int x : r) std::cout << ' ' << x;
      std::cout << '\n';
  }

  int main() {
      const std::vector<int> a{9, 4, 7, 3, 8, 6, 2, 5, 10};
      show(a, 4);
      show(a, 9);
      show(a, 10);
  }
  ```

### W1-Q17
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: After `std::priority_queue<int> pq; pq.push(4); pq.push(9); pq.push(1);`, what does `pq.top()` return?
- options: A) 1 — a priority queue is a min-heap B) 4 — the first element pushed C) 9 — `std::priority_queue` is a max-heap by default D) Unspecified — heaps keep no order

### W1-Q18
- subtopic: ST08
- type: short
- difficulty: 2
- question: Write the **post-order** traversal of this binary tree (values separated by spaces). Notation: `v(left, right)`, `-` = no child.
  `12( 5( 2, 9( 7, - ) ), 15( -, 20 ) )`

## Answer Key

### W1-Q1
- answer: B
- grading: 1 = B. The BCR is a property of the *problem*: any correct algorithm may have to read every element of both arrays, so nothing beats O(a + b) — and a hash set reaches it [S005]. A confuses BCR with best-case runtime (misconception "BCR = best-case runtime" [S005]); C is the brute force, not a lower bound; D has no basis for unsorted input.

### W1-Q2
- answer: Understand (Step 1)
- accept: Understand | Step 1 | Understand (Step 1) | Step 1 — Understand | understand the problem
- grading: 1 = Understand / Step 1 [S001, S005]. 0 = Examples, Break down or anything else.

### W1-Q3
- answer: (1) Clarify: can k be 0 or ≥ n? Are values bounded (could a counting array work)? Return a bool or the pair of indices? Is n large (memory limit)? (2) Example: `{5, 1, 7, 3, 1, 9, 5}`, k = 3 → readings 1 at indices 1 and 4 are 3 apart → true (the two 5s are 6 apart, which alone would be false). Edge inputs: empty/one element; k = 0. (3) Brute force: for each i compare with the next k elements: O(n·k) time (O(n²) when k ≥ n), O(1) space. (4) Optimize with a data-structure brainstorm / BUD (the repeated scan of the last k elements is duplicated work): one pass with an `unordered_map<int, size_t>` value → last index seen; at index j, if `j − last[a[j]] ≤ k` answer true; then update `last[a[j]] = j`. Alternative: keep only the last k values in an `unordered_set` (insert a[j], erase a[j−k−1]). (5) O(n) expected time; space O(n) for the map or O(min(n, k)) for the window set. BCR is O(n) because every reading must be looked at [S005]. (6) Tests: `{5, 1, 7, 3, 1, 9, 5}`, k = 3 → true; `{1, 2, 3, 1}`, k = 2 → false (distance 3); `{4, 4}`, k = 0 → false; `{}` → false [S022, S049].
- grading: 1 = clarifying questions + example + brute force with O(n·k) + hash-based optimization named + O(n) time with correct space + 3 correct tests; 0.5 = workable hash idea but missing brute force or tests, or complexity stated with a single "N"/wrong space; 0 = no workable algorithm (e.g. sorting, which loses the indices, without repairing that).

### W1-Q4
- answer: B
- grading: 1 = B. Two sequential loops over *different* inputs add: O(A + B); the sum of different variables cannot be simplified [S004]. A is the "nested" misconception (multiply only when one loop runs inside the other). C erases information by merging two variables. D: constants are dropped, O(2N) is not "more precise" [S004].

### W1-Q5
- answer: Sorting the catalog copy: O(r log r). The nested loops visit at most p·q items, each doing a binary search over r entries: O(p·q·log r). Total time **O(r log r + p·q·log r) = O((r + p·q) log r)**. Neither term dominates in general (r may be much bigger or much smaller than p·q), so both stay [S004]. Extra space: O(r) because `catalog` is taken **by value** (a copy is made before sorting); otherwise O(1) extra. "O(n² log n)" is wrong because it pretends p, q and r are the same "n": it hides which input drives the cost and overstates or understates it depending on the sizes — use meaningful variable names [S004].
- grading: 1 = correct total with both terms + O(r) copy noticed (or O(1) extra if the student explicitly argues about the by-value parameter) + why one "n" is wrong; 0.5 = O(p·q·log r) without the sort term, or the space part missing; 0 = O(n²)-style answer or multiplies the sort into the loop.

### W1-Q6
- answer: False
- grading: 1 = False. Time is O(3ⁿ) (branches^depth), but space is the **maximum depth** of the recursion, O(n): only one chain of calls is on the stack at a time [S004]. 0 = True (misconception "total recursive calls = space" [S004]).

### W1-Q7
- answer: C
- grading: 1 = C. `operator[]` inserts a value-initialised element (0) when the key is missing, so a "read" modifies the map [S018]. Use `find`/`contains` (or `count`) for a pure lookup. A describes `at()`; B and D are the misconception "`m[key]` is a harmless read" [S018].

### W1-Q8
- expected:
  ```
  mixed: 6
  negatives: 3
  empty: 0
  triple: 3
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <unordered_map>
  #include <vector>

  long long count_pairs(const std::vector<int>& a, int t) {
      std::unordered_map<int, long long> seen;   // value -> occurrences so far
      long long pairs = 0;
      for (int x : a) {
          if (auto it = seen.find(t - x); it != seen.end()) pairs += it->second;
          ++seen[x];                              // insert after the lookup: i < j
      }
      return pairs;
  }

  int main() {
      std::cout << "mixed: " << count_pairs({2, 5, 3, 5, 4, 1, 3, 2}, 7) << '\n';
      std::cout << "negatives: " << count_pairs({-1, 8, 8, 0, 7}, 7) << '\n';
      std::cout << "empty: " << count_pairs({}, 7) << '\n';
      std::cout << "triple: " << count_pairs({4, 4, 4}, 8) << '\n';
  }
  ```
- answer: One pass: for each x add the number of earlier values equal to t − x, then record x. Using `find` for the lookup avoids inserting zeros; recording x *after* the lookup makes sure an element is never paired with itself (the `{4, 4, 4}`, t = 8 case gives 3 pairs, not 6 or 9). O(n) expected time, O(n) space [S010, S018]. Counts can exceed `int` range for large n, so `long long` is the deliberate choice.
- grading: 1 = output matches, single pass with a hash map, no self-pairing; 0.5 = correct output with an O(n²) double loop, or a two-pass version that double counts and then halves with a special case for t/2 that is handled correctly; 0 = wrong output (typically 9 for "triple" from self-pairing) or doesn't compile.

### W1-Q9
- answer: (1) **Hashing the key costs O(L)**: a string key must be read entirely to hash it and compared character by character on a match, so a lookup is O(L), not O(1) in the key length [S010, S039]. (2) **Collisions**: in the worst case (bad hash function or adversarial keys) many keys share a bucket and a lookup walks a chain of length O(n) [S010, S039]. (3) **Load factor and resizing**: performance depends on the load factor; when it is exceeded the table is rehashed into a bigger array, which costs O(n) for that one insertion — fine *amortized*, not per operation [S039, S038]. Honest description: **average/expected O(L) per lookup (O(1) in the number of keys), worst case O(n·L)**, inserts amortized O(1) in the number of keys.
- grading: 1 = three distinct correct reasons + the honest average vs worst statement; 0.5 = two reasons, or three reasons without the summary; 0 = agrees with the colleague (misconception "hash lookup is always O(1)" [S010, S039]).

### W1-Q10
- answer: False
- grading: 1 = False. The window grows to the whole array (sum 8 ≥ 7, length 4), then dropping 2 gives sum 6 < 7, so it stops and reports 4 — but `{2, 5}` (indices 2–3) has sum 7 and length 2. With negative values the sum is no longer monotonic in the window size, so "shrinking can only lower the sum" fails [S033]; use prefix sums (L02) instead. Linearity says nothing about correctness. 0 = True.

### W1-Q11
- expected:
  ```
  PASS typical
  PASS empty
  PASS single
  PASS same
  PASS three
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <unordered_map>
  #include <vector>

  int longest_two_kinds(const std::vector<int>& a) {
      std::unordered_map<int, int> count;   // kind -> occurrences inside the window
      std::size_t left = 0, best = 0;
      for (std::size_t right = 0; right < a.size(); ++right) {
          ++count[a[right]];
          while (count.size() > 2) {        // shrink until at most two kinds remain
              if (--count[a[left]] == 0) count.erase(a[left]);
              ++left;
          }
          best = std::max(best, right - left + 1);
      }
      return static_cast<int>(best);
  }

  void check(const std::string& name, int got, int want) {
      if (got == want) std::cout << "PASS " << name << '\n';
      else std::cout << "FAIL " << name << " got " << got << " want " << want << '\n';
  }

  int main() {
      check("typical", longest_two_kinds({1, 2, 1, 3, 3, 2, 2, 4}), 4);
      check("empty", longest_two_kinds({}), 0);
      check("single", longest_two_kinds({7}), 1);
      check("same", longest_two_kinds({5, 5, 5}), 3);
      check("three", longest_two_kinds({1, 2, 3}), 2);
  }
  ```
- answer: Variable window [S033]: extend `right`, count kinds in a hash map, and while more than two kinds are present advance `left`, erasing a kind when its count reaches 0 (otherwise `count.size()` never drops). Each index enters and leaves once → O(n) time, O(1) extra space (at most 3 keys). Expected values: typical 4 (`3 3 2 2`), empty 0, single 1, same 3, three 2. The tests cover the partitions empty / one element / one kind / exactly the limit exceeded / typical [S049, S022].
- grading: 1 = all five PASS with correct expected values, O(n) window, kinds erased at count 0; 0.5 = correct output with an O(n²) restart-per-start approach, or a wrong expected value that happens to match a wrong implementation in one test; 0 = doesn't compile or any FAIL line.

### W1-Q12
- answer: (a) Partitions: len < 4 (invalid, too short), 4 ≤ len ≤ 8 (valid), len > 8 (invalid, too long) [S049]. (b) Boundary values, one on each side of each boundary: 3 → false, 4 → true, 8 → true, 9 → false [S049]. (A representative from inside each partition, e.g. 0, 6, 20, is a plus but not required.) (c) Illegal/strange: a negative length such as −1 (or `INT_MIN`/`INT_MAX`) → expect false; ask whether invalid input should return false, assert or throw [S022].
- grading: 1 = three partitions + the four boundary values with correct results + one illegal input with the question to ask; 0.5 = boundaries incomplete (e.g. only 4 and 8) or partitions missing; 0 = a random list of values with no partition reasoning (misconception "testing = a long list of cases" [S022]).

### W1-Q13
- answer: B
- grading: 1 = B. Each `unique_ptr`'s destructor deletes its node, whose member `next` is destroyed inside that call, so destruction recurses once per node; with millions of nodes the stack overflows [S047, S011]. Fix: an iterative destructor that detaches nodes in a loop (`while (head) head = std::move(head->next);`). A, C, D are false; D describes a *cycle* problem, not a long chain. Misconception: "smart pointers make long lists automatically safe" [S047].

### W1-Q14
- expected:
  ```
  [1 2 3 2 1 ] yes
  [4 7 7 4 ] yes
  [1 2 3 ] no
  [9 ] yes
  [] yes
  [1 2 ] no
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

  struct List {
      std::unique_ptr<Node> head;
      List() = default;
      List(List&&) = default;
      List& operator=(List&&) = default;
      ~List() {
          while (head) head = std::move(head->next);   // iterative: no deep recursion
      }
  };

  List make_list(const std::vector<int>& v) {
      List l;
      for (auto it = v.rbegin(); it != v.rend(); ++it)
          l.head = std::make_unique<Node>(Node{*it, std::move(l.head)});
      return l;
  }

  void print(const List& l) {
      for (const Node* p = l.head.get(); p; p = p->next.get()) std::cout << p->val << ' ';
  }

  std::unique_ptr<Node> reverse(std::unique_ptr<Node> h) {
      std::unique_ptr<Node> prev;
      while (h) {
          auto rest = std::move(h->next);
          h->next = std::move(prev);
          prev = std::move(h);
          h = std::move(rest);
      }
      return prev;
  }

  bool is_palindrome(List& list) {
      if (!list.head || !list.head->next) return true;
      Node* slow = list.head.get();                     // runner: slow ends at the end of the first half
      const Node* fast = list.head.get();
      while (fast->next && fast->next->next) {
          slow = slow->next.get();
          fast = fast->next->next.get();
      }
      auto second = reverse(std::move(slow->next));
      bool ok = true;
      for (const Node *p = list.head.get(), *q = second.get(); q; p = p->next.get(), q = q->next.get())
          if (p->val != q->val) ok = false;
      slow->next = reverse(std::move(second));          // restore the original order
      return ok;
  }

  int main() {
      for (const auto& v : std::vector<std::vector<int>>{{1, 2, 3, 2, 1}, {4, 7, 7, 4}, {1, 2, 3}, {9}, {}, {1, 2}}) {
          List l = make_list(v);
          const bool ok = is_palindrome(l);
          std::cout << '[';
          print(l);
          std::cout << "] " << (ok ? "yes" : "no") << '\n';
      }
  }
  ```
- answer: Runner technique to find the end of the first half in one pass, reverse the second half in place by moving `unique_ptr`s, compare the halves, then reverse back and reattach [S011]. O(n) time, O(1) extra space. Ownership: `unique_ptr` links, non-owning raw pointers only for traversal; the iterative destructor avoids one nested destructor call per node [S047]. Edge cases at the top: empty and single-node lists are palindromes.
- grading: 1 = output matches (including the restored lists), O(1) extra space, no owning raw pointers, iterative destructor; 0.5 = correct output but copies values into a vector/stack (O(n) space), or no restoration attempt is visible in a variant whose printing would hide it, or the destructor is still recursive; 0 = doesn't compile, leaks/double frees, or wrong output.

### W1-Q15
- answer: 4
- accept: 4 | four
- grading: 1 = 4. The first `pop` finds *out* empty and moves 3, 2, 1 (3 moves) and pops 1; `push 4` goes to *in*; the next two pops take 2 and 3 from *out* without moving; the last pop finds *out* empty and moves 4 (1 move). Total 4 moves for 4 elements — each element moves at most once, which is why the queue is amortized O(1) per operation [S012, S032]. 0 = 6 or 7 (moving back after every pop — the eager version).

### W1-Q16
- expected:
  ```
  k=4: 3 3 3 2 2 2
  k=9: 2
  k=10: (none)
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <deque>
  #include <iostream>
  #include <vector>

  std::vector<int> window_min(const std::vector<int>& a, std::size_t k) {
      std::vector<int> out;
      if (k == 0 || k > a.size()) return out;
      std::deque<std::size_t> dq;            // indices; their values increase from front to back
      for (std::size_t i = 0; i < a.size(); ++i) {
          while (!dq.empty() && a[dq.back()] >= a[i]) dq.pop_back();
          dq.push_back(i);
          if (dq.front() + k <= i) dq.pop_front();   // front left the window
          if (i + 1 >= k) out.push_back(a[dq.front()]);
      }
      return out;
  }

  void show(const std::vector<int>& a, std::size_t k) {
      std::cout << "k=" << k << ':';
      const auto r = window_min(a, k);
      if (r.empty()) std::cout << " (none)";
      for (int x : r) std::cout << ' ' << x;
      std::cout << '\n';
  }

  int main() {
      const std::vector<int> a{9, 4, 7, 3, 8, 6, 2, 5, 10};
      show(a, 4);
      show(a, 9);
      show(a, 10);
  }
  ```
- answer: Monotonic deque of indices whose values increase from front to back: before pushing i, pop from the back every index with a value ≥ a[i] (it can never be a window minimum again); pop the front when it falls out of the window; the front is the minimum [S032, S033]. Each index is pushed and popped at most once → O(n) total, O(k) space. Edge cases at the top: k == 0 or k > n. Note `dq.front() + k <= i` instead of `i - k >= dq.front()` avoids unsigned underflow [S005].
- grading: 1 = output matches, monotonic deque, O(n); 0.5 = correct output with an O(n·k) rescan or a `std::multiset` O(n log k) solution; 0 = wrong output (e.g. crashes for k = 10) or doesn't compile.

### W1-Q17
- answer: C
- grading: 1 = C. `std::priority_queue<int>` uses `std::less` and keeps the **largest** element on top; for a min-heap use `std::priority_queue<int, std::vector<int>, std::greater<>>` [S018]. A is the favourite distractor ("`priority_queue` is a min-heap", from CTCI's min-heap description [S013]); B and D are false.

### W1-Q18
- answer: 2 7 9 5 20 15 12
- accept: 2 7 9 5 20 15 12 | 2, 7, 9, 5, 20, 15, 12
- grading: 1 = exact order. Post-order visits left subtree, right subtree, then the node [S013]: left of 12 → (2, then 9's subtree 7 9, then 5); right of 12 → (20, then 15); finally 12. 0 = pre-order `12 5 2 9 7 15 20` or in-order `2 5 7 9 12 15 20`.
