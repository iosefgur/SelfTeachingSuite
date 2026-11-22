---
id: S024
title: "Cracking the Coding Interview, 6th ed. — Chapter 15: Threads and Locks"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 15"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Threads & locks", "Trees, heaps, tries & graphs", "Object-oriented design", "C/C++ interview questions"]
---
## Overview
Notes that big companies rarely ask candidates to code threaded algorithms but often probe understanding of threads and especially deadlock. The concept section is Java-centric: creating threads (Runnable vs extending Thread), `synchronized` methods/blocks, explicit locks, and the four Coffman deadlock conditions. Seven questions follow: thread vs process, measuring a context switch, dining philosophers, a deadlock-detecting lock factory, enforcing call order across threads, synchronized-method semantics, and a 4-thread FizzBuzz. Since the course uses C++20, each Java idea is mapped below to `std::thread`/`std::jthread`, `std::mutex`, `std::scoped_lock`, `std::condition_variable`, `std::counting_semaphore`, `std::latch` (mapping is ours; facts on those types in S028). Extract lines ~8893–9310 (concepts), 25072–25917 (solutions).

## Key concepts
- **Threads in Java** — each thread is controlled by a `Thread` object; the main thread runs `main()`. Two creation styles: implement `Runnable` and pass it to `new Thread(r)`, or subclass `Thread` and override `run()`; then call `start()`. Runnable is preferred because Java has single inheritance and because the class may only need to be "runnable", not a full Thread. (Ch. 15, "Threads in Java")
  - *C++ mapping:* there is no base class; pass any callable: `std::thread t(f, args...); t.join();`. Prefer `std::jthread` (C++20): joins in its destructor and supports `std::stop_token` cancellation. A joinable `std::thread` destroyed without `join()`/`detach()` calls `std::terminate`.
- **Shared memory is a double-edged sword** — threads in a process share the heap, enabling cheap sharing but creating races when two threads modify a resource at once.
- **`synchronized` methods** — only one thread at a time can run synchronized methods *on the same object*; threads using different objects proceed in parallel. `static synchronized` methods lock the class, so they exclude each other across all instances. Non-synchronized methods are never blocked.
  - *C++ mapping:* no keyword; a class holds a `mutable std::mutex m;` and each "synchronized" member starts with `std::lock_guard lk(m);` (or `std::scoped_lock lk(m);`). A `static std::mutex` member is the analogue of the class lock.
- **Synchronized blocks** — same semantics, narrower scope: lock only the critical section. *C++:* an inner `{ std::lock_guard lk(m); ... }` block.
- **Explicit locks** — `ReentrantLock` gives finer control; the ATM example shows withdraw/deposit both doing read-modify-write of `balance` under one lock, so interleavings cannot lose updates. *C++:* `std::mutex` (non-recursive; `std::recursive_mutex` is the reentrant analogue — usually a design smell), always via RAII guards so exceptions/early returns cannot leave it locked. The book's Java example unlocks manually without try/finally — a pitfall RAII removes.
- **Deadlock** — threads each hold a lock and wait for a lock held by another, forever. Four necessary conditions: (1) mutual exclusion (or limited quantity of a resource), (2) hold and wait, (3) no preemption, (4) circular wait. Prevention removes at least one; most practical schemes attack circular wait (e.g. global lock ordering). (Ch. 15, "Deadlocks and Deadlock Prevention")
- **Lock ordering** — if every thread acquires locks in the same global order (by ID, address, or rank), no cycle can form in the wait-for graph.
  - *C++ mapping:* `std::scoped_lock lk(m1, m2);` (C++17) locks several mutexes with a deadlock-avoidance algorithm (same as `std::lock`), so callers need not agree on an order; for ordered manual acquisition sort by a stable key first.
- **Process vs thread** (15.1) — a process is an executing program with its own address space and resources; processes communicate only through IPC (pipes, files, sockets…). Threads live inside a process, share its heap and globals, but each has its own registers and stack; a write by one thread is (eventually) visible to siblings. Our caveat: "immediately visible" in the book is too strong — visibility needs synchronization under the C++/Java memory models.

## Definitions
| Term | Definition |
|---|---|
| Race condition | Outcome depends on unsynchronized interleaving of threads. (In C++, an unsynchronized conflicting access where at least one is a write is a *data race* = undefined behaviour.) |
| Critical section | Code that accesses shared state and must not run concurrently with itself. |
| Lock / monitor / mutex | Object that at most one thread can hold; holding it grants access to the associated resource. |
| Reentrant lock | Lock the owning thread may acquire again without deadlocking itself. |
| Lock ownership | For mutexes, only the thread that locked may unlock (Java and C++ alike). |
| Semaphore | Counter-based permit object; any thread may release, so usable for signalling. |
| Deadlock | Cycle of threads each waiting for a resource held by the next. |
| Livelock | Threads keep reacting to each other (e.g. all drop and retake chopsticks in lockstep) without progress. |
| Context switch | OS saving one task's state and restoring another's. |
| Coffman conditions | Mutual exclusion, hold-and-wait, no preemption, circular wait. |

