---
id: L07
title: "Recursion, backtracking & dynamic programming"
subtopics: [ST10, ST11, ST02]
minutes: 60
prerequisites: [L01, L05]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> Every worked problem below goes through all six steps.

## Objectives
By the end you can:
- **recognise** recursive structure, **write** choose → recurse → undo backtracking, and **derive** O(branches^depth) time and O(depth) stack space;
- **generate** subsets and distinct permutations (including `std::next_permutation` on sorted input);
- **turn** overlapping recursion into memoization and then bottom-up tabulation, and **reduce** its space;
- **define** state, recurrence, base cases and fill order for a 2-D DP (edit distance, LCS) and **explain** why O(nW) knapsack is pseudo-polynomial.

## Theory

### Recursion and backtracking
Phrases like "compute the nth…", "list the first n…" or "compute all…" hint at recursion; CTCI's experience is that this instinct is right about half the time, so use it but stay open [S017]. Three ways to build a solution from subproblems [S017]:
- **bottom-up** — solve the simplest case, then extend from 1 element to 2 to 3…; this is CTCI's *base case & build* technique [S005];
- **top-down** — split case n into subproblems (watch for overlap between them);
- **half-and-half** — split the data in two (binary search, merge sort).

**Backtracking** is a depth-first search over choices: *choose* (modify shared state), *recurse*, then *undo* the change so the next branch starts clean — or copy the state per call [S017]. Forgetting the undo is one of the classic bugs [S017].

Cost [S004]: a recursion that makes b calls per level to depth d has a call tree of about b^d nodes — **O(branches^depth)**, so two calls on n−1 is O(2^n), not O(n²). Its *space* is only the deepest root-to-leaf path, O(depth), because only one path is on the stack at a time [S004]. Output-bound problems inherit the output size: all subsets O(n·2^n) [S017], all permutations at most n·n! calls with O(n) work each, O(n²·n!) as an upper bound [S004].

Depth is a C++ concern: recursion n levels deep costs at least O(n) stack, and C++ does not guarantee tail-call elimination; a deep recursion can overflow the stack, while an iterative (bottom-up) version cannot [S017, S004].

`std::next_permutation(first, last)` rearranges a range into the lexicographically next permutation and returns `true`; on the last one (descending order) it wraps to the ascending order and returns `false` [S046]. To enumerate **all** permutations, sort first and loop `do { … } while (std::next_permutation(…));`; started on unsorted input it only visits the permutations *after* it. With repeated elements each **distinct** arrangement appears once [S046].

▶ Check: L07-Q1, L07-Q2

### From recursion to DP
CTCI's one-line definition: dynamic programming is "mostly just a matter of taking a recursive algorithm and finding the overlapping subproblems (that is, the repeated calls)" [S017]. The workflow [S017]:
1. write the plain recursion and **draw its call tree**;
2. if the same calls recur (overlapping subproblems), **cache** results by argument — *memoization* (top-down);
3. optionally fill the same table **bottom-up** from the base cases — *tabulation*;
4. if each entry depends only on the last few, keep only those — **space reduction**.

Fibonacci is the textbook progression: plain recursion O(2^n) (tighter ≈ O(1.6^n)) → memoized O(n), because the tree collapses to a spine of about 2n calls → bottom-up O(n) time, O(n) space → two rolling variables, O(1) space [S017, S004].

Terminology note: CTCI calls both memoization and tabulation "DP"; many textbooks reserve "dynamic programming" for the bottom-up form [S017]. They are two implementations of one idea, not two algorithms.

