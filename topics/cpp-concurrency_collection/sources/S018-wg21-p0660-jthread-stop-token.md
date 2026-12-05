---
id: S018
title: "P0660R10 - Stop Token and Joining Thread, Rev 10"
authors: "Nicolai Josuttis, Lewis Baker, Billy O'Neal, Herb Sutter, Anthony Williams"
type: paper
location: "https://wg21.link/p0660r10 -> https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p0660r10.pdf (pp. 1-4 read: change history, purpose, basic examples, design discussion)"
published: "2019-07-19"
accessed: 2026-12-04
reliability: A
license: "WG21 paper, freely available; summarize, short quotes."
subtopics: ["D02 jthread and stop_token (rationale)", "D05 interruptible condition-variable waits", "D10 Clean shutdown of workers", "D15 Cancellation (capstone)"]
---
## Overview
The adopted C++20 proposal for `std::jthread` and the `stop_token` family. Explains why a
joining, cooperatively stoppable thread was added rather than changing `std::thread`.

## Key concepts
- **Purpose**: "a cooperatively interruptible joining thread", implementable on top of the existing library
  without OS support (reference implementation github.com/josuttis/jthread).
- **Auto-join**: at end of life a jthread requests stop (if joinable) and joins. Even without using the token,
  the automatic `join()` replaces the `try { ... } catch (...) { t.join(); throw; } t.join();` boilerplate a
  `std::thread` needs to be exception-safe.
- **stop_source / stop_token / stop_callback**: split producer/consumer roles (adopted from P1287 in R7);
  `request_stop()` returns whether the state changed (R10); a `stop_callback` registered after a stop request runs
  immediately in the registering thread; `nostopstate` makes a source without shared state.
- **Callable signature**: jthread calls the callable with a `stop_token` as extra first argument if it accepts
  one, otherwise with the given arguments only (R5).
- **Interruptible CV waits**: `condition_variable_any` gained wait overloads taking a `stop_token` (predicate
  forms only; R4 removed predicate-less ones); R6 chose `condition_variable_any` instead of `condition_variable`
  to avoid races/deadlocks. The destructor's stop request therefore unblocks such a wait.
- **Naming**: "interrupt" was rejected because interrupts reset; a stop request is permanent. "cancel" was
  rejected to avoid confusion with `pthread_cancel`, which cancels at arbitrary points; "request" signals the
  cooperative, asynchronous nature. Exceptions (`std::interrupted`, `throw_if_interrupted`) were removed in R5.

## Definitions
| Term | Definition |
|---|---|
| cooperative cancellation | The worker checks a token at safe points and exits by itself |
| stop_callback | RAII registration of a callable run when a stop is requested |

## Worked examples
- `testJThreadWithToken`: lambda loops `while (!stoken.stop_requested())`; destructor ends it.
- `testInterruptibleCVWait`: `readyCV.wait_until(lg, pred, st)` ends on stop request.
- `stop_source ssrc; stop_token stok{ssrc.get_token()}; stop_callback scb1{stok, cb1}; ssrc.request_stop();`
  -> callback ran; a second callback registered afterwards runs immediately.

## Common misconceptions / pitfalls
- "request_stop interrupts a blocking call" - only waits designed for it (cv_any with token) or code that polls.
- "A stop can be reset" - stop requests are permanent for that stop state.

## Notable quotes (≤ 2, attributed, with page/section)
- "This is the proposed wording for a cooperatively interruptible joining thread." (Purpose, p. 2)

## Conflicts with other sources
- None. Matches S001 and S011 [thread.jthread.class].

## Usefulness for teaching
Rationale and history for D02; design pattern for D10 pool shutdown and the D15 capstone cancellation.
MSVC: VS 2019 16.9 (S013).