## Worked examples
1. **15.2 Measuring a context switch** — two processes ping-pong a token over a pipe so that each blocking read forces a switch; measured round trip T ≈ 2·(T_deliver + T_switch + T_receive); measure deliver+receive separately by sending a token to yourself (no switch); repeat many times and take the minimum to filter interrupts. Acknowledge it is an approximation dependent on the scheduler.
2. **15.3 Dining philosophers** — naive: every philosopher takes left then right → all hold left, deadlock. *Fix 1 "all or nothing":* try the right chopstick; if unavailable, put the left back (Java `tryLock`; C++ `std::try_lock` or `std::unique_lock` with `try_to_lock`). Risk: livelock if everyone retries in lockstep. *Fix 2 "prioritized chopsticks":* number chopsticks 0..N−1 and always pick up the lower-numbered first; the last philosopher therefore reverses order, a higher chopstick can never be held while waiting for a lower one, so no cycle. *C++ one-liner (ours):* `std::scoped_lock lk(chop[left], chop[right]);` inside a `std::jthread` per philosopher.
3. **15.4 Deadlock-free lock factory** — require each owner to declare up front the order in which it will take locks; add an edge (a → b) for each consecutive pair to a global graph; run a DFS with FRESH/VISITING/VISITED states and reject the declaration (removing its edges) if a cycle appears; `getLock` then enforces that the owner really requests locks in the declared order. Teaches cycle detection in directed graphs applied to the wait-for graph. In an interview, pseudocode and one method are expected, not the whole class.
4. **15.5 Call first → second → third from three threads** — booleans are unsafe; a lock pre-locked in the constructor fails because a lock must be released by the thread that acquired it; use semaphores (acquired up front, released by the predecessor). *C++20 mapping (ours):* two `std::binary_semaphore s1{0}, s2{0};` — `first(); s1.release();` / `s1.acquire(); second(); s2.release();` / `s2.acquire(); third();`. Alternatives: `std::latch` per stage, or a mutex + `std::condition_variable` + `int stage` with `cv.wait(lk, [&]{ return stage == 2; })`; or `std::promise<void>`/`std::future<void>`.
5. **15.6 Synchronized method A and plain method B** — two threads on the same instance cannot run A simultaneously; on different instances they can; A and B can always overlap because B takes no lock. Lesson: a lock protects only the code that takes it.
6. **15.7 Multithreaded FizzBuzz (4 threads)** — single-threaded: test "divisible by 3 and 5" first. Threaded: share `current` and `max`; each thread loops: lock, if `current > max` exit, if its predicate matches `current` print and increment, unlock. The check of bound and predicate must be inside the same critical section, since `current` can change between them and `++` is not atomic. The book generalises with predicate + printer function parameters (Java lambdas). Our critique: the book's threads spin on the lock (busy-waiting); in C++ use `std::mutex` + `std::condition_variable` and `cv.notify_all()` after each increment, with `cv.wait(lk, [&]{ return current > max || pred(current); })`.

## Problem catalogue
| # | Short name | Technique(s) | Complexity notes | Difficulty (1–3) |
|---|---|---|---|---|
| 15.1 | Thread vs process | Address space, shared heap, own stack, IPC | n/a | 1 |
| 15.2 | Measure context switch | Pipe ping-pong, subtract baseline, take minimum | n/a | 3 |
| 15.3 | Dining philosophers | Try-lock back-off; global lock ordering; `scoped_lock` | O(1) per meal | 2 |
| 15.4 | Deadlock-free lock class | Declared lock order, wait-for graph, DFS cycle detection | O(V+E) per declaration | 3 |
| 15.5 | Enforce call order | Semaphores (C++20 `binary_semaphore`), latch, condvar | O(1) | 2 |
| 15.6 | Synchronized vs plain method | Per-object monitor semantics | n/a | 1 |
| 15.7 | FizzBuzz with 4 threads | Shared counter under one lock, predicate per thread, condvar | O(n) total | 2 |

## Common misconceptions / pitfalls
- Using plain booleans or `volatile` flags for cross-thread signalling (data race; no ordering).
- Checking a shared condition and acting on it in separate critical sections (check-then-act race).
- Unlocking a mutex from a thread that does not own it (UB in C++; exception in Java).
- Manual lock/unlock without RAII → lock leaked on exception or early return.
- Assuming try-and-back-off cannot fail — it can livelock.
- Waiting on a condition variable without a predicate loop (spurious wakeups, lost wakeups).
- Busy-waiting on a lock instead of blocking on a condition variable.
- Believing a `synchronized`/locked method protects data also touched by unlocked methods.
- Forgetting to `join` a `std::thread` (terminate) — `std::jthread` avoids this.

## Notable quotes (≤ 2, attributed, with page/section)
- "Most deadlock prevention algorithms focus on avoiding condition #4: circular wait." — McDowell, Ch. 15, "Deadlocks and Deadlock Prevention".

## Conflicts with other sources
- 15.1 says a change by one thread is "immediately visible" to sibling threads; the C++ memory model (S028; cppreference) requires synchronization (mutex, atomics) for visibility and ordering — teach the modern statement.
- 12.6 (S023) recommends `volatile` for shared variables; contradicted by S028/Core Guidelines.

## Usefulness for teaching
Primary source for subtopic 14 (Threads & locks): deadlock conditions, lock ordering and dining philosophers are the must-know interview content; 15.5 and 15.7 make good C++20 coding exercises (semaphores, condition variables), 15.4 links to graph cycle detection (subtopic 6). Pair with S028 for exact C++ APIs. Suggested Java→C++ table for the lesson: `Thread`/`Runnable` → `std::thread`/`std::jthread` + lambda; `synchronized` → `std::mutex` + `std::lock_guard`; `ReentrantLock` → `std::recursive_mutex` (avoid) or `std::unique_lock`; `tryLock` → `std::try_lock`/`try_to_lock`; `wait/notify` → `std::condition_variable` with predicate; `Semaphore` → `std::counting_semaphore`; `CountDownLatch` → `std::latch`; `AtomicInteger` → `std::atomic<int>`; `ExecutorService`/`Future` → `std::async`/`std::future` (no standard thread pool). **Gaps:** no memory model, atomics, reader-writer locks, producer–consumer queue, thread pools, or false sharing in the book.
