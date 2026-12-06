---
id: S025
title: "cppreference: Storage duration and linkage (static block variables) + Microsoft Learn: /Zc:threadSafeInit"
authors: "cppreference.com contributors; Microsoft (Learn docs)"
type: docs
location: "https://en.cppreference.com/w/cpp/language/storage_duration (section 'Static block variables'); https://learn.microsoft.com/en-us/cpp/build/reference/zc-threadsafeinit-thread-safe-local-static-initialization"
published: "MSVC page ms.date 2018-03-14, updated 2021-08-03; cppreference unknown"
accessed: 2026-12-06
reliability: A
subtopics: ["D14 Creational patterns (singleton)"]
---
## Overview
Two reference pages that together answer RR-001. cppreference states the C++11 rule for block-scope statics; Microsoft Learn documents how MSVC implements it and the switch that turns it off.

## Key concepts
- **Initialization on first pass** - a block-scope static is initialized the first time control passes through its declaration; zero/constant initialization may happen earlier. (cppreference, 'Static block variables')
- **Thread safety since C++11** - if several threads reach the declaration at the same time, initialization happens exactly once; the other threads wait until it finishes. (cppreference; MSVC page: the concurrent execution "blocks while initialization is completed")
- **Only initialization is protected** - MSVC page: use and modification of the static by several threads still need their own synchronization.
- **Exception during init** - the variable counts as uninitialized and initialization is retried on the next pass. Destructor runs at exit only if init succeeded.
- **Recursive re-entry** into the declaration during its own initialization is undefined behaviour.
- **Cost** - typical implementations use double-checked locking, so an already-initialized check is a cheap boolean test (cppreference).
- **MSVC** - /Zc:threadSafeInit is on by default since Visual Studio 2015; /Zc:threadSafeInit- disables it (smaller code, no UCRT dependency, pre-2015 behaviour). Implementation uses thread-local storage and OS support from Windows Vista on; older OSes have a TLS-section limit.
- `std::call_once` gives similar once-only behaviour for arbitrary functions (cppreference).

## Definitions
| Term | Definition |
|---|---|
| Magic statics | Informal name for the C++11 guarantee of thread-safe function-local static initialization (informal term; not used on these pages) |

## Worked examples
No code on these pages for singletons. Reusable lesson example (ours): a `static Config& instance(){ static Config c; return c; }` is safe to call from many threads for construction; reading/writing members of `c` is not protected.

## Common misconceptions / pitfalls
- "Thread-safe static" does not make the object's members thread-safe.
- Disabling /Zc:threadSafeInit voids the guarantee on MSVC.
- Recursive initialization (singleton constructor calling instance()) is UB.

## Notable quotes
None needed.

## Conflicts with other sources
None found. S004 shows a raw (non-local-static) singleton; this source supports the Meyers-style local static.

## Usefulness for teaching
D14 singleton lesson (L08): resolves the [unsourced] claim. Intermediate level.
