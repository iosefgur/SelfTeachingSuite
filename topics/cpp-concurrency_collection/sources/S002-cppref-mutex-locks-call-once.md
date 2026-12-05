---
id: S002
title: "std::mutex, std::recursive_mutex, std::shared_mutex, std::unique_lock, std::scoped_lock, std::lock, std::call_once (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/mutex ; .../recursive_mutex ; .../shared_mutex ; .../unique_lock ; .../scoped_lock ; .../lock ; .../call_once"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D03 Data races; mutex, lock_guard, unique_lock, scoped_lock", "D04 Deadlock; std::lock/scoped_lock; try_lock; recursive_mutex", "D06 shared_mutex; call_once / static locals"]
---
## Overview
The `<mutex>`/`<shared_mutex>` reference pages: ownership rules and undefined behaviour of each
mutex type, the RAII lock wrappers, the deadlock-avoiding multi-lock algorithm, and one-time
initialization with `call_once`.

## Key concepts
- **std::mutex** (C++11): exclusive, non-recursive. The calling thread must not already own it before
  `lock()`/`try_lock()`. Destroying a mutex still owned, or a thread ending while owning one, is UB. Not
  copyable or movable. The page says it is usually not used directly: prefer `lock_guard`, `unique_lock`,
  `scoped_lock`.
- **std::recursive_mutex** (C++11): the owner may lock again; ownership ends after a matching number of
  `unlock()` calls. Maximum depth unspecified; beyond it `lock()` throws `std::system_error`, `try_lock()`
  returns false. Typical use: member functions that call each other under the same lock.
- **std::shared_mutex** (C++17, `<shared_mutex>`): exclusive (`lock`) or shared (`lock_shared`) ownership.
  Many shared holders at once, none while an exclusive owner exists. Use `std::shared_lock` (C++14) for
  readers and `unique_lock`/`lock_guard` for writers. `shared_timed_mutex` is C++14.
- **std::unique_lock** (C++11): movable RAII wrapper; supports `defer_lock`, `try_to_lock`, `adopt_lock`,
  timed locking, early `unlock()`/re-`lock()`, `owns_lock()`, `release()` (disassociates without unlocking).
  Required by `std::condition_variable`. Heavier than `lock_guard`.
- **std::scoped_lock** (C++17, `__cpp_lib_scoped_lock` 201703L): RAII for zero or more mutexes; with several
  it uses the same deadlock-avoidance algorithm as `std::lock`. CTAD deduces the mutex types.
  Pitfall shown on the page: `std::scoped_lock(mtx);` declares a variable named `mtx`; `std::scoped_lock{mtx};`
  creates a temporary that unlocks at once. Always name the lock.
- **std::lock** (C++11): locks two or more Lockables "by an unspecified series of calls to lock, try_lock,
  and unlock"; if an exception is thrown, already locked objects are unlocked. Pair with
  `lock_guard(..., std::adopt_lock)` or use `scoped_lock` instead.
- **std::call_once** (C++11) + `std::once_flag`: exactly one *returning* active call; an *exceptional* call
  (throws) leaves the flag unset so a later call retries. The end of the returning call synchronizes-with all
  passive calls, so callers see its side effects. Note on the page: function-local `static` initialization is
  also guaranteed once-only under concurrency (since C++11) and is often more efficient than `call_once`.

## Definitions
| Term | Definition |
|---|---|
| Lockable | Type with `lock`, `try_lock`, `unlock` |
| passive / active / exceptional execution | The three kinds of `call_once` call |
| CTAD | Class template argument deduction (`std::scoped_lock lk(m1, m2);`) |

## Worked examples
- Map of fetched pages guarded by a mutex with `lock_guard`; read without lock only after `join()` (mutex page).
- Transfer between two `Box` objects using two `unique_lock(defer_lock)` + `std::lock(lock1, lock2)`; two
  threads transfer in opposite directions without deadlock; result acc1 95, acc2 55 (unique_lock page).
- Lunch-partner assignment locking two employees with `std::scoped_lock lock(e1.m, e2.m)`, slow work done
  after the lock scope (scoped_lock / lock pages).
- `ThreadSafeCounter` with `mutable std::shared_mutex`: `get()` under `shared_lock`, `increment()`/`reset()`
  under `unique_lock` (shared_mutex page).
- `call_once` with a throwing function: "Throw" lines repeat until one call returns normally (call_once page).

## Common misconceptions / pitfalls
- Locking a `std::mutex` twice from the same thread "just works" - it is UB (precondition violated).
- Unnamed lock temporaries (`std::scoped_lock{m};`) protect nothing.
- `unique_lock::release()` unlocks - it does not; the caller must unlock.
- Passing the same mutex twice to `std::lock`/`scoped_lock` (e.g. transfer to self) locks it twice - UB.
- A shared lock can be upgraded to exclusive in place - no such operation; a thread holds one mode at a time.

## Notable quotes (≤ 2, attributed, with page/section)
- "If several mutexes are given, deadlock avoidance algorithm is used as if by std::lock." (scoped_lock page)

## Conflicts with other sources
- None found. S017 (McKenney 7.1.1.1) recommends address-ordered lock acquisition; `std::lock` uses an
  unspecified try-and-back-off algorithm instead (McKenney raises exactly this in Quick Quiz 7.3). Both avoid
  deadlock; teach `scoped_lock` as the default and lock ordering as the design rule.

## Usefulness for teaching
Primary for D03, D04, D06. Good runnable examples with deterministic output (transfer, counter with joins).
