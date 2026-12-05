---
id: S028
title: "Multithreading Programming with C/C++ - Part 3 (course slides)"
authors: "unknown (SELA course material; author not named in the extracted text)"
type: book
location: "library/Multithreading Programming in C/Multithreading Programming in C Part 3.pdf - PDF pages 9-118 used (pages 2-8 are pthread barriers, out of scope)"
published: "unknown"
accessed: 2026-12-04
reliability: B
license: "Copyrighted, all rights reserved (per course proposal). SECONDARY source: coverage check only; cite PDF pages; never copy slide text or code; quotes ≤ 2 sentences."
subtopics: ["D02 std::thread", "D03 mutex/locks", "D05 condition_variable", "D06 Singleton/DCLP", "D07 semaphores (mention)", "D08 async/future/promise", "D11 Memory model", "D12 Atomics and memory order"]
---
## Overview
Slide deck (118 PDF pages) used here only to check that the open sources cover what a commercial
course covers, and to spot divergent claims. Nothing in lessons should rest on this source alone.

## Key concepts (topic map with PDF pages)
- pp. 9-17 C++ memory consistency model: compiler and CPU reorder; pre-C++11 had no threads in the standard; the
  shared-`switch` example (p. 14, same idea as CP.2 in S010).
- pp. 18-34 memory ordering and `<atomic>`: atomic operation as indivisible transaction (p. 19); mutex lock =
  acquire, unlock = release (p. 24); which types can be atomic (p. 34).
- pp. 35-55 memory orders: seq_cst (p. 37), acquire-release with consume and acq_rel (pp. 38-47), relaxed (p. 48),
  load-modify-store / CAS and lock-free list insert (pp. 50-54), seq_cst is the default and expensive (p. 55).
- pp. 56-69 thread-safe singleton: eager init (p. 60), locking (pp. 61-62), DCLP and why it breaks (pp. 63-67),
  C++11 fixes with fences/acquire-release (pp. 68-69).
- pp. 70-81 `std::thread`: callables, join/detach, argument passing by value/ref, returning values.
- pp. 82-88 `mutex`, `lock_guard`, `unique_lock` (UB to destroy a locked mutex, p. 84).
- p. 89 semaphores (C++20) - mention only. pp. 90-96 `condition_variable`.
- pp. 97-118 tasks: `async`, `future` (get once, wait_for/wait_until loops), `promise` (broken promise, p. 113),
  exceptions across threads (pp. 116-117), `async` vs `thread` (p. 118).

## Definitions
- None beyond the open sources.

## Worked examples
- (Not reproduced - copyrighted.) Topic list only: singleton/DCLP sequence, mutex print example, factorial via
  future, sum via promise, exception propagation.

## Common misconceptions / pitfalls
- See conflicts below - some slide statements are themselves misconceptions to avoid.

## Notable quotes (≤ 2, attributed, with page/section)
- None.

## Conflicts with other sources
- p. 29: says a value written to an atomic is "flushed and made visible" before the writer's further memory
  operations, mixed with a remark about reloading volatile fields (a Java-like model). Conflicts with S006: relaxed
  atomics give no such ordering. Teach S006.
- p. 37: seq_cst "does not allow any instruction reordering on each core" - overstated; S006/S011 define seq_cst as
  acquire/release plus a single total order of seq_cst operations.
- pp. 38, 43: consume presented as a normal acquire-release option - S006/S011: discouraged (C++17), deprecated
  and treated as acquire (C++26).
- p. 44: an acq_rel fence called a "full fence" (the slide itself notes StoreLoad may still reorder) - S007: only a
  seq_cst fence is the full fence.
- p. 102: `async` "potentially ... part of a thread pool" - true for MSVC (S012), not the standard model (S010 CP.61).
- p. 118: suggests `future::valid()` to detect completion - S005: `valid()` only reports a shared state; use
  `wait_for(0s) == future_status::ready`.

## Usefulness for teaching
Coverage check only: confirms D02, D03, D05, D06, D08, D11, D12 topics. Missing vs the course: jthread/stop_token,
scoped_lock, shared_mutex, latch/barrier details, atomic wait, atomic_ref, parallel algorithms, thread pools,
coroutines, senders.
