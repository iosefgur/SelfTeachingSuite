---
id: S017
title: "find_package command + Using Dependencies Guide (CMake reference manual, latest = 4.5.1)"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/find_package.html ; https://cmake.org/cmake/help/latest/guide/using-dependencies/index.html"
published: "unknown (living docs, version 4.5.1 at access time)"
accessed: 2026-12-11
reliability: A
subtopics: ["find_package module vs config mode", "find_package search order", "find modules", "imported targets", "dependency providers"]
---
## Overview
Official reference for `find_package()` and the "Using Dependencies" guide. Together they explain the two search modes, where config files are looked up, version handling, result variables and why imported targets are the unit of consumption. NOTE: both pages were read only through a fetch summary (not verbatim); details such as exact pattern lists should be re-checked on the page before being tested.

## Key concepts
- **Basic vs full signature** — Basic (`find_package(Pkg [version] [REQUIRED] [COMPONENTS ...])`) supports module AND config mode; full signature (with `CONFIG`, `NAMES`, `HINTS`, `PATHS`, `NO_*`...) is config-only. The docs advise projects to use the reduced basic form so the package can be found or provided in the most ways.
- **Module mode** — looks for `Find<Pkg>.cmake` first in `CMAKE_MODULE_PATH`, then in CMake's own bundled modules. Find modules are heuristic, maintained outside the package, and may be stale. They do NOT search `CMAKE_PREFIX_PATH` for themselves (the module's inner `find_*` calls do).
- **Config mode** — looks for `<Pkg>Config.cmake` or `<lowercase-pkg>-config.cmake` (and, in new CMake, `.cps` files) shipped by the package. More reliable because the file is produced by the package itself. Typical location `lib/cmake/<Pkg>` under a prefix.
- **Default order** — basic signature tries module mode, then config mode; `CMAKE_FIND_PACKAGE_PREFER_CONFIG=ON` flips it; `MODULE` forces module only; `CONFIG`/`NO_MODULE` forces config only.
- **Config-mode search order (prefix sources)** — (1) `<Pkg>_ROOT` variable then env var; (2) CMake cache vars `CMAKE_PREFIX_PATH` etc.; (3) CMake env vars `<Pkg>_DIR`, `CMAKE_PREFIX_PATH`; (4) `HINTS`; (5) system `PATH` env (a trailing `bin` is stripped to its parent); (6) user package registry (on Windows the registry key / on others `~/.cmake/packages`); (7) platform prefixes such as `CMAKE_SYSTEM_PREFIX_PATH` and `CMAKE_INSTALL_PREFIX`; (8) system package registry; (9) `PATHS`. Each prefix is tried with Windows-style (`<prefix>/<name>*/cmake`), UNIX-style (`<prefix>/lib/cmake/<name>*`, `share/...`) and Apple patterns. First viable config wins, even if a newer one appears later. Each step has a matching `NO_*` switch.
- **`<Pkg>_DIR`** — cache variable holding the directory that contains the config file (NOT a prefix). Set it to bypass searching; if it points at nothing usable CMake ignores it and searches again.
- **`CMAKE_PREFIX_PATH`** — list of install prefixes (not lib/cmake dirs).
- **Version** — `find_package(Foo 1.2)`, `EXACT`, and ranges `1.2...<2.0` (3.19+). Version check is done by a `<Pkg>ConfigVersion.cmake`/`<pkg>-config-version.cmake` file that sets `PACKAGE_VERSION_COMPATIBLE/EXACT/UNSUITABLE`; `CMakePackageConfigHelpers` generates it.
- **Result variables** — `<Pkg>_FOUND`, `<Pkg>_DIR`, `<Pkg>_CONFIG`, `<Pkg>_VERSION[_MAJOR...]`, `<Pkg>_CONSIDERED_CONFIGS`/`_VERSIONS` (useful when debugging a miss).
- **Imported targets** — named `Pkg::Component`; carry include dirs, definitions, link deps and per-configuration binary locations through `target_link_libraries()`. Prefer them over `Foo_INCLUDE_DIRS`/`Foo_LIBRARIES` variables. `GLOBAL` (3.24+) promotes them to global scope.
- **Control variables** — `CMAKE_REQUIRE_FIND_PACKAGE_<Pkg>`, `CMAKE_DISABLE_FIND_PACKAGE_<Pkg>`, `CMAKE_FIND_USE_<CATEGORY>` (3.16+).
- **Dependency providers (3.24+)** — via `cmake_language(SET_DEPENDENCY_PROVIDER)`, installed during the first `project()` call through `CMAKE_PROJECT_TOP_LEVEL_INCLUDES`; a provider sees `find_package()` and `FetchContent_MakeAvailable()` calls first (this is how package managers can plug in).

## Definitions
| Term | Definition |
|---|---|
| Find module | `FindFoo.cmake` script, external to the package, that guesses where Foo is |
| Config file | `FooConfig.cmake` installed by Foo itself; describes its own targets |
| Imported target | A target representing a pre-built thing with usage requirements, defined by find_package |
| Prefix | An install root such as `C:/deps/foo`; config files live below it |

## Worked examples
1. Guide example (paraphrased): append a project `cmake/` dir to `CMAKE_MODULE_PATH`, call `find_package(SomePackage REQUIRED)`, link `SomePackage::LibName` to an executable; whether a find module or config file answered is transparent.
2. Debug a miss: run configure, read the "Could not find a package configuration file" message, then either add the prefix to `CMAKE_PREFIX_PATH` or set `Foo_DIR` to the dir containing `FooConfig.cmake`.

## Common misconceptions / pitfalls
- `CMAKE_PREFIX_PATH` is for config mode (and for find modules' inner calls); it does not make a Find module appear; use `CMAKE_MODULE_PATH`.
- `Foo_DIR` is the config directory, not the install prefix.
- A found module result (`Foo_LIBRARIES`) is not guaranteed to come with targets.
- Result is cached: after changing search paths, delete the `<Pkg>_DIR` cache entry or reconfigure with a fresh build dir.

## Notable quotes
None used.

## Conflicts with other sources
none found. 3.x vs 4.x: ranges 3.19; FetchContent redirection/providers/`REGISTRY_VIEW`/`GLOBAL` 3.24; `<PACKAGENAME>_ROOT` upper case 3.27 (CMP0144); 4.0 sort order also applies to macOS framework paths; **4.2: glob-matched directories (e.g. `Foo-1.2`, `Foo-1.10`) now prefer the newest version (SORT_ORDER default NATURAL, DEC) where before it was unsorted/ascending**; 4.2+ also introduces CPS (`.cps`) package files as a third config format (4.3 adds more locations). Page does not cover CMP0167 (FindBoost removal in 3.30/4.x); see a Boost/policy source if needed. Docs show 4.5.1 while the installed CMake is 4.4.4: newest features may not exist locally.

## Usefulness for teaching
Core source for the find_package lesson(s): modes, search order exercises (`--debug-find-pkg=`/`CMAKE_FIND_DEBUG_MODE` not covered here), imported targets. Intermediate level; dense, best paired with a hands-on example.
