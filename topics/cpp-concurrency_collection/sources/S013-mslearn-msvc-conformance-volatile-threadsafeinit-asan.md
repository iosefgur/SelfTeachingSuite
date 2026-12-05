---
id: S013
title: "Microsoft Learn - Microsoft C/C++ language conformance; /volatile (volatile Keyword Interpretation); /Zc:threadSafeInit; AddressSanitizer"
authors: "Microsoft (C++ docs team)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/overview/visual-cpp-language-conformance ; https://learn.microsoft.com/en-us/cpp/build/reference/volatile-volatile-keyword-interpretation ; https://learn.microsoft.com/en-us/cpp/build/reference/zc-threadsafeinit-thread-safe-local-static-initialization ; https://learn.microsoft.com/en-us/cpp/sanitizers/asan  (view=msvc-180)"
published: "conformance ms.date 2026-09-01 (updated 2026-10-16); /volatile updated 2022-06-15; /Zc:threadSafeInit updated 2021-08-03; ASan ms.date 2026-05-28"
accessed: 2026-12-04
reliability: A
license: "Microsoft Learn docs; summarize and cite."
subtopics: ["D02-D15 version/MSVC support flags", "D06 thread-safe static locals on MSVC", "D11 volatile on MSVC", "D14 Testing and debugging (no TSan on MSVC; ASan)"]
---
## Overview
The authoritative list of which standard library papers MSVC implements and since which Visual
Studio version, plus three compiler options that change concurrency behaviour or tooling.

## Key concepts
- **Conformance table (STL)** - concurrency rows found (version; footnote):
  - N3659 `shared_mutex (Timed)` -> renamed `shared_timed_mutex` (N3891): VS 2015 (C++14).
  - N4508 `shared_mutex (Untimed)`: VS 2015.2 (C++17, always enabled - footnote 14).
  - P0156R2 `scoped_lock`: VS 2017 15.3 (`/std:c++17`).
  - P0154R1 `hardware_destructive_interference_size`: VS 2017 15.3 (`/std:c++17`).
  - P0152R1 `atomic::is_always_lock_free`: VS 2017 15.3.
  - P0024R2 parallel algorithms (+P0336, P0394 terminate on exceptions, P0452): VS 2017 15.7, footnote G.
  - P0020R6 `atomic<float/double/long double>`: VS 2019 16.2 (C++20).
  - P0718R2 `atomic<shared_ptr<T>>`, `atomic<weak_ptr<T>>`: VS 2019 16.7 (C++20).
  - P0019R8 `atomic_ref`; P0528R3 CAS with padding bits; P0912R5 coroutines library; P1001R2 `execution::unseq`:
    VS 2019 16.8 (C++20).
  - P0660R10 `<stop_token>` and `jthread`; P1135R6 C++20 synchronization library (latch, barrier, semaphores,
    atomic wait/notify): VS 2019 16.9 (C++20).
  - P0053R7 `<syncstream>`: VS 2019 16.10 (C++20).
  - Core language P0912R5 coroutines: VS 2019 16.8.
  - `<stdatomic.h>` (C++23 compatibility): experimental, C++ only, `/std:c++latest`.
- **Footnotes**: "20" = in VS 2019 up to 16.10 behind `/std:c++latest`; 16.11 added `/std:c++20`. "23" =
  C++23 library features need `/std:c++latest` (VS 2022 17.0+). "24" = MSVC Build Tools 14.50 (first shipped
  with Visual Studio 2026 version 18.0) features under `/std:c++latest`. **G** = the parallel algorithms library
  is complete, but not every algorithm is parallelized; policy overloads exist even where the implementation runs serially.
- **C++26 concurrency** (hazard pointers P2530, RCU P2545, senders P2300): no rows found in the table; the
  page points to the GitHub "STL C++26 Features" project. Treat as **not available** on the course toolchain
  (UNVERIFIED whether a later 18.x adds them).
- **/volatile:iso | /volatile:ms**: `ms` (default on every non-ARM target and ARM64EC) gives volatile accesses
  acquire/release semantics and may force hardware barriers; `iso` (default on ARM) gives standard semantics.
  Microsoft recommends `/volatile:iso` plus explicit synchronization primitives for shared memory. Warning C4746
  locates affected code.
- **/Zc:threadSafeInit** (VS 2015+, on by default): thread-safe initialization of function-local statics as in
  C++11; **only initialization** is thread-safe - later use still needs synchronization. Implemented with TLS;
  `/Zc:threadSafeInit-` restores the old non-thread-safe behaviour.
- **AddressSanitizer** (`/fsanitize=address`, VS 2019 16.9+, x86/x64, Windows 10+): finds memory errors
  (use-after-free, overflows, double free, ...). The page lists `/fsanitize=thread` only as a possible future
  sanitizer - **MSVC has no ThreadSanitizer**.

## Definitions
| Term | Definition |
|---|---|
| `/std:c++20` | MSVC switch enabling C++20 features (VS 2019 16.11+); the Study App's Run uses it |
| `/std:c++latest` | Switch enabling post-C++20 (C++23/26) features available so far |

## Worked examples
- None (reference tables).

## Common misconceptions / pitfalls
- "volatile works for flags, I tested it on MSVC" - only because of the non-standard `/volatile:ms` default on x64.
- "Static locals are fully thread-safe" - only their initialization.
- "I can run TSan in Visual Studio" - not with MSVC (Clang on other platforms; S014).
- C++23 features (e.g. `<stdatomic.h>`) are not available under the course's `/std:c++20`.

## Notable quotes (≤ 2, attributed, with page/section)
- "Only initialization is thread-safe." (/Zc:threadSafeInit)

## Conflicts with other sources
- S006/S011: standard `volatile` gives no ordering; MSVC `/volatile:ms` default does. Not a contradiction -
  implementation extension; teach standard semantics, mention the MSVC default as a trap.
- Course proposal states the installed toolchain is VS 18.11; this source only confirms 18.0 shipped Build Tools
  14.50. The exact 18.11 feature set is UNVERIFIED beyond the table above.

## Usefulness for teaching
Supplies the "MSVC support" column for every feature; key for D11 (volatile trap), D06 (magic statics) and D14
(why sanitizers are concepts only on this course).
