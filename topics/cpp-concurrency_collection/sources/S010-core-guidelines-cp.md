---
id: S010
title: "C++ Core Guidelines - CP: Concurrency and parallelism"
authors: "Bjarne Stroustrup, Herb Sutter (editors) and contributors"
type: docs
location: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-concurrency (section CP, read 2026-12-04 from the single-page document, characters ~480,000-580,000)"
published: "living document"
accessed: 2026-12-04
reliability: A
license: "MIT-style licence ('Copying, use, modification, and creation of derivative works from this project is licensed under an MIT-style license'); quotable with attribution."
subtopics: ["D01 Threads vs tasks", "D02 thread ownership (CP.23-26, CP.31-32)", "D03 Data races, RAII locks", "D04 Deadlock (CP.21-22)", "D05 condition_variable (CP.42)", "D06 Singleton / DCLP (CP.110-111)", "D08 Tasks (CP.60-61)", "D09 Mutex with its data (CP.50)", "D10 Thread pools (CP.41)", "D11 volatile (CP.8, CP.200)", "D13 Lock-free (CP.100-102)", "D14 Tools (CP.9), coroutines (CP.51-53)", "D15 Best practices"]
---
## Overview
Rule-based advice on concurrency from the ISO C++ community; the reference for "find the bug"
questions and for the D15 best-practices day. Section is marked incomplete (CP.par, CP.vec are
mostly placeholders).

## Key concepts (rule list, exact numbers and titles)
- **General**: CP.1 Assume your code will run as part of a multi-threaded program; CP.2 Avoid data races;
  CP.3 Minimize explicit sharing of writable data; CP.4 Think in terms of tasks, rather than threads;
  CP.8 Don't try to use `volatile` for synchronization; CP.9 Whenever feasible use tools to validate your concurrent code.
- **CP.con**: CP.20 Use RAII, never plain `lock()`/`unlock()`; CP.21 Use `std::lock()` or `std::scoped_lock` to
  acquire multiple `mutex`es; CP.22 Never call unknown code while holding a lock (e.g., a callback); CP.23 Think of a
  joining `thread` as a scoped container; CP.24 Think of a `thread` as a global container; CP.25 Prefer
  `gsl::joining_thread` over `std::thread`; CP.26 Don't `detach()` a thread; CP.31 Pass small amounts of data
  between threads by value, rather than by reference or pointer; CP.32 To share ownership between unrelated
  `thread`s use `shared_ptr`; CP.40 Minimize context switching; CP.41 Minimize thread creation and destruction;
  CP.42 Don't `wait` without a condition; CP.43 Minimize time spent in a critical section; CP.44 Remember to name
  your `lock_guard`s and `unique_lock`s; CP.50 Define a `mutex` together with the data it guards. Use
  `synchronized_value<T>` where possible.
- **CP.coro**: CP.51 Do not use capturing lambdas that are coroutines; CP.52 Do not hold locks or other
  synchronization primitives across suspension points; CP.53 Parameters to coroutines should not be passed by reference.
- **CP.mess**: CP.60 Use a `future` to return a value from a concurrent task; CP.61 Use `async()` to spawn concurrent tasks.
- **CP.free**: CP.100 Don't use lock-free programming unless you absolutely have to; CP.101 Distrust your
  hardware/compiler combination; CP.102 Carefully study the literature; CP.110 Do not write your own
  double-checked locking for initialization; CP.111 Use a conventional pattern if you really need double-checked locking.
- **CP.etc**: CP.200 Use `volatile` only to talk to non-C++ memory; CP.201 (placeholder "??? Signals").

## Key concepts (reasons, summarized)
- CP.2: unsynchronized `static` counter and a `switch` on a value another thread may change (the compiler may
  build a jump table and jump anywhere).
- CP.4: a thread is an implementation concept, a task an application concept; `std::async` is the only
  high-level standard facility.
- CP.8: a `volatile` free-slot counter still races; fix with `atomic<int>`.
- CP.9: static tools (Clang thread-safety annotations) and dynamic ThreadSanitizer (roughly 5-10x memory,
  2-20x CPU) - choice left to the builder.
- CP.21: two threads locking `m1`/`m2` in opposite order deadlock; fix with `std::lock`/`scoped_lock`.
- CP.22: calling `p->act()` under `my_mutex` may re-enter and deadlock.
- CP.23/24: a joined thread may use pointers to enclosing-scope objects; a detached thread only static or free-store objects.
- CP.25/26: unjoined `std::thread` is error-prone; enforcement suggests C++20 `std::jthread`; detached threads are hard to monitor.
- CP.31: copying small data is cheaper than locking; CP.32: `shared_ptr` for heap objects shared by unrelated threads.
- CP.41: one thread per message is costly - use a fixed pool of workers pulling from a synchronized queue.
- CP.42: `Sync_queue::get` waits on `!q.empty()`; a wait without a condition can miss a wakeup or wake spuriously.
- CP.43: narrow the `unique_lock` scope to the transaction; CP.44: an unnamed `unique_lock(m)` declares a new
  variable shadowing the mutex and locks nothing.
- CP.50: put the mutex in the same struct as the data; `synchronized_value<T>` is proposed in P0290 (not standard).
- CP.51-53: captures and reference parameters dangle after the first suspension; release locks before `co_await`.
- CP.60/61: futures carry values and exceptions with no explicit locking; prefer factory functions such as
  `async`; caveat: `std::async` does not use a thread pool, so it can fail on resource exhaustion instead of queueing.
- CP.100: a CAS linked-list insert with an ABA bug that testing rarely finds; exception: default `seq_cst`
  atomics are "safe and simple".
- CP.101/102: retest after any hardware/OS/compiler/library change; read Williams and Herlihy & Shavit.
- CP.110: use a function-local `static` (thread-safe since C++11) or `std::call_once`.
- CP.111: bad = `volatile bool` flag; good = `atomic<bool>` check, lock, check again, act, clear; tuned variant
  with acquire loads outside the lock, relaxed inside, release store.
- CP.200: `volatile` for hardware registers (e.g. `const volatile` clock register), not for locals/members.

## Definitions
| Term | Definition |
|---|---|
| joining thread | Thread object that joins in its destructor (`gsl::joining_thread`, `std::jthread`) |
| `synchronized_value<T>` | Proposed wrapper bundling data and its mutex (P0290, not standard) |

## Worked examples
- Each rule has a short bad/good pair (see above); best directly reusable: CP.21 opposite-order locks,
  CP.44 unnamed lock, CP.42 `Sync_queue`, CP.110 static local vs `call_once`, CP.111 DCLP with atomics.

## Common misconceptions / pitfalls
- "volatile = thread-safe" (CP.8); "a lock without a name works" (CP.44); "detach is fine for background work"
  (CP.26); "lock-free is always faster" (CP.100).

## Notable quotes (≤ 2, attributed, with page/section)
- "Copying, use, modification, and creation of derivative works from this project is licensed under an MIT-style license." (front matter, licence)

## Conflicts with other sources
- CP.61 says `std::async` does not use a thread pool; MSVC's implementation does (S012). Standard model vs
  MSVC implementation - teach both.
- CP.25 still names `gsl::joining_thread`; S001/S018 provide `std::jthread` (C++20) which the course should use.

## Usefulness for teaching
Core source for D15 and for "find the bug" questions on every day. Quotable (MIT-style).
