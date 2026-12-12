---
id: S012
title: "cmake-generator-expressions(7)"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-generator-expressions.7.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["generator expressions", "config-dependent settings", "compiler/platform conditions", "TARGET_FILE and TARGET_RUNTIME_DLLS", "BUILD_INTERFACE/INSTALL_INTERFACE"]
---
## Overview
Reference for `$<...>` expressions. Read only through two WebFetch summaries (chars 0-100000 and 100000-164725 with a narrow question), not as raw text. The part of the page between the boolean/condition section and TARGET_RUNTIME_DLLS (target queries such as TARGET_PROPERTY, TARGET_OBJECTS, BUILD_INTERFACE, escaping) was NOT reliably summarized; for those use the other sources or re-fetch.

## Key concepts
- **Evaluated at generation time**, not while CMakeLists.txt runs, so `message()` cannot print their value. To debug, echo through an `add_custom_target(... COMMAND ${CMAKE_COMMAND} -E echo "$<...>")` or write with `file(GENERATE OUTPUT ... CONTENT ...)`.
- **Why they exist** — one configure step must serve multi-config generators (Visual Studio, Ninja Multi-Config) where Debug/Release is chosen at build time, so `if(CMAKE_BUILD_TYPE STREQUAL Debug)` is wrong there; use `$<CONFIG:Debug>`.
- **Conditional form** — `$<cond:text>` gives text if cond is 1, empty if 0, anything else is an error. `$<IF:c,a,b>` (3.8+), `$<BOOL:x>`, `$<AND:..>`, `$<OR:..>`, `$<NOT:..>`; IF/AND/OR short-circuit since 3.28 (so a non-evaluable branch is safe).
- **Common queries** — `$<CONFIG>`, `$<CONFIG:Debug,Release>` (case-insensitive list), `$<PLATFORM_ID:Windows>`, `$<CXX_COMPILER_ID:MSVC>` (3.15+ allows several IDs), `$<COMPILE_LANGUAGE:CXX>`, `$<COMPILE_LANG_AND_ID:CXX,MSVC>` (name from the page's table of contents; semantics unverified), `$<COMPILE_FEATURES:...>`, `$<STREQUAL:a,b>` (case-sensitive), `$<VERSION_LESS:a,b>`, `$<IN_LIST:x,list>`.
- **Nested use** — e.g. `$<$<CXX_COMPILER_ID:MSVC>:/W4>` (a condition expression as the condition of another); this is the idiom for per-compiler warnings flags.
- **Link/compile split** — `$<LINK_ONLY:lib>` contributes only to link usage (not compile requirements); `$<COMPILE_ONLY:...>` (3.27+, CMP0099) the reverse. `$<LINK_LIBRARY:WHOLE_ARCHIVE,lib>` and `$<LINK_GROUP:RESCAN,libs>` (3.24+) control how libraries are linked. `$<LINK_LANGUAGE:...>` (3.18+) is not allowed in link-library properties.
- **Target queries** — `$<TARGET_FILE:t>` is the full path of the built binary (adds a dependency only inside add_custom_command/add_custom_target); related forms give the directory, name, prefix, suffix. **`$<TARGET_RUNTIME_DLLS:t>` (3.21+)** is the list of DLLs from SHARED targets the executable/shared/module target depends on transitively; empty on non-DLL platforms; imported SHARED libs must set IMPORTED_LOCATION to the .dll or they are skipped. **`$<TARGET_RUNTIME_DLL_DIRS:t>` (3.27+)** gives their directories (handy for a PATH-setting script).
- **Strings/lists/paths** — `$<STRING:...>` (4.3+), `$<LIST:...>` incl. TRANSFORM/SORT/FILTER (3.27+), `$<PATH:...>` (3.24+); commas inside arguments need `$<COMMA>`.
- **Quoting** — quote expressions containing spaces, semicolons or newlines so they stay one argument; for custom commands use `VERBATIM` and `COMMAND_EXPAND_LISTS` (needed to expand `$<TARGET_RUNTIME_DLLS:..>` into separate arguments).
- **BUILD_INTERFACE / INSTALL_INTERFACE** — see S009/S010; not summarized from this page (truncation).

## Definitions
| Term | Definition |
|---|---|
| Generator expression | `$<...>` text evaluated when the build system is generated, with knowledge of config, target, language |
| Multi-config generator | Generator where configuration is chosen at build time (Visual Studio, Ninja Multi-Config) |
| Usage-requirement context | Evaluation for a consumer: compile-only vs link-only handling via LINK_ONLY/COMPILE_ONLY |

## Worked examples
1. Per-compiler warnings: `target_compile_options(app PRIVATE $<$<CXX_COMPILER_ID:MSVC>:/W4> $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra>)`.
2. Config-specific define: `target_compile_definitions(app PRIVATE $<$<CONFIG:Debug>:MY_DEBUG>)`.
3. Copy DLLs next to the exe: `add_custom_command(TARGET app POST_BUILD COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_RUNTIME_DLLS:app> $<TARGET_FILE_DIR:app> COMMAND_EXPAND_LISTS)` (the page contains a POST_BUILD example of this kind; exact wording of its command not read; guard against an empty list, since `copy_if_different` with no files errors in some versions, unverified).
4. Nested nesting test: `$<$<VERSION_LESS:$<CXX_COMPILER_VERSION>,4.2.0>:OLD_COMPILER>`.

## Common misconceptions / pitfalls
- Using `if(CMAKE_BUILD_TYPE ...)` or `if($<...>)`: genex do not work in if() or message().
- Wrapping a list-producing expression without COMMAND_EXPAND_LISTS: it arrives as one `a;b` argument.
- Unquoted spaces split the expression into several arguments.
- Case: `$<CONFIG:debug>` matches Debug, but `$<STREQUAL:...>` is case-sensitive.

## 3.x vs 4.x
3.28 short-circuit; 4.3 string expressions and string comparators; 4.5 (newer than installed 4.4.4) bound operands, global/directory/rule property expressions, `$<_0>`/`$<_1>`, colons in property names, NEEDED_LIBRARY. Nothing in the fetched part was removed in 4.x.

## Notable quotes
None.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 4-5. Good as a reference; needs hands-on exercises. Beginners should first learn the 5-6 idioms above.
