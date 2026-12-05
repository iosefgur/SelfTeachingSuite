---
id: L06
title: "Reader/writer locks and one-time initialization"
subtopics: [ST09, ST10]
minutes: 60
prerequisites: [L03, L05]
---
# Reader/writer locks and one-time initialization

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `shared_mutex`, thread-safe statics (`/Zc:threadSafeInit`, default) probed OK · sources read 2026-12-04 [S002, S003, S010, S011, S013, S016, S020, S024]

Two specialised tools today. A **reader/writer lock** lets many readers in at once. **One-time
initialization** creates something exactly once, no matter how many threads ask for it first, which brings us
to the most famous broken pattern in concurrent C++: double-checked locking.

## Objectives
By the end you can:
1. **Use** `std::shared_mutex` with `std::shared_lock` for readers and `std::unique_lock`/`lock_guard` for writers.
2. **Judge** when a reader/writer lock is worth it and explain why a shared lock cannot be upgraded in place.
3. **Apply** `std::call_once` and thread-safe function-local statics, including their exception behaviour.
4. **Write** a thread-safe singleton and name the alternatives (eager initialization, passing the object).
5. **Explain** why the pre-C++11 double-checked locking pattern was broken and what C++11 changed.

## Theory

### shared_mutex: many readers or one writer
`std::shared_mutex` (C++17, `<shared_mutex>`) has two modes [S002]:
- **exclusive** (`lock`/`unlock`): one owner, nobody else;
- **shared** (`lock_shared`/`unlock_shared`): any number of owners at once, but none while an exclusive owner
  exists.

Use the RAII wrappers: `std::shared_lock<std::shared_mutex>` (C++14) for readers, `std::unique_lock` or
`std::lock_guard` for writers [S002]. cppreference's `ThreadSafeCounter` is the canonical shape: `get()` takes a
`shared_lock` on a `mutable std::shared_mutex`, `increment()` and `reset()` take a `unique_lock` [S002].
(`std::shared_timed_mutex` is the C++14 version with timed locking [S002].)

If a reader must also **wait** on a condition while holding a shared lock, `std::condition_variable` will not do:
it only accepts `std::unique_lock<std::mutex>`. Use `std::condition_variable_any`, which works with any lockable,
including `shared_lock` [S003].

▶ Check: see L06-Q1

### When it pays off, and the upgrade trap
A reader/writer lock helps when reads vastly outnumber writes **and** the read-side critical sections are long
enough that running them in parallel matters; for tiny critical sections or write-heavy loads a plain mutex is
usually as good and simpler **[unsourced rule of thumb; measure, not tested]**. Note what it does *not* fix:
readers still block writers and writers still block readers. P2530 contrasts exactly this with hazard pointers,
where readers never block a writer (day 13) [S020].

There is **no upgrade operation**: a thread holds either the shared or the exclusive mode, never "promotes" in
place [S002]. To modify after reading, release the shared lock, take the exclusive lock, and **re-check** the
condition you read, because another writer may have run in between. (If two readers could upgrade in place, each
would wait for the other to release its shared hold: an instant deadlock.)

▶ Check: see L06-Q2

### call_once and once_flag
`std::call_once(flag, f, args...)` runs `f` exactly once per `std::once_flag`, however many threads call it [S002]:
- Exactly one call is **active**; concurrent callers are **passive** and wait for it.
- If the active call **throws**, the exception propagates to that caller, the flag stays unset, and a later
  (or waiting) caller becomes the new active one: initialization is **retried** [S002].
- When the active call returns, it **synchronizes-with** all passive callers, so they see everything it wrote
  [S002].

### Function-local statics ("magic statics")
Since C++11 a block-scope `static` is initialized the first time control passes its declaration, and if several
threads get there concurrently, "the concurrent execution shall wait for completion of the initialization"
([stmt.dcl] ¶3) [S011]. If the initializer throws, initialization is retried the next time; re-entering the
declaration recursively during its own initialization is undefined behaviour [S011]. cppreference notes this is
often more efficient than `call_once` [S002], and CP.110 recommends it (or `call_once`) instead of hand-written
double-checked locking [S010].

