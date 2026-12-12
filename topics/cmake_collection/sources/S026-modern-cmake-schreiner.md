---
id: S026
title: "Modern CMake (An Introduction to Modern CMake)"
authors: "Henry Schreiner and contributors (CLIUtils)"
type: web
location: "https://cliutils.gitlab.io/modern-cmake/ ; chapters read as raw Markdown from https://gitlab.com/CLIUtils/modern-cmake (chapters/intro/dodonot.md, intro/running.md, intro/newcmake.md, basics/variables.md, basics/functions.md, basics/comms.md, basics/structure.md)"
published: "living book; chapters mention releases up to CMake 4.4 (July 2026)"
accessed: 2026-12-11
reliability: B
subtopics: ["anti-patterns", "CMake language: variables, cache, lists, if(), functions", "running CMake: -S/-B/--build/--install, generators", "choosing a minimum version", "CMake 3.x vs 4.x changes", "configure_file", "project structure", "generator expressions", "install interface vs build interface"]
---
## Overview
Open, community-maintained introduction to target-based CMake by a CMake-community author. The book rendering is a JavaScript site, so the chapter text was read from the GitLab repository's raw Markdown (the actual text, not a fetch summary). Only the chapters listed above were read; the Testing, Packages, Features and Projects chapters were not. Good for rules of thumb and a running list of what each CMake release added.

## Key concepts
- **Anti-patterns list (Do's and Don'ts)** — do not use directory-wide commands such as `link_directories` and `include_directories`; do not force needless PUBLIC requirements such as `-Wall` (make them PRIVATE); do not GLOB sources, because the build tool does not notice added files unless CMake reruns (3.12+ adds `CONFIGURE_DEPENDS` to improve that); do not link to built files by path when a target exists; never omit PUBLIC/PRIVATE/INTERFACE in `target_link_libraries` (omitting it makes later linking keyword-less). (dodonot)
- **Patterns** — think in targets (an IMPORTED INTERFACE target bundles things that belong together); export the interface so a project works from build and install trees; write a Config.cmake for library users; make ALIAS targets so `add_subdirectory` and `find_package` give the same names; prefer functions over macros; use lowercase command names, uppercase for variables; use policy ranges. (dodonot)
- **Choosing a minimum version** — the page (headed for 2026) says never pick a minimum older than what supports your oldest compiler; lists OS-shipped versions (3.22 Ubuntu 22.04, 3.25 Debian 12, 3.28 Ubuntu 24.04, 3.31 Debian 13) and feature versions (3.11 FetchContent and IMPORTED INTERFACE, 3.12 `-j` in --build, 3.19 presets, 3.20 `cmake_path`, 3.24 package finder, 3.25 `block()`, 3.28 C++20 modules). The overview page recommends also setting a tested maximum (range syntax). (dodonot, home page via fetch summary)
- **Running CMake** — always build out of source; `cmake -S . -B build`, `cmake --build build`, `cmake --install build` (3.15+); `cmake --build` accepts `-v` (3.14+), `-j N` (3.12+), `--target`/`-t` (3.15+); pick compiler/generator on the first run in an empty directory (env CC/CXX, `-G`); `CMAKE_GENERATOR` env var (3.15+); `-D` sets cache options, `-L`/`-LH` lists them; common options CMAKE_BUILD_TYPE, CMAKE_INSTALL_PREFIX, BUILD_SHARED_LIBS, BUILD_TESTING; `--trace` and `--trace-source=file` debug configure. (running)
- **Variables and cache** — variables are scoped (function / subdirectory), `PARENT_SCOPE` writes one level up; lists are `;`-separated strings so `set(L "one" "two")` equals `set(L "one;two")`; always quote path variables `"${MY_PATH}"`; `set(V val CACHE STRING "doc")` does not replace an existing value (so `-D` wins), `FORCE` does; `INTERNAL` type implies FORCE and hides the entry; `option()` is the BOOL shortcut; cache is the text file CMakeCache.txt; properties are variables attached to targets/directories, many target properties are initialised from a `CMAKE_`-prefixed variable (e.g. CMAKE_CXX_STANDARD). (variables)
- **if()** — a bare name is dereferenced if it is not a constant; since policy CMP0054 (3.1) a quoted expansion is not expanded again; false constants are 0, OFF, NO, FALSE, N, IGNORE, NOTFOUND, empty, and names ending in -NOTFOUND. (functions)
- **Functions vs macros** — the only difference is scope; functions do not leak variables; no return values, so pass an output variable name and set it with PARENT_SCOPE; ARGN holds extra arguments, ARGV all; `cmake_parse_arguments` for named options/one-value/multi-value arguments with UNPARSED_ARGUMENTS. (functions)
- **Generator expressions** — evaluated at generate time, form `$<KEYWORD>` or `$<KEYWORD:value>`; `$<$<CONFIG:Debug>:--flag>`; never use the configure-time config on multi-config generators; `$<BUILD_INTERFACE:...>` / `$<INSTALL_INTERFACE:...>` for include dirs. (functions)
- **configure_file** — copies a template with `@VAR@`/`${VAR}` substitution (`@ONLY` restricts to `@VAR@`, `COPYONLY` just copies), `#cmakedefine` / `#cmakedefine01` for booleans; add the binary include dir for generated headers; version can be read from a header with `file(STRINGS ... REGEX)` then `project(... VERSION ...)`. (comms)
- **Project structure** — top CMakeLists.txt, per-directory CMakeLists (not inside include/), `include/<project>/` for public headers, `cmake/` for Find modules, `src/`, `apps/`, `tests/`, `extern/`; `/build*` in .gitignore; optional guard against in-source builds. (structure)
- **What changed per release (3.x to 4.x)** — 4.0 removed compatibility with policies below 3.5 (so `cmake_minimum_required(VERSION 3.4)` is an error but `3.4...3.15` is fine; `CMAKE_POLICY_VERSION_MINIMUM` works around third-party projects; under 3.10 already warned); 4.1 CMAKE_FIND_REQUIRED/OPTIONAL find keywords; 4.2 VS 18 2026 generator, `set(CACHE{var})`, `cmake -E copy_if_newer`; 4.3 Common Package Specification (CPS) import/export, instrumentation; 4.4 (released 2026-07-14) `cmake_diagnostic()`, `discover_tests()`, new SOURCES file set type, macro() keeps backslashes (CMP0219), new SamePatchVersion/SemanticVersion modes for `write_basic_package_version_file`. 3.12 gave `CONFIGURE_DEPENDS`, version ranges; 3.19 presets; 3.25 `block()`. (newcmake)

