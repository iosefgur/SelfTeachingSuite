---
id: S016
title: "Preshing on Programming - An Introduction to Lock-Free Programming; Double-Checked Locking is Fixed In C++11"
authors: "Jeff Preshing"
type: web
location: "https://preshing.com/20120612/an-introduction-to-lock-free-programming/ ; https://preshing.com/20130930/double-checked-locking-is-fixed-in-cpp11/"
published: "2012-06-12; 2013-09-30"
accessed: 2026-12-04
reliability: B
license: "Personal blog, all rights reserved (assumed); summarize only."
subtopics: ["D06 Thread-safe singleton and DCLP", "D13 Lock-free programming: definition, CAS loops, ABA"]
---
## Overview
Two practical articles: what "lock-free" actually means and which techniques it needs, and how
C++11 atomics make the double-checked locking pattern correct.

## Key concepts
- **Lock-free definition**: a property of the code, not of using no mutex - "lock" refers to the possibility of
  locking up the whole application (deadlock, livelock, unbounded stalls). Academic form: in an infinite
  execution, infinitely often some method call finishes. Consequence: suspending one thread cannot stop the
  others from progressing (useful for interrupt handlers, real-time). Operations that block by design (pop on
  an empty queue) do not disqualify the rest.
- **Techniques**: atomic RMW (needed even on one core), CAS loops (copy, compute, try to publish, retry), the ABA
  problem as a CAS-loop hazard, sequential consistency (C++11 default ordering, at a cost), explicit memory
  ordering (fences, acquire/release) when not seq_cst; x86 is more forgiving than PowerPC/ARM.
- **DCLP before C++11**: without a synchronizes-with relation a second thread could see a non-null instance
  pointer without the constructor's writes; the lock does not help because the fast path skips it.
- **DCLP in C++11** - three correct forms: (1) relaxed load + acquire fence on the fast path, release fence +
  relaxed store when creating; (2) acquire load / release store (same machine code as fences on x86, ARMv6/7,
  PowerPC); (3) default seq_cst atomics - simplest, but heavier (`xchg` store on x64).
- **Magic statics**: C++11 makes `static Singleton instance;` thread-safe; compilers typically implement it with
  DCLP internally. The author noted it did not work in Visual Studio 2012 (time of writing); MSVC supports it since
  VS 2015 (S013).

## Definitions
| Term | Definition |
|---|---|
| lock-free | Some thread always completes an operation in finite time, regardless of other threads' scheduling |
| DCLP | Check pointer, lock, check again, create - the double-checked locking pattern |

## Worked examples
- CAS-loop push with `_InterlockedCompareExchange` (Windows intrinsic) - same structure as S007's C++ version.
- Singleton `getInstance()` in the three C++11 forms above.

## Common misconceptions / pitfalls
- "Lock-free = no mutex" - a spin loop that can be blocked by one suspended thread is not lock-free.
- "DCLP is fine with a plain pointer, because the lock orders the writes" - the fast path is unsynchronized.

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- The DCLP article reports magic statics broken in Visual Studio 2012; S013 shows thread-safe statics on by
  default since VS 2015. Not a conflict for today's MSVC; note the history only.

## Usefulness for teaching
Secondary for D06 (with S024, S010 CP.110-111) and D13 (with S017, S007, S023).
