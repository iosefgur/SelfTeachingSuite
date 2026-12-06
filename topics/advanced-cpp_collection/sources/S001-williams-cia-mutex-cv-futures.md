---
id: S001
title: "C++ Concurrency in Action, 2nd ed. - locks, deadlock, condition variables, futures (selected sections)"
authors: "Anthony Williams"
type: book
location: "library/AdvancedC++/C++ Concurrency in Action by Anthony Williams.pdf, PDF pp. 74-83 (3.2.4-3.2.6), 99-103 (4.1), 105-112 (4.2); printed page = PDF page - 23"
published: "2019 (Manning, 2nd ed., C++17 era)"
accessed: 2026-12-06
reliability: A
subtopics: ["D19 Mutexes and deadlock avoidance", "D20 Condition variables", "D21 Futures, async, promise, packaged_task", "D23 Thread-safe queue and thread pool"]
---
## Overview
Chapters 3 and 4 of the standard practical text on C++ threading. The sections read here explain how two locks cause deadlock, how the library removes the simplest cause, which design rules prevent the rest, how to wait for a condition, and how to hand results between threads with futures. The 2nd edition targets C++17, so it predates std::jthread and std::stop_token (see S003 and S016 for those).

## Key concepts
- **Deadlock as a wait cycle** - the book's picture is two children each holding half a toy. Two threads each hold one mutex and wait for the other's. Deadlock is not limited to locks: two threads that each join() the other also never finish. The unifying rule: do not wait for another thread if it might be waiting for you. (3.2.4-3.2.5, PDF pp. 74-81)
- **Fixed lock order is fragile** - a swap(a, b) that locks "first parameter, then second" deadlocks when two threads call it with swapped arguments on the same pair. The fix is to acquire both together with std::lock or, from C++17, std::scoped_lock, which also deduces its mutex types (CTAD). (3.2.4)
- **Four practical guidelines** - (1) do not take a second lock while holding one; (2) do not call user-supplied code (callbacks, generic T operations) while holding a lock; (3) if several locks are unavoidable and cannot be taken together, take them in the same global order; (4) consider a lock hierarchy, a mutex wrapper that checks at run time that locks are taken in decreasing hierarchy level. The hierarchy check is deterministic, unlike deadlocks that show up only under rare timing. (3.2.5)
- **Hand-over-hand locking** - traversing a list with a mutex per node needs a fixed direction; two threads walking in opposite directions can deadlock mid-list. (3.2.5)
- **Beyond locks** - do not wait on a thread while holding a lock it needs; join threads in the function that started them so waits form a hierarchy. (3.2.5)
- **unique_lock for flexibility** - same RAII guarantee as lock_guard plus deferred locking, early unlock and transfer of ownership; needed for condition variables. (3.2.6)
- **Interface races in containers** - a queue with separate empty()/front()/pop() is racy for several consumers, so the interface is redesigned with combined try_pop() and wait_and_pop(). (4.1.2, PDF pp. 99-103)
- **Condition variable queue** - the mutex and condition variable live inside the queue; push() notifies; waiters re-check the predicate because of spurious wake-ups; the mutex must be mutable so const empty() can lock. With several worker threads, notify_one wakes only one of them. (4.1)
- **Futures** - std::async returns a future for a background computation; the default launch policy lets the implementation choose to run it deferred (possibly never) or on a new thread; std::launch::async forces a thread. Arguments are copied or moved like std::thread's, so move-only callables work. packaged_task wraps a callable with a future and is the building block for pools; promise sets the value explicitly. A future object itself is not synchronized; shared_future allows several readers. (4.2, PDF pp. 105-112)

## Definitions
| Term | Definition |
|---|---|
| Deadlock | A cycle of threads each waiting for something another holds |
| Lock hierarchy | Numbering of mutexes; a thread may only lock a mutex with a lower number than any it holds |
| Spurious wake-up | wait() returning without a notification, so the predicate must be re-checked in a loop |
| packaged_task | Callable wrapper whose invocation makes an associated future ready |

## Worked examples (paraphrased)
1. Two-instance swap: show the swapped-argument deadlock, then repair with scoped_lock on both mutexes.
2. Threadsafe queue: start with std::queue plus a mutex, show the empty()/pop() race, merge into try_pop / wait_and_pop, add a condition variable.
3. Deferred async: launch with the default policy, never call get(), observe that the work may never run; repeat with std::launch::async.

## Common misconceptions / pitfalls
- Believing a global lock order is enough when the order depends on arguments (swap case).
- Holding a lock while calling a callback or virtual/generic code.
- Assuming std::async always creates a thread.
- Using a queue's empty() as a decision that stays valid after the call returns.

## Notable quotes
- none needed; the guideline wording is paraphrased above.

## Conflicts with other sources
none found. S013 CP.20-CP.22 and CP.42 give the same rules in short form; S016 lists the exact API.

## Usefulness for teaching
Best for D19, D20, D21 and the queue half of D23. Lecture-grade explanations, but code listings must be rewritten (do not copy). Pair with S016 for C++20 additions (scoped_lock use, jthread).
