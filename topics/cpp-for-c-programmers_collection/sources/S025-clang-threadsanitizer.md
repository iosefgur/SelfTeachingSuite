---
id: S025
title: "Clang documentation — ThreadSanitizer"
authors: "LLVM Project / Clang team"
type: docs
location: "https://clang.llvm.org/docs/ThreadSanitizer.html"
published: "unknown (current Clang docs)"
accessed: 2026-11-20
reliability: A
subtopics: ["Concurrency basics", "Tooling: warnings, sanitizers, guidelines"]
---
## Overview
Official docs for ThreadSanitizer (TSan), the data-race detector. Complements S018 (ASan/UBSan). Directly relevant to C programmers migrating pthread code: it works on both pthread-based and C++11-thread code.

## Key concepts
- Compiler instrumentation + runtime library that detects **data races** at run time.
- Enable: compile **and link** with `-fsanitize=thread`; `-O1` or higher for usable speed; `-g` for file/line in reports.
- Overhead: typically 5×–15× slowdown and 5×–10× memory (about 5× + 1 MB per thread by default).
- Report "WARNING: ThreadSanitizer: data race" shows both conflicting accesses with stacks and where the threads were created.
- Platforms: 64-bit only — Linux (x86_64, aarch64, powerpc64/le), Darwin (arm64, x86_64), Android (aarch64, x86_64), FreeBSD, NetBSD; 32-bit not planned.
- Limitations: large virtual address mapping (`ulimit` issues); no static linking of libc/libstdc++, no non-PIE executables; all code should be instrumented — uninstrumented libraries can cause missed races or false positives; disabling ASLR on Linux can break it; not for production.
- Status: described as beta; works on large pthread-based C++ programs; C++11 threading supported with libc++.
- (ASan/TSan compatibility is not stated on this page; general knowledge says they can't be combined in one build — corroborate.)

## Definitions
| Term | Definition |
|---|---|
| Data race | Concurrent conflicting accesses (≥1 write) without synchronisation — UB in C and C++. |
| Instrumentation | Compiler-inserted code recording memory accesses and synchronisation events. |

## Worked examples
1. **Docs example:** two threads write a global `int` without synchronisation → TSan reports both writes and the thread creation site.
2. **Lab (our design):** build the race with `std::thread`, run under `-fsanitize=thread`, fix with `std::mutex`+`std::lock_guard` or `std::atomic<int>`, re-run clean.

## Common misconceptions / pitfalls
- "No crash means no race" — races are UB that may never show in tests; TSan finds them dynamically (only on executed paths).
- "`volatile` fixes the race" — TSan will still report it (see S001 CP.8).
- "TSan works with prebuilt uninstrumented libs" — may miss races / false positives.

## Notable quotes (≤ 2, attributed, with page/section)
- "ThreadSanitizer is in beta stage." — Clang docs, ThreadSanitizer (Current Status).

## Conflicts with other sources
None.

## Usefulness for teaching
Hands-on lab for subtopics 19 and 20. Easy to use, intermediate concepts.