On MSVC this is `/Zc:threadSafeInit`, on by default since Visual Studio 2015 [S013]. The guarantee covers **only
the initialization**: using the object afterwards from several threads still needs its own synchronization [S013].

▶ Check: see L06-Q3

### Singletons, eagerly or lazily
A lazily created singleton is the classic one-time-initialization problem. The modern answer is the
function-local static:

```cpp
// Fragment
Logger& logger() {
    static Logger instance;          // constructed once, thread-safe since C++11 [S011]
    return instance;
}
```

Meyers and Alexandrescu, writing before C++11, recommended alternatives that remain good design: **eager
initialization** during single-threaded start-up, before any thread exists, and caching the pointer instead of
asking for it repeatedly [S024]. Often the best singleton is none: create the object in `main` and pass a
reference to whoever needs it.

### Double-checked locking: why it broke, and what changed
DCLP tries to avoid locking on every call: check the pointer; if null, lock; check again; create. In 2004 Meyers
and Alexandrescu showed why it is broken [S024]. `p = new Singleton;` is three steps: (1) allocate, (2) construct,
(3) assign the pointer, and the compiler (or the CPU) may perform step 3 **before** step 2. Another thread, on the
fast path that skips the lock, then sees a non-null pointer to an object that is not constructed yet [S024].
Making the pointer `volatile` does not help, and on multiprocessors the writes can also become visible to other
cores in a different order [S024].

The deeper reason, in today's words: the fast path reads the pointer **without synchronization**, so there is no
happens-before relation between the constructor's writes and the reader [S016]. C++11 provides the missing tool:
make the pointer a `std::atomic` and use an acquire load on the fast path and a release store when publishing
(or default `seq_cst` atomics); then DCLP is correct [S016, S010 CP.111]. Day 12 writes it out. But CP.110's
advice stands: **don't write your own** DCLP for initialization; use a function-local static or `call_once`,
which implement the fast path for you [S010, S016].

So the 2004 verdict "there is no portable fix" is **history**: it was true for C++03, which had no memory model
[S024]; it is not true since C++11 [S016].

▶ Check: see L06-Q4

## Worked examples

### Example 1: a read-mostly price table
Four reader threads look up every product 1,000 times under a `shared_lock` while one writer bumps prices under an
exclusive lock. Readers only count how many lookups found the key (all of them: the set of keys never changes),
and the writer's final prices are fixed, so the output is deterministic.

```cpp
#include <iostream>
#include <map>
#include <mutex>
#include <shared_mutex>
#include <string>
#include <thread>
#include <vector>

class PriceTable {
public:
    void set(const std::string& item, int price) {
        std::unique_lock lk(m_);               // writer: exclusive
        prices_[item] = price;
    }
    void bump(const std::string& item) {
        std::unique_lock lk(m_);
        ++prices_[item];
    }
    bool find(const std::string& item, int& out) const {
        std::shared_lock lk(m_);               // reader: shared with other readers
        auto it = prices_.find(item);
        if (it == prices_.end()) {
            return false;
        }
        out = it->second;
        return true;
    }
private:
    mutable std::shared_mutex m_;
    std::map<std::string, int> prices_;
};

int main() {
    PriceTable table;
    const std::vector<std::string> items = {"apple", "bread", "milk"};
    for (const auto& i : items) {
        table.set(i, 100);
    }

    std::vector<int> found(4, 0);
    std::vector<std::thread> readers;
    for (int r = 0; r < 4; ++r) {
        readers.emplace_back([&, r] {
            int price = 0;
            for (int n = 0; n < 1000; ++n) {
                for (const auto& i : items) {
                    if (table.find(i, price)) {
                        ++found[r];
                    }
                }
            }
        });
    }
    std::thread writer([&] {
        for (int n = 0; n < 50; ++n) {
            table.bump("milk");
        }
    });
    for (auto& t : readers) {
        t.join();
    }
    writer.join();

    int milk = 0;
    table.find("milk", milk);
    std::cout << "lookups that found the key: " << found[0] + found[1] + found[2] + found[3] << '\n';
    std::cout << "milk price: " << milk << '\n';
}
```
Output:
```text
lookups that found the key: 12000
milk price: 150
```
The *price* a reader sees during the run depends on timing; that is why the program never prints it.

