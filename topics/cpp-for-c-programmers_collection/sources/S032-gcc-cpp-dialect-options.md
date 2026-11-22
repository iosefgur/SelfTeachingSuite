---
id: S032
title: "GCC Manual — Options Controlling C++ Dialect"
authors: "Free Software Foundation / GCC project"
type: docs
location: "https://gcc.gnu.org/onlinedocs/gcc/C_002b_002b-Dialect-Options.html"
published: "unknown (current GCC online docs)"
accessed: 2026-11-20
reliability: A
subtopics: ["Tooling: warnings, sanitizers, guidelines", "Casts: named casts vs C casts", "Inheritance, virtual functions & vtables", "Modern language features (enum class, constexpr, auto, nullptr, brace init)"]
---
## Overview
The GCC page for C++-only options and warnings. Selected options were read: those that catch C habits in C++ code (`-Wold-style-cast`, narrowing) and those tied to class design and virtual dispatch (`-Wnon-virtual-dtor`, `-Wsuggest-override`, `-Wsuggest-final-*`, `-fno-rtti`). Complements S019 (general warning options).

## Key concepts
- **`-Wold-style-cast`** — warns on C-style casts to non-void types in C++; named casts are easier to search for and less likely to have unintended effects (see S031).
- **`-Wnarrowing`** — C++11+: narrowing conversions in brace initialisation are diagnosed by default (error for constants, warning otherwise); in `-Wall`.
- **`-Wnon-virtual-dtor`** — class with virtual functions and an accessible non-virtual destructor (enabled by `-Weffc++`); the page recommends `-Wdelete-non-virtual-dtor` (in `-Wall`) for fewer false positives.
- **`-Weffc++`** — Scott Meyers' *Effective C++* guidelines (e.g. missing copy ctor/assignment in classes owning dynamic memory); noisy with standard headers.
- **`-Wsuggest-override`** — overriders lacking `override` (Core Guidelines C.128).
- **`-Wsuggest-final-types` / `-Wsuggest-final-methods`** — suggest `final` or anonymous-namespace placement so GCC can devirtualize more; most effective with LTO; fix type suggestions first.
- **`-fno-rtti`** — no RTTI (saves space); `dynamic_cast` then only works for casts to `void*` or unambiguous bases; mixing RTTI/non-RTTI code may fail to link.
- Not on the parts read: `-fno-exceptions`, `-Wuseless-cast`, `-fdevirtualize`.

## Definitions
| Term | Definition |
|---|---|
| Old-style cast | C syntax `(T)expr` used in C++. |
| LTO | Link-time optimisation — whole-program view enabling more devirtualization. |

## Worked examples
1. `int* p = (int*)malloc(n * sizeof(int));` → `-Wold-style-cast` warning → rewrite as `static_cast<int*>(std::malloc(...))` or better `std::vector<int>`.
2. `int x{3.5};` → narrowing diagnostic (error, constant).
3. Building with `-Wsuggest-final-types -flto -O2` to find classes where `final` would enable devirtualization (S029/S030).

## Common misconceptions / pitfalls
- "`-Wall -Wextra` already flags C casts" — `-Wold-style-cast` must be enabled separately (not stated in a group on this page).
- "`-fno-rtti` breaks all `dynamic_cast`" — upcasts and `void*` casts still work.
- "`-Weffc++` is a good default" — noisy; use selectively.

## Notable quotes (≤ 2, attributed, with page/section)
- "Warn if an old-style (C-style) cast to a non-void type is used within a C++ program." — GCC Manual, C++ Dialect Options (-Wold-style-cast).

## Conflicts with other sources
None.

## Usefulness for teaching
Tooling lesson (subtopic 20) and enforcement for casts (15) and class design (11). Easy.
