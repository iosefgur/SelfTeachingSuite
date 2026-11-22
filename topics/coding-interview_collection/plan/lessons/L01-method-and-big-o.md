---
id: L01
title: "The method & Big O"
subtopics: [ST01, ST02, ST18]
minutes: 60
prerequisites: []
---
> **Method card** (used in every lesson of this course)
> 1 Understand (CTCI *Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*)
> 4 Analyze (Big O of brute force and plan, before code) · 5 Implement (*Implement*) · 6 Test (*Test*: concept → weird code → hot spots → small → special)
> Defined in this lesson; later lessons only point back here [S001, S005].

## Objectives
By the end you can:
- **apply** the 6 steps to a problem and **name** the CTCI flowchart step each corresponds to;
- **state** a brute force with its Big O, then **improve** it with BUD and **argue** about the best conceivable runtime (BCR);
- **derive** Big O for loops (add vs multiply, several variables, halving loops) and for recursion (branches^depth; space = maximum depth);
- **distinguish** industry Big O from academic O/Θ/Ω, and best/worst/expected case from those bounds;
- **explain** what interviewers evaluate besides the final answer.

## Theory

### The 6 steps and the CTCI flowchart
The course's backbone is a six-step method: **Understand → Explore examples → Break down & design → Analyze complexity → Implement → Test/debug/refactor**. Its central message is "do not jump straight into code" [S001]. CTCI's interview flowchart has seven steps (Listen, Example, Brute force, Optimize, Walk through, Implement, Test), and they map onto the six steps almost one to one [S001, S005]:

| 6-step method [S001] | CTCI flowchart [S005] | What CTCI adds |
|---|---|---|
| 1 Understand | Listen | Every detail (*sorted*, *called repeatedly*) is probably there for a reason and is often needed for the optimal solution; if stuck, check that you used every detail; ask clarifying questions |
| 2 Examples | Example | The example must be **specific**, **big enough** (most are about 50 % too small) and **not a special case** |
| 3 Break down & design | Brute force → Optimize → Walk through | State a brute force first, then optimize with named techniques; walk through variables before coding; English for-loops as pseudocode are "just sloppy code" |
| 4 Analyze | (throughout) + BCR | Complexity drives the whole optimize loop instead of being a single gate |
| 5 Implement | Implement | Modular code, error checks, good names, pretend helpers exist and fill them in later |
| 6 Test | Test | Ordered plan: conceptual read-through → weird-looking code → hot spots → small cases → special cases; find the root cause of a bug before patching |

The steps are not strictly linear: analysis often sends you back to design, and testing sends you back to design or code [S001]. Pólya's classic four phases — understand the problem, devise a plan, carry it out, look back — are an independent confirmation that this shape is not arbitrary; his "look back" maps onto testing and optimizing [S041].

**Example size — the two sources reconciled.** The user's note says "start simple"; CTCI says small or special examples hide the pattern [S001, S005]. Both hold if you use a **big, generic example to discover** the algorithm and **small and edge examples to test** it [S001, S005].

▶ Check: L01-Q1

### Optimize & solve techniques and the BCR
CTCI names five techniques for step 3 [S005]:
- **BUD** — look for **B**ottlenecks (one dominating step, or a search repeated inside a loop), **U**nnecessary work and **D**uplicated work.
- **DIY** — solve a big concrete example by hand, then reverse-engineer what your brain did, including its shortcuts.
- **Simplify & generalize** — relax a constraint (for example the data type), solve that, then adapt.
- **Base case & build** — solve n = 1, then n = 2, then build n = 3 from earlier results; it leads naturally to recursion.
- **Data-structure brainstorm** — walk through the structures (list, array, tree, heap, hash table…) and ask whether each helps.

Other moves from the same flowchart: look for unused information, trade space for time, precompute or sort the data, use a hash table [S005].

The **best conceivable runtime (BCR)** is the best time you can imagine for the *problem*, judged from its inputs and outputs — for example, you must at least read every element [S005]. It is **unrelated to best-case runtime**, and it may not be achievable. It helps in three ways: it is a target; any work at or below it is "free" (an O(n) hash-table build when the BCR is O(n)); and once you reach it you stop improving time and work on space instead [S005]. CTCI's advice on runtimes: "Derive, don't guess." [S005]

