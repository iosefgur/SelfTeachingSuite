---
id: L12
title: "Atomics and memory orders: relaxed, acquire/release, seq_cst, fences, atomic_ref and atomic<shared_ptr>"
subtopics: [ST17, ST18, ST10]
minutes: 60
prerequisites: [L11]
---
# Atomics and memory orders: relaxed, acquire/release, seq_cst, fences, atomic_ref and atomic<shared_ptr>

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · probed OK: `memory_order::relaxed` (scoped enum), `atomic_ref`, `atomic<double>::fetch_add`, `atomic<shared_ptr>` (not lock-free on this MSVC), `memory_order_consume` still compiles · sources read 2026-12-04 [S006, S007, S010, S011, S012, S013, S015, S016, S027]

Day 11 used `release` and `acquire` for message passing. Today: all the memory orders, how to choose, the litmus tests
that tell them apart, fences, and three C++20 tools (`atomic_ref`, `atomic<shared_ptr>`, `atomic<double>`). We
finish by writing the correct C++11 double-checked locking that CP.111 describes.

## Objectives
By the end you can:
1. **Describe** what `relaxed`, `acquire`, `release`, `acq_rel` and `seq_cst` guarantee, and the status of `consume`.
2. **Predict** the allowed outcomes of the store-buffering and message-passing litmus tests under each order.
3. **Use** fences for the fence–fence synchronization pattern and explain why only a `seq_cst` fence orders a store before a later load.
4. **Apply** `atomic_ref`, `atomic<shared_ptr<T>>` and the lock-freedom queries correctly.
5. **Write** a correct double-checked lazy initialization with acquire/release atomics, and say why you normally shouldn't.

## Theory

### The memory orders
Every atomic operation takes a `std::memory_order` (since C++20 a scoped enum: `std::memory_order::relaxed` etc.,
with the old `memory_order_relaxed` names kept) [S006]. Operations without an explicit order use `seq_cst` [S012].

| Order | Applies to | Guarantees |
|---|---|---|
| `relaxed` | any | atomicity and the per-object modification order only; **no** ordering of other memory [S006] |
| `acquire` | loads (and RMW) | no later read/write in this thread moves before it; with a release it read from: synchronizes-with [S006, S015] |
| `release` | stores (and RMW) | no earlier read/write moves after it [S006, S015] |
| `acq_rel` | read-modify-write | both [S006] |
| `seq_cst` | any | acquire/release **plus** one single total order of all `seq_cst` operations [S006, S011] |

Three precisions:
- **seq_cst is not "nothing moves".** It is acquire/release plus a single total order of the seq_cst operations;
  non-seq_cst accesses may still move around them, and since C++20 that total order need not agree with
  happens-before, so mixing seq_cst with weaker orders can surprise [S006, S011]. (A slide description of seq_cst
  as "no instruction reordering on each core" is wrong.)
- **relaxed atomics are still atomic.** Every atomic operation is indivisible and follows one modification order
  per object, and a read-modify-write always reads the latest value in that order [S007, S011]. What relaxed lacks
  is ordering of **other** variables: a relaxed store does not "flush" or "make visible" any other data [S006].
- **consume** was meant for data-dependency ordering. It is "temporarily discouraged" since C++17, compilers promote
  it to acquire because none track dependencies, and C++26 deprecates it with the meaning of acquire [S006, S011].
  It still compiles on this MSVC; treat it as acquire and don't use it.

On x86, acquire and release cost only a compiler barrier, while seq_cst stores need a full fence (or a locked
instruction); ARM and POWER need special instructions for acquire/release too [S006, S015]. Code must still name the
right order on x86, because the order also restricts the **compiler** [S015].

▶ Check: see L12-Q2

### Choosing an order
- **Default to seq_cst.** CP.100 warns against lock-free programming but excepts default seq_cst atomics as "safe and
  simple" [S010]. Race-free programs using only seq_cst atomics and mutexes are sequentially consistent [S011].
- **relaxed** for values whose order relative to other data does not matter: event counters, statistics, ids read
  after `join()` [S006]. cppreference's example: ten threads × 1,000 relaxed `fetch_add` → exactly 10,000 [S006].
