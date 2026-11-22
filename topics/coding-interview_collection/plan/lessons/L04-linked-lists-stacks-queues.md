---
id: L04
title: "Linked lists, stacks & queues"
subtopics: [ST06, ST07]
minutes: 60
prerequisites: [L01, L02]
---
> **Method card** (full version in L01) — every worked problem below follows the six steps [S001] and CTCI's flowchart [S005]:
> 1 **Understand** (*Listen*) · 2 **Examples** (*Example*) · 3 **Break down & design** (*Brute force → Optimize → Walk through*)
> 4 **Analyze** (time + space, before code) · 5 **Implement** (*Implement*) · 6 **Test** (*Test*: conceptual → weird code → hot spots → small cases → special cases)
> Today's focus: pointer techniques you know from C, with C++ ownership, and invariants that make stack/queue queries O(1).

## Objectives
By the end of this lesson you can:
1. **Reverse** a list and **find** its middle with the runner technique; **detect** a cycle and its entry with Floyd's algorithm.
2. **Choose** an ownership model for nodes (`std::unique_ptr` next, or an arena `std::vector<Node>` with non-owning links) and **explain** the recursive-destruction pitfall.
3. **Use** `std::stack` / `std::queue` / `std::deque` correctly (`top()` then `pop()`, check `empty()`), and **implement** a min-stack and a queue built from two stacks.
4. **Apply** the monotonic stack/deque invariant (next greater element, sliding-window maximum) and **justify** amortized O(1) work per element.

## Theory

### Lists in C++
A linked list gives up O(1) indexing (reaching the k-th element costs k steps) in exchange for O(1) insertion and removal at the head, or anywhere you already hold the predecessor [S011]. The first clarifying question is always **singly or doubly linked?** — CTCI insists on it [S011]. The standard library has both: `std::forward_list` (singly) and `std::list` (doubly, with O(1) `splice`) [S011, S018]; inserting into either invalidates no iterators, and erasing invalidates only the erased elements [S018]. In interviews you usually write the node yourself.

**Ownership.** Where C code says "remember to `free` the removed node", the book itself notes that C/C++ solutions must decide who frees it [S011]. The modern answer is to make ownership structural:
- `struct Node { int value; std::unique_ptr<Node> next; };` — each node owns its successor, nothing leaks, no `delete` anywhere [S011].
- **The pitfall:** destroying the head runs `~unique_ptr` on its `next`, which destroys the next node, which destroys *its* `next`… one set of stack frames per node. A GCC contributor diagnosing such a crash put it as "the recursion depth is linear WRT list size" [S047]. Long lists overflow the stack; optimization may hide it by turning the call into a loop, but that is not guaranteed [S047]. Fix: give the list an **iterative destructor**, `while (head) head = std::move(head->next);` — each step destroys one node whose `next` is already empty [S047]. The same applies to deep trees owned through `unique_ptr` children [S047].
- **Arena:** keep all nodes in a `std::vector<Node>` (the vector owns them) and link them with non-owning `Node*` or indices. Useful when links can form a cycle or when many lists share nodes. Do not `push_back` after taking pointers: reallocation invalidates them [S018].

**Identity vs value.** Two lists *intersect* when they share a node — the same address — after which they share the whole tail; equal values prove nothing. Compare pointers, and if you use a hash set, store `const Node*` [S011].

Recursion on a list is often shorter but costs O(n) stack space — mention it, and prefer the iterative version for long lists [S011].

▶ Check: L04-Q1, L04-Q2

### The runner technique
Walk the list with two pointers at once [S011]:
- **Different speeds** — `fast` moves two nodes per step, `slow` one. When `fast` runs off the end, `slow` is at the middle. The same pair detects a cycle: inside a loop `fast` gains one node per step on `slow`, so they must meet [S011].
- **Fixed gap** — move one pointer k nodes ahead, then move both one at a time; when the leader reaches the end, the follower is k from the end [S011]. Clarify whether k = 1 means the last node [S011].

**Floyd's cycle entry**, in short [S011]: let the part before the loop have k nodes. When `slow` enters the loop, `fast` is k steps (mod the loop length) into it, so they meet at a point k steps *before* the loop entry. The head is also k steps from the entry, so a pointer from the head and a pointer from the meeting point, both moving one step at a time, meet exactly at the entry. O(n) time, O(1) space — versus O(n) space for a hash set of visited nodes [S011].

