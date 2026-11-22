---
id: L14
title: "Concurrency basics: from pthreads to std::thread"
subtopics: [ST17]
minutes: 45
prerequisites: [L04, L06, L08]
---
## Objectives
By the end you can:
1. **Translate** pthread create/join, mutex lock/unlock, condition waits, `pthread_once` and thread-specific data into `std::thread`/`std::jthread`, `std::mutex` + `lock_guard`/`scoped_lock`, `condition_variable` with a predicate, `call_once` and `thread_local`.
2. **Explain** why destroying a joinable `std::thread` calls `std::terminate`, and how `jthread` with a `stop_token` gives cooperative cancellation.
3. **Use** `std::atomic` instead of `volatile`, and **explain** why atomics don't make multi-variable updates atomic.
4. **Avoid** lock-order deadlocks with `std::scoped_lock` and **find** data races with ThreadSanitizer.

## Theory

### pthreads → std mapping
In C you write `pthread_create(&t, NULL, fn, arg)` with a `void* (*)(void*)` function and cast your argument through `void*`. C++ has a portable, type-safe library for the same jobs [S015]. On POSIX-style platforms it is often a thin layer over pthreads — GCC's libstdc++ implements `std::thread`, `std::mutex` and `std::condition_variable` on top of them, so pthread restrictions still apply [S026] (MSVC's library on Windows does not use pthreads [S026]).

| pthreads / C | C++ |
|---|---|
| `pthread_create(&t, NULL, fn, arg)` | `std::thread t(fn, args...)` / `std::jthread` |
| `pthread_join(t, &ret)` | `t.join()` (results via `std::future`/`std::async` or shared state) |
| `pthread_detach` | `t.detach()` (discouraged) |
| `pthread_mutex_t` + lock/unlock | `std::mutex` + `std::lock_guard` / `std::scoped_lock` |
| `pthread_cond_wait` in a `while` loop | `cv.wait(lk, pred)` |
| `pthread_cond_signal` / `broadcast` | `notify_one` / `notify_all` |
| `pthread_once` | `std::call_once` + `std::once_flag` |
| `pthread_rwlock_t` | `std::shared_mutex` + `std::shared_lock` |
| `pthread_key_create` | `thread_local` |
| `pthread_cancel` | none — cooperative `std::stop_token` with `jthread` |

(Table synthesised from [S024, S015, S026].)

Two differences matter immediately. A `std::thread` **starts running when it is constructed** — there is no `start()` [S024]. And it takes any callable with typed arguments, so no `void*` casts. What it does *not* offer is thread attributes: no stack size, priority or core affinity; you need `native_handle()` or platform APIs for that [S024, S026].

▶ Check: L14-Q2

### Joining, detaching, jthread
In C, forgetting `pthread_join` on a non-detached thread leaks its resources quietly. In C++ the `std::thread` object owns the thread, and **destroying a joinable `std::thread` calls `std::terminate`** — the program dies [S024, S015]. So every `std::thread` must be joined (or detached) on *every* path, including when an exception is thrown in between.

The Core Guidelines say: prefer joining threads (CP.25) and don't `detach` (CP.26), because a detached thread may outlive the objects it uses [S001].

C++20 `std::jthread` fixes the forgetting problem with RAII: its destructor **requests a stop and joins** [S015, S006]. It also supports **cooperative cancellation**: if the thread function takes a `std::stop_token`, the owner can call `request_stop()` and the thread checks `stop_requested()` at safe points [S015]. There is no forced cancel like `pthread_cancel` [S026, S024].

```cpp
// Fragment: cooperative cancellation (needs <iostream>, <stop_token>, <thread>)
void cancellable() {
    std::jthread worker([](std::stop_token st) {
        while (!st.stop_requested()) {
            std::this_thread::yield();      // ... do a slice of work ...
        }
        std::cout << "stopped\n";
    });
    worker.request_stop();
}   // ~jthread joins here
```

Exceptions don't cross threads by themselves: if the thread function exits by throwing, `std::terminate` is called — it does **not** propagate to `join()` [S024]. Use `std::async`/`std::future` to carry results and exceptions back [S024].

