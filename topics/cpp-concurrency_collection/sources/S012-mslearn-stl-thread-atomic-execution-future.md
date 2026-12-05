---
id: S012
title: "Microsoft Learn - C++ Standard Library reference: <thread>, <atomic>, <execution>, <future> functions (async)"
authors: "Microsoft (C++ docs team)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/standard-library/thread ; https://learn.microsoft.com/en-us/cpp/standard-library/atomic ; https://learn.microsoft.com/en-us/cpp/standard-library/execution ; https://learn.microsoft.com/en-us/cpp/standard-library/future-functions  (view=msvc-180)"
published: "<thread> updated 2021-12-07; <atomic> 2022-02-01; <execution> 2024-09-13; <future> functions 2025-05-30"
accessed: 2026-12-04
reliability: A
license: "Microsoft Learn docs (CC BY 4.0 for documentation per MicrosoftDocs repos - UNVERIFIED for these pages); summarize and cite."
subtopics: ["D02 std::thread on MSVC", "D08 async on MSVC (Windows thread pool)", "D10 Thread pools", "D12 Atomics (lock-free macros, atomic_flag)", "D14 Parallel algorithms on MSVC"]
---
## Overview
Implementation notes for the compiler the course actually runs (MSVC, Visual Studio 18.x,
`msvc-180` docs view). Mostly reference tables; the valuable parts are the "Microsoft specific"
remarks.

## Key concepts
- **<thread>**: blocked under `/clr`; defines `__STDCPP_THREADS__` as nonzero; lists `thread`,
  `this_thread::get_id/sleep_for/sleep_until/yield`. (The header page predates jthread and does not list it;
  jthread support comes from S013.)
- **<atomic>**: blocked under `/clr:pure`. An atomic operation is indivisible and orders other accesses per its
  `memory_order`, which also restrains compiler optimizations. Some types may need locks; a type is lock-free if
  no operation on it uses locks. `atomic_flag` operations are always lock-free. `ATOMIC_*_LOCK_FREE` macros: 0 not
  lock-free, 1 maybe (check at run time), 2 lock-free. Functions without `_explicit` use `memory_order_seq_cst`.
- **<execution> (Microsoft specific)**: `par`/`par_unseq` run on the **Windows thread pool**, with an unspecified
  number of threads and data chunks; the concurrency limit is 500 threads (pool default). Before Windows 11 /
  Server 2022 a process was limited to one processor group (max 64 logical processors). The header synopsis on
  the page lists only `seq`, `par`, `par_unseq` (`unseq` is listed in the conformance table, S013).
- **std::async (Microsoft specific)**: the standard says `launch::async` runs "as if" on a new thread; MSVC
  "doesn't conform strictly": it takes threads from the Windows ThreadPool, which may give a recycled thread, so
  `launch::async` is effectively `async|deferred` (page wording) and **thread-local variables are not guaranteed
  to be destroyed** when the task completes - avoid `thread_local` with `async`. Destructor of the (last) future
  attached to an `async` task blocks if the task has not completed.

## Definitions
| Term | Definition |
|---|---|
| Windows thread pool | OS-managed pool of worker threads used by MSVC for `async` and parallel algorithms |
| processor group | Windows grouping of up to 64 logical processors |

## Worked examples
- None beyond reference tables.

## Common misconceptions / pitfalls
- Using `thread_local` state inside `std::async` tasks on MSVC and expecting a fresh copy per task.
- Expecting more than 64 parallel threads on older Windows.

## Notable quotes (≤ 2, attributed, with page/section)
- "However, the Microsoft implementation currently doesn't conform strictly to this behavior." (<future> functions, async Remarks)

## Conflicts with other sources
- S010 CP.61 ("`std::async` doesn't use a thread pool") vs this page (MSVC uses the Windows ThreadPool).
- S005: standard "as if new thread" semantics vs MSVC recycled threads (thread-local lifetime differs).
- S028 (SELA Part 3 p. 102) says async may use a pool - correct for MSVC, implementation-specific in general.

## Usefulness for teaching
Toolchain notes for D02, D08, D10, D14; essential context for any lesson whose program output could depend
on thread identity or thread-locals.
