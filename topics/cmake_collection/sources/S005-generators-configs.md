---
id: S005
title: "Generators and build configurations: cmake-generators(7), CMAKE_BUILD_TYPE, CMAKE_CONFIGURATION_TYPES, GENERATOR_IS_MULTI_CONFIG"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-generators.7.html ; .../variable/CMAKE_BUILD_TYPE.html ; .../variable/CMAKE_CONFIGURATION_TYPES.html ; .../prop_gbl/GENERATOR_IS_MULTI_CONFIG.html"
published: "latest manual (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["generators", "single- vs multi-config", "CMAKE_BUILD_TYPE vs --config", "CMAKE_CONFIGURATION_TYPES"]
---
Read method: all four pages read ONLY through the fetch tool's summary.

## Overview
What a generator is, which families exist, and how build type selection works differently for single-config (Makefiles, Ninja) and multi-config (Visual Studio, Xcode, Ninja Multi-Config) generators.

## Key concepts
- **Generator** writes the input files of a native build system; one generator per build tree; list depends on platform (`cmake --help`).
- **Command-line build tool generators** (Makefiles variants incl. NMake, MinGW, MSYS; Ninja; Ninja Multi-Config; FASTBuild) require launching CMake from an environment already set up for the compiler and tool.
- **IDE generators** (Visual Studio 2005..VS 18 2026, Xcode, Green Hills MULTI) set up their own environment, so CMake can be run from any shell. (Statement is from the generators manual; behavior with Ninja + MSVC needs a Developer prompt or vcvars.)
- **Extra generators** (CodeBlocks, CodeLite, Eclipse CDT4, Kate, Sublime Text 2) deprecated since 3.27; use cmake-file-api(7).
- **Single-config** — CMAKE_BUILD_TYPE set at configure time (Debug, Release, RelWithDebInfo, MinSizeRel, or custom). If unset the toolchain default applies, often empty (no optimization flags set by CMake), which is usually undesirable. Initialized at first project()/enable_language() from the CMAKE_BUILD_TYPE environment variable if set.
- **Multi-config** — CMAKE_CONFIGURATION_TYPES (semicolon list) lists the available configs; the build type is chosen at build time with `cmake --build --config X` (or in the IDE); CMAKE_BUILD_TYPE is ignored. Applies to Visual Studio, Xcode, Ninja Multi-Config.
- **Detection in code** — read-only global property GENERATOR_IS_MULTI_CONFIG (since 3.9): `get_property(m GLOBAL PROPERTY GENERATOR_IS_MULTI_CONFIG)`. Prefer this over testing CMAKE_BUILD_TYPE; use generator expressions `$<CONFIG>` for per-config logic.
- **Case sensitivity** of config names depends on context; see Build Configurations in cmake-buildsystem(7).

## Definitions
| Term | Definition |
|---|---|
| single-config generator | one configuration per build tree, chosen at configure time |
| multi-config generator | all configurations in one build tree, chosen at build time |
| Ninja Multi-Config | Ninja-based multi-config generator (named only, not detailed in the fetch) |

## Worked examples
```
cmake -S . -B build-ninja -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build-ninja

cmake -S . -B build-vs -G "Visual Studio 18 2026"
cmake --build build-vs --config Release
```
(Generator name from the generator list; confirm against local `cmake --help`.)

## Common misconceptions / pitfalls
- Passing -DCMAKE_BUILD_TYPE=Release to a Visual Studio generator does nothing useful; use --config.
- Passing --config to a Ninja build does nothing.
- Empty CMAKE_BUILD_TYPE with Makefiles/Ninja gives a build with no -O/-g flags from CMake.
- Do not hard-code `if(CMAKE_BUILD_TYPE STREQUAL Debug)` in code that must also work with multi-config; use generator expressions.

## Notable quotes
None.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 1-2 and 'Windows' lessons. Gap: default generator on Windows, Ninja Multi-Config details (CMAKE_DEFAULT_BUILD_TYPE, CMAKE_CROSS_CONFIGS) and the VS environment/vcvars specifics were not found in these pages; the fetch summary noted they were not covered.

## Correction (2026-12-11)
The empty-or-Debug default of CMAKE_BUILD_TYPE is a platform/toolchain matter, not a CMake-version difference: with MSVC the platform module sets Debug (S025); GCC/Clang on Linux leave it empty. Do not list it as a 3.x vs 4.x change.