▶ Check: L14-Q1, L14-Q3

### Mutexes with RAII
The C pattern is `pthread_mutex_lock(&m); ...; pthread_mutex_unlock(&m);` — and every early `return` or `goto` must remember the unlock. The same bug exists with `std::mutex::lock()/unlock()`, plus exceptions [S006]. Core Guideline CP.20: never call plain `lock()`/`unlock()`; use RAII lock objects [S001]:

- **`std::lock_guard<std::mutex> lk(m);`** — locks in the constructor, unlocks in the destructor; strictly scoped [S015, S006].
- **`std::unique_lock`** — movable, can unlock early or defer locking; required by `condition_variable` [S015, S024].
- **`std::scoped_lock lk(m1, m2);`** (C++17) — locks **several** mutexes at once with deadlock avoidance [S015]. CP.21's example: two threads locking `m1`/`m2` in opposite order can deadlock; `scoped_lock` avoids it [S001].
- **`std::shared_mutex`** with `std::shared_lock` for readers and `std::unique_lock`/`lock_guard` for writers — the `pthread_rwlock_t` equivalent [S015, S024].

`std::call_once` with a `std::once_flag` replaces `pthread_once`, and a `thread_local` variable replaces `pthread_key_create`/`getspecific` [S024].

▶ Check: L14-Q6

### Condition variables
The C rule "always call `pthread_cond_wait` inside a `while` loop that re-tests the condition" survives unchanged — C++ just packages it. A `std::condition_variable` works with `std::unique_lock<std::mutex>` [S024].

**Waiting thread:** lock the mutex with `unique_lock`, then `cv.wait(lk, pred)`. `wait` atomically releases the mutex and sleeps, and re-acquires it on wake-up. Because **spurious wakeups** happen, the condition must be re-checked; `wait(lk, pred)` is exactly `while (!pred()) cv.wait(lk);` [S024]. A `wait` without a predicate is a bug waiting to happen even if your notifications are correct [S024].

**Notifying thread:** acquire the mutex, modify the shared state while holding it, then call `notify_one()` or `notify_all()` (notifying after unlocking is fine) [S024].

A subtle rule: **even if the shared flag is `std::atomic`, it must be modified while holding the mutex**, otherwise the waiter can miss the update between checking the predicate and going to sleep [S024].

For timeouts use `wait_for`/`wait_until` (the `pthread_cond_timedwait` equivalents) [S024]. C++20 also adds `std::counting_semaphore`, `std::latch` and `std::barrier` [S015].

▶ Check: L14-Q5

### Atomics, volatile and data races
Many C programmers mark shared flags or counters `volatile`. In C++ that is wrong: a **data race** — two threads accessing the same location, at least one writing, without synchronisation — is undefined behaviour, and `volatile` is **not** a synchronisation mechanism (CP.8) [S001, S015]. CP.8's example: a `volatile` free-slot counter still races [S001].

Use **`std::atomic<T>`** (the C++ counterpart of C11 `_Atomic`) for single shared values: operations on one atomic object are free of data races, so `++counter` on a `std::atomic<int>` is a correct read-modify-write [S015].

But atomicity is **per object**. Two atomic balances don't make a transfer atomic: another thread can observe the moment after the debit and before the credit. For an invariant spanning several variables, use a mutex (or `scoped_lock` for several mutexes) [S015, S001].

The same applies to library types: `shared_ptr`'s reference count is updated atomically, but the pointed-to object is not made thread-safe, and concurrent modification of one `shared_ptr` object is still a race [S007]. Standard containers likewise give only limited guarantees (L07) [S008].

▶ Check: L14-Q4, L14-Q6

### Finding races: ThreadSanitizer
Races often never show up in tests — "no crash" proves nothing [S025]. Clang's **ThreadSanitizer (TSan)** instruments memory accesses and synchronisation and reports races at run time [S025]:

```sh
clang++ -std=c++20 -g -O1 -fsanitize=thread race.cpp -o race
./race
# WARNING: ThreadSanitizer: data race ... (both accesses with stacks, plus where the threads were created)
```

- Compile **and link** with `-fsanitize=thread`; `-O1`+ for speed, `-g` for line numbers [S025].
- Expect roughly 5–15× slowdown and 5–10× memory; testing only, not production [S025].
- It finds races only on **executed** paths, and uninstrumented libraries can cause missed races or false positives [S025].
- 64-bit platforms only; it works for pthread-based code and C++ threads [S025].
- Making a variable `volatile` does not make TSan's report go away, because the race is still there [S025, S001].

TSan generally cannot be combined with ASan in the same build, so run separate sanitizer builds **[unsourced]**.

▶ Check: L14-Q6

## Worked examples

### Example 1 — pthread counter → std::thread + lock_guard
The C version would use `pthread_create`, `pthread_mutex_lock/unlock` and `pthread_join`. Here the lambda captures the counter and mutex by reference; both threads are joined before printing [S024, S001].

```cpp
#include <iostream>
#include <mutex>
#include <thread>

int main() {
    int counter = 0;
    std::mutex m;

    auto work = [&counter, &m] {
        for (int i = 0; i < 100000; ++i) {
            std::lock_guard<std::mutex> lk(m);   // unlocked at the end of each iteration
            ++counter;
        }
    };

    std::thread t1(work);    // runs immediately — no start()
    std::thread t2(work);
    t1.join();               // must join before the thread objects are destroyed
    t2.join();

    std::cout << "counter = " << counter << '\n';
}
```
Output:
```text
counter = 200000
```

### Example 2 — condition-variable hand-off
The worker waits with a predicate until `main` sets `ready`; `main` then waits until the worker sets `processed` (after the cppreference example) [S024].

```cpp
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <thread>

namespace {
std::mutex m;
std::condition_variable cv;
bool ready = false;
bool processed = false;

void worker() {
    std::unique_lock<std::mutex> lk(m);
    cv.wait(lk, [] { return ready; });         // re-checks after spurious wakeups
    std::cout << "worker processing\n";
    processed = true;                          // modified while holding the mutex
    lk.unlock();
    cv.notify_one();
}
}

int main() {
    std::thread t(worker);
    {
        std::lock_guard<std::mutex> lk(m);
        ready = true;
    }
    cv.notify_one();
    {
        std::unique_lock<std::mutex> lk(m);
        cv.wait(lk, [] { return processed; });
    }
    t.join();
    std::cout << "main: processed\n";
}
```
Output:
```text
worker processing
main: processed
```

### Example 3 — atomic instead of volatile, scoped_lock for two mutexes
Four threads increment one `std::atomic<int>`; then two threads transfer money in **opposite directions**, locking both accounts with `std::scoped_lock`, which avoids the lock-order deadlock [S015, S001].

```cpp
#include <atomic>
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

// volatile int hits = 0;   // C habit — still a data race (UB) in C++

struct Account {
    explicit Account(int initial) : balance(initial) {}
    std::mutex m;
    int balance;
};

void transfer(Account& from, Account& to, int amount) {
    std::scoped_lock lk(from.m, to.m);   // both or neither, in a deadlock-free way
    from.balance -= amount;              // the two updates form one invariant:
    to.balance += amount;                // atomics per balance would not protect it
}

int main() {
    std::atomic<int> hits{0};
    std::vector<std::thread> threads;
    for (int t = 0; t < 4; ++t) {
        threads.emplace_back([&hits] {
            for (int i = 0; i < 1000; ++i) {
                ++hits;                  // atomic read-modify-write
            }
        });
    }
    for (auto& th : threads) {
        th.join();
    }
    std::cout << "atomic = " << hits.load() << '\n';

    Account a(100);
    Account b(0);
    std::thread t1([&a, &b] { transfer(a, b, 40); });   // locks (a, b)
    std::thread t2([&a, &b] { transfer(b, a, 10); });   // locks (b, a) — no deadlock
    t1.join();
    t2.join();
    std::cout << "a=" << a.balance << " b=" << b.balance << '\n';
}
```
Output:
```text
atomic = 4000
a=70 b=30
```

