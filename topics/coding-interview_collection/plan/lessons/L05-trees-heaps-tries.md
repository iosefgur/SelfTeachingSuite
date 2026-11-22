---
id: L05
title: "Trees, BSTs, heaps & tries"
subtopics: [ST08, ST01]
minutes: 60
prerequisites: [L01, L04]
---
> **Method card** (full version in L01) — every worked problem below follows the six steps [S001] and CTCI's flowchart [S005]:
> 1 **Understand** (*Listen*) · 2 **Examples** (*Example*) · 3 **Break down & design** (*Brute force → Optimize → Walk through*)
> 4 **Analyze** (time + space, before code) · 5 **Implement** (*Implement*) · 6 **Test** (*Test*: conceptual → weird code → hot spots → small cases → special cases)
> Today's focus: step 1 (trees are full of hidden assumptions) and the *data-structure brainstorm* in step 3.

## Objectives
By the end of this lesson you can:
1. **Use** tree vocabulary precisely (binary tree vs BST, balanced, complete, full, perfect) and **ask** the clarifying questions an interviewer expects.
2. **Write** in-, pre- and post-order traversals, **validate** a BST with min/max bounds, and **state** the recursion depth O(h).
3. **Explain** heap insert/extract and O(n) bottom-up heapify; **use** `std::priority_queue` as a max-heap and as a min-heap.
4. **Solve** a running-median problem with two heaps and a prefix-count problem with a trie.

## Theory

### Trees and the questions to ask
A tree is a root with zero or more child subtrees, with no cycles — a connected acyclic graph [S013]. Interview tree questions hide assumptions, so step 1 is a list of questions [S013]:
- **Binary tree or binary search tree?** A binary tree only limits each node to two children. A **BST** requires that for every node, *all* left descendants ≤ node < *all* right descendants — the property is about descendants, not just children. The equality convention varies; ask how duplicates are handled [S013].
- **Balanced?** In interviews "balanced" means "not terribly imbalanced" — enough to guarantee O(log n) insert and find, as red-black or AVL trees do — not perfectly symmetric [S013].
- **Complete** (every level full except possibly the last, filled from the left), **full** (every node has 0 or 2 children), **perfect** (full and complete; exactly 2^k − 1 nodes). Do not assume perfect — it is a special case [S013].
- Parent pointers available? [S013]

▶ Check: L05-Q1

### Traversals and recursion depth
The three depth-first orders [S013]: **in-order** (left, node, right), **pre-order** (node first, so the root comes first), **post-order** (node last, so the root comes last). In-order on a BST visits the values in ascending order [S013].

Recursive tree code uses one stack frame per level, so its extra space is **O(h)**, where h is the height: O(log n) for a balanced tree, but **O(n)** for a degenerate one (a "list" built by inserting sorted values) — in C++ that is a real stack-overflow risk on large inputs [S013]. And trees do not imply logarithms: visiting every node is O(n) even in a balanced BST — "a BST doesn't mean there's a log" [S004].

Ownership in C++: `std::unique_ptr<Node> left, right` makes each node own its children (no leaks), but destroying a very deep tree recurses just like the long list of L04 [S047].

▶ Check: L05-Q2

### Heaps
A **binary min-heap** is a complete binary tree in which every node is ≤ its children, so the root is the minimum [S013]. Stored in an array, the children of index i are 2i + 1 and 2i + 2 (our addition in [S013]).
- **Insert**: put the element in the next free slot at the bottom and **bubble up** — swap with the parent while it is smaller. O(log n) [S013].
- **Extract-min**: move the last element to the root and **bubble down**, swapping with the *smaller* child. O(log n) [S013].
- **Building** a heap from n elements: inserting them one by one is O(n log n); Floyd's bottom-up construction (sift down every internal node, from the last one back to the root) is **O(n)** [S037]. Our intuition: about half the nodes are leaves that never move, a quarter move at most one level, and so on, so most sift-downs are short.

