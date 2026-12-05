---
id: S025
title: "A C++17 Thread Pool for High-Performance Scientific Computing"
authors: "Barak Shoshany"
type: paper
location: "https://arxiv.org/abs/2105.00613 (abstract, v5 2025-12-24); full text read from https://arxiv.org/html/2105.00613v4 (v4, 2023-12-27), sections 1-7 (first ~100,000 of 140,000 characters)"
published: "v1 2021-05-03 ... v5 2025-12-24; journal version SoftwareX 26 (2024) 101687, doi:10.1016/j.softx.2024.101687"
accessed: 2026-12-04
reliability: B
license: "CC BY 4.0 (arXiv record)."
subtopics: ["D10 Thread pools: work queue, futures for results, waiting, shutdown", "D14 Performance (thread count, oversubscription)", "D08 Exceptions through futures"]
---
## Overview
Peer-reviewed description of a widely used single-header C++17 thread pool (BS::thread_pool).
Not standard C++, but the clearest open source for pool design decisions and pitfalls.

## Key concepts
- **Why a pool** (§1.1-2.2): creating a `std::thread` per task has significant overhead; more threads than the
  hardware can run slows things down (oversubscription). Create a fixed set of threads once and reuse them;
  default thread count = `std::thread::hardware_concurrency()`.
- **Queue** (§3.1, 7.1): submitted tasks go to a FIFO queue (optionally prioritized); each free worker takes the next.
- **Futures** (§3.1-3.2): `submit_task()` takes a no-argument callable and returns `std::future<T>` of its
  result; pass arguments by capturing them in a lambda. `detach_task()` returns no future (caller must synchronize).
- **Waiting** (§3.3-4.6): futures' `wait/get/wait_for/wait_until`; pool-wide `wait()` for all tasks; a
  `multi_future` for groups.
- **Exceptions** (§6.3): task exceptions are forwarded to the future and rethrown by `get()` (not by `wait()`).
- **Loops** (§4.1-4.5): `submit_loop`/`submit_blocks` split `[start, end)` into blocks (sizes differ by at most
  one) and return partial results; blocks run in any order - loop bodies must not depend on order.
- **Shutdown** (§5.1, 7.1): the destructor waits for remaining tasks; if destroyed while paused, queued tasks never
  run; `purge()` discards queued tasks.
- **Pitfall - wait deadlock** (§7.2): a task that calls `wait()` on its own pool waits for itself and hangs; an
  optional check makes it throw instead.

## Definitions
| Term | Definition |
|---|---|
| oversubscription | More runnable threads than hardware threads |
| detached task | Task submitted without a future |

## Worked examples
- Parallel sum by blocks: submit blocks returning partial sums, then add the futures' results.

## Common misconceptions / pitfalls
- More threads = more speed (oversubscription).
- A task waiting on the pool it runs in (self-deadlock).
- Assuming block execution order.

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- None. Consistent with S010 CP.41 (fixed worker pool) and S005 (futures carry exceptions).
- Internals (mutex + condition variable queue) are not described in the part read - lesson authors should build
  the D10 pool from S003 + S005 + S018 rather than this library's internals.

## Usefulness for teaching
D10 design and pitfalls; D14 thread-count guidance. The deterministic "sum by blocks" pattern suits an
auto-graded task.
