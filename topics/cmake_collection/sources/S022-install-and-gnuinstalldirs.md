---
id: S022
title: "install() command and GNUInstallDirs module (CMake reference, latest = 4.5.1)"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/install.html ; https://cmake.org/cmake/help/latest/module/GNUInstallDirs.html"
published: "unknown (living docs, version 4.5.1 at access time)"
accessed: 2026-12-11
reliability: A
subtopics: ["install()", "GNUInstallDirs", "install components", "export sets"]
---
## Overview
Reference for defining install rules (what is copied where at `cmake --install` time) and for the standard directory variables used as destinations. Both pages were read only through fetch summaries.

## Key concepts
- **Rules run at install time, in order**; since 3.14 rules from subdirectories are interleaved with the parent's; 3.31 `INSTALL_PARALLEL` may drop ordering guarantees.
- **Signatures** — `TARGETS`, `FILES`, `PROGRAMS` (adds execute permission), `DIRECTORY` (tree copy with `MATCH`/`PATTERN` filters), `SCRIPT`/`CODE`, `EXPORT`, `IMPORTED_RUNTIME_ARTIFACTS` (3.21), `RUNTIME_DEPENDENCY_SET`, plus newer `PACKAGE_INFO` (4.3, CPS file) and `SBOM` (4.5).
- **install(TARGETS)** artifact kinds — `ARCHIVE` (static libs and DLL import libs), `LIBRARY` (shared/module on non-DLL platforms), `RUNTIME` (executables and Windows DLLs), `OBJECTS`, `FRAMEWORK`, `BUNDLE`, `PUBLIC_HEADER`/`PRIVATE_HEADER`/`RESOURCE`, `FILE_SET` (3.23; installs header file sets keeping layout relative to base dirs). On Windows a shared library therefore needs `RUNTIME` (dll) and `ARCHIVE` (.lib) destinations; defaults apply if omitted.
- **INCLUDES DESTINATION** — only edits exported `INTERFACE_INCLUDE_DIRECTORIES` for consumers; it does not copy headers (use FILE_SET/DIRECTORY/FILES for that).
- **DESTINATION** — relative paths are relative to `CMAKE_INSTALL_PREFIX`; absolute paths are discouraged because they break `cmake --install --prefix` and CPack; destinations normalized since 3.31; diagnostic for absolute destinations in 4.4. When DESTINATION omitted for targets, defaults come from GNUInstallDirs variables or `bin`/`lib`/`include`.
- **COMPONENT** — group rules (e.g. `Runtime`, `Development`); default `Unspecified` (renamable with `CMAKE_INSTALL_DEFAULT_COMPONENT_NAME`); `EXCLUDE_FROM_ALL`, `NAMELINK_COMPONENT` (3.12). Install a component: `cmake --install <build> --component <name>`; `--prefix <dir>` overrides the prefix; `DESTDIR` env var relocates installs on UNIX.
- **CONFIGURATIONS** — restrict a rule to named configs; use one install call per config for different destinations.
- **Export sets** — `install(TARGETS foo EXPORT FooTargets ...)` registers targets in a named export; `install(EXPORT FooTargets NAMESPACE Foo:: DESTINATION <dir> [FILE x.cmake])` writes the targets file consumers include. Namespace is prefixed to target names. See S023 for the whole package flow.
- **GNUInstallDirs** — `include(GNUInstallDirs)` defines `CMAKE_INSTALL_BINDIR`(bin), `SBINDIR`, `LIBEXECDIR`, `LIBDIR` (lib, or lib64/multiarch on some Linux), `INCLUDEDIR`(include), `DATAROOTDIR`(share), `DATADIR`, `SYSCONFDIR`(etc), `LOCALSTATEDIR`(var), `MANDIR`, `DOCDIR`, etc. `CMAKE_INSTALL_FULL_<dir>` are absolute forms; don't use them in `install()` destinations. Values are cached/editable and recomputed if the prefix changes. Special-case prefixes (`/`, `/usr`, `/opt/...`) adjust `etc`/`var`/`run` (3.4+).

## Definitions
| Term | Definition |
|---|---|
| Install prefix | Root dir (`CMAKE_INSTALL_PREFIX`) that relative destinations are appended to |
| Component | Named subset of install rules for partial or packaged installs |
| Export set | Named group of installed targets from which a targets file is generated |
| DESTDIR | Env-var staging root prepended at install time (UNIX-oriented) |

## Worked examples
Typical library install (assembled from the described semantics): `include(GNUInstallDirs)`; `install(TARGETS mylib EXPORT MyLibTargets ARCHIVE DESTINATION ${CMAKE_INSTALL_LIBDIR} LIBRARY DESTINATION ${CMAKE_INSTALL_LIBDIR} RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR} INCLUDES DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})`; `install(DIRECTORY include/ DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})`; then `cmake --install build --prefix C:/dist --config Release`. (The `--config` option is not described in the fetched summary; unverified here, check `cmake(1)` manual.)

## Common misconceptions / pitfalls
- `INCLUDES DESTINATION` does not install headers.
- Absolute install destinations break relocation/CPack.
- On Windows the default prefix is not covered by these pages (commonly `C:/Program Files (x86)/<project>`; unsourced), so tests should set `CMAKE_INSTALL_PREFIX` or use `--prefix`.
- Forgetting `RUNTIME` in a Windows shared library install loses the DLL location semantics.

## Notable quotes
None used.

## Conflicts with other sources
none found. 3.x vs 4.x: GNUInstallDirs 4.1 changes (CMP0192: `SYSCONFDIR`/`LOCALSTATEDIR`/`RUNSTATEDIR` become absolute `/etc`, `/var` under some prefixes; CMP0193: cached values gain `usr/` prefix) mostly affect UNIX prefix `/`; install(): `FILE_SET` 3.23, `INSTALL_PARALLEL` 3.31, `PACKAGE_INFO` 4.3, `SBOM`/BUILD_DEPENDS 4.5 (not in installed 4.4.4).

## Usefulness for teaching
Install/packaging day. Intermediate. Needs a runnable mini-library example (installing to a temp prefix and consuming it).

## Update (2026-12-11)
Default Windows prefix and `--config` are now sourced in S032 (docs: `c:/Program Files/<project>`; probe on an x86 environment: `C:/Program Files (x86)/<project>`).
