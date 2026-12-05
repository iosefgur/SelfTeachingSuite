---
id: L07
title: "C++20 coordination: latch, barrier, semaphores and atomic wait"
subtopics: [ST11]
minutes: 60
prerequisites: [L05]
---
# C++20 coordination: latch, barrier, semaphores and atomic wait

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · probed OK: `__cpp_lib_latch` 201907, `__cpp_lib_barrier` 202302, `__cpp_lib_semaphore` 201907, `__cpp_lib_atomic_wait` 201907, `__cpp_lib_atomic_flag_test` 201907 · sources read 2026-12-04 [S004, S013, S021, S022]

Condition variables can express any waiting protocol, but you have seen how many details they need. C++20 added
ready-made primitives for the common shapes: "wait until N things happened" (latch), "everyone meets at the end
of each round" (barrier), "N permits" (semaphore) and "wait until this value changes" (atomic wait). All of them are
available on this course's MSVC [S013].

## Objectives
By the end you can:
1. **Use** `std::latch` as a start gate and as a completion counter, and explain why it is single-use.
2. **Use** `std::barrier` with a completion function for phased computations, knowing where that function runs.
3. **Use** counting and binary semaphores for signalling and for limiting concurrency, and explain "no ownership".
4. **Use** `atomic<T>::wait`/`notify_*` and `atomic_flag::test`, including the A→B→A caveat.
5. **Choose** the simplest correct signalling mechanism for a given coordination problem.

## Theory

### std::latch: a single-use countdown
A `std::latch` (`<latch>`) holds a counter set at construction [S004]:
- `count_down(n = 1)` decrements without blocking;
- `wait()` blocks until the counter is zero; `try_wait()` checks without blocking;
- `arrive_and_wait(n = 1)` = count down, then wait.

The counter can never be increased or reset: a latch is **single-use** [S004, S021]. Concurrent calls to its
members do not race with each other [S004]. Two classic uses:
- **completion counter**: `latch done(N)`; each worker counts down when finished; the coordinator waits. Grimm's
  boss-and-workers example and cppreference's jobs example both work this way: the waiting thread then uses what
  the workers produced [S021, S004];
- **start gate**: `latch start(1)`; workers `wait()`, the coordinator counts down once to release them all
  together.

Grimm stresses that latches and barriers add no capability beyond C++11 threads, futures, condition variables and
locks; they are easier to use correctly, and often faster [S021]. A latch does **not** make unsynchronized
shared updates safe: his 100-thread example still races on the shared account [S021].

▶ Check: see L07-Q1

### std::barrier: reusable phases with a completion step
A `std::barrier` (`<barrier>`) is **reusable**: it synchronizes a fixed group of threads round after round
[S004]. Each **phase** ends when the expected number of arrivals is reached; then [S004]:
1. the **completion function** runs once, on **one of the participating threads** (which one is unspecified;
   the P2588 relaxation, feature macro 202302 on this compiler);
2. the waiting threads are released;
3. the count resets for the next phase (minus threads that called `arrive_and_drop()`).

The completion function must be invocable without throwing (`noexcept`) [S004]. The end of the completion step
strongly happens-before the return of the calls it unblocks [S004], so data the completion function writes is
visible to every thread in the next phase, and data the threads wrote before arriving is visible to it. Members:
`arrive_and_wait()`, `arrive()` (returns an `arrival_token` for a later `wait(token)`), `arrive_and_drop()` [S004].

Because the thread that runs the completion function is unspecified, you may print *from* it (it runs once per
phase while the others wait), but never print *which* thread ran it.

▶ Check: see L07-Q1

### Semaphores: permits without owners
`std::counting_semaphore<LeastMaxValue>` and `std::binary_semaphore` (= `counting_semaphore<1>`), in
`<semaphore>`, hold a counter [S004, S021]:
- `release(n = 1)` adds permits and wakes waiters; `acquire()` takes one, blocking while there are none;
- `try_acquire()` (may fail spuriously), `try_acquire_for`, `try_acquire_until`;
- `LeastMaxValue` is a **minimum** guarantee for the maximum count, not the actual maximum [S004].

