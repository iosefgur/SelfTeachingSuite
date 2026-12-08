---
id: L21
title: "Combining methods & proposing an algorithm"
subtopics: [ST29]
minutes: 45
prerequisites: [L11, L12, L13, L14, L15, L16, L17, L18, L19, L20]
---
> **Method card** (full version in L01) — every worked problem follows the six steps [S001] and CTCI's flowchart [S005]:
> 1 **Understand** (*Listen*) · 2 **Examples** (*Example*) · 3 **Break down & design** (*Brute force → Optimize → Walk through*)
> 4 **Analyze** (time + space, before code) · 5 **Implement** (*Implement*) · 6 **Test** (*Test*: conceptual → weird code → hot spots → small cases → special cases)
> **Proposal card** (L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.
> Today: no new principle. Real problems need **two or three** principles at once; you learn the common combinations, how to pick between two *valid* candidates, and how to recover when the first idea fails. Every program below also runs a brute-force checker.

## Objectives
By the end of this lesson you can:
1. **Name** the common two- and three-method combinations and the signal that calls for each.
2. **Produce** two valid candidate method sets for an unseen problem and **choose** by constraints, memory, output order, streaming and simplicity.
3. **Write** and say a complete proposal card in ≤ 10 minutes, then **implement** the chosen algorithm.
4. **Recover** when the first idea fails (specialise, generalise, auxiliary problem; "solve it incorrectly, then fix").

## Theory

### The proposal card under time pressure
An interview slot of about 45 minutes usually holds only one problem [S002], so the proposal has to be quick and audible. A budget that works (our suggestion, built on the steps of [S001, S005]):
- **2 min — signals.** Restate the task, ask for the sizes and limits (n, value range, memory, streaming) and edge cases [S001]; interview problems often omit constraints, so ask or state your assumption [S056].
- **3 min — candidates + rejection.** Say the brute force and its cost first [S005], then two candidate method sets from the decision table (L11) and why one loses.
- **5 min — outline + complexity.** 3–6 steps with the data structures named, then time/space in named variables (n, k, L…) checked against the n table [S056, S004].

Think out loud and take hints — interviewers expect both [S002]. Only then write code.

▶ Check: L21-Q1

### Common combinations
One problem often fits several principles at once — 3Sum is "sorting + two pointers", and the duplicate in a read-only array is "cycle detection *or* binary search" [S059]. The pairs you will meet most:

| Combination | Signal | Typical task | Sources |
|---|---|---|---|
| sort + two pointers | pairs/triples with a target sum, closest sum; order of output free | 3 values closest to a target | [S033] |
| hash count + size-K heap | "K most frequent", counts first, then top K | top K words or codes | [S050, S039] |
| BFS + heap = Dijkstra | shortest path with non-negative weights | cheapest route | [S031] |
| binary search on the answer + greedy check | "smallest maximum", "largest minimum", monotone feasibility | split into groups, place towers | [S051] |
| trie + DFS backtracking | many words searched along paths of a grid/graph | word search in a letter grid | [S054, S052] |
| prefix sums + hash map | contiguous stretches with a given sum, negatives allowed | count/longest stretch with sum T | [S058] |
| fast/slow + in-place reversal | middle of a list, then work on one half | palindrome list | [S055, S011] |
| sort + greedy | intervals: most compatible, fewest removals | interval scheduling | [S035] |
| topological order + DP over a DAG | dependencies + "earliest/longest/count" | task graph finish time | [S058, S036] |

Read the table both ways: a signal suggests a row, and a row's *precondition* (sorted, non-negative weights, monotone predicate, acyclic) must be checked against the statement before you commit.

▶ Check: L21-Q2, L21-Q3, L21-Q4, L21-Q5

### Choosing between valid candidates
Often two method sets both work. Decide with, in this order:
1. **The n table** — does it pass? n ≈ 10⁵ needs O(n log n) or better; n ≤ 400 allows O(n³) [S056]. A small limit does not *prove* that a slow solution is intended [S056].
2. **Memory** — O(1) extra space or a small device rules out hash sets and copies [S055, S056].
3. **Output order and identity** — sorting loses original indices, so "return the positions" needs pairs or a hash map (our derivation from [S051]).
4. **Online vs offline** — a stream cannot be sorted first; a size-K heap or a hash set works item by item [S050].
5. **Simplicity** — once a candidate reaches the BCR, stop improving time; work on space or keep the simpler code [S005].

▶ Check: L21-Q6

### When the first idea fails
Pólya's "devise a plan" phase lists the moves: **specialise** (try tiny cases), **generalise**, solve an **auxiliary problem** first, **work backwards**; if the plan stalls, go back one phase [S041]. CTCI adds "solve it *incorrectly*, then fix why it fails" — a wrong greedy often shows exactly which information a correct method must carry [S005]. Cost of a combination: phases done **one after another add** (sort O(n log n) + scan O(n) = O(n log n)); work done **for each** item of another phase **multiplies** (for each of n values a binary search = O(n log n); for each of n values a scan = O(n²)) [S004].

▶ Check: L21-Q1, L21-Q7

## Worked problems

### Worked problem 1 — Three values with total closest to a target

**Step 1 — Understand.** Input: n integers (may be negative, n ≥ 3) and a target. Output: the total of three values at different positions that is closest to the target, and the three values. Questions: is the input sorted? (no); may it be reordered? (yes — we work on a sorted copy); ties between two totals equally far away? (the data below has unique optima; otherwise ask). n up to a few thousand.

**Step 2 — Examples.** `{-4, 2, 7, -1, 5, 0}`, target 9 → 0 + 2 + 7 = 9 exactly. Target 20 → the largest total is 7 + 5 + 2 = 14, so 14. Edge inputs for Step 6: exactly three values; a target far below every total; all values equal.

**Step 3 — Break down & design.**
- *Signals:* "three values", "total closest to a target", n in the thousands, input unsorted but reorderable.
- *Candidates:* (a) brute force over all triples, O(n³); (b) **P2 + P6: sort, fix the first value, two pointers over the rest** [S033]; (c) P6 hash set of values, for each pair look up "target − a − b".
- *Rejected:* (c) answers only *exact* hits — a hash lookup cannot find the *closest* value; (a) is O(n³): n = 5000 gives about 2·10¹⁰ steps, far over the n table [S056].
- *BCR / outline:* we found no reason for anything below O(n²) here, so the target is O(n²). Sort; for each i, set lo = i + 1, hi = n − 1; compare the total with the best so far; move lo up if the total is too small, hi down if too large, stop on an exact hit. Invariant: moving a pointer only discards totals that are further from the target on that side (sorted order) [S033].

**Step 4 — Analyze.** Brute force O(n³) time, O(1) space. Chosen: sort O(n log n) **plus** n × O(n) scans = O(n²) time (sequential phases add, nested ones multiply [S004]); O(n) for the sorted copy.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdlib>
#include <iostream>
#include <vector>

struct Triple {
    int sum = 0;
    std::array<int, 3> values{};   // ascending
};

// Chosen: sort + fix one value + two pointers. O(n^2) time, O(n) for the sorted copy.
// Precondition: at least 3 values.
Triple closest_three(std::vector<int> v, int target) {
    std::sort(v.begin(), v.end());
    Triple best{v[0] + v[1] + v[2], {v[0], v[1], v[2]}};
    for (std::size_t i = 0; i + 2 < v.size(); ++i) {
        std::size_t lo = i + 1;
        std::size_t hi = v.size() - 1;
        while (lo < hi) {
            const int s = v[i] + v[lo] + v[hi];
            if (std::abs(s - target) < std::abs(best.sum - target)) best = {s, {v[i], v[lo], v[hi]}};
            if (s < target) ++lo;          // need a larger total
            else if (s > target) --hi;     // need a smaller total
            else return best;              // exact hit cannot be beaten
        }
    }
    return best;
}

// Checker: all triples, O(n^3). Fine for tests, far too slow for n = 10^4.
Triple brute_force(std::vector<int> v, int target) {
    std::sort(v.begin(), v.end());
    Triple best{v[0] + v[1] + v[2], {v[0], v[1], v[2]}};
    for (std::size_t i = 0; i < v.size(); ++i)
        for (std::size_t j = i + 1; j < v.size(); ++j)
            for (std::size_t k = j + 1; k < v.size(); ++k) {
                const int s = v[i] + v[j] + v[k];
                if (std::abs(s - target) < std::abs(best.sum - target)) best = {s, {v[i], v[j], v[k]}};
            }
    return best;
}

int main() {
    const std::vector<int> values{-4, 2, 7, -1, 5, 0};
    for (int target : {9, 20}) {
        const Triple t = closest_three(values, target);
        const Triple check = brute_force(values, target);
        std::cout << "target " << target << ": " << t.sum << " (" << t.values[0] << ' '
                  << t.values[1] << ' ' << t.values[2] << ")\n";
        if (check.sum != t.sum) std::cout << "MISMATCH: brute force found " << check.sum << '\n';
    }
}
```
Output:
```
target 9: 9 (0 2 7)
target 20: 14 (2 5 7)
```

**Step 6 — Test.** Conceptual: each `while` iteration moves one pointer, so the inner loop is O(n). Weird code: `hi = v.size() - 1` is safe only because n ≥ 3 — check that at the top in production code (the unsigned-underflow hot spot [S005]). Hot spots: the early `return` on an exact hit; `std::abs` of the difference can overflow for values near `INT_MAX` (use `long long` then). Small/special cases: the checker prints nothing on agreement — add a target of −100 (answer −5 = −4 − 1 + 0) and `{1, 1, 1}`.

### Worked problem 2 — Dictionary words in a letter grid

**Step 1 — Understand.** Input: a letter grid (rows `cat`, `ore`, `dog`) and a dictionary of W words. Output: every dictionary word that can be spelled by moving between side-adjacent cells (4 directions) without reusing a cell, each once, sorted. Questions: lowercase a–z only? (yes); can the same word be found several times? (report once); sizes? (grids up to 12 × 12, up to 3·10⁴ words of length ≤ 10).

**Step 2 — Examples.** `cat` (top row), `car` (c → a → r down), `core` (c → o → r → e), `dog` (bottom row), `rod` (r → o → d), `ore` (o → r → e) are found; `tea` fails (`e` has no neighbour `a`), `cog` fails (`o` below `c` has no neighbour `g`). Expected: `car cat core dog ore rod`. Edge inputs: a 1 × 1 grid; a word longer than the number of cells; a word needing a reused cell (`dod`).

**Step 3 — Break down & design.**
- *Signals:* "many words", "paths in a grid", "each cell once" — prefix queries along a path plus a search with undo.
- *Candidates:* (a) **P3 per word**: for each word, DFS from every cell matching it letter by letter — W × cells × (paths per start); (b) **P9 + P3: one trie of all words, then one DFS per cell that walks the trie alongside the grid**, abandoning a path as soon as it is not a prefix of any word [S054, S052].
- *Rejected:* (a) repeats the grid search for every word, even words sharing a prefix (`car`, `cat`, `core`); with W = 3·10⁴ that multiplies the whole search by W. The trie shares prefixes, so a path is walked once for all words that begin with it [S054].
- *BCR / outline:* we must at least read the dictionary and the grid. Build the trie (O(total letters)); for each cell, DFS(cell, trie node): stop if the letter has no trie child (prune [S052]); report and clear the word mark on a word end; mark the cell used, recurse into 4 neighbours, unmark (undo [S052]); finally sort the found words.

**Step 4 — Analyze.** With c cells and maximum word length L, one DFS from a cell visits at most 4·3^(L−1) paths (4 first moves, then at most 3 because you cannot step back onto the path — our bound). Candidate (a): O(W · c · 4·3^(L−1)) worst case. Trie: O(total letters) to build plus O(c · 4·3^(L−1)) — the W factor is gone, and pruning usually cuts far more. Space: the trie, O(total letters · 26) child slots, plus O(L) recursion depth.

**Step 5 — Implement.** The trie lives in an arena with index links (no recursive destruction — L04, L19).
```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <iostream>
#include <string>
#include <vector>

using Grid = std::vector<std::string>;

// Trie in an arena: children are indices (-1 = none); no recursive destruction.
struct TrieNode {
    std::array<int, 26> child;
    int word = -1;                 // index into the dictionary if a word ends here
    TrieNode() { child.fill(-1); }
};

struct Trie {
    std::vector<TrieNode> nodes{TrieNode{}};
    void insert(const std::string& w, int id) {
        int cur = 0;
        for (char ch : w) {
            const auto c = static_cast<std::size_t>(ch - 'a');
            if (nodes[static_cast<std::size_t>(cur)].child[c] == -1) {
                nodes[static_cast<std::size_t>(cur)].child[c] = static_cast<int>(nodes.size());
                nodes.emplace_back();      // may reallocate: we hold indices, not references
            }
            cur = nodes[static_cast<std::size_t>(cur)].child[c];
        }
        nodes[static_cast<std::size_t>(cur)].word = id;
    }
};

constexpr int kDr[4] = {-1, 1, 0, 0};
constexpr int kDc[4] = {0, 0, -1, 1};

bool inside(const Grid& g, int r, int c) {
    return r >= 0 && c >= 0 && r < static_cast<int>(g.size()) && c < static_cast<int>(g[0].size());
}

// One DFS per cell, pruned as soon as the path is not a prefix of any word.
void dfs(Grid& g, int r, int c, Trie& trie, int node, const std::vector<std::string>& dict,
         std::vector<std::string>& found) {
    const char ch = g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)];
    if (ch == '#') return;                                   // cell already on the path
    const int next = trie.nodes[static_cast<std::size_t>(node)].child[static_cast<std::size_t>(ch - 'a')];
    if (next == -1) return;                                  // prune: no word continues this way
    int& word = trie.nodes[static_cast<std::size_t>(next)].word;
    if (word != -1) {
        found.push_back(dict[static_cast<std::size_t>(word)]);
        word = -1;                                           // report each word once
    }
    g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = '#';
    for (int d = 0; d < 4; ++d)
        if (inside(g, r + kDr[d], c + kDc[d])) dfs(g, r + kDr[d], c + kDc[d], trie, next, dict, found);
    g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = ch;   // undo on the way back
}