▶ Check: L01-Q2

### Big O rules
Big O describes the **rate of growth**, not the speed: an O(1) method can lose to an O(n) one on small inputs and still win for large ones [S004]. The rules [S004]:
- **Drop constants**: O(2n) is O(n). Counting individual instructions is pointless at this level.
- **Drop non-dominant terms**: O(n² + n) → O(n²). But a **sum of different variables stays**: O(b² + a) cannot be simplified without knowing how a and b relate.
- **Add vs multiply**: "do A, then do B" is O(A + B); "for each A, do B" is O(A·B).
- **Name variables by meaning**: nested loops over two different arrays are O(a·b), not O(n²) [S004]. Sorting each of a strings (length ≤ s) and then the array is O(a·s(log a + log s)), because each string comparison costs O(s) [S004].

**Academic vs industry meaning.** Formally, O(f(n)) is a *set*: all g(n) with g(n) ≤ c·f(n) for some c > 0 and all n ≥ n₀ [S038]. In that sense O is an upper bound (printing an array is also O(n²)), Ω a lower bound and Θ a tight bound. In industry and in interviews "Big O" means the **tightest** description, close to academic Θ [S004]. This course grades answers in the industry sense unless a question says otherwise.

**Cases are not bounds.** Best, worst and expected case describe *inputs*; O, Ω and Θ describe *bounds*. They are unrelated: "best case = Ω, worst case = O" is wrong [S004]. Which inputs are best or worst also depends on the implementation — quicksort's cases change with its partition scheme (details in L08) [S004, S037].

▶ Check: L01-Q4, L01-Q5

### Logs, recursion and space
- If every step **halves** the problem, k steps satisfy 2^k = n, so k = log₂ n (binary search, a balanced-BST lookup) [S004].
- The **base of a log does not matter** in Big O (a constant factor), but the **base of an exponent does**: 8ⁿ = 2³ⁿ differs from 2ⁿ by the non-constant factor 2²ⁿ [S004].
- A recursive function that calls itself **twice** on n − 1 builds a call tree with 2^(n+1) − 1 nodes: O(2ⁿ), not O(n²). In general, time ≈ O(branches^depth) [S004].
- **Space counts the stack, not the calls**: the same function uses only O(n) space, because only one root-to-leaf path is on the stack at a time. n calls made one after another from a loop use O(1) stack [S004]. C and C++ do not guarantee tail-call elimination, so deep recursion really consumes stack [S004].
- For estimates, memorise powers of two: 2¹⁰ ≈ a thousand (KB), 2²⁰ ≈ a million (MB), 2³⁰ ≈ a billion (GB), 2³² ≈ 4 billion, 2⁴⁰ ≈ a trillion (TB) [S005].

▶ Check: L01-Q6

### How you are judged
Answers are not simply right or wrong. Interviewers weigh how optimal your solution is, how long it took, how much help you needed and how good your code is — **relative to other candidates** who got the same question [S005, S002]. Usually only about one problem fits in a 45-minute slot, and the overall judgement is a gut feeling, not a points system [S002]. So: **think out loud**, accept hints (they are normal), and if you have heard the question before, say so — it is honest and earns credit [S002, S005]. Experienced candidates still get algorithm questions, and their design and "hardest bug" answers are judged against their experience [S002].

▶ Check: L01-Q7

## Worked problems

### Worked problem 1 — Pair with a given sum
**Step 1 — Understand.** Input: an array of integers and a target. Output: the indices of two *different* elements that add up to the target, or "no pair". Clarifying questions an interviewer expects [S001, S005]: Can values be negative? (yes) Duplicates? (yes) May one element be used twice? (no — `{4}` with target 8 has no pair) Return which pair if several exist? (any; we return the first found while scanning left to right) Is the array sorted? (no — if it were, that detail would matter).

