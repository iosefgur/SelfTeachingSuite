---
id: S016
title: "Build speed and C++20 modules in CMake: target_precompile_headers, UNITY_BUILD, <LANG>_COMPILER_LAUNCHER, cmake-cxxmodules(7)"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/command/target_precompile_headers.html ; .../prop_tgt/PRECOMPILE_HEADERS.html ; .../prop_tgt/UNITY_BUILD.html ; .../prop_tgt/LANG_COMPILER_LAUNCHER.html ; .../manual/cmake-cxxmodules.7.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["precompiled headers", "unity builds", "compiler launcher / ccache", "C++20 modules", "build performance"]
---
## Overview
The CMake mechanisms for faster builds and the state of C++20 module support. All pages were read only through a fetch summary (WebFetch). The PRECOMPILE_HEADERS property page is nearly empty and just points to the command page. ccache itself (install, config, MSVC support) is NOT covered by any fetched page.

## Key concepts
- **target_precompile_headers (3.16+)** — `target_precompile_headers(t PRIVATE <vector> "pch.h")`; PRIVATE fills PRECOMPILE_HEADERS, INTERFACE fills INTERFACE_PRECOMPILE_HEADERS, PUBLIC both; IMPORTED targets accept only INTERFACE. Names in `<>` or explicit quotes are used as written; other names are resolved against the current source dir and included by absolute path. CMake adds the forced include for you, so sources need no `#include "pch.h"` (forced-include behavior is the well-known design; not stated in the fetched text). Avoid PUBLIC/INTERFACE on exported targets or wrap in `$<BUILD_INTERFACE:>`. Generator expressions allowed; `$<COMPILE_LANGUAGE:CXX>` limits to one language; `$<ANGLE-R>` for a `>` inside brackets.
- **REUSE_FROM** — `target_precompile_headers(b REUSE_FROM a)` reuses a's compiled PCH; errors if b already has its own PCH list; both targets must have identical flags/definitions or the compiler may reject it (GCC -Winvalid-pch example).
- **Unity builds (3.16+)** — UNITY_BUILD ON compiles generated files that `#include` batches of your sources. Initialized from CMAKE_UNITY_BUILD; the docs say projects should not force it on themselves, leave it to the developer on the command line (`-DCMAKE_UNITY_BUILD=ON`). BATCH mode (default) with UNITY_BUILD_BATCH_SIZE; GROUP mode via UNITY_GROUP. Opt single files out with source property SKIP_UNITY_BUILD_INCLUSION (4.4 added the same for file sets). Files with their own COMPILE_OPTIONS/DEFINITIONS/FLAGS/INCLUDE_DIRECTORIES, and C++ module sources, are not merged. Risks: ODR/name clashes (anonymous namespaces, same static names, macros); helpers UNITY_BUILD_UNIQUE_ID, UNITY_BUILD_CODE_BEFORE/AFTER_INCLUDE.
- **Compiler launcher (3.4+)** — `CMAKE_CXX_COMPILER_LAUNCHER` (variable, initializes target property CXX_COMPILER_LAUNCHER at target creation, so set it BEFORE defining targets, e.g. `-DCMAKE_CXX_COMPILER_LAUNCHER=ccache`) prefixes each compile command with a tool such as ccache or distcc. The page names only Makefile and Ninja generators as supporting it and is silent on Visual Studio generators; so on this machine use Ninja (installed 1.13.2). Genex allowed in the value since 3.25.
- **C++20 modules (3.28+)** — scanning/building works with Ninja (>= 1.11), Ninja Multi-Config and Visual Studio 17 2022 / 18 2026 generators. Compilers: MSVC toolset 14.34+, Clang 16+, clang-cl 19.1+ (not VS ClangCl toolset), GCC 14+. Declare module sources in `target_sources(t PUBLIC FILE_SET CXX_MODULES FILES ...)` (always scanned); otherwise scanning follows CXX_SCAN_FOR_MODULES / CMP0155 rules (on for C++20+ targets under NEW). Projects not using modules can set `CMAKE_CXX_SCAN_FOR_MODULES 0` to skip the scan. `import std`: 4.5+, Ninja generators only, needs MSVC 14.36+ (or Clang 18.1.2+, GCC 15+). Limits: header units unsupported; VS generators cannot export BMI info or build BMIs from IMPORTED targets. Page says implementation details may change between CMake versions; it does not use the word "experimental" for the feature as a whole.

## Definitions
| Term | Definition |
|---|---|
| PCH | Precompiled header: parsed header state stored once and reused by many translation units |
| Unity (jumbo) build | Compiling several .cpp files as one translation unit |
| Compiler launcher | Wrapper command (ccache, distcc) placed in front of the compiler invocation |
| BMI | Binary module interface produced when compiling a module unit |

## Worked examples
1. `target_precompile_headers(app PRIVATE <vector> <string> <unordered_map>)`, then compare full-rebuild time (`cmake --build . --clean-first`) with and without.
2. `cmake -S . -B build-u -G Ninja -DCMAKE_UNITY_BUILD=ON -DCMAKE_UNITY_BUILD_BATCH_SIZE=8` (the BATCH_SIZE variable name is inferred from the property naming; not confirmed on fetched pages).
3. Module target: `target_sources(m PUBLIC FILE_SET CXX_MODULES FILES m.cppm)` with `cxx_std_20` and Ninja; a consumer does `import m;`.

## Common misconceptions / pitfalls
- Expecting the launcher to work with the Visual Studio generator.
- Setting CMAKE_CXX_COMPILER_LAUNCHER after targets exist.
- Unity build "works on my machine" breakage from duplicate symbols or `using` leaks.
- PCH shared across targets with different defines (REUSE_FROM warns or fails).
- Assuming modules need no special generator: Makefiles generators are not in the supported list.

## 3.x vs 4.x
- 3.16 PCH+unity, 3.25 genex in launcher, 3.28 modules/CXX_MODULES, 3.29 OBJC unity, 3.31 CUDA unity.
- 4.4: clang-cl 19.1+ modules, per-target BMIs, file-set unity exclusion; installed 4.4.4 has these.
- 4.5 (newer than installed): `import std` and alias handling in target_precompile_headers. So `import std` is NOT available on the installed 4.4.4 via CMake's native support (per this page).

## Notable quotes
None.

## Conflicts with other sources
None found. The cxxmodules page does not call modules experimental, while community lore says "experimental"; the page itself only warns of unstable internals.

## Usefulness for teaching
Day 9-10 (advanced). Good for knowing what exists; thin on worked examples and nothing on ccache setup or measured speedups.
