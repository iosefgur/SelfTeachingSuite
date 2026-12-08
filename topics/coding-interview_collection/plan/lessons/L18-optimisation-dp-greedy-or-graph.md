---
id: L18
title: "Optimisation: DP, greedy or a graph algorithm?"
subtopics: [ST26]
minutes: 45
prerequisites: [L06, L07, L08, L11, L16]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **treat** "minimum / maximum / longest / number of ways" as a question, not an answer: test for greedy, a graph algorithm, binary search on the answer, a heap — or DP;
- **apply** the DP test (optimal substructure + overlapping subproblems) and **estimate** a DP's cost as states × transition;
- **argue** a greedy choice with an exchange argument, or **refute** it with a counter-example;
- **recognise** min-cost path problems whose dependencies form cycles and therefore need Dijkstra rather than a DP table.

## Theory

Recap (see L07 *2-D DP recipe*): write the plain recursion, find the repeated calls, cache them (memoisation) or fill a table from the base cases (tabulation); define state, recurrence, base cases and fill order [S017, S036]. The decision table's principle **P7** says "dynamic programming for optimisation and counting" [S059]. This lesson is about where that rule is right and where it misleads.

### The min/max signal is a question
"Minimise / maximise / longest / number of ways" tells you the *output* is an optimum or a count — not which method finds it. Decision test (our derivation from [S057]):
1. Is a **locally best choice provably safe** (earliest end time, smallest first…)? → greedy.
2. Otherwise, do choices **interact**, with **repeated subproblems**? → DP.
3. Otherwise, if every solution must be **listed** → backtracking (L15).

Other answers to an optimisation signal: shortest paths with non-negative weights → Dijkstra [S031]; fewest edges → BFS [S031]; "smallest value such that a check passes" with a monotone check → binary search on the answer [S051]; the K best items → a heap or selection [S050].

▶ Check: L18-Q1, L18-Q2

### The DP test
DP needs two properties [S057]:
- **optimal substructure** — an optimal answer is built from optimal answers to subproblems;
- **overlapping subproblems** — a naive recursion solves the *same* subproblems again and again, so caching pays.

Without overlap the technique is plain **divide and conquer** (merge sort, quicksort): the subproblems are disjoint and a cache would never be hit [S057]. Top-down (memoisation) and bottom-up (tabulation) are two implementations of the same idea [S057, S017]. Cost (our derivation from [S057]): **number of states × cost of one transition** — e.g. coin change has amount+1 states and k coin types per transition → O(amount · k); 0/1 knapsack O(n · W), which is pseudo-polynomial [S036].

▶ Check: L18-Q5

### The greedy test
Greedy takes the locally best choice and never revisits it; it keeps a single partial solution and needs *more* structure than DP [S057]. It is provably right for problems such as interval scheduling by earliest finish [S035], Dijkstra's shortest paths, Kruskal/Prim spanning trees and fractional knapsack [S057]; no complete characterisation of "greedy works" exists [S057].

The usual proof is an **exchange argument**: take an optimal solution that differs from the greedy one at the first position, swap in the greedy choice without making it worse, and repeat by induction [S057]. For interval scheduling: every interval discarded by the greedy contains the chosen finish time, so an optimal solution can use at most one of them — choosing the earliest-ending one never hurts [S035].

▶ Check: L18-Q3

### Counter-examples
"It worked on my examples" proves nothing; one counter-example kills a greedy rule [S057]:
- **coins** — "take the largest coin that fits" is optimal for some coin systems and wrong for others: with {1, 3, 4} and amount 6 greedy gives 4+1+1 (3 coins) and DP 3+3 (2) [S057];
- **0/1 knapsack** — the ratio greedy that is optimal for *fractional* knapsack fails when items cannot be split [S057, S036].

To build a counter-example, make the greedy's first choice block a better combination: a big item that wastes capacity, a coin that leaves an awkward remainder.

▶ Check: L18-Q4

## Worked examples

### Worked problem 1 — When does greedy coin change fail?