- **release/acquire** for publishing data through a flag or pointer (day 11) [S015].
- **seq_cst** when correctness needs a store followed by a load of **another** variable to be ordered (the
  store-buffering pattern below), which acquire/release does not provide [S015].

▶ Check: see L12-Q3

### Litmus tests
Assume `x`, `y` are `std::atomic<int>` starting at 0 (no data race; only orders vary).

**Store buffering (SB)**: T1: `x.store(1); r1 = y.load();` T2: `y.store(1); r2 = x.load();`
- with `seq_cst`: `r1 == 0 && r2 == 0` is **impossible** (one of the stores comes first in the single total order);
- with release stores and acquire loads, or relaxed: `r1 == 0 && r2 == 0` is **allowed**. This is exactly the
  StoreLoad reordering Preshing observed on x86 [S015].

**Message passing (MP)**: T1: `data.store(42, relaxed); flag.store(1, release);` T2: `if (flag.load(acquire) == 1)
r = data.load(relaxed);` → if T2 sees the flag, `r == 42` is guaranteed. With a **relaxed** flag, `r == 0` is allowed
[S006, S015].

**IRIW** (four threads: two writers of `x` and `y`, two readers reading them in opposite orders): only seq_cst
guarantees that the two readers agree on the order of the two independent writes; cppreference's four-thread
example shows `z != 0` only under seq_cst [S006].

**Out-of-thin-air**: even with relaxed operations, values that "justify themselves" circularly must not appear; the
`r1 == r2 == 42` relaxed example of cppreference is about which values are allowed, not about timing [S006, S011].

▶ Check: see L12-Q1

### Fences
`std::atomic_thread_fence(order)` orders memory accesses without being tied to one atomic object [S007]. A fence
synchronizes only through some atomic variable written and read between the fences: fence–atomic, atomic–fence and
fence–fence patterns [S007]. The fence–fence form of message passing:

```cpp
// Fragment: writer                                  // reader
data = 42;                                           // while (flag.load(std::memory_order_relaxed) == 0) {}
std::atomic_thread_fence(std::memory_order_release); // std::atomic_thread_fence(std::memory_order_acquire);
flag.store(1, std::memory_order_relaxed);            // use(data);   // sees 42
```

A release fence is in one sense **stronger** than a release store: it keeps all earlier accesses before **all**
later stores, not just one [S007]. But an `acq_rel` fence is only acquire plus release: it does **not** order an
earlier store before a later load. Only a `seq_cst` fence does that (StoreLoad), and on x86-64 the `seq_cst` fence is
the only one that emits an instruction [S007, S015]. (Calling an acq_rel fence a "full fence" is a common slide
error.) Sutter's talk advises tying ordering to specific loads and stores rather than standalone fences; that is
style advice, and fence patterns remain correct C++ [S027, S007].

▶ Check: see L12-Q5

### atomic_ref, atomic<shared_ptr>, atomic<double>, lock-freedom
- **`std::atomic_ref<T>`** (C++20) performs atomic operations on an ordinary object, e.g. elements of an existing
  array. Rules: while any `atomic_ref` to an object exists, access it **only** through `atomic_ref`s; the object must
  outlive them; it must be aligned to `atomic_ref<T>::required_alignment` (may exceed `alignof(T)`) [S007]. After all
  threads are joined, plain access is fine again.
- **`std::atomic<std::shared_ptr<T>>`** (C++20) makes loading, storing and exchanging the **pointer** (and its
  ownership) atomic. It does **not** make the pointee thread-safe [S007]. It replaces the old free functions
  `std::atomic_load(&sp)`, deprecated in C++20 [S007]. Typical use: publish immutable snapshots (`shared_ptr<const
  Config>`): writers build a new object and `store` it; readers `load` a snapshot that stays alive while they hold it.
- **`std::atomic<double>`** has `fetch_add`/`fetch_sub` since C++20 [S007].
- **Lock-freedom**: `is_lock_free()` (run time) and `is_always_lock_free` (compile time, C++17) say whether operations
  use locks; `ATOMIC_xxx_LOCK_FREE` macros are 0/1/2 (never/sometimes/always) [S011, S012]. `atomic_flag` is
  guaranteed lock-free [S012]. Whether `atomic<shared_ptr>` or a large struct is lock-free is implementation-specific
  [S007]: on this course's MSVC `atomic<shared_ptr>` is **not** lock-free and `atomic<int>` is; such values are notes,
  never part of a portable answer.

