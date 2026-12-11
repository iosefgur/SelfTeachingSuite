---
id: S034
title: "MSVC diagnostics (/W4, /permissive-, /fsanitize=address, /analyze) and clang-tidy check families"
authors: "Microsoft Learn; LLVM project (clang-tidy docs)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/build/reference/compiler-option-warning-level ; https://learn.microsoft.com/en-us/cpp/build/reference/permissive-standards-conformance ; https://learn.microsoft.com/en-us/cpp/sanitizers/asan ; https://learn.microsoft.com/en-us/cpp/build/reference/analyze-code-analysis ; https://clang.llvm.org/extra/clang-tidy/checks/list.html"
published: "Microsoft pages updated 2022-2026; clang-tidy list: unknown (versioned, current)"
accessed: 2026-12-11
reliability: A
subtopics: ["Tooling: warnings, sanitizers, Core Guidelines", "Undefined behaviour, aliasing & object lifetime", "Casts: named casts vs C casts", "Compilation model: headers, ODR, modules"]
---
## Overview
Answers RR-002. MSVC-side equivalents of the GCC/Clang flags in S018/S019, plus the clang-tidy check catalogue (only the first 100k characters of the list page were read, so the `modernize-*`/`cppcoreguidelines-*` names below are the alphabetical first ~25 of each, not complete).

## Key concepts
- **/W levels** — `/w`/`/W0` none; `/W1` severe (default for command-line `cl`); `/W3` production-quality (default in the IDE); `/W4` adds informational "lint-like" warnings and is recommended for new projects; `/Wall` adds warnings off by default; `/WX` treats warnings as errors; `/wdNNNN`, `/weNNNN`, `/w1NNNN`..`/w4NNNN` suppress / promote to error / set level per warning.
- **/permissive-** — standards-conformance mode (VS 2017+). Rejects non-standard constructs: e.g. `default` as an identifier, `for each` in native code, qualified names in member declarations (`void A::f(){}` inside class A), initializing several union members, scoped enum as array bound, unqualified calls to members of dependent bases in templates (two-phase lookup), ambiguous `?:` operands. On by default in new VS projects since 15.5; implied by `/std:c++latest` and by `/std:c++20` (from 16.11); required for C++20 modules. `/permissive` (no dash) re-enables extensions. Also sets `/Zc:referenceBinding`, `/Zc:strictStrings`, `/Zc:rvalueCast`, `/Zc:ternary`. Does not flag `__declspec`, pragmas or SEH.
- **/fsanitize=address** — AddressSanitizer in MSVC since VS 2019 16.9; x86/x64 on Windows only. Detects alloc/dealloc and new/delete type mismatches, double free, heap/stack/global buffer overflow, use after free, stack-use-after-scope/return (the latter needs an extra option), memcpy/strncat overlap, etc., advertised with zero false positives. Works with `/Od`..`/O2`, static or dynamic CRT, EXE or DLL; needs debug info for good stacks; incompatible with edit-and-continue (`/ZI`), incremental linking and `/RTC`; no PGO; not for production. Crash dumps via `ASAN_SAVE_DUMPS`. MSVC lacks thread/leak/memory/undefined sanitizers (listed as future wishes) — so no direct UBSan/TSan equivalent here (cf. S018, S025).
- **/analyze** — static analysis (off by default, `/analyze-` to disable). Options include `/analyze:only`, `/analyze:quiet`, `/analyze:max_paths N` (default 256), `/analyze:ruleset`, SARIF/XML logs. Plug-in `EspXEngine.dll` with extensions incl. `CppCoreCheck.dll` (C++ Core Guidelines violations) and `ConcurrencyCheck.dll`, enabled via the `Esp.Extensions` environment variable.
- **clang-tidy** — check families (prefixes): abseil, altera, android, boost, bugprone, cert, clang-analyzer, concurrency, cppcoreguidelines, darwin, fuchsia, google, linuxkernel, llvm, llvmlibc, misc, modernize, mpi, objc, openmp, performance, portability, readability. Examples for this course: `cppcoreguidelines-no-malloc`, `-owning-memory`, `-pro-type-cstyle-cast`, `-pro-type-reinterpret-cast`, `-pro-type-const-cast`, `-pro-bounds-pointer-arithmetic`, `-pro-bounds-array-to-pointer-decay`, `-avoid-goto`, `-macro-usage`, `-init-variables`, `-pro-type-member-init`; `modernize-use-auto`, `-make-unique`, `-make-shared`, `-avoid-c-arrays`, `-avoid-c-style-cast`, `-deprecated-headers`, `-loop-convert`, `-macro-to-enum`, `-pass-by-value`, `-use-bool-literals`. (Not read: `modernize-use-nullptr`, `-use-override`, etc. exist further down the alphabet.)

## Definitions
| Term | Definition |
|---|---|
| Conformance mode | Compiler mode rejecting vendor extensions that violate the standard |
| Ruleset | Set of analysis rules/actions used by `/analyze` |
| Check family | Prefix grouping of clang-tidy checks |

## Worked examples
1. **Small ASan demo** (Microsoft's, paraphrased): global `int x[100]; ... x[100] = 5;` compiled with `cl /fsanitize=address /Zi file.cpp` reports `global-buffer-overflow`, WRITE of size 4, right of global `x` (400 bytes).
2. **Dependent base lookup** under `/permissive-`: inside `template<class T> struct D : B<T>`, an unqualified call `f()` fails (C3861); fix with `this->f()` or `using B<T>::f;`.
3. Command lines (our synthesis): `cl /std:c++20 /W4 /permissive- /WX /fsanitize=address /Zi prog.cpp` vs GCC/Clang `-Wall -Wextra -fsanitize=address,undefined`.

## Common misconceptions / pitfalls
- `/W4` is not `/Wall`; `/Wall` is very noisy on system headers.
- ASan flags are incompatible with `/ZI`, `/RTC1`, `/INCREMENTAL`, which are Debug defaults in Visual Studio.
- clang-tidy `cppcoreguidelines-*` checks are a subset of the Guidelines (S001), not full enforcement.

## Notable quotes
- "We recommend that you use this option to provide lint-like warnings." — Microsoft Learn, /W4 entry (warning-level page).

## Conflicts with other sources
none found. GCC/Clang use `-Wall -Wextra -fsanitize=...` (S019, S018); MSVC numbering and defaults differ as above.

## Usefulness for teaching
ST15/ST20, plus a Windows-toolchain sidebar. Beginner–intermediate. Gap: clang-tidy usage (`.clang-tidy` file, `--checks=`) and the individual check pages were not read.
