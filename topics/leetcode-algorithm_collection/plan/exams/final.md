# Final exam — solve problems step by step (day 14)

Covers all subtopics, ST01–ST18. 36 questions, about 60 minutes. Pass mark 70 %.
Plan about 1 minute for a short question and 4 minutes for a code or an explain question.
The questions do not tell you which method to use: choosing it is part of the task.
Code is compiled and run when you submit; you get no output feedback before that. Right output with a slower complexity class than needed earns at most 0.5. In open answers, a method without the reason also earns at most 0.5.

## Questions

### F-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: A task has one input number N, up to 10^14. The budget is about 10^8 simple steps. What is the slowest class that still fits?
- options: A) O(N log N) B) O(N) C) O(√N) D) O(log N)

### F-Q2
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: One scan from left to right solves one of these tasks in O(N), if you keep only the elements that still **wait** for their answer. A new element answers several waiting elements at once, and these are removed. Which task is it?
- options: A) For many pairs (L, R), report the sum of the elements from L to R B) Tell whether two elements are equal C) Report the 5 smallest elements D) For each tower in a row, find the first higher tower to its right

### F-Q3
- subtopic: ST06
- type: true-false
- difficulty: 1
- question: "`std::map` keeps its keys sorted, so it can find the next larger key after a given key."

### F-Q4
- subtopic: ST03
- type: short
- difficulty: 1
- question: The sorted vector is `{3, 5, 5, 5, 5, 8, 12}`. `std::upper_bound` and `std::lower_bound` are both called with the key 5. What is the position of `upper_bound` minus the position of `lower_bound`?

### F-Q5
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: You search the **shortest** block of neighbours with sum ≥ t in O(N). The left and the right border of the block move only to the right. Which property of the data makes this correct, and why?
- options: A) The values are sorted, because then the largest values stand together B) No value is negative, because then a block whose sum is too small contains no smaller block that is large enough C) All values are different, because then no sum occurs twice D) The values fit in `int`, because then the sum cannot overflow

### F-Q6
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: A recursive function lists all selections of items. It does `path.push_back(x)`, calls itself, and then does `path.pop_back()`. All calls share the same `path`. What is the last line for?
- options: A) It restores the state from before the choice, so that the next choice starts from the same path B) It removes results that were already printed C) It frees the memory of the vector D) It makes sure that the recursion ends

### F-Q7
- subtopic: ST05
- type: mcq
- difficulty: 1
- question: An array holds n values from 1 to n. A program remembers "value v occurred" by making the number at index v − 1 negative. Why does it read each value as `std::abs(a[i])`?
- options: A) Because the input may contain negative values B) Because `abs` removes the mark, so that the array is restored at the end C) Because slot i may already carry a mark, and the original value is needed to compute the index D) Because a vector index may not be an `int`

### F-Q8
- subtopic: ST09
- type: short
- difficulty: 1
- question: pref = [0, 3, 8, 6, 13], where pref[k] is the sum of the first k elements of a. What is the sum of a[2..3]? Indices start at 0, and both ends are included.

### F-Q9
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: In a social network, pairs of new friends arrive one by one, up to 10^5 pairs. Between the arrivals the program must answer: "Are x and y connected now, directly or through other friends?" Friendships never end. Which solution fits best?
- options: A) A new graph search from x for every question B) Groups with one representative each; a new pair joins two groups (DSU) C) A list of all pairs, sorted again after every arrival D) A `std::set` with the direct friends of each person

### F-Q10
- subtopic: ST18
- type: true-false
- difficulty: 1
- question: "Before you submit, change the parameters of the main function that LeetCode gives you to const references."

### F-Q11
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: A shop adds prices and removes prices; **any** price may be removed at any time, and equal prices occur. After every change you need the lowest price. Which container fits, and why?
- options: A) `std::priority_queue`, because it removes any value in O(log n) B) `std::set`, because it keeps all prices sorted, equal ones too C) `std::unordered_map`, because it finds the lowest key in O(1) D) `std::multiset`, because it keeps equal values and can remove any one of them in O(log n)

### F-Q12
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: For an optimisation task, you found a rule that always takes the choice that looks best right now and never changes it. When may you trust it?
- options: A) When you can prove that an optimal solution can be changed to start with this choice without becoming worse B) When it gives the right result for all samples in the problem text C) When it is the most natural choice and nobody has found a faster method D) When it runs in O(N log N), because correct rules of this kind need a sort

### F-Q13
- subtopic: ST02
- type: short
- difficulty: 2
- question: A loop computes x^100. In each round it uses the lowest bit of the exponent, squares the base, and halves the exponent (rounded down). It stops when the exponent is 0. How many rounds does it make?

