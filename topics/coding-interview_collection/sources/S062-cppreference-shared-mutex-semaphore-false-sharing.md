---
id: S062
title: "cppreference: std::shared_mutex; std::counting_semaphore / binary_semaphore; hardware_destructive_interference_size; std::condition_variable (wait with predicate)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/shared_mutex ; .../thread/counting_semaphore ; .../thread/hardware_destructive_interference_size ; .../thread/condition_variable"
published: "unknown (wiki)"
accessed: 2026-12-11
reliability: A
subtopics: ["Threads & locks"]
---
## Overview
Answers RR-003 (three of four items fully; bounded queue only partly). Complements S028 and S045.

## Key concepts
- **`std::shared_mutex`** (C++17, `<shared_mutex>`) — two modes. Exclusive (`lock`): sole owner, blocks until nobody holds any lock. Shared (`lock_shared`): blocks only while someone holds it exclusively, so many readers run together. A thread holds only one lock on it at a time. No timeouts (use `shared_timed_mutex`, C++14). Use `std::shared_lock` for readers, `unique_lock`/`lock_guard`/`scoped_lock` for writers; `mutable` mutex lets a const getter lock.
- **`std::counting_semaphore<LeastMaxValue>`** (C++20, `<semaphore>`) — internal counter; `acquire()` decrements, blocking at zero; `release()` increments and wakes waiters; `try_acquire` may fail spuriously; timed variants exist. `LeastMaxValue` is only a guaranteed minimum (`max()` may be larger). `binary_semaphore` = `counting_semaphore<1>`. Not tied to a thread (one thread may acquire, another release); not copyable/movable. Page notes semaphores starting at 0 serve as signalling, an alternative to condition variables, often faster.
- **False sharing** — two threads writing different variables on one cache line make the line bounce between cores. `std::hardware_destructive_interference_size` (`<new>`, C++17, implementation-defined, at least `alignof(max_align_t)`) is the minimum offset between objects to avoid it; `hardware_constructive_interference_size` is the max contiguous size for true sharing. Fix: `alignas(std::hardware_destructive_interference_size)` on each member. Page benchmark: two atomic counters sharing a line took ~550 ms vs ~89 ms apart (about 6x, x86-64, 64-byte lines; hardware dependent). Feature macro `__cpp_lib_hardware_interference_size`.
- **`condition_variable::wait(lk, pred)`** is equivalent to `while(!pred()) wait(lk);`: handles spurious wakeups and notifications sent before the wait. Change the shared state under the mutex, then notify (after unlocking is fine and often cheaper). Even an atomic predicate must be modified under the mutex.
- **Bounded producer-consumer queue** — NOT given on the cppreference pages. The fetch produced an unbounded queue illustration of ours (producer pushes under lock, `notify_one`; consumer waits on `!q.empty() || done`). A bounded queue adds a second condition (`size < capacity`, "not full") that producers wait on; that extension is derived/`[unsourced]`, justified only by the wait-with-predicate semantics above.

## Definitions
| Term | Definition |
|---|---|
| Reader-writer lock | Many concurrent readers or one writer |
| False sharing | Performance loss from distinct data on one cache line |

## Worked examples
`ThreadSafeCounter`: `get() const` takes `shared_lock`, `increment()`/`reset()` take `unique_lock`. Two binary semaphores initialised to 0 give a main/worker handshake. Struct `keep_apart` aligns two atomics on separate lines.

## Common misconceptions / pitfalls
- Upgrading shared to exclusive on the same thread (a thread may hold only one lock). Treating `LeastMaxValue` as the exact max. Assuming padding constants are 64 on every platform.

## Notable quotes
None.

## Conflicts with other sources
None; S024 (CTCI) has no reader-writer, semaphore or false-sharing coverage.

## Usefulness for teaching
ST15 / L09 extensions. Difficulty 2-3. Bounded-queue code must be marked as ours.