**C++ translation trap.** CTCI's heaps are min-heaps; `std::priority_queue<T>` is a **max-heap** by default (`std::less`, `top()` is the largest) [S018, S013]. For a min-heap write `std::priority_queue<int, std::vector<int>, std::greater<int>>` [S018]. `top()` is O(1), `push`/`pop` O(log n), and there is no decrease-key operation [S018]. `std::make_heap`, `push_heap` and `pop_heap` work on a plain vector [S013].

The data-structure brainstorm (step 3) is how CTCI arrives at **two heaps** for the median of a growing stream: go through array, list, BST, heap… and ask what each makes cheap; a max-heap of the lower half plus a min-heap of the upper half exposes the two middle values at their roots [S005].

▶ Check: L05-Q3, L05-Q4, L05-Q6

### Tries
A **trie** (prefix tree) is an n-ary tree whose edges are characters; a path from the root spells a prefix, and an end-of-word marker (a flag, or a special child) says that the path is a complete word [S013]. It answers "is this a prefix of any word?" in O(K) for a K-character string — which is the *same* as hashing the string, also O(K); a trie's advantage is prefix queries, not exact lookup [S013]. When you extend a prefix one character at a time (M → MA → MAN…), keep a pointer to the current node instead of restarting from the root [S013].

In C++ (lowercase words): `std::array<std::unique_ptr<Node>, 26> child;` plus `bool end` [S013]. Adding a per-node counter of words passing through gives "how many words start with p?" in O(K).

▶ Check: L05-Q5

## Worked problems

### Worked problem 1 — Is it a valid BST?

**Step 1 — Understand.** Input: the root of a binary tree of ints (nodes owned by `unique_ptr`). Output: true if it is a binary search tree. Clarifying questions [S013]: duplicates allowed, and on which side? (we use left ≤ node < right); is an empty tree valid? (yes); can values be `INT_MIN`/`INT_MAX`? (yes — so no sentinel bounds).

**Step 2 — Examples.** Tree A (not a perfect tree on purpose [S005]):
```
        8
      /   \
     3     10
    / \
   1   6
      / \
     4   7
```
Every left descendant of 8 (1, 3, 4, 6, 7) is ≤ 8, every node in 3's right subtree (4, 6, 7) is > 3 → valid. Tree B: `8(3(1, 9), 10)` — 9 is a correct right child of 3 but sits in 8's *left* subtree although 9 > 8 → invalid. Edge inputs: empty tree, one node, duplicates on each side.

**Step 3 — Break down & design.** Naive idea (wrong): check each node only against its children — B passes it, which is exactly the misconception [S013]. Brute force (correct): for each node, scan its entire left and right subtrees — O(n²) on a degenerate tree. Optimize (BUD — duplicated work: every scan re-reads the same descendants): pass the allowed range down. The root may be anything; going left, the node's value becomes the upper bound; going right, it becomes the lower bound [S013]. Use `std::optional<int>` bounds so no real value collides with a sentinel [S013]. Walk-through: `valid(n, lo, hi)` = n is null, or `lo < v ≤ hi` (missing bounds pass) and both subtrees are valid with narrowed ranges.

**Step 4 — Analyze.** Brute force O(n²) time worst case (O(n log n) if balanced), O(h) space. Bounds: O(n) time (each node once), O(h) recursion space — O(log n) balanced, O(n) degenerate [S013].

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <memory>
#include <optional>
#include <utility>

struct TreeNode {
    int value = 0;
    std::unique_ptr<TreeNode> left, right;
};

std::unique_ptr<TreeNode> node(int v, std::unique_ptr<TreeNode> l = nullptr, std::unique_ptr<TreeNode> r = nullptr) {
    auto n = std::make_unique<TreeNode>();
    n->value = v;
    n->left = std::move(l);
    n->right = std::move(r);
    return n;
}

// Convention: left subtree <= node < right subtree.
bool valid_bst(const TreeNode* n, std::optional<int> lo = {}, std::optional<int> hi = {}) {
    if (!n) return true;                                       // empty subtree is valid
    if (lo && n->value <= *lo) return false;                   // must be > every ancestor we went right from
    if (hi && n->value > *hi) return false;                    // must be <= every ancestor we went left from
    return valid_bst(n->left.get(), lo, n->value) && valid_bst(n->right.get(), n->value, hi);
}