Two properties set semaphores apart from mutexes and condition variables:
- **No ownership**: any thread may `release()`, even one that never acquired [S004, S021]. A semaphore is a
  signalling device, not a lock with an owner.
- **Memory**: a `release()` is remembered even if nobody is waiting yet [S004], so there is no lost wakeup;
  cppreference adds that semaphores "can offer better performance" than a condition variable for signalling
  [S004].

Typical uses: a one-shot or repeated **signal** (initial count 0), and **limiting concurrency** (initial count N:
at most N threads inside a section at once, e.g. N connections).

▶ Check: see L07-Q2

### Waiting on an atomic: wait, notify, test
C++20 lets a thread block until an atomic's value **changes** [S004]: `x.wait(old)` behaves as if it repeatedly
compares `x.load()` with `old` and blocks while they are equal, until `x.notify_one()`/`notify_all()` (or a
spurious unblock); it returns only after the value differs. It is usually more efficient than polling or pure
spinning [S004]. `std::atomic_flag` gained `test()`, `wait()` and `notify_*` in C++20, so a flag can be read
without modifying it and waited on [S022].

Two caveats:
- The comparison is bitwise. If the value changes **and changes back** (A→B→A) before the waiter looks, the
  waiter may not unblock: it can miss changes that are undone in between [S004].
- `wait` has no predicate beyond "different from `old`". For anything richer (a queue being non-empty and not
  closed), use a condition variable.

▶ Check: see L07-Q3

### Choosing a signalling mechanism
Grimm implemented the same sender/receiver hand-off with a condition variable, with `promise`/`future`, and with
`atomic_flag` [S022]; together with cppreference's descriptions this gives a decision table:

| Situation | Simplest correct tool |
|---|---|
| one signal, once, maybe with a value or an exception | `std::promise`/`std::future` (day 8): one-shot, no lock, no lost or spurious wakeup [S022] |
| "wait until N events happened", once | `std::latch` [S004] |
| a group of threads repeating rounds, with a step between rounds | `std::barrier` [S004] |
| permits: at most N inside, or a counted signal | `std::counting_semaphore` [S004] |
| wait until one atomic value changes | `atomic::wait`/`notify` [S004, S022] |
| an arbitrary predicate over shared state (queue non-empty **or** closed) | `std::condition_variable` + mutex [S003] |

In Grimm's ping-pong benchmark the condition variable was the slowest and `atomic_flag` the fastest, with
semaphores close to the atomic flag [S022, S021]. The exact times are machine-specific and not part of this
course; the order of magnitude tells you that the condition variable's generality has a price.

## Worked examples

