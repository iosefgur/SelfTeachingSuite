---
id: S026
title: "ESP-IDF Programming Guide (v5.1.4, ESP32) — POSIX Threads Support"
authors: "Espressif Systems"
type: docs
location: "https://docs.espressif.com/projects/esp-idf/en/v5.1.4/esp32/api-reference/system/pthread.html"
published: "ESP-IDF v5.1.4 documentation (year unknown)"
accessed: 2026-11-20
reliability: A
subtopics: ["Concurrency basics", "Interoperating with C"]
---
## Overview
Official vendor documentation of the pthreads layer in Espressif's embedded SDK. Platform-specific, but it is an authoritative statement that a mainstream C++ standard library (GCC libstdc++) implements `std::thread`, `std::mutex` and `std::condition_variable` *on top of* pthreads, and it lists the pthread API families — useful for teaching C embedded developers the correspondence and the limits of `std::thread` (no attributes).

## Key concepts
- **std on pthreads** — C++ Standard Library implementations of `std::thread`, `std::mutex`, `std::condition_variable` etc. "are implemented using pthreads (via GCC libstdc++)", so pthread restrictions apply to them too.
- **Supported pthread families** — threads (`pthread_create/join/detach/exit/self/equal`, `sched_yield`); `pthread_once`; mutexes (init/destroy/lock/timedlock/trylock/unlock, mutexattr type); condition variables (init/destroy/signal/broadcast/wait/timedwait); unnamed POSIX semaphores; rwlocks; thread-specific data keys (`pthread_key_create` with destructors, `get/setspecific`).
- **Not implemented** — `pthread_cancel`, `pthread_condattr_init` (return `ENOSYS`).
- **Thread attributes** — only stack size and detach state honoured. `std::thread` has no way to set stack size/priority/core; ESP-IDF's `esp_pthread_set_cfg()` sets defaults (stack size, priority, core pinning, name) for subsequently created threads — including those created through `std::thread`.

## Definitions
| Term | Definition |
|---|---|
| libstdc++ | GCC's C++ standard library implementation. |
| Thread attributes | Creation parameters (stack size, detach state, priority) set via `pthread_attr_t`. |

## Worked examples
1. **Concept mapping:** the left-hand pthread names in the S024 mapping table (create/join/detach, mutex, cond wait/timedwait/signal/broadcast, once, rwlock, semaphores, TLS keys) are exactly the families documented here.
2. **Configuring a std::thread's stack on ESP32 (as described):** call `esp_pthread_set_cfg()` with the desired stack size/priority, then construct `std::thread` — it inherits the configuration.

## Common misconceptions / pitfalls
- "std::thread is a separate threading system from pthreads" — on GCC/POSIX-style platforms it is a wrapper over pthreads.
- "std::thread lets me set stack size/priority" — it doesn't; platform hooks or `native_handle()` are needed.
- "`pthread_cancel` has a std equivalent" — C++ offers only cooperative stop tokens (S015).

## Notable quotes (≤ 2, attributed, with page/section)
- C++ Standard Library threading types "are implemented using pthreads (via GCC libstdc++)" — ESP-IDF docs, POSIX Threads Support.

## Conflicts with other sources
None. Platform-specific: on Windows (MSVC) the standard library does not use pthreads — avoid generalising beyond POSIX/libstdc++.

## Usefulness for teaching
Supports the pthreads ↔ std mapping (subtopic 19) and the "what std::thread can't do" discussion; especially relevant to embedded C developers. Easy.