bool children_only(const TreeNode* n) {                        // the WRONG check, for comparison
    if (!n) return true;
    if (n->left && n->left->value > n->value) return false;
    if (n->right && n->right->value <= n->value) return false;
    return children_only(n->left.get()) && children_only(n->right.get());
}

void inorder(const TreeNode* n, bool& first) {
    if (!n) return;
    inorder(n->left.get(), first);
    std::cout << (first ? "" : " ") << n->value;
    first = false;
    inorder(n->right.get(), first);
}

int main() {
    auto a = node(8, node(3, node(1), node(6, node(4), node(7))), node(10));
    auto b = node(8, node(3, node(1), node(9)), node(10));
    bool first = true;
    std::cout << "inorder A: ";
    inorder(a.get(), first);
    std::cout << '\n';
    std::cout << "A valid: " << valid_bst(a.get()) << '\n';
    std::cout << "B valid: " << valid_bst(b.get()) << '\n';
    std::cout << "B children-only check: " << children_only(b.get()) << '\n';
}
```
Output:
```
inorder A: 1 3 4 6 7 8 10
A valid: 1
B valid: 0
B children-only check: 1
```

**Step 6 — Test.** Conceptual: each recursive call narrows exactly one bound, and the bound comparisons match the stated convention (`<=` against `lo`, `>` against `hi`). Weird code: `std::optional<int>` passed as `n->value` — implicit construction of an engaged optional. Hot spots: the null base case; the duplicate side (a duplicate as a *left* child must pass, as a *right* child must fail); values equal to `INT_MIN`/`INT_MAX`, which sentinel-based code gets wrong [S013]. Small cases: tree B (printed) exposes the children-only bug; also test `2(2, —)` → valid and `2(—, 2)` → invalid. Special cases: empty tree → valid; a 10⁵-node degenerate tree would recurse 10⁵ deep (O(h) stack) [S013].

### Worked problem 2 — Running median of a stream

**Step 1 — Understand.** Input: integers arriving one at a time. Output: after each arrival, the median of everything so far (for an even count, the mean of the two middle values, as a `double`). Questions: how many values (10⁵ or more → per-insert cost matters)? is the median queried after *every* insert? (yes); integer overflow when averaging? (compute in `double`).

**Step 2 — Examples.** Stream `5, 15, 1, 3, 8, 7, 9, 10`. Sorted prefixes and medians: `5` → 5; `5 15` → 10; `1 5 15` → 5; `1 3 5 15` → 4; `1 3 5 8 15` → 5; `1 3 5 7 8 15` → 6; `1 3 5 7 8 9 15` → 7; `1 3 5 7 8 9 10 15` → 7.5. Edge inputs: a single value, all equal values, strictly decreasing input.

**Step 3 — Break down & design.** Brute force: keep a sorted `std::vector` and insert each value at its position (`lower_bound` + `insert`), O(n) per insert because of shifting; the median is then an index lookup. Optimize with the **data-structure brainstorm** [S005]: a hash table — no order; a BST — O(log n) insert if balanced, but finding the middle needs subtree sizes; one heap — gives only the min or max; **two heaps** — a max-heap `lower` holding the smaller half and a min-heap `upper` holding the larger half expose exactly the two middle values [S005]. Invariants: every value in `lower` ≤ every value in `upper`; `lower.size()` equals `upper.size()` or is one larger. Insert: push into `lower` if the value ≤ `lower.top()`, else into `upper`; then move one root across if the sizes drift [S005, S018].

**Step 4 — Analyze.** Brute force: O(n) per insert (O(n²) for the stream), O(1) per query, O(n) space. Two heaps: O(log n) per insert (at most two pushes and one pop), O(1) per query, O(n) space [S018].

**Step 5 — Implement.**
```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <vector>