**Step 1 — Understand.** Input: a coin system (unlimited coins of each value, always including 1) and an amount. Output: the minimum number of coins; and, for a given system, the first amount in 1..30 where "largest coin first" is not optimal. Clarifying questions: is 1 always present? (yes — every amount is payable); are values distinct and positive? (yes); bounds? (amount ≤ 10⁴, ≤ 10 coin types) [S005].

**Step 2 — Examples.** System {1, 5, 6, 9}, amount 11: greedy takes 9, then 1, 1 → 3 coins; by hand 5 + 6 = 2 coins. System {1, 5, 10, 25}, amount 63: greedy 25+25+10+1+1+1 = 6; no 5-coin combination reaches 63, so 6. Edge inputs: amount 0, an amount equal to a coin.

**Step 3 — Break down & design.**
- *Signals:* "minimum number of coins" (optimisation, P7); choices interact — one coin changes what remains.
- *Candidates:* (a) greedy, largest coin first — O(k) (P7 counter-signal: greedy); (b) DP over amounts, `best[a] = 1 + min best[a − c]` (P7); (c) BFS over amounts, one coin = one edge, fewest edges (P4).
- *Rejected:* (a) — counter-example 11 = 5 + 6 in {1, 5, 6, 9} [S057]. (c) is correct (all edges weigh 1) but no simpler than (b) here.
- *BCR:* the table needs every amount ≤ target in the worst case: O(amount · k).
- *Outline:* run both on every amount 1..30 and report the first disagreement — the program is a *greedy-vs-DP checker*.

**Step 4 — Analyze.** Greedy: O(k log k) to sort the coins, then O(k). DP: amount + 1 states × k transitions = O(amount · k) time, O(amount) space (our derivation from [S057]). The checker over 1..A costs O(A² · k) — trivial for A = 30.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <string>
#include <vector>

int greedy_coins(std::vector<int> coins, int amount) {
    std::sort(coins.begin(), coins.end(), std::greater<>());   // largest first
    int used = 0;
    for (int c : coins) {
        used += amount / c;
        amount %= c;
    }
    return amount == 0 ? used : -1;
}

int dp_coins(const std::vector<int>& coins, int amount) {
    const int inf = amount + 1;                                // more than any real answer
    std::vector<int> best(amount + 1, inf);
    best[0] = 0;
    for (int a = 1; a <= amount; ++a)
        for (int c : coins)
            if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1;
    return best[amount] >= inf ? -1 : best[amount];
}

void report(const std::string& name, const std::vector<int>& coins, int amount) {
    std::cout << name << " amount " << amount << ": greedy " << greedy_coins(coins, amount)
              << ", dp " << dp_coins(coins, amount) << '\n';
}

