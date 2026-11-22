---
id: S022
title: "LearnCpp.com — 11.5 Default arguments; 11.6 Function templates"
authors: "Alex (LearnCpp.com)"
type: web
location: "https://www.learncpp.com/cpp-tutorial/default-arguments/ ; https://www.learncpp.com/cpp-tutorial/function-templates/"
published: "11.5: 2007-08-06, updated 2024-11-10; 11.6: 2008-04-18, updated 2025-01-27"
accessed: 2026-11-20
reliability: B
subtopics: ["Function overloading, default arguments & namespaces", "Templates & concepts"]
---
## Overview
Two consecutive tutorial lessons. 11.5 explains default arguments plainly, with best practice on where to put them (header vs definition) and how they collide with overloading. 11.6 motivates templates from duplicated overloads (`max` for `int` and `double`) — an easy bridge for C programmers used to copy-paste or macro "generics".

## Key concepts
### 11.5 Default arguments
- Syntax `int y = 10` (only `=`, not braces/parens). Omitted argument → default used.
- Useful when a parameter has a sensible common value, and to add a parameter to an existing function without breaking callers.
- No skipping: explicit arguments are always the leftmost ones; defaults must be rightmost.
- Must be declared before use; not redeclared in the same TU.
- **Best practice:** put the default in the forward declaration (header) if one exists; otherwise in the definition.
- **Not part of the signature** → overloads plus defaults can become ambiguous (`foo(int = 0)` and `foo(double = 0.0)`: `foo()` is ambiguous).
- Key idea: the compiler inserts the default value at the call site.
### 11.6 Function templates
- Problem: near-identical overloads for each type; can't anticipate future types.
- A template is a blueprint; the compiler generates (instantiates) concrete functions as types are used.
- Syntax `template <typename T> T max(T x, T y)` (`typename` preferred over `class`); the template parameter's scope is the following declaration only.
- Terms: *primary template*, *instantiated functions*; type, non-type and template template parameters exist.
- Requirements on `T` are implicit (pre-concepts) — check documentation (link to S010 for concepts).
- Naming: single capital `T` for "any reasonable type"; descriptive names when there are requirements.
- Instantiation details are in 11.7; multiple template types in 11.8 (not read).

## Definitions
| Term | Definition |
|---|---|
| Primary template | The template definition written by the programmer. |
| Instantiation | Compiler generation of a concrete function/class from a template for specific arguments. |
| Template type parameter | Placeholder type (e.g. `T`) in a template. |

## Worked examples
1. **Default in header:** `// foo.h: void print(int x, int y = 4);` and `// foo.cpp: void print(int x, int y) { ... }` — callers including the header can call `print(1)`.
2. **Ambiguity:** `void foo(int x = 0); void foo(double d = 0.0); foo();` → compile error.
3. **Overloads → template:** `int max(int x, int y)` + `double max(double, double)` replaced by `template <typename T> T max(T x, T y) { return (x < y) ? y : x; }`.
4. **C bridge (our framing):** the C macro `#define MAX(a,b) ((a)>(b)?(a):(b))` evaluates arguments twice and ignores types; the template evaluates once and is type-checked.

## Common misconceptions / pitfalls
- "I can skip a middle argument like `f(1, , 3)`" — no.
- "Put the default in both declaration and definition" — error.
- "Templates are just macros" — type-checked, scoped, single evaluation (our framing; the lesson doesn't discuss macros).
- "`class` in `template <class T>` means T must be a class" — no, any type (lesson prefers `typename`).

## Notable quotes (≤ 2, attributed, with page/section)
- "Default arguments are inserted by the compiler at site of the function call." — LearnCpp 11.5.

## Conflicts with other sources
- See S021: precise redeclaration rule (adding vs redefining defaults).

## Usefulness for teaching
Beginner-friendly explanations and best practice for subtopic 3 and the template-basics part of subtopic 10. Pair with S021 (rules) and S023 (instantiation / headers).
