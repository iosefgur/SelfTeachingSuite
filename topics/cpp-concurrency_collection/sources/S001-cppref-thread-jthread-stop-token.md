---
id: S001
title: "Thread support library; std::thread (constructor, destructor); std::jthread; std::stop_token; hardware_destructive_interference_size (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread ; https://en.cppreference.com/w/cpp/thread/thread ; https://en.cppreference.com/w/cpp/thread/thread/thread ; https://en.cppreference.com/w/cpp/thread/thread/~thread ; https://en.cppreference.com/w/cpp/thread/jthread ; https://en.cppreference.com/w/cpp/thread/stop_token ; https://en.cppreference.com/w/cpp/thread/hardware_destructive_interference_size"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL dual licence (per the course proposal and Debian packaging of cppreference; the site's own copyright page could not be retrieved - UNVERIFIED). Summarize and cite; short quotes only."
subtopics: ["D01 Why concurrency, hardware basics", "D02 std::thread / jthread, stop_token", "D05 condition_variable (interruptible waits)", "D08 Tasks (exceptions across threads)", "D14 Performance (false sharing)"]
---
## Overview
Reference pages for launching and owning threads. The overview page lists every component of the
thread support library with the standard that introduced it (used for the version table in
`index.md`). The `thread`/`jthread` pages give the lifetime rules a C programmer must unlearn
(no `start()`, terminate on a joinable destructor), and the interference-size page covers false
sharing.

## Key concepts
- **Version map (overview page)**: `thread`, `this_thread::{yield,get_id,sleep_for,sleep_until}` C++11;
  `jthread`, `stop_token`, `stop_source`, `stop_callback` C++20; `inplace_stop_token`/`never_stop_token` C++26;
  `hardware_*_interference_size` C++17; mutex family C++11, `shared_timed_mutex`/`shared_lock` C++14,
  `shared_mutex`/`scoped_lock` C++17; `counting_semaphore`, `latch`, `barrier` C++20; futures C++11;
  `atomic_ref`, atomic wait/notify C++20; `kill_dependency` deprecated C++26; hazard pointers and RCU
  ("safe reclamation") C++26. (thread overview page)
- **Start on construction**: a `std::thread` starts running as soon as it is constructed (subject to OS
  scheduling); the return value of the top-level function is ignored; if it exits via an exception,
  `std::terminate` is called. Use `std::promise`/`std::async` to send results or exceptions back. (thread page)
- **Arguments are copied**: constructor arguments are decay-copied (moved or copied by value) into the new
  thread; to pass a reference, wrap it in `std::ref`/`std::cref`. Since C++23 the copies are made in the
  calling thread, so exceptions while copying are thrown there, without starting the thread. The end of the
  constructor *synchronizes-with* the start of the thread function. (thread::thread)
- **Ownership**: `std::thread` is move-only; no two objects represent the same thread; `joinable()`
  is false after default construction, move, `join()` or `detach()`. (thread page)
- **Destructor**: if the object is still joinable, `std::terminate()` is called. (thread::~thread)
- **jthread** (C++20, `__cpp_lib_jthread` 201911L): same as `thread` but its destructor, if joinable,
  requests a stop and then joins. If the callable's first parameter is `std::stop_token`, the jthread passes
  the token from its internal `stop_source`. Members `get_stop_source()`, `get_stop_token()`, `request_stop()`.
- **stop_token** (`<stop_token>`): a thread-safe read-only view of a shared stop state; `stop_requested()`,
  `stop_possible()`. `stop_source` issues `request_stop()`; `stop_callback` registers a callable that runs when
  stop is requested (immediately if already requested). `condition_variable_any` has wait overloads taking a
  `stop_token` so a stop request interrupts the wait.
- **C++29 thread attributes**: the thread/jthread pages already list `name_hint`/`stack_size_hint`
  (`__cpp_lib_thread_attributes` 202606L, "C++29"). Not in C++20/MSVC; do not teach as available.
- **False sharing**: `hardware_destructive_interference_size` (C++17, `<new>`) is the minimum offset between
  two objects to avoid false sharing; `hardware_constructive_interference_size` is the maximum size of memory
  that promotes true sharing. Values are implementation-defined (typically 64 bytes on x86-64, per the example).

## Definitions
| Term | Definition |
|---|---|
| joinable | The object represents a thread that may still be running in parallel |
| stop state | Shared state between a `stop_source` and its `stop_token`s, recording whether a stop was requested |
| false sharing | Threads writing different variables on the same cache line, causing cache-line ping-pong |

## Worked examples
- `std::thread t(work, std::ref(v)); t.join();` - passing a reference explicitly (thread page).
- A joinable `std::thread` created in `main` and never joined: program terminates
  ("terminate called without an active exception" on one implementation) (~thread page).
- `std::jthread` running `f(std::stop_token, int)` that prints numbers until `stop_requested()`; the
  destructor of the jthread calls `request_stop()` and `join()` (stop_token page).
- Interference page benchmark: two threads incrementing two atomics on the same cache line ran about 6x
  slower than with each counter aligned to its own line (sample output 550 ms vs 89 ms).
  Use `alignas(std::hardware_destructive_interference_size)` on each counter.

## Common misconceptions / pitfalls
- "A thread needs `start()`" - it runs on construction.
- "Going out of scope detaches a thread" - a joinable `std::thread` destructor terminates the program.
- "Arguments are passed by reference if the function takes `T&`" - they are copied unless wrapped in `std::ref`.
- "An exception in the thread function reaches `join()`" - it calls `std::terminate`.
- "jthread can kill a thread" - stopping is cooperative; the function must poll the token.

## Notable quotes (≤ 2, attributed, with page/section)
- "if the thread is joinable, then a stop is requested and the thread joins." (jthread page, destructor row)

## Conflicts with other sources
- None on facts. S010 (CP.25) still recommends `gsl::joining_thread`; its enforcement note points to C++20
  `std::jthread` - consistent.

## Usefulness for teaching
Primary API reference for D02 and the version table; secondary for D01/D14 (false sharing) and D05
(interruptible waits). Beginner-to-intermediate; all examples compile under `/std:c++20` except the
C++29 attribute constructors.
