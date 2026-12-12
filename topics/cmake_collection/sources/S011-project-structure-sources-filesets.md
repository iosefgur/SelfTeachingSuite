---
id: S011
title: "target_sources / FILE_SET, add_subdirectory, cmake_minimum_required, and the official CMake Tutorial outline"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/command/target_sources.html ; .../command/add_subdirectory.html ; .../command/cmake_minimum_required.html ; https://cmake.org/cmake/help/latest/guide/tutorial/index.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["project structure", "add_subdirectory", "target_sources", "FILE_SET", "cmake_minimum_required and policies", "official tutorial"]
---
## Overview
How to split a project into directories and attach sources/headers to targets. All four pages were read only through a fetch summary (WebFetch). The tutorial index page only lists step titles; the step contents (and the example file tree) were NOT read, so do not cite specifics of the exercises.

## Key concepts
- **target_sources(<t> PRIVATE|PUBLIC|INTERFACE files...)** — adds sources after creation (works for add_executable, add_library, and custom targets since 3.20; custom targets accept only PRIVATE). PRIVATE+PUBLIC fill SOURCES, PUBLIC+INTERFACE fill INTERFACE_SOURCES. Lets each subdirectory contribute files to a target defined in a parent.
- **Relative paths (3.13+, CMP0076)** — resolved against CMAKE_CURRENT_SOURCE_DIR of the calling directory, not the target's directory. Paths starting with a generator expression are not modified.
- **FILE_SET (3.23+)** — `target_sources(lib PUBLIC FILE_SET HEADERS BASE_DIRS include FILES include/lib/a.h)`. Name: letters, digits, underscore; capitalized names are reserved for predefined types. TYPE is required unless the set name is itself a type (HEADERS, CXX_MODULES). BASE_DIRS defaults to the current source dir; every file must lie under a base dir and base dirs may not nest. Header sets add their BASE_DIRS to include directories automatically and can be installed with `install(TARGETS ... FILE_SET HEADERS)` (install behavior described on the buildsystem page, not this one; unverified here).
- **add_subdirectory(src [bin] [EXCLUDE_FROM_ALL] [SYSTEM])** — processes the subdirectory's CMakeLists.txt immediately; `bin` defaults to the source_dir path (so the binary dir mirrors the source layout); EXCLUDE_FROM_ALL keeps its targets out of the default build; SYSTEM (3.25+) marks created targets as SYSTEM so their headers are treated as system includes. Variable scope: the subdirectory sees a copy of parent variables and its changes do not flow back (general CMake behavior; NOT stated on this fetched summary, verify in cmake-language docs).
- **cmake_minimum_required(VERSION min[...policy_max])** — sets policies introduced up to the policy version to NEW; later policies stay unset. The `...max` form (3.12+) says "tested up to". It does not forbid newer CMake.
- **Tutorial outline (CMake 4.5.1)** — Step 0 setup/generators; 1 executable, library, subdirectories; 2 language (macros, functions, lists, include); 3 options, cache variables, presets; 4 target commands in depth; 5 static/shared/interface/object libraries; 6 system introspection; 7 custom commands and generated files; 8 CTest; 9 install/export; 10 find_package; 11 aliases and generator expressions. A ready-made course skeleton.

## Definitions
| Term | Definition |
|---|---|
| File set | Named group of files attached to a target with a type (HEADERS, CXX_MODULES) and base directories |
| Base directory | Root under which file-set paths are located; added as include dir for HEADERS sets |
| Policy | CMP#### switch that keeps old behavior until the project opts into NEW |

## Worked examples
1. Root CMakeLists: `add_executable(app main.cpp)`, `add_subdirectory(libs/util)`, `target_link_libraries(app PRIVATE util)`; libs/util/CMakeLists.txt defines `add_library(util util.cpp)` and `target_include_directories(util PUBLIC include)`.
2. Header file set for a library (see above) replaces manual include directory + install(DIRECTORY).
3. `add_subdirectory(third_party/foo EXCLUDE_FROM_ALL SYSTEM)` keeps vendored code out of default builds and quiet on warnings.

## Common misconceptions / pitfalls
- Relative paths in target_sources called from a subdirectory for a parent's target (CMP0076 behavior).
- Mixing one file into several non-HEADERS file sets is an error from 4.4 (CMP0211, from the buildsystem page).
- Setting minimum version too old: from 4.0, requesting a policy version below 3.5 is an error, so a legacy CMakeLists.txt with `cmake_minimum_required(VERSION 2.8)` stops configuring on 4.x (workaround variable CMAKE_POLICY_VERSION_MINIMUM). Versions below 3.10 only warn deprecation on 3.31+.

## 3.x vs 4.x
- 4.0: compatibility with < 3.5 removed (hard error). 3.27/3.31: deprecation warnings preceded it.
- 4.5 (newer than installed 4.4.4): alias targets accepted by target_sources.

## Notable quotes
"Compatibility with versions of CMake older than 3.5 is removed." (cmake_minimum_required page, 4.0 note)

## Conflicts with other sources
None found yet.

## Usefulness for teaching
Day 1-4: project layout, subdirectories, modern header handling. Weak on layout best-practice guidance (no recommended tree); pair with a tutorial or guide source from another researcher.
