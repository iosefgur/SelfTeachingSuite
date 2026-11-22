---
id: S024
title: "cppreference.com — std::thread; std::condition_variable"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/thread ; https://en.cppreference.com/w/cpp/thread/condition_variable"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Concurrency basics", "Interoperating with C"]
---
## Overview
Reference pages for the two components that map most directly onto `pthread_create`/`pthread_join` and `pthread_cond_*`. The condition-variable page has a full worker/main hand-off example. Neither page mentions POSIX by name; the pthreads mapping in this collection combines these pages with S026 (implementation on pthreads) and S015 (catalogue).

## Key concepts
### std::thread (C++11, `<thread>`)
- Starts executing **immediately on construction** (subject to OS scheduling) — no separate "start" call.
- The top-level function's return value is ignored (use `std::promise`/`std::future`, `std::async`, or shared state to return results).
- If the thread function exits by throwing, `std::terminate` is called.
- Non-copyable, movable — one `std::thread` object per thread of execution.
- Members: `joinable()`, `join()`, `detach()`, `get_id()`, `native_handle()` (implementation-defined; on POSIX implementations typically a `pthread_t` — corroborate per platform), static `hardware_concurrency()`.
- A `std::thread` must be joined or detached before destruction (destroying a joinable thread calls `std::terminate` — standard behaviour, stated as general knowledge in our fetch; corroborate). `std::jthread` (C++20) joins automatically (S015).
- Arguments are passed by copy/move; to pass a reference use `std::ref` (general knowledge — corroborate; page has no examples).
### std::condition_variable (C++11)
- Works only with `std::unique_lock<std::mutex>` (`condition_variable_any` accepts any lockable).
- **Waiting thread:** lock the mutex with `unique_lock`; check the condition and `wait` (or use `wait(lk, pred)`). `wait` atomically releases the mutex and sleeps; on wake it re-acquires. **Spurious wakeups** occur, so the condition must be rechecked — `wait(lk, pred)` is exactly `while (!pred()) cv.wait(lk);`.
- **Notifying thread:** acquire the mutex, modify the shared state while holding it, then `notify_one()`/`notify_all()` (can be after unlocking).
- Even an atomic shared flag must be modified under the mutex to publish correctly to the waiter.
- `wait_for` / `wait_until` give timeouts; `native_handle()` exposes the native object.

## Definitions
| Term | Definition |
|---|---|
| Joinable | A thread object still associated with a thread of execution (not joined/detached). |
| Spurious wakeup | Return from `wait` without a notification. |
| Predicate wait | `cv.wait(lock, pred)` — loops until `pred()` is true. |

## Worked examples
1. **Producer/worker hand-off (from the page):** globals `std::mutex m; std::condition_variable cv; bool ready = false, processed = false;`. Worker: `std::unique_lock lk(m); cv.wait(lk, []{ return ready; }); /* process */ processed = true; lk.unlock(); cv.notify_one();`. Main: `{ std::lock_guard lk(m); ready = true; } cv.notify_one(); { std::unique_lock lk(m); cv.wait(lk, []{ return processed; }); } worker.join();`.
2. **pthreads → std mapping (our synthesis from S024/S015/S026):**
   | pthreads / C11 | C++ |
   |---|---|
   | `pthread_create(&t, NULL, fn, arg)` | `std::thread t(fn, args...)` / `std::jthread` |
   | `pthread_join(t, &ret)` | `t.join()` (return value via `std::future`/`std::async`) |
   | `pthread_detach` | `t.detach()` (discouraged, S001 CP.26) |
   | `pthread_mutex_t` + lock/unlock | `std::mutex` + `std::lock_guard` / `std::scoped_lock` |
   | `pthread_cond_wait` in `while` loop | `cv.wait(lk, pred)` |
   | `pthread_cond_timedwait` | `cv.wait_for` / `cv.wait_until` |
   | `pthread_cond_signal/broadcast` | `notify_one` / `notify_all` |
   | `pthread_once` | `std::call_once` + `std::once_flag` |
   | `pthread_rwlock_t` | `std::shared_mutex` + `std::shared_lock` |
   | `sem_t` | `std::counting_semaphore` (C++20) |
   | `pthread_key_create` TLS | `thread_local` |
   | `pthread_cancel` | cooperative `std::stop_token` with `jthread` (no forced cancel) |
   | thread attrs (stack size, priority) | not in `std::thread`; use `native_handle()` / platform APIs (see S026) |

## Common misconceptions / pitfalls
- "A `std::thread` needs `start()`" — it starts on construction.
- "Letting a `std::thread` go out of scope is like a detached pthread" — joinable destruction terminates the program.
- "Exceptions in a thread propagate to `join()`" — they call `std::terminate` (use `std::async`/`future` to transport exceptions).
- "`wait` without a predicate is safe if I notify correctly" — spurious wakeups.
- "If the flag is `std::atomic`, I can set it without the mutex" — the page says no for condition-variable correctness.

## Notable quotes (≤ 2, attributed, with page/section)
- "Threads begin execution immediately upon construction of the associated thread object (pending any OS scheduling delays)." — cppreference, std::thread.
- "Even if the shared variable is atomic, it must be modified while owning the mutex to correctly publish the modification to the waiting thread." — cppreference, std::condition_variable.

## Conflicts with other sources
None.

## Usefulness for teaching
Worked example + mapping table for the concurrency lesson (subtopic 19). Intermediate. The mapping table is our synthesis: each right-hand entry is documented in S015/S024; the left-hand pthread names are in S026.
