---
id: S005
title: "std::async, std::future, std::shared_future, std::promise, std::packaged_task (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/async ; .../future ; .../shared_future ; .../promise ; .../packaged_task"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D08 Tasks: async, future/shared_future, promise, packaged_task, exceptions across threads", "D10 Thread pools (packaged_task + futures)"]
---
## Overview
The `<future>` (C++11) reference pages: the shared-state model, launch policies, the blocking
destructor of `async` futures, one-shot promises, and wrapping callables as tasks.

## Key concepts
- **Shared state**: `async`, `packaged_task` and `promise` each create a shared state linked to a future; the
  provider stores a value or exception, the future reads it. Storing the value synchronizes-with the waiting
  call's return (promise page).
- **std::async launch policies**: `launch::async` - run as if on a new `std::thread`; `launch::deferred` -
  store decay-copies and run lazily on the **first non-timed wait** (`wait()`/`get()`) in the waiting thread;
  default `async | deferred` - implementation chooses. Timed waits do not start a deferred task. Exceptions from
  the callable are stored and rethrown by `get()`.
- **Blocking destructor**: if the future from `std::async` is not moved from or bound to a reference, its
  destructor blocks at the end of the full expression until the task completes - so discarding the returned
  future makes two consecutive `async` calls run one after another. Futures from other providers never block
  in their destructor.
- **std::future**: move-only, unique access; `get()` once (then `valid()` is false; a second `get()` is an
  error); `wait`, `wait_for`/`wait_until` (return `future_status::ready|timeout|deferred` - from the standard,
  not on this page); `share()` converts to `shared_future`.
- **std::shared_future**: copyable; many threads may wait on one shared state, safely if **each thread uses its
  own copy**; `get()` returns a const reference (per the standard).
- **std::promise**: push end, single use; `set_value`, `set_exception`, `*_at_thread_exit` variants; destroying
  an unsatisfied promise **abandons** the state, storing `future_error` with `broken_promise`.
  `promise<void>` works as a one-shot signal.
- **std::packaged_task<R(Args...)>**: wraps a callable; `get_future()`; calling the task stores the result or
  exception; move-only (per the standard); `reset()` allows re-running; `make_ready_at_thread_exit`.

## Definitions
| Term | Definition |
|---|---|
| shared state | Object holding the result/exception shared by a provider and its future(s) |
| deferred function | A task stored by `launch::deferred`, run by the first non-timed wait |
| broken promise | Error stored when a promise is destroyed before setting a result |

## Worked examples
- Recursive `parallel_sum` that splits the range and launches the right half with `launch::async`, sum of
  10,000 ones = 10000 (async page).
- Three futures from `packaged_task`, `async` and `promise` (+ `set_value_at_thread_exit`) printing "7 8 9"
  (future page).
- Exception thrown in a thread, captured with `set_exception(std::current_exception())`, rethrown by
  `f.get()`; output "Exception from the thread: Example" (future page).
- `accumulate` result sent through `promise<int>` ("result=21"); `promise<void>` used as a barrier (promise page).
- `shared_future<void>` start signal releasing two `async` tasks at once (shared_future page).

## Common misconceptions / pitfalls
- `std::async(...)` without keeping the future "fires and forgets" - it blocks at the end of the statement.
- The default policy guarantees concurrency - it may run deferred (lazily, in the caller's thread).
- `wait_for` in a loop on a deferred future returns `deferred` forever; the task never runs.
- Calling `get()` twice; sharing one `shared_future` object between threads instead of copies.
- `valid()` tells whether the result is ready - it only says whether there is a shared state (see conflict).

## Notable quotes (≤ 2, attributed, with page/section)
- "If the std::future obtained from std::async is not moved from or bound to a reference, the destructor of the std::future will block at the end of the full expression until the asynchronous operation completes" (async page, Notes).

## Conflicts with other sources
- S028 (SELA Part 3 p. 118) suggests querying `std::future::valid()` to know whether an async job is done;
  per this source `valid()` only checks for a shared state. Teach `wait_for(0s) == future_status::ready`.
- S012 (MS Learn): MSVC runs `launch::async` work on the Windows thread pool, so thread-locals may survive
  between tasks; cppreference describes the standard "as if new thread" rule. Teach both, flag as MSVC-specific.
- S010 CP.61 says `std::async` "doesn't use a thread pool"; true of the standard model but not of MSVC (S012).

## Usefulness for teaching
Primary for D08; `packaged_task` + future is the building block for the D10 pool. Deterministic outputs
(get() values, exception messages) suit auto-graded tasks.
