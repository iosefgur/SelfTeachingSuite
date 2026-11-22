---
id: S018
title: "Clang documentation — AddressSanitizer; UndefinedBehaviorSanitizer"
authors: "LLVM Project / Clang team"
type: docs
location: "https://clang.llvm.org/docs/AddressSanitizer.html ; https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html"
published: "unknown (current Clang docs)"
accessed: 2026-11-20
reliability: A
subtopics: ["Tooling: warnings, sanitizers, guidelines", "Undefined behaviour, aliasing & object lifetime"]
---
## Overview
Official Clang docs for the two most useful runtime checkers. Both apply equally to C and C++; for a C programmer they are the bridge from "valgrind/printf debugging" to routinely testing C++ code under instrumentation. (GCC supports the same `-fsanitize=` flags; GCC docs not read — corroborate.)

## Key concepts
### AddressSanitizer (ASan)
- Compiler instrumentation + runtime library detecting: out-of-bounds access on heap, stack and globals; use-after-free; use-after-return (default on Linux); use-after-scope; double-free / invalid free; memory leaks (via LeakSanitizer, experimental per docs).
- Enable: compile **and link** with `-fsanitize=address` (link with clang/clang++); add `-O1` or higher, `-g`, `-fno-omit-frame-pointer` for good stack traces.
- Typical slowdown ≈ 2×; more memory (up to ~3× stack); reserves a large virtual address range (16+ TB on 64-bit); no static linking of executables.
- Stops at the first error; report shows the bad access, where the memory was freed and where it was allocated.
- Testing tool, not a production hardening runtime.
- Platforms: Linux, macOS, iOS Simulator, Android, NetBSD, FreeBSD, Windows 8.1+ (less mature).
### UndefinedBehaviorSanitizer (UBSan)
- `-fsanitize=undefined`; small runtime cost. Checks include: `signed-integer-overflow`, `alignment`, `null`, `shift`, `bounds` (statically known bounds), `float-cast-overflow`, and `vptr` (wrong dynamic type / object outside lifetime; separate from the `undefined` group, needs RTTI).
- Individual checks on/off with `-fsanitize=` / `-fno-sanitize=`.
- Default: report and continue; `-fno-sanitize-recover=` aborts; `-fsanitize-trap=` traps without a runtime; `-fsanitize-minimal-runtime` for production-oriented use.
- Strict aliasing violations are not listed among UBSan checks.

## Definitions
| Term | Definition |
|---|---|
| Sanitizer | Compiler-inserted runtime checks + runtime library that detect a class of bugs during execution. |
| Shadow memory | ASan's mapping recording which bytes are addressable (implied by its virtual memory use; corroborate). |
| Use-after-scope | Accessing a stack object via pointer after its enclosing block ended. |

## Worked examples
1. **ASan:** program does `int* array = new int[100]; delete[] array; return array[argc];` → "ERROR: AddressSanitizer: heap-use-after-free" with free/alloc stacks.
2. **UBSan:** `int k = 0x7fffffff; k += argc;` compiled with `clang++ -fsanitize=undefined` → "runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'".
3. **Typical debug build (our recommendation, from flags above):** `clang++ -std=c++20 -g -O1 -fno-omit-frame-pointer -fsanitize=address,undefined -Wall -Wextra`.

## Common misconceptions / pitfalls
- "Compile-only flag is enough" — must also link with the sanitizer.
- "Sanitizers find all UB" — only instrumented classes (e.g. no strict-aliasing check; bounds only when known).
- "ASan is for production" — test-only.
- "UBSan stops on error by default" — it continues unless `-fno-sanitize-recover`.
- "`vptr` is in `-fsanitize=undefined`" — it's a separate check.

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
None.

## Usefulness for teaching
Tooling lesson and lab exercises (deliberately buggy programs). Easy to adopt; intermediate understanding. Gaps: ThreadSanitizer not read (relevant to concurrency lesson) — candidate request; MSVC `/fsanitize=address` not covered.
