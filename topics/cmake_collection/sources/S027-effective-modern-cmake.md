---
id: S027
title: "Effective Modern CMake"
authors: "mbinna (GitHub gist), based on talks by Mathieu Ropert (CppCon 2017) and Daniel Pfeifer (C++Now 2017)"
type: web
location: "https://gist.github.com/mbinna/c61dbb39bca0e4fb7d1f73b0d66a4fd1 (read from the raw file https://gist.githubusercontent.com/mbinna/c61dbb39bca0e4fb7d1f73b0d66a4fd1/raw)"
published: "c. 2017-2018 (gist shows later edits; exact original date unknown)"
accessed: 2026-12-11
reliability: B
subtopics: ["anti-patterns", "target-based design", "PRIVATE/PUBLIC/INTERFACE", "usage requirements", "functions vs macros", "find_package and exported targets", "file(GLOB)", "CMAKE_CXX_FLAGS", "warnings as errors"]
---
## Overview
A widely linked checklist of do/don't rules for target-based ("modern") CMake, written as short headed rules with a reason each. It was read in full as raw text (a first look through a fetch summary was replaced by the raw file). It targets CMake 3.0-3.4 era features, so some rules are dated; the concepts remain the core of "modern CMake". It is a secondary source and cites two conference talks (videos not watched by us).

## Key concepts
- **Target as object** — `add_executable`/`add_library` are constructors, target properties are member data, `target_*` commands are member functions. Reason about one target at a time; the build system handles transitivity.
- **Visibility keywords** — keep what a target needs internally `PRIVATE`; state PUBLIC/PRIVATE/INTERFACE explicitly on every `target_*` call to avoid hidden dependencies; `target_link_libraries` propagates usage requirements to dependants and resolves transitive dependencies.
- **Do not abuse usage requirements** — e.g. do not put `-Wall` in a PUBLIC/INTERFACE `target_compile_options`: dependants do not need it.
- **Avoid directory-level commands** — `add_compile_options`, `include_directories`, `link_directories`, `link_libraries`, `add_definitions` affect every target in the directory tree (hidden dependencies; a target that needs no linking, e.g. a header-only user, will compile without any error even though it never declared the dependency).
- **Hands off CMAKE_CXX_FLAGS** — compiler flag spellings differ between compilers and versions; `-std=c++14` pinned in flags can break later. Declare compile features (`target_compile_features`) and let CMake choose the flag.
- **ABI-affecting options** — set them globally rather than per target, to avoid mixing incompatible targets. Define common warning sets in the top-level file.
- **No `file(GLOB)` for sources** — CMake is a build-system generator, it expands the glob when generating; the generated build cannot notice files added later. List sources explicitly; also avoid `${MY_SOURCES}`-style variables in `add_library`.
- **Same usage for in-tree and external libs** — export under a namespace and add `add_library(Foo::Bar ALIAS Bar)`; the source also describes wrapping `find_package` in a macro (the gist's comments call this discouraged).
- **Modules and packages** — prefer find modules that export imported targets (more of them since 3.4), link to targets not variables; library authors export their interface using `BUILD_INTERFACE`/`INSTALL_INTERFACE`.
- **Functions vs macros** — prefer functions (own scope); macro arguments are textually substituted not real variables, which can surprise when names overlap; use `cmake_parse_arguments` for complex args; modern `foreach(v IN ITEMS ...)` / `IN LISTS`.
- **Process rules** — treat CMake as production code; CI settings in CTest scripts; name tests consistently for regex filtering; CPack for packaging; simple per-platform toolchain files; do not pass `-Werror` before reaching zero warnings, then treat new warnings as errors on a planned cycle; use several static analyzers (`<LANG>_CLANG_TIDY`, `_CPPLINT`, `_INCLUDE_WHAT_YOU_USE`, `LINK_WHAT_YOU_USE`).

## Definitions
| Term | Definition |
|---|---|
| Usage requirement | property a target hands to its users (INTERFACE_* properties: include dirs, definitions, options, features, link libs) |
| Hidden dependency | a target compiles because of directory-wide settings or foreign include paths though it never declared the dependency |

## Worked examples
Few. One-liners such as `add_library(a b.h b.cpp)` instead of variables, and the three `foreach ... IN ...` forms.

## Common misconceptions / pitfalls
- Using `include_directories` "just once at the top" - becomes a hidden dependency web.
- Assuming a glob re-evaluates at build time.
- Hard-coding the language standard flag in CMAKE_CXX_FLAGS.
- Thinking more `-Wall`/`-Werror` in PUBLIC helps clients.

## Notable quotes (<= 2)
- "Get your hands off `CMAKE_CXX_FLAGS`." (section heading, Effective Modern CMake, General)
- "CMake is a build system generator, not a build system." (section "Don't use file(GLOB)")

## Conflicts with other sources
- Says use at least CMake 3.0.0; S026 recommends 3.10-3.24+ minimums and S025 shows 4.4.4 rejects < 3.5 entirely; treat the "3.0.0" advice as historic.
- Says never GLOB; S026 notes CMake 3.12 `CONFIGURE_DEPENDS` improves GLOB (compare with cmake.org file(GLOB) page in S028).
- `target_compile_features` section is literally "t.b.d." in the source. Recommends compile features for the C++ standard; current practice also uses `CMAKE_CXX_STANDARD` / `CXX_STANDARD` (not covered here).

## Usefulness for teaching
Best for the anti-patterns/rules-of-thumb lesson and for quiz statements ("why is include_directories bad?"). Beginner to intermediate. Gaps: nothing on presets, install details, Windows/MSVC, or the link-order topic.
