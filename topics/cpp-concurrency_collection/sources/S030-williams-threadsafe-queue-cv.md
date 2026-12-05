---
id: S030
title: "Implementing a Thread-Safe Queue using Condition Variables (Updated)"
authors: "Anthony Williams (Just Software Solutions Ltd)"
type: web
location: "https://www.justsoftwaresolutions.co.uk/threading/implementing-a-thread-safe-queue-using-condition-variables.html"
published: "2008-09-16 (updated post)"
accessed: 2026-12-04
reliability: B
license: "Copyright © 2005-2026 Just Software Solutions Ltd, all rights reserved (page footer); no separate licence for the code. Summarize only; no code copied."
subtopics: ["ST14 Thread-safe data structures (interface races, combined operations)", "ST08 Bounded blocking queue (cv-based queue protocol)", "ST07 condition_variable protocol"]
---
## Overview
A short, free article by the author of *C++ Concurrency in Action* (and the Boost.Thread / std::thread
implementer) that turns a `std::queue` into a queue usable by several threads. It shows why wrapping each
member function in a mutex is not enough and how combined operations plus a condition variable fix it.
Written with Boost.Thread in 2008; the reasoning maps one-to-one onto `std::mutex` and
`std::condition_variable`.

## Key concepts
- **Interface race** (section "Basic Thread Safety with a Mutex"): a queue whose `empty()`, `front()` and
  `pop()` each lock a mutex is still racy as soon as there is more than one consumer: between one consumer's
  `empty()` check and its `front()`/`pop()`, another consumer can remove the element. With a single consumer the
  separate calls are harmless.
- **Combined operation `try_pop`**: checks, reads and removes under one lock and returns `false` when the queue
  is empty. The article notes that a stand-alone `empty()` result is only a snapshot that may be stale by the time
  the caller acts on it.
- **Combined blocking operation `wait_and_pop`**: waits on a condition variable while the queue is empty, then
  reads and pops under the same lock, so consumers sleep instead of polling and several consumers are safe.
- **Waiting in a loop**: the wait sits in a `while (queue empty)` loop because of spurious wake-ups (same rule as
  S003's predicate wait).
- **Notify on every push** (the "Updated" part): the first version notified only when the queue went from empty to
  non-empty; that can leave items unconsumed when several consumers wait, so the corrected version notifies on
  every `push`.
- **Unlock before notify**: `push` releases the mutex before `notify_one()`, so the woken consumer does not wake up
  only to block on the still-held mutex (an efficiency choice; S003 allows notifying with or without the lock).
- **Exception safety**: `wait_and_pop` copies the front element into a caller-supplied reference *before*
  popping, so if the copy throws the element stays in the queue instead of being lost. Notifying after the push
  means no waiter is woken if the push throws. Cost of the reference interface: the element type must be
  default-constructible; an optional-style return is the suggested alternative.

## Definitions
| Term | Definition |
|---|---|
| interface race | A race between separate, individually locked calls that together form one logical operation |
| `try_pop` | Non-blocking combined check-read-remove that reports "empty" instead of waiting |
| `wait_and_pop` | Blocking combined operation that waits (cv) until an element is available, then removes it |

## Worked examples
- `concurrent_queue<Data>` with `push`, `empty`, `try_pop`, `wait_and_pop` (Boost.Thread, paraphrased - not
  copied). The course re-implements the idea in original C++20 code (L05, L09).

## Common misconceptions / pitfalls
- "Every member function takes the lock, so the class is thread-safe" - not when callers must combine calls.
- "`empty()` returned false, so my `pop()` will succeed" - only with one consumer.
- "Notify only when the queue becomes non-empty" - can strand items with several consumers (the author's own
  correction).
- "Pop by value is fine" - copying out after removal can lose the element if the copy throws.

## Notable quotes (≤ 2, attributed, with page/section)
- "This design is subject to race conditions between calls to empty, front and pop" (section *Basic Thread Safety with a Mutex*).
- "the value that it returns is transitory" - about `empty()` (section on `try_pop`).

## Conflicts with other sources
- None. Agrees with S023 (combine top and pop), S010 CP.42 (`Sync_queue::get` waits on a condition) and S003
  (predicate waits). Notify-outside-the-lock is an efficiency choice that S003 explicitly permits.

## Usefulness for teaching
Second open source for the ST14 interface-race argument (RR-001/RR-002) and the cv-based queue of ST08.
Intermediate level; code is pre-C++11 Boost, so lessons use original std code. Does not cover a capacity
limit (bounded queue) or `close()` - see S031.