▶ Check: see L12-Q4

### Double-checked locking, done right (and why not to)
Day 6 showed why the pre-C++11 DCLP broke. With atomics it is correct [S016, S010 CP.111]:

```cpp
// Fragment
std::atomic<Widget*> instance{nullptr};
std::mutex init_m;
Widget* get() {
    Widget* p = instance.load(std::memory_order_acquire);   // fast path: acquire
    if (p == nullptr) {
        std::lock_guard lk(init_m);
        p = instance.load(std::memory_order_relaxed);       // second check, under the lock
        if (p == nullptr) {
            p = new Widget;
            instance.store(p, std::memory_order_release);   // publish after construction
        }
    }
    return p;
}
```

The release store happens after the constructor; a fast-path acquire load that reads the pointer synchronizes with
it, so the object is fully visible [S016]. The relaxed second check is fine because the mutex already orders it
after the store of any previous holder [S010 CP.111]. And still: CP.110, *don't write your own double-checked locking
for initialization*: `static Widget w;` does the same, correctly, for you [S010, S016].

▶ Check: see L12-Q6

## Worked examples

### Example 1: relaxed counters and an atomic<double>
Eight threads count with relaxed `fetch_add`; the totals are read after `join()`, which provides the ordering.
The double sum adds whole numbers well below 2^53, so it is exact in any order.

```cpp
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    std::atomic<long> events{0};
    std::atomic<double> weight{0.0};
    {
        std::vector<std::jthread> workers;
        for (int t = 0; t < 8; ++t) {
            workers.emplace_back([&] {
                for (int i = 0; i < 10000; ++i) {
                    events.fetch_add(1, std::memory_order::relaxed);
                }
                weight.fetch_add(2.0, std::memory_order::relaxed);   // C++20: atomic<double>
            });
        }
    }
    std::cout << "events " << events.load() << ", weight " << weight.load() << '\n';
}
```
Output:
```text
events 80000, weight 16
```

### Example 2: fence–fence message passing
```cpp
#include <atomic>
#include <iostream>
#include <thread>

int main() {
    int data[3] = {0, 0, 0};
    std::atomic<int> flag{0};

    std::thread writer([&] {
        data[0] = 10; data[1] = 20; data[2] = 30;
        std::atomic_thread_fence(std::memory_order_release);
        flag.store(1, std::memory_order_relaxed);
    });
    std::thread reader([&] {
        while (flag.load(std::memory_order_relaxed) == 0) {
        }
        std::atomic_thread_fence(std::memory_order_acquire);   // pairs with the release fence
        std::cout << "sum " << data[0] + data[1] + data[2] << '\n';
    });
    writer.join();
    reader.join();
}
```
Output:
```text
sum 60
```

### Example 3: atomic_ref on an ordinary array
Four threads build a histogram in a plain `int` array through `std::atomic_ref`. While the threads run, every access
goes through `atomic_ref`; after the joins, plain reads are safe.

```cpp
#include <array>
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    alignas(std::atomic_ref<int>::required_alignment) std::array<int, 10> hist{};
    {
        std::vector<std::jthread> workers;
        for (int t = 0; t < 4; ++t) {
            workers.emplace_back([&hist, t] {
                for (int v = t * 250; v < (t + 1) * 250; ++v) {
                    std::atomic_ref<int> cell(hist[static_cast<std::size_t>(v % 10)]);
                    cell.fetch_add(1, std::memory_order_relaxed);
                }
            });
        }
    }
    for (int c : hist) {
        std::cout << c << ' ';
    }
    std::cout << '\n';
}
```
Output:
```text
100 100 100 100 100 100 100 100 100 100 
```
(The array as a whole is aligned to `required_alignment`; for `int` each element then is too, because the element
size is a multiple of it on this platform [S007].)

### Example 4: immutable snapshots through atomic<shared_ptr>
A writer publishes 100 configuration versions; each `Config` is immutable and internally consistent
(`limit == version * 10`). A reader loads snapshots concurrently and checks the invariant. Because the pointer swap is
atomic and the objects never change after publication, no snapshot is ever torn.