class RunningMedian {
public:
    void add(int x) {
        if (lower_.empty() || x <= lower_.top()) lower_.push(x);
        else upper_.push(x);
        if (lower_.size() > upper_.size() + 1) {                 // rebalance: lower may hold one extra
            upper_.push(lower_.top());
            lower_.pop();
        } else if (upper_.size() > lower_.size()) {
            lower_.push(upper_.top());
            upper_.pop();
        }
    }
    double median() const {                                      // precondition: at least one value added
        if (lower_.size() > upper_.size()) return lower_.top();
        return (static_cast<double>(lower_.top()) + upper_.top()) / 2.0;
    }
private:
    std::priority_queue<int> lower_;                                         // max-heap (the default!)
    std::priority_queue<int, std::vector<int>, std::greater<int>> upper_;    // min-heap
};

int main() {
    RunningMedian rm;
    bool first = true;
    for (int x : {5, 15, 1, 3, 8, 7, 9, 10}) {
        rm.add(x);
        std::cout << (first ? "" : " ") << rm.median();
        first = false;
    }
    std::cout << '\n';
}
```
Output:
```
5 10 5 4 5 6 7 7.5
```

**Step 6 — Test.** Conceptual: after every `add` both invariants hold, so the median is either `lower.top()` or the mean of both tops. Weird code: `upper_.size() + 1` — written that way to avoid unsigned subtraction. Hot spots: the heap directions (swap them and every median is wrong — the classic translation bug [S018]); the averaging cast (two large ints would overflow if added as `int`). Small cases: the first three prints (1, 2 and 3 values). Special cases to add: all equal values (`4 4 4` → 4 4 4), a strictly decreasing stream (forces a rebalance on every insert).

### Worked problem 3 — Prefix counts with a trie

**Step 1 — Understand.** Input: a dictionary of lowercase words, then queries. Output: for a prefix p, how many words start with p; for a word w, whether it is in the dictionary. Questions: alphabet? (a–z only); duplicates in the dictionary? (no); is a word a prefix of itself? (yes — `car` counts for prefix `car`).

**Step 2 — Examples.** Words `car, card, care, cat, dog`. Prefix `car` → car, card, care = 3; `ca` → 4; `do` → 1; `z` → 0. Whole word `ca` → no (it is only a prefix); `card` → yes. Edge inputs: the empty prefix (→ all 5 words), a prefix longer than every word.

**Step 3 — Break down & design.** Brute force: for each query, scan all w words and compare up to s characters — O(w·s) per query. Optimize (precompute — the dictionary is fixed, queries are many): a trie where each node stores `pass`, the number of words whose path goes through it, and `end` [S013]. A query walks K characters and reads `pass`; a missing child means 0.

**Step 4 — Analyze.** Brute force: O(w·s) per query, no extra space. Trie: building O(total characters) time and space (up to 26 child slots per node); each query O(K) for a K-character prefix — the same as hashing the query [S013], but a hash set of words cannot answer prefix counts without storing every prefix.

**Step 5 — Implement.**
```cpp
#include <array>
#include <cstddef>
#include <iostream>
#include <memory>
#include <string_view>

class Trie {
public:
    void insert(std::string_view word) {
        Node* n = &root_;
        for (char ch : word) {
            auto& next = n->child[index(ch)];
            if (!next) next = std::make_unique<Node>();
            n = next.get();
            ++n->pass;                                   // one more word passes through this node
        }
        n->end = true;
    }
    int count_prefix(std::string_view prefix) const {
        const Node* n = find(prefix);
        return n ? n->pass : 0;
    }
    bool has_word(std::string_view word) const {
        const Node* n = find(word);
        return n && n->end;
    }

private:
    struct Node {
        std::array<std::unique_ptr<Node>, 26> child{};
        int pass = 0;
        bool end = false;
    };
    static std::size_t index(char ch) { return static_cast<std::size_t>(ch - 'a'); }   // precondition: 'a'..'z'
    const Node* find(std::string_view s) const {
        const Node* n = &root_;
        for (char ch : s) {
            n = n->child[index(ch)].get();
            if (!n) return nullptr;                      // the path ends: no word has this prefix
        }
        return n;
    }
    Node root_;
};

