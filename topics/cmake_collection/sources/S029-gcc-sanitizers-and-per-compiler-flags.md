---
id: S029
title: "GCC Instrumentation Options (-fsanitize=...) plus per-compiler warning/sanitizer flags reused from the cpp-for-c-programmers collection"
authors: "Free Software Foundation / GCC project; LLVM project; Microsoft Learn (via other collection)"
type: docs
location: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html ; reused by path: topics/cpp-for-c-programmers_collection/sources/S018-clang-sanitizers.md, S019-gcc-warning-options.md, S034-msvc-clang-tidy-tooling.md"
published: "unknown (current GCC docs)"
accessed: 2026-12-11
reliability: A
subtopics: ["compiler warnings", "sanitizers", "UBSan", "per-compiler flags", "generator expressions for compiler selection"]
---
## Overview
GCC's sanitizer flags (read through WebFetch extraction, a small model's summary, not verbatim). Together with the three cpp-for-c-programmers sources (cited by path; they cover Clang ASan/UBSan, GCC warnings, MSVC /W4 and /fsanitize=address) this answers gap (a): which flags exist per compiler. The CMake side (choosing flags per compiler) is in S012 (`$<CXX_COMPILER_ID:...>`, `$<COMPILE_LANG_AND_ID:...>`) and S010 (`target_compile_options`).

## Key concepts
- **-fsanitize=address** — finds out-of-bounds and use-after-free; also turns on use-after-scope detection; cannot be combined with `-fsanitize=thread`. Runtime options via `ASAN_OPTIONS`.
- **-fsanitize=undefined (UBSan)** — a group: shift, integer-divide-by-zero, unreachable, vla-bound, null, return (C++), signed-integer-overflow, bounds, alignment, object-size, nonnull-attribute, bool, enum, vptr, pointer-overflow, builtin. `float-divide-by-zero` and `float-cast-overflow` are NOT in the group. Options via `UBSAN_OPTIONS`.
- **-fsanitize=thread / leak** — thread cannot be combined with address or leak.
- **Recovery** — `-fno-sanitize-recover` reports first error and exits non-zero; most UBSan checks continue by default. `-fsanitize-trap` emits a trap instruction instead of calling libubsan (not for vptr); `-fsanitize-undefined-trap-on-error` is deprecated alias of `-fsanitize-trap=all`.
- **Page does not mention Windows/MinGW** support; the page also does not explicitly say the flag must be passed at link time (S018 for Clang says compile and link; in CMake pass it with `target_link_options` too).
- **Per-compiler selection summary (from S018/S019/S034 + this page)**
  | Compiler | Warnings | Sanitizers |
  |---|---|---|
  | MSVC (cl) | `/W4 /permissive-`, `/WX`, `/wdNNNN` | `/fsanitize=address` only (no UBSan, TSan) |
  | GCC | `-Wall -Wextra -Wpedantic` (+ `-Wshadow -Wconversion`...) `-Werror` | `-fsanitize=address,undefined` (+ thread separately) |
  | Clang | same as GCC; clang-cl accepts MSVC-style flags | `-fsanitize=address,undefined` |
- **CMake pattern (our synthesis)** — `target_compile_options(t PRIVATE $<$<CXX_COMPILER_ID:MSVC>:/W4> $<$<CXX_COMPILER_ID:GNU,Clang,AppleClang>:-Wall -Wextra>)`; sanitizers via both `target_compile_options` and `target_link_options`, behind an `option()`.

## Definitions
| Term | Definition |
|---|---|
| UBSan | Compiler instrumentation that reports undefined behaviour (overflow, bad shift, null...) at run time |
| Trap mode | Check failure executes a trap instruction; no sanitizer runtime library needed |

## Worked examples
Debug-sanitizer line (from S018): `clang++ -std=c++20 -g -O1 -fno-omit-frame-pointer -fsanitize=address,undefined -Wall -Wextra`. For MSVC use `cl /W4 /permissive- /fsanitize=address /Zi` (S034).

## Common misconceptions / pitfalls
- `-fsanitize=undefined` is not "everything": float checks are separate.
- ASan with TSan/LSan combinations are rejected by GCC.
- MSVC has no UBSan; on Windows use clang-cl or MinGW/Clang for it (not verified here).

## Notable quotes
none.

## Conflicts with other sources
none found; the GCC page says recovery is on by default for most UBSan checks, consistent with S018 ("report and continue").

## Usefulness for teaching
Warnings/sanitizers day (portable flags via generator expressions). Gap: GCC on Windows (MinGW) sanitizer support unverified; not probed locally (no GCC/Clang installed checked).