int main() {
    const std::vector<int> odd{1, 5, 6, 9}, usual{1, 5, 10, 25};
    report("{1,5,6,9}", odd, 11);
    report("{1,5,10,25}", usual, 63);
    for (int a = 1; a <= 30; ++a) {
        if (greedy_coins(odd, a) != dp_coins(odd, a)) {
            std::cout << "first amount where greedy fails for {1,5,6,9}: " << a << '\n';
            break;
        }
    }
}
```

**Step 6 — Test.** *Conceptual:* `best[a − c]` is always computed before `best[a]` (fill order upward). *Weird-looking code:* `greedy_coins` takes the vector by value because it sorts its copy. *Hot spots:* `inf = amount + 1` cannot overflow and is larger than any answer (at most `amount` coins of value 1); `c <= a` guards the index. *Small/special cases:* amount 0 → 0 for both; amount 9 → 1 for both. Output:
```
{1,5,6,9} amount 11: greedy 3, dp 2
{1,5,10,25} amount 63: greedy 6, dp 6
first amount where greedy fails for {1,5,6,9}: 11
```
Refactoring note: the checker loop is a reusable tool — whenever you propose a greedy rule, compare it with a slow exact method on all small inputs.

### Worked problem 2 — 0/1 vs fractional knapsack

**Step 1 — Understand.** Input: capacity 6; items (weight, value) A(4, 24), B(3, 15), C(3, 15). Output: the best total value (a) when each item is taken whole or not at all (0/1), (b) when items may be split (fractional). Clarifying questions: one copy of each item? (yes); integer weights? (yes) [S005].

**Step 2 — Examples.** Value per weight: A 6, B 5, C 5. Ratio greedy on 0/1: take A (weight 4), then B does not fit (7 > 6) and neither does C → 24. By hand: B + C weigh 6 and are worth 30. Fractional: A (24) plus 2/3 of B (10) → 34. Edge inputs: capacity 0, an item heavier than the capacity.

**Step 3 — Break down & design.**
- *Signals:* "best total value" under a capacity (P7); for 0/1 the choices interact through the remaining capacity.
- *Candidates:* (a) greedy by value/weight ratio (P7 greedy test); (b) DP over (items, capacity), `m[i][w] = max(m[i−1][w], m[i−1][w − wᵢ] + vᵢ)` [S036] (P7).
- *Rejected:* (a) for 0/1 — the counter-example above gives 24 < 30 [S057]. For fractional the greedy *is* optimal [S057], so DP would be unnecessary there.
- *BCR:* 0/1: O(n · W) for the table [S036]; fractional: O(n log n) for the sort.
- *Outline:* one ratio sort used twice (0/1 greedy, fractional greedy); a 1-D DP iterated downward in capacity.

**Step 4 — Analyze.** Ratio greedy O(n log n) time, O(n) space for the sorted order. DP O(n · W) time, O(W) space with one row (our derivation from [S036]: iterate w downward so each item is used at most once). O(n · W) is pseudo-polynomial in the bit length of W [S036].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <iostream>
#include <vector>

struct Item {
    char name;
    int weight;
    int value;
};

std::vector<Item> by_ratio(std::vector<Item> items) {        // highest value/weight first
    std::stable_sort(items.begin(), items.end(), [](const Item& a, const Item& b) {
        return a.value * b.weight > b.value * a.weight;     // cross-multiplied, no floats
    });
    return items;
}

int greedy_01(const std::vector<Item>& items, int capacity) {
    int total = 0;
    for (const Item& it : by_ratio(items)) {
        if (it.weight <= capacity) {
            capacity -= it.weight;
            total += it.value;
        }
    }
    return total;
}

int dp_01(const std::vector<Item>& items, int capacity) {
    std::vector<int> best(capacity + 1, 0);
    for (const Item& it : items)
        for (int w = capacity; w >= it.weight; --w)            // downward: item used once
            best[w] = std::max(best[w], best[w - it.weight] + it.value);
    return best[capacity];
}

int greedy_fractional(const std::vector<Item>& items, int capacity) {
    int total = 0;
    for (const Item& it : by_ratio(items)) {
        if (capacity == 0) break;
        if (it.weight <= capacity) {
            capacity -= it.weight;
            total += it.value;
        } else {
            total += it.value * capacity / it.weight;          // exact for this data (2 * 15 / 3)
            capacity = 0;
        }
    }
    return total;
}

int main() {
    const std::vector<Item> items{{'A', 4, 24}, {'B', 3, 15}, {'C', 3, 15}};
    const int capacity = 6;
    std::cout << "0/1 greedy by ratio: " << greedy_01(items, capacity) << '\n';
    std::cout << "0/1 dp: " << dp_01(items, capacity) << '\n';
    std::cout << "fractional greedy: " << greedy_fractional(items, capacity) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* the same ratio order feeds both greedy functions, so the difference comes only from "can split". *Weird-looking code:* `a.value * b.weight > b.value * a.weight` compares ratios without division. *Hot spots:* the downward `w` loop — an upward loop would let one item be counted twice; the integer division in the fractional case is exact only for this data (a general version would use a fraction or `double`). *Small/special cases:* capacity 0 → 0 for all three. Output:
```
0/1 greedy by ratio: 24
0/1 dp: 30
fractional greedy: 34
```

### Worked problem 3 — Cheapest path: DP table or Dijkstra?

**Step 1 — Understand.** Input: a grid of positive cell costs; the cost of a path is the sum of all cells on it, both ends included. Output: the cheapest cost from the top-left to the bottom-right cell (a) when only right/down moves are allowed, (b) when all four directions are allowed. Clarifying questions: costs positive? (yes, 1–9); grid size? (up to 1000 × 1000); may a path revisit cells? (it may, but with positive costs it never pays) [S005].

**Step 2 — Examples.**
```
1 1 1 1
9 9 9 1
1 1 1 1
1 9 9 9
1 1 1 1
```
Right/down: along the top row (4), down the right column to row 2 (6), then row 3 forces a 9 → 15, last cell → **16**. Four directions: along the top (4), down to row 2 (6), *left* along row 2 (9), down the left column (11), right along the bottom (**14**). Edge inputs: 1 × 1 grid; a single row.

**Step 3 — Break down & design.**
- *Signals:* "cheapest" (optimisation, P7) on a grid = implicit graph (P4); (a) moves only right/down, (b) moves in four directions.
- *Candidates:* (a) DP table `dp[r][c] = cost[r][c] + min(dp[r−1][c], dp[r][c−1])` (P7); (b) Dijkstra on the grid graph with a min-heap (P4) [S031]; (c) BFS (P4).
- *Rejected:* the DP table for four directions — a cell can depend on its right or lower neighbour, the dependencies form **cycles**, so no fill order exists. BFS counts edges, not costs [S031]. With right/down only the dependencies are acyclic, so the DP table is correct and simpler than Dijkstra.
- *BCR:* every cell may matter: O(R · C) for (a); (b) O(V log V) with V = R · C cells [S031].
- *Outline (b):* `dist[start] = cost[start]`; push (dist, cell) into `std::priority_queue` with `std::greater<>`; pop, skip stale entries (stored dist ≠ current), relax the 4 neighbours [S031].

**Step 4 — Analyze.** DP: O(R · C) time and space (O(C) with one row). Dijkstra with lazy deletion: O(E log V) with E ≤ 4V → O(R · C · log(R · C)) time, O(R · C) space; costs are non-negative, which Dijkstra requires [S031]. Omitting the stale-entry check can raise the cost to O(V · E) [S031].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <climits>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using Grid = std::vector<std::vector<int>>;

int dp_right_down(const Grid& g) {
    const int rows = static_cast<int>(g.size()), cols = static_cast<int>(g[0].size());
    Grid dp(rows, std::vector<int>(cols, 0));
    for (int r = 0; r < rows; ++r) {
        for (int c = 0; c < cols; ++c) {
            int before = INT_MAX;
            if (r > 0) before = std::min(before, dp[r - 1][c]);
            if (c > 0) before = std::min(before, dp[r][c - 1]);
            dp[r][c] = g[r][c] + (before == INT_MAX ? 0 : before);   // start cell has no predecessor
        }
    }
    return dp[rows - 1][cols - 1];
}

int dijkstra_four_ways(const Grid& g) {
    const int rows = static_cast<int>(g.size()), cols = static_cast<int>(g[0].size());
    std::vector<int> dist(rows * cols, INT_MAX);
    using Entry = std::pair<int, int>;                                // (distance, cell id)
    std::priority_queue<Entry, std::vector<Entry>, std::greater<>> heap;   // min-heap
    dist[0] = g[0][0];
    heap.push({dist[0], 0});
    const int dr[4] = {-1, 1, 0, 0};
    const int dc[4] = {0, 0, -1, 1};
    while (!heap.empty()) {
        const auto [d, cell] = heap.top();
        heap.pop();
        if (d != dist[cell]) continue;                                // stale entry
        const int r = cell / cols, c = cell % cols;
        for (int k = 0; k < 4; ++k) {
            const int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            const int next = nr * cols + nc;
            const int nd = d + g[nr][nc];
            if (nd < dist[next]) {
                dist[next] = nd;
                heap.push({nd, next});
            }
        }
    }
    return dist[rows * cols - 1];
}

int main() {
    const Grid g{{1, 1, 1, 1},
                 {9, 9, 9, 1},
                 {1, 1, 1, 1},
                 {1, 9, 9, 9},
                 {1, 1, 1, 1}};
    std::cout << "right/down only (DP): " << dp_right_down(g) << '\n';
    std::cout << "four directions (Dijkstra): " << dijkstra_four_ways(g) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* the DP reads only the upper and left neighbours, which the row-major loop has already filled; Dijkstra pops each cell's final distance first because costs are non-negative [S031]. *Weird-looking code:* `std::greater<>` turns the default max-heap into a min-heap [S031]. *Hot spots:* the stale-entry `continue`; `INT_MAX` as "no predecessor" must not be added to. *Small/special cases:* a 1 × 1 grid returns its single cost for both; for a single row both methods agree. Output:
```
right/down only (DP): 16
four directions (Dijkstra): 14
```

## Common misconceptions
- **"max/min ⇒ DP."** Check for a safe greedy choice or a graph algorithm first; Dijkstra, BFS and interval scheduling solve optimisation problems without a DP table [S057, S031, S035].
- **"Greedy is right if it works on my examples."** Only a proof (exchange argument) makes it right; one counter-example makes it wrong [S057].
- **"DP helps without overlapping subproblems."** Without overlap the cache is never hit; that is divide and conquer [S057].
- **"The fractional greedy solves 0/1 knapsack."** Unsplittable items break it (24 vs 30 above) [S057, S036].
- **"DP cost = number of states."** It is states × transition cost (our derivation from [S057]).

## Summary
- An optimisation signal asks *which* method: greedy (safe local choice), graph shortest path, binary search on the answer, heap — or DP (our derivation from [S057]; [S031, S051, S050]).
- DP needs optimal substructure **and** overlapping subproblems; cost = states × transition [S057].
- Greedy needs a proof — usually an exchange argument; interval scheduling, Dijkstra, fractional knapsack are proven cases [S057, S035].
- Counter-examples: non-standard coin systems, 0/1 knapsack [S057, S036]; a greedy-vs-DP checker on small inputs finds them fast.
- Grid paths: acyclic dependencies (right/down) → DP table; cycles (four directions) → Dijkstra with a `std::greater<>` min-heap [S031].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| min / max / longest / number of ways; choices interact; the same subproblem recurs | DP: state, recurrence, base cases, fill order (memo or table) | states × transition, e.g. O(amount · k), O(n · W) | a provably safe local choice; non-negative weighted paths with cyclic dependencies; a monotone yes/no check; only K best items | greedy with an exchange argument; Dijkstra/BFS; binary search on the answer; heap [S057, S031, S051, S050] |

## Practice problems
1. **Most talks in one hall** — talks have start and end times and all count equally; choose the largest set that do not overlap. (If talks had different values the method would change — named only.) *Hint: P7 counter-signal — greedy by earliest end, exchange argument.*
2. **Domino tilings** — the number of ways to tile a 2 × n strip with 1 × 2 dominoes, modulo 10⁹ + 7. *Hint: P7 — counting DP, two previous states.*
3. **Cheapest trip** — towns connected by ticket prices (non-negative); the cheapest total price from town A to town B. *Hint: P4 with an optimisation signal — Dijkstra.*
4. **Frog on stones** — stone i allows a jump of at most `j[i]` stones forward; can the frog reach the last stone? *Hint: P7 limit — greedy farthest reach in O(n) beats an O(n²) DP.*

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [70 — Climbing Stairs](https://leetcode.com/problems/climbing-stairs/)
- [198 — House Robber](https://leetcode.com/problems/house-robber/)
- [322 — Coin Change](https://leetcode.com/problems/coin-change/)
- [300 — Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)
- [1143 — Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/)
- [72 — Edit Distance](https://leetcode.com/problems/edit-distance/)
- [416 — Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/)
- [139 — Word Break](https://leetcode.com/problems/word-break/)
- [121 — Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) (limit: DP is overkill)
- [55 — Jump Game](https://leetcode.com/problems/jump-game/) (limit: greedy beats DP)
- [435 — Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) (limit: greedy beats DP)

## Check questions

### L18-Q1
- subtopic: ST26
- type: mcq
- difficulty: 2
- question: **Which technique?** A courier company has a road map of 100 000 junctions and 300 000 one-way streets; each street has a travel time in whole minutes (0 or more). Find the least total travel time from the depot to a customer's junction. Which method set fits best?
- options: A) a DP table filled junction by junction in input order B) Dijkstra with a min-priority queue of (time, junction) and lazy deletion C) BFS from the depot counting streets D) backtracking over all routes, keeping the best
- answer: B
- grading: 1 = B. Non-negative weighted shortest path → Dijkstra, O(m log n) [S031]. A: the road graph can contain cycles, so no fill order exists ("minimum ⇒ DP" misconception) [S057]. C: BFS minimises the number of streets, not minutes [S031]. D: exponential.

### L18-Q2
- subtopic: ST26
- type: mcq
- difficulty: 2
- question: **Which technique?** A ticket machine accepts coins of up to 20 different values. For a price of up to 10 000 cents, report in how many different ways the price can be paid exactly with unlimited coins, where two payments using the same multiset of coins count as one way. Which method set fits best?
- options: A) take the largest coin that fits, repeatedly, and count the steps B) a counting table over amounts, with the coin values in the outer loop and amounts in the inner loop C) BFS over amounts, counting shortest paths D) backtracking that lists every payment, then counts the list
- answer: B
- grading: 1 = B. "Number of ways" with interacting choices and repeated subproblems → DP; coins in the outer loop count each multiset once; O(price · k) [S057, S017]. A answers a different question (one payment) and is not even optimal for arbitrary coins [S057]. C counts minimum-coin payments only. D is correct but exponential for 10 000 cents.

### L18-Q3
- subtopic: ST26
- type: explain
- difficulty: 3
- question: Room bookings are intervals; all bookings are equally valuable and you want as many non-overlapping bookings as possible. The greedy rule is: sort by end time, repeatedly take the booking that ends first among those that start after the last taken one ends. Prove with an exchange argument that this rule is optimal.
- answer: Let g₁ be the booking with the earliest end and O any optimal solution, sorted by end time, with first booking o₁. Since g₁ ends no later than o₁, replacing o₁ by g₁ keeps O non-overlapping (every other booking of O starts after o₁ ends ≥ g₁ ends) and keeps its size, so some optimal solution starts with g₁. Remove g₁ and every booking overlapping it; the remaining problem is the same kind of problem, and by induction the greedy is optimal on it. Equivalent view: all bookings discarded by the greedy contain the chosen finish time, so any solution can use at most one of them [S035, S057].
- grading: 1 = swap step (greedy choice replaces the optimum's first element without conflict or loss) + induction on the rest; 0.5 = intuition only ("ends early leaves more room") or no induction; 0 = proof by examples.

### L18-Q4
- subtopic: ST26
- type: explain
- difficulty: 2
- question: A colleague claims: "To pay an amount with the fewest coins, always take the largest coin that fits." Construct a coin system that contains a 1-coin and an amount for which this rule is not optimal, show both answers, and explain in one sentence how you found it.
- answer: Example: coins {1, 4, 5}, amount 8 — greedy 5+1+1+1 = 4 coins; optimum 4+4 = 2 coins. (Other valid answers: {1, 3, 4} and 6 [S057]; {1, 6, 10} and 12.) Method: choose a large coin whose use leaves a remainder that only small coins can pay, while two middle coins hit the amount exactly — the greedy's first choice blocks the better combination [S057]. Checking every small amount with a DP (as in worked problem 1) finds such amounts mechanically.
- grading: 1 = valid system + amount + both counts correct + how it was found; 0.5 = valid counter-example without explanation, or explanation with an arithmetic slip; 0 = example where greedy is actually optimal.

### L18-Q5
- subtopic: ST26
- type: true-false
- difficulty: 1
- question: A problem that has optimal substructure but whose recursion never solves the same subproblem twice gains nothing from memoisation; it is solved by divide and conquer.
- answer: True
- grading: 1 = True. DP requires overlapping subproblems; without them a cache is never hit and the method is divide and conquer (merge sort, quicksort) [S057].

### L18-Q6
- subtopic: ST26
- type: exercise
- difficulty: 3
- language: cpp
- question: A river crossing has stones 0..n−1 in a line with landing costs `c[i]`. You start on the near bank (just before stone 0, cost 0) and must reach the far bank (just after stone n−1, cost 0); each jump moves 1, 2 or 3 positions forward, and landing on a stone pays its cost. Implement (1) `dp_cost` — the true minimum, **O(n) time**; (2) `greedy_cost` — the rule "if the far bank is within 3 positions, jump there; otherwise jump to the cheapest of the next three stones (ties → the farther one)". `main` prints both for two routes; the output shows whether the greedy rule can be trusted.
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int dp_cost(const std::vector<int>& c) {
      // your code
      return 0;
  }

  int greedy_cost(const std::vector<int>& c) {
      // your code
      return 0;
  }

  int main() {
      const std::vector<int> a{3, 9, 2, 8, 8, 1, 7, 4, 6, 2};
      const std::vector<int> b{4, 1, 3, 9, 9, 2, 9, 9, 9, 1, 8, 8};
      std::cout << "route A: dp " << dp_cost(a) << ", greedy " << greedy_cost(a) << '\n';
      std::cout << "route B: dp " << dp_cost(b) << ", greedy " << greedy_cost(b) << '\n';
  }
  ```
