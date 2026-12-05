---
id: L13
title: "Lock-free programming: CAS loops, a lock-free stack, progress guarantees, ABA and safe reclamation"
subtopics: [ST19, ST20]
minutes: 55
prerequisites: [L12]
---
# Lock-free programming: CAS loops, a lock-free stack, progress guarantees, ABA and safe reclamation

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `std::hazard_pointer` and `std::rcu_*` are C++26 and **not** available on this toolchain: they appear only as text [S013, S020] · sources read 2026-12-04 [S007, S010, S011, S016, S017, S020, S023]

Day 12 gave you every memory order. Today we use the most powerful atomic operation, compare-and-swap, to build
data structures without a mutex, and we meet the two problems that make this hard: the ABA problem and the
question of **when a removed node may be freed**. The honest conclusion comes first: CP.100 says "don't use
lock-free programming unless you absolutely have to" [S010]. You learn it here to read such code, to judge it,
and to know what the C++26 reclamation tools are for.

## Objectives
By the end you can:
1. **Explain** what `compare_exchange_weak` and `compare_exchange_strong` do on success and failure, and choose between them.
2. **Write** a CAS loop that applies any update function atomically (snapshot, compute, try to publish, retry).
3. **Build** a lock-free stack `push` and a leak-free `pop` that defers deletion until no thread can still read the node.
4. **Distinguish** wait-free, lock-free and obstruction-free progress.
5. **Describe** the ABA problem, the tagged-pointer fix, and how hazard pointers and RCU make reclamation safe.

## Theory

### compare-and-swap in C++
`a.compare_exchange_strong(expected, desired)` atomically compares the value in `a` with `expected`. If they are
equal it stores `desired` (a read-modify-write) and returns `true`; otherwise it **loads the current value into
`expected`** and returns `false` [S007]. The comparison is bitwise, like `memcmp`. It takes two memory orders:
one for success (the RMW) and one for failure (a plain load), and the failure order may not be stronger [S007].

`compare_exchange_weak` may fail **spuriously**, returning `false` even though the values were equal, because some
CPUs implement CAS with load-linked/store-conditional instructions [S007]. The rule:
- In a **loop** use `weak`: a spurious failure only costs one more iteration, and it can be cheaper.
- When you **don't loop** (a single "try once"), use `strong` [S007].

▶ Check: see L13-Q1

### The CAS loop
Any update `x = f(x)` can be made atomic with the same four steps: take a snapshot, compute the new value from the
snapshot, try to publish it with CAS, and retry if another thread changed the value in between [S016, S023].

```cpp
// Fragment
template <class T, class F>
T fetch_update(std::atomic<T>& a, F f) {
    T old = a.load();
    while (!a.compare_exchange_weak(old, f(old))) {
        // old now holds the current value; f is applied again
    }
    return old;
}
```

Two rules make the loop correct: `f` must be a pure function of its argument (it may run several times), and the
loop must re-read `old` on every failure, which `compare_exchange_*` does for you [S007]. `fetch_add` and friends
exist for the common cases; C++26 adds `fetch_max`/`fetch_min` [S007], which on C++20 you write as a CAS loop.

▶ Check: see L13-Q3

### A lock-free stack
A stack is a singly linked list whose `head` is a `std::atomic<Node*>` [S023].
- **push**: create the node, set `node->next = head`, then CAS `head` from `node->next` to `node`. If another
  thread pushed first, the CAS fails, `node->next` is updated with the new head, and we retry. Nobody else can see
  the new node before the successful CAS, so writing its fields needs no synchronization; the CAS must be
  `release` so a popping thread that `acquire`s the head sees the value [S007, S023].
- **pop**: read `old = head`, then CAS `head` from `old` to `old->next`. On success `old` is ours.

As in Day 9, `pop` returns the value and removes it in **one** operation; separate `top()` and `pop()` would be an
interface race [S023].

The hard part is what to do with `old` after a successful pop. Another thread may have read the same `old` a
moment earlier and is about to read `old->next`. Deleting `old` at once makes that read a use-after-free [S023,
S017]. The simplest safe answers are:
1. **Never free while threads run.** Keep removed nodes in a retired list and free them after all users have
   joined (our Example 2). Correct, but memory grows while the structure is in use; S023's "complete" stack simply
   leaks for this reason.
