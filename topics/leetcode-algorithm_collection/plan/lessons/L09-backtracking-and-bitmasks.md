---
id: L09
title: "Backtracking and bitmasks"
subtopics: [ST13, ST14]
minutes: 52
prerequisites: [L01]
---
## Objectives
By the end you can:
1. **Estimate** how many results there are before you write any code.
2. **Write** the choose – recurse – undo pattern for combinations, permutations and partitions.
3. **Explain** how a start index avoids duplicates.
4. **Enumerate** all subsets and all submasks with integers, without shift errors.

## Theory

### First the size, then the code
Some problems ask for **all** arrangements of something: "list every ...", "print all ways". Then the output itself is the main cost, and no trick can make it smaller. So start with Step 1 and count the results:

| What you list | Number of results | For n = 10 |
|---|---|---|
| Subsets of n items | 2^n [S017] | 1 024 |
| Combinations: k of n items, order does not matter | C(n, k) [S017] | 252 for k = 5 |
| Permutations: all orders of n items | n! [S017] | 3 628 800 |
| Cuts of a word of n letters into pieces | 2^(n−1) | 512 |

The last row has a simple reason: between n letters there are n − 1 gaps, and each gap is either cut or not. Two choices, n − 1 times, gives 2^(n−1).

How to compute C(n, k): choose k items in order, then divide by the k! orders of the same items. For example, C(5, 2) = (5 · 4) / (2 · 1) = 10.

Copying one result costs up to n more steps, so "all subsets" is O(2^n · n).

▶ Check: L09-Q3

### Backtracking: choose, recurse, undo
**Backtracking** builds a result step by step. If a half-built result cannot be completed, we give it up at once. This early rejection is called **pruning**, and it removes a whole branch of the search [S017]. The skeleton is always the same:

```
search(state):
    if complete: output it; return
    for each possible next choice:
        if the choice is not allowed: continue      (reject early)
        choose                                      (change the state)
        search(state)
        undo                                        (restore the state)
```

**Undo** must restore everything that "choose" changed: the path, the `used` flags, a running sum [S017]. All branches share one `path` object. If one branch leaves something behind, the next branch starts from a wrong state.

Pass the path **by reference**: a copy in every call costs O(n) each time. Copy the path only at a **leaf**, where a result is complete.

▶ Check: L09-Q1

### Three typical choices
**Combinations: which item comes next?** In a set, the order does not matter, so {1, 2} and {2, 1} are the same. Use a **start index**: after item x, only try items after x. Every set is then built in exactly one order, the increasing one [S034]. Without it, each set of k items is built in all its k! orders.

**Permutations: which item goes to this position?** Every unused item is possible. Keep a flag `used[i]` per item [S017]. The library has an alternative: sort the items, then call `std::next_permutation` in a `do ... while` loop. It moves to the next order in dictionary order and returns `false` after the last one. If you do not sort first, you miss all orders before the starting one [S018].

**Partitions: where does the next piece end?** To cut a word, choose the length of the next piece, then solve the rest in the same way. If the pieces must pass a test, test each piece before the recursive call. A bad piece then removes its whole branch.

▶ Check: L09-Q1, L09-Q2

### Subsets as integers
A **bitmask** is an integer whose bits say which items are in a set [S019]. Item i is in the set if bit i is 1:

`(mask >> i) & 1`

With n items, the masks 0 to 2^n − 1 are exactly all subsets. A loop over all masks with an inner loop over the bits costs O(2^n · n) [S019]. For n = 3, mask 5 is 101 in binary, so items 0 and 2 are in.

Two details matter in C++:

- **Counting bits:** `std::popcount(mask)` from `<bit>` needs an **unsigned** type. With `int` it does not compile [S018].
- **The width of 1:** the literal `1` is an `int`. With a 32-bit `int`, `1 << 31` gives a negative number, and `1 << 32` is undefined: you may not shift by the width or more [S031]. Write `1LL << i` when i can reach 31 [S019].

▶ Check: L09-Q4, L09-Q5

### Submasks of a mask
Sometimes you need all subsets **of a given set** m. These are the **submasks** of m. This loop visits every non-empty one exactly once, in decreasing order [S019]:

`for (unsigned s = m; s != 0; s = (s - 1) & m)`

Subtracting 1 clears the lowest 1-bit and sets all bits below it. `& m` then keeps only the bits that belong to m. The result is the next smaller submask. Handle the empty set (0) separately.

How much work is this over **all** masks m of n items? For each item there are three cases: not in m, in m only, or in both m and s. So there are 3^n pairs (m, s) in total [S019]. For n = 3 this gives 27.

**Mistake:** with a signed `s` and the condition `s >= 0`, the loop never ends [S019]. Work out on paper what happens after s = 0.

▶ Check: L09-Q6

### Trap: "how many" is not "list all"
"How many subsets of these 100 numbers have the sum S?" This looks like "generate all subsets". But 2^100 subsets will never fit any budget. Read the question again: only the **count** is asked, not the list. Then we do not have to visit every subset. Dynamic programming (DP), the topic of the next lesson, counts them in groups.

The rule: **generate only when the output itself is the list**, or when n is so small that the number of results fits the budget.

▶ Check: L09-Q6

## Worked examples

### P1: Combinations (LC 77)
[LC 77](https://leetcode.com/problems/combinations/), in our words: list every way to pick k different numbers from 1..n; the order inside a pick does not matter. In our version, n ≤ 16.

- Steps 1–3: at most C(16, 8) = 12 870 results, so listing them is fine. Nothing to sort, no repeated search.
- **Step 4 Structure: "every way to pick" → backtracking with a start index.**
- Step 5 Check: k = n gives one result; stop when too few numbers are left.

```cpp
// P1: LC 77, all k-element combinations of 1..n
#include <iostream>
#include <vector>

void choose(int n, int k, int start, std::vector<int>& path, std::vector<std::vector<int>>& result) {
    if (static_cast<int>(path.size()) == k) {
        result.push_back(path);                            // leaf: the only place that copies
        return;
    }
    const int missing = k - static_cast<int>(path.size());
    for (int x = start; x <= n - missing + 1; ++x) {       // reject early: keep enough numbers
        path.push_back(x);                                 // choose
        choose(n, k, x + 1, path, result);                 // recurse: only larger numbers
        path.pop_back();                                   // undo
    }
}

int main() {
    std::vector<int> path;
    std::vector<std::vector<int>> result;
    choose(5, 2, 1, path, result);
    std::cout << result.size() << " combinations:";
    for (const auto& c : result) std::cout << ' ' << c[0] << c[1];
    std::cout << '\n';
}
```
Output:
```
10 combinations: 12 13 14 15 23 24 25 34 35 45
```

### P2: Permutations (LC 46)
[LC 46](https://leetcode.com/problems/permutations/), in our words: list every order of the given different numbers. In our version, there are at most 8 numbers.

- Steps 1–3: 8! = 40 320 orders of 8 numbers, about 3 · 10^5 steps. The numbers are different, so no order appears twice.
- **Step 4 Structure: "every order" → fill position by position with `used[]`, or sort and use `std::next_permutation`.**
- Step 5 Check: undo **two** things, the flag and the path.

```cpp
// P2: LC 46, all orders of different numbers, in two ways
#include <algorithm>
#include <iostream>
#include <vector>

void print(const std::vector<int>& v) {
    for (int x : v) std::cout << x;
    std::cout << ' ';
}

void permute(const std::vector<int>& a, std::vector<char>& used, std::vector<int>& path) {
    if (path.size() == a.size()) {
        print(path);
        return;
    }
    for (std::size_t i = 0; i < a.size(); ++i) {
        if (used[i]) continue;                             // this item is already in the path
        used[i] = 1;                                       // choose
        path.push_back(a[i]);
        permute(a, used, path);                            // recurse
        path.pop_back();                                   // undo both changes
        used[i] = 0;
    }
}

int main() {
    std::vector<int> a = {7, 2, 5};
    std::vector<char> used(a.size(), 0);
    std::vector<int> path;
    std::cout << "used[]:           ";
    permute(a, used, path);
    std::cout << "\nnext_permutation: ";
    std::sort(a.begin(), a.end());                         // start from the smallest order
    do print(a);
    while (std::next_permutation(a.begin(), a.end()));
    std::cout << '\n';
}
```
Output:
```
used[]:           725 752 275 257 572 527
next_permutation: 257 275 527 572 725 752
```
The first version follows the input order 7, 2, 5. The second one follows dictionary order. Both print 3! = 6 orders.

### P3: All cuts of a word
Our own exercise: print every way to cut a word into non-empty pieces. Four letters have three gaps, so we expect 2^3 = 8 ways.

```cpp
// P3: all ways to cut a word into non-empty pieces
#include <iostream>
#include <string>
#include <vector>

void cut(const std::string& word, std::size_t from, std::vector<std::string>& pieces, int& ways) {
    if (from == word.size()) {                             // nothing left: one complete cut
        ++ways;
        for (const std::string& p : pieces) std::cout << '[' << p << ']';
        std::cout << '\n';
        return;
    }
    for (std::size_t len = 1; from + len <= word.size(); ++len) {
        pieces.push_back(word.substr(from, len));          // choose the next piece
        cut(word, from + len, pieces, ways);               // recurse on the rest
        pieces.pop_back();                                 // undo
    }
}

int main() {
    std::vector<std::string> pieces;
    int ways = 0;
    cut("code", 0, pieces, ways);
    std::cout << ways << " ways\n";
}
```
Output:
```
[c][o][d][e]
[c][o][de]
[c][od][e]
[c][ode]
[co][d][e]
[co][de]
[cod][e]
[code]
8 ways
```
The word is passed as `const std::string&`, so no call copies it.

### P4: Subsets (LC 78)
[LC 78](https://leetcode.com/problems/subsets/), in our words: list every subset of the given different numbers, the empty one included. In our version, n ≤ 16.

- **Step 1 Scale: the output has 2^n subsets. For n = 16 that is 65 536, and 2^16 · 16 ≈ 10^6 steps. This fits, and no method can be faster than writing the output.**
- Step 2 Given: the numbers are different, so no two subsets are equal. The order of the input does not matter.
- Step 3 Contradiction: nothing here.
- **Step 4 Structure: "every subset" → all masks 0 .. 2^n − 1, or recursion with "take it / skip it" for each item.**
- Step 5 Check: n = 0 gives one empty subset; `1u << n` is safe for n ≤ 16.

The program also shows the submask loop and counts all (mask, submask) pairs.

```cpp
// P4: LC 78 by bitmask, then the submask loop
#include <bit>
#include <iostream>
#include <vector>

std::vector<std::vector<int>> subsets(const std::vector<int>& a) {
    const int n = static_cast<int>(a.size());              // n <= 16 in our version
    std::vector<std::vector<int>> result;
    for (unsigned mask = 0; mask < (1u << n); ++mask) {
        std::vector<int> chosen;
        for (int i = 0; i < n; ++i)
            if ((mask >> i) & 1u) chosen.push_back(a[i]);  // bit i is 1: item i is in
        result.push_back(chosen);
    }
    return result;
}

int main() {
    const auto all = subsets({4, 6, 9});
    for (unsigned mask = 0; mask < all.size(); ++mask) {
        std::cout << "mask " << mask << " (" << std::popcount(mask) << " items):";
        for (int x : all[mask]) std::cout << ' ' << x;
        std::cout << '\n';
    }
    const unsigned m = 6;                                  // 110 in binary
    std::cout << "submasks of 6:";
    for (unsigned s = m; s != 0; s = (s - 1) & m) std::cout << ' ' << s;
    std::cout << " and 0\n";
    int pairs = 0;
    for (unsigned mask = 0; mask < 8; ++mask) {
        ++pairs;                                           // the empty submask
        for (unsigned s = mask; s != 0; s = (s - 1) & mask) ++pairs;
    }
    std::cout << "n = 3: " << pairs << " (mask, submask) pairs\n";
}
```
Output:
```
mask 0 (0 items):
mask 1 (1 items): 4
mask 2 (1 items): 6
mask 3 (2 items): 4 6
mask 4 (1 items): 9
mask 5 (2 items): 4 9
mask 6 (2 items): 6 9
mask 7 (3 items): 4 6 9
submasks of 6: 6 4 2 and 0
n = 3: 27 (mask, submask) pairs
```
Complexity: O(2^n · n) time and the same for the stored output.

### P5: N-Queens (LC 51)
[LC 51](https://leetcode.com/problems/n-queens/), in our words: place n queens on an n × n chessboard so that no two share a row, a column or a diagonal. In our version, n ≤ 9; we count the solutions and draw one board.

- Step 1 Scale: one queen per row, all in different columns, gives at most 9! = 362 880 complete placements. Early rejection leaves far fewer.
- Step 2 Given: only n, and it is very small.
- Step 3 Contradiction: the repeated question is "is this square attacked?". Checking all earlier queens costs O(n). Three bitmasks answer it in O(1).
- **Step 4 Structure: "place step by step, every step restricts the next" → backtracking, one row at a time.**
- Step 5 Check: n = 2 and n = 3 have no solution; never copy the board in each call.

The masks describe the **current row**: bit c is 1 if column c is attacked. When we go down one row, an attack along one diagonal moves to the next smaller column (`>> 1`), and along the other one to the next larger column (`<< 1`).

```cpp
// P5: LC 51, queens row by row with three bitmasks
#include <iostream>
#include <string>
#include <vector>

struct Queens {
    int n;
    int solutions = 0;
    std::vector<int> path;                                 // path[r] = column of the queen in row r
    std::vector<int> first;                                // the first complete board

    // cols, left, right: columns of this row attacked straight down and along the two diagonals
    void place(unsigned cols, unsigned left, unsigned right) {
        if (static_cast<int>(path.size()) == n) {
            if (++solutions == 1) first = path;
            return;
        }
        for (int c = 0; c < n; ++c) {
            const unsigned bit = 1u << c;
            if ((cols | left | right) & bit) continue;     // reject: this square is attacked
            path.push_back(c);                             // choose
            place(cols | bit, (left | bit) >> 1, (right | bit) << 1);
            path.pop_back();                               // undo; the masks were passed by value
        }
    }
};

int main() {
    for (int n : {1, 2, 4, 6, 8}) {
        Queens q{n};
        q.place(0, 0, 0);
        std::cout << "n = " << n << ": " << q.solutions << " solutions\n";
        if (n != 6) continue;
        for (int c : q.first) {                            // draw one board
            std::string row(n, '.');
            row[c] = 'Q';
            std::cout << "  " << row << '\n';
        }
    }
}
```
Output:
```
n = 1: 1 solutions
n = 2: 0 solutions
n = 4: 2 solutions
n = 6: 4 solutions
  .Q....
  ...Q..
  .....Q
  Q.....
  ..Q...
  ....Q.
n = 8: 92 solutions
```
The path needs an undo, because all calls share it. The masks are passed by value: each call has its own copy, so the old values are still there after the call returns. Complexity: at most n! complete placements, so O(n! · n) is a safe upper bound.

## Common misconceptions
- **"The recursion restores the path by itself."** No. A shared path keeps every change until you undo it [S017].
- **"Combinations do not need a start index; I can remove duplicates later."** You then build every set k! times. Avoid the duplicates instead [S034].
- **"`s >= 0` is a safe end for the submask loop."** With a signed `s` it never ends [S019].
- **"`1 << i` works for every i, if I store it in a `long long`."** No. The result has the type of the left side, `int`, and only then it is stored [S031].
- **"Backtracking makes an exponential problem fast."** Pruning helps, but a search that never rejects is brute force [S017]. Check the size first.

## Summary
- Count the results first: 2^n subsets, C(n, k) combinations, n! permutations, 2^(n−1) cuts.
- Backtracking = choose, recurse, undo. Reject early, copy only at a leaf.
- Start index → combinations without duplicates. `used[]` or `next_permutation` → permutations. Next cut position → partitions.
- A subset is an integer: `(mask >> i) & 1`; O(2^n · n) for all. Submask loop: `s = (s - 1) & m`, 3^n in total.
- Only a count is asked and n is large? Do not generate. Think of DP.

## Optional practice
Not graded, outside the 60 minutes.

1. Submit on leetcode.com: [LC 77](https://leetcode.com/problems/combinations/), [LC 46](https://leetcode.com/problems/permutations/), [LC 78](https://leetcode.com/problems/subsets/), [LC 51](https://leetcode.com/problems/n-queens/).
2. After the quiz: [LC 131](https://leetcode.com/problems/palindrome-partitioning/).
3. Rewrite P4 as a recursion with "take it / skip it". Compare the order of the subsets.

## Check questions

### L09-Q1
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: Print all combinations of k different numbers from 1..n whose sum is exactly S, in dictionary (lexicographic) order, and then the number of combinations found. In our version, n ≤ 16. Complete `search`; the leaf is already written, and `left` is the part of the sum that is still missing.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // extend path with numbers start..n until it has k numbers with sum 'left' still to reach
  void search(int n, int k, int start, int left, std::vector<int>& path, int& found) {
      if (static_cast<int>(path.size()) == k) {
          if (left != 0) return;
          ++found;
          for (int x : path) std::cout << x << ' ';
          std::cout << '\n';
          return;
      }
      // your code: choose, recurse, undo; stop early when x is larger than left
  }

  void solve(int n, int k, int sum) {
      std::vector<int> path;
      int found = 0;
      search(n, k, 1, sum, path, found);
      std::cout << "found " << found << '\n';
  }

  int main() {
      solve(9, 3, 15);
      solve(6, 2, 20);
  }
  ```
- expected:
  ```
  1 5 9
  1 6 8
  2 4 9
  2 5 8
  2 6 7
  3 4 8
  3 5 7
  4 5 6
  found 8
  found 0
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  // extend path with numbers start..n until it has k numbers with sum 'left' still to reach
  void search(int n, int k, int start, int left, std::vector<int>& path, int& found) {
      if (static_cast<int>(path.size()) == k) {
          if (left != 0) return;
          ++found;
          for (int x : path) std::cout << x << ' ';
          std::cout << '\n';
          return;
      }
      for (int x = start; x <= n && x <= left; ++x) {
          path.push_back(x);
          search(n, k, x + 1, left - x, path, found);
          path.pop_back();
      }
  }

  void solve(int n, int k, int sum) {
      std::vector<int> path;
      int found = 0;
      search(n, k, 1, sum, path, found);
      std::cout << "found " << found << '\n';
  }

  int main() {
      solve(9, 3, 15);
      solve(6, 2, 20);
  }
  ```
- answer: Backtracking with a start index [S034]: for each x from `start` to n, push x, call `search` with `x + 1` and `left - x`, pop x. Trying x in increasing order gives lexicographic order. The test `x <= left` rejects early, because a larger number would make the sum too big [S017]. There are at most C(n, k) leaves.
- hint: The loop starts at `start`, not at 1. After the recursive call, `path` must look exactly as before.
- grading: 1 = right output, start index and undo, at most C(n, k) leaves (the early stop is welcome, not required); 0.5 = right output but a slower class (for example all orders are generated and filtered), or one small bug; 0 = otherwise.

### L09-Q2
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: A student lists all 2-element combinations of {1, 2, 3} by backtracking with `used[]` flags, but **without** a start index. What goes wrong?
- options: A) The recursion never ends B) The same set appears in several orders, such as 1 2 and 2 1 C) Some sets are missing D) The same number is used twice in one set, such as 1 1
- answer: B
- grading: 1 = B. Without a start index every order of a set is built, so each pair appears 2! = 2 times: six results and not three [S034]. A is wrong: the path stops at two numbers. C is wrong: there are too many results, not too few. D is wrong: the `used[]` flags prevent it.

### L09-Q3
- subtopic: ST13
- type: short
- difficulty: 1
- question: How many different 3-element combinations can you choose from 6 items?
- answer: 20. C(6, 3) = (6 · 5 · 4) / (3 · 2 · 1) = 120 / 6 = 20 [S017].
- accept: 20 | twenty | C(6,3) = 20 | 20 combinations
- grading: 1 = 20; 0 = 120 (that counts the orders too) or any other value.

### L09-Q4
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: You have N weights, N ≤ 16. Put every weight into one of two groups (a group may be empty). Return the smallest possible difference between the sums of the two groups. Complete `smallestDifference` by trying all bitmasks.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // split all weights into two groups; return the smallest possible difference of the two sums
  int smallestDifference(const std::vector<int>& w) {
      const int n = static_cast<int>(w.size());   // n <= 16
      int total = 0;
      for (int x : w) total += x;
      int best = total;                           // everything in one group
      // your code: try every mask; group 1 = items whose bit is 1
      return best;
  }

  int main() {
      std::cout << smallestDifference({8, 7, 6, 5, 4}) << '\n';
      std::cout << smallestDifference({20, 3, 4, 2}) << '\n';
      std::cout << smallestDifference({31, 12, 9, 27, 5, 18, 22, 14, 7, 3, 16, 25, 11, 8, 20, 6}) << '\n';
  }
  ```
- expected:
  ```
  0
  11
  0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // split all weights into two groups; return the smallest possible difference of the two sums
  int smallestDifference(const std::vector<int>& w) {
      const int n = static_cast<int>(w.size());   // n <= 16
      int total = 0;
      for (int x : w) total += x;
      int best = total;                           // everything in one group
      for (unsigned mask = 0; mask < (1u << n); ++mask) {
          int group = 0;
          for (int i = 0; i < n; ++i)
              if ((mask >> i) & 1u) group += w[i];
          best = std::min(best, std::max(group, total - group) - std::min(group, total - group));
      }
      return best;
  }

  int main() {
      std::cout << smallestDifference({8, 7, 6, 5, 4}) << '\n';
      std::cout << smallestDifference({20, 3, 4, 2}) << '\n';
      std::cout << smallestDifference({31, 12, 9, 27, 5, 18, 22, 14, 7, 3, 16, 25, 11, 8, 20, 6}) << '\n';
  }
  ```
- answer: Each mask is one way to fill group 1; the rest is group 2 with the sum total − group. Try all 2^N masks and add the chosen weights: O(2^N · N) [S019]. For N = 16 this is about 10^6 steps. In the second test the best split is 20 against 3 + 4 + 2 = 9, so the difference is 11.
- hint: Item i is in group 1 if `(mask >> i) & 1u` is 1. You do not need to add up the second group.
- grading: 1 = right output in O(2^N · N) or better; 0.5 = right output but a slower class, or one small bug such as a missing mask; 0 = otherwise, for example a greedy split.

### L09-Q5
- subtopic: ST14
- type: short
- difficulty: 1
- question: The items a, b, c, d, e belong to the bits 0, 1, 2, 3, 4 (a = bit 0). Which items are in the subset with mask 22? Write the letters in alphabetical order, separated by spaces.
- answer: b c e. 22 = 16 + 4 + 2 = 10110 in binary, so the bits 1, 2 and 4 are set [S019].
- accept: b c e | b, c, e | b,c,e | bce | {b, c, e} | {b,c,e}
- grading: 1 = b, c, e; 0.5 = a c d (the bits were read from the left side); 0 = otherwise.

### L09-Q6
- subtopic: ST14
- type: explain
- difficulty: 2
- question: You can list subsets with a loop over bitmasks or with recursion. When is each one better? And why is the expression `1 << i` dangerous when i can be large? How do you fix it?
- answer: Masks are better when n is small (about 20 or less) and every subset must be visited: the code is short, needs no undo, and a subset is one integer that can be stored or used as an index [S019]. Recursion is better when a half-built subset can be rejected early, because a pruned branch removes many subsets at once [S017]; a plain mask loop visits all 2^n anyway. The literal `1` in `1 << i` is an `int`, usually 32 bits. For i = 31 the result is negative, and for i = 32 or more the shift is undefined, even if the result is stored in a `long long` [S031]. Fix: `1LL << i`, with i smaller than the width of `long long` [S019].
- grading: 1 = masks for small n and all subsets + recursion for early rejection + shift problem with `1LL` as the fix; 0.5 = two of the three parts; 0 = otherwise.