## Common misconceptions
- **"A `std::thread` needs `start()`."** It starts on construction [S024].
- **"Letting a `std::thread` go out of scope is like detaching it."** Destroying a joinable thread calls `std::terminate` [S024].
- **"Exceptions thrown in a thread propagate to `join()`."** They call `std::terminate`; use `std::async`/`future` [S024].
- **"`wait` without a predicate is fine if I notify correctly."** Spurious wakeups [S024].
- **"If the flag is atomic, I can set it without the mutex."** Not for condition-variable correctness [S024].
- **"`volatile` makes it thread-safe."** It doesn't synchronise; TSan still reports the race [S001, S025].
- **"Atomics make multi-variable updates atomic."** Only per-object operations [S015].
- **"No crash means no race."** Races may never show in tests [S025].
- **"`std::thread` lets me set the stack size."** Use `native_handle()`/platform APIs [S026, S024].
- **"`pthread_cancel` has a std equivalent."** Only cooperative stop tokens [S026, S015].

## Summary
- `std::thread`/`jthread` replace `pthread_create`/`join`; threads start on construction, take typed arguments, and expose attributes only via `native_handle()` [S024, S026].
- A joinable `std::thread` destroyed → `std::terminate`; join on every path, don't detach; `jthread` joins automatically and supports `stop_token` cancellation [S024, S001, S015].
- Lock with RAII (`lock_guard`, `unique_lock`, `scoped_lock` for several mutexes); `call_once` and `thread_local` replace `pthread_once` and TLS keys [S001, S015, S024].
- Condition variables: `wait(lk, pred)`, and modify the shared state under the mutex even if it is atomic [S024].
- Data races are UB; `volatile` doesn't help; `std::atomic` is per-object; find races with TSan, remembering it sees only executed paths [S001, S015, S025].

## Check questions

### L14-Q1
- subtopic: ST17
- type: true-false
- difficulty: 1
- question: After `std::thread t(work);` the function `work` does not run until you call `t.start()` (or `t.join()`).
- answer: False
- grading: 1 = False. A `std::thread` begins executing immediately on construction (subject to OS scheduling); there is no `start()`, and `join()` only waits [S024].

### L14-Q2
- subtopic: ST17
- type: short
- difficulty: 1
- question: Which standard function (used together with `std::once_flag`) replaces `pthread_once` for one-time initialisation shared by several threads?
- answer: `std::call_once` [S024, S015]
- accept: std::call_once | call_once | std::call_once()
- grading: 1 = std::call_once; 0 = static local alone, std::once_flag alone, std::atomic.

### L14-Q3
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: A function creates `std::thread t(task);` and then returns because of an early `return` without calling `join()` or `detach()`. What happens when `t` is destroyed?
- options: A) The thread is detached automatically, like a detached pthread. B) std::terminate is called and the program ends. C) The destructor joins the thread automatically. D) Nothing; the thread object is simply leaked.
- answer: B
- grading: 1 = B [S024]. A is the "going out of scope = detach" misconception; C describes `std::jthread`, not `std::thread` [S015]; D is the C intuition about a forgotten `pthread_join`.

### L14-Q4
- subtopic: ST17
- type: exercise
- difficulty: 2
- language: cpp
- question: This C code counts multiples of 3 in 1..3000 with three threads and a `volatile` counter — a data race (UB) in C++:
  ```c
  static volatile int found = 0;
  static void* scan(void* arg) {
      int t = (int)(intptr_t)arg;
      for (int n = t * 1000 + 1; n <= (t + 1) * 1000; ++n)
          if (n % 3 == 0) found = found + 1;      /* racy */
      return NULL;
  }
  /* creates 3 threads with arg 0, 1, 2, joins them, prints "multiples of 3: %d\n" */
  ```
  Port it to C++ with `std::thread` (passing `t` as a typed argument, no `void*`) and a `std::atomic<int>` counter. Join every thread before printing.