**Step 2 — Examples.** Design example `{3, 8, 1, 6}`, target 7: 3 needs 4 (not seen), 8 needs −1, 1 needs 6 (not seen yet), 6 needs 1 — seen at index 2 → pair (2, 3). Note what your head did: for each value you asked "have I already seen its complement?" — that question is the algorithm [S001]. Edge inputs kept for step 6: empty array, single element equal to half the target, negatives [S001].

**Step 3 — Break down & design.** *Brute force:* check every pair i < j — O(n²) time, O(1) space [S001]. *Optimize (data-structure brainstorm):* the bottleneck is the inner linear search for the complement; a hash map from value → index answers "seen it?" in O(1) average [S005, S001]. *BCR:* every element must be read at least once, so O(n) — the hash solution reaches it [S005]. *Walk-through:* one pass; before inserting `a[i]`, look up `target − a[i]`; inserting *after* the lookup is what prevents using one element twice.

**Step 4 — Analyze.** Brute force O(n²) time / O(1) space; hash map O(n) average time / O(n) space, with n = array length [S001, S004].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <optional>
#include <unordered_map>
#include <utility>
#include <vector>

using IndexPair = std::pair<std::size_t, std::size_t>;

// Returns indices (i, j), i < j, with a[i] + a[j] == target, or nullopt.
std::optional<IndexPair> pair_with_sum(const std::vector<int>& a, long long target) {
    if (a.size() < 2) return std::nullopt;                    // edge cases first
    std::unordered_map<long long, std::size_t> seen;         // value -> index
    for (std::size_t i = 0; i < a.size(); ++i) {
        long long need = target - a[i];                      // long long: no overflow
        if (auto it = seen.find(need); it != seen.end())
            return IndexPair{it->second, i};
        seen.emplace(a[i], i);                               // insert AFTER lookup
    }
    return std::nullopt;
}

void report(const std::vector<int>& a, long long target) {
    if (auto p = pair_with_sum(a, target))
        std::cout << "pair: " << p->first << ' ' << p->second << '\n';
    else
        std::cout << "no pair\n";
}

int main() {
    report({3, 8, 1, 6}, 7);   // design example
    report({}, 7);             // empty
    report({4}, 8);            // must not reuse the single element
    report({-2, 5, 9}, 7);     // negatives
}
```
Output:
```
pair: 2 3
no pair
no pair
pair: 0 2
```

**Step 6 — Test.** *Conceptual:* each line does what the walk-through says; `find` uses `it->second`, the earlier index. *Weird code:* none — no `size() - 1`. *Hot spots:* the lookup-before-insert order (swap them and `{4}`, target 8, would wrongly return (0, 0)); `target - a[i]` computed in `long long` so it cannot overflow `int`. *Small and special cases:* the four calls in `main` [S005]. Refactor: none needed.

### Worked problem 2 — Count pairs with difference k (BUD bottleneck)
**Step 1 — Understand.** Input: an array of **distinct** integers and k > 0. Output: how many unordered pairs {x, y} have y − x = k. Questions: are values distinct? (yes — otherwise ask whether equal pairs count twice) Is k positive? (yes) Is the array sorted? (no) [S001, S005]

**Step 2 — Examples.** `{4, 10, 6, 1, 8, 3, 13}`, k = 3 (big enough, unsorted, not special). By hand: 1→4 ✓, 3→6 ✓, 4→7 ✗, 6→9 ✗, 8→11 ✗, 10→13 ✓, 13→16 ✗ → **3**. The mental move was "for each x, is x + k present?" [S005]. Edge inputs: empty, no pair, k larger than every gap.

**Step 3 — Break down & design.** *Brute force:* compare all n(n−1)/2 pairs. *BUD:* the bottleneck is the search for x + k repeated inside a loop [S005]. First improvement: sort once (O(n log n)), then `std::binary_search` for each x + k (O(log n) each). Second: put every value in a `std::unordered_set`, then each search is O(1) average [S005]. *BCR:* O(n) — every value must be read; the hash version reaches it.

**Step 4 — Analyze.** Brute O(n²) time, O(1) space. Sort + binary search: O(n log n) time; O(n) space for our sorted copy (O(1) extra if sorting in place is allowed). Hash set: O(n) average time, O(n) space [S004, S005].

**Step 5 — Implement.**
```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <unordered_set>
#include <vector>