2. **Safe memory reclamation**: hazard pointers or RCU (below), which free a node once no reader can still hold it.
3. **Take the whole list at once.** `head.exchange(nullptr)` (S017's `list_pop_all`) gives one thread exclusive
   ownership of every node it removed; nobody else can be reading them, so it may delete them immediately.

### Progress guarantees
"Lock-free" is a property of the **progress** a structure guarantees, not merely "uses no mutex" [S016]. From
strongest to weakest [S017 14.2]:

| Class | Guarantee |
|---|---|
| wait-free | **every** thread completes its operation in a finite number of its own steps |
| lock-free | **at least one** thread makes progress; others may retry (starve) indefinitely |
| obstruction-free | a thread makes progress if it runs **in isolation** (no contention) |
| blocking (mutex) | a suspended lock holder can stop everybody |

The CAS-loop stack is lock-free but not wait-free: a CAS fails only because **another** thread's CAS succeeded,
so the system as a whole progresses, but one unlucky thread may retry forever [S016, S017]. Its practical value:
suspending or descheduling one thread cannot stop the others [S016]. `pop` on an empty structure returning "empty"
does not break the guarantee [S016].

▶ Check: see L13-Q2

### When not to
- CP.100: don't write lock-free code unless you absolutely must; it is hard to get right, the bugs appear rarely,
  and testing hardly finds them. Its example is a CAS list insert with an ABA bug [S010].
- CP.101/102: distrust your hardware/compiler combination, retest after every change, and study the literature [S010].
- Lock-free is **not automatically faster**: every CAS needs exclusive ownership of the cache line, so a hot
  `head` is contended just like a lock [S017 3.1.3]. Measure; a mutex with a short critical section often wins.
- Default `seq_cst` atomics are the "safe and simple" exception to CP.100 [S010]; weaker orders are an optimization
  for later [S023].

### The ABA problem
A CAS checks that the value is the **same**, not that **nothing happened** [S017 14.2]. In a stack whose nodes can be
freed and reused:
1. T1 starts `pop`: reads `head = A` and `next = B`, then is descheduled.
2. T2 pops A, pops B and frees B, then pushes a new node that happens to reuse A's address (or pushes A back).
   The stack is now `A → C`.
3. T1 resumes: `CAS(head, A, B)` **succeeds**, because head is A again. `head` now points to the freed B.

The memory was reused, so the address is "A" again, and T1's stale `next` corrupts the structure. Example 3
simulates exactly this, step by step, in one thread.

Fixes:
- **Tagged pointers** (version counters): store a counter next to the pointer and increment it on every change, so
  the CAS compares (pointer, tag). After T2's changes the tag differs and T1's CAS fails (Example 3). This needs a
  CAS wide enough for both, or spare pointer bits.
- **Don't reuse memory that a thread may still hold**: this is what safe reclamation guarantees. A node cannot
  come back as "A" while T1 holds a protected pointer to it [S017, S020].

▶ Check: see L13-Q4

### Hazard pointers and RCU (C++26, concepts only)
Both make removal safe by **deferring** deletion; a removed node is **retired** to a library instead of deleted [S020].
- **Hazard pointers** [S017 9.3, S020 P2530]: before dereferencing a shared pointer, a reader publishes it in a
  hazard pointer that it alone owns ("don't reclaim this while I point at it"), then re-checks that it is still
  reachable. A retired object is reclaimed only after no hazard pointer has pointed to it continuously since before
  its retirement. S017 calls this an "inside-out reference count". The C++26 API: `hazard_pointer_obj_base<T>`
  with `retire()`, `make_hazard_pointer()`, `h.protect(src)`, `h.try_protect(ptr, src)`.
- **RCU** (read-copy-update) [S017 9.5, S020 P2545]: readers enter a cheap read-side section; a writer publishes a
  new version, retires the old one, and the old one is freed only after a **grace period**, when every reader that
  existed before the retirement has finished. C++26: `rcu_obj_base<T>`, `rcu_retire()`, `rcu_synchronize()`,
  `rcu_barrier()`, `rcu_default_domain()`.

```text
// C++26 sketch (not available on MSVC /std:c++20; shown as text only)
struct Data : std::hazard_pointer_obj_base<Data> { /* ... */ };
std::atomic<Data*> pdata;
// reader
std::hazard_pointer h = std::make_hazard_pointer();
Data* p = h.protect(pdata);      // p cannot be reclaimed while h protects it
use(*p);
// writer
Data* old = pdata.exchange(new Data{/*...*/});
old->retire();                   // freed later, when no hazard pointer protects it
```

S020's comparison of the three ways to protect readers (P2545 Table 1):

| | reference counting | hazard pointers | RCU |
|---|---|---|---|
| readers | slow, unscalable | fast, scalable | fast, scalable |
| unreclaimed objects | bounded | bounded | **unbounded** |
| traversal retries? | if object deleted | if object deleted | **never** |
| reclamation latency | fast | slow | slow |

`std::atomic<std::shared_ptr<T>>` (Day 12) is reference counting packaged for C++20: safe, but it is not lock-free
on this course's MSVC and readers contend on the count [S007, S012].

▶ Check: see L13-Q5, L13-Q6

## Worked examples

### Example 1: a generic CAS loop (fetch_min)
Four threads scan their quarter of the data and fold each value into a shared minimum. C++20 has no `fetch_min`,
so `fetch_update` applies `std::min` with a CAS loop. The result does not depend on the interleaving, because
`min` is associative and commutative.

```cpp
#include <algorithm>
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

template <class T, class F>
T fetch_update(std::atomic<T>& a, F f) {
    T old = a.load();
    while (!a.compare_exchange_weak(old, f(old))) {
    }
    return old;
}

int main() {
    std::vector<int> data(4000);
    for (int i = 0; i < 4000; ++i) data[static_cast<std::size_t>(i)] = (i * 37) % 1001 - 17;

    std::atomic<int> lowest{1'000'000};
    {
        std::vector<std::jthread> ts;
        for (int t = 0; t < 4; ++t) {
            ts.emplace_back([&, t] {
                for (int i = t * 1000; i < (t + 1) * 1000; ++i) {
                    int v = data[static_cast<std::size_t>(i)];
                    fetch_update(lowest, [v](int cur) { return std::min(cur, v); });
                }
            });
        }
    }
    std::cout << "lowest = " << lowest.load() << '\n';
}
```

Output:
```
lowest = -17
```

`(i * 37) % 1001` takes the value 0 at i = 0 (and i = 1001, 2002, 3003), so the minimum is −17. The program never
prints how many retries happened: that number depends on timing.

### Example 2: a lock-free stack with deferred deletion
Phase 1: four threads push 1,000 values each. Phase 2: four threads pop until the stack is empty. Popped nodes go
to each thread's `retired` list and are deleted only after all poppers have joined, so no thread can read a freed
node, and since no address is reused while the threads run, ABA cannot happen either.

```cpp
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

class LockFreeStack {
    struct Node {
        int value;
        Node* next;
    };
    std::atomic<Node*> head_{nullptr};

public:
    void push(int v) {
        Node* n = new Node{v, head_.load(std::memory_order_relaxed)};
        while (!head_.compare_exchange_weak(n->next, n,
                                            std::memory_order_release,
                                            std::memory_order_relaxed)) {
        }
    }
    // Pops one value; the node is not deleted but handed to the caller's retired list.
    bool pop(int& out, std::vector<void*>& retired) {
        Node* old = head_.load(std::memory_order_acquire);
        while (old && !head_.compare_exchange_weak(old, old->next,
                                                   std::memory_order_acquire,
                                                   std::memory_order_acquire)) {
        }
        if (!old) return false;
        out = old->value;
        retired.push_back(old);
        return true;
    }
    static void reclaim(std::vector<void*>& retired) {
        for (void* p : retired) delete static_cast<Node*>(p);
        retired.clear();
    }
};

int main() {
    LockFreeStack s;
    {
        std::vector<std::jthread> pushers;
        for (int t = 0; t < 4; ++t) {
            pushers.emplace_back([&s, t] {
                for (int i = 1; i <= 1000; ++i) s.push(t * 1000 + i);
            });
        }
    }

    std::vector<std::vector<void*>> retired(4);
    std::vector<long long> sums(4, 0);
    std::vector<int> counts(4, 0);
    {
        std::vector<std::jthread> poppers;
        for (std::size_t t = 0; t < 4; ++t) {
            poppers.emplace_back([&, t] {
                int v = 0;
                while (s.pop(v, retired[t])) {
                    sums[t] += v;
                    ++counts[t];
                }
            });
        }
    }   // every popper has finished: nobody can still read a retired node

    long long sum = 0;
    int count = 0;
    for (std::size_t t = 0; t < 4; ++t) {
        sum += sums[t];
        count += counts[t];
        LockFreeStack::reclaim(retired[t]);
    }
    std::cout << "popped " << count << " values, sum " << sum << '\n';
}
```

Output:
```
popped 4000 values, sum 8002000
```

How the 4,000 values are split between the poppers varies from run to run, so the program prints only the totals.

### Example 3: ABA, simulated step by step
Real ABA needs an unlucky interleaving, so we replay the three steps of the Theory section in one thread. Nodes
live in an array and "pointers" are indices; a freed node is only marked. The second half packs a tag next to the
index in one 64-bit atomic, and the same script now makes T1's CAS fail.

```cpp
#include <atomic>
#include <cstdint>
#include <iostream>

struct Node {
    int next = -1;     // index of the next node, -1 = none
    bool freed = false;
};

int main() {
    const char* name = "ABC";
    // ---- plain index CAS ----
    {
        Node n[3];
        n[0].next = 1; n[1].next = 2;             // A -> B -> C
        std::atomic<int> head{0};

        int t1_old = head.load();                  // T1: reads head = A
        int t1_next = n[t1_old].next;              // T1: reads next = B, then is descheduled

        head.store(n[0].next);                     // T2: pops A
        head.store(n[1].next);                     // T2: pops B ...
        n[1].freed = true;                         //     ... and frees B
        n[0].next = head.load(); head.store(0);    // T2: pushes A again: A -> C

        bool ok = head.compare_exchange_strong(t1_old, t1_next);   // T1 resumes
        std::cout << "plain CAS: " << (ok ? "succeeded" : "failed")
                  << ", head = " << name[head.load()]
                  << (n[head.load()].freed ? " (freed node!)" : "") << '\n';
    }
    // ---- tagged CAS: (tag << 32) | index ----
    {
        auto pack = [](std::uint64_t tag, std::uint64_t idx) { return (tag << 32) | idx; };
        auto idx_of = [](std::uint64_t w) { return static_cast<int>(w & 0xFFFFFFFFu); };
        auto tag_of = [](std::uint64_t w) { return w >> 32; };

        Node n[3];
        n[0].next = 1; n[1].next = 2;
        std::atomic<std::uint64_t> head{pack(0, 0)};
        auto set_head = [&](int idx) {             // every change bumps the tag
            std::uint64_t w = head.load();
            head.store(pack(tag_of(w) + 1, static_cast<std::uint64_t>(idx)));
        };

        std::uint64_t t1_old = head.load();
        int t1_next = n[idx_of(t1_old)].next;

        set_head(n[0].next);
        set_head(n[1].next);
        n[1].freed = true;
        n[0].next = idx_of(head.load()); set_head(0);

        bool ok = head.compare_exchange_strong(
            t1_old, pack(tag_of(t1_old) + 1, static_cast<std::uint64_t>(t1_next)));
        std::cout << "tagged CAS: " << (ok ? "succeeded" : "failed")
                  << " (tag " << tag_of(head.load()) << ")";
        if (!ok) {                                 // T1 retries with the fresh snapshot
            int next = n[idx_of(t1_old)].next;
            head.compare_exchange_strong(
                t1_old, pack(tag_of(t1_old) + 1, static_cast<std::uint64_t>(next)));
            std::cout << ", retry pops A, head = " << name[idx_of(head.load())];
        }
        std::cout << '\n';
    }
}
```

Output:
```
plain CAS: succeeded, head = B (freed node!)
tagged CAS: failed (tag 3), retry pops A, head = C
```

## Common misconceptions
- "Lock-free means faster." Every CAS takes exclusive ownership of the cache line; under contention a lock-free
  structure can be slower than a mutex [S017, S010 CP.100].
- "Lock-free means no thread can starve." Lock-free only promises that **some** thread progresses; that is wait-free [S017].
- "`compare_exchange_weak` is a buggy version of `strong`." It may fail spuriously by design; inside a loop that is harmless [S007].
- "A successful CAS proves nothing changed." It proves the value is equal again: that is ABA [S017].
- "After a successful pop I own the node, so I can delete it." Another thread may still be reading it; deletion must be deferred (retire list, hazard pointers, RCU) [S023, S020].
- "RCU bounds memory." Unreclaimed objects are unbounded until a grace period ends [S020].

## Summary
- `compare_exchange` stores on equality and otherwise loads the current value into `expected`; use `weak` in loops, `strong` for a single try.
- A CAS loop (snapshot, compute, publish, retry) makes any pure update atomic.
- A lock-free stack is a CAS on `head`; the hard part is when a popped node may be freed.
- Wait-free: everyone progresses; lock-free: someone progresses; obstruction-free: progress alone.
- ABA: equal value ≠ unchanged; fix with tags or with safe reclamation (C++26 hazard pointers, RCU), and follow CP.100.

## Check questions

### L13-Q1
- subtopic: ST19
- type: mcq
- difficulty: 1
- question: `int expected = 5; bool ok = a.compare_exchange_strong(expected, 9);` runs while `a` holds 7. What are `ok`, `a` and `expected` afterwards (if no other thread intervenes)?
- options: A) ok = false, a = 7, expected = 7 B) ok = false, a = 7, expected = 5 C) ok = true, a = 9, expected = 5 D) ok = false, a = 9, expected = 7
- answer: A
- grading: 1 = A: on failure nothing is stored and the current value is loaded into `expected` [S007]. 0 = any other option.