▶ Check: L04-Q3

### Stacks and queues
A stack is LIFO and a queue FIFO; both do their operations in O(1) [S012]. Stacks hold state while you backtrack and turn recursion into iteration; queues hold the frontier of a breadth-first search [S012].

In C++ they are **container adaptors** (default underlying container `std::deque`) [S012, S018]:
- `std::stack`: `push`, `top`, `pop`, `empty`. **`pop()` returns `void`** — read `top()` first [S012, S018].
- `std::queue`: `push` (back), `front`, `back`, `pop` (front).
- Calling `top()`/`front()`/`pop()` on an empty adaptor is **undefined behaviour**, not an exception as in the book's Java — check `empty()` [S012].

Two classic "stack with a guarantee" designs:
- **Min-stack** — the minimum changes only when a smaller value is pushed, and a pop returns the stack to an earlier state whose minimum was known. So store, with each element, the minimum of it and everything below: pairs `(value, min)`. `push`, `pop` and `min` are O(1) in the worst case [S012, S032]. A single `min_value` member is not enough: popping the minimum forces an O(n) rescan [S012]. The space-saving variant keeps a second stack of minima, pushed when `x <= mins.top()` — with `<` a duplicate minimum is lost [S012].
- **Queue from two stacks** — push onto `in`; pop from `out`; only when `out` is empty move everything from `in` to `out` (this reverses the order, so the oldest is on top). Each element is moved at most once, so every operation is **O(1) amortized** [S012, S032]; one particular pop can cost O(n).

▶ Check: L04-Q4, L04-Q5

### Monotonic stack and deque
A **monotonic deque** keeps only the elements that can still be the answer, in sorted order [S032]. For the minimum of a sliding window: on push, pop larger elements from the back (they can never be the minimum while the new, smaller one is in the window); the front is the minimum; pop the front when it leaves the window [S032]. Store **indices** so you can tell when the front has left [S033]. Each index enters and leaves the deque once, so a window pass is O(n) in total — O(1) **amortized** per element, although one push may pop many [S032]. The maximum works the same way with the comparison reversed [S033]. Note that the deque does **not** hold every element of the window [S032].

The **next greater element** ("for each position, the first value to its right that is larger") is our derivation from the same invariant [S032]: scan left to right with a stack of indices whose values decrease from bottom to top; a new value pops — and answers — every smaller value on top, then is pushed. Each index is pushed and popped once: O(n).

▶ Check: L04-Q6

## Worked problems

### Worked problem 1 — Reverse a list and find its middle

**Step 1 — Understand.** Input: a singly linked list of ints, nodes owned through `std::unique_ptr`. Output: the list reversed in place, and the middle node's value. Clarifying questions: singly linked? (yes [S011]); for an even length, which middle? (define it: the **second** of the two middles, so `1 2` → 2); may we allocate new nodes? (no — relink the existing ones).

**Step 2 — Examples.** `1 2 3 4 5`: reversing relinks every `next` to point backwards → `5 4 3 2 1`. Middle by hand: 3. Edge inputs for step 6: one node (`1` → 1), two nodes (`1 2` → 2), empty list.

**Step 3 — Break down & design.** Reversal: walk once, keeping `prev`; for each node detach `next`, point the node at `prev`, advance. With `unique_ptr` this is three `std::move`s — ownership changes hands, nothing is copied or freed. Middle, brute force: count the nodes, then walk n/2 steps (two passes). Optimized: the **runner technique** [S011] — one pass, `fast` two steps, `slow` one; with `while (fast && fast->next)` `slow` stops on the second middle for even n. Plus an iterative destructor so a long list cannot overflow the stack [S047].

**Step 4 — Analyze.** Reversal O(n) time, O(1) extra space (a recursive reversal would use O(n) stack [S011]). Middle: two-pass O(n) time and runner O(n) time — the same Big O and about the same number of node visits (n + n/2 either way); the runner's real advantage is that it needs only one pass, and the same fast/slow pair also detects cycles [S011]. Both O(1) space.