std::vector<std::string> words_in_grid(Grid g, const std::vector<std::string>& dict) {
    Trie trie;
    for (std::size_t i = 0; i < dict.size(); ++i) trie.insert(dict[i], static_cast<int>(i));
    std::vector<std::string> found;
    for (int r = 0; r < static_cast<int>(g.size()); ++r)
        for (int c = 0; c < static_cast<int>(g[0].size()); ++c) dfs(g, r, c, trie, 0, dict, found);
    std::sort(found.begin(), found.end());
    return found;
}

// Checker (candidate 1): search every word separately from every cell.
bool match_from(Grid& g, int r, int c, const std::string& w, std::size_t i) {
    if (g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] != w[i]) return false;
    if (i + 1 == w.size()) return true;
    const char saved = g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)];
    g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = '#';
    bool ok = false;
    for (int d = 0; d < 4 && !ok; ++d)
        if (inside(g, r + kDr[d], c + kDc[d])) ok = match_from(g, r + kDr[d], c + kDc[d], w, i + 1);
    g[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = saved;
    return ok;
}

std::vector<std::string> brute_force(Grid g, const std::vector<std::string>& dict) {
    std::vector<std::string> found;
    for (const std::string& w : dict) {
        bool ok = false;
        for (int r = 0; r < static_cast<int>(g.size()) && !ok; ++r)
            for (int c = 0; c < static_cast<int>(g[0].size()) && !ok; ++c) ok = match_from(g, r, c, w, 0);
        if (ok) found.push_back(w);
    }
    std::sort(found.begin(), found.end());
    return found;
}

