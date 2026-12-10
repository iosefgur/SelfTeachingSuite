---
id: L10
title: "DP or greedy?"
subtopics: [ST15, ST16]
minutes: 50
prerequisites: [L02, L09]
---
## Objectives
By the end you can:
- **define** the state, the transition, the base case and the order of a DP;
- **fill** a 1-D table and a 2-D table by hand and in code;
- **test** a greedy rule by looking for a small counter-example;
- **prove** a greedy rule with an exchange argument.

In L09 you listed *all* solutions. Today the task asks only for the *best* one, or for the *number* of them. Then you often do not need the whole list.

## Theory

### When dynamic programming works
**Dynamic programming (DP)** solves small versions of the task first, stores their answers, and builds the big answer from them. It needs two properties [S013]:
- **Optimal substructure:** the best answer of the big task is made from best answers of smaller tasks.
- **Overlapping subproblems:** the same small tasks appear again and again. Without this overlap, storing answers saves nothing.

Plain recursion repeats the small tasks and can cost O(2^N). Storing each answer once can bring this down to O(N) [S016].

**The five-line recipe.** Write these five lines before any code:

| Line | Question to ask |
|---|---|
| 1 State | What does `best[i]` mean, in one full sentence? |
| 2 Transition | Which smaller states lead to `best[i]`? |
| 3 Base case | Which state is known without work? |
| 4 Order | Are the smaller states ready when I need them? |
| 5 Answer | Which cell holds the final answer? |

We use the **pull form**: compute the current state from earlier ones [S016].

**Infinity.** When the task asks for a minimum, fill the table with "infinity" first, because no way is known yet [S016]. Never use `INT_MAX` for this: `INT_MAX + 1` is signed overflow, which is undefined behaviour [S016][S031]. Take a number that is larger than every real answer but still small enough to add to.

**Counting ways.** If the task asks "how many ways", replace min or max by a sum. The reason: the last step splits all ways into separate groups, and no way is in two groups. Example: with steps of 1 or 2, every way to reach stair i ends with a 1-step or with a 2-step, so `ways[i] = ways[i-1] + ways[i-2]`.

▶ Check: L10-Q1, L10-Q2

### Two-dimensional tables
Some tasks need two numbers to describe a state.

**Two words.** Use one index per word: `best[i][j]` is the answer for the first i letters of word A and the first j letters of word B. For the **longest common subsequence** (LCS) the rules are [S015]:
- an empty prefix gives 0;
- equal last letters: `1 + best[i-1][j-1]`;
- different last letters: `max(best[i-1][j], best[i][j-1])`.

A **subsequence** keeps the order but may skip letters. A **substring** may not skip. The cost is O(N·M) [S015].

The same table shape also answers "how far apart are two words?". Each cell then takes the cheapest of three moves: delete, insert or substitute a letter; nothing is paid when the letters match [S015].

**0/1 knapsack.** There are items with a weight and a value, and a bag with capacity W. Each item is used at most once. Let `best[i][w]` be the best value from the first i items with capacity w [S015]:
- item i is too heavy: `best[i-1][w]`;
- otherwise: `max(best[i-1][w], best[i-1][w - weight] + value)`.

The cost is O(N·W) [S015]. Row i needs only row i−1, so one row is enough. But then go through the capacities **downwards** [S015]:

```cpp
for (int w = W; w >= weight; --w)
    best[w] = std::max(best[w], best[w - weight] + value);
```

The reason: going downwards, `best[w - weight]` still holds the value from *before* this item.

▶ Check: L10-Q3

### Greedy: one choice, no table
A **greedy** algorithm takes the choice that looks best now and never changes it. It is short and fast, but it needs a **proof** [S013]. The usual proof is an **exchange argument** [S013]:
1. Take any optimal solution.
2. Replace its first choice by the greedy choice.
3. Show that the solution is still valid and not worse.

Then the greedy choice is always safe. Repeat the argument for the rest of the task.

**Example: the most intervals without overlap.** The correct rule is: take the interval that **ends first**, drop everything that overlaps it, repeat [S014]. The interval that ends first leaves the most room for the others. The cost is O(N log N) for the sort [S014].

