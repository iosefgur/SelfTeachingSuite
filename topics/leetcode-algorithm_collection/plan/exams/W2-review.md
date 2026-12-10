# Week 2 review — all five steps, mixed (day 13)

Covers L01–L11 with a focus on ST10–ST18. 14 questions, about 40 minutes. Pass mark 70 %.
The questions do not tell you which method to use: choosing it is part of the task.
Code is compiled and run when you submit; you get no output feedback before that. Right output with a slower complexity class than needed earns at most 0.5. In open answers, a method without the reason also earns at most 0.5.

## Questions

### W2-Q1
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: A robot makes 10^5 moves on a very large floor. Each cell of the floor has its own number, up to 10^18. Report the first move that brings the robot to a cell where it has been before. Brute force compares each new cell with all earlier ones. What should store the earlier cells?
- options: A) A `std::priority_queue`, because it finds the smallest cell number quickly B) A `std::vector<int>` with one counter for every possible cell number C) A `std::unordered_set`, because "was it here before?" needs no order D) An array of running sums over the cell numbers

### W2-Q2
- subtopic: ST07
- type: explain
- difficulty: 3
- question: [LeetCode 480, Sliding Window Median](https://leetcode.com/problems/sliding-window-median/), in our words: a window of k neighbouring numbers moves over an array, one place per step. For every position of the window, report the median: the middle value after sorting, or the average of the two middle values if k is even. In our version, 1 ≤ k ≤ N ≤ 10^5, and a value can be any `int`. No code is needed. (a) Write Steps 1 to 3 of the procedure. (b) Which container do you use, and how do you get the median from it? (c) How do you remove the element that leaves the window if the same value occurs several times? (d) What can go wrong when you compute the average?

### W2-Q3
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: A phone loses `a[i]` units of energy in minute i; no value is negative. Return the length of the longest block of neighbouring minutes in which the phone loses at most t units in total, or 0 if there is no such block. In this task N ≤ 10^5, values are at most 2·10^9 and 0 ≤ t ≤ 10^15.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // length of the longest block with sum <= t; 0 if there is none
  int longest_block(const std::vector<int>& a, long long t) {
      int best = 0;
      // your code
      return best;
  }

  int main() {
      std::cout << longest_block({4, 0, 5, 3, 1, 0, 2, 6, 1}, 8) << '\n';
      std::cout << longest_block({9, 12, 7}, 5) << '\n';
      std::cout << longest_block({2'000'000'000, 2'000'000'000, 0}, 3'999'999'999) << '\n';
      std::cout << longest_block({}, 10) << '\n';
  }
  ```
- expected:
  ```
  4
  0
  2
  0
  ```

### W2-Q4
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: You solve tasks about blocks of neighbouring elements with two borders, left and right. Both borders move only to the right. For which task does this idea **fail**?
- options: A) The longest block with at most 3 zeros, in an array of zeros and ones B) The longest block with sum exactly K, if the values are between −100 and 100 C) The shortest block with sum ≥ t, if all values are positive D) The longest block that contains at most two different values

### W2-Q5
- subtopic: ST11
- type: explain
- difficulty: 2
- question: [LeetCode 127, Word Ladder](https://leetcode.com/problems/word-ladder/), in our words: you get a start word, a goal word and a list of allowed words; all have the same length. In one step you replace one letter, and the new word must be in the list. How many words are in the shortest chain from the start word to the goal word, both included? Answer 0 if there is no chain. In our version, the list has N ≤ 5 000 words of L ≤ 10 lower-case letters. Do not write a program. Say what you search in (what are the parts, and when are two of them connected?), name the algorithm, explain why it gives the shortest chain although no distances are given, and estimate the cost.

### W2-Q6
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: cpp
- question: There are n tasks, numbered 0 to n − 1. A rule {a, b} means: task a must be finished before task b starts. You do one task at a time. At every moment, do the task with the **smallest number** among all tasks that may start now. Print the resulting order, or `impossible` if not all tasks can be done. In this task n ≤ 10^5, and there are at most 2·10^5 rules. The starter already prints `order`.
- starter:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  // rule {a, b}: task a must be finished before task b starts
  void print_order(int n, const std::vector<std::pair<int, int>>& rules) {
      std::vector<int> order;
      // your code: fill order
      if (static_cast<int>(order.size()) < n) {
          std::cout << "impossible\n";
          return;
      }
      for (int v : order) std::cout << v << ' ';
      std::cout << '\n';
  }

  int main() {
      print_order(7, {{5, 0}, {2, 0}, {4, 1}, {0, 3}, {2, 4}});
      print_order(4, {{0, 1}, {1, 2}, {2, 1}, {0, 3}});
  }
  ```
- expected:
  ```
  2 4 1 5 0 3 6
  impossible
  ```

### W2-Q7
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: A program tries **all orders** of N items. The budget is about 10^8 simple steps. What is the largest N that still fits?
- options: A) 25 B) 20 C) 15 D) 11

