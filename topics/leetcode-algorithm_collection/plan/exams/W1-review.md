# Week 1 review — Steps 1 to 3 of the procedure (day 7)

Covers L01–L06 (ST01–ST09). 12 questions, about 38 minutes. Pass mark 70 %.
Code is compiled and run when you submit; you get no output feedback before that.
Right output with a slower complexity class than the task asks for earns at most 0.5. In open answers, a method without the reason also earns at most 0.5.

## Questions

### W1-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: A problem says N ≤ 400. What is the slowest class that still fits into a budget of about 10^8 steps?
- options: A) O(N²) B) O(N³) C) O(2^N) D) O(N!)

### W1-Q2
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: [LeetCode 1922, Count Good Numbers](https://leetcode.com/problems/count-good-numbers/), in our words: a code is a row of n digits, and its places are numbered 0, 1, 2, ... On every even place (0, 2, 4, ...) you may use only an even digit, so one of 0, 2, 4, 6, 8. On every odd place you may use only one of the digits 2, 3, 5, 7. A code may start with 0. How many different codes of length n exist? Return the number modulo 1 000 000 007. In our version, 1 ≤ n ≤ 10^15.
- starter:
  ```cpp
  #include <iostream>

  const long long MOD = 1'000'000'007;

  // number of valid codes of length n, modulo MOD
  long long count_codes(long long n) {
      // your code (you may add a helper function above)
      return 0;
  }

  int main() {
      for (long long n : {2LL, 3LL, 7LL, 1'000'000'000'000'000LL})
          std::cout << count_codes(n) << '\n';
  }
  ```
- expected:
  ```
  20
  100
  40000
  711414395
  ```

### W1-Q3
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: `first_not_less` searches a sorted vector for the first element that is ≥ key. If there is none, it must return `a.size()`. The function compiles and is right for most keys, but not for all. Find the mistake and repair it. The result must be right for keys that are present, absent, smaller than all elements and larger than all elements, and for an empty vector. Keep O(log N), and do not call a library search.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // index of the first element >= key, or a.size() if there is none
  int first_not_less(const std::vector<int>& a, int key) {
      int lo = 0;
      int hi = static_cast<int>(a.size()) - 1;
      while (lo < hi) {
          const int mid = lo + (hi - lo) / 2;
          if (a[mid] < key) lo = mid + 1;
          else hi = mid;
      }
      return lo;
  }

  int main() {
      const std::vector<int> a{10, 20, 20, 35, 50};
      for (int key : {3, 20, 36, 50, 99}) std::cout << first_not_less(a, key) << ' ';
      std::cout << '\n' << first_not_less({}, 7) << ' ' << first_not_less({8}, 9) << '\n';
  }
  ```
- expected:
  ```
  0 1 4 4 5
  0 1
  ```

### W1-Q4
- subtopic: ST03
- type: explain
- difficulty: 3
- question: [LeetCode 42, Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/), in our words: walls of width 1 stand side by side, and you know their heights. After heavy rain, water stays wherever there is a higher wall somewhere on both sides. How many units of water stay in total? In our version, N ≤ 10^5 and heights are between 0 and 10^9. Do not write a program. (a) Write Steps 1 to 4 of the procedure for this task. (b) Describe a solution with two pointers, O(N) time and O(1) extra memory: what do you store, and which side moves? (c) Explain why it is safe to move that side.

### W1-Q5
- subtopic: ST04
- type: short
- difficulty: 1
- question: You count values between −50 and 50 in a `std::vector<int>` with 101 entries. The smallest value belongs to index 0. Which index belongs to the value 7?

### W1-Q6
- subtopic: ST05
- type: explain
- difficulty: 2
- question: You want to find repeated values with O(1) extra space by making numbers inside the array negative (value v marks index v − 1). Decide for each case whether this is allowed, and give one reason for each. (a) n seat numbers from 1 to n; your function receives them as `const std::vector<int>&`. (b) n order numbers between 1 and 10^9; you may overwrite the array. (c) n locker numbers from 1 to n in a vector that nobody needs after your function.

### W1-Q7
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: A dentist adds and cancels bookings all day; each booking has a different start time. Between these changes, the program must often answer: "Which is the next booking that starts after time t?" Which container fits best?
- options: A) `std::unordered_map` from start time to patient, because every lookup is O(1) on average B) `std::priority_queue` with the earliest start on top, because it always knows the next booking C) `std::vector`, sorted again after every change, because binary search is fast D) `std::map` from start time to patient, because its keys are sorted and it can search for the next key

### W1-Q8
- subtopic: ST07
- type: short
- difficulty: 2
- question: `std::multiset<int> ms{4, 4, 6, 9};` Then these two calls run: `ms.erase(ms.find(4));` and `ms.erase(9);`. Which elements are in `ms` now? Write them in increasing order with spaces between them.

### W1-Q9
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: A shop has a list of daily prices, N ≤ 10^5. For which task do you need a **monotonic stack**, because a simpler tool is not enough?
- options: A) For each day, find the nearest earlier day with a lower price B) For each day, find the lowest price of all earlier days C) After each new price, report the 10 highest prices so far D) Find the two days whose prices differ the least

### W1-Q10
- subtopic: ST08
- type: short
- difficulty: 2
- question: The temperatures of five days are [20, 22, 21, 19, 23]. For each day, how many days must you wait for a strictly warmer day? Use 0 if no warmer day comes. Write the five numbers in order with spaces between them.

### W1-Q11
- subtopic: ST09
- type: exercise
- difficulty: 2
- language: cpp
- question: [LeetCode 1310, XOR Queries of a Subarray](https://leetcode.com/problems/xor-queries-of-a-subarray/), in our words: an array of non-negative numbers never changes. A query (L, R) asks for the XOR of all elements from index L to index R, both included. Answer all queries in the given order. In our version there are up to 10^5 numbers and 10^5 queries, so aim for O(N + Q).
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  // one answer per query (L, R), both ends included
  std::vector<int> answer_queries(const std::vector<int>& a,
                                  const std::vector<std::pair<int, int>>& queries) {
      std::vector<int> result;
      // your code
      return result;
  }

  int main() {
      const std::vector<int> a{9, 4, 4, 13, 2, 11};
      for (int x : answer_queries(a, {{0, 5}, {1, 2}, {3, 3}, {2, 5}, {0, 3}})) std::cout << x << ' ';
      std::cout << '\n';
  }
  ```
- expected:
  ```
  13 0 13 0 4
  ```

### W1-Q12
- subtopic: ST09
- type: explain
- difficulty: 3
- question: You get N ≤ 10^5 non-negative numbers and a number K. Count the blocks of neighbouring elements whose **XOR** is exactly K. (a) Describe the brute force and its cost. (b) Which action does it repeat, and which mediator removes the repetition? Describe the fast method, including its start value, and give the cost. (c) Now single elements are changed between many such count queries. What happens to your stored data, and what does one query cost now?

## Answer Key

### W1-Q1
- answer: B
- grading: 1 = B. 400³ = 6.4·10^7 steps, which is inside the budget [S001]. A also fits, but it is not the slowest class that fits. 2^400 and 400! are far beyond any budget.

### W1-Q2
- solution:
  ```cpp
  #include <iostream>

  const long long MOD = 1'000'000'007;

  long long power_mod(long long base, long long e) {
      long long result = 1;
      base %= MOD;
      while (e > 0) {
          if (e & 1) result = result * base % MOD;
          base = base * base % MOD;
          e >>= 1;
      }
      return result;
  }

  // number of valid codes of length n, modulo MOD
  long long count_codes(long long n) {
      const long long even_places = (n + 1) / 2;   // places 0, 2, 4, ...
      const long long odd_places = n / 2;          // places 1, 3, 5, ...
      return power_mod(5, even_places) * power_mod(4, odd_places) % MOD;
  }

  int main() {
      for (long long n : {2LL, 3LL, 7LL, 1'000'000'000'000'000LL})
          std::cout << count_codes(n) << '\n';
  }
  ```
- answer: Step 1 decides: n goes up to 10^15, so no loop over the places can finish. There are ceil(n/2) even places with 5 choices and floor(n/2) odd places with 4 choices, and the places are independent. The answer is 5^ceil(n/2) · 4^floor(n/2) mod p. Fast power needs at most 49 rounds per power, O(log n) [S028]. Reduce after every multiplication: the product of two reduced numbers is at most about 10^18 and fits in `long long` [S028][S036]. Check with n = 2: 5 · 4 = 20.
- grading: 1 = right output in O(log n), with a reduction after every multiplication; 0.5 = the formula and the small cases are right, but the powers are computed with an O(n) loop, or one small bug (for example the two counts are exchanged for odd n); 0 = otherwise.

### W1-Q3
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  // index of the first element >= key, or a.size() if there is none
  int first_not_less(const std::vector<int>& a, int key) {
      int lo = 0;
      int hi = static_cast<int>(a.size());          // half-open: "not found" = size
      while (lo < hi) {
          const int mid = lo + (hi - lo) / 2;
          if (a[mid] < key) lo = mid + 1;
          else hi = mid;
      }
      return lo;
  }

  int main() {
      const std::vector<int> a{10, 20, 20, 35, 50};
      for (int key : {3, 20, 36, 50, 99}) std::cout << first_not_less(a, key) << ' ';
      std::cout << '\n' << first_not_less({}, 7) << ' ' << first_not_less({8}, 9) << '\n';
  }
  ```
- answer: The mistake is `hi = n - 1`. The loop can only return values between the first lo and the first hi, so it can never return n, although n is the right answer when all elements are smaller than the key. With the half-open range [lo, hi), start with hi = n [S003]. The rest of the loop is already correct. With the mistake, key 99 gives 4 instead of 5, and the list {8} with key 9 gives 0 instead of 1.
- grading: 1 = right output in O(log N); a correct closed-range version is also fine; 0.5 = right output in O(N), or only a special case was added that still fails for one kind of key; 0 = otherwise, or a library search was called.

### W1-Q4
- answer: (a) Step 1: N = 10^5, so scanning to both sides from every wall, O(N²) = 10^10, is too slow; O(N log N) or O(N) fits [S001]. Step 2: not sorted, and sorting would destroy the positions. Step 3 (decides): the water above wall i is min(highest wall from the left end up to i, highest wall from i to the right end) − height[i]. Brute force searches these two maxima again for every i. Mediator: running maxima, either stored in two arrays (O(N) memory) or kept in two variables. Step 4: no further pattern is needed; we only walk inwards from both ends. (b) Store l, r, leftMax, rightMax and the total in `long long` (up to about 10^14). While l < r: if height[l] < height[r], set leftMax = max(leftMax, height[l]), add leftMax − height[l], then ++l. Otherwise do the mirror image on the right side and --r. So the side with the lower wall moves. (c) We always leave the lower of the two walls. So the highest wall seen so far always stands at l or at r. If height[l] < height[r], it stands at r, so height[r] ≥ leftMax: on the right there is a wall at least as high as leftMax. The water level at l is therefore decided by leftMax alone, whatever stands between l and r. This position is final, and we may leave it. The other side is the mirror image. Example: [3, 0, 2, 4, 1] keeps 3 + 1 = 4 units. The safety argument is our own reasoning in the style of [S002]; we also compared the rule with brute force. A monotonic stack [S006] or two arrays with prefix and suffix maxima are valid O(N) solutions for part (a).
- grading: 1 = Steps 1–4 with the repeated maximum search named, the correct moving rule, and the reason that the other side surely has a wall that is high enough; 0.5 = a correct O(N) method (also with two arrays or a stack), but the rule or its safety is not explained; 0 = O(N²) only, or a wrong rule such as moving the higher side.

### W1-Q5
- answer: 57. The index is value + 50, because −50 must land on index 0.
- accept: 57
- grading: 1 = 57; 0 = 7 (the offset was forgotten), 58 (counting from 1) or any other value.

### W1-Q6
- answer: (a) Not allowed: the values fit (1..n), but the input is read-only, and marking writes into the array. (b) Not allowed: we may write, but a value such as 10^9 has no index v − 1 in an array of n elements. (c) Allowed: the values are 1..n, and the array may be changed. Both conditions are needed: the values map to indices, and modifying is allowed [S025][S026].
- grading: 1 = three right decisions, each with the right reason; 0.5 = two right decisions with reasons, or three without reasons; 0 = otherwise.

### W1-Q7
- answer: D
- grading: 1 = D. `m.upper_bound(t)` finds the next key after t in O(log n), and insertion and removal are O(log n) too [S020][S003]. A has no key order, so "next" needs a scan over all entries [S021]. B shows only the earliest booking of all, not the next one after any t, and it cannot remove a cancelled booking from the middle [S020]. C costs O(n log n) after every change.

### W1-Q8
- answer: 4 6. `erase(find(4))` removes one copy through an iterator. `erase(9)` removes all elements equal to 9; there is only one [S023].
- accept: 4 6 | 4, 6 | 4,6 | {4, 6} | {4,6}
- grading: 1 = 4 6; 0 = only 6 (both fours were removed) or another answer.

### W1-Q9
- answer: A
- grading: 1 = A: for every element, the **nearest** smaller one on one side; that is the signal [S006]. B does not ask for the nearest one: a single running minimum is enough. C needs a min-heap of size 10 [S020]. D needs sorting and a look at neighbours in sorted order.

### W1-Q10
- answer: 1 3 2 1 0. Counted from 0: day 1 (22) is warmer than day 0; day 4 (23) is the first warmer day for days 1, 2 and 3; nothing comes after day 4 [S006].
- accept: 1 3 2 1 0 | 1, 3, 2, 1, 0 | 1,3,2,1,0 | [1, 3, 2, 1, 0] | [1,3,2,1,0]
- grading: 1 = all five numbers; 0.5 = one number wrong; 0 = otherwise, for example temperatures instead of waiting days.

### W1-Q11
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>
  #include <vector>

  // one answer per query (L, R), both ends included
  std::vector<int> answer_queries(const std::vector<int>& a,
                                  const std::vector<std::pair<int, int>>& queries) {
      std::vector<int> result;
      std::vector<int> px(a.size() + 1, 0);         // px[k] = XOR of the first k elements
      for (std::size_t i = 0; i < a.size(); ++i) px[i + 1] = px[i] ^ a[i];
      for (const auto& [l, r] : queries) result.push_back(px[r + 1] ^ px[l]);
      return result;
  }

  int main() {
      const std::vector<int> a{9, 4, 4, 13, 2, 11};
      for (int x : answer_queries(a, {{0, 5}, {1, 2}, {3, 3}, {2, 5}, {0, 3}})) std::cout << x << ' ';
      std::cout << '\n';
  }
  ```
- answer: Step 3 decides: each query repeats the same XOR work. Store px[0] = 0 and px[k] = px[k-1] ^ a[k-1]. The answer for (L, R) is px[R+1] ^ px[L], because everything before L appears twice and cancels [S007]. O(N) to build, O(1) per query.
- grading: 1 = right output in O(N + Q); 0.5 = right output with a loop per query, O(N · Q), or one small index error; 0 = otherwise.

### W1-Q12
- answer: (a) Try every start and extend the block to the right while keeping a running XOR: about N²/2 = 5·10^9 blocks, O(N²), too slow. (b) The repeated action: for each right end, search again for the starts that fit. The XOR of a block is p ^ q, where p is the prefix XOR at its right end and q is an earlier prefix XOR. We need p ^ q = K, so q = p ^ K. The question becomes "how often did p ^ K occur before?": an `unordered_map` from prefix value to count. It starts with {0: 1} for the empty prefix, so that blocks starting at index 0 are counted. For each element: p ^= x, add the stored count of p ^ K, then count p itself (look first, then insert). O(N) on average, O(N) memory; the answer needs `long long`. XOR may take the place of the sum, because it can be undone [S007]. (c) Changing a[i] changes every prefix XOR from pref[i+1] to pref[n], so these values and the counts in the map are stale. They must be computed again: O(N) per query, and O(N · Q) for Q queries. With N = Q = 10^5 that is 10^10 steps, too slow. Prefix data is made for arrays that do not change [S007].
- grading: 1 = brute force with cost, the mediator with q = p ^ K and the start value {0: 1}, the cost O(N), and the stale prefixes after an update; 0.5 = the fast method is right, but the start value or part (c) is missing or wrong; 0 = a sliding window, or only the brute force.