long long g_comparisons = 0;

int brute(const std::vector<int>& a, int k) {
    int count = 0;
    for (std::size_t i = 0; i < a.size(); ++i)
        for (std::size_t j = i + 1; j < a.size(); ++j) {
            ++g_comparisons;
            if (a[i] - a[j] == k || a[j] - a[i] == k) ++count;
        }
    return count;
}

int sorted_search(std::vector<int> a, int k) {         // by value: we sort a copy
    std::ranges::sort(a);
    int count = 0;
    for (int x : a)
        if (std::binary_search(a.begin(), a.end(), x + k)) ++count;
    return count;
}

int hashed(const std::vector<int>& a, int k) {
    std::unordered_set<int> values(a.begin(), a.end());
    int count = 0;
    for (int x : a)
        if (values.contains(x + k)) ++count;
    return count;
}

int main() {
    const std::vector<int> a{4, 10, 6, 1, 8, 3, 13};
    const int k = 3;
    int b = brute(a, k);
    std::cout << "brute: " << b << " (comparisons: " << g_comparisons << ")\n";
    std::cout << "sort+binary search: " << sorted_search(a, k) << '\n';
    std::cout << "hash set: " << hashed(a, k) << '\n';
}
```
Output:
```
brute: 3 (comparisons: 21)
sort+binary search: 3
hash set: 3
```

**Step 6 — Test.** *Conceptual:* looking only for x + k (not x − k) counts each pair once because values are distinct and k > 0. *Hot spot:* `x + k` could overflow `int` near `INT_MAX` — mention it, or use `long long` for real input ranges. *Small cases:* `{}` → 0, `{1, 4}` → 1; *special:* k bigger than every gap → 0. The comparison count 21 = 7·6/2 confirms the brute force's n(n−1)/2 [S004].

### Worked problem 3 — Derive, then count
This is an analysis drill, so steps 1–3 are short and step 4 is the core [S004].

**Step 1 — Understand.** For four code shapes, predict the exact number of iterations (or calls), then its Big O.
**Step 2 — Examples.** n = 8 pairs; arrays of sizes a = 3, b = 5; a halving loop from n = 1024; a doubly recursive f(5).
**Step 3 — Break down & design.** Count what the code *means*: unordered pairs; "for each element of A, each element of B"; "how many halvings until 1"; "nodes of a binary call tree" [S004].
**Step 4 — Analyze (predict before running).**
1. Inner loop from i + 1: (n−1) + (n−2) + … + 1 = n(n−1)/2 = 28 for n = 8 → O(n²) [S004].
2. Two different arrays: a·b = 15 → O(a·b), not O(n²) [S004].
3. `for (i = n; i > 1; i /= 2)`: 1024 → 2 takes 10 steps = log₂ 1024 → O(log n) [S004].
4. `f(n) = f(n−1) + f(n−1)`, base `n <= 0`: the tree has depth n + 1 levels and 2^(n+1) − 1 = 63 nodes for n = 5 → O(2ⁿ) time, but only O(n) stack space [S004].

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <vector>

long long unordered_pairs(int n) {
    long long steps = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) ++steps;
    return steps;
}

long long two_arrays(const std::vector<int>& a, const std::vector<int>& b) {
    long long steps = 0;
    for (int x : a)
        for (int y : b) { (void)x; (void)y; ++steps; }
    return steps;
}

long long halving(int n) {
    long long steps = 0;
    for (int i = n; i > 1; i /= 2) ++steps;
    return steps;
}

long long g_calls = 0;
int f(int n) {
    ++g_calls;
    if (n <= 0) return 1;
    return f(n - 1) + f(n - 1);
}

int main() {
    std::cout << "unordered pairs n=8: " << unordered_pairs(8) << '\n';
    std::cout << "two arrays 3x5: " << two_arrays({1, 2, 3}, {1, 2, 3, 4, 5}) << '\n';
    std::cout << "halving n=1024: " << halving(1024) << '\n';
    f(5);
    std::cout << "calls f(5): " << g_calls << '\n';
}
```
Output:
```
unordered pairs n=8: 28
two arrays 3x5: 15
halving n=1024: 10
calls f(5): 63
```