### W2-Q8
- subtopic: ST14
- type: short
- difficulty: 2
- question: Look at the integers from 0 to 31 in binary. How many of them have exactly two bits with the value 1?

### W2-Q9
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: A tower has n steps. With one move you climb 1, 2 or 3 steps. In how many different ways can you climb exactly n steps? The order counts: 1 + 2 and 2 + 1 are two ways. In this task 1 ≤ n ≤ 70, and every result fits in `long long`.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // number of ways to climb n steps, n >= 1
  long long count_ways(int n) {
      // your code
      return 0;
  }

  int main() {
      for (int n : {1, 4, 7, 60}) std::cout << count_ways(n) << '\n';
  }
  ```
- expected:
  ```
  1
  7
  44
  4680045560037375
  ```

### W2-Q10
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: cpp
- question: [LeetCode 55, Jump Game](https://leetcode.com/problems/jump-game/), in our words: you stand on index 0 of an array. The number `a[i]` is the length of the longest jump forward that you may make from index i; shorter jumps are allowed too. Can you reach the last index? In our version, 1 ≤ N ≤ 10^5. Aim for O(N) time and O(1) extra memory.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // a[i] = longest jump forward from index i; a is not empty
  bool can_reach_last(const std::vector<int>& a) {
      // your code
      return false;
  }

  int main() {
      for (const std::vector<int>& a : {std::vector<int>{1, 3, 0, 0, 2, 0},
                                        std::vector<int>{2, 1, 1, 0, 5},
                                        std::vector<int>{0}})
          std::cout << (can_reach_last(a) ? "yes" : "no") << '\n';
  }
  ```
- expected:
  ```
  yes
  no
  yes
  ```

### W2-Q11
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: "Every task that asks for a minimum or a maximum needs dynamic programming."

### W2-Q12
- subtopic: ST17
- type: short
- difficulty: 2
- question: The answer of a task is a whole number X between 1 and 10^9. You can check one value: "is X enough?". If X is enough, every larger value is enough too. You want the smallest X that is enough. About how many checks does a good method need?

### W2-Q13
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: `int a = 100000;` and `int b = 100000;`. Which line stores the correct product?
- options: A) `auto p = a * b;` B) `long long p = a * b;` C) `double p = a * b;` D) `long long p = static_cast<long long>(a) * b;`

### W2-Q14
- subtopic: ST18
- type: explain
- difficulty: 2
- question: This function should return the average of the squares of all values, rounded down. In our version there are up to 10^5 values between −10^6 and 10^6, and the result for an empty list is 0. The function is called very often. Review it: name three problems, say for which input each one hurts, and give the repair.
  ```cpp
  // average of the squares, rounded down
  int mean_square(std::vector<int> v) {
      int sum = 0;
      for (int x : v) {
          int square = x * x;
          sum += square;
      }
      int count = static_cast<int>(v.size());
      int average = sum / count;
      return average;
  }
  ```

## Answer Key