C++ notes [S017]: use `std::vector<long long>` for a dense memo and `std::unordered_map` for sparse or compound keys; counts overflow quickly (CTCI's stair-counting problem overflows `int` at about n = 37), so use `long long` / `std::uint64_t` or modular arithmetic; keep the cache read and the cache write on the same key so they cannot drift apart.

▶ Check: L07-Q3

### 2-D DP recipe
For two-sequence and capacity problems, write the DP down in six parts [S036]: **state** (what `dp[i][j]` means) → **recurrence** → **base cases** → **fill order** (every cell's dependencies first) → **space reduction** → **traceback** (walk back through the table to rebuild an optimal solution).

- **Edit (Levenshtein) distance** — the minimum number of single-character inserts, deletes and substitutions turning `a` into `b`. `d[i][j]` = distance between the first i characters of a and the first j of b; `d[i][0] = i`, `d[0][j] = j`; `d[i][j] = min(d[i−1][j] + 1, d[i][j−1] + 1, d[i−1][j−1] + (a[i−1] ≠ b[j−1]))`. This is the Wagner–Fischer table: Θ(m·n) time and space, or Θ(min(m, n)) space with **two rows — but then the edit script can no longer be traced back** [S036].
- **Longest common subsequence** — a subsequence keeps order but need **not be contiguous** (a substring must be) [S036]. `L[i][j] = L[i−1][j−1] + 1` if the last symbols match, else `max(L[i−1][j], L[i][j−1])`; O(m·n); traceback goes diagonally on a match, otherwise toward the larger neighbour [S036].
- **0/1 knapsack** — `m[i][w] = m[i−1][w]` if item i is heavier than w, else `max(m[i−1][w], m[i−1][w − w_i] + v_i)`; `m[0][w] = 0`. O(n·W) looks polynomial but is **pseudo-polynomial**: W is written with about log W bits, so the running time is exponential in the input's bit length (the decision problem stays weakly NP-complete) [S036]. Memory O(W) with two rows [S036]. *Our derivation (not tested):* a single array works too if w is iterated **downward** for 0/1 items, so each item is used at most once:
  ```cpp
  // fragment — our derivation from [S036]: 1-D 0/1 knapsack
  for (std::size_t i = 0; i < weight.size(); ++i)
      for (int w = capacity; w >= weight[i]; --w)          // descending!
          best[w] = std::max(best[w], best[w - weight[i]] + value[i]);
  ```
- **Weighted interval scheduling** is a 1-D DP over input sorted by finish time: best(i) = max(best(i−1), w_i + best(p(i))), where p(i) is the last interval compatible with i; the greedy that works for the unweighted version fails here [S035].

▶ Check: L07-Q4

## Worked examples

### Worked problem 1 — All subsets and distinct permutations

**Step 1 — Understand.** (a) Input: a list of distinct integers; output: every subset. (b) Input: a string that may contain repeated letters; output: every **distinct** rearrangement. Clarifying questions: does the output order matter? (we fix one — exclude-first for subsets, lexicographic for permutations); is the empty subset included? (yes); can n be 0? [S005]

**Step 2 — Examples.** `{1, 2, 3}` → 2³ = 8 subsets. `"aab"` → 3!/2! = 3 distinct permutations: aab, aba, baa (not 6 — duplicates must not appear). Edge inputs: the empty set (one subset, `[]`), a string of identical letters (one permutation).

**Step 3 — Break down & design.** *Brute force:* for subsets, enumerate all 2^n bit masks and map set bits to elements [S017]; for permutations, generate all n! orders and remove duplicates with a set — wasteful when many letters repeat [S017]. *Optimize (base case & build):* the subsets of {1..n} are the subsets of {2..n}, each with and without 1 [S005, S017] — a binary choice per element, implemented as backtracking: exclude, recurse; include (push), recurse; undo (pop). For distinct permutations, `std::next_permutation` on **sorted** input steps through each distinct arrangement once [S046]. *BCR:* the output itself has 2^n subsets of up to n elements, so O(n·2^n) can't be beaten. *Walk through:* one shared `current` vector; the undo keeps it correct for the sibling branch.

**Step 4 — Analyze.** Subsets: 2^n leaves, O(n) copy at each → O(n·2^n) time, O(n) recursion depth plus the output [S017, S004]. Permutations: at most n! strings, O(n) per step → O(n·n!) time, O(n) extra space [S004, S046]; brute force with deduplication also costs O(n·n!) time but O(n·n!) memory for the set.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <string>
#include <vector>

// Backtracking: choose -> recurse -> undo. Exclude-first order.
void subsets(const std::vector<int>& items, std::size_t i, std::vector<int>& current,
             std::vector<std::vector<int>>& out) {
    if (i == items.size()) {                 // base case: every element decided
        out.push_back(current);
        return;
    }
    subsets(items, i + 1, current, out);     // exclude items[i]
    current.push_back(items[i]);             // choose
    subsets(items, i + 1, current, out);     // recurse
    current.pop_back();                      // undo
}

std::vector<std::string> distinct_permutations(std::string s) {
    std::vector<std::string> out;
    std::sort(s.begin(), s.end());           // must start from the smallest arrangement
    do {
        out.push_back(s);
    } while (std::next_permutation(s.begin(), s.end()));
    return out;
}

int main() {
    const std::vector<int> items{1, 2, 3};
    std::vector<std::vector<int>> all;
    std::vector<int> current;
    subsets(items, 0, current, all);
    std::cout << "subsets:";
    for (const auto& s : all) {
        std::cout << " [";
        for (std::size_t k = 0; k < s.size(); ++k) std::cout << (k ? " " : "") << s[k];
        std::cout << ']';
    }
    std::cout << '\n';

    std::cout << "perms:";
    for (const auto& p : distinct_permutations("aab")) std::cout << ' ' << p;
    std::cout << '\n';
}
```

**Step 6 — Test.** *Conceptual:* each level decides exactly one element; `pop_back` mirrors `push_back`. *Weird-looking code:* `(k ? " " : "")` — separator only between elements. *Hot spots:* the base case `i == items.size()` (a `size_t` comparison, no signed/unsigned mix); the `sort` before `next_permutation` — without it, starting from `"aba"` would print only `aba baa` [S046]. *Small/special cases:* empty input gives one `[]`. Output:
```
subsets: [] [3] [2] [2 3] [1] [1 3] [1 2] [1 2 3]
perms: aab aba baa
```

### Worked problem 2 — Fewest coins

**Step 1 — Understand.** Input: coin denominations (unlimited supply of each) and an amount. Output: the minimum number of coins summing exactly to the amount, or −1 if impossible. Clarifying questions: are denominations positive and distinct? Is a coin of 1 guaranteed? (no — so −1 is possible); amount 0? (answer 0); size limits (amount ≤ 10⁴, ≤ 20 coin types) [S005].

**Step 2 — Examples.** Coins `{1, 4, 6}`, amount 8: by hand, 4 + 4 = 2 coins. Edge inputs for step 6: amount 0 → 0; coins `{5, 10}`, amount 3 → −1.

**Step 3 — Break down & design.** *Solve it incorrectly, then fix* [S005]: greedy — always take the largest coin that fits — gives 6 + 1 + 1 = **3 coins**, but 4 + 4 = 2 is better, so greedy is wrong for arbitrary coin sets (our counterexample). *Brute force:* recursion `best(a) = 1 + min over coins c ≤ a of best(a − c)`, which re-solves the same amounts again and again — exponential, about O(k^(a/c_min)) for k coin types. *Optimize:* the subproblems overlap (best(4) is needed from best(8) via 4 and via 1+…), so cache them — memoization — then fill the table bottom-up from 0 [S017]:
```cpp
// fragment: memoized form (top-down DP); memo[a] == -2 means "not computed yet"
int best_memo(int a, const std::vector<int>& coins, std::vector<int>& memo) {
    if (a == 0) return 0;
    if (memo[a] != -2) return memo[a];
    int result = -1;
    for (int c : coins) {
        if (c > a) continue;
        int sub = best_memo(a - c, coins, memo);
        if (sub >= 0 && (result < 0 || sub + 1 < result)) result = sub + 1;
    }
    return memo[a] = result;                 // same key for read and write [S017]
}
```
*BCR:* every amount 0..a may matter and each can be reached from any coin, so O(a·k) is a natural target. *Walk through:* `best[0] = 0`, all others "impossible"; for each amount, try every coin.

**Step 4 — Analyze.** a = amount, k = number of coin types. Brute force exponential in a; memo and bottom-up O(a·k) time, O(a) space; the memo version also uses O(a) stack depth (a coin of 1 recurses a levels), which the bottom-up loop avoids [S017].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <limits>
#include <vector>

int greedy_coins(std::vector<int> coins, int amount) {     // WRONG in general — shown for contrast
    std::sort(coins.begin(), coins.end(), std::greater<int>());
    int count = 0;
    for (int c : coins) {
        count += amount / c;
        amount %= c;
    }
    return amount == 0 ? count : -1;
}

int fewest_coins(const std::vector<int>& coins, int amount) {
    if (amount == 0) return 0;                              // edge case first
    constexpr int IMPOSSIBLE = std::numeric_limits<int>::max();
    std::vector<int> best(static_cast<std::size_t>(amount) + 1, IMPOSSIBLE);
    best[0] = 0;
    for (int a = 1; a <= amount; ++a)
        for (int c : coins)
            if (c <= a && best[a - c] != IMPOSSIBLE)
                best[a] = std::min(best[a], best[a - c] + 1);
    return best[amount] == IMPOSSIBLE ? -1 : best[amount];
}

int main() {
    const std::vector<int> coins{1, 4, 6};
    std::cout << "greedy: " << greedy_coins(coins, 8) << '\n';
    std::cout << "dp: " << fewest_coins(coins, 8) << '\n';
    std::cout << "amount 0: " << fewest_coins(coins, 0) << '\n';
    std::cout << "impossible: " << fewest_coins({5, 10}, 3) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* `best[a]` only reads smaller amounts, which are already final. *Weird-looking code:* `best[a - c] != IMPOSSIBLE` before `+ 1` — prevents `INT_MAX + 1` overflow (UB). *Hot spots:* the table size `amount + 1` (CTCI's "n vs n+1" off-by-one [S017]); `c <= a` before indexing. *Small/special cases:* amount 0 and the impossible case. Output:
```
greedy: 3
dp: 2
amount 0: 0
impossible: -1
```

### Worked problem 3 — Edit distance and LCS

**Step 1 — Understand.** Input: two strings a (length m) and b (length n). Output: (i) the edit distance with unit-cost insert/delete/substitute; (ii) the length of the longest common subsequence and one such subsequence. Clarifying questions: case-sensitive? (yes); costs all 1? (yes); if several LCSs exist, which one? (any — our test pair has a unique one, so the output is deterministic) [S036].

**Step 2 — Examples.** `monday` → `money`: substitute d→e, delete a → **2** edits. LCS: `m o n y` (length 4) — `e` does not occur in `monday`, so no other length-4 subsequence exists. Edge inputs: one empty string (distance = the other's length, LCS empty), identical strings (0, full string).

**Step 3 — Break down & design.** *Brute force:* recursion comparing the last characters with three choices (insert, delete, substitute) — O(3^(m+n)) calls. *Optimize:* the calls are fully determined by the pair of prefix lengths (i, j), so there are only (m+1)(n+1) distinct subproblems — tabulate them with the 2-D recipe [S036, S017]. *BCR:* reading both strings is O(m + n); the table approach is O(m·n), the standard result for this problem [S036]. *Walk through:* row 0 and column 0 are the base cases; fill row by row, left to right; traceback for LCS from (m, n). Space reduction: edit distance needs only the previous row — but then no traceback [S036].

**Step 4 — Analyze.** Brute force O(3^(m+n)) time, O(m+n) stack. Table: O(m·n) time and space; two rows: O(m·n) time, O(n) space [S036]. LCS traceback adds O(m + n).

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <numeric>
#include <string>
#include <string_view>
#include <vector>

using Table = std::vector<std::vector<int>>;

int edit_distance(std::string_view a, std::string_view b) {
    const std::size_t m = a.size(), n = b.size();
    Table d(m + 1, std::vector<int>(n + 1));
    for (std::size_t i = 0; i <= m; ++i) d[i][0] = static_cast<int>(i);   // delete all
    for (std::size_t j = 0; j <= n; ++j) d[0][j] = static_cast<int>(j);   // insert all
    for (std::size_t i = 1; i <= m; ++i)
        for (std::size_t j = 1; j <= n; ++j) {
            const int sub = d[i - 1][j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1);
            d[i][j] = std::min({d[i - 1][j] + 1, d[i][j - 1] + 1, sub});
        }
    return d[m][n];
}

int edit_distance_two_rows(std::string_view a, std::string_view b) {
    const std::size_t n = b.size();
    std::vector<int> prev(n + 1), cur(n + 1);
    std::iota(prev.begin(), prev.end(), 0);                // row 0
    for (std::size_t i = 1; i <= a.size(); ++i) {
        cur[0] = static_cast<int>(i);
        for (std::size_t j = 1; j <= n; ++j) {
            const int sub = prev[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1);
            cur[j] = std::min({prev[j] + 1, cur[j - 1] + 1, sub});
        }
        std::swap(prev, cur);
    }
    return prev[n];                                        // no table left to trace back
}

std::string lcs(std::string_view a, std::string_view b) {
    const std::size_t m = a.size(), n = b.size();
    Table L(m + 1, std::vector<int>(n + 1, 0));            // row/column 0: empty prefix
    for (std::size_t i = 1; i <= m; ++i)
        for (std::size_t j = 1; j <= n; ++j)
            L[i][j] = (a[i - 1] == b[j - 1]) ? L[i - 1][j - 1] + 1
                                             : std::max(L[i - 1][j], L[i][j - 1]);
    std::string out;                                       // traceback from (m, n)
    for (std::size_t i = m, j = n; i > 0 && j > 0;) {
        if (a[i - 1] == b[j - 1]) { out.push_back(a[i - 1]); --i; --j; }
        else if (L[i - 1][j] >= L[i][j - 1]) --i;
        else --j;
    }
    std::reverse(out.begin(), out.end());
    return out;
}

int main() {
    std::cout << "edit distance: " << edit_distance("monday", "money") << '\n';
    const std::string common = lcs("monday", "money");
    std::cout << "lcs: " << common << " (" << common.size() << ")\n";
    std::cout << "two-row edit distance: " << edit_distance_two_rows("monday", "money") << '\n';
}
```

**Step 6 — Test.** *Conceptual:* every cell reads only its up, left and up-left neighbours, which the row-major order has already filled. *Weird-looking code:* `a[i - 1]` — table index i means "first i characters", so the character is at i − 1. *Hot spots:* the traceback loop decrements `size_t` counters but stops at `i > 0 && j > 0`, so it never underflows (the `for (size_t i = n - 1; i >= 0; --i)` trap [S005]); `std::swap(prev, cur)` swaps buffers in O(1). *Small/special:* the two-row version must agree with the full table. Output:
```
edit distance: 2
lcs: mony (4)
two-row edit distance: 2
```
Refactor note: the two edit-distance functions share their inner cell formula — a tiny `cell(up, left, diag, same)` helper would remove the duplication [S001].

## Common misconceptions
- **"Naive recursive Fibonacci is O(n²)."** Two branches, depth n → O(2^n); draw the tree [S004, S017].
- **"Memoization and DP are different algorithms."** Top-down and bottom-up implementations of the same idea; CTCI calls both DP [S017].
- **"Greedy coin change is always optimal."** Coins {1, 4, 6}, amount 8: greedy 3, optimal 2 (our counterexample; "solve it incorrectly, then fix" [S005]).
- **"O(nW) knapsack is polynomial."** It is pseudo-polynomial — polynomial in the value W, exponential in its bit length [S036].
- **"A subsequence is the same as a substring."** Subsequence elements need not be adjacent [S036].
- **"The two-row table still gives the edit script."** Two rows keep only the distance; the script needs the full table (or Hirschberg) [S036].
- **"`next_permutation` on unsorted input lists all permutations."** It only visits those after the start; sort first [S046].
- **"Deep recursion is free in C++."** Each level costs stack; large depth overflows — prefer bottom-up [S017].

## Summary
- Recursion: base case & build / top-down / half-and-half; backtracking = choose → recurse → undo [S017, S005].
- Cost: O(branches^depth) time, O(depth) stack; subsets O(n·2^n), permutations ≤ O(n²·n!) [S004, S017].
- DP = recursion + caching of overlapping subproblems; memo → tabulation → rolling variables; watch overflow (`long long`) [S017].
- 2-D recipe: state → recurrence → base → order → space → traceback; edit distance and LCS are O(m·n); two rows lose the traceback [S036].
- `next_permutation` on sorted input gives each distinct arrangement once; O(nW) knapsack is pseudo-polynomial [S046, S036].

## Practice problems
- **(a) Climbing stairs.** Count the ways to climb n = 40 stairs taking 1, 2 or 3 steps at a time. *Hint:* 1-D DP with three rolling `long long` variables (the count overflows `int`).
- **(b) Balanced brackets.** Print every string of n pairs of balanced brackets. *Hint:* backtracking with counts of open and close brackets still allowed; add `)` only when more `(` are open.
- **(c) Paths around obstacles (d3).** Count the right/down lattice paths from the top-left to the bottom-right of a grid with blocked cells. *Hint:* 2-D DP: paths(r, c) = paths(r−1, c) + paths(r, c−1), 0 on blocked cells.

## Check questions

### L07-Q1
- subtopic: ST10
- type: true-false
- difficulty: 1
- question: `std::string s = "bca"; do { std::cout << s << ' '; } while (std::next_permutation(s.begin(), s.end()));` prints all 6 permutations of `a`, `b`, `c`.
- answer: False
- grading: 1 = False. Starting from unsorted input it only visits the permutations lexicographically after "bca": it prints `bca cab cba`, then wraps `s` to "abc" and returns false. Sort first to get all of them [S046].

### L07-Q2
- subtopic: ST02
- type: short
- difficulty: 2
- question: What is the time complexity of `f(n)` (state it in Big O of n)? What is its space complexity?
  ```cpp
  long long f(int n) {
      if (n <= 0) return 1;
      return f(n - 1) + f(n - 1) + f(n - 1);
  }
  ```
- accept: O(3^n) | O(3^N) | 3^n | O(3ⁿ)
- answer: O(3^n) time — three branches per call, depth n, O(branches^depth); space O(n), because only one root-to-leaf path of the call tree is on the stack at a time [S004].
- grading: 1 = O(3^n) (space O(n) when teacher-graded); 0.5 = O(2^n)-style "exponential" without the base 3 (exponent bases matter [S004]); 0 = O(n), O(n²) or O(n³).

### L07-Q3
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: When does adding a cache (memoization) to a recursive function lower its time complexity?
- options: A) Whenever the function is recursive B) When the same calls with the same arguments recur in different branches (overlapping subproblems) C) Only when the recursion is deeper than the stack allows D) Whenever the function has more than one parameter
- answer: B
- grading: 1 = B. DP pays off exactly when subproblems overlap; otherwise each call is new and the cache only costs memory [S017]. C confuses time with stack depth.

