---
id: S030
title: "When can the C++ compiler devirtualize a call?"
authors: "Arthur O'Dwyer (blog)"
type: web
location: "https://quuxplusone.github.io/blog/2021/02/15/devirtualization"
published: "2021-02-15"
accessed: 2026-11-20
reliability: C
subtopics: ["Inheritance, virtual functions & vtables"]
---
## Overview
A personal blog post by a well-known C++ trainer/committee participant that tests, with Compiler Explorer, which devirtualization opportunities GCC, Clang, MSVC and ICC actually exploit. Rated C (blog) per collection rules — corroborate before teaching; its conclusions are consistent with S029 and GCC docs (S032). Compiler behaviour is as of 2021 and may have changed.

## Key concepts
- Devirtualization needs either:
  1. **Known dynamic type** — compiler sees the exact object type (`Apple o; o.f();`), possibly through simple dataflow (`Base* p = &d;`).
  2. **Proof of leafness** — the static type cannot have further overriders: `final` class, `final` method, or internal linkage (class in an anonymous namespace — the compiler sees all derived classes in the TU); exotic tricks (final destructor, private-ctor virtual base) are poorly or not exploited.
- **Compiler differences (2021 tests)** — `final` classes/methods: GCC, Clang, MSVC handle reliably (ICC missed the final-class case). Simple known-type pointer cases: MSVC/ICC missed `Base* p = &d;`; Clang missed a conditional choosing between two objects; GCC handled some but not all. Internal linkage: only GCC used it, incompletely (author filed GCC bug 99093).
- LTO/whole-program devirtualization and speculative devirtualization intentionally not covered.

## Definitions
| Term | Definition |
|---|---|
| Leafness | Property that a class/method has no overriders in the program. |
| Internal linkage | Visibility limited to one TU (e.g. anonymous namespace), letting the compiler see the whole hierarchy. |

## Worked examples
(Our minimal illustrations of the cases the post tests, not verbatim code.)
1. `struct Apple final : Fruit { int f() override; }; int g(Apple& a) { return a.f(); }` → direct call on all major compilers.
2. `namespace { struct Impl : Iface { ... }; }` → GCC may devirtualize calls through `Impl&` because no other TU can derive from it.

## Common misconceptions / pitfalls
- "The optimiser always knows the dynamic type when it's 'obvious' to a human" — compilers differ significantly.
- "`final` is the only lever" — anonymous namespaces help on GCC; LTO helps more broadly (not tested here).

## Notable quotes (≤ 2, attributed, with page/section)
- "Modern compilers devirtualize calls to final methods pretty reliably." — Arthur O'Dwyer, blog post.

## Conflicts with other sources
None; complements S029 (which shows the best case) with a survey of failure cases.

## Usefulness for teaching
Advanced enrichment for subtopic 11; good for an "explore on Compiler Explorer" exercise. Use with C-rating caveat.
