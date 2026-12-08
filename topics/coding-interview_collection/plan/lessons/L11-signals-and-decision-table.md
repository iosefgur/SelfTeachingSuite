---
id: L11
title: "Signals, constraints & the decision table"
subtopics: [ST19]
minutes: 60
prerequisites: [L01, L08]
---
> **Method card (see L01).** 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze (Big O, BCR) · 5 Implement (*Implement*) · 6 Test (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card (extension).** signals → candidate methods → rejected alternative → algorithm → complexity → tests (see *Proposal card* below and `teaching_plan.md` → *Extension*).

All of L01–L10 is assumed. The techniques were taught there; from today on the lessons teach **which** technique to pick and **why the others lose**.

## Objectives
By the end you can:
1. **List** the signals in a problem statement (input shape, output shape, constraints) and **map** each to candidate principles P1–P10 with the decision table.
2. **Turn** a stated (or asked-for) n into a feasible complexity class and **rule out** methods that cannot pass.
3. **Give** a counter-example for at least three rules: an optimisation solved greedily, sorted input where a hash map is needed for indices, unsorted input where binary search still works, and small n that does not imply brute force.
4. **Write** a 6-line proposal card that matches Steps 1–4 of the 6-step method.

## Theory

### Why choose before coding
Step 3 of the method is where the algorithm is chosen. CTCI's tools for it are BUD (bottlenecks, unnecessary and duplicated work) and the **data-structure brainstorm**: run through the structures you know and ask which one fits [S005]. The six-step method puts this choice *before* implementation on purpose: a wrong method found while coding costs the whole interview slot [S001]. Pólya's question "do you know a related problem?" is the same move in general form: look at the unknown and recall a problem with the same unknown [S041]. Interviewers judge how you reached the answer as well as the answer itself, so a stated, compared choice earns credit even before the code exists [S002].

The extension makes the brainstorm systematic: read the statement for **signals**, look the signals up in a table, write down **two candidates**, and reject one with a reason.

▶ Check: see L11-Q1.

### The decision table
The course uses ten decision principles recorded in [S059]. Each row gives a *method set*, not an algorithm: the design work of Steps 3–4 still has to be done [S005].

| # | Signal in the statement | Method set | Typical cost | Counter-signal (look elsewhere) |
|---|---|---|---|---|
| P1 | only K items / the K-th item / "closest K" / a stream | size-K heap, `nth_element`, `partial_sort`, sort [S050, S018] | O(n log k) heap; avg O(n) select [S050] | input already sorted → binary-search window (P2) [S050, S051] |
| P2 | sorted input, or a yes/no property monotone in a number | predicate binary search, binary search on the answer, two pointers [S051, S033] | O(log n) per query; O(n) two pointers [S051, S033] | indices of the original order needed; check not monotone [S051] |
| P3 | "list / count **all** arrangements", n ≈ 10–20 | backtracking with pruning, bitmask enumeration [S052, S017] | 2ⁿ or n! × work per item [S052] | only the best value or the count needed and states repeat → DP (P7) |
| P4 | grid, network, tree, "fewest steps", "connected" | BFS / DFS, Dijkstra for weights [S013, S031] | O(V + E) BFS [S031] | edge weights differ → BFS is wrong, use Dijkstra [S031] |
| P5 | deep recursion, "no recursion allowed" | explicit stack, iterative traversals [S053, S012] | same as the recursion [S053] | recursion depth is small and clear → keep recursion |
| P6 | double loop over pairs, "duplicate", "pair with sum/difference" | hash map/set, or sort first [S039, S037] | O(n) expected hash; O(n log n) sort [S039, S037] | keys need order or worst-case bounds → sort / ordered map |
| P7 | "maximum / minimum / number of ways" with interacting choices | dynamic programming [S057, S036] | states × transition cost [S057] | a locally best choice is provably safe → greedy; shortest path → BFS/Dijkstra [S057] |
| P8 | common substrings / prefixes | hash map of substrings, or a trie [S054, S010] | O(total length) [S054] | whole-word lookup only → plain hash set [S054] |
| P9 | many words, prefix search, autocomplete | trie [S054, S013] | O(word length) per operation [S054] | no prefix queries → hash set [S054] |
| P10 | linked list or "next = f(current)", O(1) extra space | fast & slow pointers (Floyd) [S055, S011] | O(μ + λ) time, O(1) space [S055] | extra memory allowed and simpler → visited set |

Patterns outside the ten that this course also uses: **prefix sums** for repeated range sums and **topological order** for dependencies [S058], the **monotonic stack** for "next greater" questions [S032], and **sort + greedy** for interval selection [S035].

One problem often fits several rows, and the catalogue itself lists problems under more than one principle [S059]. That is why the card always names **two** candidates.

▶ Check: see L11-Q2.

### Constraints → complexity
A modern judge runs roughly 10⁸ simple operations per second, a little more with good constants [S056]. The USACO table turns n into the largest class that still fits [S056]:

| n up to | feasible |
|---|---|
| 10 | O(n!) |
| 20 | O(2ⁿ · n) |
| 400 | O(n³) |
| 7 500 | O(n²) |
| 5·10⁵ | O(n log n) |
| 5·10⁶ | O(n) |
| 10¹⁸ | O(log n), O(1) |

Our derivation from [S056] maps that to principles: **n ≤ 20** → enumeration or backtracking (P3); **n ≤ ~5 000** → an O(n²) DP is fine (P7); **n ≈ 10⁵** → you need O(n log n): sort, heap, binary search or hashing (P1, P2, P6); **"O(1) extra space"** → two pointers or Floyd (P2, P10).

Two traps. First, ordered containers and heaps hide a log factor: each `std::map` or `std::priority_queue` operation is O(log n), not O(1) [S056]. Second, interview statements often omit n. Then **ask**, or state your assumption out loud ("I'll assume up to 10⁵ items, so quadratic is out") [S056, S001].

▶ Check: see L11-Q3 and L11-Q4.

### When a rule misleads
Each row is a heuristic. Know the classic failures:
- **"max/min ⇒ DP."** Picking the most non-overlapping meetings is solved by a greedy rule (earliest finish) [S035]; unweighted shortest paths are BFS, weighted ones Dijkstra [S057, S031]. DP is needed only when choices interact and subproblems repeat [S057].
- **"sorted ⇒ binary search."** If the original *indices* must be reported, sorting loses them unless you carry them along; a hash map keeps positions in one pass [S051]. A **peak** can be found by binary search in an *unsorted* array, and a check that is not monotone breaks binary search even on sorted data [S051].
- **"K ⇒ heap."** On sorted input, the K closest values to x form a window found with `lower_bound`, cheaper than any heap [S050].
- **"small n ⇒ brute force is intended."** A small limit does not prove that a slow solution is the expected one [S056].

▶ Check: see L11-Q5.

### Writing the proposal
The proposal card (six lines: signals, candidates, rejected alternative, algorithm, complexity, tests) is Steps 1–4 of the method compressed so you can say it in two minutes [S001, S005]. Say it aloud *before* coding: the interviewer can correct a wrong direction early, and the thinking is what they grade [S002]. A card that names a rejected method with a concrete reason (a constraint, a counter-example, memory, a broken precondition) shows that the choice was a decision, not a guess.

▶ Check: see L11-Q7.

## Worked examples

### Worked problem 1 — One array, three questions
**Step 1 — Understand.** One unsorted array `{9, 4, 7, 1, 8, 2, 6}` and three questions about it: (a) the 3 largest values, largest first; (b) is there a pair of values summing to 10 — report the first pair that is *completed* while scanning left to right; (c) the largest total of values with no two taken from adjacent positions. Clarifying questions: may values repeat (assume yes)? Can the data arrive as a stream (for (a), maybe)? Is "pair" two different positions (yes)? **Signals:** (a) "3 largest" → only K items (P1); (b) "pair summing to", "unsorted", "first pair completed while scanning" → order and positions matter (P6); (c) "largest total" with a *constraint between neighbouring choices* → interacting choices (P7) [S059].

**Step 2 — Examples.** (a) 9, 8, 7. (b) Scan: 9 (seen {9}), 4 (needs 6: no), 7 (needs 3: no), 1 (needs 9: yes) → pair 9 + 1. (c) Taking 9, 7, 8, 6 (positions 0, 2, 4, 6) gives 30. Edge inputs: an empty array, one element, no pair at all, all equal values.

**Step 3 — Break down & design.**
- *(a) candidates:* full sort O(n log n) vs size-3 min-heap O(n log 3) [S050]. Both are fine for 7 numbers; on a **stream** the sort is rejected because it needs all data in memory, while the heap keeps 3 items [S050].
- *(b) candidates:* hash set of seen values, O(n) expected [S039] vs sort + two pointers. **Rejected:** sorting destroys the scan order that defines "first pair completed", and costs O(n log n) [S051].
- *(c) candidates:* DP over prefixes, `best[i] = max(best[i−1], best[i−2] + a[i])` (P7) vs greedy "take the largest available value, then block its neighbours". **Rejected:** greedy fails on `{5, 6, 5}`: it takes 6 and blocks both 5s (total 6), while 5 + 5 = 10 is optimal. Choices interact, and the prefix subproblems repeat, which is exactly when DP is needed [S057].
- **BCR:** every value must be read once, so O(n) for (b) and (c); (a) is O(n) with k fixed at 3.

**Step 4 — Analyze.** n = array length, k = 3. (a) sort O(n log n) time / O(n) copy; heap O(n log k) time, O(k) space. (b) brute force over all pairs O(n²); hash set O(n) expected time, O(n) space. (c) brute force over all subsets O(2ⁿ · n); DP O(n) time, O(1) space with two rolling values.

**Step 5 — Implement.**
```cpp
#include <cassert>
#include <cstddef>
#include <functional>
#include <iostream>
#include <optional>
#include <queue>
#include <unordered_set>
#include <utility>
#include <vector>

// (a) P1: keep the k largest in a min-heap; its top is the weakest winner.
std::vector<int> top_k(const std::vector<int>& a, std::size_t k) {
    std::priority_queue<int, std::vector<int>, std::greater<int>> heap;
    for (int x : a) {
        heap.push(x);
        if (heap.size() > k) heap.pop();
    }
    std::vector<int> out(heap.size());
    for (std::size_t i = out.size(); i > 0; --i) {   // pop smallest first, fill from the back
        out[i - 1] = heap.top();
        heap.pop();
    }
    return out;
}

// (b) P6: first pair completed while scanning left to right.
std::optional<std::pair<int, int>> first_pair(const std::vector<int>& a, int target) {
    std::unordered_set<int> seen;
    for (int x : a) {
        if (seen.contains(target - x)) return std::pair{target - x, x};
        seen.insert(x);
    }
    return std::nullopt;
}

// (c) P7: best total with no two adjacent positions.
long long best_nonadjacent(const std::vector<int>& a) {
    long long take_prev2 = 0, best_prev = 0;          // best of prefix i-2, best of prefix i-1
    for (int x : a) {
        const long long cur = std::max(best_prev, take_prev2 + x);
        take_prev2 = best_prev;
        best_prev = cur;
    }
    return best_prev;
}

// The rejected method, kept only to show it fails.
long long greedy_nonadjacent(std::vector<int> a) {
    long long total = 0;
    std::vector<bool> blocked(a.size(), false);
    for (;;) {
        std::size_t best = a.size();
        for (std::size_t i = 0; i < a.size(); ++i)
            if (!blocked[i] && (best == a.size() || a[i] > a[best])) best = i;
        if (best == a.size()) return total;
        total += a[best];
        blocked[best] = true;
        if (best > 0) blocked[best - 1] = true;
        if (best + 1 < a.size()) blocked[best + 1] = true;
    }
}

int main() {
    const std::vector<int> a{9, 4, 7, 1, 8, 2, 6};

    std::cout << "top3:";
    for (int x : top_k(a, 3)) std::cout << ' ' << x;
    std::cout << '\n';

    if (const auto p = first_pair(a, 10)) std::cout << "pair10: " << p->first << ' ' << p->second << '\n';
    else std::cout << "pair10: none\n";

    std::cout << "nonadjacent max: " << best_nonadjacent(a) << '\n';

    // Step 6 — special cases and the counter-example (silent when they pass).
    assert(top_k({}, 3).empty() && top_k({5}, 3).size() == 1);
    assert(!first_pair({}, 10) && !first_pair({5}, 10) && first_pair({5, 5}, 10));
    assert(best_nonadjacent({}) == 0 && best_nonadjacent({4}) == 4);
    assert(greedy_nonadjacent({5, 6, 5}) == 6 && best_nonadjacent({5, 6, 5}) == 10);
}
```
Output:
```text
top3: 9 8 7
pair10: 9 1
nonadjacent max: 30
```

**Step 6 — Test.** *Conceptual:* the heap never holds more than 3 items; the set holds only values *before* the current one, so a value never pairs with itself (`{5}` gives none, `{5, 5}` gives a pair). *Weird code:* `top_k` fills `out` from the back with an index that stops at 1, avoiding the `size_t` underflow hot spot [S005]. *Hot spots:* `take_prev2 + x` uses `long long`. *Small cases:* the DP prefixes are 9, 9, 16, 16, 24, 24, 30 — the last is the answer. *Special cases:* empty, one element, and the greedy counter-example `{5, 6, 5}` are asserts.

### Worked problem 2 — Constraint first
**Step 1 — Understand.** Split a list of task durations into two groups (every task in exactly one group) so that the difference between the group totals is as small as possible; output that difference. The **constraint decides the method**, so ask for it. Version A: n ≤ 20, durations up to 10⁹. Version B: n ≤ 1 000, but every duration ≤ 100. **Signals:** A — "n ≤ 20" and "every task in one of two groups" → all subsets (P3); B — "minimum difference", choices interact, and the *totals* are small → DP over reachable totals (P7) [S059, S056].

**Step 2 — Examples.** `{3, 1, 4, 2, 2}` (total 12): {3, 1, 2} vs {4, 2} → 6 vs 6, difference 0. `{7, 3, 2, 9}` (total 21): {7, 3} vs {2, 9} → 10 vs 11, difference 1 (an odd total can never reach 0). Edge inputs: one task (difference = its duration), all equal tasks.

**Step 3 — Break down & design.**
- *Candidate 1 (P3):* enumerate all 2ⁿ masks, compute each group's total. For n ≤ 20 that is 2²⁰ · 20 ≈ 2·10⁷ steps — feasible by the n table [S056].
- *Candidate 2 (P7):* subset-sum DP: `reach[s]` is true when some group sums to s. With n ≤ 1 000 and durations ≤ 100 the total S is ≤ 10⁵, so the table costs n · S ≤ 10⁸ simple steps — feasible [S036, S056]. State the cost as O(n · S) and check it against the limit: the same DP with n = 10⁵ would be 10¹² steps.
- **Rejected for each version:** enumeration for version B (2¹⁰⁰⁰ subsets); the DP for version A (totals up to 2·10¹⁰ do not fit in a table) [S056]. Same question, different constraint, different method.
- *Walk-through:* for any group total s, the difference is |S − 2s|; minimise over reachable s.
- **BCR:** every duration must be read, O(n).

**Step 4 — Analyze.** n tasks, total S. Enumeration: O(2ⁿ · n) time, O(1) extra space. DP: O(n · S) time, O(S) space.

**Step 5 — Implement.**
```cpp
#include <cassert>
#include <cstddef>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

long long abs_diff(long long total, long long part) {
    const long long d = total - 2 * part;
    return d < 0 ? -d : d;
}

// P3: every subset, n <= 20.
long long min_diff_enumerate(const std::vector<int>& d) {
    const long long total = std::accumulate(d.begin(), d.end(), 0LL);
    long long best = total;
    const std::size_t n = d.size();
    for (unsigned long mask = 0; mask < (1UL << n); ++mask) {
        long long part = 0;
        for (std::size_t i = 0; i < n; ++i)
            if (mask & (1UL << i)) part += d[i];
        best = std::min(best, abs_diff(total, part));
    }
    return best;
}

// P7: reachable totals, small durations.
long long min_diff_dp(const std::vector<int>& d) {
    const int total = std::accumulate(d.begin(), d.end(), 0);
    std::vector<bool> reach(static_cast<std::size_t>(total) + 1, false);
    reach[0] = true;
    for (int x : d)
        for (int s = total; s >= x; --s)                     // backwards: each task used once
            if (reach[static_cast<std::size_t>(s - x)]) reach[static_cast<std::size_t>(s)] = true;
    long long best = total;
    for (int s = 0; s <= total; ++s)
        if (reach[static_cast<std::size_t>(s)]) best = std::min(best, abs_diff(total, s));
    return best;
}

std::string show(const std::vector<int>& d) {
    std::string s = "{";
    for (std::size_t i = 0; i < d.size(); ++i) s += (i ? "," : "") + std::to_string(d[i]);
    return s + "}";
}

int main() {
    for (const std::vector<int>& d : {std::vector<int>{3, 1, 4, 2, 2}, std::vector<int>{7, 3, 2, 9}}) {
        std::cout << show(d) << ": enumerate " << min_diff_enumerate(d)
                  << ", dp " << min_diff_dp(d) << '\n';
    }
    assert(min_diff_enumerate({5}) == 5 && min_diff_dp({5}) == 5);       // one task
    assert(min_diff_enumerate({4, 4, 4, 4}) == 0 && min_diff_dp({4, 4, 4}) == 4);
}
```
Output:
```text
{3,1,4,2,2}: enumerate 0, dp 0
{7,3,2,9}: enumerate 1, dp 1
```

**Step 6 — Test.** *Conceptual:* both methods minimise |S − 2s| over all achievable s, so they must agree — running both is a built-in cross-check. *Weird code:* the inner DP loop runs **backwards** so one task is not added twice. *Hot spots:* `1UL << n` must stay below the width of `unsigned long` (n ≤ 20 here). *Small/special cases:* a single task and all-equal tasks (even and odd counts) are asserts.

### Worked problem 3 — "Maximum" without DP
**Step 1 — Understand.** One meeting room; meetings are half-open intervals `[start, end)` (a meeting ending at 3 and one starting at 3 do not clash). Host as many meetings as possible; output the count. Data: `[1,3) [2,5) [4,6) [6,8) [5,9) [8,10) [9,12) [11,13) [0,20)`. **Signals:** "as many as possible" suggests P7, but the objects are **intervals** and each choice only blocks overlapping ones — the interval-scheduling pattern [S035, S057].

**Step 2 — Examples.** Taking `[1,3) [4,6) [6,8) [8,10) [11,13)` gives 5 meetings. Edge inputs: no meetings (0), one long meeting covering everything, meetings that touch.

**Step 3 — Break down & design.**
- *Candidate 1:* DP over subsets or over sorted intervals (P7). Works, but heavier than needed.
- *Candidate 2:* sort by end time, take every meeting that starts at or after the last taken end (greedy) [S035].
- *Rejected:* "earliest start first" — the long meeting `[0,20)` starts first and blocks all others (1 meeting). A plausible greedy rule can be wrong; the safe rule needs a proof [S057].
- **Why earliest end is safe** (exchange argument [S057]): let an optimal schedule differ from greedy at its first meeting. The greedy meeting ends no later, so swapping it in keeps every later meeting compatible and the count unchanged; repeat for each position.
- A brute force over all 2⁹ subsets serves as the checker.
- **BCR:** O(n log n) because of the sort (O(n) if already sorted by end).

**Step 4 — Analyze.** n meetings. Brute force O(2ⁿ · n²) time; greedy O(n log n) time, O(n) for the sorted copy.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <vector>

struct Meeting { int start; int end; };   // half-open [start, end)

int greedy_count(std::vector<Meeting> m, bool by_end) {
    if (by_end) std::ranges::sort(m, {}, &Meeting::end);
    else        std::ranges::sort(m, {}, &Meeting::start);
    int count = 0;
    int free_from = -1;                      // the room is free from this time on
    for (const Meeting& x : m) {
        if (x.start >= free_from) {
            ++count;
            free_from = x.end;
        }
    }
    return count;
}

int brute_force(const std::vector<Meeting>& m) {
    const std::size_t n = m.size();
    int best = 0;
    for (unsigned mask = 0; mask < (1u << n); ++mask) {
        bool ok = true;
        int cnt = 0;
        for (std::size_t i = 0; i < n && ok; ++i) {
            if (!(mask & (1u << i))) continue;
            ++cnt;
            for (std::size_t j = i + 1; j < n; ++j)
                if ((mask & (1u << j)) && m[i].start < m[j].end && m[j].start < m[i].end) ok = false;
        }
        if (ok) best = std::max(best, cnt);
    }
    return best;
}

int main() {
    const std::vector<Meeting> m{{1, 3}, {2, 5}, {4, 6}, {6, 8}, {5, 9},
                                 {8, 10}, {9, 12}, {11, 13}, {0, 20}};
    std::cout << "earliest end: " << greedy_count(m, true) << '\n'
              << "earliest start: " << greedy_count(m, false) << '\n'
              << "brute force: " << brute_force(m) << '\n';
}
```
Output:
```text
earliest end: 5
earliest start: 1
brute force: 5
```

**Step 6 — Test.** *Conceptual:* the greedy keeps one variable, `free_from`; a meeting is taken only if it starts at or after it. *Weird code:* `x.start >= free_from` (not `>`) is what makes touching meetings compatible. *Hot spots:* the overlap test for half-open intervals is `a.start < b.end && b.start < a.end`. *Small cases:* the brute force agrees with earliest-end; earliest-start is the visible failure. *Special:* an empty list gives 0 for all three.

## Common misconceptions
- **"Every max/min problem is DP."** Greedy (intervals), BFS and Dijkstra (shortest paths) and heaps (top-K) solve many optimisation problems [S057].
- **"Sorted always means binary search."** Pairs on sorted data are two pointers in O(n); index-reporting tasks lose positions when you sort; peaks are binary-searchable without sortedness [S051].
- **"Small n means brute force is intended."** A small limit does not prove it [S056].
- **"One problem, one principle."** Many problems combine two rows (hash counts + heap, sort + two pointers) [S059].
- **"A principle is an algorithm."** It gives a method set; Steps 3–4 still design the algorithm [S005].
- **"Ordered maps and heaps are O(1) per operation."** They are O(log n) [S056].

## Summary
- Choose before coding: signals → table → two candidates → reject one with a reason [S005, S001, S041].
- The decision table maps signals to method sets P1–P10; extra rows: prefix sums, topological order, monotonic stack, sort + greedy [S059, S058, S032, S035].
- n decides what can pass: ~10⁸ simple operations per second and the n table [S056]; ask for n when it is missing.
- Every rule has a known failure: greedy and graph algorithms for some max/min problems, indices and non-monotone checks for "sorted", sorted input for "K" [S057, S051, S050].
- The proposal card condenses Steps 1–4; say it aloud before coding [S001, S002].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| Any statement: input shape, output shape, n, extra-space limit | Decision table row(s) + n table → two candidates [S059, S056] | Must fit ~10⁸ operations [S056] | The surface word ("maximum", "sorted", "K") contradicts the structure | The row the *structure* points to; reject the other with a counter-example [S057, S051] |

## Practice problems
1. **Teams of four.** n ≤ 15 friends with skill values; list every team of 4 whose skills sum to at least S. *Hint:* P3 — n is tiny and *all* teams are requested.
2. **Hottest days.** The 10 hottest days among 10⁵ readings. *Hint:* P1 — size-10 heap; a full sort is only rejected when the readings stream in.
3. **Score queries.** 10⁶ sorted scores and 10⁵ queries "how many scores are ≥ x?". *Hint:* P2 — one `lower_bound` per query.
4. **Repeating sequence.** A sequence is produced by applying a fixed function to the previous value. Does it repeat, and from which step? *Hint:* P10 — Floyd's tortoise and hare.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [215 Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) — P1
- [167 Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) — P2
- [78 Subsets](https://leetcode.com/problems/subsets/) — P3
- [102 Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) — P4
- [1 Two Sum](https://leetcode.com/problems/two-sum/) — P6
- [322 Coin Change](https://leetcode.com/problems/coin-change/) — P7
- [14 Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) — P8
- [141 Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) — P10

## Check questions

### L11-Q1
- subtopic: ST19
- type: mcq
- difficulty: 1
- question: **Which technique?** A weather buoy sends 10⁷ temperature readings, one at a time. The receiving chip can store only a few hundred numbers. When the transmission ends it must report the 50 highest readings. Which method set fits best?
- options: A) a min-ordered container capped at 50 items, replacing its smallest when a higher reading arrives B) store every reading, then sort descending and take 50 C) a max-ordered container of all readings, then remove the top 50 D) a DP table over prefixes of the readings
- answer: A
- grading: 1 = A. Only K = 50 items are needed and the data is a stream with tiny memory: a size-K min-heap keeps the current winners with its weakest on top, O(n log K) time and O(K) memory [S050]. B and C need all 10⁷ readings in memory (C is also O(n log n)) [S050]; D — "highest" is not an optimisation with interacting choices [S057].

### L11-Q2
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: **Which technique?** A courier has at most 18 parcels with integer weights. List every selection of parcels whose total weight is exactly W (each parcel used at most once). Which method set fits best?
- options: A) a table of reachable totals, then read off the answer B) recursive include/skip enumeration that abandons a branch once the running total exceeds W C) take the heaviest parcel that still fits, repeatedly D) sort the weights and move two indices inward
- answer: B
- grading: 1 = B. "List every selection" with n ≤ 18 is the all-arrangements signal: backtracking with pruning, at most 2¹⁸ · 18 ≈ 5·10⁶ steps [S052, S056]. A can count or decide existence but does not by itself list every selection [S036]. C is a greedy that misses selections. D finds pairs only [S033].

### L11-Q3
- subtopic: ST19
- type: true-false
- difficulty: 1
- question: A problem states "n ≤ 20". This proves that the intended solution is exponential in n.
- answer: False
- grading: 1 = False. A small limit makes 2ⁿ · n feasible [S056], but "small n is not a hint": it does not prove a slow solution is intended, and a polynomial method may exist [S056]. 0 = True.

### L11-Q4
- subtopic: ST19
- type: short
- difficulty: 2
- question: Using the course's n table, a problem has n ≤ 400 and a time limit of about one second. What is the largest polynomial running time (O(n^k), give k or the class) that is still feasible?
- answer: O(n³) — the table lists n ≤ 400 for cubic algorithms (400³ = 6.4·10⁷) [S056].
- accept: O(n^3) | O(n³) | n^3 | n³ | 3 | k=3 | cubic
- grading: 1 = O(n³); 0 = O(n²) (too cautious) or O(n⁴) (the table allows n⁴ only up to n ≈ 80) [S056].

### L11-Q5
- subtopic: ST19
- type: explain
- difficulty: 2
- question: A cashier pays an amount with coins of value 1, 5 and 8 (unlimited supply), using as few coins as possible. A colleague proposes "always take the largest coin that fits". Give an amount where this fails, the greedy and the optimal coin counts, and name the method that is always correct here and why it applies.
- answer: Amount 10: greedy takes 8 + 1 + 1 = 3 coins; optimal is 5 + 5 = 2 coins. (Also: 15 = 8+5+1+1 → 4 vs 5+5+5 → 3.) The correct method is DP: `best[a] = 1 + min over coins c ≤ a of best[a − c]`. It applies because the problem has optimal substructure (an optimal payment of a minus its last coin is optimal for the rest) and overlapping subproblems (the same remainders recur) [S057]. Greedy is only safe when a locally best choice is provably safe, which is not true for this coin system [S057]. O(A · c) time for amount A and c coin types.
- grading: 1 = a correct failing amount with both counts + DP with its recurrence or the two properties; 0.5 = correct counter-example but no justified alternative, or DP named without a counter-example; 0 = no valid counter-example.

### L11-Q6
- subtopic: ST19
- type: exercise
- difficulty: 2
- language: cpp
- question: Six machines must be split between two shifts so that the shift totals (in hours) are as equal as possible; print the smallest possible difference. n = 6, so the constraint allows checking every split. Implement `min_split_difference` by enumerating all 2ⁿ bitmasks (O(2ⁿ · n) time, O(1) extra space). A method that does not consider every split (e.g. greedy "give the next machine to the lighter shift") earns 0 even if it happens to print the right numbers.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long min_split_difference(const std::vector<int>& hours) {
      // TODO: try every mask; the machines with a set bit go to shift A
      (void)hours;
      return -1;
  }

  int main() {
      std::cout << "diff: " << min_split_difference({8, 6, 5, 4, 3, 1}) << '\n';
      std::cout << "diff: " << min_split_difference({10, 20, 15, 5, 25, 30}) << '\n';
      std::cout << "diff: " << min_split_difference({9}) << '\n';
  }
  ```
- expected:
  ```
  diff: 1
  diff: 5
  diff: 9
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <numeric>
  #include <vector>

  long long min_split_difference(const std::vector<int>& hours) {
      const long long total = std::accumulate(hours.begin(), hours.end(), 0LL);
      const std::size_t n = hours.size();
      long long best = total;
      for (unsigned mask = 0; mask < (1u << n); ++mask) {
          long long a = 0;
          for (std::size_t i = 0; i < n; ++i)
              if (mask & (1u << i)) a += hours[i];
          const long long d = total - 2 * a;               // |B - A| = |total - 2A|
          best = std::min(best, d < 0 ? -d : d);
      }
      return best;
  }

  int main() {
      std::cout << "diff: " << min_split_difference({8, 6, 5, 4, 3, 1}) << '\n';
      std::cout << "diff: " << min_split_difference({10, 20, 15, 5, 25, 30}) << '\n';
      std::cout << "diff: " << min_split_difference({9}) << '\n';
  }
  ```
- answer: Enumerate every mask from 0 to 2ⁿ − 1; the set bits form shift A with total a; the difference is |total − 2a|; keep the minimum. 2⁶ · 6 operations is trivial, and the n table allows this up to n ≈ 20 [S056]. Totals 27 → best 13/14 → 1; 105 with all multiples of 5 → 50/55 → 5; one machine → 9.
- grading: 1 = correct output by full enumeration (or an equivalent DP over totals); 0.5 = enumerates every split but with a slower O(2ⁿ · n²) inner loop, or a mask-range bug hidden by this data (e.g. skips the last mask); 0 = greedy, wrong output, or doesn't compile.

### L11-Q7
- subtopic: ST19
- type: explain
- difficulty: 3
- question: **Which technique?** You receive up to 10⁵ integers in arbitrary order (they may be negative and may repeat) and a target T. Return the positions (0-based, in the original order) of two different entries whose values add up to T, or report that none exist. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.
- answer: **Signals:** unsorted input; output is *original positions*; a pair with a sum; n ≤ 10⁵ rules out O(n²) = 10¹⁰ [S056]. **Method set:** hash map value → position, one pass (P6) [S039]. **Rejected:** sort + two pointers — sorting destroys the original positions (you would have to carry (value, index) pairs) and costs O(n log n), worse than one hash pass [S051]; the double loop is too slow for n = 10⁵ [S056]. **Algorithm:** 1) empty map; 2) for each i, look up T − a[i]; 3) if found, return (map[T − a[i]], i); 4) otherwise store a[i] → i; 5) after the loop, report none. **Complexity:** O(n) expected time, O(n) space [S039]. **Tests:** {4, −2, 7, 9}, T = 5 → (1, 2); {3, 3}, T = 6 → (0, 1) (same value, two positions — breaks a "store first, then look up" version); {1, 2}, T = 10 → none.
- grading: Extension rubric: 1 = signals, hash-map method set, a valid rejected alternative with reason, workable outline, O(n) time/O(n) space; 0.5 = correct method set but missing the rejection or complexity, or flawed outline (e.g. pairs an element with itself); 0 = wrong method set (e.g. binary search on unsorted data) or no workable algorithm. Sort + two pointers carrying indices is correct but suboptimal: at most 0.5.