**Step 6 — Test.** Every printed number equals the prediction from step 4 — that agreement is the test. Try changing `f(5)` to `f(10)`: the count becomes 2047 = 2¹¹ − 1, doubling with each +1, which is exponential growth [S004].

## Common misconceptions
- "Skip the brute force, it's obvious." CTCI wants it stated early, with its complexity, as the baseline you optimize from [S005].
- "Small or special examples are best for designing." They hide patterns; use them for testing [S005].
- "BCR is the best-case runtime." BCR is about the *problem*; best case is about an *input* [S005].
- "O(2N) is more precise than O(N)." Constants are dropped [S004].
- "Two recursive calls → O(N²)." Usually exponential: branches^depth [S004].
- "Nested loops over two arrays are O(N²)." They are O(a·b) [S004].
- "Total recursive calls = space." Only the maximum stack depth counts [S004].
- "The log base matters but the exponent base doesn't." It is the other way round [S004].
- "Best case = Ω, worst case = O." Cases and bounds are unrelated concepts [S004].
- "A wrong final answer means failure." Performance is judged relative to others and on the whole process [S005, S002].

## Summary
- Six steps, every time: Understand → Examples → Break down & design → Analyze → Implement → Test; they map onto CTCI's Listen … Test [S001, S005].
- Design with a big generic example, test with small and special ones [S001, S005].
- State a brute force with its Big O, then optimize with BUD / DIY / simplify & generalize / base case & build / data-structure brainstorm until you reach the BCR; then optimize space [S005].
- Big O: growth rate; drop constants and non-dominant terms; add for sequential work, multiply for nested work; separate variables stay separate; recursion ≈ branches^depth, space = stack depth [S004].
- Interviewers judge optimality, speed, hints and code quality relative to other candidates — think aloud [S005, S002].

## Practice problems
(a) A list of meeting-room booking IDs: does any ID appear twice? Give the brute force, the sort-based and the hash-set solution with their Big O and the BCR. *Hint: data-structure brainstorm; BCR O(n).*
(b) For each of w words of length up to s, build its reversed copy, then sort the list of reversed words. Derive the Big O with meaningful variables. *Hint: sort compares strings of length s.*
(c) Count the positions i where `a[i] + 1` also occurs somewhere in the array. *Hint: BUD — the repeated search is the bottleneck; hash set.* (→ L01-Q3)

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: You are about to *design* an algorithm for "find the lowest common manager of two employees in an org chart". Which example follows CTCI's advice for the Example step?
- options: A) A chart with just the CEO and one employee — simple examples are best for discovery B) A perfectly balanced chart of 7 people — tidy examples are easiest to trace C) A lopsided chart of about 12 named people with uneven depths, the two employees on different branches D) No example — go straight to a brute force
- answer: C
- grading: 1 = C. Design examples should be specific, big enough and not a special case [S005]; small ones (A) belong to testing [S001, S005]; a perfectly balanced tree (B) is CTCI's own example of a misleading special case [S005].

### L01-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: The best conceivable runtime (BCR) of a problem is the running time of your algorithm on its most favourable input.
- answer: False
- grading: 1 = False, with the reason: the BCR is a bound for the *problem*, from its inputs and outputs (e.g. you must read every element); it is unrelated to best-case runtime [S005]. 0.5 = "False" without a reason.

### L01-Q3
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: cpp
- question: Practice problem (c): count the positions `i` where `a[i] + 1` also occurs somewhere in the array (duplicates at different positions count separately). The brute force searches the whole array for every position — O(n²). Implement the O(n) average version with `std::unordered_set` and keep the given `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <unordered_set>
  #include <vector>

  int count_successors(const std::vector<int>& a) {
      // your code: O(n) average
      return 0;
  }

  int main() {
      std::cout << "count: " << count_successors({5, 2, 6, 3, 9, 2}) << '\n';
      std::cout << "count: " << count_successors({}) << '\n';
  }
  ```