**A small change can break the proof.** If intervals have *values* and you want the largest total value, earliest finish fails [S014]. The fallback is DP over the intervals sorted by end: `best(i) = max(best(i-1), value(i) + best(p(i)))`, where `p(i)` is the last interval that ends before interval i starts [S014].

▶ Check: L10-Q5, L10-Q6

### The test: greedy or DP?
Ask these questions in this order [S013]:
1. Can I **prove** that the local choice is safe? Then use greedy.
2. If not, can I find a **small counter-example**? Try 2 to 4 items. If one exists, greedy is dead.
3. Do smaller versions of the task repeat? Then use DP.
4. Must I list all solutions? Then use backtracking (L09).

The words "minimum" and "maximum" do not decide anything [S013].

▶ Check: L10-Q4

## Worked examples

### P1 — LC 198, House Robber
[LeetCode 198](https://leetcode.com/problems/house-robber/) in our words: a row of houses holds some money each. You may empty any houses, but never two that stand side by side. Return the largest total. In our version, N <= 1 000 and each amount is 0 to 1 000.

- Step 1 Scale: trying "take or skip" for each house is 2^N, impossible for N = 1 000. O(N²) and better fit.
- Step 2 Given: not sorted, and sorting would destroy the neighbours. Nothing here.
- Step 3 Contradiction: the recursion asks "what is the best for the first i houses?" many times. Mediator: a table.
- **Step 4 Structure: a choice per house that depends only on smaller prefixes, so 1-D DP.**
- Step 5 Check: the sum is at most 10^6, so `int` is fine. N = 0 gives 0. N = 1 gives the only amount.

Recipe: `best[i]` = largest total from the first i houses. Transition: skip house i (`best[i-1]`) or take it (`best[i-2]` + its amount). Base: `best[0] = 0` and `best[1]` = the first amount. Order: i upwards. Answer: `best[N]`.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

std::vector<int> best_table(const std::vector<int>& money) {
    const int n = static_cast<int>(money.size());
    std::vector<int> best(n + 1, 0);              // best[i]: first i houses
    if (n > 0) best[1] = money[0];
    for (int i = 2; i <= n; ++i)
        best[i] = std::max(best[i - 1], best[i - 2] + money[i - 1]);
    return best;
}

int best_two_variables(const std::vector<int>& money) {
    int before = 0, last = 0;                     // best[i-2], best[i-1]
    for (int m : money) {
        const int now = std::max(last, before + m);
        before = last;
        last = now;
    }
    return last;
}

int main() {
    const std::vector<int> street{4, 9, 6, 1, 8};
    std::cout << "table:";
    for (int b : best_table(street)) std::cout << ' ' << b;
    std::cout << "\ntwo variables: " << best_two_variables(street) << '\n';
    std::cout << "5 1 1 5 -> " << best_two_variables({5, 1, 1, 5}) << '\n';
    std::cout << "empty   -> " << best_two_variables({}) << '\n';
}
```
Output:
```
table: 0 4 9 10 10 18
two variables: 18
5 1 1 5 -> 10
empty   -> 0
```

Complexity: O(N) time. The table needs O(N) memory, the two variables O(1). "Take the largest amount first" fails here: 9 + 8 = 17, but 4 + 6 + 8 = 18. In `5 1 1 5` the best choice skips two houses in a row, so "all even or all odd positions" is wrong too.

### P2 — LC 1143, Longest Common Subsequence
[LeetCode 1143](https://leetcode.com/problems/longest-common-subsequence/) in our words: given two words, find the length of the longest letter sequence that appears in both in the same order. Letters in between may be skipped. In our version, both lengths are <= 1 000.

- Step 1 Scale: N·M = 10^6 steps fit. All 2^N subsequences do not.
- Step 2 Given: lower-case or capital letters, but the order matters, so counting letters is not enough.
- Step 3 Contradiction: brute force compares the same pair of prefixes again and again. Mediator: a table.
- **Step 4 Structure: a state is a pair of prefixes, so 2-D DP.**
- Step 5 Check: an empty word gives 0. Row 0 and column 0 exist, so `i - 1` is never negative. Pass the words by const reference.

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

std::vector<std::vector<int>> lcs_table(const std::string& a, const std::string& b) {
    const int n = static_cast<int>(a.size()), m = static_cast<int>(b.size());
    std::vector<std::vector<int>> best(n + 1, std::vector<int>(m + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            if (a[i - 1] == b[j - 1]) best[i][j] = 1 + best[i - 1][j - 1];
            else best[i][j] = std::max(best[i - 1][j], best[i][j - 1]);
    return best;
}

int main() {
    const std::string a = "MARKET", b = "MAKER";
    const auto best = lcs_table(a, b);
    std::cout << "    -";
    for (char c : b) std::cout << ' ' << c;
    std::cout << '\n';
    for (int i = 0; i <= static_cast<int>(a.size()); ++i) {
        std::cout << "  " << (i == 0 ? '-' : a[i - 1]);
        for (int cell : best[i]) std::cout << ' ' << cell;
        std::cout << '\n';
    }
    std::cout << "LCS length: " << best[a.size()][b.size()] << '\n';
}
```
Output:
```
    - M A K E R
  - 0 0 0 0 0 0
  M 0 1 1 1 1 1
  A 0 1 2 2 2 2
  R 0 1 2 2 2 3
  K 0 1 2 3 3 3
  E 0 1 2 3 4 4
  T 0 1 2 3 4 4
LCS length: 4
```

The common subsequence is `MAKE`. The longest common *substring* has only 2 letters (`MA` or `KE`). Complexity: O(N·M) time and memory.

Try it: cover the last row of the table and fill it by hand.

### P3 — LC 435, Non-overlapping Intervals
[LeetCode 435](https://leetcode.com/problems/non-overlapping-intervals/) in our words: given N intervals, remove as few as possible so that the rest do not overlap. Intervals that only touch, like [2, 4] and [4, 7], do not overlap. In our version, N <= 100 000.

- Step 1 Scale: N = 10^5, so O(N log N) fits and O(N²) does not.
- Step 2 Given: not sorted, but we may sort. By what? Step 4 answers this.
- Step 3 Contradiction: none. Comparing with the last kept interval is enough.
- **Step 4 Structure: "remove fewest" = "keep most". Earliest end is provably safe, so greedy.**
- Step 5 Check: use `>=` because touching is allowed. An empty list gives 0.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

struct Interval { int start; int end; };

int count_kept(const std::vector<Interval>& sorted) {
    int kept = 0, last_end = 0;
    for (const Interval& iv : sorted)
        if (kept == 0 || iv.start >= last_end) {  // touching is allowed
            ++kept;
            last_end = iv.end;
        }
    return kept;
}

int main() {
    std::vector<Interval> v{{1, 10}, {2, 4}, {3, 5}, {4, 7}, {8, 9}};
    const int n = static_cast<int>(v.size());

    std::sort(v.begin(), v.end(), [](const Interval& a, const Interval& b) { return a.end < b.end; });
    int kept = count_kept(v);
    std::cout << "sorted by end:   keep " << kept << ", remove " << n - kept << '\n';

    std::sort(v.begin(), v.end(), [](const Interval& a, const Interval& b) { return a.start < b.start; });
    kept = count_kept(v);
    std::cout << "sorted by start: keep " << kept << ", remove " << n - kept << "  (wrong rule)\n";
}
```
Output:
```
sorted by end:   keep 3, remove 2
sorted by start: keep 1, remove 4  (wrong rule)
```

Sorting by start takes [1, 10] first, and this blocks everything else. Complexity: O(N log N) time.

### P4 — the trap: LC 322, Coin Change
[LeetCode 322](https://leetcode.com/problems/coin-change/) in our words: you have coin values, and as many coins of each value as you like. Pay an amount with the fewest coins, or return −1 if it cannot be paid. In our version, the amount is <= 10 000 and there are at most 12 coin values.

"Take the largest coin first" is natural, and it works for the coins in many wallets. But nobody has proved it for *every* coin set, because it is false. Coins {1, 3, 4} and amount 6: greedy pays 4 + 1 + 1, but 3 + 3 is better [S013].

- Step 1 Scale: amount · coins = 120 000 steps fit.
- Step 2 Given: sorting the coins does not help the correct method. Nothing here.
- Step 3 Contradiction: the recursion asks for the same remaining amounts again. Mediator: a table.
- **Step 4 Structure: greedy has a counter-example, and smaller amounts repeat, so 1-D DP.**
- Step 5 Check: unreachable amounts. Infinity is `amount + 1`: no real answer needs more than `amount` coins.

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>

int greedy(std::vector<int> coins, int amount) {          // wrong in general
    std::sort(coins.begin(), coins.end(), std::greater<int>());
    int used = 0;
    for (int c : coins) {
        used += amount / c;
        amount %= c;
    }
    return amount == 0 ? used : -1;
}

int fewest_coins(const std::vector<int>& coins, int amount) {
    const int infinity = amount + 1;
    std::vector<int> best(amount + 1, infinity);          // best[a]: fewest coins for a
    best[0] = 0;
    for (int a = 1; a <= amount; ++a)
        for (int c : coins)
            if (c <= a) best[a] = std::min(best[a], best[a - c] + 1);
    return best[amount] == infinity ? -1 : best[amount];
}

void compare(const std::vector<int>& coins, int amount) {
    std::cout << "amount " << amount << ": greedy " << greedy(coins, amount)
              << ", DP " << fewest_coins(coins, amount) << '\n';
}

int main() {
    compare({1, 3, 4}, 6);
    compare({3, 5}, 9);      // greedy does not even find a way
    compare({4, 6}, 7);      // impossible
    compare({2, 5}, 0);      // nothing to pay
}
```
Output:
```
amount 6: greedy 3, DP 2
amount 9: greedy -1, DP 3
amount 7: greedy -1, DP -1
amount 0: greedy 0, DP 0
```

Complexity: O(amount · number of coins) time, O(amount) memory. The lesson of the trap has two sides. "Minimum" alone does not mean DP: P3 is a minimum task and greedy solves it. And a choice that looks local does not mean greedy: here it fails.

## Common misconceptions
- **"Minimum or maximum means DP."** Look for a provable greedy rule first [S013].
- **"The greedy rule passes my examples, so it is right."** Examples can only break a rule, never prove it [S013].
- **"Sort intervals by start, or by length."** Both fail [S014]. For length, take [1, 6], [5, 8], [7, 12]: the shortest is [5, 8], and it blocks the other two.
- **"A subsequence is a substring."** A subsequence may skip letters [S015].
- **"In a one-row knapsack the direction does not matter."** It does: each item may be used only once [S015].
- **"`INT_MAX` is a good infinity."** Adding 1 to it overflows [S016].

## Summary
- DP needs optimal substructure and overlapping subproblems.
- Write five lines first: state, transition, base case, order, answer.
- One prefix gives a 1-D table. Two words, or item and capacity, give a 2-D table.
- Greedy needs a proof. The usual one is an exchange argument.
- No proof? Look for a small counter-example, then use DP.

## Optional practice
Ungraded, outside the 60 minutes.
- Submit on leetcode.com: [198](https://leetcode.com/problems/house-robber/), [1143](https://leetcode.com/problems/longest-common-subsequence/), [435](https://leetcode.com/problems/non-overlapping-intervals/), [322](https://leetcode.com/problems/coin-change/).
- LCS with two rows. If only the length is needed, the previous row is enough [S015]:

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

int lcs_length(const std::string& a, const std::string& b) {
    const int m = static_cast<int>(b.size());
    std::vector<int> previous(m + 1, 0), current(m + 1, 0);
    for (char c : a) {
        for (int j = 1; j <= m; ++j)
            current[j] = (c == b[j - 1]) ? previous[j - 1] + 1
                                         : std::max(previous[j], current[j - 1]);
        std::swap(previous, current);
    }
    return previous[m];
}

int main() {
    std::cout << lcs_length("MARKET", "MAKER") << ' '
              << lcs_length("", "MAKER") << ' '
              << lcs_length("AAAA", "AA") << '\n';
}
```
Output:
```
4 0 2
```

## Check questions

### L10-Q1
- subtopic: ST15
- type: short
- difficulty: 1
- question: The row is [3, 2, 7, 10]. You may take any numbers, but never two neighbours. What is the largest possible sum?
- answer: 13
- accept: 13 | 13 (3 + 10) | 3 + 10 = 13 | 3+10=13
- hint: Fill best[0] to best[4] from left to right.
- grading: 1 = 13. The table is 0, 3, 3, 10, 13, so the best choice is 3 + 10. 0 = 12 (2 + 10), 10 (3 + 7), 17 (neighbours taken) or another value.

### L10-Q2
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: Stones stand in a row; stone i has height `h[i]`. You start on the first stone and want to reach the last one. A jump goes 1 or 2 stones forward and costs the absolute height difference of the two stones. Complete `cheapest` so that it returns the smallest total cost, in O(N) time. There is at least one stone.
- starter:
  ```cpp
  #include <algorithm>
  #include <cstdlib>
  #include <iostream>
  #include <vector>

  int cheapest(const std::vector<int>& h) {
      const int n = static_cast<int>(h.size());
      std::vector<int> best(n, 0);      // best[i]: smallest cost to stand on stone i
      // your code
      return best[n - 1];
  }

  int main() {
      std::cout << cheapest({2, 9, 4, 5, 1, 8}) << '\n';
      std::cout << cheapest({7, 1}) << '\n';
      std::cout << cheapest({5}) << '\n';
  }
  ```
- expected:
  ```
  6
  6
  0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <cstdlib>
  #include <iostream>
  #include <vector>

  int cheapest(const std::vector<int>& h) {
      const int n = static_cast<int>(h.size());
      std::vector<int> best(n, 0);      // best[i]: smallest cost to stand on stone i
      for (int i = 1; i < n; ++i) {
          best[i] = best[i - 1] + std::abs(h[i] - h[i - 1]);
          if (i >= 2)
              best[i] = std::min(best[i], best[i - 2] + std::abs(h[i] - h[i - 2]));
      }
      return best[n - 1];
  }

  int main() {
      std::cout << cheapest({2, 9, 4, 5, 1, 8}) << '\n';
      std::cout << cheapest({7, 1}) << '\n';
      std::cout << cheapest({5}) << '\n';
  }
  ```
- answer: State: best[i] = smallest cost to reach stone i. Transition: the last jump comes from stone i-1 or i-2, so best[i] = min(best[i-1] + |h[i]-h[i-1]|, best[i-2] + |h[i]-h[i-2]|). Base: best[0] = 0, and stone 1 has only one predecessor. Order: i upwards [S016]. First row: best = 0, 7, 2, 3, 5, 6.
- hint: The last jump onto stone i comes from stone i-1 or from stone i-2.
- grading: 1 = right output in O(N) time (a table or two variables); 0.5 = right output but a slower class (plain recursion, O(2^N)), or one small bug such as reading h[i-2] for i = 1; 0 = otherwise, for example always taking the cheaper next jump.

### L10-Q3
- subtopic: ST15
- type: explain
- difficulty: 2
- question: You want the fewest single-letter changes that turn word A (length n) into word B (length m). One change inserts, deletes or substitutes one letter. Describe a DP in five lines: state, transition, base case, order, answer cell.
- answer: State: d[i][j] = fewest changes that turn the first i letters of A into the first j letters of B. Transition: if A[i-1] == B[j-1] then d[i-1][j-1], else 1 + min(d[i-1][j] delete, d[i][j-1] insert, d[i-1][j-1] substitute). Base case: d[i][0] = i (delete all) and d[0][j] = j (insert all). Order: rows i upwards, in each row j upwards, so the three neighbours are ready. Answer: d[n][m]. Cost O(n·m) [S015].
- grading: 1 = all five lines right, with all three moves and the base cases i and j; 0.5 = right state but one line wrong or missing (often the base case, set to 0 as in LCS); 0 = no usable state.

### L10-Q4
- subtopic: ST16
- type: mcq
- difficulty: 1
- question: You pay the amount 10 with the rule "take the largest coin that still fits". For which coin set does the rule **not** give the fewest coins?
- options: A) {1, 5, 10} B) {1, 5, 8} C) {1, 2, 5} D) {1, 10}
- answer: B
- grading: 1 = B: the rule pays 8 + 1 + 1 (3 coins), but 5 + 5 needs 2. A and D pay with one coin 10, C pays 5 + 5; all three are the best possible. One counter-example is enough to reject the rule as a general method [S013].

### L10-Q5
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: cpp
- question: One room, many talks. A talk may start at the moment when the previous one ends. Complete `choose` so that it returns the names of a largest set of talks without overlap, always taking the talk that **ends first** among the possible ones. All end times are different. Aim for O(N log N).
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Talk { char name; int start; int end; };

  std::string choose(std::vector<Talk> talks) {
      std::string chosen;
      // your code
      return chosen;
  }

  int main() {
      const std::string day = choose({{'A', 9, 12}, {'B', 9, 10}, {'C', 10, 11}, {'D', 11, 13},
                                      {'E', 8, 15}, {'F', 13, 14}, {'G', 14, 16}});
      std::cout << day.size() << ' ' << day << '\n';
      const std::string one = choose({{'X', 3, 5}});
      std::cout << one.size() << ' ' << one << '\n';
      std::cout << choose({}).size() << '\n';
  }
  ```
- expected:
  ```
  5 BCDFG
  1 X
  0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <string>
  #include <vector>

  struct Talk { char name; int start; int end; };

  std::string choose(std::vector<Talk> talks) {
      std::string chosen;
      std::sort(talks.begin(), talks.end(),
                [](const Talk& a, const Talk& b) { return a.end < b.end; });
      int free_from = 0;
      for (const Talk& t : talks)
          if (chosen.empty() || t.start >= free_from) {
              chosen += t.name;
              free_from = t.end;
          }
      return chosen;
  }

  int main() {
      const std::string day = choose({{'A', 9, 12}, {'B', 9, 10}, {'C', 10, 11}, {'D', 11, 13},
                                      {'E', 8, 15}, {'F', 13, 14}, {'G', 14, 16}});
      std::cout << day.size() << ' ' << day << '\n';
      const std::string one = choose({{'X', 3, 5}});
      std::cout << one.size() << ' ' << one << '\n';
      std::cout << choose({}).size() << '\n';
  }
  ```
- answer: Sort by end time, then go through the talks once and take a talk if it starts at or after the end of the last chosen one. Sorting by start would take E first, and E blocks all other talks [S014].
- hint: After sorting by end time, you only need to remember when the room becomes free.
- grading: 1 = right output with one sort by end and one pass, O(N log N); 0.5 = right output but O(N²) (searching the earliest end again each time), or one small bug such as `>` instead of `>=`; 0 = otherwise, for example sorting by start or length.

### L10-Q6
- subtopic: ST16
- type: explain
- difficulty: 3
- question: You want as many talks as possible in one room. Use an exchange argument to show that the talk that ends first is always a safe first choice. Why may you then repeat the rule?
- answer: Let f be the talk that ends first, and take any optimal plan. Let x be the first talk in this plan. Since f ends first of all talks, f ends no later than x. Replace x by f. Every other talk in the plan starts at or after the end of x, so also at or after the end of f: the new plan has no overlap. It has the same number of talks, so it is still optimal. So some optimal plan starts with f. After taking f, remove f and all talks that overlap it. What remains is the same task with fewer talks, so the same argument works again [S013][S014].
- grading: 1 = takes an arbitrary optimal plan, swaps its first talk for f, shows "still valid" (f ends no later) and "same size", and says that the rest is the same smaller task; 0.5 = the idea "leaves the most room" with an incomplete swap; 0 = only examples, or "it is greedy, so it is optimal".