### Example 1: a start gate and a completion latch
Workers wait at a start gate so they all begin together, each computes its slot, then counts down `done`. `main`
waits on `done` and then reads the slots (the latch orders the workers' writes before `main`'s reads, as in
cppreference's jobs example [S004]). The jthreads are joined at the end of `main`.

```cpp
#include <iostream>
#include <latch>
#include <thread>
#include <vector>

int main() {
    const int workers = 5;
    std::latch start(1);
    std::latch done(workers);
    std::vector<long long> slot(workers, 0);
    std::vector<std::jthread> threads;

    for (int w = 0; w < workers; ++w) {
        threads.emplace_back([&, w] {
            start.wait();                      // everyone waits at the gate
            long long sum = 0;
            for (int i = w * 1000 + 1; i <= (w + 1) * 1000; ++i) {
                sum += i;
            }
            slot[w] = sum;
            done.count_down();                 // "my part is ready"
        });
    }
    start.count_down();                        // open the gate
    done.wait();                               // all five parts are ready
    long long total = 0;
    for (long long s : slot) {
        total += s;
    }
    std::cout << "total 1..5000 = " << total << '\n';
}
```
Output:
```text
total 1..5000 = 12502500
```

### Example 2: phases with a barrier and its completion function
Three workers run three phases. In each phase a worker writes its contribution; when all three have arrived, the
completion function (run once, by some participating thread) adds them up and prints the phase result. Only the
completion function prints, and it runs alone between phases, so the output order is fixed.

```cpp
#include <barrier>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    const int n = 3;
    std::vector<int> contribution(n, 0);
    int phase = 0;

    auto on_phase_done = [&]() noexcept {      // must not throw
        int total = 0;
        for (int c : contribution) {
            total += c;
        }
        ++phase;
        std::cout << "phase " << phase << " total " << total << '\n';
    };
    std::barrier sync(n, on_phase_done);

    std::vector<std::jthread> workers;
    for (int id = 0; id < n; ++id) {
        workers.emplace_back([&, id] {
            for (int p = 1; p <= 3; ++p) {
                contribution[id] = p * (id + 1);   // 1x, 2x, 3x the worker's weight
                sync.arrive_and_wait();            // completion runs, then everyone continues
            }
        });
    }
}
```
Output:
```text
phase 1 total 6
phase 2 total 12
phase 3 total 18
```
The `jthread`s are joined when `workers` goes out of scope, before `sync` and `contribution` are destroyed
(they were declared earlier).

### Example 3: ping-pong with two binary semaphores
Each thread prints only after acquiring its own semaphore and then releases the other's. The semaphores force
strict alternation, so even printing from two threads gives one possible output.

```cpp
#include <iostream>
#include <semaphore>
#include <thread>

int main() {
    std::binary_semaphore ping_turn(1);        // ping may start
    std::binary_semaphore pong_turn(0);

    std::jthread ping([&] {
        for (int i = 0; i < 3; ++i) {
            ping_turn.acquire();
            std::cout << "ping " << i << '\n';
            pong_turn.release();               // hand the turn over (no ownership needed)
        }
    });
    std::jthread pong([&] {
        for (int i = 0; i < 3; ++i) {
            pong_turn.acquire();
            std::cout << "pong " << i << '\n';
            ping_turn.release();
        }
    });
}
```
Output:
```text
ping 0
pong 0
ping 1
pong 1
ping 2
pong 2
```

### Example 4: at most two at a time
Six threads use a resource guarded by `counting_semaphore<2>`. An atomic tracks how many are inside and the
highest value seen. The maximum can be 1 or 2 depending on timing, so the program prints only whether the limit
held.

```cpp
#include <algorithm>
#include <atomic>
#include <chrono>
#include <iostream>
#include <semaphore>
#include <thread>
#include <vector>

int main() {
    std::counting_semaphore<2> permits(2);
    std::atomic<int> inside{0};
    std::atomic<int> max_inside{0};
    {
        std::vector<std::jthread> users;
        for (int t = 0; t < 6; ++t) {
            users.emplace_back([&] {
                permits.acquire();
                int now = inside.fetch_add(1) + 1;
                int seen = max_inside.load();
                while (now > seen && !max_inside.compare_exchange_weak(seen, now)) {
                }
                std::this_thread::sleep_for(std::chrono::milliseconds(5));
                inside.fetch_sub(1);
                permits.release();
            });
        }
    }                                          // all users joined here
    std::cout << "never more than 2 inside: " << std::boolalpha << (max_inside.load() <= 2) << '\n';
}
```
Output:
```text
never more than 2 inside: true
```
(The small CAS loop records a maximum atomically; day 13 explains it.)

## Common misconceptions
- **"I can reset a latch for the next round."** Latches are single-use; use a barrier [S004, S021].
- **"The completion function runs on the last thread to arrive."** It runs on an unspecified participating thread; never rely on which [S004].
- **"A semaphore is a mutex that counts."** It has no owner; any thread may release [S004, S021].
- **"A `release()` before anyone waits is lost."** Semaphores remember releases [S004].
- **"`atomic::wait` sees every change."** A change that is undone (A→B→A) may be missed [S004].
- **"New primitives make shared data safe."** They order threads; shared updates still need atomics or locks [S021].

## Summary
- `latch`: single-use countdown for start gates and "N done" [S004, S021].
- `barrier`: reusable phases; a `noexcept` completion function runs once per phase on some participating thread, ordered before the next phase [S004].
- Semaphores: permits without ownership, releases remembered; for signalling and limiting concurrency [S004, S021].
- `atomic::wait/notify` and `atomic_flag::test` block until a value changes, more efficient than polling; beware A→B→A [S004, S022].
- Pick the simplest tool: future for one-shot values, latch for "N done", barrier for rounds, semaphore for permits, cv for arbitrary predicates [S022, S004, S003].

## Check questions

### L07-Q1
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: A simulation runs 8 threads through 1,000 time steps. After every step all threads must have finished before any starts the next, and one short bookkeeping action must run between steps. Which primitive fits best?
- options: A) One `std::latch` per step B) `std::barrier` with a completion function C) A `std::counting_semaphore<8>` D) `std::call_once` per step
- answer: B
- grading: 1 = B: a barrier is reusable across phases and runs its completion function once per phase before releasing the threads [S004]. A works but needs 1,000 latches because a latch cannot be reset [S004, S021]; C limits concurrency, it does not make threads wait for each other; D is for one-time initialization. 0 = any other option.

