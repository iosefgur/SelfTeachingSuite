---
id: S016
title: "cppreference: std::jthread, std::stop_token, std::scoped_lock, std::condition_variable, std::future / promise / packaged_task / async, std::atomic and std::memory_order"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/thread/jthread ; /thread/stop_token ; /thread/scoped_lock ; /thread/condition_variable ; /thread/future ; /atomic/atomic ; /atomic/memory_order"
published: "living reference"
accessed: 2026-12-06
reliability: A
subtopics: ["D18 Threads, jthread and stop_token", "D19 Mutexes and deadlock avoidance", "D20 Condition variables", "D21 Futures, async, promise, packaged_task", "D22 Atomics and the memory model", "D23 Thread-safe queue and thread pool"]
---
## Overview
Library reference for the C++11-C++20 concurrency facilities. It complements S001-S003 (concepts, design advice) with exact signatures and the C++20 additions the 2nd-edition book lacks. A fuller existing set of cppreference summaries exists in topics/cpp-concurrency_collection/sources (S001-S007 there) and was only consulted for scope; this summary is new and limited to the condensed block.

## Key concepts
- **std::jthread (C++20)** - like std::thread but joins in its destructor, and owns a std::stop_source; the callable may take a std::stop_token as first parameter. Destroying a joinable std::thread calls terminate; jthread removes that trap. (jthread)
- **Stop tokens** - stop_source requests stop, stop_token observes (stop_requested), stop_callback registers a callback run on request; cooperative: the worker must check. condition_variable_any::wait accepts a stop_token so a blocked wait can be interrupted. (stop_token)
- **Mutex family and RAII locks** - mutex, recursive_mutex, timed variants, shared_mutex for readers/writer; lock_guard (simple scope lock), unique_lock (flexible), scoped_lock (C++17, locks several mutexes with a deadlock-avoidance algorithm, deduces types), shared_lock for readers. (scoped_lock)
- **condition_variable** - works with unique_lock<mutex>; wait(lock, predicate) loops internally to handle spurious wake-ups; notify_one / notify_all; the state change must be made under the mutex. (condition_variable)
- **future family** - future (move-only), shared_future (copyable), promise (producer end), packaged_task (callable plus future), async (launch policy deferred / async); get() rethrows exceptions stored in the shared state; destructor of a future from std::async blocks until the task finishes. (future)
- **atomics** - std::atomic<T> for trivially copyable T, lock-free depends on the platform (is_lock_free); operations load, store, exchange, compare_exchange_weak/strong, fetch_add; atomic_flag; C++20 adds atomic wait/notify and atomic_ref. Default order is seq_cst. (atomic)
- **memory_order** - the six tags; formal descriptions of acquire/release synchronisation, release sequences and the caveat that consume is discouraged; non-atomic access ordering via happens-before. (memory_order)
- **Typical pitfalls to check against these pages** - spurious wake-ups, compare_exchange_weak loops, lifetime of data shared with a detached thread (the page text was only skimmed for these; S001 and S013 corroborate).

## Definitions
| Term | Definition |
|---|---|
| Cooperative cancellation | Stop is requested via a token and honoured by the task |
| Shared state | Heap object connecting a promise/async/packaged_task to its future |
| Lock-free | Operations complete in a bounded number of steps regardless of other threads (is_lock_free is a platform property) |

## Worked examples (paraphrased)
- jthread worker with a loop on stop_requested and a cv wait taking the stop token.
- scoped_lock on two accounts to avoid transfer deadlock.
- Producer with promise<int>, consumer with future<int>; exception propagation through set_exception.
- Release/acquire flag publication of a plain variable.

## Common misconceptions / pitfalls
- Assuming future from std::async returns immediately on destruction (it blocks).
- notify without holding or changing shared state under the mutex.
- Using atomic<T> with large or non-trivially-copyable T.
- Spinning on a relaxed atomic load to synchronise other data.

## Notable quotes
- none.

## Conflicts with other sources
S001 (2019) describes the then-planned experimental futures and does not cover jthread; the cppreference pages are current. Where they differ on API, prefer cppreference.

## Usefulness for teaching
D18-D23 reference layer; anchors for quiz answers. Check MSVC STL conformance for atomic wait/notify and stop_token on the course compiler (see cpp-concurrency S012/S013 for MSVC notes).
