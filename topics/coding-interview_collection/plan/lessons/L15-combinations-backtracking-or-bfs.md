---
id: L15
title: "Combinations: backtracking or BFS?"
subtopics: [ST22]
minutes: 60
prerequisites: [L07, L11]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **recognise** the "all arrangements" signal and **use** n to confirm that enumeration is feasible;
- **write** backtracking with reject / accept / undo and **skip** duplicates at the same depth;
- **choose** BFS over states when the question asks for the fewest steps, and DFS backtracking when all solutions are needed;
- **recognise** when "count the ways" or "best value" should become DP instead of enumeration.

## Theory

Recap (see L07 *Subsets and permutations*): subsets by include/exclude, permutations by "choose an unused element, recurse, un-choose"; `std::next_permutation` from a sorted start [S017, S046]. This lesson is about **choosing**: principle 3 says "all combinations / permutations / subsets → backtracking (or BFS)" [S059] — and the hard part is knowing which of the two, and when neither.

### The "all" signal and the n hint
The signal is an output that is a **list (or count) of arrangements**: "all subsets", "every way to place", "all orderings", with small n (about 10–20) [S059, S052]. The output itself is huge: 2^n subsets, n! permutations, C(n, k) combinations — times the cost of building or checking each result [S052]. The n table confirms it: n ≤ 10 allows O(n!), n ≤ 20 allows O(2^n · n) [S056]. With n = 20, all subsets are about 2·10^7 steps — fine [S056]. If n is 10^5, "all" cannot be the real question: re-read it.

▶ Check: see L15-Q1 and L15-Q5.

### The skeleton
Backtracking builds a **partial candidate** one choice at a time and abandons it as soon as it cannot be completed [S052]. The general shape [S052]:
```
backtrack(c):
    if reject(c): return          // no extension can be valid → prune the subtree
    if accept(c): output(c)       // c is a complete solution
    for each child of c: backtrack(child)
```
In C++ the "child" is usually *choose → recurse → undo* on shared state: `cur.push_back(x); go(...); cur.pop_back();`, or `used[i] = true; … used[i] = false;` [S052, S017]. Every change made on the way down must be undone on the way back, or later branches see a corrupted state [S052].

▶ Check: see L15-Q3.

### Pruning and duplicates
The cost of backtracking is (nodes visited) × (work per node); a `reject` that always returns false degrades it to brute force [S052]. So [S052]:
- **prune near the root** — a cut at depth 1 removes a far bigger subtree than a cut at depth n;
- **most-constrained first** — choose the variable with the fewest options first;
- **reject only when certain** — a wrong reject silently loses solutions;
- the children must reach **every** solution **exactly once**.

With repeated input values, "exactly once" needs care: **sort**, then at one depth skip a value equal to the one just tried at the same depth (`i > start && a[i] == a[i−1]`) [S052]. The library alternative for permutations with repeats: `std::next_permutation` from a **sorted** start lists each distinct arrangement once ("ABBA" → 6, not 24) [S046].

▶ Check: see L15-Q2 and L15-Q4.

### Backtracking or BFS?
Both walk the same tree of partial states; they differ in order and memory [S052]:

| | DFS backtracking | BFS over states |
|---|---|---|
| Memory | O(depth) — one path [S052] | a whole level of states [S052, S013] |
| Finds first | some deep solution | the **shallowest** solution [S031] |
| Best for | list / count **all** solutions | **fewest** moves / steps |

"Fewest presses", "minimum number of moves" with equal-cost moves → BFS, where states are vertices and moves are edges; the first time BFS reaches a state it is along a fewest-edge path, and `parent[]` rebuilds it [S031]. Listing all combinations by BFS is legal but stores a whole level at once — exponential memory for no gain [S052].

### Limits
If the question is "**how many** ways" or "the **best** value" and the same sub-states recur, enumeration does exponential work that memoisation avoids: that is DP (L07, L18) [S052, S057]. Our decision test (from S057): a provably safe local choice → greedy; interacting choices with repeated subproblems → DP; must list every solution → backtracking.

