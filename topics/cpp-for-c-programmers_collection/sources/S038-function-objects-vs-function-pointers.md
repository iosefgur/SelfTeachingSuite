---
id: S038
title: "C++ Core Guidelines T.40 (function objects vs function pointers) with cppreference Lambda expressions"
authors: "Stroustrup & Sutter (eds.), C++ Core Guidelines; cppreference.com contributors"
type: docs
location: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines (rule T.40) ; https://en.cppreference.com/w/cpp/language/lambda"
published: "unknown (living documents)"
accessed: 2026-12-11
reliability: A
subtopics: ["Iterators, algorithms & lambdas", "Templates & concepts (generic programming)", "Inheritance, virtual functions & vtables (vs C function-pointer tables)"]
---
## Overview
Answers RR-006(b): the performance claim comes from T.40; that simple function objects are easy to inline comes from *A Tour of C++* (3rd ed., §7.3.2, PDF p. 108, `library/Bjarne Stroustrup/`).

## Key concepts
- **T.40 "Use function objects to pass operations to algorithms"** — function objects can carry more information through an interface than a plain function pointer, and "in general, passing function objects gives better performance than passing pointers to functions". The rule's example marks `sort(v, greater)` (pointer to function) "potentially slow", versus `sort(v, [](double x,double y){return x>y;})` or `std::greater{}`; for `find_if` a lambda "carries the needed data" while a plain function is "inflexible".
- **Closure type** (cppreference Lambda) — each lambda expression has a unique unnamed class type; a captureless lambda has a conversion to a function pointer (with C++ language linkage) whose effect equals calling the closure's `operator()`. The page says nothing about inlining.
- **Why they are fast** — *A Tour of C++* (3rd ed., §7.3.2, PDF p. 108, `library/Bjarne Stroustrup/`) states that for a simple function object inlining is simple, so calling it is far more efficient than an indirect function call. **Why the compiler can do so (our explanation)** — the callee is part of the template argument type (the unique closure/functor type), so the call target is known at compile time; a function-pointer parameter has one type for all targets, so the target is a runtime value unless the compiler inlines or specializes the caller. Treat as a plausible explanation, corroborated qualitatively by S029/S030 on direct vs indirect calls; no measured numbers.

## Definitions
| Term | Definition |
|---|---|
| Function object | Object with `operator()`; includes lambdas and `std::greater{}` |
| Closure type | Compiler-generated unique class of a lambda |

## Worked examples
`std::sort(v.begin(), v.end(), [](double a, double b){ return a > b; });` vs C `qsort(v, n, sizeof *v, cmp)` with a function-pointer comparator (qsort listed on the algorithms page, S036): the first can be compiled with the comparison inlined, the second calls through a pointer unless the compiler optimizes across the call.

## Common misconceptions / pitfalls
- "Lambdas are always faster" — T.40 says "in general"; function-pointer calls can also be inlined with optimization/LTO.
- `std::function` type-erases and generally gives up the compile-time target (general knowledge, not sourced here).

## Notable quotes
- "In general, passing function objects gives better performance than passing pointers to functions." — C++ Core Guidelines, T.40.

## Conflicts with other sources
none found.

## Usefulness for teaching
ST10 (L08): state the claim as a guideline with the hedge; keep the mechanism qualitative. Do not test numeric speedups.