### L07-Q2
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: A `std::binary_semaphore` must be released by the same thread that acquired it, as with a mutex.
- answer: False
- grading: 1 = False: semaphores have no ownership; any thread may call `release()`, which is what makes them useful for signalling [S004, S021]. 0 = True.

### L07-Q3
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: Six workers each compute the product of the numbers in their row of `rows` and store it in `result[i]`. Use a `std::latch` so that `main` waits until **all six** results are ready (do not rely on joining before reading) and then prints their sum. Use `std::jthread`.
- starter:
  ```cpp
  #include <iostream>
  #include <latch>
  #include <thread>
  #include <vector>

  int main() {
      const std::vector<std::vector<int>> rows = {{1, 2, 3}, {4, 5}, {6}, {2, 2, 2, 2}, {3, 3}, {10, 1}};
      std::vector<long long> result(rows.size(), 0);
      // TODO: latch + 6 jthreads; main waits on the latch, then sums result
      long long sum = 0;
      std::cout << "sum of row products = " << sum << '\n';
  }
  ```
- expected:
  ```
  sum of row products = 67
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <latch>
  #include <thread>
  #include <vector>

  int main() {
      const std::vector<std::vector<int>> rows = {{1, 2, 3}, {4, 5}, {6}, {2, 2, 2, 2}, {3, 3}, {10, 1}};
      std::vector<long long> result(rows.size(), 0);
      std::latch ready(static_cast<std::ptrdiff_t>(rows.size()));
      std::vector<std::jthread> workers;
      for (std::size_t i = 0; i < rows.size(); ++i) {
          workers.emplace_back([&, i] {
              long long p = 1;
              for (int v : rows[i]) {
                  p *= v;
              }
              result[i] = p;
              ready.count_down();
          });
      }
      ready.wait();
      long long sum = 0;
      for (long long r : result) {
          sum += r;
      }
      std::cout << "sum of row products = " << sum << '\n';
  }
  ```
- answer: Create `std::latch ready(6)`; each worker stores its product and calls `count_down()`; `main` calls `ready.wait()` and then sums: 6 + 20 + 6 + 16 + 9 + 10 = 67 [S004].
- grading: 1 = latch counted down once per worker after writing, main waits on it before summing, output matches; 0.5 = output matches but main joins the threads instead of using the latch, or the latch is counted down before the result is written (racy); 0 = no synchronization before reading, or wrong output.
