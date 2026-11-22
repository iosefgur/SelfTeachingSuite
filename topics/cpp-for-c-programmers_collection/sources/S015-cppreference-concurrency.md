---
id: S015
title: "cppreference.com — Concurrency support library"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Concurrency basics"]
---
## Overview
Overview page of the standard threading library (`<thread>`, `<mutex>`, `<condition_variable>`, `<future>`, `<atomic>`, `<semaphore>`, `<latch>`, `<barrier>`, `<stop_token>`), listing each component with the standard version that introduced it. The portable replacement for pthreads/C11 threads.

## Key concepts
- **Threads** — `std::thread` (C++11); `std::jthread` (C++20) joins automatically in its destructor and supports cooperative cancellation via `stop_source`/`stop_token`/`stop_callback`; `this_thread::yield/get_id/sleep_for/sleep_until`; `hardware_destructive_interference_size` (C++17) for avoiding false sharing.
- **Mutexes** — `mutex`, `recursive_mutex`, `timed_mutex`, `recursive_timed_mutex` (C++11), `shared_timed_mutex` (C++14), `shared_mutex` (C++17).
- **Locks (RAII)** — `lock_guard` (C++11, strictly scoped), `unique_lock` (C++11, movable/deferrable, used with condition variables), `shared_lock` (C++14), `scoped_lock` (C++17, locks several mutexes deadlock-free); `std::lock`, `call_once`/`once_flag` (C++11).
- **Condition variables** — `condition_variable` (with `unique_lock<mutex>`), `condition_variable_any`.
- **Futures** — `promise`, `packaged_task`, `future`, `shared_future`, `async` (C++11).
- **C++20 primitives** — `counting_semaphore`/`binary_semaphore`, `latch` (single-use), `barrier` (reusable).
- **Atomics** — `std::atomic<T>` for bool/integral/pointer (C++11) and floating point (C++20); `atomic_ref` (C++20); `atomic_flag`; `memory_order`, fences; atomic wait/notify (C++20). Atomic objects are free of data races.
- **C++26** additions listed: RCU, hazard pointers, `fetch_max/min`.
- **Memory model** — data race (unsynchronised conflicting access, at least one write) is UB; the page links to it rather than defining it (see S001 CP.2).

## Definitions
| Term | Definition |
|---|---|
| `jthread` | Joining thread with built-in stop token. |
| `scoped_lock` | RAII lock acquiring multiple mutexes with deadlock avoidance. |
| Latch / barrier | One-shot / reusable thread rendezvous. |
| False sharing | Performance loss when independent variables share a cache line. |

## Worked examples
1. **pthreads → std (our mapping):** `pthread_create/join` → `std::thread t(f, args); t.join();` or `std::jthread`; `pthread_mutex_lock/unlock` → `std::lock_guard<std::mutex>`; `pthread_cond_wait` loop → `cv.wait(lock, predicate)`; `pthread_once` → `std::call_once`; C11 `_Atomic int` → `std::atomic<int>`.
2. **Cancellable worker (our illustration):** `std::jthread w([](std::stop_token st){ while (!st.stop_requested()) { /* work */ } }); w.request_stop();` — destructor joins.
3. **Two mutexes:** `std::scoped_lock lk(m1, m2);` (see S001 CP.21).

## Common misconceptions / pitfalls
- "Forgetting `join()` is harmless" — a joinable `std::thread` destroyed without join/detach calls `std::terminate` (general knowledge; corroborate) — `jthread` avoids it.
- "`volatile` is enough for flags" — use `std::atomic` (S001 CP.8).
- "A condition variable needs no predicate" — spurious wakeups; use the predicate overload (corroborate).
- "Atomics make compound operations on several variables atomic" — only per-object operations.

## Notable quotes (≤ 2, attributed, with page/section)
- A condition variable "allows some number of threads to wait (possibly with a timeout) for notification from another thread that they may proceed." — cppreference, Concurrency support library.

## Conflicts with other sources
None found.

## Usefulness for teaching
Catalogue for the concurrency lesson, with versions. Thin on worked examples and explanations; pair with S001 CP rules and S006 (lock_guard RAII). **Gap:** no source directly compares pthreads with std::thread — mapping above is ours.