### F-Q14
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: You have 10^5 measurements, all whole numbers between 0 and 1 000. You need to know how often each number occurs. Which structure is best, and why?
- options: A) `std::bitset<1001>`, because it uses the least memory B) `std::map<int, int>`, because it needs no sorting and no hash function C) `std::vector<int>` with 1 001 counters, because the value itself is the index D) `std::unordered_map<int, int>`, because a vector would need 10^5 · 1 001 entries

### F-Q15
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: A club has n members, numbered 0 to n − 1, and a list of friendships {a, b}. A friendship works in both directions. Two members belong to the same group if they are connected directly or through other friends. A member without friends is a group of size 1. Return the sizes of all groups. In this task, n ≤ 10^5 and there are at most 2·10^5 friendships. The starter already sorts the sizes.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <utility>
  #include <vector>

  // sizes of all groups, in increasing order
  std::vector<int> group_sizes(int n, const std::vector<std::pair<int, int>>& friends) {
      std::vector<int> sizes;
      // your code (you may add a helper function above)
      std::sort(sizes.begin(), sizes.end());
      return sizes;
  }

  int main() {
      for (int s : group_sizes(10, {{0, 4}, {4, 7}, {1, 2}, {7, 0}, {5, 3}, {3, 8}, {8, 6}})) std::cout << s << ' ';
      std::cout << '\n';
      for (int s : group_sizes(3, {})) std::cout << s << ' ';
      std::cout << '\n';
  }
  ```
- expected:
  ```
  1 2 3 4
  1 1 1
  ```

### F-Q16
- subtopic: ST17
- type: true-false
- difficulty: 1
- question: A task asks for the smallest number X that is enough. Statement: "Halving the range of possible answers X works only if the input array is sorted."

### F-Q17
- subtopic: ST14
- type: short
- difficulty: 2
- question: The set bits of the number 13 describe a set of items. How many subsets does this set have, the empty one included?

### F-Q18
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: A robot starts in the top left cell of a grid and wants to reach the bottom right cell. It moves only one cell to the right or one cell down, and it may not enter a blocked cell (`#`). Count the different routes. If the start or the goal is blocked, the answer is 0. In this task, the grid has at most 1 000 × 1 000 cells, and all counts fit in `long long`.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  // '.' = free, '#' = blocked; the grid has at least one cell, all rows are equally long
  long long count_routes(const std::vector<std::string>& grid) {
      // your code
      return 0;
  }

  int main() {
      std::cout << count_routes({".....", "..#..", "#....", "...#."}) << '\n';
      std::cout << count_routes({"#.", ".."}) << '\n';
      std::cout << count_routes({"..#.."}) << '\n';
      std::cout << count_routes(std::vector<std::string>(18, std::string(18, '.'))) << '\n';
  }
  ```
- expected:
  ```
  5
  0
  0
  2333606220
  ```

### F-Q19
- subtopic: ST01
- type: short
- difficulty: 2
- question: An algorithm has three nested loops, and each one runs N times: N³ steps. How many **million** steps is that for N = 300?

### F-Q20
- subtopic: ST07
- type: short
- difficulty: 2
- question: A `std::priority_queue` with the **smallest** value on top never keeps more than 3 elements: after each push, if it has 4 elements, `pop()` is called once. The values 5, 1, 9, 7, 3, 8 are pushed in this order. What does `top()` return at the end?

### F-Q21
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: The task: "Return the **original indices** of two elements whose sum is T." The array is not sorted. A student calls `std::sort` on the array and then moves one pointer from each end. What is the problem, and what is the repair?
- options: A) Sorting costs O(N²); repair: use a binary search instead B) The pair is found, but the positions are lost; repair: sort pairs of (value, index) C) Pointers from both ends may miss the pair in sorted data; repair: use a double loop D) There is no problem, because `std::sort` keeps the original indices

### F-Q22
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: To answer many range-sum queries, a program stores pref[k], the sum of the first k elements. Now single elements also change between the queries. What is wrong with this solution?
- options: A) Nothing, because pref does not depend on single elements B) A range sum can no longer be computed as a difference of two entries, even after pref is repaired C) It works only if the elements stay sorted after a change D) After a change of a[i], all entries from pref[i+1] on are wrong, so each change costs O(N)

### F-Q23
- subtopic: ST15
- type: explain
- difficulty: 3
- question: [LeetCode 312, Burst Balloons](https://leetcode.com/problems/burst-balloons/), in our words: N balloons stand in a row, and each one carries a number. If you burst a balloon, you earn its number times the number of its current left neighbour times the number of its current right neighbour. A missing neighbour at the border counts as 1. Then the gap closes, so the neighbours change. Burst all balloons and earn as much as possible. In our version, N ≤ 300 and the numbers are between 0 and 100. Hint: think about the balloon that bursts **last** in a section of the row. No code is needed. (a) Which complexity classes fit? (b) Define the state in one full sentence. (c) Write the transition and the base case. (d) In which order do you compute the states, and where is the answer? (e) Why is "last" a better idea than "first"?

### F-Q24
- subtopic: ST08
- type: short
- difficulty: 2
- question: For each element of [3, 1, 2, 5, 4], write the first **larger value** to its right, or −1 if there is none. Write the five numbers in order with spaces between them.

### F-Q25
- subtopic: ST05
- type: short
- difficulty: 2
- question: The array [2, 3, 2, 4] holds values from 1 to 4. For each value v that is read, the number at index v − 1 is made negative, if it is not negative yet. Afterwards exactly one number is still positive. Which **value** is therefore missing from the array?

### F-Q26
- subtopic: ST12
- type: short
- difficulty: 2
- question: At first, the 7 computers 0 to 6 are 7 separate groups. Then these cables are added: 0-1, 2-3, 1-2, 0-3, 5-6. A cable joins the groups of its two ends. How many groups are there at the end?

### F-Q27
- subtopic: ST06
- type: short
- difficulty: 2
- question: A `std::map<int, int> m` has the keys 10, 20 and 30. After `auto it = m.lower_bound(25);`, what is the key of `std::prev(it)`?

### F-Q28
- subtopic: ST10
- type: explain
- difficulty: 3
- question: Two tasks look almost the same; in both, N ≤ 10^5. Task A: the list contains the daily **sales** of a shop, all greater than 0. Find the longest block of neighbouring days with a total of exactly K (K > 0). Task B: the list contains the daily **profit**, which may be positive, zero or negative. Find the longest block of neighbouring days with a total of exactly K (K may be any number). Choose a fast method for each task, with its time and its extra memory; for task A, use only O(1) extra memory. Explain why the method for A is correct there, and show with a small example why it fails for B.

### F-Q29
- subtopic: ST14
- type: explain
- difficulty: 3
- question: [LeetCode 847, Shortest Path Visiting All Nodes](https://leetcode.com/problems/shortest-path-visiting-all-nodes/), in our words: a connected graph has n nodes and undirected edges without lengths. You may start at any node, and you may use nodes and edges several times. What is the smallest number of steps of a walk that visits every node at least once? In our version, n ≤ 12. No code is needed. (a) Why is it not enough to remember only the current node? What is a state, and how do you store it? (b) How many states are there at most? (c) Which traversal do you use, and why does it give the minimum? (d) With which states do you start, and when do you stop?

### F-Q30
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: You must decide whether the single number N = 10^12 + 61 is a prime. Which method fits the budget of about 10^8 steps and gives a sure answer?
- options: A) Divide N by every d from 2 to √N and stop at the first divisor B) Divide N by every d from 2 to N − 1 C) Cross out multiples in a table of all numbers up to N D) Divide N by 2, 3, 5 and 7 only

### F-Q31
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: "One `std::bitset<26>` per word is enough to check whether two words use each letter equally often."

### F-Q32
- subtopic: ST13
- type: short
- difficulty: 2
- question: In how many ways can you cut a word of 5 letters into consecutive, non-empty pieces? "No cut at all" counts as one way.

### F-Q33
- subtopic: ST16
- type: explain
- difficulty: 3
- question: One printer must print N jobs, one after the other, without breaks. Job i takes t[i] minutes. Each customer waits from time 0 until his own job is finished. Choose the order of the jobs so that the **sum of all waiting times** is as small as possible. N ≤ 10^5. Propose a simple rule for the order. Then either prove that it is always optimal, or break it with a counter-example. Give the cost, and say what you would do if your rule could not be proved.

### F-Q34
- subtopic: ST11
- type: explain
- difficulty: 3
- question: [LeetCode 778, Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/), in our words: a square field has N × N cells, and each cell has a height. The water level rises slowly from 0. At level T you can be in every cell with height ≤ T, and you can move between such cells if they share a side. Moving takes no time. What is the smallest T at which you can get from the top left cell to the bottom right cell? In our version, N ≤ 500 and the heights are between 0 and 10^9. No code is needed. Describe **two different** correct methods. For each one, say why it is correct and what it costs.

### F-Q35
- subtopic: ST18
- type: exercise
- difficulty: 2
- language: cpp
- question: `largest_area` should return the area of the largest box in a list. Width and height are between 1 and 10^9. For an empty list the answer is 0. The function works for small examples, but it does not survive the pre-submit check. Find all problems and write a repaired version. It must also avoid unnecessary copies. Keep it O(N).
- starter:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  struct Box { int width, height; };

  // repair this function
  int largest_area(std::vector<Box> boxes) {
      int best = boxes[0].width * boxes[0].height;
      for (std::size_t i = 1; i < boxes.size(); ++i) {
          int area = boxes[i].width * boxes[i].height;
          best = std::max(best, area);
      }
      return best;
  }

  int main() {
      std::cout << largest_area({{30, 40}, {60000, 50000}, {7, 1}}) << '\n';
      std::cout << largest_area({{5, 6}}) << '\n';
      std::cout << largest_area({}) << '\n';
  }
  ```
