---
id: S027
title: "Strong types for strong interfaces"
authors: "Jonathan Boccara (Fluent C++)"
type: web
location: "https://www.fluentcpp.com/2016/12/08/strong-types-for-strong-interfaces/"
published: "2016-12-08 (from URL)"
accessed: 2026-12-06
reliability: B
subtopics: ["D13 API design (strong types)"]
---
## Overview
Expert blog article motivating wrapper types that give plain values a meaningful type, with a Width/Height example and a generic `NamedType` template. Answers RR-002(b).

## Key concepts
- **Problem** - `Rectangle r(10, 12)` hides which number is width; swapping compiles silently.
- **Fix** - constructor takes `Width` and `Height`; call site `Rectangle r(Width(10), Height(12))`; swapped arguments fail to compile.
- **Generic wrapper** - a template storing a `T`, exposing `get()`, with `explicit` constructors so no implicit conversion.
- **Phantom type parameter** - a tag struct (never used in the body) makes `NamedType<double, WidthTag>` and `NamedType<double, HeightTag>` distinct; a bare alias would make them the same type.
- **Readability extra** - user-defined literals (e.g. a `_meter` suffix) can make call sites read well.

## Definitions
| Term | Definition |
|---|---|
| Strong type | A type whose name carries meaning and which does not implicitly convert to/from its underlying type |
| Phantom type | A template parameter used only to make instantiations distinct |

## Worked examples
Width/Height rectangle as above (paraphrased; no code copied). Lesson idea: UserId vs OrderId, Meters vs Seconds.

## Common misconceptions / pitfalls
- Plain `using` aliases are not strong types.
- Simplified template passes by value and copies; later posts of the series refine this (not read).
- Non-explicit constructors defeat the purpose.

## Notable quotes
None.

## Conflicts with other sources
None found. Blog (B): examples/technique only; core claim (typedef is not a new type) is standard C++.

## Usefulness for teaching
L07 strong types with a worked example; intermediate.