### L13-Q2
- subtopic: ST19
- type: short
- difficulty: 1
- question: Which progress guarantee says that **every** thread completes its operation in a finite number of its own steps, whatever the other threads do? (One word, with hyphen.)
- answer: wait-free [S017]
- accept: wait-free | wait free | waitfree
- grading: 1 = wait-free; 0 = lock-free (only some thread progresses), obstruction-free.

### L13-Q3
- subtopic: ST19
- type: exercise
- difficulty: 2
- language: cpp
- question: A ticket office has 500 tickets in `std::atomic<int> sold`. Implement `try_sell(sold, limit)` with a CAS loop: it increments `sold` only if `sold < limit` and returns whether it did. Eight threads each call it 100 times and count their own successes; `main` prints the total sold and refused. (A plain `fetch_add` followed by a check would overshoot `sold`.)
- starter:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  bool try_sell(std::atomic<int>& sold, int limit) {
      // TODO: CAS loop; never let sold exceed limit
      (void)sold; (void)limit;
      return false;
  }

  int main() {
      std::atomic<int> sold{0};
      std::vector<int> ok(8, 0);
      {
          std::vector<std::jthread> ts;
          for (std::size_t t = 0; t < 8; ++t) {
              ts.emplace_back([&, t] {
                  for (int i = 0; i < 100; ++i)
                      if (try_sell(sold, 500)) ++ok[t];
              });
          }
      }
      int granted = 0;
      for (int k : ok) granted += k;
      std::cout << "sold " << sold.load() << ", granted " << granted
                << ", refused " << 800 - granted << '\n';
  }
  ```
- expected:
  ```
  sold 500, granted 500, refused 300
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  bool try_sell(std::atomic<int>& sold, int limit) {
      int cur = sold.load();
      while (cur < limit) {
          if (sold.compare_exchange_weak(cur, cur + 1)) return true;
          // cur was reloaded; the loop re-checks the limit
      }
      return false;
  }

  int main() {
      std::atomic<int> sold{0};
      std::vector<int> ok(8, 0);
      {
          std::vector<std::jthread> ts;
          for (std::size_t t = 0; t < 8; ++t) {
              ts.emplace_back([&, t] {
                  for (int i = 0; i < 100; ++i)
                      if (try_sell(sold, 500)) ++ok[t];
              });
          }
      }
      int granted = 0;
      for (int k : ok) granted += k;
      std::cout << "sold " << sold.load() << ", granted " << granted
                << ", refused " << 800 - granted << '\n';
  }
  ```
- answer: `int cur = sold.load(); while (cur < limit) { if (sold.compare_exchange_weak(cur, cur + 1)) return true; } return false;`. A failed CAS reloads `cur`, so the limit is re-checked against the current value; `sold` never passes 500 [S007, S016].
- grading: 1 = CAS loop that re-checks the limit after every failed CAS, output matches [S007, S016]; 0.5 = output matches but uses a mutex; 0 = `fetch_add` then check (sold may exceed 500), or wrong output.

### L13-Q4
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: In a lock-free stack, thread T1 has read `old = head` and `next = old->next` but not yet done its CAS. Why must the thread that successfully pops `old` not `delete` it at once?
- options: A) Because `delete` is not thread-safe in C++ B) Because T1 may still read `old->next` (use-after-free), and if the memory is reused for a new node at the same address, T1's CAS can succeed wrongly (ABA) C) Because the CAS has not yet flushed the node to memory D) It may: once the CAS succeeded nobody else can reach the node
- answer: B
- grading: 1 = B [S023, S017 14.2]. A is false (the allocator is thread-safe); C is the "flush" misconception; D ignores threads that read the pointer before the CAS. 0 = any other option.

### L13-Q5
- subtopic: ST20
- type: true-false
- difficulty: 2
- question: Like hazard pointers, RCU bounds the number of retired but not yet reclaimed objects, because the updater frees each object as soon as it is retired.
- answer: False
- grading: 1 = False: in RCU the old version is freed only after a grace period (all pre-existing readers done), and unreclaimed objects are unbounded; hazard pointers bound them [S020, S017 9.5]. 0 = True.

### L13-Q6
- subtopic: ST20
- type: short
- difficulty: 1
- question: With C++26 hazard pointers or RCU, what does a remover do with an object it has unlinked, instead of deleting it? (One verb, the name of the member function.)
- answer: `retire()` it: hand it to the library, which reclaims it once no reader can still use it [S020].
- accept: retire | retire() | obj->retire() | rcu_retire | rcu_retire()
- grading: 1 = retire; 0 = delete, free, protect, synchronize.