- expected:
  ```
  3000000000
  30
  0
  ```

### F-Q36
- subtopic: ST17
- type: exercise
- difficulty: 3
- language: cpp
- question: [LeetCode 878, Nth Magical Number](https://leetcode.com/problems/nth-magical-number/), in our words: write down all positive whole numbers that are divisible by a or by b (or by both), in increasing order. Return the n-th number of this list, modulo 1 000 000 007. In our version, 1 ≤ n ≤ 10^9 and 2 ≤ a, b ≤ 40 000. The starter suggests a helper function; `std::gcd` is available.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <numeric>

  const long long MOD = 1'000'000'007;

  // how many numbers in 1..x are divisible by a or by b (or by both)?
  long long count_up_to(long long x, long long a, long long b) {
      // your code
      return 0;
  }

  // the n-th number that is divisible by a or by b, modulo MOD
  long long nth_number(long long n, long long a, long long b) {
      // your code
      return 0;
  }

  int main() {
      std::cout << nth_number(5, 6, 10) << '\n';
      std::cout << nth_number(7, 3, 12) << '\n';
      std::cout << nth_number(1, 9, 9) << '\n';
      std::cout << nth_number(1'000'000'000, 39'999, 40'000) << '\n';
  }
  ```
- expected:
  ```
  20
  21
  9
  999860007
  ```

## Answer Key

### F-Q1
- answer: C
- grading: 1 = C: √(10^14) = 10^7 steps. A and B need at least 10^14 steps. D fits too, but it is not the slowest class that fits [S001].

### F-Q2
- answer: D
- grading: 1 = D: for each element, the nearest larger one on the right; smaller waiting elements are popped from a monotonic stack [S006]. A needs prefix sums [S007], B a hash set [S020], C a heap of size 5 [S020].

### F-Q3
- answer: True
- grading: 1 = True: `map` is ordered, and `upper_bound(k)` finds the next larger key in O(log n) [S020][S003]. `unordered_map` cannot do this [S021].

### F-Q4
- answer: 4. `lower_bound` is at index 1 and `upper_bound` at index 5. The difference is the number of elements equal to 5 [S003].
- accept: 4 | four
- grading: 1 = 4; 0 = 5 or 1 (only one of the two positions), 3 or any other value.

### F-Q5
- answer: B
- grading: 1 = B: without negative values, removing elements never makes a sum larger. So as long as the block is too small, no later start with the same right end can be valid, and nothing is missed [S002]. A: the order of the list is part of the task, and sorting is neither given nor needed. C has nothing to do with the condition. D is a matter of types, not of the method.

### F-Q6
- answer: A
- grading: 1 = A: the branches share one object, so a choice must be undone before the next one is tried [S017]. B, C and D: `pop_back` removes one element of the current path; it neither touches printed results, nor gives memory back, nor ends the recursion.

### F-Q7
- answer: C
- grading: 1 = C: a mark changes only the sign, so `abs` gives the original value, and v − 1 is a valid index [S026]. A: the input holds only 1..n. B: `abs` returns a new value and does not change the array. D: an `int` index is allowed.

### F-Q8
- answer: 5. pref[4] − pref[2] = 13 − 8 = 5. (The array is 3, 5, −2, 7, and −2 + 7 = 5.) [S007]
- accept: 5 | five
- grading: 1 = 5; 0 = −2 (pref[3] − pref[2], the last element is missing), 10 (pref[4] − pref[1]) or any other value.

### F-Q9
- answer: B
- grading: 1 = B: both operations cost nearly O(1), averaged over many of them [S008]. A repeats O(n + m) work for every question. C does not say anything about connections through others. D knows only direct friends.

### F-Q10
- answer: False
- grading: 1 = False: LeetCode fixes this signature, and the judge calls it. Use const references for the large parameters of **your own** helpers [S033].

### F-Q11
- answer: D
- grading: 1 = D: the minimum is `*begin()`, and `erase(find(x))` removes one copy in O(log n) [S020][S023]. A: a heap can remove only its top element [S020]. B: a `set` keeps equal prices only once. C: an unordered container has no smallest key at hand [S021].

### F-Q12
- answer: A
- grading: 1 = A: this is the exchange argument [S013]. B: examples can break a rule, but they never prove it. C and D are no arguments at all; the rule "largest coin first" is natural and fast, and it is wrong for the coins {1, 3, 4} [S013].

### F-Q13
- answer: 7. 100 is 1100100 in binary, so it has 7 bits: 100, 50, 25, 12, 6, 3, 1, then 0 [S028].
- accept: 7 | seven
- grading: 1 = 7; 0 = 6 (the last round with exponent 1 was forgotten), 100, 50 or any other value.

### F-Q14
- answer: C
- grading: 1 = C: a narrow range, 1 001 counters of 4 bytes, one step per value. A stores only yes or no, so it cannot count [S024]. B gives correct counts, but every step costs O(log n) [S020]. D: the reason is wrong; the vector needs one entry per possible value, 1 001 in total.

### F-Q15
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <utility>
  #include <vector>

  // sizes of all groups, in increasing order
  std::vector<int> group_sizes(int n, const std::vector<std::pair<int, int>>& friends) {
      std::vector<int> sizes;
      std::vector<std::vector<int>> g(n);
      for (const auto& [a, b] : friends) {
          g[a].push_back(b);
          g[b].push_back(a);
      }
      std::vector<bool> visited(n, false);
      for (int s = 0; s < n; ++s) {
          if (visited[s]) continue;
          int size = 0;
          std::vector<int> st{s};                   // own stack: no deep recursion
          visited[s] = true;
          while (!st.empty()) {
              const int v = st.back();
              st.pop_back();
              ++size;
              for (int to : g[v])
                  if (!visited[to]) {
                      visited[to] = true;
                      st.push_back(to);
                  }
          }
          sizes.push_back(size);
      }
      std::sort(sizes.begin(), sizes.end());
      return sizes;
  }

  int main() {
      for (int s : group_sizes(10, {{0, 4}, {4, 7}, {1, 2}, {7, 0}, {5, 3}, {3, 8}, {8, 6}})) std::cout << s << ' ';
      std::cout << '\n';
      for (int s : group_sizes(3, {})) std::cout << s << ' ';
      std::cout << '\n';
  }
  ```
- answer: Members are vertices, friendships are undirected edges, and the groups are the connected components. Build an adjacency list with both directions. Start a DFS (or BFS) from every unvisited member and count the visited vertices: O(n + m), plus the sort [S010]. DSU with sizes is just as good [S008]. A member without friends is a start of its own and gives 1. The solution uses its own stack, so a long chain of friends cannot exhaust the call stack.
- grading: 1 = right output in about O(n + m) with DFS, BFS or DSU; recursion is fine; 0.5 = right output in a slower class (scanning the whole list of friendships for every member), or one small bug such as a missing isolated member; 0 = otherwise.

### F-Q16
- answer: False
- grading: 1 = False: what must be monotone is the check "is X enough?": first false, then true. The input array may have any order [S003].

### F-Q17
- answer: 8. 13 = 1101 in binary has three 1-bits, and each of these items is in the subset or not: 2³ = 8 [S019].
- accept: 8 | eight
- grading: 1 = 8; 0 = 7 (the empty subset was forgotten), 13, 14 or any other value.

### F-Q18
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  // '.' = free, '#' = blocked; the grid has at least one cell, all rows are equally long
  long long count_routes(const std::vector<std::string>& grid) {
      const int rows = static_cast<int>(grid.size());
      const int cols = static_cast<int>(grid[0].size());
      std::vector<std::vector<long long>> ways(rows, std::vector<long long>(cols, 0));
      for (int r = 0; r < rows; ++r)
          for (int c = 0; c < cols; ++c) {
              if (grid[r][c] == '#') continue;      // stays 0
              if (r == 0 && c == 0) ways[r][c] = 1;
              if (r > 0) ways[r][c] += ways[r - 1][c];
              if (c > 0) ways[r][c] += ways[r][c - 1];
          }
      return ways[rows - 1][cols - 1];
  }

  int main() {
      std::cout << count_routes({".....", "..#..", "#....", "...#."}) << '\n';
      std::cout << count_routes({"#.", ".."}) << '\n';
      std::cout << count_routes({"..#.."}) << '\n';
      std::cout << count_routes(std::vector<std::string>(18, std::string(18, '.'))) << '\n';
  }
  ```
- answer: State: ways[r][c] = number of routes from the start to cell (r, c). The last move comes from above or from the left, so ways[r][c] = ways[r-1][c] + ways[r][c-1], and 0 for a blocked cell. Base case: 1 in the start cell, if it is free. Order: row by row, from left to right. Answer: the bottom right cell [S016] (the last-move argument is ours). O(R · C) time. The results need `long long`: the empty 18 × 18 grid already has 2 333 606 220 routes. One row instead of the full table is also fine.
- grading: 1 = right output in O(R · C), with a table, one row or memoised recursion; 0.5 = the right recurrence but plain recursion over all routes, or one small bug (a blocked start, or `int`); 0 = otherwise.

### F-Q19
- answer: 27. 300³ = 27 000 000, inside the budget of about 10^8 [S001].
- accept: 27 | 27 million | 27000000 | 27 000 000
- grading: 1 = 27; 0 = any other value, for example 0.09 (N²) or 2.7.

### F-Q20
- answer: 7. The heap keeps the three largest values seen so far: 7, 8 and 9. The smallest of them is on top [S020].
- accept: 7 | seven
- grading: 1 = 7; 0 = 1 (nothing was removed), 5 (the three smallest values were kept), 9 or any other value.

### F-Q21
- answer: B
- grading: 1 = B: after the sort, each value must still carry its old index [S004]. A map from value to index, without sorting, is the other good repair. A: the sort costs O(N log N) [S004]. C: in sorted data the two pointers do not miss a pair [S002]. D is wrong: `std::sort` moves the elements.

### F-Q22
- answer: D
- grading: 1 = D: every prefix that contains a[i] changes, up to pref[n] [S007]. With many changes, the advantage over adding up each range is gone. A is wrong, because every pref[k] with k > i contains a[i]. B: after a repair the formula is right again. C: prefix sums never need sorted data.

### F-Q23
- answer: (a) N ≤ 300: N³ = 2.7·10^7 fits; 2^N and N! do not [S001]. (b) Put a 1 at both ends: b[0] = b[N+1] = 1, with the balloons at 1..N. best[l][r] = the most that can be earned by bursting all balloons strictly between l and r, while l and r themselves are still there. (c) Let k be the balloon that bursts last in this section. At that moment only l and r are beside it, so it earns b[l] · b[k] · b[r]. Before that, the two parts were solved independently: best[l][r] = max over l < k < r of best[l][k] + best[k][r] + b[l] · b[k] · b[r]. Base case: best[l][l+1] = 0, nothing in between. (d) By increasing distance r − l, because both parts are shorter. The answer is best[0][N+1]. About N²/2 states with up to N choices each: O(N³) time, O(N²) memory. (e) If k bursts **first**, the gap closes, and the balloons on its left and right become neighbours: the two parts depend on each other. If k is the **last** one, it stands between them all the time, so the parts are independent. Example: [2, 4, 3] gives 33. Source for tables over sections, filled by length: [S039] (matrix chain multiplication). The "last element" variant is not in that source; it is our own reasoning, and we checked it against trying all orders on small inputs.
- grading: 1 = O(N³) named as the target, a state over a section with both borders, the transition with the last balloon, and the order by length; 0.5 = the idea of a section is right, but the state or the borders are unclear, or the order is missing; 0 = a greedy rule such as "smallest first", or a state that is only a prefix. Part (e) alone may be thin without losing points if the transition is right.

### F-Q24
- answer: 5 2 5 -1 -1 [S006]
- accept: 5 2 5 -1 -1 | 5, 2, 5, -1, -1 | 5,2,5,-1,-1 | [5, 2, 5, -1, -1] | [5,2,5,-1,-1] | 5 2 5 −1 −1
- grading: 1 = all five numbers; 0.5 = one number wrong; 0 = otherwise, for example distances instead of values.

### F-Q25
- answer: 1. After the pass, the array is [2, −3, −2, −4]. Only index 0 is still positive, and index 0 belongs to the value 1 [S026].
- accept: 1 | one | value 1
- grading: 1 = 1; 0 = 0 (the index instead of the value), 2 (the number that stands in that slot) or any other value.

### F-Q26
- answer: 3. The groups are {0, 1, 2, 3}, {4} and {5, 6}. The cable 0-3 connects two computers that are already in one group, so it changes nothing [S008].
- accept: 3 | three
- grading: 1 = 3; 0 = 2 (computer 4 was forgotten, or every cable was counted as a join: 7 − 5) or any other value.

### F-Q27
- answer: 20. `lower_bound(25)` is the first key ≥ 25, that is 30; the entry before it has the key 20 [S003].
- accept: 20
- grading: 1 = 20; 0 = 30, 25, 10 or any other value.

### F-Q28
- answer: Task A: a sliding window. Add the new day on the right; while the sum is larger than K, remove days on the left; if the sum equals K, record the length. O(N) time, O(1) extra memory. Why it is correct: all values are positive, so a block gets a larger sum when it grows and a smaller sum when it shrinks: the condition is monotone [S002]. If the block from left to right is above K, every longer block from the same left is above K too, so this left can be dropped for good. If the sum is below K, every later start gives an even smaller sum, so nothing is missed. Task B: one negative day can bring a sum that was too large back to K, so a dropped left border may still be needed. Example: K = 0 and [4, −1, −3, 5]. The window drops the 4 at once, because 4 > 0, but the block [4, −1, −3] is the right answer. Method for B: prefix sums with an `unordered_map` from prefix value to its **first** index. At the current prefix p, look up p − K; the length is the distance to this index. Store only the first occurrence, and start with the empty prefix 0 at position 0. O(N) time on average, O(N) memory [S007]. This method is also correct for A, but it needs O(N) memory.
- grading: 1 = window for A with the monotone argument, prefix sums with a map (first index) for B, and an example that breaks the window; 0.5 = both methods are named correctly, but the argument or the example is missing, or the map stores counts or the last index; 0 = a window for both tasks.

### F-Q29
- answer: (a) The same node can be reached with different sets of visited nodes, and these situations are not equally good: coming back to a node can be useful if a new node was visited in between. So a state is the pair (current node, set of visited nodes). The set is stored as an integer mask with one bit per node [S019]. (b) At most n · 2^n = 12 · 4 096 = 49 152 states; each one has at most 11 neighbours, so about 5·10^5 steps: small enough (Step 1) [S001]. (c) BFS over the states: from (v, mask) go to (w, mask | (1 << w)) for every neighbour w of v. Every step costs 1, so BFS reaches each state with the fewest steps [S009]. Mark a state when you push it. (d) Start with all n states (v, only v visited) at distance 0, because any start node is allowed. Stop at the first state whose mask contains all nodes, (1 << n) − 1; its distance is the answer. For n = 1 this is 0. The transfer of BFS to pairs is our own reasoning. Trying all orders of the nodes, with the shortest distances between them, needs 12! ≈ 4.8·10^8 orders, over the budget. A DP over (mask, last node) with shortest distances between all pairs of nodes is also correct.
- grading: 1 = state (node, mask), about n · 2^n states, BFS with equal step costs, and all nodes as starts; 0.5 = the right state and BFS, but only one start node, or no count of the states; 0 = only the node as a state, or a method that forbids visiting a node twice.

### F-Q30
- answer: A
- grading: 1 = A: √N is about 10^6 divisions. If N had a divisor above √N, its partner would be below √N [S030]. B needs 10^12 steps. C needs a table with 10^12 entries; a sieve pays off when you need **all** primes up to a small limit [S030]. D is fast, but it would also call 121 = 11 · 11 a prime.

### F-Q31
- answer: False
- grading: 1 = False: a bit says only "present" or "not present" [S024]. `aab` and `abb` have the same bits, but different counts. Use a vector of 26 counters.

### F-Q32
- answer: 16. There are 4 gaps between the 5 letters, and each gap is either cut or not: 2^4 = 16.
- accept: 16 | 2^4 | sixteen
- grading: 1 = 16; 0 = 32 (5 gaps were counted), 15 ("no cut" was left out), 120 (orders) or any other value.

### F-Q33
- answer: Rule: shortest job first. Example: t = 5, 1, 3. In this order the finish times are 5, 6, 9, sum 20; sorted 1, 3, 5 they are 1, 4, 9, sum 14. Proof by exchange (the technique is from [S013], the application is ours): take any order in which two neighbouring jobs stand "the wrong way", a long job x directly before a shorter job y, so x > y. They start at time s. Their finish times are s + x and s + x + y. After swapping them, they are s + y and s + y + x. The second number is the same, and the first one is smaller by x − y. All other jobs keep their finish times, because both together still take x + y. So the swap makes the sum smaller. Every order that is not sorted contains such a neighbouring pair, so no unsorted order can be optimal; the sorted order is. Equal jobs may stand in any order. Cost: O(N log N) for the sort [S004]; the sum needs `long long`. If the rule could not be proved: search for a small counter-example (2 to 4 jobs) by comparing with all orders, and use DP if smaller versions of the task repeat. For tiny N, trying all orders (N ≤ 10) or a DP over sets of finished jobs (N ≤ 20) is a safe fallback.
- grading: 1 = shortest first, a valid exchange argument (comparing the sum before and after a swap), the cost, and a fallback; 0.5 = the right rule with only an example or "it is logical" as the reason, or a proof without the fallback; 0 = a wrong rule (longest first, or the given order) without a counter-example.

### F-Q34
- answer: The cost of a path is not a sum but the **largest** height on it, the start and the goal included. We want the path with the smallest largest height. There are N² = 250 000 cells with at most 4 neighbours each. Method 1 (main answer): binary search on T, with BFS as the check. If level T is enough, every higher level is enough too, because all open cells stay open: monotone, so search the first true [S003]. Check: BFS (or DFS) from the top left cell over cells with height ≤ T; does it reach the bottom right cell [S009]? The start must also have height ≤ T. Bounds: from 0 to the largest height. About 30 checks of O(N²) each: 30 · 250 000 = 7.5·10^6 cells, O(N² log(height range)). Method 2, variant a: DSU. Sort the cells by height and open them in this order; join each new cell with its open neighbours. The height at which start and goal are first in one group is the answer, because before that no open path exists [S008][S038]. O(N² log N) for the sort. Method 2, variant b: Dijkstra with another path cost: the new cost is max(cost so far, height of the next cell) instead of a sum. The proof still works, because extending a path never lowers its maximum [S038]. O(N² log N) with a min-heap. The mapping to this task is our own reasoning; we checked that all three methods agree on small random fields.
- grading: 1 = two different correct methods, each with a reason and a cost; 0.5 = one complete method, or two that are named without reasons or costs; 0 = plain BFS with the fewest steps, or Dijkstra with the sum of the heights. BFS and DFS as the check inside the same binary search count as one method.

### F-Q35
- solution:
  ```cpp
  #include <algorithm>
  #include <cstddef>
  #include <iostream>
  #include <vector>

  struct Box { int width, height; };

  long long largest_area(const std::vector<Box>& boxes) {
      long long best = 0;                           // also the answer for an empty list
      for (const Box& b : boxes)
          best = std::max(best, 1LL * b.width * b.height);
      return best;
  }

  int main() {
      std::cout << largest_area({{30, 40}, {60000, 50000}, {7, 1}}) << '\n';
      std::cout << largest_area({{5, 6}}) << '\n';
      std::cout << largest_area({}) << '\n';
  }
  ```
- answer: (1) Overflow: 60000 · 50000 = 3·10^9 does not fit in `int`, whose maximum is 2 147 483 647 [S036]. Signed overflow is undefined, so widen before the multiplication: `1LL * width * height` [S031]. The variables and the return type must be `long long` as well; the largest area, 10^18, fits. (2) Empty list: `boxes[0]` reads outside the vector. Start with best = 0, because every real area is larger. (3) The vector is passed by value and copied on every call: use `const std::vector<Box>&` [S033].
- grading: 1 = right output, widened before the multiplication, empty list handled, const reference, O(N); 0.5 = right output, but still by value, or one of the three repairs is missing; 0 = otherwise, for example `long long area = width * height` as the only change.

### F-Q36
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <numeric>

  const long long MOD = 1'000'000'007;

  // how many numbers in 1..x are divisible by a or by b (or by both)?
  long long count_up_to(long long x, long long a, long long b) {
      const long long lcm = a / std::gcd(a, b) * b;
      return x / a + x / b - x / lcm;
  }

  // the n-th number that is divisible by a or by b, modulo MOD
  long long nth_number(long long n, long long a, long long b) {
      long long lo = 1;
      long long hi = n * std::min(a, b);            // n multiples of the smaller one: enough
      while (lo < hi) {
          const long long mid = lo + (hi - lo) / 2;
          if (count_up_to(mid, a, b) >= n) hi = mid;
          else lo = mid + 1;
      }
      return lo % MOD;                              // only now
  }

  int main() {
      std::cout << nth_number(5, 6, 10) << '\n';
      std::cout << nth_number(7, 3, 12) << '\n';
      std::cout << nth_number(1, 9, 9) << '\n';
      std::cout << nth_number(1'000'000'000, 39'999, 40'000) << '\n';
  }
  ```
- answer: Step 1: the n-th number can be about 2·10^13 here, so walking through the numbers is too slow. Step 4 decides: the count of suitable numbers in 1..x never falls when x grows, so "count(x) ≥ n" is monotone: binary search the first true [S003]. count(x) = x/a + x/b − x/lcm, because the multiples of the lcm were counted twice (L01, our argument); lcm = a / gcd · b [S029]. Bounds: lo = 1 and hi = n · min(a, b), because the smaller number alone has n multiples up to there; this is at most 4·10^13 and fits in `long long`. The first x with count(x) ≥ n is itself a suitable number, because the count rises exactly there. Take the modulus only at the end: reduced values cannot be compared. About 46 rounds.
- grading: 1 = right output in O(log(n · min(a, b))), with the lcm term and the modulus only at the end; a formula over one period of length lcm is also fine if it is right; 0.5 = the right idea with one small bug (hi too small, `int`, or a wrong rounding of the middle), or right small cases with a loop over the numbers; 0 = otherwise, for example the modulus inside the search or the lcm term forgotten.