int main() {
    const Grid grid{"cat", "ore", "dog"};
    const std::vector<std::string> dict{"cat", "car", "core", "dog", "rod", "tea", "cog", "ore"};
    const std::vector<std::string> found = words_in_grid(grid, dict);
    for (std::size_t i = 0; i < found.size(); ++i) std::cout << (i ? " " : "") << found[i];
    std::cout << '\n';
    if (found != brute_force(grid, dict)) std::cout << "MISMATCH with the per-word search\n";
}
```
Output:
```
car cat core dog ore rod
```

**Step 6 — Test.** Conceptual: every change to the grid (`'#'`) is undone before `dfs` returns [S052]. Weird code: `int& word` refers into `trie.nodes`, which is safe only because nothing is inserted during the search (insertion may reallocate the vector). Hot spots: clearing `word` prevents `rod` from being reported twice (it can be spelled along two paths); empty dictionary words would mark the root — reject them at the top. Small/special cases: a 1 × 1 grid `a` with dictionary `a, aa` → `a`; `dod` must not be found (the grid has only one `d`, which would be reused).

### Worked problem 3 — Earliest finish of a task graph with unlimited workers

**Step 1 — Understand.** Input: n tasks with durations `{3, 2, 4, 1, 5, 2}` and dependency edges a → b ("b may start only after a finishes"): 0→2, 1→2, 1→3, 2→4, 3→4, 3→5. Unlimited workers. Output: the earliest time all tasks are done and one critical path (a chain of tasks whose durations add up to that time). Questions: can the dependencies contain a cycle? (then no schedule exists — report it); integer durations? (yes); n up to 10⁵, edges up to 2·10⁵.

**Step 2 — Examples.** By hand, finish(v) = duration(v) + the latest finish among its prerequisites: f0 = 3, f1 = 2, f2 = 4 + max(3, 2) = 7, f3 = 1 + 2 = 3, f4 = 5 + max(7, 3) = 12, f5 = 2 + 3 = 5. Answer 12; the path is 0 → 2 → 4 (3 + 4 + 5). Edge inputs: no edges (answer = the longest single task); a chain; a cycle.

**Step 3 — Break down & design.**
- *Signals:* "after … finishes" (dependencies → directed graph), "earliest time all are done" (a longest-path value), n ≈ 10⁵.
- *Candidates:* (a) try schedules / orders of the tasks — exponential (n! orders); (b) **P4 + P7: topological order [S058] + DP "finish = duration + max finish of predecessors" [S036]**; (c) repeat "relax every edge" until nothing changes — correct, O(n · e).
- *Rejected:* (a) is hopeless beyond n ≈ 10 [S056]; (c) is O(n · e) ≈ 2·10¹⁰ for the stated sizes [S056] — we keep it only as the checker. The DP is valid because the graph is acyclic: in topological order every predecessor is final before it is used (the DFS order exists only for a DAG [S058]).
- *BCR / outline:* every task and edge must be read: O(n + e). (1) adjacency lists; (2) DFS with white/grey/black marks — a grey neighbour means a cycle (our colour check, as in CTCI's build order [S013, S058]); (3) reverse the finish order; (4) relax `finish[w] = max(finish[w], finish[v] + duration[w])` along it, remembering the best predecessor; (5) the maximum finish and its predecessor chain give the answer and the critical path.

**Step 4 — Analyze.** Chosen: O(n + e) time, O(n + e) space (plus O(n) recursion depth — make the DFS iterative for very deep chains, L17). Checker: O(n · e) time, O(n) space.

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <utility>
#include <vector>

struct Schedule {
    bool ok = false;          // false: the graph has a cycle
    int finish = 0;
    std::vector<int> critical;
};

enum class Mark { White, Grey, Black };

// DFS finish order; a grey neighbour means a back edge, i.e. a cycle.
bool visit(int v, const std::vector<std::vector<int>>& out, std::vector<Mark>& mark, std::vector<int>& order) {
    mark[static_cast<std::size_t>(v)] = Mark::Grey;
    for (int w : out[static_cast<std::size_t>(v)]) {
        if (mark[static_cast<std::size_t>(w)] == Mark::Grey) return false;
        if (mark[static_cast<std::size_t>(w)] == Mark::White && !visit(w, out, mark, order)) return false;
    }
    mark[static_cast<std::size_t>(v)] = Mark::Black;
    order.push_back(v);
    return true;
}

// Topological order + DP: finish(v) = duration(v) + max finish of its predecessors. O(n + e).
Schedule earliest_finish(const std::vector<int>& duration, const std::vector<std::pair<int, int>>& edges) {
    const std::size_t n = duration.size();
    std::vector<std::vector<int>> out(n);
    for (const auto& [a, b] : edges) out[static_cast<std::size_t>(a)].push_back(b);
    std::vector<Mark> mark(n, Mark::White);
    std::vector<int> order;
    for (std::size_t v = 0; v < n; ++v)
        if (mark[v] == Mark::White && !visit(static_cast<int>(v), out, mark, order)) return {};
    std::reverse(order.begin(), order.end());

    std::vector<int> finish(n, 0), best_pred(n, -1);
    for (std::size_t v = 0; v < n; ++v) finish[v] = duration[v];
    for (int v : order)                                   // predecessors are final before v is used
        for (int w : out[static_cast<std::size_t>(v)]) {
            const int candidate = finish[static_cast<std::size_t>(v)] + duration[static_cast<std::size_t>(w)];
            if (candidate > finish[static_cast<std::size_t>(w)]) {
                finish[static_cast<std::size_t>(w)] = candidate;
                best_pred[static_cast<std::size_t>(w)] = v;
            }
        }
    Schedule s;
    s.ok = true;
    const auto last = std::max_element(finish.begin(), finish.end());
    s.finish = *last;
    for (int v = static_cast<int>(last - finish.begin()); v != -1; v = best_pred[static_cast<std::size_t>(v)])
        s.critical.push_back(v);
    std::reverse(s.critical.begin(), s.critical.end());
    return s;
}

// Checker: relax every edge n times (no ordering needed). O(n * e).
int brute_force(const std::vector<int>& duration, const std::vector<std::pair<int, int>>& edges) {
    std::vector<int> finish(duration);
    for (std::size_t round = 0; round < duration.size(); ++round)
        for (const auto& [a, b] : edges)
            finish[static_cast<std::size_t>(b)] = std::max(finish[static_cast<std::size_t>(b)],
                finish[static_cast<std::size_t>(a)] + duration[static_cast<std::size_t>(b)]);
    return *std::max_element(finish.begin(), finish.end());
}

int main() {
    const std::vector<int> duration{3, 2, 4, 1, 5, 2};
    const std::vector<std::pair<int, int>> edges{{0, 2}, {1, 2}, {1, 3}, {2, 4}, {3, 4}, {3, 5}};
    const Schedule s = earliest_finish(duration, edges);
    std::cout << "earliest finish: " << s.finish << '\n';
    std::cout << "critical path:";
    for (int v : s.critical) std::cout << ' ' << v;
    std::cout << '\n';
    if (brute_force(duration, edges) != s.finish) std::cout << "MISMATCH with the relaxation checker\n";
}
```
Output:
```
earliest finish: 12
critical path: 0 2 4
```