### W2-Q1
- answer: C
- grading: 1 = C: the repeated action is "have I seen this value before?", without order or counts, so a hash set gives O(1) on average per move and O(N) in total [S020][S021]. A shows only the smallest element and cannot search [S020]. B would need 10^18 entries. D answers questions about sums, not about single values.

### W2-Q2
- answer: (a) Step 1: N = 10^5. Sorting every window again costs O(N · k log k), more than 10^10 steps in the worst case: too slow. O(N log k) fits [S001]. Step 2: the array is not sorted, and the windows depend on the order, so we may not sort it; the value range is wide. Step 3 (decides): brute force sorts almost the same k values again, although one value enters and one leaves. Mediator: a container that stays sorted and can insert and remove **any** value. (b) A `std::multiset` (equal values must all be kept) [S020]. Either keep an iterator to the middle element and move it by at most one place after each insert or erase, or use two multisets, "lower half" and "upper half", with sizes that are equal or differ by one; after each change, move one border element if needed. The median is the middle element, or the average of the two middle ones. O(log k) per step, O(N log k) in total. Plain heaps have no operation to remove an arbitrary value [S020]; two heaps with delayed deletion also work, if this is explained. (c) Remove one copy through an iterator: `ms.erase(ms.find(x))`. `ms.erase(x)` would remove all copies of x, and the window would be too small [S023]. With a middle iterator, move it away before its element is erased. (d) The sum of two `int` values can exceed the largest `int` (2 147 483 647), and signed overflow is undefined behaviour [S031][S036]. Widen first: `(static_cast<double>(a) + b) / 2`, or add in `long long` and divide by 2.0. Dividing an integer sum by the integer 2 would also lose the .5.
- grading: 1 = the repeated sorting named, a multiset (or two) with a way to reach the middle, removal of one copy, and the overflow with a repair; 0.5 = the right container, but one of (c) and (d) is missing or wrong, or no reason for the container; 0 = sort every window, or a method that cannot remove the leaving element.

