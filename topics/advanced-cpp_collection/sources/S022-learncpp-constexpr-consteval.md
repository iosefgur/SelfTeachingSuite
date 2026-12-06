---
id: S022
title: "F.3 - Constexpr functions (part 3) and consteval"
authors: "Alex (learncpp.com)"
type: web
location: "https://learncpp.com/cpp-tutorial/constexpr-functions-part-3-and-consteval"
published: "2024-11-26 (updated 2025-03-05)"
accessed: 2026-12-06
reliability: B
subtopics: ["D06 constexpr/consteval"]
---
## Overview
Popular tutorial that explains how to force compile-time evaluation, what `consteval` adds, and why `std::is_constant_evaluated` is less informative than it looks.

## Key concepts
- **constexpr function** - may run at compile time or runtime; the compiler decides unless a constant expression is required.
- **Forcing evaluation** - initialize a `constexpr` variable with the result, or use a `consteval` function (an "immediate function" that must be evaluated at compile time or the program does not compile).
- **consteval parameters** are not themselves constexpr; calling with non-constant arguments is an error.
- **is_constant_evaluated()** - true only in contexts that require a constant expression; a constexpr call that merely gets optimized at compile time still sees false. C++23 `if consteval` behaves the same.
- **Wrapper trick** - a `consteval` function (or immediately invoked consteval lambda) that returns its argument forces compile-time evaluation of any constexpr call; the article reports a GCC 14+ bug with optimization.

## Definitions
| Term | Definition |
|---|---|
| immediate function | consteval function; every call is a constant expression |
| constant-evaluated context | place where the standard requires a constant expression |

## Worked examples
A `compare(x, y)` function returns different results during constant evaluation vs runtime, demonstrating that one call can behave differently depending on context; wrapping in consteval forces the compile-time answer.

## Common misconceptions / pitfalls
- "constexpr means compile time" - it only permits it.
- Using `is_constant_evaluated` to prove compile-time execution.
- Different observable results at compile time vs runtime are a design smell.

## Notable quotes
None used.

## Conflicts with other sources
none found; consistent with S008 (cppreference).

## Usefulness for teaching
D06 primary tutorial for constexpr vs consteval; beginner-intermediate. `constinit` is not covered here (see S008). `if consteval` is C++23.