```cpp
#include <atomic>
#include <iostream>
#include <memory>
#include <thread>

struct Config {
    int version;
    int limit;
};

int main() {
    std::atomic<std::shared_ptr<const Config>> current{std::make_shared<const Config>(Config{0, 0})};
    int inconsistent = 0;

    std::thread reader([&] {
        for (int i = 0; i < 20000; ++i) {
            std::shared_ptr<const Config> snap = current.load();   // keeps this version alive
            if (snap->limit != snap->version * 10) {
                ++inconsistent;
            }
        }
    });
    std::thread writer([&] {
        for (int v = 1; v <= 100; ++v) {
            current.store(std::make_shared<const Config>(Config{v, v * 10}));
        }
    });
    reader.join();
    writer.join();
    std::cout << "inconsistent snapshots: " << inconsistent << '\n';
    std::cout << "final version: " << current.load()->version << '\n';
}
```
Output:
```text
inconsistent snapshots: 0
final version: 100
```

## Common misconceptions
- **"seq_cst means no reordering at all."** It is acquire/release plus one total order of seq_cst operations; other accesses may move [S006, S011].
- **"A relaxed store makes my other writes visible."** Relaxed orders nothing else [S006].
- **"consume is the fast acquire."** Compilers promote it to acquire; deprecated in C++26 [S006, S011].
- **"An acq_rel fence is a full fence."** Only a seq_cst fence orders StoreLoad [S007, S015].
- **"`atomic<shared_ptr<T>>` makes `*p` thread-safe."** Only the pointer [S007].
- **"`atomic_ref` lets me mix atomic and plain access."** Not while any `atomic_ref` to the object exists [S007].
- **"Every `atomic<T>` is lock-free."** Check `is_always_lock_free`; it is implementation-specific [S007, S012].

## Summary
- relaxed = atomicity + per-object order; acquire/release = one-way ordering and synchronizes-with; seq_cst adds a single total order; consume = acquire [S006, S011].
- Default to seq_cst; relaxed for counters; release/acquire to publish; seq_cst for store-then-load-another patterns [S010, S006, S015].
- SB `r1 == r2 == 0` is impossible only with seq_cst; MP needs release/acquire on the flag [S015, S006].
- Fences synchronize through an atomic in between; only a seq_cst fence orders StoreLoad [S007, S015].
- `atomic_ref` for plain objects, `atomic<shared_ptr>` for pointer snapshots (pointee not protected), lock-freedom is implementation-specific; DCLP with acquire/release is correct, but prefer a static [S007, S016, S010].

## Check questions

### L12-Q1
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: `x` and `y` are `std::atomic<int>`, both 0. T1: `x.store(1, release); r1 = y.load(acquire);` T2: `y.store(1, release); r2 = x.load(acquire);`. After both threads are joined, which result is possible?
- options: A) Only (r1, r2) = (1, 1) B) (0, 1), (1, 0) and (1, 1), but never (0, 0) C) (0, 1), (1, 0), (1, 1) and also (0, 0) D) Only (0, 1) or (1, 0)
- answer: C
- grading: 1 = C: acquire/release does not order a store before a later load of another variable (StoreLoad), so both loads may read 0; only seq_cst on all four operations forbids (0, 0) [S015, S006]. B is the seq_cst answer. 0 = any other option.

### L12-Q2
- subtopic: ST17
- type: true-false
- difficulty: 1
- question: For best performance on modern compilers, use `memory_order_consume` instead of `memory_order_acquire` when the reader only dereferences the loaded pointer.
- answer: False
- grading: 1 = False: no production compiler tracks dependency chains, so consume is promoted to acquire; it is discouraged since C++17 and deprecated in C++26 with the meaning of acquire [S006, S011]. 0 = True.

### L12-Q3
- subtopic: ST17
- type: short
- difficulty: 1
- question: Worker threads only increment a `std::atomic<long> hits` counter, and `main` reads it after joining them. Which weakest memory order is sufficient for the increments?
- answer: `memory_order_relaxed` [S006]
- accept: relaxed | memory_order_relaxed | std::memory_order_relaxed | std::memory_order::relaxed | memory_order::relaxed
- grading: 1 = relaxed; 0 = acquire, release, seq_cst (correct but not the weakest), consume.

