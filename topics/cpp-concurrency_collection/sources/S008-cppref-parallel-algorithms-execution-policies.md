---
id: S008
title: "Execution policies (seq, par, par_unseq, unseq); Algorithms library - parallel algorithms (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/execution_policy_tag_t ; https://en.cppreference.com/w/cpp/algorithm"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D14 Parallel algorithms (std::execution::par/par_unseq)"]
---
## Overview
How the C++17 parallel algorithms are selected with execution-policy objects, what each policy
allows the library to do, and which user code is then illegal.

## Key concepts
- Policies in `<execution>`, namespace `std::execution`: `seq` (`sequenced_policy`, C++17), `par`
  (`parallel_policy`, C++17), `par_unseq` (`parallel_unsequenced_policy`, C++17), `unseq` (`unsequenced_policy`, C++20).
  `std::is_execution_policy` (C++17). A *parallel algorithm* is an algorithm overload with an `ExecutionPolicy`
  template parameter.
- **seq**: calling thread; element-access calls indeterminately sequenced. **par**: calling thread or library
  threads; calls on one thread indeterminately sequenced - locks are allowed (parallel forward progress).
  **par_unseq**: may be parallelized, vectorized and migrated between threads; calls unsequenced - only weakly
  parallel progress. **unseq**: single thread, vectorized.
- **Vectorization-unsafe operations** are forbidden under `par_unseq`/`unseq`: allocating/deallocating memory,
  acquiring mutexes, non-lock-free atomics, other synchronization.
- Any policy may fall back to sequential execution if resources are lacking.
- An element-access function exiting via an exception under a standard policy calls `std::terminate`.
- The programmer must avoid data races and deadlocks; no execution order is guaranteed.
- `std::reduce` (C++17) is like `accumulate` but out of order; `transform_reduce` (C++17) maps then reduces
  out of order (so the operation should be associative/commutative - our inference, not stated on the page).
- Parallel algorithms may copy elements arbitrarily if they are trivially copy constructible and destructible.

## Definitions
| Term | Definition |
|---|---|
| execution policy | Tag object selecting how an algorithm may parallelize |
| unsequenced | Calls may interleave even on one thread |
| vectorization-unsafe | Operation that synchronizes with other code (locks, allocation) |

## Worked examples
- Race: `for_each(par, ...)` doing `v.push_back(...)` on a shared vector - data race.
- Fixed: `for_each(par, ...)` with `lock_guard` around `++x` - correct.
- Wrong: same lock under `par_unseq` - `lock()` is vectorization-unsafe (may deadlock).
- Wrong: spinning on an atomic that another iteration must set can deadlock under `par`.

## Common misconceptions / pitfalls
- `par` guarantees threads - it permits, not requires, parallelism (and MSVC parallelizes only some algorithms, S013).
- Exceptions from a parallel algorithm propagate like in `seq` - they call `std::terminate`.
- `par_unseq` is "par but faster" - it forbids locks and allocation in the callback.
- `reduce` gives the same result as `accumulate` for any operation - only for associative/commutative ones (inference).

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- None. S012/S013 add the MSVC details (Windows thread pool; not every algorithm is parallelized).

## Usefulness for teaching
Primary for the parallel-algorithm part of D14. Deterministic outputs are possible with `reduce` over
integers with `+`.