### Example 2: `call_once` retries after an exception
Four threads need a connection. The first initialization attempt throws; exactly one caller sees the exception,
and a later attempt succeeds. Attempts and exceptions are counted with atomics, and only `main` prints.

```cpp
#include <atomic>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <thread>
#include <vector>

std::once_flag connect_flag;
std::atomic<int> attempts{0};
std::atomic<int> exceptions_seen{0};
int connection_id = 0;                          // written once by the successful active call

void connect() {
    if (attempts.fetch_add(1) == 0) {
        throw std::runtime_error("server busy");    // first attempt fails
    }
    connection_id = 42;
}

void use_connection(int& seen) {
    try {
        std::call_once(connect_flag, connect);
        seen = connection_id;                  // safe: the successful call synchronizes-with us
    } catch (const std::runtime_error&) {
        exceptions_seen.fetch_add(1);
        std::call_once(connect_flag, connect); // retry: the flag is still unset (or set by someone else)
        seen = connection_id;
    }
}

int main() {
    std::vector<int> seen(4, 0);
    std::vector<std::thread> threads;
    for (int t = 0; t < 4; ++t) {
        threads.emplace_back(use_connection, std::ref(seen[t]));
    }
    for (auto& t : threads) {
        t.join();
    }
    std::cout << "attempts: " << attempts << ", exceptions seen: " << exceptions_seen << '\n';
    std::cout << "ids seen: " << seen[0] << ' ' << seen[1] << ' ' << seen[2] << ' ' << seen[3] << '\n';
}
```
Output:
```text
attempts: 2, exceptions seen: 1
ids seen: 42 42 42 42
```

### Example 3: a singleton as a function-local static
Eight threads ask for the instance at the same time. The constructor runs once, and every thread gets the same
object.

```cpp
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

std::atomic<int> constructions{0};

class Registry {
public:
    static Registry& instance() {
        static Registry r;                     // thread-safe initialization [stmt.dcl]
        return r;
    }
private:
    Registry() { constructions.fetch_add(1); }
};

int main() {
    std::vector<Registry*> got(8, nullptr);
    std::vector<std::thread> threads;
    for (int t = 0; t < 8; ++t) {
        threads.emplace_back([&got, t] { got[t] = &Registry::instance(); });
    }
    for (auto& t : threads) {
        t.join();
    }
    bool same = true;
    for (Registry* p : got) {
        same = same && (p == got[0]);
    }
    std::cout << "constructions: " << constructions << '\n';
    std::cout << "all threads got the same object: " << std::boolalpha << same << '\n';
}
```
Output:
```text
constructions: 1
all threads got the same object: true
```

## Common misconceptions
- **"A reader holding a `shared_lock` can upgrade to exclusive."** There is no upgrade; release, lock exclusively, re-check [S002].
- **"`shared_mutex` lets readers and writers run together."** Only readers share; a writer excludes everyone [S002].
- **"`condition_variable` works with `shared_lock`."** Only `condition_variable_any` does [S003].
- **"If the `call_once` function throws, the flag is set and nothing will ever retry."** The flag stays unset; a later call retries [S002].
- **"Magic statics make the singleton's members thread-safe."** Only the initialization is [S013].
- **"`volatile` fixes double-checked locking."** It never did [S024]; C++11 atomics (acquire/release) do, but prefer a static or `call_once` [S016, S010].
- **"DCLP can never be fixed portably."** True for C++03 [S024], not since C++11 [S016].