### L12-Q4
- subtopic: ST18
- type: mcq
- difficulty: 2
- question: `std::atomic<std::shared_ptr<Cache>> cache;` Readers call `cache.load()->lookup(k)` while a maintenance thread calls `cache.load()->evict_old()`, which modifies the `Cache` object. What does `atomic<shared_ptr>` protect here?
- options: A) Everything: the pointer, the reference count and the `Cache` object B) Only loading/storing the pointer and its ownership; the concurrent `lookup` and `evict_old` on the same `Cache` still race unless `Cache` synchronizes internally C) Nothing, because `shared_ptr` is already thread-safe D) Only the reference count, not the pointer value
- answer: B
- grading: 1 = B: `atomic<shared_ptr<T>>` makes the pointer and its ownership atomic, not the pointee [S007]. Use immutable snapshots (`shared_ptr<const Cache>` replaced, never modified) or synchronize `Cache`. 0 = any other option.

### L12-Q5
- subtopic: ST18
- type: true-false
- difficulty: 2
- question: `std::atomic_thread_fence(std::memory_order_acq_rel)` is a full fence: it prevents an earlier store from being reordered with a later load, just like a `seq_cst` fence.
- answer: False
- grading: 1 = False: an acq_rel fence is acquire plus release only; ordering a store before a later load (StoreLoad) needs a `seq_cst` fence, which is the only fence that emits an instruction on x86-64 [S007, S015]. 0 = True.

### L12-Q6
- subtopic: ST10
- type: exercise
- difficulty: 3
- language: cpp
- question: Complete the double-checked `get()`: fast path with the right load order, a second check under the mutex, construction, and publication with the right store order (as in CP.111). Eight threads call `get()`; the program must print the two lines shown.
- starter:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  std::atomic<int> constructed{0};
  struct Engine {
      Engine() : rpm(3000) { constructed.fetch_add(1); }
      int rpm;
  };

  std::atomic<Engine*> instance{nullptr};
  std::mutex init_m;

  Engine* get() {
      // TODO: double-checked locking with acquire/release
      return nullptr;
  }

  int main() {
      std::vector<int> seen(8, 0);
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 8; ++t) ts.emplace_back([&seen, t] { seen[t] = get()->rpm; });
      }
      std::cout << "constructed " << constructed << " time(s)\n";
      std::cout << "all saw rpm 3000: " << std::boolalpha
                << (seen == std::vector<int>(8, 3000)) << '\n';
      delete instance.load();
  }
  ```
- expected:
  ```
  constructed 1 time(s)
  all saw rpm 3000: true
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  std::atomic<int> constructed{0};
  struct Engine {
      Engine() : rpm(3000) { constructed.fetch_add(1); }
      int rpm;
  };

  std::atomic<Engine*> instance{nullptr};
  std::mutex init_m;

  Engine* get() {
      Engine* p = instance.load(std::memory_order_acquire);
      if (p == nullptr) {
          std::lock_guard lk(init_m);
          p = instance.load(std::memory_order_relaxed);
          if (p == nullptr) {
              p = new Engine;
              instance.store(p, std::memory_order_release);
          }
      }
      return p;
  }

  int main() {
      std::vector<int> seen(8, 0);
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 8; ++t) ts.emplace_back([&seen, t] { seen[t] = get()->rpm; });
      }
      std::cout << "constructed " << constructed << " time(s)\n";
      std::cout << "all saw rpm 3000: " << std::boolalpha
                << (seen == std::vector<int>(8, 3000)) << '\n';
      delete instance.load();
  }
  ```
- answer: Acquire load on the fast path; if null, lock, re-load (relaxed is enough under the mutex), construct, release-store the pointer. The release store after construction synchronizes with every fast-path acquire load that reads the pointer, so readers see a constructed object; the mutex makes the construction happen once [S016, S010 CP.111]. In real code prefer a function-local static (CP.110) [S010].
- grading: 1 = acquire/release (or seq_cst) pair, second check under the lock, output matches; 0.5 = output matches but relaxed fast-path load (works on x86, wrong in the model) or no second check (double construction possible); 0 = plain pointer, volatile, or wrong output.
