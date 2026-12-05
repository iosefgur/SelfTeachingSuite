---
id: S031
title: "P0260R7 C++ Concurrent Queues"
authors: "Lawrence Crowl, Chris Mysen, Detlef Vollmann, Gor Nishanov (WG21)"
type: paper
location: "https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2023/p0260r7.html"
published: "2023-06-15 (R7)"
accessed: 2026-12-04
reliability: A
license: "WG21 paper, freely published on open-std.org; summarize and cite, short quotes only."
subtopics: ["ST14 Thread-safe data structures (value-based interface)", "ST08 Bounded blocking queue (capacity, close)", "ST25 Capstone pipeline (close/drain)"]
---
## Overview
The long-running WG21 proposal for standard concurrent queues (audience LEWG/SG1). It defines a queue concept
for bounded and unbounded, blocking and non-blocking queues, a concrete bounded `buffer_queue`, and the
`close()` protocol. It is a proposal (aimed at a Concurrency TS), **not** part of C++20/23/26 and not on MSVC.

## Key concepts
- **Value-based interface** (Conceptual Interface, Basic Operations): the paper replaces the reference-returning
  `front()` + `pop()` of `std::queue`/`std::deque` with operations that return the element by value, because a
  reference into the container cannot be kept consistent with concurrent operations - the interface-race
  argument at the API level.
- **Operations**: `push(x)` / `try_push(x, ec)`; `pop()` returning `T` / `pop(ec)` returning `optional<T>`;
  `try_pop(ec)` never waits; async variants return senders (P2300 vocabulary). Errors through `conqueue_errc`
  (`success`, `empty`, `full`, `closed`) and `conqueue_error` (derived from `std::system_error`).
- **close()**: `close() noexcept` and `is_closed()`. After close, pushes fail (error code or exception); elements
  already queued can still be popped; once the queue is closed **and** empty, pops report `closed`. This is the
  standard-proposal form of "close, then drain" shutdown.
- **Bounded vs unbounded**: the concept covers both; the concrete `buffer_queue` is bounded (constructor takes the
  maximum number of elements, `capacity()`), and allocates only in its constructor. A full bounded queue makes
  `push` wait and `try_push` report `full`.
- **Status**: concrete queue split out to P1958, error-reporting alternatives to P2921; reference implementation
  GorNishanov/conqueue on GitHub. The paper's "historic contents" section is outdated; the design section is
  authoritative.

## Definitions
| Term | Definition |
|---|---|
| closed queue | A queue that rejects new pushes but still delivers queued elements, then reports `closed` |
| bounded queue | A queue with a fixed capacity; producers wait (or fail with `full`) when it is full |
| value-based operation | `pop` returns the element itself rather than a reference into the container |

## Worked examples
- None reproduced; the interface table is summarised above. The course builds its own bounded queue with
  `close()` following these semantics (L05, L15).

## Common misconceptions / pitfalls
- "`std::concurrent_queue` / `buffer_queue` exists in C++20" - it is a proposal only.
- "close() discards queued items" - in P0260 queued elements can still be popped after close.
- "A reference-returning `front()` is fine if each call locks" - the paper's reason for value-based operations.

## Notable quotes (≤ 2, attributed, with page/section)
- "shift to value-based operations, rather than reference-based operations" (Conceptual Interface, Basic Operations).

## Conflicts with other sources
- None. Consistent with S030 (combined operations) and S023 (topAndPop). Uses exceptions/error codes rather
  than S030's bool `try_pop`; the course tests the reasoning, not a specific API spelling.

## Usefulness for teaching
Authoritative (A) second source for ST14's interface-race fix and for ST08/ST25's close-and-drain shutdown
semantics. Advanced; concept-level only (not compilable on MSVC).