**Step 5 — Implement.**
```cpp
#include <initializer_list>
#include <iostream>
#include <memory>
#include <utility>

struct Node {
    int value = 0;
    std::unique_ptr<Node> next;
};

class List {
public:
    List(std::initializer_list<int> values) {
        std::unique_ptr<Node>* tail = &head_;              // where the next node must be attached
        for (int v : values) {
            *tail = std::make_unique<Node>();
            (*tail)->value = v;
            tail = &(*tail)->next;
        }
    }
    ~List() {                                             // iterative: constant stack depth [S047]
        while (head_) head_ = std::move(head_->next);
    }
    List(const List&) = delete;
    List& operator=(const List&) = delete;

    void reverse() {
        std::unique_ptr<Node> prev;
        while (head_) {
            std::unique_ptr<Node> rest = std::move(head_->next);   // detach the rest
            head_->next = std::move(prev);                         // point backwards
            prev = std::move(head_);                               // this node is the new front
            head_ = std::move(rest);                               // continue with the rest
        }
        head_ = std::move(prev);
    }

    const Node* middle() const {                          // second middle for even length
        const Node* slow = head_.get();
        const Node* fast = head_.get();
        while (fast && fast->next) {
            slow = slow->next.get();
            fast = fast->next->next.get();
        }
        return slow;                                      // nullptr for an empty list
    }

    void print(const char* label) const {
        std::cout << label;
        for (const Node* n = head_.get(); n; n = n->next.get()) std::cout << (n == head_.get() ? "" : " ") << n->value;
        std::cout << '\n';
    }

private:
    std::unique_ptr<Node> head_;
};

int main() {
    List a{1, 2, 3, 4, 5};
    a.reverse();
    a.print("reversed: ");
    std::cout << "middle: " << a.middle()->value << '\n';
    std::cout << "middle of 1: " << List{1}.middle()->value << '\n';
    std::cout << "middle of 1 2: " << List{1, 2}.middle()->value << '\n';
}
```
Output:
```
reversed: 5 4 3 2 1
middle: 3
middle of 1: 1
middle of 1 2: 2
```

**Step 6 — Test.** Conceptual: in `reverse`, every iteration moves exactly one node from the front of the remaining list to the front of `prev`; nothing is ever owned by two pointers. Weird code: `tail = &(*tail)->next` — a pointer to the `unique_ptr` slot, the C++ version of C's `Node **tail`. Hot spots: `fast->next->next` is safe only because the loop checked `fast->next`; `middle()` returns `nullptr` for an empty list, so a caller must check before `->value` (here every tested list is non-empty). Small cases: 1 node and 2 nodes (printed). Special case to remember: a 10⁶-node list — with the default destructor it would recurse once per node [S047].

### Worked problem 2 — Cycle detection and entry (Floyd)

**Step 1 — Understand.** Input: the head of a singly linked list that may be corrupt: some `next` may point back to an earlier node. Output: the node where the cycle starts, or "no cycle". Questions: may we modify the nodes (e.g. mark them)? (no); extra memory allowed? (aim for O(1)). Ownership: with `unique_ptr` links a cycle would mean a node owning itself indirectly — never destroyed. So the nodes live in an **arena** `std::vector<Node>` that owns them, and `next` is a plain non-owning `Node*`.

**Step 2 — Examples.** `0 → 1 → 2 → 3 → 4 → 5 → 6 → 3` (prefix of 3 nodes, loop of 4 — not a "nice" case where prefix and loop are equal). By hand: slow 0,1,2,3,4; fast 0,2,4,6,4 — they meet at node 4 after 4 steps. Reset one pointer to 0: (0, 4) → (1, 5) → (2, 6) → (3, 3): the entry is 3. Edge inputs: `0 → 1 → 2` (no cycle), a single node, a node pointing to itself.

**Step 3 — Break down & design.** Brute force: walk the list and keep `std::unordered_set<const Node*>` of visited **addresses**; the first address seen twice is the entry [S011]. Optimize: to drop the O(n) set, use the **runner technique** — Floyd's fast/slow meeting, then the reset step from *The runner technique* above [S011]. BCR: every node may have to be visited, O(n).