- expected:
  ```
  route A: dp 7, greedy 7
  route B: dp 15, greedy 16
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  // best[p + 1] = cheapest total cost to stand at position p (p = -1 near bank, p = n far bank)
  int dp_cost(const std::vector<int>& c) {
      const int n = static_cast<int>(c.size());
      std::vector<int> best(n + 2, 0);
      for (int p = 0; p <= n; ++p) {
          int before = best[p];                                  // from position p - 1
          for (int back = 2; back <= 3; ++back)
              if (p + 1 - back >= 0) before = std::min(before, best[p + 1 - back]);
          best[p + 1] = before + (p < n ? c[p] : 0);             // far bank costs nothing
      }
      return best[n + 1];
  }

  int greedy_cost(const std::vector<int>& c) {
      const int n = static_cast<int>(c.size());
      int pos = -1, total = 0;
      while (pos + 3 < n) {                                      // far bank not yet reachable
          int pick = pos + 1;
          for (int j = pos + 2; j <= pos + 3; ++j)
              if (c[j] <= c[pick]) pick = j;                     // ties -> farther stone
          total += c[pick];
          pos = pick;
      }
      return total;
  }

  int main() {
      const std::vector<int> a{3, 9, 2, 8, 8, 1, 7, 4, 6, 2};
      const std::vector<int> b{4, 1, 3, 9, 9, 2, 9, 9, 9, 1, 8, 8};
      std::cout << "route A: dp " << dp_cost(a) << ", greedy " << greedy_cost(a) << '\n';
      std::cout << "route B: dp " << dp_cost(b) << ", greedy " << greedy_cost(b) << '\n';
  }
  ```
- answer: DP over positions: best(p) = c[p] + min(best(p−1), best(p−2), best(p−3)) with the near bank = 0 — n + 2 states × 3 transitions = O(n) (our derivation from [S057]). The local rule agrees on route A but loses on route B (16 vs 15): taking the cheap stone 1 early forces a later landing on an expensive stone, so the greedy is refuted by one counter-example [S057].
- grading: 1 = both functions correct, DP in O(n), output as expected; 0.5 = correct output with an exponential recursion for the DP; 0 = wrong output / does not compile.