### W2-Q3
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // length of the longest block with sum <= t; 0 if there is none
  int longest_block(const std::vector<int>& a, long long t) {
      int best = 0;
      const int n = static_cast<int>(a.size());
      long long sum = 0;
      int left = 0;
      for (int right = 0; right < n; ++right) {
          sum += a[right];
          while (sum > t) sum -= a[left++];         // ends at the latest with an empty block
          best = std::max(best, right - left + 1);
      }
      return best;
  }

  int main() {
      std::cout << longest_block({4, 0, 5, 3, 1, 0, 2, 6, 1}, 8) << '\n';
      std::cout << longest_block({9, 12, 7}, 5) << '\n';
      std::cout << longest_block({2'000'000'000, 2'000'000'000, 0}, 3'999'999'999) << '\n';
      std::cout << longest_block({}, 10) << '\n';
  }
  ```
- answer: "Longest block" plus a monotone condition: the values are ≥ 0, so a smaller block inside a valid block is valid too. Step 4 decides: sliding window [S002]. Add a[right]; while the sum is above t, remove a[left]; then record the length. Both borders only move right, so O(N). If a single value is larger than t, the block becomes empty and its length is 0. The sum needs `long long`: two values of 2·10^9 do not fit in `int`. Prefix sums with a binary search, O(N log N), are also fast enough here, because the prefix sums never fall.
- grading: 1 = right output in O(N) or O(N log N), with a `long long` sum; 0.5 = right output in O(N²), or one small bug (for example an `int` sum); 0 = otherwise.

### W2-Q4
- answer: B
- grading: 1 = B: with negative values, a sum that is too large can become right again when the block grows, so a left border is dropped too early. The condition is not monotone; use prefix sums with an `unordered_map` instead [S002][S007]. A and D: a smaller block inside a valid block is valid too. C: the values are positive, so a block that is too small contains no valid block, and nothing is missed.

### W2-Q5
- answer: Step 4 decides. Vertices: the start word and all words in the list. Edges: two words are connected if they differ in exactly one letter. Every step costs the same (one change), so "shortest chain" means "fewest edges", and BFS finds it: it visits the words in order of their distance from the start [S009]. Dijkstra would also be right, but it is not needed without weights. The answer is the number of edges + 1, because words are counted; if the goal is never reached, or is not in the list, the answer is 0. Finding neighbours: replace each of the L letters by each of 26 letters and look the new word up in an `unordered_set` of the words that are still unvisited (remove a word when you push it). That is about 26 · L = 260 candidates per word, each O(L) to build and to hash: O(N · 26 · L²), about 1.3·10^7 steps on average. Comparing all pairs of words costs up to N² · L = 2.5·10^8 steps, over the budget [S001].
- grading: 1 = words as vertices, one-letter edges, BFS with the reason that all steps cost the same, and a plausible cost; 0.5 = the right graph and BFS, but no reason or no cost, or the slow comparison of all pairs without a remark; 0 = DFS for the shortest chain, or no graph.

### W2-Q6
- solution:
  ```cpp
  #include <functional>
  #include <iostream>
  #include <queue>
  #include <utility>
  #include <vector>

  // rule {a, b}: task a must be finished before task b starts
  void print_order(int n, const std::vector<std::pair<int, int>>& rules) {
      std::vector<int> order;
      std::vector<std::vector<int>> g(n);
      std::vector<int> open(n, 0);                  // unfinished tasks that must come first
      for (const auto& [a, b] : rules) {
          g[a].push_back(b);
          ++open[b];
      }
      std::priority_queue<int, std::vector<int>, std::greater<int>> free_tasks;
      for (int v = 0; v < n; ++v)
          if (open[v] == 0) free_tasks.push(v);
      while (!free_tasks.empty()) {
          const int v = free_tasks.top();
          free_tasks.pop();
          order.push_back(v);
          for (int to : g[v])
              if (--open[to] == 0) free_tasks.push(to);
      }
      if (static_cast<int>(order.size()) < n) {
          std::cout << "impossible\n";
          return;
      }
      for (int v : order) std::cout << v << ' ';
      std::cout << '\n';
  }

  int main() {
      print_order(7, {{5, 0}, {2, 0}, {4, 1}, {0, 3}, {2, 4}});
      print_order(4, {{0, 1}, {1, 2}, {2, 1}, {0, 3}});
  }
  ```
- answer: "a before b" is a directed edge a → b. Kahn's algorithm: count the incoming edges, start with the vertices that have none, and lower the counts of the neighbours [S011]. The order must always take the smallest free task, so the free tasks go into a min-heap instead of a queue [S020]. If fewer than n tasks come out, the rest lies on a cycle or behind one: impossible [S011]. O((n + m) log n). Task 6 has no rules and must appear in the first order. A plain queue would print 2 5 ... instead of 2 4 ....
- grading: 1 = right output in O((n + m) log n), for example with a min-heap or a `std::set`; 0.5 = right output in a slower class (scanning all tasks for the next free one, O(n²)), or a valid order that does not take the smallest task; 0 = otherwise, for example the cycle is not detected.

### W2-Q7
- answer: D
- grading: 1 = D: 11! ≈ 4·10^7 fits, 12! ≈ 4.8·10^8 does not [S001]. 15! ≈ 1.3·10^12. B (20) is the limit for all **subsets**, 2^N · N, not for all orders. A is too large even for that.

### W2-Q8
- answer: 10. The numbers 0 to 31 have five bits and stand for all subsets of five items. Choose the two items: C(5, 2) = (5 · 4) / 2 = 10 [S019].
- accept: 10 | ten
- grading: 1 = 10; 0 = 20 (both orders were counted), 5 or any other value.

### W2-Q9
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  // number of ways to climb n steps, n >= 1
  long long count_ways(int n) {
      std::vector<long long> ways(n + 1, 0);
      ways[0] = 1;                                  // stand still: one way
      for (int i = 1; i <= n; ++i)
          for (int step = 1; step <= 3 && step <= i; ++step)
              ways[i] += ways[i - step];
      return ways[n];
  }

  int main() {
      for (int n : {1, 4, 7, 60}) std::cout << count_ways(n) << '\n';
  }
  ```
- answer: State: ways[i] = number of ways to climb exactly i steps. The last move is 1, 2 or 3 steps long, and these groups do not overlap, so ways[i] = ways[i-1] + ways[i-2] + ways[i-3]. Base case: ways[0] = 1 (no move); terms with a negative index are left out. Order: i upwards. Answer: ways[n] [S016]. O(n) time. Three variables instead of the table are also fine. Plain recursion visits the same states again and again and does not finish for n = 60 [S013].
- grading: 1 = right output in O(n), with a table, memoised recursion or three variables; 0.5 = the right recurrence, but plain exponential recursion, or one small bug (a wrong base case, or `int`); 0 = otherwise.

### W2-Q10
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // a[i] = longest jump forward from index i; a is not empty
  bool can_reach_last(const std::vector<int>& a) {
      int farthest = 0;                             // everything up to here is reachable
      for (int i = 0; i < static_cast<int>(a.size()); ++i) {
          if (i > farthest) return false;
          farthest = std::max(farthest, i + a[i]);
      }
      return true;
  }

  int main() {
      for (const std::vector<int>& a : {std::vector<int>{1, 3, 0, 0, 2, 0},
                                        std::vector<int>{2, 1, 1, 0, 5},
                                        std::vector<int>{0}})
          std::cout << (can_reach_last(a) ? "yes" : "no") << '\n';
  }
  ```
- answer: Keep only one number: the farthest index that can be reached so far. Going from left to right, if i is beyond it, index i cannot be reached, and neither can the last index. Otherwise set farthest = max(farthest, i + a[i]). Why this greedy rule is safe: jumps may be shorter, so if index f is reachable, every index before f is reachable too; one number describes the whole reachable part, and no choice has to be made. Greedy needs such a proof [S013]; this one is our own argument. O(N) time, O(1) memory. With one element we are already at the goal.
- grading: 1 = right output in O(N); 0.5 = right output with a table over all jumps, O(N²), or one small bug such as N = 1; 0 = otherwise, for example always jumping as far as possible.

### W2-Q11
- answer: False
- grading: 1 = False. "Minimum" and "maximum" do not choose the method. Some of these tasks have a provable greedy rule (the largest number of talks in one room) [S013][S014]; others are solved with a window, a heap or a binary search on the answer.

### W2-Q12
- answer: 30. Every check halves the range of possible answers, and 2^30 is about 1.07·10^9, so about log2(10^9) ≈ 30 checks are enough [S003].
- accept: 30 | 29 | 31 | about 30 | ~30
- grading: 1 = 29, 30 or 31 (rounding and the form of the loop); 0 = 10^9, 9 (powers of ten), 31 623 (√N) or other values.

### W2-Q13
- answer: D
- grading: 1 = D: one factor is widened before the multiplication, so the product 10^10 is computed in `long long` [S031]. In A, B and C the product is computed in `int`, whose maximum is 2 147 483 647 [S036]; the overflow happens before the result is stored.

### W2-Q14
- answer: (1) Overflow: x * x is computed in `int`. Already x = 50 000 gives 2.5·10^9, more than 2 147 483 647; the sum can reach 10^5 · 10^12 = 10^17. Signed overflow is undefined behaviour [S031][S036]. Repair: `long long sum`, `sum += 1LL * x * x`, and the return type `long long`, because an average can be 10^12. (2) Empty list: count is 0, and an integer division by zero is undefined behaviour [S031]. Repair: `if (v.empty()) return 0;` before the division. (3) The vector is passed by value: every call copies up to 10^5 numbers, although the function only reads them. Repair: `const std::vector<int>& v` [S033].
- grading: 1 = all three problems with a fitting input and a repair that widens before the multiplication; 0.5 = two of the three, or a late widening such as `long long square = x * x;`; 0 = at most one. Note: forgetting the return type alone does not cost points if the other repairs are right.
