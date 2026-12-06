---
id: S021
title: "Fold Expressions"
authors: "Rainer Grimm (Modernes C++)"
type: web
location: "https://www.modernescpp.com/index.php/fold-expressions/"
published: "2017-02-04"
accessed: 2026-12-06
reliability: B
subtopics: ["D04 Variadic, fold, CTAD"]
---
## Overview
Short blog tutorial relating C++17 fold expressions to the functional folds (foldl/foldr) and comparing them with recursive variadic templates. The four-form table in the original is an image and was not readable from the fetched text.

## Key concepts
- **Two choices define a fold** - initial value or not, and left or right direction (the side of the ellipsis); together four forms.
- **Empty packs** - only some operators have a default for an empty pack (e.g. `&&` gives true), so `all()` with no arguments is true; other operators need an explicit initial value.
- **Fold vs recursion** - `(... && args)` replaces a head/tail recursive `allVar`.
- **Difference from Haskell** - C++ uses an operator's identity as the start value; folds are expanded at compile time.

## Definitions
| Term | Definition |
|---|---|
| fold expression | C++17 construct reducing a parameter pack with a binary operator |
| unary / binary fold | without / with initial value |

## Worked examples
`all(true, true, true, false)` is false via `(... && args)`; the same with a recursive variadic function.

## Common misconceptions / pitfalls
- Forgetting the identity for operators without a default on empty packs.
- Direction matters for non-associative operators (compare S017's left/right fold sum).

## Notable quotes
None used.

## Conflicts with other sources
none found; an initial-value rule stated as "same operator" matches cppreference (S008) for binary folds.

## Usefulness for teaching
D04 warm-up; beginner-intermediate. Thin on pitfalls; pair with S017 and S008.