int main() {
    Trie t;
    for (std::string_view w : {"car", "card", "care", "cat", "dog"}) t.insert(w);
    for (std::string_view p : {"car", "ca", "do", "z"}) std::cout << "prefix " << p << ": " << t.count_prefix(p) << '\n';
    for (std::string_view w : {"ca", "card"}) std::cout << "word " << w << ": " << t.has_word(w) << '\n';
}
```
Output:
```
prefix car: 3
prefix ca: 4
prefix do: 1
prefix z: 0
word ca: 0
word card: 1
```

**Step 6 — Test.** Conceptual: `pass` is incremented once per word per node on its path, so a node's `pass` is exactly the number of words below or ending at it. Weird code: `ch - 'a'` — any non-lowercase byte would index out of range, so the precondition must be checked or documented. Hot spots: `ca` must report 0 as a *word* but 4 as a *prefix* (the `end` flag); the root's own `pass` is never incremented, so the empty prefix returns 0 here — a deliberate decision to state in step 1 or fix by counting at the root. Small cases: the six printed queries. Refactor note: `find` is shared by both queries instead of duplicating the walk [S005].

## Common misconceptions
- **"Binary tree = BST."** A binary tree only limits the number of children; ask [S013].
- **"Checking each node against its children proves a BST."** The property is about all descendants; tree B passes the children check [S013].
- **"A tree algorithm must be O(log n)."** Visiting every node is O(n), even in a balanced BST [S004].
- **"Building a heap is O(n log n)."** Only by repeated insertion; bottom-up heapify is O(n) [S037].
- **"`std::priority_queue` is a min-heap."** It is a max-heap by default; use `std::greater<>` for a min-heap [S018].
- **"A trie beats a hash table for exact lookup."** Both are O(K) for a K-character key; tries win on prefix queries [S013].
- **"Tree recursion uses O(log n) stack."** It uses O(h), which is O(n) for a degenerate tree [S013].

## Summary
- Clarify before coding: binary or BST, balanced, duplicates and their side, parent links; never assume a perfect tree [S013].
- In-order of a BST is sorted; validate a BST with bounds passed down (O(n) time, O(h) space), not by checking children [S013].
- Heaps: bubble up / bubble down in O(log n); bottom-up heapify O(n); `std::priority_queue` is a max-heap unless you pass `std::greater` [S013, S037, S018].
- The data-structure brainstorm finds two heaps for a running median: O(log n) insert, O(1) median [S005].
- Tries answer prefix questions in O(K); per-node counters turn them into prefix counts [S013].

## Practice problems
1. *K-th smallest in a BST.* Return the k-th smallest value of a BST without visiting more nodes than necessary. Hint: in-order traversal with an early stop (iterative with an explicit stack avoids O(h) recursion).
2. *Top scores.* From a stream of n scores keep the k largest in O(n log k). Hint: a size-k **min**-heap whose root is the weakest of the current top k.
3. *Tree height without recursion.* Compute the height of a binary tree iteratively. Hint: level-order traversal with a `std::queue`, counting levels.

## Check questions

### L05-Q1
- subtopic: ST08
- type: true-false
- difficulty: 1
- question: A binary tree is a binary search tree if, for every node, its left child (if any) is ≤ the node and its right child (if any) is > the node.
- answer: False
- grading: 1 = False. The BST property must hold for all descendants, not only immediate children — e.g. `8(3(1, 9), 10)` passes the children check, but 9 is in 8's left subtree [S013].

### L05-Q2
- subtopic: ST08
- type: short
- difficulty: 2
- question: The values 1, 2, 3, …, 1000 are inserted in increasing order into a plain BST with no balancing, and then a recursive in-order traversal prints them. How deep does the recursion get — roughly how many nested calls are on the stack at the deepest point? (a number)
- answer: about 1000 (1000 node frames; 1001 if you count the call on the final null child)
- accept: 1000 | 1001 | 999 | about 1000 | ~1000
- grading: 1 = about 1000. Sorted insertion builds a degenerate tree of height n, and recursion depth is O(h) = O(n) [S013]. 0 = 10 (log₂ 1000 — the "tree recursion is O(log n)" misconception).

### L05-Q3
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: What does this print? `std::priority_queue<int> pq; for (int x : {4, 9, 2, 7}) pq.push(x); std::cout << pq.top();`
- options: A) 2 B) 4 C) 7 D) 9
- answer: D
- grading: 1 = D. `std::priority_queue` with the default `std::less` is a max-heap, so `top()` is the largest element [S018]. A is the Java/CTCI min-heap assumption [S013, S018].

### L05-Q4
- subtopic: ST08
- type: explain
- difficulty: 2
- question: You have one million integers in a `std::vector` and need them in a heap. Option 1: create an empty heap and push them one at a time. Option 2: bottom-up heapify (`std::make_heap`, Floyd's construction). Give the Big O of each and explain, in a few sentences, why the second is cheaper even though each sift-down can cost O(log n).
- answer: Option 1: n pushes × O(log n) = O(n log n). Option 2: O(n) [S037]. Reason (our intuition): bottom-up heapify sifts down each internal node starting from the bottom; a node's sift-down cost is bounded by its *height*, not by log n, and most nodes are near the bottom — about half are leaves (cost 0), a quarter have height 1, an eighth height 2… — so the total is n·(0/2 + 1/4 + 2/8 + …), a constant times n. Pushing one at a time instead bubbles *up*, and the many nodes near the bottom are the ones that may travel all log n levels.
- grading: 1 = both complexities right AND the "cost ∝ height, most nodes are low" argument; 0.5 = complexities right without the argument; 0 = claims both are O(n log n) (the misconception [S037]).

### L05-Q5
- subtopic: ST08
- type: exercise
- difficulty: 3
- language: cpp
- question: Extend the trie of Worked problem 3 with `bool erase(std::string_view word)`: if the word is present, remove it so that prefix counts and word lookups are correct afterwards, and return `true`; if it is absent, change nothing and return `false`. Nodes whose `pass` drops to 0 may be freed (bonus) or left in place. `main` is given.
- starter:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <memory>
  #include <string_view>

  class Trie {
  public:
      void insert(std::string_view word) {
          Node* n = &root_;
          for (char ch : word) {
              auto& next = n->child[index(ch)];
              if (!next) next = std::make_unique<Node>();
              n = next.get();
              ++n->pass;
          }
          n->end = true;
      }
      int count_prefix(std::string_view prefix) const { const Node* n = find(prefix); return n ? n->pass : 0; }
      bool has_word(std::string_view word) const { const Node* n = find(word); return n && n->end; }
      bool erase(std::string_view word) {
          // TODO
          return false;
      }

  private:
      struct Node {
          std::array<std::unique_ptr<Node>, 26> child{};
          int pass = 0;
          bool end = false;
      };
      static std::size_t index(char ch) { return static_cast<std::size_t>(ch - 'a'); }
      const Node* find(std::string_view s) const {
          const Node* n = &root_;
          for (char ch : s) { n = n->child[index(ch)].get(); if (!n) return nullptr; }
          return n;
      }
      Node root_;
  };

  int main() {
      Trie t;
      for (std::string_view w : {"tea", "ten", "ted", "to", "inn", "in"}) t.insert(w);
      std::cout << "prefix te: " << t.count_prefix("te") << '\n';
      std::cout << "erase ten: " << t.erase("ten") << '\n';
      std::cout << "prefix te: " << t.count_prefix("te") << '\n';
      std::cout << "prefix t: " << t.count_prefix("t") << '\n';
      std::cout << "word ten: " << t.has_word("ten") << '\n';
      std::cout << "erase zzz: " << t.erase("zzz") << '\n';
      std::cout << "erase te: " << t.erase("te") << '\n';
      std::cout << "prefix in: " << t.count_prefix("in") << '\n';
  }
  ```