**Step 4 — Analyze.** Hash set: O(n) time, O(n) space. Floyd: O(n) time (slow walks fewer than prefix + loop length steps before meeting, then at most the prefix length again), O(1) space [S011].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <iostream>
#include <vector>

struct Node {
    int id = 0;
    Node* next = nullptr;                 // non-owning: the arena vector owns every node
};

// Links arena[0] -> arena[1] -> ... -> arena[n-1]. Never push_back afterwards: pointers would dangle.
void link_chain(std::vector<Node>& arena) {
    for (std::size_t i = 0; i < arena.size(); ++i) {
        arena[i].id = static_cast<int>(i);
        arena[i].next = (i + 1 < arena.size()) ? &arena[i + 1] : nullptr;
    }
}

const Node* cycle_start(const Node* head) {
    const Node* slow = head;
    const Node* fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {               // inside the loop, k steps before its entry
            slow = head;
            while (slow != fast) {        // both k steps from the entry
                slow = slow->next;
                fast = fast->next;
            }
            return slow;
        }
    }
    return nullptr;                       // fast reached the end: no cycle
}

void report(const Node* head) {
    if (const Node* start = cycle_start(head)) std::cout << "cycle starts at " << start->id << '\n';
    else std::cout << "no cycle\n";
}

int main() {
    std::vector<Node> looped(7);
    link_chain(looped);
    looped[6].next = &looped[3];          // 0 -> ... -> 6 -> 3
    report(&looped[0]);

    std::vector<Node> straight(3);
    link_chain(straight);                 // 0 -> 1 -> 2
    report(&straight[0]);
}
```
Output:
```
cycle starts at 3
no cycle
```

**Step 6 — Test.** Conceptual: the first loop ends either at `nullptr` (no cycle) or at a meeting point; the second loop moves both pointers at equal speed. Weird code: `fast->next->next` again guarded by the loop condition. Hot spots: the meeting test must come *after* moving (both start equal at the head); comparing `id`s instead of addresses would be the "identity vs value" bug [S011]. Small/special cases worth adding: a single node pointing to itself (entry 0: meet at 0 immediately, reset to 0); a cycle through the head (`0 → 1 → 2 → 0`, entry 0); a one-node list without a cycle.

### Worked problem 3 — Next greater element and sliding-window maximum

**Step 1 — Understand.** Input: an int array and a window size k. Outputs: (a) for each position the first value to its right that is larger, or −1; (b) the maximum of every window of k consecutive elements (n − k + 1 values). Questions: "larger" strictly? (yes); k ≤ n guaranteed? (yes; k ≥ 1).

**Step 2 — Examples.** `{2, 7, 3, 5, 4, 6, 8}`, k = 3. (a) By hand: 2 → 7, 7 → 8, 3 → 5, 5 → 6, 4 → 6, 6 → 8, 8 → −1. What did your eye do? When it reached 6, it answered *both* 4 and 5 at once — the waiting values were decreasing. (b) Windows `2 7 3`, `7 3 5`, `3 5 4`, `5 4 6`, `4 6 8` → 7 7 5 6 8. Edge inputs: k = 1 (the array itself), k = n (one window), strictly decreasing input (NGE all −1).

**Step 3 — Break down & design.** Brute force: (a) for each i scan right, O(n²); (b) scan each window, O(n·k). Optimize with **BUD** — the duplicated work is rescanning values already known to be dominated. (a) Monotonic stack of indices with decreasing values: a new value pops and answers every smaller value — our derivation from the invariant in [S032]. (b) Monotonic deque of indices with decreasing values: pop smaller-or-equal values from the back, push the new index, drop the front when it falls out of the window, read the maximum at the front [S032, S033].

**Step 4 — Analyze.** Brute force: (a) O(n²) time, (b) O(n·k) time, O(1) extra space. Optimized: each index is pushed and popped at most once → O(n) time for both, O(1) amortized per element; space O(n) for the stack (a decreasing input keeps everything) and O(k) for the deque [S032].

**Step 5 — Implement.**
```cpp
#include <cstddef>
#include <deque>
#include <iostream>
#include <stack>
#include <vector>

