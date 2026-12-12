---
id: S014
title: "MSVC warning levels (/W4, /WX, /wd) and MSVC AddressSanitizer (/fsanitize=address) on Microsoft Learn"
authors: "Microsoft"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/build/reference/compiler-option-warning-level ; https://learn.microsoft.com/en-us/cpp/sanitizers/asan"
published: "warning-level page metadata 2022-02-18; ASan page metadata 2026-07-09"
accessed: 2026-12-11
reliability: A
subtopics: ["compiler warnings", "MSVC /W4", "sanitizers", "AddressSanitizer", "per-compiler flags"]
---
## Overview
Compiler-side documentation for the two features that CMake projects typically switch on through `target_compile_options`. Both pages were fetched and returned as full text and were read directly. GCC/Clang warning options (-Wall -Wextra -Wpedantic, -fsanitize=address,undefined) were NOT fetched; teach those from another source or mark unsourced.

## Key concepts
- **Warning levels** — /W0 (= /w) none; /W1 severe, the default for the bare command-line compiler; /W2; /W3 production-quality, the IDE default; /W4 adds informational warnings and is recommended by Microsoft for new projects as lint-like checking; /Wall adds warnings that are off by default (noisy; can fire inside system headers). /WX treats all warnings as errors (the linker has its own /WX). Per warning: /wdNNNN suppress, /weNNNN make error, /woNNNN report once, /wLNNNN set level (e.g. /w34326). Last one among the per-warning options wins. `#pragma warning` in code is unaffected by /w. /Wv:ver hides warnings added after a compiler version, for migrations.
- **Warning options are stored in a PCH**, and using the PCH re-applies them unless a different warning option is given.
- **ASan on MSVC** — enable with `/fsanitize=address` (VS 2019 16.9+); x86 and x64 on Windows 10+. Compatible with /Od, /O1, /O2, /O2 /GL, static and dynamic CRTs (/MT /MTd /MD /MDd), EXE and DLL. NOT compatible with edit-and-continue (/ZI), incremental linking (/INCREMENTAL), /RTC runtime checks; not PGO; not for production. Debug info (/Zi) is needed for readable stacks. Libraries are linked automatically; if the optional VS component is missing you get LNK1356 (cannot find clang_rt.asan_dynamic-i386.lib). Detects heap/stack/global buffer overflow, use-after-free, double free, use-after-scope, alloc/dealloc mismatch and more. `ASAN_SAVE_DUMPS=file.dmp` writes a crash dump. stack-use-after-scope is always on; stack-use-after-return needs an extra compiler option.
- **CMake relevance** — the page's CMake guidance is Visual Studio's preset route (CFLAGS/CXXFLAGS `/fsanitize=address` in a preset's environment) plus: comment out the `CMAKE_MSVC_DEBUG_INFORMATION_FORMAT` line that selects EditAndContinue, because /ZI breaks ASan. A plain CMake equivalent is `target_compile_options(t PRIVATE /fsanitize=address)` and, to avoid /ZI, `CMAKE_MSVC_DEBUG_INFORMATION_FORMAT` set to ProgramDatabase (the variable named on the page; its documentation was not fetched).
- **CMake default flags caveat (not on these pages)** — CMake's default CMAKE_CXX_FLAGS for MSVC includes /W3, so appending /W4 can print cl warning D9025 "overriding /W3 with /W4"; known practice, UNVERIFIED here; to be confirmed in another source (e.g. CMake docs/issues).

## Definitions
| Term | Definition |
|---|---|
| Warning level | 0-4 filter of MSVC diagnostics by severity |
| Shadow bytes | ASan metadata marking which memory is valid, redzone, freed |
| Edit and Continue (/ZI) | Debug format allowing live edits; incompatible with ASan |

## Worked examples
1. Per-compiler warnings (reusing S012 idiom): `target_compile_options(app PRIVATE $<$<CXX_COMPILER_ID:MSVC>:/W4 /permissive->)` — the `/permissive-` part is not from these pages.
2. The Microsoft example: a global `int x[100]` written at `x[100]` compiled with `cl /fsanitize=address /Zi` yields "global-buffer-overflow ... WRITE of size 4" with the variable name, size 400, and shadow byte 0xf9 (right-side global redzone). A good lesson exercise.
3. Suppress one noisy warning only for a file/target: `/wd4251` style (number is only an example of the syntax pattern, not from the page).

## Common misconceptions / pitfalls
- "/W4 + /WX in every build is free": third-party headers then break builds; use SYSTEM include dirs (S010) or /external options (not fetched).
- Enabling ASan in a Debug config that still uses /ZI, /RTC1 or /INCREMENTAL fails or misbehaves.
- ASan runtime DLL must be findable at run time on machines without VS (general knowledge, the page does not discuss it in the fetched text).

## 3.x vs 4.x
Not CMake-specific. Nothing on these pages differs between CMake versions.

## Notable quotes
"We recommend that you use this option [/W4] to provide lint-like warnings." (warning-level page, /W4 row)

## Conflicts with other sources
None found. Other sources not yet fetched for GCC/Clang.

## Usefulness for teaching
Day 6-7 (quality tooling). Beginner-friendly, concrete ASan demo. Gap: GCC/Clang flags, UBSan (MSVC lacks it per page), CMake-side idioms for presets/INTERFACE warnings targets.
