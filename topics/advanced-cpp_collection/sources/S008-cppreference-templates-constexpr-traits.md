---
id: S008
title: "cppreference: parameter packs and fold expressions, CTAD, constraints and concepts, SFINAE, constexpr / consteval / if constexpr, type traits"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/parameter_pack ; /class_template_argument_deduction ; /constraints ; /sfinae ; /constexpr ; /consteval ; /if ; /w/cpp/header/type_traits"
published: "living reference (C++11 to C++26 notes)"
accessed: 2026-12-06
reliability: A
subtopics: ["D04 Variadic templates, fold expressions, CTAD", "D05 SFINAE, concepts and type traits", "D06 constexpr, consteval, if constexpr, compile-time computation"]
---
## Overview
Language-reference pages for the template and compile-time features of the course. They are terse and standard-oriented, so lessons should add motivation and examples; the reference value is in the exact rules and the "since C++xx" markers (important for the MSVC /std:c++20 target).

## Key concepts
- **Parameter packs** - a template parameter pack accepts zero or more arguments; a function parameter pack is expanded with "pattern..."; sizeof... gives the count. Pack expansion works in many contexts (argument lists, initialisers, base-class lists, lambda captures). (parameter_pack)
- **Fold expressions (C++17)** - unary and binary, left and right folds over an operator, replacing recursive templates for sums, logical all/any and comma-sequencing; an empty pack is only allowed for &&, || and comma. (parameter_pack / fold)
- **CTAD (C++17)** - class template arguments are deduced from constructor arguments through implicit deduction guides generated from constructors and the copy candidate; users can add explicit deduction guides; C++20 adds deduction for aggregates and alias templates. Deduction can surprise (initializer_list, copy-deduction candidate). (CTAD)
- **Constraints and concepts (C++20)** - requires-clauses and concept definitions constrain templates; subsumption orders overloads by constraint specificity; requires-expressions test validity of expressions and requirements on results; error messages say which atomic constraint failed. (constraints)
- **SFINAE** - substitution failure in the immediate context removes a candidate overload silently; used with enable_if and detection idioms before C++20; errors outside the immediate context are hard errors. (sfinae)
- **constexpr / consteval / constinit** - constexpr functions may run at compile time or run time; consteval functions (immediate functions) must produce a constant expression on every call; constinit guarantees constant initialisation of a variable. C++20 allows more in constexpr (dynamic allocation that does not escape, virtual calls, try-blocks without throwing, std::vector/string in newer standards). (constexpr, consteval)
- **if constexpr (C++17)** - compile-time branch; the discarded branch is not instantiated inside a template, so branches can use operations invalid for other types. (if)
- **Type traits** - <type_traits> provides queries (is_same, is_integral, is_constructible, ...) and transformations (remove_cvref_t, decay_t, conditional_t); _v and _t helpers; many traits are now also usable as concept building blocks.

## Definitions
| Term | Definition |
|---|---|
| Fold expression | Reduction of a parameter pack with a binary operator, e.g. (args + ...) |
| Deduction guide | Rule telling the compiler how to deduce class template arguments from constructor arguments |
| Immediate function | consteval function; each call is evaluated at compile time |
| Subsumption | Partial order on constraints that lets the more constrained overload win |

## Worked examples (paraphrased)
- Variadic log(args...) with a comma-fold over streaming; sum with a left fold; all_of with &&.
- Rewriting an enable_if overload pair as two constrained overloads or one if-constexpr function.
- consteval function building a lookup table used as a constexpr array; compare with constexpr evaluated at run time.
- CTAD pitfall: std::vector v{1, 2}; vs std::vector v(1, 2);

## Common misconceptions / pitfalls
- "constexpr means evaluated at compile time" (only guaranteed in a constant-evaluated context).
- if constexpr outside templates does not skip checking of the discarded branch.
- Using enable_if on a default template argument when two overloads differ only in that default (redeclaration error).
- Concepts checking only syntax, not semantics (see S013 T.20).
- Empty pack with a fold over + (ill-formed without init value).

## Notable quotes
- none.

## Conflicts with other sources
none. S013 T.10/T.48 recommend concepts and enable_if only as a fallback; S006 Chapter 7 shows pre-concepts SFINAE, which is still found in legacy code.

## Usefulness for teaching
Backbone of D04-D06. Difficulty: advanced; keep each example under 15 lines. Check MSVC conformance notes for any C++23 feature before using it in exercises.