std::vector<int> next_greater(const std::vector<int>& a) {
    std::vector<int> result(a.size(), -1);
    std::stack<std::size_t> waiting;                       // indices; values decrease bottom -> top
    for (std::size_t i = 0; i < a.size(); ++i) {
        while (!waiting.empty() && a[waiting.top()] < a[i]) {
            result[waiting.top()] = a[i];                  // a[i] is the first larger value to the right
            waiting.pop();                                 // pop() returns void: read top() first
        }
        waiting.push(i);
    }
    return result;
}

std::vector<int> window_max(const std::vector<int>& a, std::size_t k) {
    std::vector<int> result;
    if (k == 0 || k > a.size()) return result;             // illegal window: nothing to report
    std::deque<std::size_t> dq;                            // indices; values decrease front -> back
    for (std::size_t i = 0; i < a.size(); ++i) {
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();   // dominated: can never be a max again
        dq.push_back(i);
        if (dq.front() + k <= i) dq.pop_front();           // front left the window [i-k+1, i]
        if (i + 1 >= k) result.push_back(a[dq.front()]);
    }
    return result;
}

void print(const char* label, const std::vector<int>& v) {
    std::cout << label;
    for (std::size_t i = 0; i < v.size(); ++i) std::cout << (i ? " " : "") << v[i];
    std::cout << '\n';
}