## Definitions
| Term | Definition (own words) |
|---|---|
| Cache variable | named value stored in CMakeCache.txt, set with -D or `set(... CACHE ...)`; not overwritten unless FORCE |
| Property | named value attached to a target, directory, source file etc. |
| Generator expression | `$<...>` text evaluated when build files are generated, can depend on config and target |
| CMAKE_POLICY_VERSION_MINIMUM | variable that overrides the minimum policy version so projects asking for < 3.5 still configure |

## Worked examples
- A `Version.h.in` with `@PROJECT_VERSION_MAJOR@` etc., turned into a header by `configure_file`, with the binary include dir added to the target. (comms)
- `function(SIMPLE REQUIRED_ARG)` printing `${ARGN}` and setting the named output with PARENT_SCOPE. (functions)
- `cmake_parse_arguments(PREFIX "SINGLE;ANOTHER" "ONE_VALUE" "MULTI_VALUES" ${ARGN})`. (functions)

## Common misconceptions / pitfalls
- Believing `include_directories` is harmless: it leaks into every target in the directory.
- Treating `file(GLOB)` as automatically tracking new files.
- Expanding a path variable unquoted (spaces break it).
- Reading the config at configure time under IDE/multi-config generators.
- Cache `set(... CACHE ...)` silently does nothing when the variable is already set.

## Notable quotes (<= 2)
- "Do not use global functions" (list item under CMake Antipatterns, dodonot).
- "Never select a minimum version older than the oldest compiler you support." (dodonot, 2026 section)

## Conflicts with other sources
- Lists a "typical" cache INTERNAL/FORCE idiom for globals; official docs discourage cache as global-variable storage (check against cmake.org set() page).
- The book states a stale-looking claim that ctest must run from the build dir "<3.20"; S025 shows `ctest --test-dir` works in 4.4.4 (consistent, just old).
- The chapter says "3.5 only if you really need it"; S025 shows 3.5 now warns and <3.5 errors in 4.4.4 (agrees).
- Home page recommends minimum 3.15/3.24 etc.; no conflict, but tells readers to give a max version, which S025 confirms (`3.4...3.31` works).

## Usefulness for teaching
Best for: anti-patterns day, language basics, "running CMake" day, version-history/migration notes. Intermediate. Gaps: no compiled walkthrough of PRIVATE/PUBLIC propagation here (home-page chapters on targets were not read); testing and packaging chapters unread.
