---
id: S009
title: "Coroutines (C++20); Execution control library - senders/receivers (C++26) (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/coroutines ; https://en.cppreference.com/w/cpp/execution"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D14 Coroutines vs. threads (overview)", "D15 Senders/receivers (C++26 overview)"]
---
## Overview
Overview-level material for the two "concepts only" topics: what a C++20 coroutine is and how it
relates to threads, and the C++26 `std::execution` sender/receiver framework.

## Key concepts
- **Coroutine**: a function containing `co_await`, `co_yield` or `co_return`; **stackless** - suspension
  returns to the caller and resumable state lives in a *coroutine state* allocated with `operator new` (the
  allocation may be elided when the lifetime is nested in the caller). The *promise type* comes from
  `std::coroutine_traits`; `std::coroutine_handle` is a non-owning handle to resume/destroy.
- Library support: no general task type in C++20; `std::generator` in C++23; `std::execution::task` in C++26.
- **Coroutines and threads**: a coroutine is fully suspended before `await_suspend()` runs, so its handle may
  be handed to another thread and resumed there even before `await_suspend` returns; after publishing the
  handle, `await_suspend` must not touch `*this`. Publishing/resuming a handle across threads needs
  release/acquire synchronization. Example: `await_suspend` starts a `std::jthread` that calls `h.resume()`.
- **Dangling parameters**: by-value parameters are copied into the coroutine state; by-reference parameters
  (and lambda captures of coroutine lambdas) can dangle after the first suspension (AddressSanitizer reports
  the use-after-free) - matches Core Guidelines CP.51/CP.53 (S010).
- **Execution control library** (C++26, `<execution>`, `std::execution`): *sender* = description of async work;
  *receiver* = callback with three channels (value, error, stopped); *operation state* = result of
  `connect(sender, receiver)`, work starts only at `start()`; *scheduler* = handle to an execution resource.
  Factories `schedule`, `just`, `just_error`, `just_stopped`; adaptors `then`, `let_value`, `starts_on`,
  `continues_on`, `on`, `when_all`, `bulk`, `upon_error`, ...; consumers `this_thread::sync_wait`, `spawn`;
  `run_loop`, `parallel_scheduler`, `counting_scope`, `task`. Adaptors chain with `operator|`.
  Feature macros `__cpp_lib_senders` 202406L/202506L, `__cpp_lib_task` 202506L.
- The page's example drives a `run_loop` on a `jthread` (stopped via `stop_callback`) and runs
  `just("hello world") | then(puts)` on it with `sync_wait`; it links to the `stdexec` reference
  implementation because online compilers may lack the library.

## Definitions
| Term | Definition |
|---|---|
| stackless coroutine | Coroutine whose suspended state is stored in a heap frame, not on its own stack |
| sender | Lazy description of asynchronous work that completes with value, error or stopped |
| scheduler | Lightweight handle that produces senders completing on an execution resource |

## Worked examples
- `bad1`: coroutine member called on a temporary `S{0}` - the temporary dies before `resume()` (use-after-free);
  `good`: pass `int` by value into a coroutine lambda.
- Sender pipeline on a `run_loop` (see above).

## Common misconceptions / pitfalls
- "Coroutines are threads" - they are suspendable functions; they run on whatever thread resumes them.
- Holding a mutex across `co_await` (S010 CP.52).
- Expecting `std::execution` senders in MSVC `/std:c++20` - C++26 library; not available on the course
  toolchain (proposal; also absent from S013's conformance table - UNVERIFIED for future MSVC releases).
- Confusing C++17 `std::execution::par` (policies) with C++26 `std::execution` senders - same namespace, different features.

## Notable quotes (≤ 2, attributed, with page/section)
- "Work is not enqueued for execution until execution::start is called on an operation state." (execution page)

## Conflicts with other sources
- None. S019 (P2300R10) is the design paper; this page reflects the adopted C++26 names (`starts_on`,
  `continues_on`).

## Usefulness for teaching
Overview only (D14 coroutines section, D15 senders/receivers). Concept/MCQ questions; no runnable code on MSVC
for senders.