- expected:
  ```
  prefix te: 3
  erase ten: 1
  prefix te: 2
  prefix t: 3
  word ten: 0
  erase zzz: 0
  erase te: 0
  prefix in: 2
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>
  #include <memory>
  #include <string_view>

  class Trie {
  public:
      void insert(std::string_view word) {
          Node* n = &root_;
          for (char ch : word) {
              auto& next = n->child[index(ch)];
              if (!next) next = std::make_unique<Node>();
              n = next.get();
              ++n->pass;
          }
          n->end = true;
      }
      int count_prefix(std::string_view prefix) const { const Node* n = find(prefix); return n ? n->pass : 0; }
      bool has_word(std::string_view word) const { const Node* n = find(word); return n && n->end; }
      bool erase(std::string_view word) {
          if (!has_word(word)) return false;               // absent (or only a prefix): change nothing
          Node* n = &root_;
          for (char ch : word) {
              auto& next = n->child[index(ch)];
              if (--next->pass == 0) {                      // no other word uses the rest of this path
                  next.reset();                             // frees the whole (now unused) subtree
                  return true;
              }
              n = next.get();
          }
          n->end = false;
          return true;
      }

  private:
      struct Node {
          std::array<std::unique_ptr<Node>, 26> child{};
          int pass = 0;
          bool end = false;
      };
      static std::size_t index(char ch) { return static_cast<std::size_t>(ch - 'a'); }
      const Node* find(std::string_view s) const {
          const Node* n = &root_;
          for (char ch : s) { n = n->child[index(ch)].get(); if (!n) return nullptr; }
          return n;
      }
      Node root_;
  };

  int main() {
      Trie t;
      for (std::string_view w : {"tea", "ten", "ted", "to", "inn", "in"}) t.insert(w);
      std::cout << "prefix te: " << t.count_prefix("te") << '\n';
      std::cout << "erase ten: " << t.erase("ten") << '\n';
      std::cout << "prefix te: " << t.count_prefix("te") << '\n';
      std::cout << "prefix t: " << t.count_prefix("t") << '\n';
      std::cout << "word ten: " << t.has_word("ten") << '\n';
      std::cout << "erase zzz: " << t.erase("zzz") << '\n';
      std::cout << "erase te: " << t.erase("te") << '\n';
      std::cout << "prefix in: " << t.count_prefix("in") << '\n';
  }
  ```