int main() {
    const std::vector<int> a{2, 7, 3, 5, 4, 6, 8};
    print("next greater: ", next_greater(a));
    print("window max: ", window_max(a, 3));
}
```
Output:
```
next greater: 7 8 5 6 6 8 -1
window max: 7 7 5 6 8
```

**Step 6 — Test.** Conceptual: after each iteration the stack/deque is monotonic and contains only candidates. Weird code: `dq.front() + k <= i` — written with `+` instead of `i - k` so the unsigned subtraction can never wrap around [S005]. Hot spots: `<` in `next_greater` (equal values are not "greater") and `<=` in `window_max` (the newer of two equal values outlives the older one, so dropping the older is safe); the `i + 1 >= k` start of output. Small/special cases worth adding: k = 1, k = n, a strictly decreasing array (stack keeps every index; window max is each window's first element), all-equal values.

## Common misconceptions
- **"Smart pointers make long lists automatically safe."** Ownership is safe; destruction depth is linear in the length unless the destructor is iterative [S047].
- **"Two lists intersect if they have equal values."** Intersection is by identity — compare node addresses [S011].
- **"`stack.pop()` returns the value."** It returns `void`; read `top()` first, after checking `empty()` [S012, S018].
- **"A min-stack needs only one `min` variable."** Popping the minimum then needs an O(n) rescan; store the minimum per element [S012].
- **"`<` is fine for the second min stack."** Duplicate minima are lost; use `<=` [S012].
- **"The monotonic deque stores every element of the window."** It keeps only elements that can still be the answer [S032].
- **"Queue-min / two-stack queue operations are O(1) worst case."** They are O(1) amortized; a single operation can cost O(n) [S032].
- **"Recursion on a list is free."** It uses O(n) stack space [S011].

## Summary
- Ask singly vs doubly; compare nodes by address; recursion on lists costs O(n) stack [S011].
- Own nodes with `unique_ptr` and an iterative destructor, or with an arena `vector<Node>` and non-owning links when cycles or sharing are possible [S047, S018].
- Runner technique: fast/slow for the middle and for Floyd's cycle entry (O(n) time, O(1) space); a fixed gap for k-th from the end [S011].
- C++ stacks/queues are adaptors: `pop()` returns `void`, empty access is UB; min-stack via (value, min) pairs, queue via two stacks with lazy transfer — O(1) amortized [S012, S018, S032].
- Monotonic deque/stack: discard dominated elements, store indices, O(n) total because each element enters and leaves once [S032, S033].

## Practice problems
1. *Drop the k-th last.* Remove the k-th node from the end of a `unique_ptr` list in one pass. Hint: runner with a fixed gap, holding a pointer to the `unique_ptr` slot (see L04-Q3).
2. *Balanced brackets.* Decide whether a string such as `([]{})` has properly nested brackets. Hint: a stack of open brackets; check `empty()` before `top()`.
3. *Price streak.* For each day's stock price, count how many consecutive previous days had a price ≤ today's (d3). Hint: monotonic stack of indices with decreasing prices.

## Check questions

### L04-Q1
- subtopic: ST06
- type: true-false
- difficulty: 1
- question: Two singly linked lists intersect if some node of the first list holds the same value as some node of the second list.
- answer: False
- grading: 1 = False. Lists intersect when they share a node by identity (the same address), after which they share the rest; equal values in different nodes prove nothing [S011].

### L04-Q2
- subtopic: ST06
- type: explain
- difficulty: 2
- question: Worked problem 2 stores its nodes in a `std::vector<Node>` with a raw `Node* next`, while Worked problem 1 uses `std::unique_ptr<Node> next`. Explain why `unique_ptr` links would be wrong for the cyclic list, who owns the nodes in the arena version, and one rule you must follow so the raw `next` pointers stay valid.
- answer: With `unique_ptr` links a cycle means a node owns, through the chain, a node that owns it: there is no single owner at the top, the cycle would never be destroyed (a leak), and creating the back link would require two owners of node 3 (impossible with `unique_ptr`). In the arena the `vector` owns every node and frees them all when it goes out of scope; `next` is only a non-owning observer, so any link shape is fine. Rule: do not insert into the vector (e.g. `push_back`) after taking pointers — reallocation invalidates them [S018]; size it first, or use indices instead of pointers.
- grading: 1 = ownership-cycle/leak reason AND vector-owns/raw-observes AND the reallocation rule; 0.5 = two of the three; 0 = "raw pointers are faster" or no ownership argument.

### L04-Q3
- subtopic: ST06
- type: exercise
- difficulty: 3
- language: cpp
- question: Implement `remove_kth_from_end(std::unique_ptr<Node>& head, std::size_t k)` that removes the k-th node from the end (k = 1 is the last node) in **one pass** with the runner technique, returns `false` and leaves the list unchanged when k = 0 or k exceeds the length, and never uses `new`/`delete`. Hint: keep a `std::unique_ptr<Node>*` pointing at the slot that owns the node to delete — then removal is a single move-assignment.
- starter:
  ```cpp
  #include <cstddef>
  #include <initializer_list>
  #include <iostream>
  #include <memory>
  #include <utility>

  struct Node {
      int value = 0;
      std::unique_ptr<Node> next;
  };

  struct List {
      std::unique_ptr<Node> head;
      List(std::initializer_list<int> values) {
          std::unique_ptr<Node>* tail = &head;
          for (int v : values) { *tail = std::make_unique<Node>(); (*tail)->value = v; tail = &(*tail)->next; }
      }
      ~List() { while (head) head = std::move(head->next); }
      void print(const char* label) const {
          std::cout << label;
          if (!head) std::cout << "<empty>";
          for (const Node* n = head.get(); n; n = n->next.get()) std::cout << (n == head.get() ? "" : " ") << n->value;
          std::cout << '\n';
      }
  };

  bool remove_kth_from_end(std::unique_ptr<Node>& head, std::size_t k) {
      // TODO: one pass, runner with a gap of k
      return false;
  }

  int main() {
      List a{1, 2, 3, 4, 5, 6};  remove_kth_from_end(a.head, 2);  a.print("remove 2nd from end: ");
      List b{1, 2, 3, 4, 5, 6};  remove_kth_from_end(b.head, 6);  b.print("remove 6th from end: ");
      List c{7};                 remove_kth_from_end(c.head, 1);  c.print("remove only node: ");
      List d{1, 2, 3};           remove_kth_from_end(d.head, 4);  d.print("k too large: ");
  }
  ```
- expected:
  ```
  remove 2nd from end: 1 2 3 4 6
  remove 6th from end: 2 3 4 5 6
  remove only node: <empty>
  k too large: 1 2 3
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <initializer_list>
  #include <iostream>
  #include <memory>
  #include <utility>

  struct Node {
      int value = 0;
      std::unique_ptr<Node> next;
  };

  struct List {
      std::unique_ptr<Node> head;
      List(std::initializer_list<int> values) {
          std::unique_ptr<Node>* tail = &head;
          for (int v : values) { *tail = std::make_unique<Node>(); (*tail)->value = v; tail = &(*tail)->next; }
      }
      ~List() { while (head) head = std::move(head->next); }
      void print(const char* label) const {
          std::cout << label;
          if (!head) std::cout << "<empty>";
          for (const Node* n = head.get(); n; n = n->next.get()) std::cout << (n == head.get() ? "" : " ") << n->value;
          std::cout << '\n';
      }
  };

  bool remove_kth_from_end(std::unique_ptr<Node>& head, std::size_t k) {
      if (k == 0) return false;
      const Node* lead = head.get();
      for (std::size_t i = 0; i < k; ++i) {          // put the leader k nodes ahead
          if (!lead) return false;                    // fewer than k nodes: unchanged
          lead = lead->next.get();
      }
      std::unique_ptr<Node>* slot = &head;            // the slot owning the follower
      while (lead) {
          lead = lead->next.get();
          slot = &(*slot)->next;
      }
      *slot = std::move((*slot)->next);               // unlink and destroy exactly one node
      return true;
  }

  int main() {
      List a{1, 2, 3, 4, 5, 6};  remove_kth_from_end(a.head, 2);  a.print("remove 2nd from end: ");
      List b{1, 2, 3, 4, 5, 6};  remove_kth_from_end(b.head, 6);  b.print("remove 6th from end: ");
      List c{7};                 remove_kth_from_end(c.head, 1);  c.print("remove only node: ");
      List d{1, 2, 3};           remove_kth_from_end(d.head, 4);  d.print("k too large: ");
  }
  ```
- answer: Move a leader k nodes ahead (fail if the list ends first), then advance the leader and a pointer-to-slot together until the leader is null; the slot then owns the k-th node from the end, and `*slot = std::move((*slot)->next)` unlinks it — the removed node is destroyed by `unique_ptr`, and removing the head needs no special case because `slot` starts at `&head` [S011]. O(n) time, one pass, O(1) space.
- grading: 1 = compiles, output matches, one pass with a k-gap runner, no raw `new`/`delete`, head removal handled; 0.5 = output matches but two passes (count then walk) or a special-cased head with duplicated code; 0 = wrong output, leaks, or doesn't compile.

### L04-Q4
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: What happens with `std::stack<int> s; s.push(4); int x = s.pop();`?
- options: A) `x` is 4 and the stack is empty B) Compile error: `pop()` returns `void` — read `s.top()` first, then call `s.pop()` C) `x` is 0 because `pop()` returns a default value D) It throws `std::out_of_range`
- answer: B
- grading: 1 = B. `std::stack::pop()` returns `void`; `top()` and `pop()` are separate [S012, S018]. A is the Java-style misconception; D confuses it with checked access — even popping an empty stack is UB, not an exception [S012].

### L04-Q5
- subtopic: ST07
- type: short
- difficulty: 2
- question: A min-stack uses a second stack of minima but with the wrong comparison: `push(x)`: `s.push(x); if (mins.empty() || x < mins.top()) mins.push(x);` and `pop()`: `if (s.top() == mins.top()) mins.pop(); s.pop();`, with `min()` returning `mins.top()`. Run: push 4, push 2, push 2, push 7, pop, pop. What does `min()` return now? (a number)
- answer: 4
- accept: 4
- hint: Write down both stacks after each operation. How many 2s does `mins` receive?
- grading: 1 = 4 (the correct minimum would be 2). `mins` receives 4 and only one 2; popping 7 leaves it, popping the second 2 removes the only 2 from `mins`, although a 2 is still on `s` — the `<` vs `<=` bug with duplicate minima [S012]. 0 = 2.

### L04-Q6
- subtopic: ST07
- type: short
- difficulty: 2
- question: Run the sliding-window **maximum** with a monotonic deque (as in Worked problem 3) on `{3, 1, 4, 1, 5, 9, 2, 6}` with k = 4. List the window maxima in order, separated by spaces.
- answer: 4 5 9 9 9
- accept: 4 5 9 9 9 | 4, 5, 9, 9, 9 | 4,5,9,9,9
- hint: Five windows. After processing 9, which earlier values can still be a maximum?
- grading: 1 = `4 5 9 9 9`. Deque (values) after each index: [3], [3 1], [4], [4 1] → 4, [5] → 5, [9] → 9, [9 2] → 9, [9 6] → 9; smaller values are popped from the back, so the deque never holds the whole window [S032, S033]. 0.5 = one wrong maximum; 0 = otherwise.