## Summary
- `shared_mutex`: `shared_lock` for readers, `unique_lock`/`lock_guard` for writers; readers share, writers exclude [S002].
- No in-place upgrade; waits under a shared lock need `condition_variable_any` [S002, S003].
- `call_once`: one active call, waiting passive callers, retry after an exception, synchronizes-with the waiters [S002].
- Function-local statics are initialized once and thread-safely (MSVC `/Zc:threadSafeInit`, default); later use needs its own synchronization [S011, S013].
- Pre-C++11 DCLP broke because the pointer could be published before construction; C++11 atomics fix it, but use a static or `call_once` (CP.110) [S024, S016, S010].

## Check questions

### L06-Q1
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: A class guards its data with `mutable std::shared_mutex m;`. Which pair of RAII wrappers should `lookup() const` and `update()` use?
- options: A) `lookup`: `std::unique_lock`; `update`: `std::shared_lock` B) `lookup`: `std::shared_lock`; `update`: `std::unique_lock` (or `std::lock_guard`) C) Both: `std::shared_lock` D) Both: `std::scoped_lock`, because it detects readers automatically
- answer: B
- grading: 1 = B: readers take the shared mode, writers the exclusive mode [S002]. A inverts the roles; C lets writers race; D always locks exclusively, losing the point of a reader/writer lock. 0 = any other option.

### L06-Q2
- subtopic: ST09
- type: true-false
- difficulty: 2
- question: A thread that holds a `std::shared_lock` on a `std::shared_mutex` can call a member function to upgrade it to exclusive ownership without releasing the lock in between.
- answer: False
- grading: 1 = False: a thread holds one mode at a time; there is no upgrade operation. Release the shared lock, take the exclusive lock, and re-check what you read [S002]. 0 = True.

### L06-Q3
- subtopic: ST10
- type: short
- difficulty: 2
- question: Three threads call `std::call_once(flag, init)`. The first active call of `init` throws. In one sentence: what happens to `flag`, and what does the next caller do?
- answer: The flag is not set (an exceptional call does not count), the exception goes to that caller, and the next (or a waiting) caller becomes active and runs `init` again [S002].
- accept: the flag stays unset and the next caller runs init again | flag stays unset, next caller retries | it is retried
- grading: 1 = flag unset + retry by another call; 0.5 = "it is retried" without the flag; 0 = flag set / init never runs again / terminate.

### L06-Q4
- subtopic: ST10
- type: explain
- difficulty: 3
- question: Explain why this pre-C++11 double-checked locking code can hand another thread a pointer to an unconstructed object, and give the modern replacement that CP.110 recommends.
  ```cpp
  // Fragment (C++03 style)
  Widget* Widget::instance() {
      if (p == nullptr) {                      // 1st check, no lock
          std::lock_guard<std::mutex> lk(m);
          if (p == nullptr) {                  // 2nd check
              p = new Widget;
          }
      }
      return p;
  }
  ```
- answer: `p = new Widget` is (1) allocate, (2) construct, (3) assign `p`; the compiler or CPU may make the assignment visible before the construction [S024]. A second thread takes the fast path (first check, **no lock**), sees `p != nullptr` and uses an unconstructed object. The lock does not help because the fast path never takes it, so there is no synchronization (no happens-before) between the constructor's writes and that reader; `volatile` doesn't fix it [S024, S016]. Modern replacement: `static Widget& instance() { static Widget w; return w; }` (thread-safe since C++11) or `std::call_once` [S010 CP.110, S011]. (A correct hand-written DCLP needs an atomic pointer with acquire/release, CP.111 [S010, S016].)
- grading: 1 = reordering of assign vs construct + unsynchronized fast path + static local or call_once; 0.5 = two of the three; 0 = says the lock prevents the problem or recommends volatile.
