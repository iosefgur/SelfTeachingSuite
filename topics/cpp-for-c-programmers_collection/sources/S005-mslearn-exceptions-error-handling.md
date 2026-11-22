---
id: S005
title: "Modern C++ best practices for exceptions and error handling"
authors: "Microsoft (Microsoft Learn, C++ docs team; author field TylerMSFT)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/cpp/errors-and-exception-handling-modern-cpp"
published: "2024-03-22 (ms.date)"
accessed: 2026-11-20
reliability: A
subtopics: ["Error handling: exceptions, error codes, optional/expected", "Classes, constructors/destructors & RAII"]
---
## Overview
Microsoft's guidance on why modern C++ prefers exceptions to C-style error codes, with basic rules, performance discussion, exceptions vs assertions, and the relation to Windows SEH and `noexcept`. Directly contrasts C patterns (return codes, `errno`-like globals such as `GetLastError`, COM `HRESULT`).

## Key concepts
- **Two error categories** — logic errors (programming mistakes, e.g. index out of range) vs runtime errors beyond the programmer's control (e.g. network unavailable).
- **Problem with C-style codes** — the caller may silently ignore a returned code or a global error variable, leading to crashes or wrong results.
- **Why exceptions** — they cannot be silently ignored (unhandled → program stops); they jump to the frame able to handle them without every intermediate layer cooperating; stack unwinding destroys all in-scope objects; detection and handling are cleanly separated.
- **No `finally`** — C++ relies on RAII for cleanup during unwinding.
- **Basic guidelines** — `assert` for conditions that must always hold (bugs); exceptions for errors that can occur in correct code (input validation, file not found); consider error codes in performance-critical loops where detection and handling are tightly coupled; give every function one of the three guarantees (no-fail/`noexcept`, strong, basic); throw by value, catch by reference; don't catch what you can't handle; derive custom exceptions from `std::exception`; never let exceptions escape destructors or deallocation functions; don't use dynamic exception specifications (`throw(type)`), use `noexcept`.
- **Performance** — minimal cost when nothing is thrown; throwing costs roughly a function call's worth of unwinding work per frame; only significant on memory-constrained systems or hot loops with frequent errors; measure.
- **If no handler** is found, `std::terminate` is called.

## Definitions
| Term | Definition |
|---|---|
| Stack unwinding | Destroying automatic objects of each exited frame while an exception propagates to its handler. |
| Strong guarantee | If an operation throws, program state is unchanged (commit-or-rollback). |
| Basic guarantee | If an operation throws, no leaks and invariants hold, but state may have changed. |
| No-fail (`noexcept`) | The operation never throws. |

## Worked examples
1. `void MyFunc(int c) { if (c > numeric_limits<char>::max()) throw invalid_argument("MyFunc argument too large."); }` caught in `main` with `catch (invalid_argument& e) { cerr << e.what(); }`.
2. Contrast: a C function returning `-1` and setting a global error, caller forgets to check → continues on bad data.

## Common misconceptions / pitfalls
- "Exceptions are always slow" — near-zero cost on the non-throwing path.
- "Use exceptions for bugs like null derefs" — use `assert` for programming errors.
- "C++ needs `finally` for cleanup" — RAII does it.
- "Catch by value" — catch by reference (avoids slicing/copies).
- "Throwing from a destructor is fine" — must not.

## Notable quotes (≤ 2, attributed, with page/section)
- "In modern C++, in most scenarios, the preferred way to report and handle both logic errors and runtime errors is to use exceptions." — Microsoft Learn, intro. (Note: the same page later advises asserts, not exceptions, for logic errors that indicate bugs.)

## Conflicts with other sources
- More exception-centric than S001 (E.25–E.28 for no-exception environments) and S014 (`std::expected`, value-based errors in C++23). Internal tension: intro says exceptions for logic errors; "Exceptions vs assertions" says assert for conditions that indicate bugs. Teach both, flag as design choice.

## Usefulness for teaching
Main source for the "error codes vs exceptions" lesson; pair with S014 for `optional`/`expected` and S001 for no-exception policies (embedded/kernels, which C programmers often come from). Intermediate.
