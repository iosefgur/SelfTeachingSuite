---
id: L20
title: "Fast & slow pointers"
subtopics: [ST28]
minutes: 45
prerequisites: [L04, L11]
---
> **Method card** (full version in L01) — every worked problem follows the six steps [S001] and CTCI's flowchart [S005]:
> 1 **Understand** (*Listen*) · 2 **Examples** (*Example*) · 3 **Break down & design** (*Brute force → Optimize → Walk through*)
> 4 **Analyze** (time + space, before code) · 5 **Implement** (*Implement*) · 6 **Test** (*Test*: conceptual → weird code → hot spots → small cases → special cases)
> **Proposal card** (L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.
> Today: principle **P10** — "a singly linked structure, a cycle, a middle, a k-th from the end, or O(1) extra space ⇒ fast & slow pointers" [S059]. The runner itself was taught in L04 *The runner technique*; here we learn **when** it is the right choice and when a hash set is just as good.

## Objectives
By the end of this lesson you can:
1. **State** Floyd's three phases and **explain** why phase 2 finds the cycle start μ and phase 3 the cycle length λ.
2. **Recognise** implicit linked structures: iterated functions x → f(x) and arrays read as next-pointers.
3. **Apply** the gap variant (k-th from the end) and the middle + reverse + compare pattern for a palindrome check in O(1) extra space.
4. **Choose** between fast/slow pointers (O(1) space) and a hash set (simpler, O(μ + λ) space) and **justify** the choice from the constraints.

## Theory

Recap (L04): a *runner* walks a list with two pointers — at different speeds (middle, cycle) or with a fixed gap (k-th from the end) [S011]. P10's signals, as recorded in the course's principle list: singly linked list, "cycle", "middle", "k-th from the end", "palindrome", O(1) extra space required [S059].

### Floyd's three phases
Take any sequence x₀, x₁ = f(x₀), x₂ = f(x₁), … that eventually repeats. Call **μ** the index of the first element that lies on the cycle and **λ** the cycle length; for a linked list, f is simply "next" [S055].
1. **Meet.** The tortoise moves one step, the hare two, until they hold equal values. They must meet inside the cycle: once both are on it, the hare gains one position per step [S055]. More precisely, for i ≥ μ, xᵢ = x₂ᵢ exactly when i is a multiple of λ [S055].
2. **Find μ.** Put the tortoise back at x₀ and move **both** one step at a time; their first equality is at index μ [S055]. Why: at the meeting the tortoise has made i steps with i a multiple of λ. After μ more steps the restarted tortoise is at x_μ, and the other pointer is at x_{i+μ}, which equals x_μ because adding a multiple of λ inside the cycle changes nothing; before that they cannot be equal, since one is still on the tail (our explanation of [S055]).
3. **Find λ.** Keep the tortoise on x_μ and step the hare until it comes back: the number of steps is λ [S055].

Cost: O(μ + λ) steps and **O(1) memory** [S055].

▶ Check: L20-Q2, L20-Q3, L20-Q5

### Implicit lists
You do not need `Node*` to use P10. Any sequence produced by applying the same function to a **finite** set of values must eventually repeat, and then it cycles forever — that is exactly Floyd's setting [S055]. Recognition signals (our reading of [S055]): "apply this rule repeatedly — does it loop?" (digit sums, pseudo-random generators, state machines), and **an array used as next-pointers**: read `i → a[i]` as an edge. The researcher's summary lists both "a function iterated until it repeats" and "an array used as next-pointers" as P10 signals [S055].

▶ Check: L20-Q1

### Middle and gap pointers
- **Middle:** move `fast` two nodes and `slow` one; when `fast` runs off the end, `slow` is at the middle [S011, S055]. The loop condition decides *which* middle of an even list you get (trace it as in L04 — our observation, easy to verify by hand): `while (fast && fast->next)` from the head stops `slow` at the **second** middle; stopping when `fast->next->next` is null leaves it at the **end of the first half** — what the palindrome check needs.
- **Gap (k-th from the end):** move a leader k nodes ahead, then move both one step at a time; when the leader runs off the end, the follower is k from the end — one pass, O(1) space [S011, S055]. Clarify whether k = 1 means the last node [S011].
- **Palindrome in O(1) extra space:** find the middle, reverse the second half in place, compare, then **reverse it back** so the caller's list is unchanged [S011]. The O(n)-space alternative pushes the first half on a stack [S011].

▶ Check: L20-Q6

### Hash set or two pointers?
The hash-table alternative is **correct**: store every value (or node address) and stop at the first repeat. It takes μ + λ steps but O(μ + λ) memory, and the values must be hashable or orderable [S055]. So the choice is a *constraint* decision, not a correctness one:
- extra space limited to O(1), or the sequence is huge (millions of states on a small device) → Floyd;
- memory is fine and you want the first repeated value directly, with less to get wrong → a hash set (or a map value → first index, which gives μ and λ in one pass);
- the input is a read-only array of n + 1 values in 1..n → index-chasing Floyd (O(1) space, input untouched); sorting would modify the input and a hash set costs O(n) space. Binary search over the *value range*, counting how many entries are ≤ mid, is an O(n log n)-time, O(1)-space alternative (our derivation from [S051]: "count(≤ mid) > mid" is a monotone predicate).

The n table [S056] maps "n ≈ 10⁶ or O(1) extra space" to single-pass methods such as two pointers and Floyd (that mapping is the researcher's derivation in [S056]).

▶ Check: L20-Q1, L20-Q4

### Limits
- **Null checks.** Phase 1 assumes a cycle. On an acyclic list the hare must be checked before every step — `fast && fast->next` — or it dereferences null [S055].
- **The meeting point is not the cycle start;** phase 2 is needed [S055]. Phase 1's step count is a multiple of λ, not λ itself — phase 3 measures λ [S055].
- Floyd is not the only option: **Brent's algorithm** (named only) teleports one pointer at powers of two and finds λ directly [S055]. It is not tested in this course.
- Not every "pair of pointers" problem is P10: two pointers from both ends of a *sorted array* is P2 (L13).

## Worked problems

### Worked problem 1 — Cycle of an iterated function

**Step 1 — Understand.** A generator produces codes by x → f(x) = (x·x + 1) mod 11, starting from x₀ = 3. Output: μ (how many codes come before the repeating block) and λ (the block's length). Questions: is the value set finite? (yes, 0..10, so the sequence must repeat [S055]); memory limit? (assume tiny — say O(1) extra). Signals for Step 3: "apply the same rule repeatedly" + "finite set" + "O(1) extra".

**Step 2 — Examples.** By hand: x₀ = 3, x₁ = 10, x₂ = 101 mod 11 = 2, x₃ = 5, x₄ = 26 mod 11 = 4, x₅ = 17 mod 11 = 6, x₆ = 37 mod 11 = 4. So 4 (index 4) repeats: μ = 4, λ = 2. Not a "nice" case: the tail is longer than the cycle. Edge inputs for Step 6: a start already on the cycle (x₀ = 4 → μ = 0), a fixed point (λ = 1).

**Step 3 — Break down & design.**
- *Signals:* "the same rule applied repeatedly to a finite set of values" (implicit list), "μ and λ" (cycle start and length), "O(1) extra memory".
- *Candidates:* (a) **P6 hash** — map each value to its first index; the first value seen twice gives μ = its first index and λ = current index − μ [S055]. (b) **P10 fast/slow** — Floyd's three phases [S055].
- *Rejected:* the hash map is correct but uses O(μ + λ) memory [S055], which breaks the stated O(1) limit; we keep it only as a checker.
- *BCR:* every value up to the second visit of x_μ must be generated once: O(μ + λ). Floyd reaches it with O(1) space. Outline: phase 1 meet → phase 2 reset tortoise, both step 1, count μ → phase 3 lap, count λ.

**Step 4 — Analyze.** Hash: O(μ + λ) time, O(μ + λ) space. Floyd: O(μ + λ) evaluations of f (a small constant times μ + λ), O(1) space [S055].

**Step 5 — Implement.** Both candidates run on the same input.
```cpp
#include <iostream>
#include <unordered_map>

// The sequence x0, f(x0), f(f(x0)), ... on the finite set {0..10} must repeat.
int f(int x) { return (x * x + 1) % 11; }

struct CycleInfo {
    int mu = 0;       // index of the first value on the cycle
    int lambda = 0;   // cycle length
};

// Floyd: O(mu + lambda) steps, O(1) extra space.
CycleInfo floyd(int x0) {
    // Phase 1: the hare moves two steps per tortoise step until they meet inside the cycle.
    int tortoise = f(x0);
    int hare = f(f(x0));
    while (tortoise != hare) {
        tortoise = f(tortoise);
        hare = f(f(hare));
    }
    // Phase 2: tortoise back to the start, both move one step; they meet at index mu.
    int mu = 0;
    tortoise = x0;
    while (tortoise != hare) {
        tortoise = f(tortoise);
        hare = f(hare);
        ++mu;
    }
    // Phase 3: one pointer stays at the cycle start, the other walks once around.
    int lambda = 1;
    hare = f(tortoise);
    while (tortoise != hare) {
        hare = f(hare);
        ++lambda;
    }
    return {mu, lambda};
}

// Candidate 2: remember the first index of every value; O(mu + lambda) time and memory.
CycleInfo with_hash(int x0) {
    std::unordered_map<int, int> first_index;
    int x = x0;
    for (int i = 0;; ++i) {
        const auto [it, inserted] = first_index.try_emplace(x, i);
        if (!inserted) return {it->second, i - it->second};
        x = f(x);
    }
}

int main() {
    const CycleInfo a = floyd(3);
    std::cout << "mu: " << a.mu << '\n';
    std::cout << "lambda: " << a.lambda << '\n';
    const CycleInfo b = with_hash(3);
    std::cout << "hash set: mu " << b.mu << " lambda " << b.lambda << '\n';
}
```
Output:
```
mu: 4
lambda: 2
hash set: mu 4 lambda 2
```

**Step 6 — Test.** Conceptual: three loops, each ends because a cycle exists (the value set is finite) [S055]. Weird code: phase 1 starts *after* one move (`f(x0)`, `f(f(x0))`); starting both at `x0` would make the `while` exit at once. Hot spots: phase 3 starts the hare at `f(tortoise)` with `lambda = 1`, so a fixed point gives λ = 1, not 0; the hash version returns the *first* index of the repeated value, not the current one. Small/special cases worth adding: `floyd(4)` → μ 0, λ 2 (start on the cycle); a function with a fixed point, e.g. f(x) = x → μ 0, λ 1.

### Worked problem 2 — The repeated value in a read-only array

**Step 1 — Understand.** Input: n + 1 integers, each in 1..n, so at least one value repeats; the array may **not be modified** and extra space must be **O(1)**. Output: the repeated value (assume exactly one value repeats, possibly several times). Questions: can there be several different repeated values? (no); is the array really read-only? (yes — that rules out sorting in place or marking signs).

**Step 2 — Examples.** `{3, 1, 3, 4, 2}`: read `i → a[i]` as next-pointers from index 0: 0 → 3 → 4 → 2 → 3 → … The walk enters a loop at **3**, and 3 is the repeated value: two indices (0 and 2) point at it. `{2, 5, 9, 6, 9, 3, 8, 9, 7, 1}`: 0 → 2 → 9 → 1 → 5 → 3 → 6 → 8 → 7 → 9 → … entry **9** (it appears three times; the loop is still entered at 9). Edge input for Step 6: n = 1, `{1, 1}`.

**Step 3 — Break down & design.**
- *Signals:* "read-only", "O(1) extra space", "values in 1..n used where indices 0..n exist" → an **array as next-pointers** (implicit list [S055]).
- *Candidates:* (a) **P6 sort** then compare neighbours — O(n log n) [S037]; (b) **P6 hash set** of seen values — O(n) time [S039]; (c) **P10 Floyd** on `i → a[i]` [S055]; (d) **P2 binary search on the value**: count entries ≤ mid; if the count exceeds mid, the repeat is ≤ mid — O(n log n) time, O(1) space (our derivation from [S051]).
- *Rejected:* sorting modifies the input (a sorted copy would need O(n) space); the hash set needs O(n) space [S055]. Both break a stated constraint. (d) is valid but slower than (c).
- *Why Floyd finds the duplicate (our derivation from [S055]):* no value is 0, so index 0 has no predecessor and lies on the tail; the cycle entry is the node reached from two different places — one on the tail, one on the cycle — and two indices holding the same value means exactly that value is reached twice. So μ's *value* is the answer. BCR: every element may matter, O(n).

**Step 4 — Analyze.** Floyd: O(n) time (μ + λ ≤ n + 1 nodes), O(1) space. Sort: O(n log n) and modifies the input. Hash: O(n) time, O(n) space. Value binary search: O(n log n) time, O(1) space.

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <vector>

// n + 1 values, each in 1..n, read-only. Read i -> a[i] as a "next" pointer:
// index 0 is never a target (no value is 0), so it is on the tail, and the
// cycle entry is a value with two predecessors: the repeated value.
int find_repeat(const std::vector<int>& a) {
    auto next = [&a](int i) { return a[static_cast<std::size_t>(i)]; };
    int slow = next(0);
    int fast = next(next(0));
    while (slow != fast) {                 // phase 1: meet inside the cycle
        slow = next(slow);
        fast = next(next(fast));
    }
    slow = 0;
    while (slow != fast) {                 // phase 2: meet at the cycle entry
        slow = next(slow);
        fast = next(fast);
    }
    return slow;
}

void report(const std::vector<int>& a) {
    std::cout << '{';
    for (std::size_t i = 0; i < a.size(); ++i) std::cout << (i ? "," : "") << a[i];
    std::cout << "}: " << find_repeat(a) << '\n';
}

int main() {
    report({3, 1, 3, 4, 2});
    report({2, 5, 9, 6, 9, 3, 8, 9, 7, 1});
}
```
Output:
```
{3,1,3,4,2}: 3
{2,5,9,6,9,3,8,9,7,1}: 9
```

**Step 6 — Test.** Conceptual: `next` never leaves the array because every value is in 1..n and the size is n + 1. Weird code: `const std::vector<int>&` documents "read-only" in the signature; the lambda casts to `std::size_t` once. Hot spots: phase 2 restarts at **index 0** (the head of the implicit list), not at `a[0]`; the function returns the meeting *index*, which is the repeated *value* — say so in a comment. Small/special cases: `{1, 1}` (0 → 1 → 1: entry 1); a value repeated three times (second array). Precondition violations (a value 0 or > n) are undefined input — check them at the top if the interviewer wants validation.

### Worked problem 3 — Palindrome list in O(1) extra space

**Step 1 — Understand.** Input: a singly linked list of ints (nodes in an arena `std::vector<Node>`, links are indices). Output: does it read the same both ways? Constraint: O(1) extra space; the caller's list must look unchanged afterwards. Questions: empty list? (palindrome); may we modify it temporarily? (yes, if restored).

**Step 2 — Examples.** `1 2 3 2 1` (odd): first half ends at the middle `3`; the second half `2 1` reversed is `1 2`; compare `1 2` with `1 2` → yes. `1 2 2 1` (even): first half `1 2`, second `2 1` → reversed `1 2` → yes. `1 2 3 1`: compare `1, 2` with `1, 3` → no. Edge inputs: empty, one node, two different nodes.

**Step 3 — Break down & design.**
- *Signals:* "singly linked", "same forwards and backwards", "O(1) extra space" [S059].
- *Candidates:* (a) **stack/vector copy** of the values, compare from both ends — O(n) space [S011]; (b) **P10 middle** by fast/slow + in-place reversal of the second half + compare + reverse back [S011].
- *Rejected:* (a) breaks the O(1)-space constraint.
- *BCR:* every value must be read: O(n). Outline: (1) slow/fast to the end of the first half; (2) reverse the chain after it; (3) walk both halves comparing; (4) reverse the second half again and re-link it.

**Step 4 — Analyze.** Copy: O(n) time, O(n) space. Fast/slow + reversal: O(n) time (three linear passes), O(1) extra space.

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <initializer_list>
#include <iostream>
#include <vector>

struct Node {
    int value = 0;
    int next = -1;          // index into the arena, -1 = end
};

struct List {
    std::vector<Node> arena;   // owns the nodes
    int head = -1;
};

List make_list(std::initializer_list<int> values) {
    List list;
    for (int v : values) list.arena.push_back({v, -1});
    for (std::size_t i = 0; i + 1 < list.arena.size(); ++i)
        list.arena[i].next = static_cast<int>(i + 1);
    if (!list.arena.empty()) list.head = 0;
    return list;
}

// Reverses the chain starting at `start`; returns the new first index.
int reverse_chain(std::vector<Node>& arena, int start) {
    int prev = -1;
    while (start != -1) {
        const int following = arena[static_cast<std::size_t>(start)].next;
        arena[static_cast<std::size_t>(start)].next = prev;
        prev = start;
        start = following;
    }
    return prev;
}

bool is_palindrome(List& list) {
    auto& a = list.arena;
    auto at = [&a](int i) -> Node& { return a[static_cast<std::size_t>(i)]; };
    if (list.head == -1 || at(list.head).next == -1) return true;
    // slow stops at the end of the first half (the middle node for odd length).
    int slow = list.head;
    int fast = list.head;
    while (at(fast).next != -1 && at(at(fast).next).next != -1) {
        slow = at(slow).next;
        fast = at(at(fast).next).next;
    }
    const int second = reverse_chain(a, at(slow).next);
    bool same = true;
    for (int p = list.head, q = second; q != -1; p = at(p).next, q = at(q).next)
        if (at(p).value != at(q).value) { same = false; break; }
    at(slow).next = reverse_chain(a, second);   // restore the caller's list
    return same;
}

void print_values(const List& list) {
    for (int i = list.head; i != -1; i = list.arena[static_cast<std::size_t>(i)].next)
        std::cout << (i == list.head ? "" : " ") << list.arena[static_cast<std::size_t>(i)].value;
}

void check(std::initializer_list<int> values) {
    List list = make_list(values);
    print_values(list);
    const bool result = is_palindrome(list);
    std::cout << ": palindrome " << (result ? 1 : 0) << ", restored ";
    print_values(list);
    std::cout << '\n';
}

int main() {
    check({1, 2, 3, 2, 1});
    check({1, 2, 2, 1});
    check({1, 2, 3, 1});
}
```
Output:
```
1 2 3 2 1: palindrome 1, restored 1 2 3 2 1
1 2 2 1: palindrome 1, restored 1 2 2 1
1 2 3 1: palindrome 0, restored 1 2 3 1
```

**Step 6 — Test.** Conceptual: the compare loop is driven by the *second* half, which is never longer than the first, so `p` never runs off. Weird code: `at(at(fast).next).next` is safe only because the left operand of `&&` was checked first. Hot spots: the odd-length middle stays in the first half and is never compared (correct: it matches itself); the restore runs on the "not a palindrome" path too — no early `return` inside the loop. Small/special cases: empty and single-node lists return before touching pointers; `1 2` → 0; the printed "restored" list proves the caller sees no change. Refactoring note: if the list could be read by another thread meanwhile, the temporary reversal is unsafe — use the O(n)-space copy instead.

## Common misconceptions
- **"The meeting point is the cycle start."** It is some node on the cycle; phase 2 finds the start [S055].
- **"`while (fast->next)` is enough."** On an acyclic list `fast` itself can become null; test `fast && fast->next` [S055].
- **"Fast/slow only works on linked lists."** Any iterated function on a finite set, and any array read as next-pointers, is a list in disguise [S055].
- **"Phase 1 gives the cycle length."** The number of phase-1 steps is a multiple of λ; phase 3 measures λ [S055].
- **"The hash-set method is wrong."** It is correct and simpler; its cost is O(μ + λ) memory and hashable values [S055].

## Summary
- P10 signals: singly linked list, cycle, middle, k-th from the end, palindrome, O(1) extra space [S059].
- Floyd: meet (1 vs 2 steps) → reset one pointer, both 1 step → μ; lap → λ; O(μ + λ) time, O(1) space [S055].
- Iterated functions and arrays-as-next-pointers are implicit lists; the repeated value of an n + 1-in-1..n array is the cycle entry (our derivation from [S055]).
- Middle by fast/slow (the loop condition picks first or second middle); k-th from the end by a gap of k; palindrome by middle + reverse + compare + restore [S011].
- A hash set is the correct, simpler alternative when memory allows; choose Floyd when space is O(1) or the input is read-only [S055].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| singly linked / iterated function / array as next-pointers; cycle, middle, k-th from end; **O(1) extra space** | fast & slow pointers (Floyd's three phases; gap of k; middle + in-place reversal) [S055, S011] | O(n) or O(μ + λ) time, O(1) space | memory is fine and you only need the first repeat; the list may not be modified even temporarily; sorted array with a target pair | hash set / map value → first index [S055]; copy to a vector or stack [S011]; two pointers from both ends (P2, L13) |

## Practice problems
1. *Digit-cube walk.* From a number n, repeatedly replace it by the sum of the cubes of its digits. Does the walk reach a fixed point or a loop of length > 1, and how long is the loop? Hint: P10 — an iterated function on a finite range; Floyd's phases 1–3.
2. *Drop the k-th last.* Remove the k-th node from the end of an arena list in one pass. Hint: P10 gap variant; keep the follower one node *before* the target.
3. *Jump game loop.* An array holds jump offsets; starting at index 0, you jump `i → i + off[i]` until you leave the array. Does the walk loop forever? Answer in O(1) extra space. Hint: P10 on the index sequence, with "left the array" as the null pointer (see Q-L20-5).

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [141 Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) (Easy)
- [142 Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) (Medium)
- [876 Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/) (Easy)
- [234 Palindrome Linked List](https://leetcode.com/problems/palindrome-linked-list/) (Easy)
- [202 Happy Number](https://leetcode.com/problems/happy-number/) (Easy)
- [19 Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) (Medium)
- [143 Reorder List](https://leetcode.com/problems/reorder-list/) (Medium)
- [148 Sort List](https://leetcode.com/problems/sort-list/) (Medium)
- [160 Intersection of Two Linked Lists](https://leetcode.com/problems/intersection-of-two-linked-lists/) (Easy)
- [287 Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) (Medium)

## Check questions

### L20-Q1
- subtopic: ST28
- type: mcq
- difficulty: 2
- question: **Which technique?** A sensor chip computes its next calibration code from the current one with a fixed formula on 32-bit values, starting from the factory code; the sequence is known to repeat eventually, possibly after millions of codes. The chip has 2 KB of free RAM. Report how many codes come before the repeating block and how long the block is. Which method set fits best?
- options: A) store every code in a hash set and stop at the first code seen twice B) two iterators advancing one and two codes per step until they agree, then restart one at the factory code and move both one step, then walk once around the block C) store all codes, sort them and look for equal neighbours D) binary search over the index of the first repeated code
- answer: B
- grading: 1 = B — an iterated function on a finite set is an implicit list; Floyd's three phases give μ and λ in O(μ + λ) time with O(1) memory [S055]. A is correct but needs O(μ + λ) memory — millions of codes do not fit in 2 KB [S055]. C needs all codes in memory and loses the order (no μ). D: "has a repeat occurred by index i?" cannot be tested without storing the codes. 0 = any other option.

### L20-Q2
- subtopic: ST28
- type: short
- difficulty: 2
- question: An arena list has nodes 0 → 1 → 2 → 3 → 4 → 5, and node 5's `next` points back to node 2. Tortoise and hare both start at node 0; each step moves the tortoise one node and the hare two nodes, and then they are compared. At which node do they first meet? (Give the node number.)
- answer: 4 (after step 1: tortoise 1, hare 2; step 2: 2 and 4; step 3: 3 and 2; step 4: 4 and 4). Here μ = 2, λ = 4, and the meeting after 4 steps is a multiple of λ, as Floyd's phase 1 requires [S055].
- accept: 4 | node 4
- grading: 1 = 4; 0.5 = traces correctly but stops one step early or late (answer 3 or 2 with a correct partial trace shown); 0 = 2 (assuming the meeting point is the cycle start) or no trace.

### L20-Q3
- subtopic: ST28
- type: true-false
- difficulty: 1
- question: When the tortoise and the hare first meet in phase 1 of Floyd's algorithm, they are at the first node of the cycle.
- answer: False
- grading: 1 = False — they meet at some node on the cycle; phase 2 (restart one pointer at the beginning, both move one step) is needed to find the cycle start μ [S055]. 0 = True.

### L20-Q4
- subtopic: ST28
- type: short
- difficulty: 2
- question: A sequence starts 6, 0, 4, 9, 2, 7, 5, 9, 2, 7, 5, 9, … and continues the same way. Give μ (the index of the first element on the cycle, counting from index 0) and λ (the cycle length), in the form `mu <μ> lambda <λ>`.
- answer: mu 3 lambda 4 — the value 9 at index 3 is the first that repeats (at index 7), so μ = 3 and λ = 7 − 3 = 4 (cycle 9, 2, 7, 5) [S055].
- accept: mu 3 lambda 4 | mu=3 lambda=4 | mu = 3, lambda = 4 | μ = 3, λ = 4 | 3 4 | 3, 4
- grading: 1 = μ 3 and λ 4; 0.5 = one of the two correct (typical slips: μ = 2 by counting from 1 the wrong way, λ = 5 by counting the repeated 9 twice); 0 = both wrong.

### L20-Q5
- subtopic: ST28
- type: explain
- difficulty: 3
- question: After phase 1 of Floyd's algorithm, one pointer is moved back to x₀ and both pointers then move **one** step at a time. Explain (a) why they first become equal exactly at index μ, using the fact that phase 1 ended after i steps where i is a multiple of λ, (b) why they cannot become equal earlier, and (c) how phase 3 then obtains λ. Use μ, λ and i in your argument.
- answer: (a) At the end of phase 1 the tortoise is at x_i and the hare at x_{2i}; they are equal, and for i ≥ μ that happens exactly when i is a multiple of λ [S055]. Restart the tortoise at x₀ and leave the other pointer at x_i. After t further single steps they are at x_t and x_{i+t}. For t = μ: x_{i+μ} = x_μ, because i is a multiple of λ and adding whole laps on the cycle does not change the position. (b) For t < μ, x_t is on the tail (not on the cycle) while x_{i+t} is on the cycle (i + t ≥ μ since i ≥ μ), and tail elements never equal cycle elements, so the first equality is at t = μ [S055]. (c) Keep one pointer at x_μ and step the other until it returns to the same value; each step moves one position along the cycle, so the number of steps is λ [S055]. Total O(μ + λ) time, O(1) space.
- grading: 1 = uses i ≡ 0 (mod λ) to show x_{i+μ} = x_μ AND argues tail vs cycle for t < μ AND describes phase 3 with its count; 0.5 = correct phase-3 description and an intuitive "both are μ away from the start" argument without the multiple-of-λ fact, or misses (b); 0 = claims the meeting point is the start or gives no argument.

### L20-Q6
- subtopic: ST28
- type: exercise
- difficulty: 2
- language: cpp
- question: For f(x) = (x·x + 2) mod 23, implement `find_cycle(x0)` that returns μ and λ of the sequence x₀, f(x₀), f(f(x₀)), … using **O(1) extra space** (no container that grows with the sequence). `main` prints one line `x0=<x0>: mu <mu> lambda <lambda>` for x₀ = 0, 1 and 11.
- starter:
  ```cpp
  #include <iostream>

  int f(int x) { return (x * x + 2) % 23; }

  struct CycleInfo {
      int mu = 0;
      int lambda = 0;
  };

  CycleInfo find_cycle(int x0) {
      // TODO: O(1) extra space
      (void)x0;
      return {};
  }

  int main() {
      for (int x0 : {0, 1, 11}) {
          const CycleInfo c = find_cycle(x0);
          std::cout << "x0=" << x0 << ": mu " << c.mu << " lambda " << c.lambda << '\n';
      }
  }
  ```
- expected:
  ```
  x0=0: mu 4 lambda 3
  x0=1: mu 2 lambda 3
  x0=11: mu 0 lambda 3
  ```
- solution:
  ```cpp
  #include <iostream>

  int f(int x) { return (x * x + 2) % 23; }

  struct CycleInfo {
      int mu = 0;
      int lambda = 0;
  };

  // Floyd's three phases: O(mu + lambda) time, O(1) extra space.
  CycleInfo find_cycle(int x0) {
      int tortoise = f(x0);
      int hare = f(f(x0));
      while (tortoise != hare) {            // phase 1: meet somewhere on the cycle
          tortoise = f(tortoise);
          hare = f(f(hare));
      }
      int mu = 0;
      tortoise = x0;
      while (tortoise != hare) {            // phase 2: equal speeds, meet at index mu
          tortoise = f(tortoise);
          hare = f(hare);
          ++mu;
      }
      int lambda = 1;
      hare = f(tortoise);
      while (tortoise != hare) {            // phase 3: one lap around the cycle
          hare = f(hare);
          ++lambda;
      }
      return {mu, lambda};
  }

  int main() {
      for (int x0 : {0, 1, 11}) {
          const CycleInfo c = find_cycle(x0);
          std::cout << "x0=" << x0 << ": mu " << c.mu << " lambda " << c.lambda << '\n';
      }
  }
  ```
- answer: Floyd's three phases [S055]: meet with 1-vs-2 steps, restart the tortoise at x₀ and move both one step to count μ, then lap the cycle to count λ. The sequences are 0, 2, 6, 15, 20, 11, 8, 20 … (μ 4), 1, 3, 11, 8, 20, 11 … (μ 2) and 11, 8, 20, 11 … (μ 0); the cycle {11, 8, 20} has λ = 3.
- grading: 1 = output matches with Floyd (O(1) space); 0.5 = output matches but stores the sequence (hash map/vector — O(μ + λ) space), or Floyd with λ off by one on a fixed point not covered by the tests but visible in the code; 0 = wrong output or doesn't compile.