**Step 6 — Test.** Conceptual: the DP reads `finish[v]` only after all edges into v have been relaxed — true because v comes after all its predecessors in the reversed DFS finish order [S058]. Weird code: `return {}` on a cycle yields `ok == false` — the caller must check it (this `main` knows the graph is acyclic). Hot spots: the critical path follows `best_pred` with a strict `>` so ties keep the first predecessor found (the path here is unique); the checker's n rounds are more than enough, because a path in a DAG has at most n − 1 edges. Small/special cases: no edges → the largest duration; add the edge 4 → 1 to see the cycle report.

## Common misconceptions
- **"A problem has exactly one principle."** Many fit two rows of the table — 3Sum is sorting *and* two pointers [S059].
- **"The first workable idea is the answer."** Compare it with the BCR; if it is above, keep optimising, if it reaches it, stop and simplify [S005].
- **"Constraints don't matter in interviews."** They decide which candidate passes; if none are given, ask or state your assumption [S056].
- **"Combined cost = the cost of the most famous part."** Sequential phases add, nested ones multiply: sort + scan is O(n log n), but a scan for each element is O(n²) [S004].

## Summary
- Budget the proposal: signals (with sizes and limits), two candidates + one rejection, outline + complexity — and say it out loud [S001, S002, S005].
- Learn the combinations as rows "signal → method set": sort + two pointers, hash + heap, BFS + heap, answer search + greedy, trie + DFS, prefix + hash, fast/slow + reversal, sort + greedy, topological order + DP [S033, S050, S031, S051, S054, S058, S055, S035, S036].
- Choose between valid candidates by the n table, memory, output order, online vs offline, then simplicity [S056, S051, S050, S005].
- When stuck: specialise, generalise, auxiliary problem, work backwards; or solve it incorrectly and fix [S041, S005].
- Compute combined costs correctly: add sequential phases, multiply nested ones [S004].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| a statement that triggers **two** table rows (e.g. "closest total" + reorderable input; "many words" + "paths in a grid"; "after … finishes" + "earliest time") | the combined set from *Common combinations*, preconditions checked [S059] | sum of sequential phases, product of nested ones [S004] | a precondition fails (unsorted and indices needed, negative weights, non-monotone check, a cycle) or the n table rejects the cost | the next valid candidate in the table; brute force as a checker [S005, S056] |

