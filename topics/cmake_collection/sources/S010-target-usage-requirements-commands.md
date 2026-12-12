---
id: S010
title: "target_include_directories, target_compile_definitions, target_compile_options, target_compile_features, CXX_STANDARD, cmake-compile-features(7), MSVC_RUNTIME_LIBRARY, target property list"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/command/target_include_directories.html ; .../command/target_compile_definitions.html ; .../command/target_compile_options.html ; .../command/target_compile_features.html ; .../prop_tgt/CXX_STANDARD.html ; .../manual/cmake-compile-features.7.html ; .../prop_tgt/MSVC_RUNTIME_LIBRARY.html ; .../manual/cmake-properties.7.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["target_include_directories", "target_compile_definitions/options/features", "target properties", "C++ standard selection", "MSVC runtime library"]
---
## Overview
The per-target "build specification" commands and the properties they fill. All pages were read only through a fetch summary (WebFetch), not as raw text. The properties index was reduced to the relevant names, without descriptions.

## Key concepts
- **All four commands share one pattern** — each item group needs PRIVATE/PUBLIC/INTERFACE; PRIVATE+PUBLIC fill the target's own property (INCLUDE_DIRECTORIES, COMPILE_DEFINITIONS, COMPILE_OPTIONS, COMPILE_FEATURES), PUBLIC+INTERFACE fill the INTERFACE_ twin that consumers read. Repeated calls append in call order. Generator expressions are allowed.
- **target_include_directories** — relative paths are made absolute against the current source dir. `SYSTEM` marks dirs as system includes (warnings suppressed, searched after normal ones; also feeds INTERFACE_SYSTEM_INCLUDE_DIRECTORIES). `BEFORE`/`AFTER` control ordering. Use `$<BUILD_INTERFACE:...>` and `$<INSTALL_INTERFACE:include>` for relocatable packages; relative paths are fine only in INSTALL_INTERFACE (relative to the prefix).
- **target_compile_definitions** — a leading `-D` is stripped and empty items are ignored, so `FOO`, `-DFOO` are identical. `NAME=VALUE` is supported. The page gives no quoting rules for values with spaces.
- **target_compile_options** — appends to COMPILE_OPTIONS; `BEFORE` prepends. De-duplication can split groups (`-option A -option B` becomes `-option A B`) since 3.12; keep a group together with `"SHELL:-option A"`. Applies to all languages in the target, so use `$<COMPILE_LANGUAGE:CXX>` to restrict. Link-time flags belong to target_link_options.
- **target_compile_features** — states what the target needs, e.g. `cxx_std_20`. CMake errors if the compiler lacks it and adds a flag (like -std=...) if needed. `cxx_std_NN` meta-features mean "compiler mode at least NN"; they propagate transitively with PUBLIC/INTERFACE, which is the preferred way for a library to demand C++20 from its users.
- **CXX_STANDARD / CXX_STANDARD_REQUIRED / CXX_EXTENSIONS** — CXX_STANDARD values 98, 11, 14, 17, 20, 23, 26 (26 needs 3.25+); initialized from CMAKE_CXX_STANDARD. Without CXX_STANDARD_REQUIRED ON, CMake may silently decay to an older standard. The default CXX_EXTENSIONS follows the compiler default (policy CMP0128 changed the older "ON" default). Since 3.26 the -std flag is placed before target_compile_options flags. The MSVC page notes Visual Studio generators cannot precisely control where the language standard flag lands.
- **MSVC_RUNTIME_LIBRARY (3.15+)** — values MultiThreaded (/MT), MultiThreadedDLL (/MD), MultiThreadedDebug (/MTd), MultiThreadedDebugDLL (/MDd). Default when unset: `MultiThreaded$<$<CONFIG:Debug>:Debug>DLL`. Requires policy CMP0091 NEW before the first project() (automatic with cmake_minimum_required 3.15+). Variable form: CMAKE_MSVC_RUNTIME_LIBRARY. Mixing runtimes between a library and its consumer is a classic link problem.
- **Property families worth knowing** — *_OUTPUT_DIRECTORY(_<CONFIG>) for RUNTIME/LIBRARY/ARCHIVE/PDB, OUTPUT_NAME, POSITION_INDEPENDENT_CODE, WINDOWS_EXPORT_ALL_SYMBOLS, LINKER_LANGUAGE, EXPORT_COMPILE_COMMANDS, UNITY_BUILD*, PRECOMPILE_HEADERS*, and VS_* (e.g. VS_DEBUGGER_WORKING_DIRECTORY, VS_DEBUGGER_ENVIRONMENT) for the Visual Studio generator.

## Definitions
| Term | Definition |
|---|---|
| Meta-feature | `cxx_std_NN` requirement meaning the compiler must run in at least that standard |
| SYSTEM include | Directory treated by the compiler as a system header path (e.g. /external:I or -isystem) |
| Standard decay | Falling back to an older -std flag when the requested one is unavailable and REQUIRED is off |

## Worked examples
1. Library demanding C++20 from consumers: `target_compile_features(mylib PUBLIC cxx_std_20)`.
2. Public headers in `include/`, private ones in `src/`: `target_include_directories(mylib PUBLIC $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include> $<INSTALL_INTERFACE:include> PRIVATE src)`.
3. Static MSVC runtime: `set_target_properties(app PROPERTIES MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")`.

## Common misconceptions / pitfalls
- Directory-wide `include_directories`/`add_definitions` leak settings to unrelated targets; target_ forms avoid this.
- Forgetting CXX_STANDARD_REQUIRED yields silent decay.
- `-DFOO` and `FOO` are equal, but IntelliSense may treat `FOO` and `FOO=1` differently.
- Per-language options need `$<COMPILE_LANGUAGE:...>` or they hit C and CXX files alike.

## 3.x vs 4.x
Only difference stated on these pages: from 4.5 an ALIAS target name can be used with these commands (applies to the aliased target); in 4.4 and older this errors. cxx_std_23/26 availability depends on CMake 3.20/3.25 and compiler; installed 4.4.4 is fine.

## Notable quotes
None.

## Conflicts with other sources
None found yet. The target_compile_features and CXX_STANDARD pages do not explain each other's relationship; only the compile-features manual does.

## Usefulness for teaching
Day 2-3 core. Short pages, few examples; lessons must provide exercises (e.g. inspect with `cmake --build --verbose`).
