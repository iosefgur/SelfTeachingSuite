---
id: S045
title: "cppreference.com — std::memory_order; std::atomic"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/atomic/memory_order ; https://en.cppreference.com/w/cpp/atomic/atomic"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: A
subtopics: ["Threads & locks", "C/C++ interview questions"]
---
## Overview
The reference pages for the C++ memory model's ordering options and the `std::atomic` class template. They fill the "no memory model / atomics" gap in S024/S028 and are the authority for **correcting CTCI's `volatile` advice (12.6, S023) and its "immediately visible" claim (15.1, S024)**.

## Key concepts
- **Data race = undefined behaviour** — if two evaluations touch the same memory location, at least one is a write, at least one is non-atomic, and there is no happens-before relation between them, the behaviour is undefined. (memory_order, § Formal description)
- **Happens-before** — A happens-before B if A is sequenced-before B, or A inter-thread happens-before B (e.g. via synchronizes-with).
- **Six orders** — `relaxed`, `consume`, `acquire`, `release`, `acq_rel`, `seq_cst` (scoped enumerators `std::memory_order::relaxed`… since C++20). The default for atomic operations is `seq_cst`.
- **Relaxed** — only atomicity and a per-variable modification order; no ordering of other accesses. Good for counters: 10 threads × 1000 `fetch_add(1, relaxed)` always end at 10000.
- **Release–acquire** — a release store *synchronizes with* an acquire load that reads the stored value; everything written before the release is then visible after the acquire. Mutex unlock is a release, lock is an acquire. Free on x86; needs barriers/special loads on ARM/POWER.
- **Sequentially consistent** — release/acquire plus a single total order of all `seq_cst` operations seen by every thread; the most expensive (often a full fence). Mixing `seq_cst` with weaker orders can surprise.
- **Consume** — discouraged since C++17 and deprecated in C++26; compilers treat it as acquire.
- **`volatile` and threads** — volatile accesses are not atomic, don't order other memory and don't synchronize threads. The exception is MSVC's non-standard default (`/volatile:ms`), which gives volatile acquire/release semantics on x86 (not ARM, and not with `/volatile:iso`). Legitimate use: `sig_atomic_t` with a signal handler in the same thread.
- **`std::atomic<T>`** — concurrent read and write of an atomic object is well-defined. T must be trivially copyable and copy/move constructible and assignable. Specializations: integral and pointer (C++11, `fetch_add`/`fetch_sub`, plus bitwise ops for integrals), floating-point (C++20), `std::shared_ptr`/`std::weak_ptr` (C++20, in `<memory>`). Members: `load`, `store`, `exchange`, `compare_exchange_weak/strong`, `wait`/`notify_one`/`notify_all` (C++20). `is_lock_free()`, `is_always_lock_free` (C++17). Not copyable or movable.

## Definitions
| Term | Definition |
|---|---|
| Data race | Conflicting unsynchronized accesses, at least one non-atomic → UB |
| Synchronizes-with | The release→acquire link that creates inter-thread happens-before |
| RMW | Read-modify-write: an atomic `fetch_add`, `exchange`, CAS… |
| Lock-free | An atomic implemented without an internal mutex |

## Worked examples
- **Message passing** (paraphrased): the producer writes `data = 42`, then `ptr.store(p, release)`; the consumer spins on `ptr.load(acquire)` until it is non-null, then reads `data` — guaranteed to be 42.
- **Racy counter**: 10 threads × 10000 `++` on a plain `int` gave 69696 in one run (UB); `std::atomic_int` gave 100000.

## Common misconceptions / pitfalls
- "`volatile` makes a flag thread-safe" — false in standard C++ (see quote).
- "A write by one thread is immediately visible to others" — without synchronization there is no visibility guarantee, and the program has a data race.
- "Relaxed is fine for a ready flag that guards other data" — no; use release/acquire.

## Notable quotes (≤ 2, attributed, with page/section)
- "Standard volatile semantics are not applicable to multi-threaded programming." — memory_order, § Relationship with volatile.

## Conflicts with other sources
- **S023 (CTCI 12.6)** recommends `volatile` for variables shared between threads → contradicted here (and by C++ Core Guidelines CP.8, C++ collection S001). Teach the standard rule and mention MSVC's legacy behaviour as the origin of the myth.
- **S024 (CTCI 15.1)** says changes are "immediately visible" to sibling threads → contradicted by the data-race rule; visibility needs a happens-before edge (mutex, atomics, thread start/join).

## Usefulness for teaching
The authority for the memory-model part of subtopic 14 and the `volatile` interview question in subtopic 13. Exercises: spin-flag handoff with release/acquire; an atomic counter vs a mutex counter; show the plain-int race with ThreadSanitizer (C++ collection S025). Difficulty 3.
