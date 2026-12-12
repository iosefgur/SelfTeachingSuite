---
id: S009
title: "cmake-buildsystem(7) + add_library + add_executable + target_link_libraries (CMake latest manual)"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-buildsystem.7.html ; https://cmake.org/cmake/help/latest/command/add_library.html ; https://cmake.org/cmake/help/latest/command/add_executable.html ; https://cmake.org/cmake/help/latest/command/target_link_libraries.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["target types", "add_executable/add_library", "target_link_libraries", "PRIVATE/PUBLIC/INTERFACE propagation", "usage requirements", "ALIAS/IMPORTED targets", "multi-config generators"]
---
## Overview
Official reference for the target model: what each library type is, how usage requirements travel along link edges, and the exact signatures of the three core commands. NOTE: all four pages were read only through a fetch summary (WebFetch), not as raw text; the buildsystem page was truncated at about 100k of 107k characters (the tail on install preparation was not read). The "latest" docs are 4.5.1, newer than the installed 4.4.4, so items marked 4.5 below do not work locally.

## Key concepts
- **Targets are the unit** — executables and libraries are targets; build settings are attached to targets with `target_*` commands rather than directory-wide variables. (buildsystem, "Build Specification and Usage Requirements")
- **Scope keywords** — PRIVATE affects only the target itself, INTERFACE only its consumers, PUBLIC both. Rule of thumb: PUBLIC if the dependency shows in your public headers, PRIVATE if only .cpp files use it, INTERFACE if only your headers (no compiled code) need it.
- **Usage requirements live in INTERFACE_* properties** (INTERFACE_COMPILE_DEFINITIONS, INTERFACE_INCLUDE_DIRECTORIES, INTERFACE_LINK_LIBRARIES, INTERFACE_LINK_OPTIONS ...) and flow transitively through target_link_libraries.
- **Library types** — STATIC (archive; its own link deps are recorded and passed on to consumers), SHARED (dynamic; expected to export at least one symbol), MODULE (plugin, loaded at run time, cannot be named in target_link_libraries), OBJECT (compiled objects only; consume with `$<TARGET_OBJECTS:x>` or link to it, 3.12+), INTERFACE (no artifact; header-only libs and bundles of requirements), ALIAS (read-only second name, `Project::core` style), IMPORTED (pre-built, no build rules, set IMPORTED_LOCATION and, for Windows SHARED, IMPORTED_IMPLIB).
- **Default type** — `add_library(x src.cpp)` is STATIC unless BUILD_SHARED_LIBS is ON. SHARED and MODULE get POSITION_INDEPENDENT_CODE ON automatically. A resource-only DLL on Windows should be MODULE because SHARED expects an import library.
- **target_link_libraries items** — target name (adds build-order dependency and usage requirements; names with `::` must exist as imported/alias targets, otherwise configure-time error), full path, bare name (becomes -lfoo / foo.lib), flag (starts with `-`; prefer target_link_options), generator expression, and legacy `debug`/`optimized`/`general` keywords.
- **Plain signature (no keyword)** — makes the dependency transitive (stored in INTERFACE_LINK_LIBRARIES); prefer explicit keywords. Do not mix plain and keyword forms on one target.
- **Link graph must be acyclic** for properties; cyclic static libraries are repeated on the link line (A B A B).
- **Compatible interface properties** — e.g. POSITION_INDEPENDENT_CODE must agree between a target and dependencies; custom ones via COMPATIBLE_INTERFACE_BOOL/STRING/NUMBER_MAX/NUMBER_MIN.
- **BUILD_INTERFACE / INSTALL_INTERFACE** genex separate build-tree paths from install-tree paths.
- **Config handling** — single-config (Ninja, Makefiles) uses CMAKE_BUILD_TYPE at configure time; multi-config (Visual Studio, Ninja Multi-Config) picks config at build time. Use `$<CONFIG:Debug>` not CMAKE_BUILD_TYPE comparisons.
- **Windows** is a DLL platform: a SHARED target's .dll is the runtime artifact, the .lib import library is the archive artifact, and the import library exists only if at least one symbol is exported.
- **Executable target** — `add_executable(name [WIN32] [MACOSX_BUNDLE] [EXCLUDE_FROM_ALL] sources...)`; WIN32 gives a /SUBSYSTEM:WINDOWS app (WinMain). Imported and alias executables exist for use in add_custom_command.

## Definitions
| Term | Definition |
|---|---|
| Usage requirement | Compile/link property a target needs its consumers to inherit |
| Build specification | Properties a target needs to build itself |
| Import library | .lib that lets the linker bind to a DLL on Windows |
| Interface library | Target with no compiled output, only requirements (optionally sources, 3.19+) |
| Imported target | Name for an external pre-built artifact, immutable once defined |

## Worked examples
1. archive (SHARED) sets `target_compile_definitions(archive INTERFACE USING_ARCHIVE_LIB)`. `extras` does `target_link_libraries(extras PUBLIC archive)` so extras' consumers also see USING_ARCHIVE_LIB; `target_link_libraries(extras PRIVATE serialization)` is not propagated.
2. Header-only: `add_library(hdrs INTERFACE)` + `target_include_directories(hdrs INTERFACE include)`; consumers just link `hdrs`.
3. Object library reuse: `add_library(objs OBJECT a.cpp b.cpp)` then `add_executable(app main.cpp $<TARGET_OBJECTS:objs>)`.
4. Namespaced alias: `add_library(Project::core ALIAS core)` then `target_link_libraries(app PRIVATE Project::core)`; a typo in a `::` name errors at configure time instead of becoming a silent -l flag.

## Common misconceptions / pitfalls
- Thinking PUBLIC/PRIVATE only affects linking; it also controls include dirs, defines and options propagation.
- Using a SHARED library that exports nothing on Windows (no .lib produced).
- Object libraries cannot have PRE_BUILD/PRE_LINK/POST_BUILD commands.
- Absolute paths inside INTERFACE_LINK_LIBRARIES break relocatable installed packages.
- Comparing CMAKE_BUILD_TYPE under Visual Studio generator (empty there).

## 3.x vs 4.x differences (as stated on the pages)
- 3.11 sources optional at creation; 3.12 link to object libs; 3.13 target_link_libraries on targets of other directories, link dirs/options; 3.16 PCH; 3.19 INTERFACE libs may have sources; 3.23 file sets; 3.28 CXX_MODULES file sets; 3.30 custom transitive properties, and SHARED on platforms without shared support now errors (CMP0164).
- 4.0: LINKER: / SHELL: prefixes for portable link options documented under target_link_libraries (page marks 4.0+; the feature itself is older in link-options docs, unverified).
- 4.2: `add_library(x INTERFACE SYMBOLIC)`. 4.4: a file may belong to at most one non-HEADERS file set (CMP0211). 4.5 (newer than installed 4.4.4): ALIAS names usable with set_property/target_link_libraries/install/export; test_prep and install_prep targets.

## Notable quotes
None (paraphrased).

## Conflicts with other sources
None found yet.

## Usefulness for teaching
Core of Day 1-3 (targets, library types, propagation). Beginner-to-intermediate. Weakness: few worked examples, so lessons need own small projects.