## Worked examples

### Worked problem 1 — Combinations hitting a target, each item once, duplicates present

**Step 1 — Understand.** A box of weights `{2, 5, 2, 1, 2}` (values may repeat). List every **distinct** multiset of weights, each physical weight used at most once, that totals exactly 5. Clarifying questions: is `{2, 2, 1}` the same as `{1, 2, 2}` (yes — print sorted)? Are values positive (yes — lets us prune)? Up to how many items (≤ 20)? The phrase "distinct" is the detail that matters: three physical 2s must not produce three copies of `1 2 2` [S005].

**Step 2 — Examples.** Sorted: 1 2 2 2 5. Distinct answers: `1 2 2` and `5`. If we pick by *position* instead, `1 2 2` can be formed from 3 pairs of the three 2s → 3 + 1 = 4 results. Edge inputs: target 0 (one empty answer), no solution, all items equal.

**Step 3 — Break down & design.**
- *Signals:* "list every … combination", n ≤ 20 → enumeration is feasible (2^20 ≈ 10^6) [S056]; repeated values + "distinct" → duplicate skipping.
- *Candidates:* (a) P3 **DFS backtracking** on the sorted items with a duplicate skip at each depth; (b) generate all 2^n subsets by position, then deduplicate with a set of sorted vectors [S059, S017].
- *Rejected:* (b) — it builds every positional copy first and needs memory for all results to deduplicate; with many repeats it does far more work than (a) [S052]. BFS is rejected too: we need all answers, not the shallowest [S052].
- *BCR:* the output size (we must print every answer).
- *Outline:* sort; `go(start, remaining)`: if remaining = 0 → output; for i from start: skip `a[i] == a[i−1]` when `i > start`; break if `a[i] > remaining` (sorted + positive ⇒ prune); choose, recurse with i + 1, undo.

**Step 4 — Analyze.** n items: O(2^n · n) worst-case time (each subset node, copying an answer costs O(n)), O(n) recursion depth plus the output. Pruning by `break` and the duplicate skip cut most of the tree in practice [S052].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <vector>

void go(const std::vector<int>& a, std::size_t start, int remaining, bool skip_dups,
        std::vector<int>& cur, std::vector<std::vector<int>>& out) {
    if (remaining == 0) { out.push_back(cur); return; }           // accept
    for (std::size_t i = start; i < a.size(); ++i) {
        if (skip_dups && i > start && a[i] == a[i - 1]) continue;  // same value, same depth
        if (a[i] > remaining) break;                               // reject: sorted, positive
        cur.push_back(a[i]);                                       // choose
        go(a, i + 1, remaining - a[i], skip_dups, cur, out);
        cur.pop_back();                                            // undo
    }
}

std::vector<std::vector<int>> combos(std::vector<int> items, int target, bool skip_dups) {
    std::ranges::sort(items);
    std::vector<std::vector<int>> out;
    std::vector<int> cur;
    go(items, 0, target, skip_dups, cur, out);
    return out;
}

