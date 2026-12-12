---
id: S003
title: "Cache vs normal variables: set(), unset(), option(), policies CMP0126 and CMP0077"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/set.html ; .../command/option.html ; .../command/unset.html ; .../policy/CMP0126.html ; .../policy/CMP0077.html ; cache section of .../manual/cmake-language.7.html"
published: "latest manual (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["cache vs normal variables", "option()", "set(CACHE)", "CMP0126", "CMP0077", "policies"]
---
Read method: all pages read ONLY through the fetch tool's summary. The CMakeDependentOption page URL tried (/command/cmake_dependent_option.html) returned 404, so that module is only mentioned via option() page.

## Overview
How CMake stores values that persist across configure runs (the cache) versus per-scope normal variables, how `${VAR}` chooses between them, and the two policies that change when a normal variable shadows or is removed by cache-setting commands.

## Key concepts
- **Cache entries** persist in CMakeCache.txt across runs, have an isolated binding scope and change only by explicit request (set(CACHE), unset(CACHE), -D).
- **Lookup** — `${VAR}` checks normal variable first and falls back to the cache only if no normal binding exists. A normal variable hides the cache entry; unset() can expose it again; `set(VAR "")` keeps it defined but empty. `$CACHE{VAR}` reads the cache directly.
- **set(CACHE) legacy form** `set(<var> <value> CACHE <type> <doc> [FORCE])`. Without FORCE an existing entry is not overwritten. Types: BOOL, FILEPATH, PATH, STRING, INTERNAL (INTERNAL implies FORCE and hides the entry in the GUI).
- **New form (CMake 4.2+)** `set(CACHE{<var>} [TYPE t] [HELP ...] [FORCE] VALUE ...)` and `unset(CACHE{<var>})` (4.2). Old syntax still works. Local 4.4.4 supports it; 3.x does not.
- **-D<var>=value** without a type: set() supplies the type; for PATH/FILEPATH a relative value becomes absolute relative to the current working directory.
- **option(<var> "<help>" [value])** — in project mode creates a BOOL cache entry, default OFF; in script mode sets a normal boolean variable. If the variable is already set (normal or cache) option() does nothing, subject to CMP0077. For options that depend on others use CMakeDependentOption.
- **CMP0077 (introduced 3.13)** — OLD: option() proceeds despite a same-named normal variable, creating the cache entry and removing the normal variable. NEW: option() does nothing if a normal variable exists. Scenario: parent does `set(BUILD_FOO OFF)` then `add_subdirectory(sub)` whose option(BUILD_FOO ...) would wipe the parent's value under OLD; NEW keeps it. Set by cmake_minimum_required(3.13+), cmake_policy(), or `CMAKE_POLICY_DEFAULT_CMP0077=NEW` for third-party subprojects.
- **CMP0126 (introduced 3.21)** — controls whether set(CACHE) removes a same-named normal variable from the current scope. NEW: never removes. OLD (default when unset): removes it if the cache entry did not exist, had no type (e.g. from `-DX=blah`), or FORCE/INTERNAL was used. option() is not affected. Variables: CMAKE_POLICY_WARNING_CMP0126, CMAKE_POLICY_DEFAULT_CMP0126.
- **Both policies** are documented as having deprecated OLD behavior that may be removed in the future; the 4.5.1 page still documents them (the fetched text did not say whether 4.x warns).

## Definitions
| Term | Definition |
|---|---|
| normal variable | scoped binding created by set(); lives in function/directory scope |
| cache entry | persistent typed variable in CMakeCache.txt |
| shadowing | normal variable hiding a same-named cache entry |
| FORCE | overwrite existing cache entry |

## Worked examples
```cmake
# parent CMakeLists.txt
set(BUILD_FOO OFF)            # normal variable
add_subdirectory(third_party) # contains option(BUILD_FOO "..." ON)
# CMP0077 NEW (cmake_minimum_required >= 3.13): BUILD_FOO stays OFF.
```
Idea: configure with `-DX=1`, then `set(X 2 CACHE STRING "")` - cache keeps 1 unless FORCE.

## Common misconceptions / pitfalls
- "set(X ... CACHE ...) in CMakeLists overrides the command line" - false without FORCE.
- A normal variable of the same name silently hides the cache value, so changes in cmake-gui or -D seem to be ignored.
- option() is not a general-purpose string/path cache setter; it is BOOL only.
- Editing CMakeLists defaults does not change an already populated cache.

## Notable quotes
None.

## Conflicts with other sources
None found. The CMP0077 page text said that when unset CMake "warns and uses OLD"; policy CMP0126 page says no warning when unset. This is consistent with two different policies.

## Usefulness for teaching
Day 2-3 material. Strong for "why my option is ignored" exercises. 3.x vs 4.x: CACHE{} syntax is 4.2+; policies exist since 3.13/3.21 and are NEW whenever cmake_minimum_required >= those versions.
