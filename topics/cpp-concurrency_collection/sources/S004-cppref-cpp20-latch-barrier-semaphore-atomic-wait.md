---
id: S004
title: "std::latch, std::barrier, std::counting_semaphore / binary_semaphore, std::atomic<T>::wait / notify (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/latch ; https://en.cppreference.com/w/cpp/thread/barrier ; https://en.cppreference.com/w/cpp/thread/counting_semaphore ; https://en.cppreference.com/w/cpp/atomic/atomic/wait"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D07 C++20 coordination: latch, barrier, counting_semaphore, atomic wait/notify", "D05 condition_variable (alternatives for signalling)"]
---
## Overview
Reference for the C++20 synchronization library (P1135): single-use latches, phase-based
barriers, counting/binary semaphores, and blocking waits on atomics.

## Key concepts
- **std::latch** (`<latch>`, `__cpp_lib_latch` 201907L): downward counter of type `ptrdiff_t` set at
  construction; cannot be increased or reset (single use). Members: `count_down(n=1)` (non-blocking),
  `wait()`, `try_wait()`, `arrive_and_wait(n=1)`, static `max()`. Concurrent member calls (except destructor)
  do not race.
- **std::barrier** (`<barrier>`, `__cpp_lib_barrier` 201907L; 202302L after P2588R3 relaxed completion
  guarantees, applied as a DR to C++20): reusable; each *phase* ends when the expected count reaches zero, then
  the **completion function** runs once (on one of the participating threads), waiting threads are released,
  and the count resets (minus `arrive_and_drop` calls). The completion function must be nothrow-invocable
  (`noexcept`). Members: `arrive()` (returns an `arrival_token`), `wait(token)`, `arrive_and_wait()`,
  `arrive_and_drop()`, `max()`. The end of the completion step strongly happens-before the return of the
  calls it unblocks.
- **std::counting_semaphore<LeastMaxValue>** / **binary_semaphore** = `counting_semaphore<1>` (`<semaphore>`,
  `__cpp_lib_semaphore` 201907L): internal counter; `release(n)` increments and wakes waiters; `acquire()`
  decrements, blocking at zero; `try_acquire()` (may fail spuriously), `try_acquire_for/until`.
  `LeastMaxValue` is a minimum guarantee, not the actual maximum. **No ownership**: any thread may release.
  Often used for signalling (initial count 0) and "can offer better performance" than a condition variable;
  a `release()` is remembered even if nobody waits yet.
- **atomic<T>::wait(old, order)** (C++20): behaves as if it repeatedly compares the value representation of
  `load(order)` with `old`; if equal, blocks until `notify_one()`/`notify_all()` or a spurious unblock; returns
  only after the value has changed. Comparison is bitwise (padding ignored). **ABA caveat**: if the value
  changes and changes back before the waiter checks, the waiter may not unblock. Order must be relaxed,
  consume, acquire or seq_cst. Usually more efficient than polling or pure spinning.

## Definitions
| Term | Definition |
|---|---|
| phase | One round of a barrier from reset to completion |
| completion step | Running the barrier's completion function, then releasing the waiters |
| arrival_token | Value returned by `barrier::arrive()` to pass to `wait()` later |

## Worked examples
- Latch: three jobs; `work_done(3)` lets main wait until all count down; `start_clean_up(1)` gates the cleanup
  phase until main counts it down. Deterministic output lists "worked" then "cleaned" for each job.
- Barrier: three workers each call `arrive_and_wait()` twice; a `noexcept` completion lambda prints
  "... done" between phases. Lines within a phase may interleave in any order.
- Binary semaphores ping: main releases `smphSignalMainToThread`, worker acquires, sleeps, releases
  `smphSignalThreadToMain`; fixed four-line output.
- 16 `std::async` tasks; the last one to finish sets `all_tasks_completed = true` and `notify_one()`; main
  `wait(false)`; prints "Tasks completed = 16".

## Common misconceptions / pitfalls
- Reusing a latch for a second round - it is single-use; use a barrier.
- A completion function that may throw - must be `noexcept`.
- Treating a semaphore as a mutex with ownership - any thread can release; no owner checks.
- Expecting `atomic::wait` to catch every change - an A->B->A change can be missed.
- `LeastMaxValue` is not the maximum count.

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded (exact wording not verified; facts above are paraphrased).

## Conflicts with other sources
- None on facts. S021 (Grimm) gives the same latch/barrier distinction; S028 (SELA p. 89) only mentions
  semaphores.

## Usefulness for teaching
Primary for D07. The latch and semaphore examples give deterministic output, ideal for auto-graded code
tasks. MSVC: whole P1135R6 library since VS 2019 16.9 under `/std:c++20` (S013).