## Practice problems
1. *Busy error codes.* A log has lines (hour, error code). For every hour, report the K most frequent codes, ties by code. Hint: group by hour, hash counts, then a size-K heap per group (hash + heap).
2. *Machines in order.* n jobs with given durations must be processed in the given order by k machines, each taking one contiguous block. Minimise the time until the busiest machine finishes. Hint: binary search on the answer + greedy check.
3. *Sensor segments.* Count the contiguous segments of a sensor log whose sum is a multiple of m. Hint: prefix sums modulo m + a hash map of remainder counts.
4. *Alien alphabet.* Given word pairs known to be in alphabetical order of an unknown alphabet, recover a letter order or report that none exists. Hint: build a graph from the first differing letters, then a topological order with a cycle check.

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [15 3Sum](https://leetcode.com/problems/3sum/) (Medium)
- [347 Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (Medium)
- [1011 Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/) (Medium)
- [212 Word Search II](https://leetcode.com/problems/word-search-ii/) (Hard)
- [560 Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) (Medium)
- [234 Palindrome Linked List](https://leetcode.com/problems/palindrome-linked-list/) (Easy)
- [139 Word Break](https://leetcode.com/problems/word-break/) (Medium)
- [207 Course Schedule](https://leetcode.com/problems/course-schedule/) (Medium)

## Check questions

### L21-Q1
- subtopic: ST29
- type: short
- difficulty: 1
- question: A solution first sorts m intervals by start time, then, for each of the m intervals, runs one binary search over the sorted list. What is its total time complexity in Big O (use m)?
- answer: O(m log m) — the sort is O(m log m); the second phase is m searches × O(log m) each = O(m log m) (nested: multiply); the two phases run one after the other, so they add: O(m log m) + O(m log m) = O(m log m) [S004].
- accept: O(m log m) | m log m | O(m*log m) | O(m log(m)) | O(mlogm)
- grading: 1 = O(m log m); 0.5 = O(m log m + log m) or a correct but unsimplified sum; 0 = O(m² log m) (multiplying sequential phases) or O(log m).

### L21-Q2
- subtopic: ST29
- type: mcq
- difficulty: 2
- question: **Which technique?** A climbing wall is mapped as a 300 × 300 grid of hold heights. A climber moves between side-adjacent holds in any of 4 directions. The effort of a route is the largest height difference between two consecutive holds on it. Report the smallest possible effort of a route from the top-left to the bottom-right hold. Which method set fits best?
- options: A) binary search over the effort value + a breadth-first reachability check that only uses steps whose height difference is within that value B) a table over cells filled row by row, each cell computed from its upper and left neighbours C) breadth-first search for the route with the fewest moves, then report that route's effort D) depth-first enumeration of every simple route, keeping the best effort
- answer: A
- grading: 1 = A — "smallest possible maximum" with a monotone feasibility test ("can I reach the goal using only steps ≤ E?" stays true as E grows) is binary search on the answer [S051], and the check is BFS reachability, O(cells) [S031]; total O(cells · log H) for height range H. (A Dijkstra variant that minimises the maximum step instead of the sum is also valid.) B assumes moves only right/down — routes here may go up and left. C optimises the number of moves, not the effort. D is exponential in the 90,000 cells [S056]. 0 = any other option.

### L21-Q3
- subtopic: ST29
- type: explain
- difficulty: 2
- question: **Which technique?** A conference has up to 100,000 talks, each with a start and an end minute (a talk ending at minute 600 and another starting at minute 600 do not overlap). Find the smallest number of rooms such that no two overlapping talks share a room. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.
- answer: **Signals:** intervals; "smallest number of rooms"; n = 10⁵ → O(n log n) target [S056]; when a talk starts we need to know whether some room is already free, i.e. the earliest end among the rooms in use. **Method set:** sort by start + min-heap of the end times of rooms in use (sort + heap) [S035, S050, S018]. (Also valid: sort starts and ends separately and sweep with two pointers, counting talks in progress.) **Rejected:** "minimum ⇒ DP" — there is no useful subproblem structure, and a local rule suffices [S057]; pairwise overlap checks are O(n²) = 10¹⁰ [S056]. **Algorithm:** (1) sort talks by start; (2) keep a min-heap of end times (`std::priority_queue` with `std::greater<>`); (3) for each talk, if the heap is non-empty and its top ≤ the start, pop it (that room is reused); (4) push the talk's end; (5) the answer is the heap size at the end (it never shrinks: each step pops at most one and pushes one). **Complexity:** O(n log n) time, O(n) space. **Tests:** [0,30], [5,10], [15,20] → 2; [10,20], [20,30] → 1 (touching ends — the `≤` matters); three identical talks → 3.
- grading: Which-technique rubric — 1 = signals, sort + min-heap of end times (or the start/end sweep), a valid rejection with reason, workable outline including the reuse test with `≤`, O(n log n)/O(n), two tests; 0.5 = correct method set but missing the rejection or complexity, or a flawed reuse condition; 0 = DP, a max-heap of starts, or no workable algorithm.

### L21-Q4
- subtopic: ST29
- type: explain
- difficulty: 2
- question: **Which technique?** A shop has sales figures (positive integers) for up to 100,000 consecutive days. You receive up to 100,000 target amounts X; for each one, report the first day on which the running total of sales since day 1 reaches at least X, or −1 if it never does. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.
- answer: **Signals:** running totals from day 1 (prefix sums); sales are positive, so the running totals are strictly increasing — a sorted array appears although none was given; many queries (q = 10⁵) on the same data; "first day with total ≥ X" = a lower bound. **Method set:** prefix sums [S058] + binary search (`std::lower_bound`) on the prefix array [S051]. **Rejected:** scanning from day 1 for every query — O(n · q) = 10¹⁰ steps, too slow [S056]; a hash map from total to day answers only *exact* totals, not "at least X". **Algorithm:** (1) build `prefix[i]` = sales of days 1..i in 64-bit integers; (2) for each X, `it = lower_bound(prefix.begin(), prefix.end(), X)`; (3) report `it - begin + 1` (1-based day) or −1 if `it == end`. **Complexity:** O(n + q log n) time, O(n) space. **Tests:** sales {4, 1, 3}: X = 4 → day 1 (equal counts), X = 5 → day 2, X = 9 → −1; X ≤ 0 → day 1 (state the assumption). Note: if zero-sale days were allowed the prefix would be non-decreasing — `lower_bound` still returns the *first* day, which is what we want.
- grading: Which-technique rubric — 1 = notices the running totals are sorted, prefix sums + lower_bound, a valid rejection with reason, outline, O(n + q log n), two tests; 0.5 = correct set but missing the rejection/complexity, or uses upper_bound (off by one on equal totals); 0 = per-query scan as the final answer, or a hash map of exact totals.

### L21-Q5
- subtopic: ST29
- type: explain
- difficulty: 3
- question: **Which technique?** Up to 100,000 candidate positions (integers up to 10⁹, unsorted, possibly repeated) are marked along a road. Exactly c radio towers must be placed on candidate positions so that the smallest distance between any two towers is as large as possible. Report that distance. Write the proposal card: signals, method set, one rejected alternative and why, algorithm in 3–6 steps, time/space, two tests.
- answer: **Signals:** "smallest distance … as large as possible" (maximise a minimum); feasibility is monotone — if towers can be d apart they can also be d − 1 apart; positions unsorted; n = 10⁵, values 10⁹ → O(n log n)-ish. **Method set:** sort + binary search on the answer + greedy feasibility check [S051] (three methods). **Rejected:** DP over (position, towers placed) is O(n² · c) or worse, and backtracking over C(n, c) subsets is exponential [S056]; "maximum ⇒ DP" is a slogan, not a rule [S057]. **Algorithm:** (1) sort the positions; (2) `feasible(d)`: place a tower at the first position, then at each next position ≥ last + d; true if at least c towers fit (greedy is safe: putting each tower as far left as allowed never hurts the later ones); (3) binary search the largest d in [0, max − min] with `feasible(d)` true (keep the invariant "lo feasible, hi + 1 infeasible"); (4) return it. **Complexity:** O(n log n + n log R), R = max − min ≤ 10⁹ (≈ 30 checks), O(1) extra space beyond the sort. **Tests:** {9, 1, 8, 4, 2}, c = 3 → 3 (1, 4, 8); c = 2 → 8; repeated positions with c larger than the distinct count → 0.
- grading: Which-technique rubric — 1 = sort + answer search + greedy check with the monotonicity argument, a valid rejection, outline, O(n log n + n log R), two tests; 0.5 = correct set but no monotonicity argument, missing complexity, or forgets to sort; 0 = DP/backtracking as the final method or binary search over positions with no feasibility test.

### L21-Q6
- subtopic: ST29
- type: explain
- difficulty: 2
- question: To decide whether two values at different positions of an array of n = 10⁶ integers sum to T, two candidates are valid: (A) a hash set of the values seen so far, one pass; (B) sort, then two pointers from both ends. Give the time and extra space of each, then choose one for each situation and justify: (i) memory is tight and the array may be reordered; (ii) the two **original positions** must be returned and the array is read-only; (iii) the values arrive as a stream and you must answer as soon as a pair exists.
- answer: (A) O(n) expected time, O(n) extra space [S039]; (B) O(n log n) time for the sort + O(n) scan [S033], O(1) extra space if sorted in place (apart from the sort's own stack). (i) B: in-place sort + two pointers uses O(1) extra memory; O(n log n) is fine for 10⁶ [S056]. (ii) A, storing value → index in a hash map: sorting would lose the original positions (sorting a copy of (value, index) pairs works too but costs O(n) space *and* O(n log n) time — no better than A) [S051]. (iii) A: a stream cannot be sorted before it ends; with a hash set each arriving value x is checked for T − x at once (online) [S050]. General rule: when both reach the needed complexity, pick the one whose constraints (memory, order, online) the statement imposes [S005, S056].
- grading: 1 = both complexities correct AND the three choices with valid reasons (memory, lost indices, streaming); 0.5 = complexities correct and two of three choices justified; 0 = claims one candidate is always better or wrong complexities.

### L21-Q7
- subtopic: ST29
- type: exercise
- difficulty: 3
- language: cpp
- question: Split the array `{4, 9, 3, 8, 2, 6, 7, 5}` into m contiguous, non-empty groups (keeping the order) so that the largest group sum is as small as possible. Print that smallest possible largest sum for m = 2, 3 and 4, one line `m=<m>: <value>` each. Required: **O(n log S) time** (S = total of the values) and O(1) extra space — combine two methods; trying all split points is not accepted.
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  long long min_largest_sum(const std::vector<int>& a, int m) {
      // TODO: O(n log S) time, O(1) extra space
      (void)a; (void)m;
      return 0;
  }

  int main() {
      const std::vector<int> a{4, 9, 3, 8, 2, 6, 7, 5};
      for (int m : {2, 3, 4}) std::cout << "m=" << m << ": " << min_largest_sum(a, m) << '\n';
  }
  ```
- expected:
  ```
  m=2: 24
  m=3: 16
  m=4: 13
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <numeric>
  #include <vector>

  // Greedy check: how many contiguous groups are needed if no group may exceed `cap`?
  int groups_needed(const std::vector<int>& a, long long cap) {
      int groups = 1;
      long long current = 0;
      for (int x : a) {
          if (current + x > cap) {        // start a new group
              ++groups;
              current = 0;
          }
          current += x;
      }
      return groups;
  }

  // Binary search on the answer: "m groups suffice with limit cap" is monotone in cap.
  // O(n log S) time, O(1) extra space. Precondition: values > 0, 1 <= m <= n.
  long long min_largest_sum(const std::vector<int>& a, int m) {
      long long lo = *std::max_element(a.begin(), a.end());          // feasible iff cap >= lo ...
      long long hi = std::accumulate(a.begin(), a.end(), 0LL);       // ... and always feasible here
      while (lo < hi) {
          const long long mid = lo + (hi - lo) / 2;
          if (groups_needed(a, mid) <= m) hi = mid;
          else lo = mid + 1;
      }
      return lo;
  }

  int main() {
      const std::vector<int> a{4, 9, 3, 8, 2, 6, 7, 5};
      for (int m : {2, 3, 4}) std::cout << "m=" << m << ": " << min_largest_sum(a, m) << '\n';
  }
  ```
- answer: Binary search on the answer + greedy check [S051]: for a limit `cap`, fill groups left to right and open a new group when the next value would exceed `cap`; the number of groups needed only decreases as `cap` grows, so search the smallest `cap` in [max value, total] with `groups_needed(cap) ≤ m` (using fewer than m groups is fine — any group with ≥ 2 values can be split further). Splits: m = 2 → {4 9 3 8} {2 6 7 5} = 24 | 20; m = 3 → {4 9 3} {8 2 6} {7 5} = 16 | 16 | 12; m = 4 → {4 9} {3 8 2} {6 7} {5} = 13 | 13 | 13 | 5. Cost: O(n) per check × O(log S) checks.
- grading: 1 = output matches with answer search + greedy check (O(n log S)); 0.5 = output matches with DP over split points (O(m · n²)) or by trying all splits; 0 = wrong output (typical: lower bound 0 or `mid` rounding that loops forever) or doesn't compile.
