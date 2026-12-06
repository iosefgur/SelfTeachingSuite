---
id: S033
title: "cppreference: Aggregate initialization (designated initializers)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/aggregate_initialization (Syntax, Explanation, Notes)"
published: unknown
accessed: 2026-12-06
reliability: A
subtopics: ["D14 Creational patterns (builder vs designated initializers)"]
---
## Overview
Reference page for aggregate initialization; its designated-initializer parts give the C++20 rules needed to compare with the builder pattern (RR-005).

## Key concepts
- **Syntax (C++20)** - `T x{ .a = 1, .b = 2 };` or with `=`; for aggregate classes only (not arrays).
- **Order** - designators must name direct non-static data members and appear in declaration order; out-of-order is ill-formed in C++ (valid in C). (The page shows a C++29 relaxation; ignore for this course.)
- **Omitted members** - use their default member initializer if any, else are copy-initialized from an empty initializer list (zero for scalars).
- **No mixing** - designated and ordinary initializers cannot be mixed in one list in C++20.
- **No narrowing** conversions.
- **Not in C++** - nested designators (`.a.x = 0`), array designators, reordering.
- Feature macro `__cpp_designated_initializers` = 201707L for C++20.

## Definitions
| Term | Definition |
|---|---|
| Designated initializer | `.member = value` entry in a braced list initializing an aggregate by name |

## Worked examples
Page example: `struct A{int x; int y; int z;}`; `A{.y=2,.x=1}` is an error; `A{.x=1,.z=2}` is OK with `y` zero-initialized. Lesson idea: an Options struct with defaults replacing a builder for simple configuration.

## Common misconceptions / pitfalls
- Assuming C99 flexibility (any order, array designators).
- Classes with user-declared constructors or private members are not aggregates, so the syntax is unavailable (follows from the aggregate definition; the aggregate rules are in the same page).
- No validation or invariants: unlike a builder it cannot enforce required fields.

## Notable quotes
None.

## Conflicts with other sources
None found. MSVC support: /std:c++20 required (S019 covers /std switches).

## Usefulness for teaching
L08 builder-vs-designated-initializer discussion and Q-L08 item. Intermediate.