int main() {
    const std::vector<int> weights{2, 5, 2, 1, 2};
    std::cout << "with duplicate skip:\n";
    for (const auto& c : combos(weights, 5, true)) {
        for (std::size_t i = 0; i < c.size(); ++i) std::cout << (i ? " " : "") << c[i];
        std::cout << '\n';
    }
    std::cout << "without skip: " << combos(weights, 5, false).size() << " results\n";
}
```

**Step 6 — Test.** *Conceptual:* `i > start` (not `i > 0`) skips a repeat only among siblings, so `1 2 2` (two 2s at different depths) is still found. *Weird-looking code:* `break` instead of `continue` — valid only because the items are sorted and positive. *Hot spots:* `cur.pop_back()` must run after every recursive call; `remaining − a[i]` never goes negative thanks to the break. *Small / special cases:* target 0 → one empty answer. Output:
```
with duplicate skip:
1 2 2
5
without skip: 4 results
```

### Worked problem 2 — Fewest button presses

**Step 1 — Understand.** A counter shows 1. Button A doubles it, button B adds 3. Values above 50 are not allowed (the display overflows). What is the fewest number of presses to show 25, and one such sequence? Clarifying questions: is reaching 25 always possible (report −1 otherwise)? Which path if several are equally short (we explore A before B and keep the first discovery)?

**Step 2 — Examples.** By hand, layer by layer: {1} → {2, 4} → {5, 8, 7} → {10, 16, 11, 14} → {20, 13, 32, 19, 22, 28, 17} → 25 is reached from 22 by B. So 5 presses: 1 → 4 → 8 → 11 → 22 → 25. Edge inputs: target = start (0 presses), unreachable target (e.g. a value only reachable via > 50).

**Step 3 — Break down & design.**
- *Signals:* "**fewest** presses", every press costs the same, a small state space (values 1..50) → shortest path in an implicit unweighted graph [S031].
- *Candidates:* (a) P3/P4 **BFS over states** (value = vertex, press = edge) with `parent[]`; (b) P3 **DFS enumeration** of press sequences, keeping the shortest that hits 25 [S059].
- *Rejected:* (b) — the number of sequences grows like 2^depth and DFS has no shortest-first guarantee: it must explore every sequence up to the best depth (or use iterative deepening) [S052, S031]. BFS visits each of the ≤ 50 states once.
- *BCR:* O(states + moves) = O(V) here, since each state has 2 moves.
- *Outline:* queue from 1; `parent[v] = −1` marks unvisited; neighbours in fixed order (×2, then +3), skip > 50; mark on enqueue; stop when 25 is dequeued; walk parents back and reverse.

**Step 4 — Analyze.** With limit L = 50: BFS O(L) time and space; DFS enumeration O(2^d) for answer depth d (without memo of visited states).

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <iostream>
#include <queue>
#include <vector>

constexpr int kLimit = 50;

// Fewest presses from start to target; fills path. -1 if unreachable.
int fewest_presses(int start, int target, std::vector<int>& path) {
    std::vector<int> parent(kLimit + 1, -1);
    std::queue<int> q;
    parent[start] = start;                                  // mark on enqueue
    q.push(start);
    while (!q.empty()) {
        const int v = q.front();
        q.pop();
        if (v == target) {
            for (int x = target; x != start; x = parent[x]) path.push_back(x);
            path.push_back(start);
            std::ranges::reverse(path);
            return static_cast<int>(path.size()) - 1;
        }
        const std::array<int, 2> next{v * 2, v + 3};       // fixed order: A before B
        for (int w : next) {
            if (w > kLimit || parent[w] != -1) continue;
            parent[w] = v;                                  // first discovery wins
            q.push(w);
        }
    }
    return -1;
}

int main() {
    std::vector<int> path;
    std::cout << "presses: " << fewest_presses(1, 25, path) << '\n';
    std::cout << "path:";
    for (int v : path) std::cout << ' ' << v;
    std::cout << '\n';
}
```

**Step 6 — Test.** *Conceptual:* BFS dequeues in layers, so the first time 25 is dequeued its depth is minimal [S031]. *Weird-looking code:* `parent[start] = start` marks the start as visited without a separate array. *Hot spots:* the limit test must come before indexing `parent[w]`; the neighbour order is fixed, which makes the printed path deterministic. *Small / special cases:* `fewest_presses(1, 1, …)` → 0 with path `1`. Output:
```
presses: 5
path: 1 4 8 11 22 25
```

### Worked problem 3 — Arrangements with no neighbouring consecutive numbers

**Step 1 — Understand.** List the orderings of 1..n in which no two adjacent values differ by exactly 1; for larger n only count them. Clarifying questions: n range (≤ 10 for listing)? Order of the list (lexicographic)?

**Step 2 — Examples.** n = 4: 24 orderings; checking by hand, only `2 4 1 3` and `3 1 4 2` qualify. n = 3: none (`1 3 2` has 3–2). Edge inputs: n = 1 (one ordering), n = 2, 3 (zero).

