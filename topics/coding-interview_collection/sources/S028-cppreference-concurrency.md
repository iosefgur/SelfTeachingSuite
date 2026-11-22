---
id: S028
title: "cppreference.com — Concurrency support library; std::scoped_lock; std::condition_variable"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread ; https://en.cppreference.com/w/cpp/thread/scoped_lock ; https://en.cppreference.com/w/cpp/thread/condition_variable"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: A
subtopics: ["Threads & locks", "C/C++ interview questions"]
---
## Overview
Three cppreference pages used to translate CTCI's Java threading material (S024) into C++20: the overview of the standard concurrency library with the version each component appeared in, the `std::scoped_lock` page (multi-mutex RAII lock with deadlock avoidance), and the `std::condition_variable` page (wait/notify protocol). Reference-style, precise, few explanations.

## Key concepts
- **Component versions** (overview page) — C++11: `thread`, `mutex`, `recursive_mutex`, `timed_mutex`, `lock_guard`, `unique_lock`, `std::lock`, `std::try_lock`, `call_once`, `condition_variable(_any)`, `future`/`promise`/`async`/`packaged_task`, `atomic`. C++14: `shared_timed_mutex`, `shared_lock`. C++17: `shared_mutex`, `scoped_lock`. C++20: `jthread`, `stop_token`, `counting_semaphore`/`binary_semaphore`, `latch`, `barrier`.
- **Semaphores** — lightweight primitive limiting concurrent access to a resource; when either would do, a semaphore can be more efficient than a condition variable. (overview page)
- **Latches and barriers** — let threads block until an expected number of threads arrive; a latch is single-use, a barrier reusable. (overview page)
- **`std::scoped_lock`** (C++17, `<mutex>`) — RAII ownership of zero or more mutexes for a scope; with several mutexes it uses the same deadlock-avoidance algorithm as `std::lock`, so callers need not agree on an acquisition order; non-copyable; CTAD lets you write `std::scoped_lock lk(m1, m2);`. Equivalent older forms: `std::lock(m1, m2)` + two `lock_guard`s with `std::adopt_lock`, or two `unique_lock`s with `std::defer_lock` then `std::lock(lk1, lk2)` (needed when a condition variable will use the lock).
- **Unnamed-lock pitfall** — `std::scoped_lock(mtx);` declares a new variable named `mtx` and locks nothing; `std::scoped_lock{mtx};` makes a temporary released immediately. Always name the lock object.
- **Hold locks only around shared-state updates** — the page's example releases the locks before slow work (simulated mail sending).
- **`std::condition_variable`** (C++11, `<condition_variable>`) — works only with `std::unique_lock<std::mutex>` (`condition_variable_any` accepts any lockable). Notifier: lock the mutex, modify the shared state, (optionally unlock), then `notify_one`/`notify_all`. Waiter: hold a `unique_lock` on the same mutex, then `wait` with a predicate; `wait` atomically releases the mutex while sleeping and reacquires it before returning.
- **Spurious wakeups** — a waiter may wake without notification, so the condition must be rechecked; `cv.wait(lk, pred)` is equivalent to `while (!pred()) cv.wait(lk);`.
- **Atomic flags still need the mutex** — even a `std::atomic` shared variable must be modified while holding the mutex to correctly publish the change to the waiting thread.

## Definitions
| Term | Definition |
|---|---|
| `std::jthread` | C++20 thread that joins on destruction and supports stop tokens. |
| `std::scoped_lock` | C++17 variadic RAII lock with deadlock avoidance. |
| `std::unique_lock` | Movable RAII lock that can be unlocked/relocked; required by `condition_variable`. |
| `std::lock_guard` | Simplest scoped RAII lock for one mutex. |
| `std::counting_semaphore` / `binary_semaphore` | C++20 counting permits; `acquire()` / `release()`, any thread may release. |
| `std::latch` | C++20 single-use countdown rendezvous. |
| Spurious wakeup | Return from `wait` without a matching notify. |

## Worked examples
1. **Lunch partners (scoped_lock page)** — four threads lock overlapping pairs of employee mutexes in different orders with `std::scoped_lock lock(e1.m, e2.m);`; no deadlock. Direct C++ answer to CTCI dining philosophers (S024 15.3) and to "lock ordering" questions.
2. **Worker handshake (condition_variable page)** — main sets `ready = true` under a `lock_guard`, notifies; worker waits with `cv.wait(lk, []{ return ready; })`, processes, sets `processed = true`, unlocks, notifies; main waits for `processed`. Template for CTCI 15.5 (call order) and 15.7 (FizzBuzz) in C++.

## Common misconceptions / pitfalls
- Unnamed `scoped_lock`/`lock_guard` temporaries (see above).
- Waiting without a predicate (spurious/lost wakeups).
- Changing the condition variable's shared state without the mutex, even if it is atomic.
- Using `lock_guard` with a condition variable (it needs `unique_lock`).

## Notable quotes (≤ 2, attributed, with page/section)
- "A semaphore is a lightweight synchronization primitive used to constrain concurrent access to a shared resource." — cppreference, Concurrency support library.
- "A latch cannot be reused, while a barrier can be used repeatedly." — cppreference, Concurrency support library, "Latches and Barriers".

## Conflicts with other sources
- CTCI 12.6 (S023) suggests `volatile` for variables shared between threads; the standard library offers `std::atomic`/mutexes for that, and `volatile` is not part of the concurrency library — teach the cppreference/Core Guidelines position.
- CTCI 15.1 (S024) says changes are "immediately visible" to other threads; cppreference's condition-variable notes show publication requires the mutex.

## Usefulness for teaching
Companion to S024 for subtopic 14: gives exact C++ names, headers and standard versions for every Java construct in CTCI, plus the two canonical examples (multi-lock without deadlock; condvar handshake). Overlaps with the cpp-for-c-programmers collection's S015/S024 (same site, accessed 2026-11-20), which can be reused. **Gap:** these pages do not explain the memory model, atomics ordering, or thread pools.