### L07-Q4
- subtopic: ST11
- type: short
- difficulty: 2
- question: Fill the Wagner–Fischer table (or reason directly): what is the edit distance (unit-cost insert, delete, substitute) between `flaw` and `lawn`?
- accept: 2
- answer: 2 — delete the leading `f`, then insert `n` at the end. 1 is impossible because the strings differ in more than one position under any single operation [S036].
- grading: 1 = 2; 0 = 4 (substituting all four positions), 3, or 1.

### L07-Q5
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: Write a backtracking function that prints every string of `n` pairs of balanced brackets, building left to right: add `(` while some remain; add `)` only if it would not close more brackets than are open. Try `(` before `)` so the order is fixed. Print all strings for n = 3 on one line, then the count. No duplicates may be generated (no "generate then deduplicate").
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  void brackets(int open_left, int close_left, std::string& current, std::vector<std::string>& out) {
      // your code: choose -> recurse -> undo
  }

  int main() {
      const int n = 3;
      std::string current;
      std::vector<std::string> out;
      brackets(n, n, current, out);
      for (const auto& s : out) std::cout << s << ' ';
      std::cout << '\n' << "count: " << out.size() << '\n';
  }
  ```
- expected:
  ```
  ((())) (()()) (())() ()(()) ()()()
  count: 5
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  void brackets(int open_left, int close_left, std::string& current, std::vector<std::string>& out) {
      if (open_left == 0 && close_left == 0) {       // base case: string complete
          out.push_back(current);
          return;
      }
      if (open_left > 0) {
          current.push_back('(');                    // choose
          brackets(open_left - 1, close_left, current, out);
          current.pop_back();                        // undo
      }
      if (close_left > open_left) {                  // more ')' left than '(' => one is open
          current.push_back(')');
          brackets(open_left, close_left - 1, current, out);
          current.pop_back();
      }
  }

  int main() {
      const int n = 3;
      std::string current;
      std::vector<std::string> out;
      brackets(n, n, current, out);
      for (const auto& s : out) std::cout << s << ' ';
      std::cout << '\n' << "count: " << out.size() << '\n';
  }
  ```
- answer: Track how many `(` and `)` are still available; `)` is legal only when more `)` than `(` remain, i.e. some bracket is open. Every generated string is valid and unique by construction, unlike the "insert a pair into every position" approach, which produces duplicates [S017]. Shared `current` string with push → recurse → pop (undo) [S017].
- grading: 1 = correct output, constructs only valid strings, undo or copy-per-call handled correctly; 0.5 = correct output but generates all 2^(2n) strings and filters, or deduplicates with a set; 0 = wrong output or doesn't compile.

### L07-Q6
- subtopic: ST11
- type: exercise
- difficulty: 3
- language: cpp
- question: Count the monotone (right/down only) lattice paths from the top-left cell to the bottom-right cell of a grid where `#` cells are blocked. Use a 2-D DP (state, recurrence, base cases, fill order) in O(r·c) time; return 0 if the start or end is blocked. Use `long long` counts. The program prints the count for the given 4 × 5 grid and for a grid whose start is blocked.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <vector>

  long long count_paths(const std::vector<std::string>& grid) {
      // your code
      return 0;
  }

  int main() {
      const std::vector<std::string> grid{
          ".....",
          ".#...",
          "...#.",
          "#...."};
      std::cout << "paths: " << count_paths(grid) << '\n';
      std::cout << "blocked start: " << count_paths({"#..", "..."}) << '\n';
  }
  ```
- expected:
  ```
  paths: 6
  blocked start: 0
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  long long count_paths(const std::vector<std::string>& grid) {
      if (grid.empty() || grid[0].empty()) return 0;
      const std::size_t rows = grid.size(), cols = grid[0].size();
      if (grid[0][0] == '#' || grid[rows - 1][cols - 1] == '#') return 0;
      // ways[r][c] = number of paths from (0,0) to (r,c)
      std::vector<std::vector<long long>> ways(rows, std::vector<long long>(cols, 0));
      for (std::size_t r = 0; r < rows; ++r)
          for (std::size_t c = 0; c < cols; ++c) {
              if (grid[r][c] == '#') continue;             // blocked: stays 0
              if (r == 0 && c == 0) { ways[r][c] = 1; continue; }   // base case
              const long long from_up = r > 0 ? ways[r - 1][c] : 0;
              const long long from_left = c > 0 ? ways[r][c - 1] : 0;
              ways[r][c] = from_up + from_left;
          }
      return ways[rows - 1][cols - 1];
  }

  int main() {
      const std::vector<std::string> grid{
          ".....",
          ".#...",
          "...#.",
          "#...."};
      std::cout << "paths: " << count_paths(grid) << '\n';
      std::cout << "blocked start: " << count_paths({"#..", "..."}) << '\n';
  }
  ```
- answer: State `ways[r][c]` = number of paths from the start to (r, c); recurrence `ways[r][c] = ways[r−1][c] + ways[r][c−1]` (missing neighbours count 0), 0 on blocked cells; base `ways[0][0] = 1`; fill row by row so up and left are ready [S036, S017]. O(r·c) time and space (one row suffices for O(c) space). Plain recursion would be O(2^(r+c)) [S017].
- grading: 1 = correct output, O(r·c) table (or rolling row), blocked start/end handled; 0.5 = correct output via plain recursion without memo (exponential); 0 = wrong output, out-of-bounds access, or doesn't compile.

### L07-Q7
- subtopic: ST10
- type: explain
- difficulty: 2
- question: A student's permutation generator uses a shared `std::vector<bool> used` and a shared `std::string current`. For each index i with `!used[i]` it sets `used[i] = true`, appends `s[i]`, recurses, then pops `current` — but never resets `used[i]`. For input `"abc"` it prints only `abc`. Explain what goes wrong in terms of the choose → recurse → undo pattern, and give the fix.
- answer: Backtracking must undo **every** change to shared state before trying the next choice [S017]. The pop restores `current`, but `used[i]` stays true, so after the first full path all three letters are marked used and every later branch finds nothing to choose — only `abc` is ever completed. Fix: set `used[i] = false` right after the recursive call (mirror of the choose step), or pass copies of the state per call [S017].
- grading: 1 = identifies the missing undo of `used[i]`, explains why later branches die, gives the fix; 0.5 = names the missing reset without explaining the effect; 0 = blames something else (e.g. recursion depth).