**Step 3 — Break down & design.**
- *Signals:* "all orderings" + a constraint between neighbours, n ≤ 10 → enumeration with n! ≤ 3.6·10^6 is feasible [S056].
- *Candidates:* (a) P3 **backtracking** with a reject at the first bad neighbour; (b) `std::next_permutation` over all n! orderings, then filter [S046].
- *Rejected for large n:* (b) generates every ordering in full before checking; (a) cuts a prefix such as `1 2 …` after two choices, removing (n − 2)! leaves at once [S052]. For n = 4 both are fine; the gap grows with n.
- *BCR:* the number of valid orderings (output size).
- *Outline:* `used[]` flags; place values left to right in increasing order of value (lexicographic output); reject a value v if |last − v| = 1; undo the flag on return.

**Step 4 — Analyze.** O(n! · n) worst-case time, O(n) space; pruning makes the visited tree much smaller than n! in practice [S052].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <cstdlib>
#include <iostream>
#include <vector>

void arrange(int n, std::vector<int>& cur, std::vector<char>& used, bool print, long long& count) {
    if (static_cast<int>(cur.size()) == n) {                       // accept
        ++count;
        if (print) {
            for (std::size_t i = 0; i < cur.size(); ++i) std::cout << (i ? " " : "") << cur[i];
            std::cout << '\n';
        }
        return;
    }
    for (int v = 1; v <= n; ++v) {
        if (used[v]) continue;
        if (!cur.empty() && std::abs(cur.back() - v) == 1) continue;   // reject early
        used[v] = 1;
        cur.push_back(v);
        arrange(n, cur, used, print, count);
        cur.pop_back();                                                // undo both changes
        used[v] = 0;
    }
}

long long solve(int n, bool print) {
    std::vector<int> cur;
    std::vector<char> used(static_cast<std::size_t>(n) + 1, 0);
    long long count = 0;
    arrange(n, cur, used, print, count);
    return count;
}

