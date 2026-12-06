---
id: S011
title: "cppreference: std::function, std::move_only_function, std::any, std::variant and std::visit"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/utility/functional/function ; /w/cpp/utility/any ; /w/cpp/utility/variant ; /w/cpp/utility/variant/visit"
published: "living reference"
accessed: 2026-12-06
reliability: A
subtopics: ["D09 Type erasure", "D10 Polymorphism alternatives: CRTP and variant + visit", "D16 Behavioural patterns: observer, strategy, command, state, visitor"]
---
## Overview
Reference pages for the standard library's vocabulary and type-erasure types. They describe interface and requirements, not design reasons, so lessons must supply the "why" (see S005 and S014).

## Key concepts
- **std::function** - type-erased, copyable wrapper for any callable with a given signature; may allocate (small-buffer optimisation is allowed but not guaranteed); calling an empty function throws bad_function_call. (function)
- **std::move_only_function (C++23)** - same idea for move-only callables (e.g. a lambda owning a unique_ptr or a packaged_task) and with cv/ref/noexcept qualifiers in the signature; copyable_function and function_ref follow in C++26. (function page, function wrappers list)
- **std::any** - type-safe container of one value of any copy-constructible type; retrieving needs any_cast with the exact type (throws bad_any_cast or returns null for the pointer form); type() reports typeid. Open set of types, but no common interface, dynamic cost. (any)
- **std::variant** - type-safe tagged union over a closed list of types, stored in place, valueless_by_exception after a throwing assignment; accessed through get_if / holds_alternative or std::visit. (variant)
- **std::visit** - invokes a callable with the active alternative(s); the callable must accept every alternative (checked at compile time), typically an overload set built from lambdas (the "overloaded" helper) or a generic lambda with if constexpr; return type must be the same for all alternatives; multi-variant visit gives multiple dispatch. (visit)
- **Comparison of tools** - variant = closed set, fast, no allocation; virtual inheritance = open set of types, closed set of operations; any / function = open set, erased interface; hand-written type erasure = open set of types with a chosen interface.

## Definitions
| Term | Definition |
|---|---|
| Type erasure | Hiding a concrete type behind a uniform interface while keeping value semantics |
| Closed vs open set | Closed: all alternatives known at compile time (variant); open: new types can be added later |
| valueless_by_exception | State of a variant whose last assignment threw halfway |

## Worked examples (paraphrased)
- Callback list: vector<std::function<void(int)>> holding lambdas, free functions and functors.
- Shapes: variant<Circle, Rect, Triangle> with visit calculating area via an overloaded lambda set.
- Hand-written erasure: concept interface + model template + value wrapper (see S005 Type Erasure readme) compared against std::function.

## Common misconceptions / pitfalls
- Believing std::function is free (indirection, possible allocation, copy cost).
- Using any as a general-purpose "object" instead of a typed design.
- Forgetting that visit requires all alternatives to be handled.
- Using variant for recursive types without indirection.
- Storing a reference in std::function without lifetime thought (lambda capturing locals by reference).

## Notable quotes
- none.

## Conflicts with other sources
none; S005 pushes variant dispatch as a replacement for GoF Visitor; both are legitimate (closed vs open type set).

## Usefulness for teaching
Core for D09/D10 and the strategy/command/visitor parts of D16. Level: intermediate to advanced. C++23 additions (move_only_function) are outside MSVC /std:c++20 baseline, mention only as a forward look.
