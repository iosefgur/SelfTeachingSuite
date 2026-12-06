---
id: S023
title: "constexpr Dynamic Memory Allocation, C++20"
authors: "Bartlomiej Filipek (C++ Stories)"
type: web
location: "https://www.cppstories.com/2021/constexpr-new-cpp20/"
published: "2021-03 (last updated 2021-03-22)"
accessed: 2026-12-06
reliability: B
subtopics: ["D06 constexpr/consteval"]
---
## Overview
Tutorial on C++20 permitting `new`/`delete` inside constant evaluation, with a sum example, a small Buffer class and a list of pitfalls. It does not cover consteval or constinit.

## Key concepts
- **Transient allocation** - memory allocated during a constant evaluation must be released before that evaluation ends; otherwise the code is not a constant expression.
- **Standard algorithms** (e.g. iota, accumulate) are usable at compile time; vector/string-like classes become possible.
- **No persistent heap data** - results must be copied into a `std::array` (or similar) to survive.
- **Support (2021)** - GCC 10, Clang 10, VS 16.9; check current versions.

## Definitions
| Term | Definition |
|---|---|
| transient allocation | allocation whose lifetime lies entirely inside one constant evaluation |

## Worked examples
C++17 style `std::array` sum with template parameters vs C++20 version using `new[]`/`delete[]` inside a constexpr function; a Buffer<T> class as a mini vector for compile time.

## Common misconceptions / pitfalls
- A leak is a compile error, not a runtime leak.
- Mismatched `delete` vs `delete[]` is rejected.
- You cannot keep a std::vector as a constexpr variable; compute then copy to an array.

## Notable quotes
None used.

## Conflicts with other sources
none found.

## Usefulness for teaching
D06 extension example for compile-time computation (lookup tables). Intermediate.
