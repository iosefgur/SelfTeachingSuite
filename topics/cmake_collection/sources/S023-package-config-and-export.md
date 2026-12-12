---
id: S023
title: "cmake-packages(7) and CMakePackageConfigHelpers (CMake reference, latest = 4.5.1)"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-packages.7.html ; https://cmake.org/cmake/help/latest/module/CMakePackageConfigHelpers.html"
published: "unknown (living docs, version 4.5.1 at access time)"
accessed: 2026-12-11
reliability: A
subtopics: ["package config files", "version files", "export sets", "relocatable packages", "package registry", "find_dependency"]
---
## Overview
The packages manual explains how consumers find packages and how a CMake project produces an installable, relocatable package (targets file + config + version file). The helpers module generates the config and version files. Both were read only through fetch summaries.

## Key concepts
- **Package types** — config-file packages and find-module packages (plus pkg-config via `FindPkgConfig`). Naming `CONFIG` or `MODULE` in `find_package` gives clearer errors.
- **Package layout** — e.g. headers `include/foo-1.2/`, config `lib/cmake/foo-1.2/FooConfig.cmake`; search pattern `<prefix>/lib/cmake/Foo*/`. Config uses paths relative to its own location.
- **Version file protocol** — named `<config>-version.cmake` or `<Config>Version.cmake`; loaded in nested scope with inputs `PACKAGE_FIND_NAME`, `PACKAGE_FIND_VERSION[_MAJOR..]`, `_COUNT`; must set `PACKAGE_VERSION`, `PACKAGE_VERSION_EXACT`, `PACKAGE_VERSION_COMPATIBLE`, `PACKAGE_VERSION_UNSUITABLE`. On success `<Pkg>_VERSION*` set.
- **Producing a package (library owner's flow)** — (1) `install(TARGETS lib EXPORT LibTargets ... INCLUDES DESTINATION include)`; (2) `install(EXPORT LibTargets NAMESPACE Lib:: DESTINATION lib/cmake/Lib)`; (3) `write_basic_package_version_file(... COMPATIBILITY ...)`; (4) a `LibConfig.cmake` that does `include("${CMAKE_CURRENT_LIST_DIR}/LibTargets.cmake")` after `find_dependency()` calls; (5) install config + version files to `lib/cmake/Lib`. Optionally `export(EXPORT ...)` writes a build-tree targets file (not relocatable) so the build dir can be used via `CMAKE_PREFIX_PATH` or `<Pkg>_DIR`.
- **NAMESPACE** — the `::` in `Upstream::tgt` tells CMake the name is an imported target, enabling a helpful error when the package was not found.
- **find_dependency()** — from `CMakeFindDependencyMacro`; use in the config file for every public dependency; forwards QUIET/REQUIRED and sets `<Pkg>_FOUND` false on failure. Components requested by consumers appear in `<Pkg>_FIND_COMPONENTS`; a config can set `<Pkg>_NOT_FOUND_MESSAGE`.
- **Relocatable packages** — no absolute build-machine paths; `INSTALL_INTERFACE` include dirs relative to prefix (or `$<INSTALL_PREFIX>`); depend on other packages via their imported targets (`target_link_libraries(lib INTERFACE Foo::Foo)`), not paths.
- **configure_package_config_file(in out INSTALL_DESTINATION d [PATH_VARS ...])** — use instead of `configure_file` for `<Pkg>Config.cmake.in`; template starts with `@PACKAGE_INIT@`, uses `set_and_check(VAR "@PACKAGE_VAR@")`, ends with `check_required_components(Pkg)`. `PACKAGE_PREFIX_DIR` available (3.30+).
- **write_basic_package_version_file(file [VERSION v] COMPATIBILITY mode [ARCH_INDEPENDENT])** — modes `AnyNewerVersion`, `SameMajorVersion`, `SameMinorVersion`, `ExactVersion`; 4.4 adds `SamePatchVersion`, `SameFullVersion`, `SemanticVersion` and deprecates `ExactVersion`. `ARCH_INDEPENDENT` (3.14) skips pointer-size check (header-only packages). Version ranges (3.19): the generated file treats the range's upper end as a limit but cannot widen compatibility.
- **Package registry** — user registry (Windows: `HKEY_CURRENT_USER\Software\Kitware\CMake\Packages\<Pkg>`; UNIX: `~/.cmake/packages/<Pkg>`), system registry (Windows only, HKLM). `export(PACKAGE)` registers a build tree; controlled by CMP0090 (`CMAKE_EXPORT_PACKAGE_REGISTRY` opt-in under NEW; default behavior before policy: populated unless `CMAKE_EXPORT_NO_PACKAGE_REGISTRY`). `CMAKE_FIND_USE_PACKAGE_REGISTRY=FALSE` disables lookup.

## Definitions
| Term | Definition |
|---|---|
| Targets file | Generated `<Export>.cmake` creating IMPORTED targets for an export set |
| Config file | Entry-point script `<Pkg>Config.cmake` that find_package loads |
| Version file | `<Pkg>ConfigVersion.cmake` deciding whether a requested version is acceptable |
| Relocatable | Installed package works wherever the prefix is moved to |

## Worked examples
The manual's `ClimbingStats` example: shared lib with generated export header, `VERSION`/`SOVERSION`, `COMPATIBLE_INTERFACE_STRING` on a major-version property (warns when mixing majors), install with export, `AnyNewerVersion` version file, `export(EXPORT)` for build tree, `install(EXPORT)`, config + version installed to `lib/cmake/ClimbingStats`. The helpers page: `configure_package_config_file` with `PATH_VARS`, `SameMajorVersion` version file, template `FooConfig.cmake.in` using `@PACKAGE_INIT@`.

## Common misconceptions / pitfalls
- Forgetting `find_dependency()` in the config file: consumers get link errors/unresolved targets.
- Hardcoding `${CMAKE_INSTALL_PREFIX}` into the config makes the package non-relocatable.
- `AnyNewerVersion` accepts newer majors; most libraries want `SameMajorVersion`.
- Namespace mismatch between install(EXPORT NAMESPACE) and the `ALIAS` target used in the build tree causes different spellings in-tree vs. installed.
- Build-tree export is not relocatable.

## Notable quotes
None used.

## Conflicts with other sources
none found. 3.x vs 4.x: version-compatibility modes expanded in 4.4; CPS (`.cps`) package support appears in 4.x find_package docs (S017); 3.29 and older consumers can have `PACKAGE_PREFIX_DIR` modified by find_dependency (workaround noted on the helpers page).

## Usefulness for teaching
Capstone-type lesson: make a library installable and consumable via find_package. Advanced. Pair with S022.