- starter:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  int main() {
      // TODO: std::atomic<int> found, 3 threads scanning [t*1000+1, (t+1)*1000]
      std::cout << "multiples of 3: " << 0 << '\n';
  }
  ```
- expected:
  ```
  multiples of 3: 1000
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  int main() {
      std::atomic<int> found{0};

      auto scan = [&found](int t) {
          for (int n = t * 1000 + 1; n <= (t + 1) * 1000; ++n) {
              if (n % 3 == 0) {
                  ++found;                 // atomic increment: no data race
              }
          }
      };

      std::vector<std::thread> threads;
      for (int t = 0; t < 3; ++t) {
          threads.emplace_back(scan, t);   // typed argument, no void*
      }
      for (auto& th : threads) {
          th.join();
      }
      std::cout << "multiples of 3: " << found.load() << '\n';
  }
  ```
- answer: Replace `volatile int` with `std::atomic<int>` (CP.8: `volatile` is not synchronisation) [S001, S015]; start threads with `std::thread(fn, t)` and join all of them before reading the result [S024].
- grading: 1 = std::thread with typed arg, std::atomic (or mutex) counter, all joined before printing, output matches; 0.5 = output matches but keeps `volatile` beside the fix, or uses a mutex where asked for atomic; 0 = racy, doesn't join, or wrong output.

### L14-Q5
- subtopic: ST17
- type: explain
- difficulty: 2
- question: A colleague writes the waiting side as `std::unique_lock lk(m); cv.wait(lk);` (no predicate) and the notifying side as `ready = true; cv.notify_one();` where `ready` is a `std::atomic<bool>` set **without** locking `m` ("it's atomic, so it's safe"). Explain the two problems and show the corrected code for both sides.
- answer: (1) Without a predicate, a spurious wakeup lets the waiter continue although `ready` is false; and if the notification happens before the waiter starts waiting, it is lost and the waiter may sleep forever. Use `cv.wait(lk, [] { return ready; });`, which is `while (!ready) cv.wait(lk);` [S024]. (2) Even an atomic flag must be modified while holding the mutex, or the update can slip in between the waiter's predicate check and its going to sleep, so the notification is missed [S024]. Notifier: `{ std::lock_guard<std::mutex> lk(m); ready = true; } cv.notify_one();` [S024].
- grading: 1 = both problems with reasons (spurious/lost wakeup; publish under mutex) + correct code for both sides; 0.5 = one problem fully or both without code; 0 = accepts the original.

### L14-Q6
- subtopic: ST17
- type: explain
- difficulty: 3
- question: A banking module locks two account mutexes with `from.m.lock(); to.m.lock(); ... to.m.unlock(); from.m.unlock();`. It occasionally hangs, and once a `return` path left an account locked. Someone proposes: "drop the mutexes and make each `balance` a `std::atomic<int>`; then test it 1000 times — if it never crashes, it's race-free." Evaluate the proposal and design the fix, including how you would check for races.
- answer: Hangs: two transfers in opposite directions lock the mutexes in opposite order → lock-order deadlock (CP.21) [S001]; the leaked lock comes from bare `lock()/unlock()` (CP.20) [S001, S006]. Atomics per balance don't help: each balance is updated atomically, but a transfer is a two-variable invariant, and other threads can see the debit without the credit (or totals that don't add up) [S015]. Fix: keep one mutex per account and lock both with `std::scoped_lock lk(from.m, to.m);` — RAII (released on every path, including exceptions) and deadlock-free [S015, S001]. Testing: "no crash in 1000 runs" proves nothing — races are UB that may not show [S025]. Build tests with `-fsanitize=thread` (compile and link, `-g -O1`), drive the concurrent paths, and remember TSan only sees executed paths and needs instrumented code [S025].
- grading: 1 = identifies deadlock cause + RAII issue, rejects per-variable atomics with the invariant argument, proposes scoped_lock, and TSan with at least one limitation; 0.5 = correct fix but misses the atomics or testing argument; 0 = accepts atomics or "no crash" reasoning.
