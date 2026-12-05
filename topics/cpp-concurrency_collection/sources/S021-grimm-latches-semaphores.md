---
id: S021
title: "Modernes C++ - Latches in C++20; Semaphores in C++20"
authors: "Rainer Grimm"
type: web
location: "https://www.modernescpp.com/index.php/latches-in-c-20/ ; https://www.modernescpp.com/index.php/semaphores-in-c-20/"
published: "2021-01-18; 2021-01-14"
accessed: 2026-12-04
reliability: B
license: "Personal blog (all rights reserved, assumed); summarize, no code copying."
subtopics: ["D07 latch, barrier, counting_semaphore", "D05 Signalling alternatives to condition variables"]
---
## Overview
Worked examples of the C++20 coordination types by a well-known C++ trainer and author, written
when MSVC already supported them. Good scenario ideas for lessons.

## Key concepts
- **Latch**: single-use countdown; `count_down(upd = 1)` (UB if `upd` is negative or larger than the counter),
  `wait()`, `try_wait()` (never blocks), `arrive_and_wait(upd)` = `count_down` + `wait`.
- **Latch vs barrier**: latch for one task coordinated across threads; barrier is reusable for repeated tasks and
  can run a completion function. Neither adds capabilities beyond C++11 futures/threads/condition variables/locks,
  but they are easier to use and often faster (author says they often use lock-free mechanisms internally).
- **Semaphore**: counter set in the constructor; acquire decrements (blocks at 0), release increments; Dijkstra
  1965. `binary_semaphore` = `counting_semaphore<1>`. Not bound to a thread - acquire and release may happen on
  different threads. `max()`, three `try_acquire` variants.
- **Performance** (ping-pong with 1,000,000 ball changes, five runs): semaphores about 0.33 s on average, "nearly
  as fast as atomic flags"; ranking across the series: condition variables slowest, `atomic_flag` fastest,
  `std::atomic<bool>` in between (see S022 for the other numbers).

## Definitions
| Term | Definition |
|---|---|
| ping-pong benchmark | Two threads alternately signalling each other a fixed number of times |

## Worked examples
- Boss and six workers: workers count down `workDone`; boss waits, then counts down `goHome`; workers wait on
  `goHome` and leave. Variant without a boss: each worker `arrive_and_wait` on one latch.
- Prepare-work with a semaphore initialized to 0: sender prepares data and releases; receiver acquires, then uses it.
- Ping-pong with two semaphores, each thread releasing the other's.
- Output through a mutex-protected print helper so lines do not interleave.

## Common misconceptions / pitfalls
- `std::cout` from several threads interleaves characters/lines - synchronize output (or use `osyncstream`).
- A latch does not fix unsynchronized shared updates (the article's 100-thread account example is a data race).
- The ping-pong sample's two loops use different bounds (`<=` vs `<`) - check off-by-one when reusing.

## Notable quotes (≤ 2, attributed, with page/section)
- "Semaphores impressed me most because they are nearly as fast as atomic flags." (Semaphores in C++20, performance section)

## Conflicts with other sources
- None on semantics (matches S004). Benchmarks are single-machine MSVC numbers - teach the ranking, not the times.

## Usefulness for teaching
D07 examples and exercise ideas (boss/workers latch is deterministic if output is ordered by the latches).