int main() {
    const long long c4 = solve(4, true);
    std::cout << "count n=4: " << c4 << '\n';
    std::cout << "count n=5: " << solve(5, false) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* trying values in increasing order at every depth produces lexicographic output. *Weird-looking code:* `std::vector<char>` instead of `std::vector<bool>` — plain bytes, no proxy references. *Hot spots:* both `used[v]` and `cur` must be undone; `std::abs` needs `<cstdlib>`. *Small / special cases:* n = 1 → 1; n = 3 → 0. Output:
```
2 4 1 3
3 1 4 2
count n=4: 2
count n=5: 14
```

## Common misconceptions
- **"Backtracking is useless because it is exponential."** With small n and pruning near the root it is often the intended solution [S052, S056].
- **"Forgetting to undo is harmless."** State changed on the way down must be restored on return, or later branches are wrong [S052].
- **"BFS is fine for listing all combinations."** It stores a whole level of partial states; DFS needs only O(depth) [S052].
- **"Count the ways ⇒ enumerate them."** If sub-states repeat, memoise (DP) instead of listing [S052, S057].
- **"`next_permutation` from any start lists all permutations."** Only from a sorted start; otherwise it visits only the later ones [S046].

## Summary
- "All arrangements" + small n (≤ ~20) → backtracking; check the cost (2^n, n!, C(n,k)) against the n table [S052, S056].
- Skeleton: reject → accept → children (choose, recurse, undo) [S052].
- Prune near the root, reject only when certain, sort + skip equal values at the same depth for distinct results [S052].
- "Fewest steps" with equal-cost moves → BFS over states with first-discovery parents [S031].
- "How many" / "best" with repeated sub-states → DP, not enumeration [S057].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| "all / every arrangement, subset, placement", n ≤ ~20 | DFS backtracking: reject / accept / choose–recurse–undo, sort + same-depth duplicate skip | O(2^n · n) or O(n! · n), O(n) memory | "fewest moves"; "how many ways" or "best value" with repeated sub-states; large n | BFS over states with parents; DP (memo / table); re-read the problem |

## Practice problems
- **(a) Four numbers.** Split a digit string into four numbers 0–255 in every possible way (no leading zeros except "0"). *Hint:* P3 — backtracking, reject on range and leading zero as early as possible.
- **(b) Wheel lock.** A 3-digit code starts at 000; one move turns one wheel by ±1 (wrapping); some codes are forbidden. Fewest moves to reach a target? *Hint:* P3/P4 — BFS over 1000 states.
- **(c) No adjacent ones.** How many binary strings of length 30 have no two adjacent 1s? Why not enumerate them? *Hint:* P7 — the count is what is asked and sub-states repeat → DP.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [78 — Subsets](https://leetcode.com/problems/subsets/) (Medium)
- [90 — Subsets II](https://leetcode.com/problems/subsets-ii/) (Medium)
- [46 — Permutations](https://leetcode.com/problems/permutations/) (Medium)
- [47 — Permutations II](https://leetcode.com/problems/permutations-ii/) (Medium)
- [77 — Combinations](https://leetcode.com/problems/combinations/) (Medium)
- [39 — Combination Sum](https://leetcode.com/problems/combination-sum/) (Medium)
- [40 — Combination Sum II](https://leetcode.com/problems/combination-sum-ii/) (Medium)
- [22 — Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) (Medium)
- [79 — Word Search](https://leetcode.com/problems/word-search/) (Medium)
- [51 — N-Queens](https://leetcode.com/problems/n-queens/) (Hard)

## Check questions

### L15-Q1
- subtopic: ST22
- type: mcq
- difficulty: 2
- question: **Which technique?** A robot stands at position 0 on a track. Each command moves it 7 to the right or 3 to the left, and it must never leave the section from −20 to 40. Report the smallest number of commands that brings it to position 11.
- options: A) Depth-first enumeration of every command sequence up to length 20, keeping the shortest one that ends at 11 B) Breadth-first search over positions starting at 0, marking a position when it is enqueued C) A DP table that counts how many command sequences end at each position D) Greedy: always pick the command that moves the robot closer to 11
- answer: B
- grading: 1 = B. "Smallest number of commands", equal-cost moves and only 61 possible positions → BFS over states finds the fewest-edge path first, O(states) [S031, S052]. A is exponential and has no shortest-first guarantee [S052]; C counts sequences instead of minimising (a "count the ways" answer to a "fewest" question); D has no proof that a locally closer move is safe [S057]. (Answer: 3 commands, 0 → 7 → 14 → 11.)

### L15-Q2
- subtopic: ST22
- type: explain
- difficulty: 2
- question: The items `{3, 4, 5, 6}` (already sorted) are searched for subsets with sum exactly 9 by this loop: `go(start, sum)`: if sum == 9 output; for i from start: if sum + a[i] > 9 **break**; choose a[i]; go(i + 1, sum + a[i]); undo. List the subsets output, in order, and name the first call at which the `break` cuts off a branch. Why is `break` (not `continue`) correct here?
- answer: Trace: [] → [3] → [3,4] (sum 7): 7 + 5 > 9 → **break** (first cut, inside [3,4]; this also skips [3,4,6]). Back in [3]: [3,5] (8): 8 + 6 > 9 → break. [3,6] = 9 → output `3 6`. Back at []: [4] → [4,5] = 9 → output `4 5`; [4,6] → 10 > 9 → break. [5]: 5 + 6 > 9 → break. [6]: nothing left. Output order: `3 6`, `4 5`. `break` is correct because the items are sorted and positive: if a[i] overshoots, every later a[j] ≥ a[i] overshoots too, so the whole rest of the loop is pruned [S052].
- grading: 1 = both subsets in the right order + first cut at [3,4] + the sorted/positive reason; 0.5 = correct outputs but wrong/missing cut or reason; 0 = wrong outputs.

### L15-Q3
- subtopic: ST22
- type: true-false
- difficulty: 1
- question: In a permutation generator that sets `used[i] = true` before recursing, forgetting to reset `used[i] = false` after the call only makes the program slower; it still prints every permutation.
- answer: False
- grading: 1 = False. Without the undo, element i stays "used" for all later branches, so permutations that place it later are never generated — solutions are lost [S052].

### L15-Q4
- subtopic: ST22
- type: explain
- difficulty: 2
- question: In the duplicate-skipping combination search, the skip test is `if (i > start && a[i] == a[i - 1]) continue;` on the sorted items. A colleague writes `i > 0` instead of `i > start`. On the sorted items `{1, 2, 2}` with target 5, what does each version output, and why does `i > start` give the right answer?
- answer: Correct version (`i > start`): output `1 2 2`. At depth 0 it tries 1 and 2 (skips the second 2 as a sibling); inside [1] it takes the first 2 (i = start = 1), and inside [1, 2] it takes the second 2 because i = start = 2 — a repeat at a *deeper* level is allowed. Colleague's version (`i > 0`): inside [1, 2] the index i = 2 has a[2] == a[1], so it is skipped even though it is the only child → no output at all. The rule must forbid the *same value at the same depth* (siblings), not a value equal to its predecessor in the array [S052].
- grading: 1 = both outputs correct + "siblings at the same depth" explanation; 0.5 = explanation right but outputs not traced, or outputs right but no reason; 0 = says both versions are equivalent.

### L15-Q5
- subtopic: ST22
- type: short
- difficulty: 2
- question: A backtracking search builds strings of length 4 over the letters {x, y, z}, rejecting a letter as soon as it equals the previous one. How many complete strings (accepted leaves) does it produce?
- accept: 24 | twenty-four
- answer: 24 = 3 choices for the first letter × 2 for each of the next three (anything but the previous letter): 3 · 2³ [S052]. Without the reject there would be 3^4 = 81 leaves.
- grading: 1 = 24; 0 = 81 (no pruning) or 27.

### L15-Q6
- subtopic: ST22
- type: exercise
- difficulty: 3
- language: cpp
- question: A shop has items priced `{7, 3, 9, 4}` (indices 0..3) and a budget of 12. Print every non-empty set of item indices whose total is ≤ 12, as increasing index lists in lexicographic order, each followed by its total in parentheses, then the count. Required: backtracking that prunes a branch as soon as adding an item would exceed the budget (do not generate all 2^n subsets and filter).
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // your code: backtracking over indices

  int main() {
      const std::vector<int> prices{7, 3, 9, 4};
      const int budget = 12;
      // print each index list as "0 1 (10)", then "count: N"
  }
  ```
- expected:
  ```
  0 (7)
  0 1 (10)
  0 3 (11)
  1 (3)
  1 2 (12)
  1 3 (7)
  2 (9)
  3 (4)
  count: 8
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <vector>

  void pick(const std::vector<int>& prices, int budget, std::size_t start, int total,
            std::vector<std::size_t>& cur, int& count) {
      for (std::size_t i = start; i < prices.size(); ++i) {
          if (total + prices[i] > budget) continue;   // prune this child (unsorted: no break)
          cur.push_back(i);
          ++count;
          for (std::size_t k = 0; k < cur.size(); ++k) std::cout << (k ? " " : "") << cur[k];
          std::cout << " (" << total + prices[i] << ")\n";
          pick(prices, budget, i + 1, total + prices[i], cur, count);
          cur.pop_back();
      }
  }

  int main() {
      const std::vector<int> prices{7, 3, 9, 4};
      const int budget = 12;
      std::vector<std::size_t> cur;
      int count = 0;
      pick(prices, budget, 0, 0, cur, count);
      std::cout << "count: " << count << '\n';
  }
  ```
- answer: Every node of the "for i from start" tree is a valid set (print on entry = lexicographic order of index lists); a child whose total would exceed the budget is skipped, which removes its whole subtree because prices are positive. The list is unsorted, so `continue` (not `break`) is required [S052]. Cost O(2^n · n) worst case, O(n) depth.
- grading: 1 = exact output with pruning before recursing; 0.5 = correct output by generating all subsets (e.g. bitmasks) and filtering/sorting; 0 = wrong order, missing sets, `break` that loses `0 3`, or doesn't compile.
