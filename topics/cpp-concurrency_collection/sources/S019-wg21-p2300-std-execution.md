---
id: S019
title: "P2300R10 - std::execution"
authors: "Michal Dominiak, Georgy Evtushenko, Lewis Baker, Lucian Radu Teodorescu, Lee Howes, Kirk Shoop, Michael Garland, Eric Niebler, Bryce Adelstein Lelbach"
type: paper
location: "https://wg21.link/p2300 -> https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2024/p2300r10.html (first ~100,000 of 430,000 characters read: motivation, design overview, examples)"
published: "2024-06-28"
accessed: 2026-12-04
reliability: A
license: "WG21 paper, freely available; summarize."
subtopics: ["D15 Senders/receivers (C++26 overview)", "D08 Limits of async/future (motivation)"]
---
## Overview
The design paper for the sender/receiver framework that became C++26 `std::execution` (S009 shows
the adopted library). Read for motivation and vocabulary only.

## Key concepts
- **Motivation**: a standard model for asynchronous and parallel execution, building on P0443, addressing the
  limits of `std::async`/`std::future` and of the synchronous C++17 parallel algorithms.
- **Vocabulary**: *scheduler* (lightweight handle to an execution resource), *sender* (describes work; completes
  with value, error or stopped), *receiver* (handles those signals), *operation state* (`connect(sender,
  receiver)`; work begins on `start`).
- **Algorithms**: factories `just`, `schedule`; adaptors `then`, `let_value` (keeps the sent value alive until
  the returned sender completes), `starts_on`, `continues_on`, `bulk`, `when_all`; consumer
  `this_thread::sync_wait` (blocks, returns the value or throws).
- **Structured concurrency**: nested operation states compose statically, avoiding reference counting and heap
  allocation; cleanup on all paths is straightforward. R10 removed `ensure_started`, `start_detached`,
  `execute` in favour of async scopes (P3149).
- **Cancellation** via stop tokens, distinct from errors ("Support cancellation, which is not an error").
- **Hello world**: get a scheduler from a thread pool, `schedule | then | then`, `sync_wait`.

## Definitions
| Term | Definition |
|---|---|
| structured concurrency | Async work whose lifetime is nested inside the scope that started it |
| completion channels | value / error / stopped signals a sender may send |

## Worked examples
- Hello-world pipeline (described above); asynchronous inclusive scan using `bulk` and `continues_on`.

## Common misconceptions / pitfalls
- "Senders start running when created" - they are lazy until connected and started.
- "Cancellation is an exception" - it is a separate `stopped` channel.

## Notable quotes (≤ 2, attributed, with page/section)
- "Support cancellation, which is not an error." (design goals)

## Conflicts with other sources
- None. Adoption status for C++26 is not stated in the part read; S009 (cppreference) lists the library as C++26
  with `__cpp_lib_senders` 202406L.

## Usefulness for teaching
D15 overview only (concepts/MCQ). Not runnable on the course's MSVC (S013, proposal).
