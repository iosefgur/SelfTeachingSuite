---
id: S010
title: "cppreference.com — Constraints and concepts (since C++20)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/constraints"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Templates & concepts"]
---
## Overview
Reference page for C++20 constraints and concepts: how to state requirements on template arguments, the syntax variants, how constraints combine and how overloads are ranked by "more constrained". Assumes basic template knowledge.

## Key concepts
- **Concept** — a named compile-time predicate on template arguments, part of the template's interface; defined at namespace scope: `template<class T> concept C = expr;`. Cannot be recursive, constrained, or specialised.
- **Four equivalent ways to constrain** — `template<Hashable T> void f(T);` / `template<typename T> requires Hashable<T> void f(T);` / trailing `void f(T) requires Hashable<T>;` / abbreviated `void f(Hashable auto x);`.
- **Abbreviated function templates** — `auto` (optionally constrained) in a parameter list makes the function a template.
- **requires-expression** — `requires(T a) { { std::hash<T>{}(a) } -> std::convertible_to<std::size_t>; }` checks validity of expressions and result types.
- **Composition** — `&&`, `||` with short-circuit; atomic constraints must be exactly `bool`.
- **Subsumption** — when two overloads both match, the one whose constraints logically include the other's wins (e.g. `RevIterator` subsumes `Decrementable`). Only syntactic/atomic-level implication: `N > 0` does not subsume `N >= 0`.
- **Better diagnostics** — failure reported at the call site ("concept X was not satisfied") instead of dozens of lines from inside the instantiated body (example: `std::sort` on `std::list` iterators).
- **Design intent (Core Guidelines T.20)** — concepts should express semantic categories (Number, Range), not mere syntax (HasPlus).
- Standard concepts live in `<concepts>` (e.g. `std::integral`, `std::same_as`, `std::convertible_to`, `std::invocable`).

## Definitions
| Term | Definition |
|---|---|
| Constraint | Logical expression of requirements on template arguments. |
| Concept | Named set of constraints. |
| Requires clause | `requires <constraint>` attached to a template declaration. |
| Requires expression | `requires (params) { requirements }` — a `bool` prvalue describing validity of expressions. |
| Subsumption | Partial ordering used to pick the more constrained overload. |

## Worked examples
1. **Hashable:** concept defined with a requires-expression; `f("abc"s)` compiles, `f(meow{})` (type without `std::hash`) fails at the call site.
2. **Overload by constraint:** `template<Decrementable T> void f(T);` vs `template<RevIterator T> void f(T);` — `f(0)` picks #1, `f((int*)0)` picks #2.
3. **C-programmer bridge (our framing):** C's `qsort(void*, size_t, size_t, cmp)` loses type information; a constrained template `template<std::totally_ordered T> void sort(std::span<T>)` keeps type safety and lets the compiler inline the comparison.

## Common misconceptions / pitfalls
- "Concepts change what code is generated / add runtime checks" — they are compile-time only.
- "`requires is_purrable<T>()` is valid" — non-primary expressions must be parenthesised: `requires (is_purrable<T>())`.
- "Logically equivalent constraints subsume each other" — subsumption is purely structural.
- "Templates are like macros" — they're type-checked and (with concepts) interface-checked; unlike macros they respect scope.

## Notable quotes (≤ 2, attributed, with page/section)
- "the ability to specify meaningful semantics is a defining characteristic of a true concept, as opposed to a syntactic constraint." — cppreference, Constraints and concepts (referencing Core Guidelines T.20).

## Conflicts with other sources
None found.

## Usefulness for teaching
Concepts portion of the templates lesson (advanced). **Gap:** basic function/class templates, instantiation, template argument deduction and why templates live in headers are not covered here — only learncpp lesson pointers (S017) and Core Guidelines T section names (S001). Research request candidate.
