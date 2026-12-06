---
id: S026
title: "cppreference: PImpl (Pointer to Implementation) idiom"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/pimpl"
published: unknown
accessed: 2026-12-06
reliability: A
subtopics: ["D13 API design (pimpl/ABI)", "D15 Structural patterns (pimpl/bridge)", "D03 Special member functions"]
---
## Overview
Reference page on pimpl: private data and private non-virtual functions move into an opaque `impl` class reached through a pointer (typically `unique_ptr`). Independent of S013/S014; answers RR-002(a).

## Key concepts
- **ABI stability** - private members affect object size, layout and overload resolution; hiding them in `impl` lets a library change its implementation without breaking ABI-compatible clients.
- **Compile-time firewall** - changing implementation details does not force clients to recompile.
- **Costs** - extra indirection (hard to inline across translation units without LTO), one extra pointer, heap allocation for lifetime, extra class and forwarding functions, needs a .cpp (no header-only).
- **Special members out of line** - `unique_ptr<impl>` needs a complete type where its deleter is instantiated, so destructor, move operations and constructors are declared in the header and defined (often `= default`) in the .cpp; copy is deleted or hand-written.
- **Const propagation** - a plain `unique_ptr` does not propagate `const`; wrap in `std::experimental::propagate_const` or equivalent.
- **Moved-from state** - movable pimpl classes need null checks in members callable on moved-from objects.
- **Placement** - private data and non-virtual private functions in `impl`; public, protected and virtual members stay in the interface class.
- **Templates** - a template implementation defeats the firewall (Core Guidelines T.61/T.84 hint at a non-template core).

## Definitions
| Term | Definition |
|---|---|
| Compilation firewall | Header exposes no implementation details, so edits to them do not ripple to clients |

## Worked examples
Page example: class `widget` with nested `class impl;`, `propagate_const<unique_ptr<impl>>`, special members declared in the header and defined `= default` in widget.cpp; `impl` receives a `const widget&` back-reference to call public members.

## Common misconceptions / pitfalls
- Defaulting the destructor in the header (impl incomplete) fails to compile.
- Pimpl keeps ABI stable only if the public class itself (size, virtuals, inline functions) is unchanged.
- Page sections on benchmarks and "fast pimpl" are marked incomplete.

## Notable quotes
None.

## Conflicts with other sources
None found; consistent with Sutter GotW #100 in S014 (page links to GotW #28 and #100).

## Usefulness for teaching
L07 (API design) and structural patterns; best source for ABI/cost trade-offs. Intermediate-advanced.
