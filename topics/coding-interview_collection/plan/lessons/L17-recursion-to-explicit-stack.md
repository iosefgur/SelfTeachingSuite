---
id: L17
title: "Recursion to iteration with an explicit stack"
subtopics: [ST24]
minutes: 45
prerequisites: [L04, L05, L07, L16]
---
> **Method card** (from L01): **1 Understand** (CTCI *Listen*) → **2 Examples** (*Example*) →
> **3 Break down & design** (*Brute force → Optimize → Walk through*) → **4 Analyze** (Big O before code) →
> **5 Implement** (*Implement*) → **6 Test** (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> **Proposal card** (from L11): signals → candidate methods → rejected alternative → algorithm → complexity → tests.

## Objectives
By the end you can:
- **explain** what a call frame holds and why an explicit stack can hold the same information;
- **write** iterative pre-, in- and post-order traversals and an iterative DFS whose frame objects carry a *stage*;
- **apply** a stack to nested structure (brackets, nested repeat counts, postfix expressions);
- **decide** when to convert (depth risk, an interviewer's request, pause/resume) and when bottom-up DP is the better rewrite.

## Theory

Recap (see L04 *Stacks* and L05 *Trees*): a stack is last-in-first-out with O(1) push/pop; `std::stack` has separate `top()` and `pop()`, and `top()` on an empty stack is undefined behaviour [S012]. Pre-order visits the node first, in-order between the subtrees, post-order last [S013]. This lesson is principle **P5** of the decision table: *a recursion that could be deep, or that must be paused, becomes a loop over an explicit stack* [S059].

### Why convert
A recursive tree walk keeps one frame per unfinished ancestor, so it needs O(h) stack, where h is the height — O(log n) for a balanced tree but **O(n) for a skewed one** [S053]. CTCI states the general rule: recursion n levels deep costs at least O(n) stack memory, and any recursion can be made iterative, sometimes at the price of more complex code [S017]. C++ adds two traps:
- the call stack is small and fixed (typically about 1 MB on Windows), so a 200 000-deep recursion can crash where a heap-allocated `std::vector` would not;
- a structure that owns its children through `std::unique_ptr` is **destroyed recursively**: each node's destructor destroys its child, "the recursion depth is linear WRT list size" (M. Maltsev, gcc list) [S047]. Optimised builds may hide the crash by eliminating the tail call, but that is not guaranteed [S047].

Signals that point to P5: the input can be a long chain (skewed tree, long list, deep nesting), the statement gives a depth/recursion limit, the interviewer says "iteratively", or the caller wants results **one at a time** (an iterator that pauses and resumes) [S059, S053].

▶ Check: L17-Q1

### What the call stack stores
Each pending call is a frame holding the **arguments**, its **local variables** and the **return point** — where to continue when the callee returns [S053, S012]. For a tree walk the pending frames are exactly the ancestors whose work is not finished [S053]. An explicit stack can hold the same information in a `std::vector` on the heap, which is why the memory is still O(h): we moved the frames, we did not remove them [S053]. CTCI's chapter on stacks names "converting recursion to iteration" as a typical use of a stack [S012].

▶ Check: L17-Q3

### Three traversals iteratively
- **Pre-order** — push the root; pop, visit, push the **right** child, then the **left** one, so the left child is on top and pops first [S053]. Pushing left first produces node-right-left order [S053].
- **In-order** — walk down the **left spine** pushing every node; pop, visit, then move to the popped node's right child and repeat; loop while the stack is non-empty *or* the current node exists [S053].
- **Post-order** — the hardest, because the node is visited *after both* subtrees. One-stack version: descend left pushing; look at the top — if it has a right child that is not `lastNodeVisited`, go into that right subtree; otherwise visit it, pop it and record it as `lastNodeVisited` [S053]. A second common version reverses a root-right-left pre-order [S053].
- **Level order** uses a queue instead of a stack; its memory is the widest level [S053].

▶ Check: L17-Q2, L17-Q5

### Frame objects with a stage
General recipe (our derivation from [S053]): turn every recursive call into a frame object `{arguments, stage}`. The stage says *where in the function body* we are — the return point. Pre-order needs no stage, because all work happens before the children; post-order work needs it, because the parent must wait until both children are finished [S053].

```cpp
#include <iostream>
#include <vector>

struct Node {
    int value;
    int left;   // index into the arena, -1 = no child
    int right;
};

// Post-order subtree sums without recursion: a frame = (node, stage).
// stage 0: children not started, 1: left done, 2: both done.
long long tree_sum(const std::vector<Node>& t, int root) {
    struct Frame { int node; int stage; };
    std::vector<Frame> stack{{root, 0}};
    std::vector<long long> sum(t.size(), 0);
    while (!stack.empty()) {
        Frame& f = stack.back();
        const Node& n = t[f.node];
        if (f.stage == 0) {
            f.stage = 1;
            if (n.left >= 0) stack.push_back({n.left, 0});   // "call" left; f may dangle now
        } else if (f.stage == 1) {
            f.stage = 2;
            if (n.right >= 0) stack.push_back({n.right, 0});  // "call" right
        } else {                                              // "return": both results ready
            long long s = n.value;
            if (n.left >= 0) s += sum[n.left];
            if (n.right >= 0) s += sum[n.right];
            sum[f.node] = s;
            stack.pop_back();
        }
    }
    return sum[root];
}

int main() {
    const std::vector<Node> t{{50, 1, 4}, {30, 2, 3}, {20, -1, -1}, {40, 5, -1},
                              {70, -1, 6}, {35, -1, -1}, {80, 7, -1}, {75, -1, -1}};
    std::cout << "sum: " << tree_sum(t, 0) << '\n';   // 400
}
```
Hot spot: `push_back` may reallocate the vector, so the reference `f` must not be used after a push — the code above changes `f.stage` *before* pushing.

▶ Check: L17-Q4

### Limits
- Not every recursion should become frame simulation: a memoised DP recursion is usually clearer rewritten as **bottom-up tabulation**, filling the table from the base cases (see L07) [S053, S017].
- Constant-space traversals exist — parent pointers or Morris threading — and are named here only [S053].
- The explicit stack does not improve the Big O; it moves the O(h) frames from the small call stack to the heap [S053].

## Worked examples

### Worked problem 1 — All three traversals, recursive vs iterative

**Step 1 — Understand.** Input: a binary tree stored in an arena `std::vector<Node>` (children as indices, −1 = none). Output: pre-, in- and post-order value lists, computed without recursion, and a check that they equal the recursive ones. Clarifying questions: can the tree be empty? (return empty lists); are values unique? (irrelevant for traversal); may I use O(h) extra memory? (yes) [S005, S013].

**Step 2 — Examples.** Tree 50(30(20, 40(35, –)), 70(–, 80(75, –))): it has a node with only a left child (40), one with only a right child (70) and a leaf on the deepest level — not a perfect tree, so it exercises every branch. By hand: pre 50 30 20 40 35 70 80 75; in 20 30 35 40 50 70 75 80; post 20 35 40 30 75 80 70 50. Edge inputs for step 6: empty tree, single node, left-only chain.

**Step 3 — Break down & design.**
- *Signals:* "without recursion" in our statement; output = three visiting orders; input = tree (P4/P5).
- *Candidates:* (a) recursive DFS — three 4-line functions (P4); (b) explicit stack per order (P5); (c) one generic frame-with-stage loop that emits pre/in/post at stages 0/1/2 (P5, our derivation from [S053]).
- *Rejected:* (a) violates the stated constraint and its depth is the tree height — O(n) on a chain [S053]; we keep it only as the reference to compare against. (c) works but is heavier than the three specialised loops for a first version.
- *BCR:* every node must be output, so O(n) time; O(h) extra memory for the stack.
- *Outline:* pre — push right then left; in — left spine; post — `lastNodeVisited` [S053].

**Step 4 — Analyze.** Each node is pushed and popped once per traversal: O(n) time. Stack ≤ h + 1 entries, O(h) space — the same as the recursive version's call stack; recursive versions are O(n) time, O(h) call-stack space [S053].

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <stack>
#include <vector>

struct Node {
    int value;
    int left;   // index into the arena, -1 = no child
    int right;
};
using Tree = std::vector<Node>;

// Reference versions (recursive).
void pre_rec(const Tree& t, int i, std::vector<int>& out) {
    if (i < 0) return;
    out.push_back(t[i].value);
    pre_rec(t, t[i].left, out);
    pre_rec(t, t[i].right, out);
}
void in_rec(const Tree& t, int i, std::vector<int>& out) {
    if (i < 0) return;
    in_rec(t, t[i].left, out);
    out.push_back(t[i].value);
    in_rec(t, t[i].right, out);
}
void post_rec(const Tree& t, int i, std::vector<int>& out) {
    if (i < 0) return;
    post_rec(t, t[i].left, out);
    post_rec(t, t[i].right, out);
    out.push_back(t[i].value);
}

std::vector<int> pre_iter(const Tree& t, int root) {
    std::vector<int> out;
    if (root < 0) return out;
    std::stack<int> st;
    st.push(root);
    while (!st.empty()) {
        const int i = st.top();
        st.pop();
        out.push_back(t[i].value);
        if (t[i].right >= 0) st.push(t[i].right);   // right first ...
        if (t[i].left >= 0) st.push(t[i].left);     // ... so left pops first
    }
    return out;
}

std::vector<int> in_iter(const Tree& t, int root) {
    std::vector<int> out;
    std::stack<int> st;
    int cur = root;
    while (cur >= 0 || !st.empty()) {
        while (cur >= 0) {                 // push the left spine
            st.push(cur);
            cur = t[cur].left;
        }
        cur = st.top();
        st.pop();
        out.push_back(t[cur].value);
        cur = t[cur].right;                // then the right subtree
    }
    return out;
}

std::vector<int> post_iter(const Tree& t, int root) {
    std::vector<int> out;
    std::stack<int> st;
    int cur = root;
    int last = -1;                         // lastNodeVisited
    while (cur >= 0 || !st.empty()) {
        if (cur >= 0) {
            st.push(cur);
            cur = t[cur].left;
            continue;
        }
        const int top = st.top();
        if (t[top].right >= 0 && t[top].right != last) {
            cur = t[top].right;            // right subtree not finished yet
        } else {
            out.push_back(t[top].value);   // both subtrees done: visit
            last = top;
            st.pop();
        }
    }
    return out;
}

void print(const char* label, const std::vector<int>& v) {
    std::cout << label;
    for (int x : v) std::cout << ' ' << x;
    std::cout << '\n';
}

int main() {
    // 50(30(20, 40(35, -)), 70(-, 80(75, -)))
    const Tree t{{50, 1, 4}, {30, 2, 3}, {20, -1, -1}, {40, 5, -1},
                 {70, -1, 6}, {35, -1, -1}, {80, 7, -1}, {75, -1, -1}};
    const auto pre = pre_iter(t, 0), in = in_iter(t, 0), post = post_iter(t, 0);
    std::vector<int> pr, ir, por;
    pre_rec(t, 0, pr);
    in_rec(t, 0, ir);
    post_rec(t, 0, por);
    print("pre: ", pre);
    print("in:  ", in);
    print("post:", post);
    std::cout << "iterative == recursive: " << (pre == pr && in == ir && post == por) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* every push has a matching pop; the in-order loop condition `cur >= 0 || !st.empty()` covers "spine still to push" and "ancestors still to visit". *Weird-looking code:* `continue` in post-order skips the stack-top inspection while we are still descending. *Hot spots:* the `t[top].right != last` test — without it the loop re-enters the right subtree forever [S053]; the push order in pre-order. *Small/special cases:* `root = -1` gives empty lists; a single node gives the same one value three times. Output:
```
pre:  50 30 20 40 35 70 80 75
in:   20 30 35 40 50 70 75 80
post: 20 35 40 30 75 80 70 50
iterative == recursive: 1
```

### Worked problem 2 — A 200 000-deep tree

**Step 1 — Understand.** Input: a degenerate tree with 200 000 nodes, each having only a right child, values 1..200000. Output: the number of nodes and the sum of the values. Clarifying questions: can values overflow `int`? (the sum can — about 2·10¹⁰ — so use `long long`); is the tree shape known? (no: the code must work for any shape) [S005].

**Step 2 — Examples.** Small design example: a 4-node chain 1→2→3→4 gives nodes 4, sum 10; the real input is the same shape at n = 200 000, so sum = n(n+1)/2 = 20 000 100 000. Edge inputs: empty tree, one node, a balanced tree (must give the same answer).

**Step 3 — Break down & design.**
- *Signals:* "200 000-deep", "only a right child" → depth = n; the sum overflows 32 bits.
- *Candidates:* (a) recursive DFS sum (P4); (b) explicit-stack DFS (P5); (c) BFS with a queue (P4).
- *Rejected:* (a) — depth 200 000 means 200 000 frames on a ~1 MB call stack: a likely stack overflow [S017, S053]. It is shown below as a fragment only, never run.
  ```cpp
  // fragment — NOT run: recursion depth 200 000 can overflow the call stack
  long long sum_rec(const Tree& t, int i) {
      if (i < 0) return 0;
      return t[i].value + sum_rec(t, t[i].left) + sum_rec(t, t[i].right);
  }
  ```
  (c) is also safe; we choose (b) because the order does not matter and a stack keeps memory O(h) instead of O(width) [S053] (for this chain both hold one node).
- *BCR:* O(n) — every value must be read.
- *Outline:* push the root; pop, count, add, push existing children; the arena `std::vector<Node>` also avoids recursive `unique_ptr` destruction [S047].

**Step 4 — Analyze.** O(n) time. Extra memory: the explicit stack holds at most h + 1 entries in general, but here at most 1 because each node has a single child — and it lives on the heap anyway. The recursive version would need n frames [S053].

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <vector>

struct Node {
    int value;
    int left;   // -1 = no child
    int right;
};
using Tree = std::vector<Node>;

struct Stats {
    long long nodes;
    long long sum;
};

Stats count_and_sum(const Tree& t, int root) {
    Stats s{0, 0};
    if (root < 0) return s;
    std::vector<int> stack{root};          // explicit stack on the heap
    while (!stack.empty()) {
        const int i = stack.back();
        stack.pop_back();
        ++s.nodes;
        s.sum += t[i].value;
        if (t[i].right >= 0) stack.push_back(t[i].right);
        if (t[i].left >= 0) stack.push_back(t[i].left);
    }
    return s;
}

int main() {
    const int n = 200000;
    Tree chain;
    chain.reserve(n);
    for (int i = 0; i < n; ++i)
        chain.push_back({i + 1, -1, i + 1 < n ? i + 1 : -1});   // right child only
    const Stats s = count_and_sum(chain, 0);
    std::cout << "nodes: " << s.nodes << '\n';
    std::cout << "sum: " << s.sum << '\n';
}
```

**Step 6 — Test.** *Conceptual:* no function calls itself, so depth is irrelevant. *Weird-looking code:* `i + 1 < n ? i + 1 : -1` — the last node has no child. *Hot spots:* `long long` for the sum (an `int` would overflow above about 2.1·10⁹); `reserve` is an optimisation, not a correctness need. *Small/special cases:* `count_and_sum(chain, -1)` gives 0/0; the 4-node chain gives 4/10. Output:
```
nodes: 200000
sum: 20000100000
```

### Worked problem 3 — Nested repeat strings

**Step 1 — Understand.** Input: a string of lowercase letters, digits and brackets where `k[...]` means "the bracketed part repeated k times"; brackets can nest. Output: the expanded string. Clarifying questions: is the input always well-formed? (assume yes); can k have several digits? (yes); can text follow a closing bracket? (yes) [S005].

**Step 2 — Examples.** `2[ab3[c]]x`: inner `3[c]` → `ccc`; `ab` + `ccc` = `abccc`, twice → `abcccabccc`, then `x` → `abcccabcccx`. `3[z]2[y1[w]]` → `zzz` + `ywyw` = `zzzywyw`. Edge inputs: no brackets (`abc`), a count of 10 (two digits), nesting 3 levels deep.

**Step 3 — Break down & design.**
- *Signals:* "nest", brackets — the last opened bracket closes first [S012].
- *Candidates:* (a) recursive descent: a function that decodes until `]` and returns (P5 says recursion is natural here); (b) explicit stack of (prefix so far, repeat count) (P5, our derivation from the stack uses in [S012]).
- *Rejected:* neither is wrong — recursion is acceptable for shallow nesting. We pick (b) because a hostile input with 100 000 nested brackets would make (a) as deep as the nesting, while (b) has no depth limit beyond heap memory.
- *BCR:* O(output length) — every output character must be written.
- *Outline:* `cur` = text of the current level, `count` = digits read; on `[` push (cur, count) and start a fresh level; on `]` pop (prefix, k) and set cur = prefix + k × cur.

**Step 4 — Analyze.** Time O(L) where L is the output length (each character is copied a bounded number of times per nesting level in this simple version — strictly O(L · d) for depth d, which a rope or a reverse construction would improve). Extra space O(d) frames plus the strings.

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

std::string decode(std::string_view s) {
    std::vector<std::pair<std::string, int>> stack;   // (prefix before '[', repeat count)
    std::string cur;
    int count = 0;
    for (char c : s) {
        if (c >= '0' && c <= '9') {
            count = count * 10 + (c - '0');
        } else if (c == '[') {
            stack.emplace_back(std::move(cur), count);  // save this level
            cur.clear();
            count = 0;
        } else if (c == ']') {
            auto [prefix, k] = std::move(stack.back());
            stack.pop_back();
            std::string repeated;
            for (int r = 0; r < k; ++r) repeated += cur;
            cur = std::move(prefix) + repeated;          // back to the outer level
        } else {
            cur += c;
        }
    }
    return cur;
}

int main() {
    for (std::string_view in : {std::string_view{"2[ab3[c]]x"}, std::string_view{"3[z]2[y1[w]]"}})
        std::cout << in << " -> " << decode(in) << '\n';
}
```

**Step 6 — Test.** *Conceptual:* each `[` pushes exactly one frame, each `]` pops one. *Weird-looking code:* `std::move(cur)` followed by `cur.clear()` — a moved-from string is valid but unspecified, so we clear it. *Hot spots:* multi-digit counts (`count * 10`), resetting `count` at `[`. *Small/special cases:* `abc` → `abc` (stack never used); `1[w]` → `w`. Output:
```
2[ab3[c]]x -> abcccabcccx
3[z]2[y1[w]] -> zzzywyw
```

## Common misconceptions
- **"Push the left child first in iterative pre-order."** The stack reverses the order: push right, then left [S053].
- **"The iterative version uses asymptotically less memory."** It still needs O(h); the frames moved from the call stack to the heap [S053].
- **"Post-order is as easy as pre-order."** It needs a stage or a `lastNodeVisited` marker; without it the loop re-enters the right subtree [S053].
- **"Convert every recursion by simulating frames."** Memoised DP recursions are clearer as bottom-up tabulation [S053, S017].
- **"A recursive destructor is always fine."** A long `unique_ptr` chain is destroyed with one frame per node and can overflow the stack [S047].

## Summary
- An explicit stack stores what the call stack stored: the unfinished ancestors with their arguments, locals and return point [S053, S012].
- Pre-order: push right then left; in-order: left spine; post-order: `lastNodeVisited` or a reversed root-right-left pre-order [S053].
- Frames with a *stage* turn any post-order recursion into a loop (our derivation from [S053]).
- Converting does not change Big O (still O(h)); it removes the small, fixed call-stack limit [S053, S017].
- Memoised recursion → tabulation, not frame simulation [S053, S017]; deep `unique_ptr` chains need an iterative destructor [S047].

## Proposal card
| Signal | Method set | Cost | Counter-signal | What instead |
|---|---|---|---|---|
| depth can be ~n (skewed tree, long chain, deep nesting), "iteratively", pause/resume one result at a time | explicit stack of node indices or frame objects `{args, stage}`; left-spine stack for in-order iterators | O(n) time, O(h) heap memory | shallow input (balanced tree, small nesting) and no iterative requirement; overlapping subproblems | plain recursion (clearer); bottom-up DP tabulation [S053, S017] |

## Practice problems
1. **Flood fill without recursion** — recolour the region containing a start cell on a 50×50 map of characters. *Hint: P5 — a stack of cells instead of recursive calls.*
2. **Deepest nesting** — given an expression with `(`, `[` and `{`, report the maximum nesting depth (or −1 if unbalanced). *Hint: P5 — a stack of open brackets.*
3. **In-order iterator** — a BST class with `has_next()` / `next()` returning keys in ascending order, O(h) memory. *Hint: P5 — keep the left spine on a stack; pause/resume.*
4. **Postfix calculator** — evaluate a postfix token list of integers and `+ - *`. *Hint: P5 — push numbers; an operator pops two.*

## Optional external practice
Optional, outside this course. Difficulty labels and free status come from an unverified catalogue [S059] (RR-006). Solve them yourself first; the linked solutions repository has no licence, so read but never copy its code.
- [144 — Binary Tree Preorder Traversal](https://leetcode.com/problems/binary-tree-preorder-traversal/)
- [94 — Binary Tree Inorder Traversal](https://leetcode.com/problems/binary-tree-inorder-traversal/)
- [145 — Binary Tree Postorder Traversal](https://leetcode.com/problems/binary-tree-postorder-traversal/)
- [173 — Binary Search Tree Iterator](https://leetcode.com/problems/binary-search-tree-iterator/)
- [230 — Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/)
- [589 — N-ary Tree Preorder Traversal](https://leetcode.com/problems/n-ary-tree-preorder-traversal/)
- [20 — Valid Parentheses](https://leetcode.com/problems/valid-parentheses/)
- [150 — Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/)
- [394 — Decode String](https://leetcode.com/problems/decode-string/)

## Check questions

### L17-Q1
- subtopic: ST24
- type: mcq
- difficulty: 2
- question: **Which technique?** A payroll service receives company hierarchies as trees and must compute, for every employee, the total salary of everyone below them (including themselves). Most inputs are bushy, but one customer's hierarchy is a single chain one million people long, and the current solution crashes on it. Which method set fits best?
- options: A) recursive DFS that returns subtree totals, with memoisation of each subtree B) explicit stack of frames (node, stage) doing a post-order pass that stores each subtree total C) the same recursive DFS compiled with full optimisation so the calls become loops D) a size-K min-heap of employees keyed by salary
- answer: B
- grading: 1 = B. The million-deep chain overflows a recursive walk; a post-order explicit-stack pass keeps O(n) time and moves the O(h) frames to the heap [S053, S017]. A: memoisation does not reduce depth. C: tail-call elimination is not guaranteed — and this recursion is not a tail call [S047]. D: no top-K signal.

### L17-Q2
- subtopic: ST24
- type: short
- difficulty: 2
- question: Iterative in-order traversal (left-spine version) of the tree 8(4(2, 6), 10(–, 12)). List the stack contents from bottom to top **just before the third node is visited** (popped for output).
- accept: 8 6 | 8, 6 | [8, 6] | 8,6
- answer: 8 6. Push 8, 4, 2; pop 2 (visit 1), its right is empty; pop 4 (visit 2), go right to 6 and push it; stack = 8, 6; then pop 6 (visit 3) [S053].
- grading: 1 = 8 6 (bottom to top); 0.5 = right nodes but reversed order; 0 = otherwise.

### L17-Q3
- subtopic: ST24
- type: true-false
- difficulty: 1
- question: Rewriting a recursive DFS of a binary tree with an explicit stack reduces its worst-case extra memory from O(n) to O(log n).
- answer: False
- grading: 1 = False. The explicit stack still holds the unfinished ancestors, O(h), which is O(n) for a skewed tree; only the location changes (heap instead of call stack) [S053].

### L17-Q4
- subtopic: ST24
- type: explain
- difficulty: 2
- question: In the frame-object rewrite of a post-order computation, each frame holds `{node, stage}`. Explain what the `stage` field stands for in terms of the original recursive function, and why pre-order traversal can do without it while post-order cannot.
- answer: The stage is the saved return point: how far the original function body has progressed (0 = children not started, 1 = left child done, 2 = both done). When a frame is back on top, the stage tells the loop where to continue, as the return address does for a real call (our derivation from [S053]). Pre-order does all its work before the children, so a popped node needs nothing further and can be discarded at once. Post-order work happens after both children return, so the node must stay on the stack and the loop must know whether it is returning from the left or the right child — hence the stage, or the `lastNodeVisited` test [S053].
- grading: 1 = stage = position/return point in the body + why post-order needs it (work after children, left vs right return); 0.5 = only one of the two parts; 0 = describes the stage as depth or value.

### L17-Q5
- subtopic: ST24
- type: short
- difficulty: 2
- question: Keys 9, 7, 5, 3, 1 are inserted in that order into an empty BST (no balancing). An iterative in-order traversal with the left-spine stack is run on it. What is the largest number of nodes on the stack at any moment?
- accept: 5 | five
- answer: 5 — each key becomes the left child of the previous one, so the left spine is the whole tree and all five nodes are pushed before the first visit; the stack size equals the height, O(h) [S053].
- grading: 1 = 5; 0 = any other value (1 is the pre-order answer for this tree, not the in-order one).

### L17-Q6
- subtopic: ST24
- type: exercise
- difficulty: 3
- language: cpp
- question: Write `max_depth(t, root)` for a binary tree stored in an arena (`left`/`right` are indices, −1 = none) **without recursion**: use an explicit stack of (node, depth) pairs. Required: O(n) time, O(h) extra space, and it must work on the 100 000-deep chain built in `main`. An empty tree has depth 0; a single node has depth 1.
- starter:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Node { int value; int left; int right; };
  using Tree = std::vector<Node>;

  int max_depth(const Tree& t, int root) {
      // your code: explicit stack of (node, depth)
      return 0;
  }

  int main() {
      // 1(2(4(7, -), 5), 3(-, 6))
      const Tree sample{{1, 1, 2}, {2, 3, 4}, {3, -1, 5}, {4, 6, -1},
                        {5, -1, -1}, {6, -1, -1}, {7, -1, -1}};
      Tree chain;
      const int n = 100000;
      for (int i = 0; i < n; ++i) chain.push_back({i, i + 1 < n ? i + 1 : -1, -1});
      std::cout << "depth(sample): " << max_depth(sample, 0) << '\n';
      std::cout << "depth(chain): " << max_depth(chain, 0) << '\n';
      std::cout << "depth(empty): " << max_depth(sample, -1) << '\n';
  }
  ```
- expected:
  ```
  depth(sample): 4
  depth(chain): 100000
  depth(empty): 0
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Node { int value; int left; int right; };
  using Tree = std::vector<Node>;

  int max_depth(const Tree& t, int root) {
      if (root < 0) return 0;
      int best = 0;
      std::vector<std::pair<int, int>> stack{{root, 1}};   // (node, depth of that node)
      while (!stack.empty()) {
          const auto [i, d] = stack.back();
          stack.pop_back();
          best = std::max(best, d);
          if (t[i].left >= 0) stack.push_back({t[i].left, d + 1});
          if (t[i].right >= 0) stack.push_back({t[i].right, d + 1});
      }
      return best;
  }

  int main() {
      // 1(2(4(7, -), 5), 3(-, 6))
      const Tree sample{{1, 1, 2}, {2, 3, 4}, {3, -1, 5}, {4, 6, -1},
                        {5, -1, -1}, {6, -1, -1}, {7, -1, -1}};
      Tree chain;
      const int n = 100000;
      for (int i = 0; i < n; ++i) chain.push_back({i, i + 1 < n ? i + 1 : -1, -1});
      std::cout << "depth(sample): " << max_depth(sample, 0) << '\n';
      std::cout << "depth(chain): " << max_depth(chain, 0) << '\n';
      std::cout << "depth(empty): " << max_depth(sample, -1) << '\n';
  }
  ```
- answer: Each stack entry carries the depth that the recursive call would have received as an argument; pop, update the maximum, push children with depth + 1. O(n) time, O(h) stack [S053]. The depth travels in the frame because there is no work after the children (pre-order shape), so no stage is needed.
- grading: 1 = correct output, no recursion, O(n) time and O(h) space; 0.5 = correct output but recursive (crashes or relies on a large stack) or O(n) extra copies; 0 = wrong output / does not compile.
