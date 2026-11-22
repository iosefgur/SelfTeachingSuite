---
id: S029
title: "The Performance Benefits of Final Classes"
authors: "Sy Brand (Microsoft C++ Developer Advocate), Microsoft C++ Team Blog"
type: web
location: "https://devblogs.microsoft.com/cppblog/the-performance-benefits-of-final-classes/"
published: "2020-03-02"
accessed: 2026-11-20
reliability: B
subtopics: ["Inheritance, virtual functions & vtables", "Tooling: warnings, sanitizers, guidelines"]
---
## Overview
A short official-vendor-blog article by a well-known C++ expert explaining devirtualization and how `final` enables it, with compiler-output comparisons (MSVC, also GCC/Clang). Answers the C programmer's question "can the compiler turn a virtual call back into a direct (even inlined) call?" Rated B (expert, vendor blog; no benchmarks).

## Key concepts
- **`final`** marks a class that cannot be derived from, or a virtual function that cannot be further overridden — a design statement the compiler enforces.
- **Devirtualization** — resolving a virtual call at compile time instead of through the vtable. Indirect calls cost more (branch prediction, instruction cache, and they block follow-on optimisations such as inlining).
- **How `final` helps** — through a reference/pointer to a `final` class (or a `final` method), only one implementation is possible, so the call can be direct.
- **Known dynamic type** — a call on an object (not via pointer/reference), e.g. a local `dog d; d.speak();`, is devirtualized even without `final`.
- **Inlining** — once devirtualized, the call can be inlined; in the article's `call_f` example the whole function reduces to returning a constant.
- No measurements given — the author recommends measuring in your own code.

## Definitions
| Term | Definition |
|---|---|
| Devirtualization | Compiler optimisation replacing a virtual (indirect) call with a direct call. |
| `final` | Specifier forbidding further derivation (class) or overriding (function). |

## Worked examples
1. **`call_f(derived& d) { return d.f(); }`** — without `final`: load vptr from `d`, indirect jump through the table slot; with `struct derived final : base`: `derived::f` is inlined and the function is effectively `return <constant>`.
2. **Direct object call:** `dog d; d.speak();` — devirtualized and inlined by MSVC, GCC and Clang without `final`.

## Common misconceptions / pitfalls
- "Every virtual call pays the vtable cost" — compilers devirtualize when the dynamic type is provable.
- "`final` is only documentation" — it also enables optimisation.
- "A C function-pointer table can be optimised the same way" — not discussed by the article (our note: compilers can sometimes constant-propagate known function pointers too — corroborate).

## Notable quotes (≤ 2, attributed, with page/section)
- "The final specifier in C++ marks a class or virtual member function as one which cannot be derived from or overriden." — Sy Brand, intro.

## Conflicts with other sources
None. Consistent with S030 and GCC's `-Wsuggest-final-types/methods` (S032).

## Usefulness for teaching
Performance angle of subtopic 11 (virtual cost is often zero after optimisation). Intermediate. Pair with S030 for how reliably compilers do it.
