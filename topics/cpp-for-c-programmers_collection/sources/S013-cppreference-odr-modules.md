---
id: S013
title: "cppreference.com — Definitions and ODR; Modules (since C++20)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/definition ; https://en.cppreference.com/w/cpp/language/modules"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Compilation model: headers, ODR, modules", "Templates & concepts"]
---
## Overview
The rules that explain why C++ headers can contain class definitions, inline functions and templates while C headers can't contain function bodies — the One Definition Rule — plus the C++20 module system that aims to replace textual `#include`. Important because C programmers know the preprocessor/linker model well and need to see what C++ adds to it.

## Key concepts
### Declarations vs definitions & ODR
- Every declaration is a definition except: function declarations without body, `extern` without initializer, non-inline static data member declarations in a class, forward class declarations, opaque enum declarations, typedef/using aliases, `static_assert`, using-directives, etc. (`inline static int x;` in a class *is* a definition, C++17).
- **ODR in one TU**: at most one definition of any variable, function, class, enum, concept or template.
- **ODR across the program**: every odr-used *non-inline* function/variable has exactly one definition in the whole program (violations: UB, no diagnostic required — usually a linker error).
- **Multiple identical definitions allowed** across TUs for: inline functions and inline variables (C++17), class types, enums, templates — provided each is in a different TU, token-for-token identical, with the same name-lookup results (this is why they can live in headers). Violation: ill-formed, NDR.
- Member functions defined inside a class body are implicitly inline.
- **odr-use** (informal): reading a non-constant variable, writing it, taking its address or binding a reference to it; calling a function or taking its address. An odr-used entity needs a definition (e.g. a `static const int` member passed by `const&` needs an out-of-class definition pre-C++17).
### Modules (C++20)
- `export module A;` starts a primary module interface unit; `export` marks what importers see; unexported names have module linkage (two modules may each have their own internal `f`).
- `import A;` (and `export import A;` to re-export). Imports come right after the module declaration.
- **Global module fragment** — `module;` followed by `#include` of legacy headers before `export module X;`; only preprocessor directives allowed there.
- **Header units** — `import <iostream>;` imports a header; its macros *are* visible, and macros defined before the import do not affect it.
- **Partitions** — `export module A:B;`, `module A:C;`, imported inside A with `import :C;`.
- **Private module fragment** — `module : private;` hides implementation in single-file modules.
- **Ownership/ODR** — an entity attached to a named module can only be defined there; `extern "C++"`/language-linkage declarations aren't attached to the module.
- **C++23** — standard library modules `std` and `std.compat` (`import std;`), feature macro `__cpp_lib_modules`.
- Not covered on the page: build-time benefits, toolchain support status (corroborate before teaching).

## Definitions
| Term | Definition |
|---|---|
| Translation unit (TU) | A source file after preprocessing (all `#include`s expanded). |
| ODR | One Definition Rule. |
| Ill-formed, NDR | Program is invalid but the compiler/linker need not diagnose it. |
| Module interface unit | TU beginning with `export module name;`. |
| Header unit | A header imported with `import <hdr>;` rather than included. |

## Worked examples
1. **What may go in a header:** `struct Widget { int size() const { return n; } int n; }; inline int twice(int x) { return 2*x; }` — OK in many TUs. A plain `int twice(int x) {...}` in a header → multiple-definition link error (same as C).
2. **Silent ODR violation (our illustration):** `a.cpp` defines `struct S { int x; };`, `b.cpp` defines a different `struct S { int y; };` — links fine, behaviour undefined. Fix: unnamed namespace or distinct names.
3. **Odr-use of static const member:** `S::x` read by value is not odr-use; passing it to `f(const int&)` is, so a definition is needed (C++17: make it `inline`/`constexpr`).
4. **Minimal module:** `export module A; export char const* hello() { return "hello"; }` / `import A;` in main.
5. **Legacy header in module:** `module; #define _POSIX_C_SOURCE 200809L #include <stdlib.h> export module A;`.

## Common misconceptions / pitfalls
- "Putting a class definition in a header violates one-definition like a function body would" — classes, inline functions and templates are allowed in multiple TUs if identical.
- "The linker will always catch duplicate/mismatched definitions" — ODR violations for inline/class entities are NDR (silent UB).
- "`import` exports macros like `#include`" — named modules don't export macros; header units do.
- "Modules replace namespaces" — orthogonal.

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
None. S001 SF.2 ("no non-inline definitions in headers") is the practical rule derived from this ODR material.

## Usefulness for teaching
Compilation-model lesson (headers vs modules). Intermediate–advanced. Gap: no source here explains *why templates must be defined in headers* in tutorial style; `inline` keyword semantics in C vs C++ covered briefly by S020.
