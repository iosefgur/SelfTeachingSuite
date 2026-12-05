---
id: S003
title: "std::condition_variable (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/condition_variable"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D05 condition_variable: predicate, spurious/lost wakeups, bounded queue"]
---
## Overview
The canonical description of the condition-variable protocol: what the modifying thread and the
waiting thread must do, why the predicate is needed, and how `condition_variable` differs from
`condition_variable_any`.

## Key concepts
- **Modifying thread**: (1) acquire the mutex (typically `lock_guard`); (2) modify the shared variable while
  holding it; (3) `notify_one`/`notify_all` - this may be done after releasing the lock.
- **Atomic flag still needs the mutex**: even if the shared variable is atomic, it must be modified while
  owning the mutex to publish the change correctly to the waiter. (Mechanism, our wording: otherwise the
  update+notify can fall between the waiter's predicate check and its blocking - a lost wakeup.)
- **Waiting thread**: hold a `std::unique_lock<std::mutex>` on the same mutex; either check the condition and
  call `wait`/`wait_for`/`wait_until` in a loop, or use the predicate overload. `wait` atomically releases the
  mutex and suspends; on return the mutex is re-acquired.
- **Spurious wakeups**: a wait may return without a notification, so the condition must be re-checked;
  `cv.wait(lk, pred)` is equivalent to `while (!pred()) cv.wait(lk);`.
- **Lock type**: `condition_variable` works only with `unique_lock<std::mutex>` (efficiency on some platforms);
  `condition_variable_any` works with any BasicLockable (e.g. `shared_lock`) and supports `stop_token` waits (S001).
- Notify functions may be called concurrently with waits; the class is not copyable or movable.

## Definitions
| Term | Definition |
|---|---|
| spurious wakeup | Return from `wait` with no matching notification |
| lost wakeup | A notification sent before the waiter blocks, so the waiter sleeps although the condition holds (term from S010 CP.42 / S022) |
| predicate wait | `wait(lk, pred)` overload that loops until `pred()` is true |

## Worked examples
- Worker waits for `ready`, appends to `data`, sets `processed`, unlocks, then `notify_one`; main sets
  `ready` under `lock_guard`, notifies, then waits for `processed`. Deterministic three-line output.
  (Same example adapted in the prerequisite lesson L14.)

## Common misconceptions / pitfalls
- `wait` without a predicate is fine "if notifications are correct" - spurious and lost wakeups break it.
- "The flag is atomic, so no mutex is needed when setting it" - contradicts the page.
- Using `lock_guard` with `wait` - does not compile; `unique_lock` is required.

## Notable quotes (≤ 2, attributed, with page/section)
- "Even if the shared variable is atomic, it must be modified while owning the mutex to correctly publish the modification to the waiting thread." (Description)

## Conflicts with other sources
- None. S028 (SELA Part 3 pp. 90-96) teaches the same protocol.

## Usefulness for teaching
Primary for D05; the predicate rule and "atomic still under mutex" rule are directly testable. A bounded
queue is not on this page: build it from this protocol plus S010 CP.42 (`Sync_queue::get`).
