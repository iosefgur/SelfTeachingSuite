---
id: S022
title: "Modernes C++ - Synchronization with Atomics in C++20; Performance Comparison of Condition Variables and Atomics in C++20"
authors: "Rainer Grimm"
type: web
location: "https://www.modernescpp.com/index.php/synchronization-with-atomics-in-c-20/ ; https://www.modernescpp.com/?p=6061"
published: "2020-12-12; 2020-12-19"
accessed: 2026-12-04
reliability: B
license: "Personal blog (all rights reserved, assumed); summarize."
subtopics: ["D05 condition_variable: lost and spurious wakeups", "D07 atomic wait/notify, atomic_flag", "D08 promise/future as one-shot signal", "D14 Performance (measured comparison)"]
---
## Overview
Compares the ways one thread can signal another - condition variable with predicate,
promise/future, C++20 `atomic_flag`/`atomic<bool>` wait/notify - and measures them on MSVC.

## Key concepts
- **Condition variable**: receiver checks a predicate under the lock, which protects against spurious and lost
  wakeups; without a predicate a notification sent before the receiver waits is lost and the program can hang.
  Reusable, needs a mutex.
- **promise/future**: set the value / wait on the future; no locks or predicates, cannot suffer spurious or lost
  wakeups, but **one-shot** only.
- **atomic_flag (C++20)**: `test`, `wait(old)`, `notify_one/all` added in C++20; `wait` blocks until the value
  differs from the argument, so the argument acts as the predicate; reusable, no mutex.
- **Benchmark** (ping-pong, 1,000,000 ball changes, five runs, MSVC `/Ox`): condition variables 0.52 s; two
  `atomic_flag`s 0.32 s; one `atomic_flag` 0.31 s; `atomic<bool>` 0.38 s (reported lock-free on Windows).

## Definitions
| Term | Definition |
|---|---|
| lost wakeup | Notification delivered before the receiver waits, and therefore missed |
| one-shot channel | A synchronization object usable exactly once (promise/future) |

## Worked examples
- Sender/receiver: sender prepares a vector, signals; receiver completes the vector - implemented three ways
  (cv, promise/future, atomic_flag).

## Common misconceptions / pitfalls
- Reusing a promise/future pair for repeated signals.
- Waiting on a condition variable without a predicate.

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- None on semantics. Timing numbers are machine-specific (do not test numbers; test the ranking at most, labelled
  as "in this benchmark").

## Usefulness for teaching
D05/D07 comparison table and D14 performance discussion; good basis for an auto-graded ping-pong task with a
fixed number of rounds (deterministic output).
