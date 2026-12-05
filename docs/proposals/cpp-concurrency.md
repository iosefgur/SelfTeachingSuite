# Proposal: "Concurrency in Modern C++" course

Status: **proposal only, nothing built.** Date: 2026-12-04. Proposed slug: `cpp-concurrency`.

## 1. Direction (user decision, 2026-12-04)
- **C++ only:** no POSIX/pthreads, no C, no `fork`/IPC.
- **Built mainly from open internet sources.**
- The SELA slides in `library/Multithreading Programming in C/` (copyrighted, all rights reserved) are at most a secondary source.
  - Their Part 3 (atomics, memory order, `std::thread`/`async`/`future`, singleton/DCLP) and Part 4 (lock-free, ABA, best practices) are a good check of coverage.
  - Parts 1–2 are C/POSIX and OS theory, which are out of scope.
- **Prerequisite:** `cpp-for-c-programmers`. Its L14 gives one day of concurrency basics; this course starts from there and goes much deeper.

## 2. Toolchain: no blocker
The installed **MSVC (Visual Studio 18.11)** supports everything the course needs:
- C++20/23 `std::thread`, `jthread`/`stop_token`, `mutex` family, `shared_mutex`, `condition_variable(_any)`;
- `latch`, `barrier`, `counting_semaphore`;
- `atomic` with `wait`/`notify`, `atomic_ref`;
- `async`/`future`/`promise`/`packaged_task`;
- the parallel algorithms (`std::execution::par`);
- coroutines.

The Run button already compiles `/std:c++20`, so nothing has to be installed.

**Not available on MSVC:** ThreadSanitizer, and C++26 senders/receivers (`std::execution`). Both are taught as concepts only. Concurrency on the phone works as in the other courses: reading and questions, no Run.

## 3. Candidate open sources (the researcher verifies each one)
| Source | Use | License / note |
|---|---|---|
| **cppreference.com:** the Thread support library and `<atomic>` pages | API reference for every lesson | CC-BY-SA 3.0 / GFDL; cite and summarize |
| **C++ Core Guidelines, section CP** (isocpp.github.io) | Rules and advice; the base for "find the bug" questions | MIT-style; quotable |
| **Working draft** (eel.is/c++draft: [thread], [atomics], [intro.multithread]) | The exact memory-model wording | Open draft |
| **Microsoft Learn:** the STL `<thread>`, `<atomic>`, `<execution>` docs | Notes on the MSVC we actually run | Docs |
| **Preshing on Programming** (acquire/release, lock-free, memory reordering) | The clearest explanations of memory ordering | Blog; summarize |
| **Paul McKenney, *Is Parallel Programming Hard…?*** (free book) | Deeper theory: RCU, hazard pointers, scalability | CC-BY-SA |
| **Herb Sutter, "atomic<> Weapons"; CppCon talks** (e.g. on lock-free and `jthread`) | Video lectures as optional extras | Links only |
| **Hans Boehm / WG21 papers** (memory model, `memory_order_consume`, `jthread` P0660) | Rationale and history | Open papers |
| **Rainer Grimm's blog (modernescpp)** | Worked examples of C++20 sync primitives | Blog; summarize |
| SELA slides, Parts 3–4 (local) | Coverage check only | Copyrighted; summarize, at most 2-sentence quotes |

Paid books (Williams, *C++ Concurrency in Action*) are not used unless you have a copy in `library/`.

## 4. Proposed content: 15 days × 75 min, about 190 questions, about 50 runnable programs
| Day | Topic |
|---|---|
| 1 | Why concurrency; threads vs. tasks; hardware basics (cores, caches, false sharing) at the level C++ needs |
| 2 | `std::thread` / `jthread`: launch, join/detach, passing arguments (copies, `std::ref`), ownership, `stop_token` |
| 3 | Data races vs. race conditions; `mutex`, `lock_guard`, `unique_lock`, `scoped_lock` |
| 4 | Deadlock: the 4 conditions, `std::lock`/`scoped_lock`, lock ordering, `try_lock`, `recursive_mutex` and why to avoid it |
| 5 | `condition_variable`: waiting with a predicate, spurious wakeups, lost wakeups; a bounded queue. **Week 1 exam.** |
| 6 | `shared_mutex` reader/writer locks; `call_once` / static-local initialization; thread-safe singleton and why DCLP broke |
| 7 | C++20 coordination: `latch`, `barrier`, `counting_semaphore`, `atomic::wait`/`notify` |
| 8 | Tasks: `async` (launch policies), `future`/`shared_future`, `promise`, `packaged_task`, exceptions across threads |
| 9 | Designing thread-safe data structures: interface races, a coarse- vs. fine-grained queue and map |
| 10 | Thread pools: a work queue, a `jthread`-based pool, futures for results, clean shutdown. **Week 2 exam.** |
| 11 | The memory model: happens-before, sequenced-before, synchronizes-with; why `volatile` isn't for threads |
| 12 | Atomics and memory order: seq_cst, acquire/release, relaxed; fences; `atomic_ref`; `atomic<shared_ptr>` |
| 13 | Lock-free programming: CAS loops, a lock-free stack, the ABA problem, hazard pointers / RCU (concepts), progress guarantees |
| 14 | Parallel algorithms (`std::execution::par`/`par_unseq`), performance (Amdahl's law, false sharing, contention), coroutines vs. threads (overview), testing and debugging (sanitizers, stress tests) |
| 15 | Best practices (Core Guidelines CP), senders/receivers (C++26 overview), capstone: a pipeline with a bounded queue, a pool and cancellation. **Week 3 exam and final.** |

**Question types:**
- concept and multiple-choice questions;
- "which outputs are possible?", including memory-order litmus tests;
- find the data race or deadlock in a snippet (checked against the Core Guidelines);
- cost and speedup calculations (Amdahl);
- **auto-graded code questions.**

**Auto-graded code:** tasks are designed so that correct synchronization gives one fixed output.
- Examples: totals and counters, order enforced by latches or condition variables, results collected through futures.
- A deadlock hits the 5-second limit and is reported.
- Racy output is never graded; it is taught through prediction questions.

## 5. Pipeline (when approved)
1. **topic-researcher:**
   - fetches and verifies the open sources above, plus the slides' Parts 3–4 as a secondary source;
   - writes summaries to `topics/cpp-concurrency_collection/sources/`.
2. **topic-analyst:**
   - subtopics, the coverage matrix and conflicts;
   - version flags: which features are C++17 / 20 / 23 / 26, and what MSVC supports.
3. **topic-study-programmer:**
   - the plan, the lessons, the weekly exams and the final;
   - `validate --run-code` on MSVC, run several times for the concurrency programs.
4. **Wrap-up:** import, add to the launcher, bundle in the APK, update the README, commit and push.

## 6. Decisions needed
1. **Length and pace:** 15 days × 75 min as proposed, or shorter (e.g. 10 days without days 14–15).
2. **Level:** start after `cpp-for-c-programmers` (it assumes RAII, lambdas, move semantics and smart pointers), or include a short refresher.
3. **Optional extras:** coroutines and C++26 senders/receivers as overviews only (proposed), or drop them.
4. **SELA slides:** use Parts 3–4 as a secondary source (proposed), or leave them out entirely.
5. **Slug:** `cpp-concurrency`, public on GitHub like the other courses.