- expected:
  ```
  count: 3
  count: 0
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <unordered_set>
  #include <vector>

  int count_successors(const std::vector<int>& a) {
      std::unordered_set<long long> values(a.begin(), a.end());   // O(n) build is "free" under BCR O(n)
      int count = 0;
      for (int x : a)
          if (values.contains(static_cast<long long>(x) + 1)) ++count;
      return count;
  }

  int main() {
      std::cout << "count: " << count_successors({5, 2, 6, 3, 9, 2}) << '\n';
      std::cout << "count: " << count_successors({}) << '\n';
  }
  ```
- answer: Build a hash set of all values once, then test `x + 1` for every element: O(n) average time, O(n) space. The repeated linear search was the bottleneck (BUD) [S005]; the set build costs no more than the BCR O(n), so it is "free" [S005]. For `{5, 2, 6, 3, 9, 2}`: 5→6, 2→3, 2→3 → 3.
- grading: 1 = hash set, O(n) average, correct output; 0.5 = correct output but O(n²) or O(n log n) (nested loop or sort + binary search); 0 = wrong output or doesn't compile.

### L01-Q4
- subtopic: ST02
- type: mcq
- difficulty: 1
- question: Which pair of statements is correct?
- options: A) O(log₂ n) and O(log₁₀ n) are different classes; O(2ⁿ) and O(8ⁿ) are the same class B) O(log₂ n) and O(log₁₀ n) are the same class; O(2ⁿ) and O(8ⁿ) are different classes C) Both pairs are the same class — bases are constants D) Both pairs are different classes
- answer: B
- grading: 1 = B. Log bases differ only by a constant factor; exponent bases do not, since 8ⁿ = 2³ⁿ = 2ⁿ·2²ⁿ [S004]. A is the reversed misconception.

### L01-Q5
- subtopic: ST02
- type: short
- difficulty: 3
- question: Practice problem (b): you have w words, each of length at most s. For each word you build its reversed copy, then you sort the list of reversed words with a comparison sort. Give the total time complexity in terms of w and s, simplified.
- answer: O(w·s·log w). Reversing is O(s) per word → O(w·s). Sorting does O(w log w) comparisons, each costing O(s) → O(w·s·log w), which dominates the reversal term [S004].
- accept: O(w*s*log w) | O(w·s·log w) | O(s*w*log w) | O(w s log w) | O(ws log w)
- hint: A string comparison is not O(1).
- grading: 1 = O(w·s·log w) with the reason that each comparison costs O(s); 0.5 = O(w log w) (forgot comparison cost) or unsimplified O(w·s + w·s·log w); 0 = a single-letter "O(n log n)" or O(n²) [S004].

### L01-Q6
- subtopic: ST02
- type: explain
- difficulty: 2
- question: `int t(int n) { if (n <= 0) return 1; return t(n - 1) + t(n - 1) + t(n - 1); }` — derive its time and its space complexity, and explain why the two differ.
- answer: Time O(3ⁿ): each call makes 3 calls, depth n, so about 3ⁿ nodes (branches^depth) [S004]. Space O(n): only one root-to-leaf path of the call tree is on the stack at any moment, so the maximum depth n + 1 frames is what counts, not the total number of calls [S004].
- grading: 1 = O(3ⁿ) time and O(n) space with the stack-depth reason; 0.5 = one of the two right, or both right without the explanation; 0 = O(n²)/O(n³) ("three calls → cubic") [S004].

### L01-Q7
- subtopic: ST18
- type: explain
- difficulty: 2
- question: A friend says: "I didn't reach the optimal solution and the interviewer had to hint twice, so I definitely failed." Explain how interviewers actually judge a coding answer and what your friend should do differently next time during the interview.
- answer: Answers are not binary. Interviewers weigh optimality, time taken, hints needed and code quality relative to other candidates who got the same question; one hard question is hard for everyone and hints are normal [S005, S002]. Next time: think out loud so the process is visible, state a brute force early, accept hints and build on them [S002, S005].
- grading: 1 = relative judgement on several factors + at least one concrete behaviour (think aloud / brute force first / use hints); 0.5 = only one of those; 0 = agrees that the friend failed.
