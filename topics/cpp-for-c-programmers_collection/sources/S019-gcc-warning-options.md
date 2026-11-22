---
id: S019
title: "GCC Manual — Options to Request or Suppress Warnings"
authors: "Free Software Foundation / GCC project"
type: docs
location: "https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html (read in two passes: 0–100k and 100k–176k characters)"
published: "unknown (current GCC online docs)"
accessed: 2026-11-20
reliability: A
subtopics: ["Tooling: warnings, sanitizers, guidelines", "Undefined behaviour, aliasing & object lifetime", "Casts: named casts vs C casts"]
---
## Overview
The official GCC reference for warning flags. For a C developer who already uses `-Wall`, the key messages are that `-Wall` is not "all", which extra flags matter, and how to make warnings errors. Read over two passes (the gap round added `-Wshadow`, `-Wconversion`, `-Wsign-conversion`, `-Wcast-qual`, `-Wcast-align`). `-Wold-style-cast` is documented on GCC's C++ Dialect Options page — see S032.

## Key concepts
- **`-Wall`** — enables warnings about constructions "some users consider questionable, and that are easy to avoid", including `-Wunused`, `-Wsequence-point`, `-Wstrict-aliasing`, `-Wformat`, `-Wuninitialized`.
- **`-Wall` is not all** — many flags must be enabled individually.
- **`-Wextra`** — additional warnings, e.g. `-Wsign-compare` (C++), `-Wtype-limits`, `-Wmissing-field-initializers`, `-Wimplicit-fallthrough=3`.
- **`-Werror`** / `-Werror=name` / `-Wno-error=name` — turn all/selected warnings into errors.
- **`-Wpedantic` (`-pedantic`)** — diagnostics required by strict ISO C/C++ for the selected `-std`, flags GNU extensions (e.g. VLAs in C++); `-pedantic-errors` makes them errors.
- **`-Wformat` / `-Wformat=2`** — checks printf/scanf format strings vs arguments; `=2` adds `-Wformat-nonliteral`, `-Wformat-security`.
- **`-Wstrict-aliasing`** — warns about code that may break strict aliasing (on in `-Wall`, level 3).
- **`-Wuninitialized`** / `-Wmaybe-uninitialized` — use before initialisation.
- **`-Wnull-dereference`** — paths that dereference null; requires `-fdelete-null-pointer-checks`; not in `-Wall`.
- **`-Wshadow`** (= `-Wshadow=global`) — a local declaration shadows another variable, parameter, type, class member (C++) or built-in function; `-Wshadow=local` limits to locals/parameters; `-Wshadow=compatible-local` only when types are compatible (shadowing `const char*` with `char*` is not reported). Group membership not stated in the part read (corroborate).
- **`-Wconversion`** — implicit conversions that may alter a value (real→integer, signed→unsigned, to a smaller type); explicit casts and value-preserving conversions are not warned; in C++ also confusing user-defined-conversion overload resolution. **In C++, sign-conversion warnings are off unless `-Wsign-conversion` is given explicitly** (in C, `-Wconversion` enables them). `-Warith-conversion` covers narrowing of arithmetic results.
- **`-Wsign-conversion`** — implicit conversions that may change sign (signed expression → unsigned variable); silenced by an explicit cast.
- **`-Wcast-qual`** — pointer casts that drop qualifiers (`const char*` → `char*`) or add them unsafely (`char**` → `const char**`).
- **`-Wcast-align`** — pointer casts that increase required alignment (target-dependent; a strict variant applies regardless of target).

## Definitions
| Term | Definition |
|---|---|
| `-std=` | Selects language standard (e.g. `c++20`), which also determines `-Wpedantic` diagnostics. |
| Warning group | A flag like `-Wall` that enables a set of individual `-W` flags. |

## Worked examples
1. **Recommended baseline (our synthesis):** `g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror` plus individually `-Wshadow -Wconversion -Wsign-conversion -Wcast-qual -Wnull-dereference` (this page) and `-Wold-style-cast -Wsuggest-override` (S032).
4. **C++ sign-conversion trap:** `unsigned u = some_int;` — no warning in C++ with `-Wconversion` alone; add `-Wsign-conversion`.
2. **VLA in C++:** `void g(int n) { char buf[n]; }` compiles with GCC as an extension; `-Wpedantic` flags it (ties to S020: VLAs are C-only).
3. **Type-pun warning:** `*(int*)&someFloat` may trigger `-Wstrict-aliasing` (ties to S011).

## Common misconceptions / pitfalls
- "`-Wall` enables all warnings" — explicitly not.
- "If GCC compiles my VLA, it's valid C++" — GNU extension; `-Wpedantic` reveals it.
- "No warning means no aliasing bug" — the warning is heuristic.

## Notable quotes (≤ 2, attributed, with page/section)
- "Note that some warning flags are not implied by -Wall." — GCC Manual, Warning Options (-Wall).

## Conflicts with other sources
None.

## Usefulness for teaching
Tooling lesson (build flags). Easy. Gap: MSVC `/W4` and clang-tidy (Core Guidelines checker) not covered.
