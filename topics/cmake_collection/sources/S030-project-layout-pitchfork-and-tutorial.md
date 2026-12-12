---
id: S030
title: "The Pitchfork Layout (PFL) spec, and the official CMake Tutorial (steps 0-11, Step 1 detail)"
authors: "Colby Pike (Pitchfork spec); Kitware (CMake tutorial)"
type: docs
location: "https://raw.githubusercontent.com/vector-of-bool/pitchfork/develop/data/spec.bs ; https://cmake.org/cmake/help/latest/guide/tutorial/index.html ; https://cmake.org/cmake/help/latest/guide/tutorial/Getting%20Started%20with%20CMake.html"
published: "unknown (spec, status DREAM); tutorial = latest docs (4.5.1)"
accessed: 2026-12-11
reliability: B
subtopics: ["project structure", "recommended layout", "official tutorial", "add_subdirectory", "target_sources FILE_SET"]
---
## Overview
Pitchfork is a community convention (not an official standard; the spec itself is marked "Status: DREAM") for top-level directories of C/C++ projects. The official tutorial shows the CMake mechanics. Pages read through WebFetch extraction. Reliability B: the spec is by one author, the tutorial is A.

## Key concepts
- **Pitchfork top-level directories** — `build/` (never committed; `_build/` if the build system owns `build/`), `src/` (compiled sources; private headers when `include/` exists), `include/` (public headers, optional), `tests/` (non-unit tests; must be disableable when embedded), `examples/` (disableable), `external/` (embedded third-party projects, kept close to upstream), `extras/`, `libs/` (submodules; excludes `src/`+`include/`), `data/`, `tools/`, `docs/`. "Other directories should not appear at the root." The spec defines no `apps/` directory; an `apps/` or `app/` folder is a common local convention, not Pitchfork.
- **Header placement** — separate: public in `include/<name>/...`, private plus sources in `src/` with mirrored paths; or merged: headers beside sources in `src/`.
- **Test placement** — merged (recommended by the spec): `foo.test.cpp` beside `foo.cpp`; or separate under `tests/`.
- **Official tutorial outline** — Step 0 prerequisites/generators; 1 Getting Started (executable, library, linking, subdirectories); 2 language fundamentals; 3 cache variables and presets; 4 target commands; 5 library concepts (static/shared/interface/object); 6 system introspection; 7 custom commands; 8 CTest; 9 install/export; 10 find_package; 11 aliases and generator expressions. Each step has its own folder with the previous step's solution as a starting point.
- **Tutorial Step 1 details** — `cmake_minimum_required(VERSION 3.23)`, `project(Tutorial)`, `add_executable(Tutorial)` then `target_sources(Tutorial PRIVATE Tutorial/Tutorial.cxx)`; library with `add_library(MathFunctions)`, `target_sources(... PUBLIC FILE_SET HEADERS ...)`; `target_link_libraries(Tutorial PRIVATE MathFunctions)`; then move commands into per-directory CMakeLists and use `add_subdirectory`. Build: `cmake -B build` and `cmake --build build`. It uses FILE_SET/BASE_DIRS instead of `target_include_directories` (cf. S011).

## Definitions
| Term | Definition |
|---|---|
| Merged placement | Headers and sources side by side in `src/` |
| Separate placement | Public headers in `include/`, sources and private headers in `src/` |

## Worked examples
Layout for a course project (our synthesis from the spec): `CMakeLists.txt`, `CMakePresets.json`, `include/mylib/api.hpp`, `src/api.cpp`, `src/CMakeLists.txt`, `tests/CMakeLists.txt`, `examples/` or `apps/` for executables (apps/ is local convention). Root file does `add_subdirectory(src)` and `if(BUILD_TESTING) add_subdirectory(tests)`.

## Common misconceptions / pitfalls
- Treating Pitchfork as an official rule; it is a convention and the tutorial itself uses a different layout (Tutorial/, MathFunctions/).
- The tutorial page says no minimum CMake version on its index; Step 1 uses 3.23.

## Notable quotes
"Other directories should not appear at the root." (Pitchfork spec, top-level layout)

## Conflicts with other sources
S026 (Modern CMake) structure chapter suggests `src/`, `include/`, `apps/`, `tests/` (its own convention); Pitchfork names `examples/` and has no `apps/`. Record as convention, not fact.

## Usefulness for teaching
Project structure day. Gap: only one independent layout source; no Windows-specific advice.
