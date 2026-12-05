---
id: S014
title: "ThreadSanitizer - Clang documentation"
authors: "LLVM Project"
type: docs
location: "https://clang.llvm.org/docs/ThreadSanitizer.html"
published: "living docs (current Clang release)"
accessed: 2026-12-04
reliability: A
license: "LLVM documentation (Apache-2.0 with LLVM exception for the project - UNVERIFIED for docs); summarize and cite."
subtopics: ["D14 Testing and debugging (sanitizers)", "D04 Deadlock detection (lock-order inversion)", "D03 Data races"]
---
## Overview
Official description of ThreadSanitizer (TSan): the dynamic data-race detector the course can
only describe conceptually, because MSVC has no `/fsanitize=thread` (S013).

## Key concepts
- TSan = compiler instrumentation + run-time library; detects **data races**; also lock-order-inversion
  (deadlock) detection (`detect_deadlocks`, on by default) and thread-leak reports.
- Overhead about **5x-15x slowdown** and **5x-10x memory** (+1 MB per thread).
- Use: compile **and link** with `-fsanitize=thread`; `-O1` or higher for speed; `-g` for file/line in reports.
- Supported: Linux (x86_64, aarch64, ppc64), macOS, FreeBSD, NetBSD, Android - **Windows is not listed**;
  no 32-bit plans.
- Limitations: no static linking of libc/libstdc++; PIE required; code not compiled with TSan can cause missed
  races or false positives; not for production.
- Controls: `__has_feature(thread_sanitizer)`, `no_sanitize("thread")` attribute, ignorelists, suppression
  files via `TSAN_OPTIONS`.
- Report content: the two racing accesses (size, address, thread), stack traces of both, and where each thread was created.

## Definitions
| Term | Definition |
|---|---|
| dynamic race detection | Finding races in an actual execution by observing accesses and synchronization |
| suppression | Rule that hides matching TSan reports |

## Worked examples
- `clang++ -fsanitize=thread -g -O1 race.cpp` then run; report shows both conflicting accesses.

## Common misconceptions / pitfalls
- "TSan proves there are no races" - it reports races on executed paths only (stated in S010 CP.9 / prerequisite
  lesson; the Clang page itself does not state it - our wording).
- "Mixing instrumented and uninstrumented libraries is fine" - may miss races.
- "TSan works with MSVC" - no (S013).

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- Overhead: this page says 5x-15x slowdown / 5x-10x memory; S010 CP.9 says roughly 2-20x CPU / 5-10x memory.
  Same order of magnitude; do not test exact numbers.

## Usefulness for teaching
D14 testing section (concept questions: what TSan finds, its costs and limits). Students on MSVC use stress
tests, assertions and ASan instead (S013, S017).