- answer: Check first that the word is present (`has_word`) — otherwise decrementing counts would corrupt the trie, and a mere prefix such as `te` must not be erased. Then walk the path decrementing `pass`; when a node's count reaches 0, no other word uses it, so `reset()` that child (its subtree is freed by `unique_ptr`) and stop; otherwise clear `end` at the last node. O(K) time for a K-character word [S013].
- grading: 1 = compiles, output matches, presence check before decrementing, O(K); 0.5 = output matches but erasing an absent word or a prefix would corrupt counts (no presence check), or O(total size) rebuild; 0 = wrong output or doesn't compile.

### L05-Q6
- subtopic: ST01
- type: explain
- difficulty: 2
- question: **Data-structure brainstorm.** A service keeps a growing set of integers. It needs `insert(x)` and `ceiling(q)` — the smallest stored value ≥ q — both called about 10⁵ times, interleaved. Go through at least four candidate structures (say what each makes cheap and what it makes expensive for *these* two operations), pick one, and give the resulting time per operation and the C++ type you would use.
- answer: Unsorted `vector`: insert O(1) amortized, ceiling O(n) scan. Sorted `vector`: ceiling O(log n) by binary search (`lower_bound`), insert O(n) shifting. Hash set: insert O(1) average, but no order — ceiling is O(n). Heap: only the min (or max) is cheap; ceiling of an arbitrary q is O(n). Linked list: O(n) both. Balanced BST: insert O(log n) and ceiling O(log n) by walking down. Pick the balanced BST: `std::set<int>` with `s.lower_bound(q)` — ordered associative containers are searched in O(log n) [S018]; the brainstorm itself is CTCI's technique of trying each structure in turn [S005].
- grading: 1 = ≥ 4 structures each with the right cheap/expensive operation, picks a balanced BST / `std::set` with O(log n) for both; 0.5 = correct choice but brainstorm thin (< 4 or wrong costs), or a sorted vector chosen with its O(n) insert acknowledged; 0 = picks a hash set or heap.
