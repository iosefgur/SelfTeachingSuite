---
id: S018
title: "FetchContent module (CMake reference manual, latest = 4.5.1)"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/module/FetchContent.html"
published: "unknown (living docs, version 4.5.1 at access time)"
accessed: 2026-12-11
reliability: A
subtopics: ["FetchContent", "FIND_PACKAGE_ARGS", "OVERRIDE_FIND_PACKAGE", "dependency management"]
---
## Overview
Official reference for downloading dependencies at configure time and adding them to the build. Read only through a fetch summary, not verbatim; re-verify specific option details when writing questions. The Using Dependencies guide (S017) gives the conceptual overview.

## Key concepts
- **Configure-time population** — unlike `ExternalProject` (build-time), FetchContent downloads while configuring so the content can be used right away with `add_subdirectory()`, `include()`, `file()`.
- **Declare then make available** — `FetchContent_Declare(name <download opts>)` records details; `FetchContent_MakeAvailable(name...)` populates and `add_subdirectory()`s it (3.14+). Declaring is cheap and may come from anywhere.
- **First declaration wins** — later `Declare` of the same (case-insensitive) name is ignored, so the top-level project's choice beats a sub-dependency's. Therefore declare ALL dependencies before calling MakeAvailable on any.
- **Pinning** — use a Git commit hash rather than a branch/tag when exact content matters.
- **MakeAvailable steps** (when no `FETCHCONTENT_SOURCE_DIR_<NAME>`): dependency provider (3.24) -> `find_package()` if allowed -> already-populated check -> populate -> write redirect config files into `CMAKE_FIND_PACKAGE_REDIRECTS_DIR` -> `add_subdirectory()` if top dir has a CMakeLists.txt.
- **FIND_PACKAGE_ARGS (3.24)** — in Declare; MakeAvailable first tries `find_package(<name> <args>)` and falls back to download. Args after the keyword are forwarded; can be empty; avoid `REQUIRED` inside it (would kill the fallback). Both routes must give the same imported target names (e.g. `GTest::gtest`).
- **OVERRIDE_FIND_PACKAGE (3.24)** — makes later `find_package(<name>)` calls (even in third-party code) run MakeAvailable and be satisfied from the fetched copy. Cannot be combined with FIND_PACKAGE_ARGS.
- **FETCHCONTENT_TRY_FIND_PACKAGE_MODE** — `OPT_IN` (default; only with FIND_PACKAGE_ARGS), `ALWAYS`, `NEVER` (ignores FIND_PACKAGE_ARGS; handy to force downloads in CI). Read at Declare time.
- **Other Declare/MakeAvailable options** — `SOURCE_SUBDIR` (3.18) when CMakeLists isn't in the repo root; `SYSTEM` (3.25) marks the subdirectory's include dirs as system (silences warnings); `EXCLUDE_FROM_ALL` (3.28).
- **Cache variables** — `FETCHCONTENT_BASE_DIR` (default `<build>/_deps`; keep short on Windows), `FETCHCONTENT_QUIET`, `FETCHCONTENT_FULLY_DISCONNECTED` (offline after first success), `FETCHCONTENT_UPDATES_DISCONNECTED`, `FETCHCONTENT_SOURCE_DIR_<NAME>` (use a local checkout of the dependency instead; recommended for local development).
- **FetchContent_Populate** — rarely the right tool; the older "name-only" form is deprecated (CMP0169); intended mainly for script mode.
- **Policies (3.30+)** — CMP0168 (no sub-build for Populate, direct population), CMP0170 (FULLY_DISCONNECTED requires pre-populated source). CMP0135 (URL download timestamp) is not discussed on this page.

## Definitions
| Term | Definition |
|---|---|
| Populate | Download/extract (or clone) content into `<base>/<name>-src` |
| Redirect | Generated minimal config/version files that make `find_package(name)` resolve to the fetched copy |
| SOURCE_DIR override | `FETCHCONTENT_SOURCE_DIR_<NAME>` skip download and use local dir |

## Worked examples
1. Typical: declare googletest (Git, pinned tag) and Catch2, then `FetchContent_MakeAvailable(googletest Catch2)`.
2. Prefer system copy: add `FIND_PACKAGE_ARGS NAMES GTest` to googletest's Declare so an installed GTest is used when present; the docs also show how legacy `GTEST_*` variables need extra shimming.
3. `SOURCE_SUBDIR cmake` for protobuf, setting its options as INTERNAL cache variables first (CMP0077).
4. Hierarchy: projA declares projB..projE first, so its details beat what B and C declare.

## Common misconceptions / pitfalls
- Dependency's targets are built with YOUR flags/generator; target-name clashes are fatal because target names are global.
- Calling MakeAvailable one-by-one before declaring the rest lets a sub-dependency win the name.
- Re-downloading on every fresh build dir: use `FETCHCONTENT_BASE_DIR` or a package manager if that hurts.
- Long paths on Windows can break extraction.

## Notable quotes
None used.

## Conflicts with other sources
none found. 3.x vs 4.x: FetchContent features here are 3.14-3.30 era and unchanged in meaning in 4.x; 4.x requires projects declaring `cmake_minimum_required` below 3.5 to update (3.10 compat removal is a CMake 4 change noted elsewhere), which affects fetched old dependencies (see `CMAKE_POLICY_VERSION_MINIMUM`; not on this page, verify elsewhere).

## Usefulness for teaching
FetchContent lesson, dependency strategy day. Intermediate. Needs an example run to see `_deps/` layout.
