---
id: S019
title: "vcpkg manifest mode + vcpkg CMake tutorial + CMake projects in Visual Studio (Microsoft Learn) + cmake-toolchains(7)"
authors: "Microsoft (vcpkg and Visual Studio docs); Kitware (cmake-toolchains)"
type: docs
location: "https://learn.microsoft.com/en-us/vcpkg/concepts/manifest-mode ; https://learn.microsoft.com/en-us/vcpkg/get_started/get-started ; https://learn.microsoft.com/en-us/cpp/build/cmake-projects-in-visual-studio ; https://cmake.org/cmake/help/latest/manual/cmake-toolchains.7.html"
published: "manifest-mode page updated 2025-06; vcpkg tutorial updated 2026-08; VS page updated 2025-11 (per page metadata)"
accessed: 2026-12-11
reliability: A
subtopics: ["vcpkg manifest mode", "toolchain files", "CMake in Visual Studio", "CMakePresets with vcpkg"]
---
## Overview
Four official pages grouped: how vcpkg declares dependencies in `vcpkg.json` and plugs into CMake via a toolchain file; how Visual Studio consumes CMake projects; and what a CMake toolchain file is. The two Microsoft Learn vcpkg pages and the VS page returned near-verbatim content; the cmake-toolchains page was read only through a fetch summary.

## Key concepts
- **Two vcpkg modes** — classic (global `installed/` tree, one version per port) vs manifest (recommended; per-project `vcpkg.json`; required for versioning and custom registries).
- **Manifest mode** — engaged by `vcpkg install` with a `vcpkg.json` in the working dir; packages go in a per-project `vcpkg_installed/` beside the manifest. With the CMake integration the install happens automatically during configure.
- **`vcpkg.json` (project)** — `dependencies`, optional `builtin-baseline` (commit that pins versions), `overrides` (pin an exact version), `features` (optional dependency groups, e.g. a `tests` feature pulling `gtest`; select via `VCPKG_MANIFEST_FEATURES` set before the first `project()`). `vcpkg-configuration.json` adds registries, overlay ports, baseline. Create with `vcpkg new --application`, `vcpkg add port fmt`.
- **Toolchain integration** — set `CMAKE_TOOLCHAIN_FILE` to `$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake`; then plain `find_package(fmt CONFIG REQUIRED)` + `target_link_libraries(app PRIVATE fmt::fmt)` works. The tutorial puts the toolchain in a shared `CMakePresets.json` (using `$env{VCPKG_ROOT}`) and the machine-specific `VCPKG_ROOT` in git-ignored `CMakeUserPresets.json`.
- **Toolchain file in general** — a script passed with `--toolchain` or `-DCMAKE_TOOLCHAIN_FILE` and loaded very early (before compiler detection); mostly for cross-compiling: `CMAKE_SYSTEM_NAME`, `CMAKE_SYSTEM_PROCESSOR`, `CMAKE_SYSROOT`, `CMAKE_<LANG>_COMPILER`, `CMAKE_FIND_ROOT_PATH_MODE_*`, `CMAKE_TRY_COMPILE_TARGET_TYPE`. It is also applied inside `try_compile()`, so avoid `CMAKE_SOURCE_DIR`/`CMAKE_BINARY_DIR` in it (use `CMAKE_CURRENT_LIST_DIR`). Presets can set it since 3.19. vcpkg's use is an "abuse" of the mechanism: it is used on host builds to hook package finding (inference from usage, not stated on these pages).
- **Visual Studio** — "Open Folder" on a dir with `CMakeLists.txt`: VS runs `cmake.exe` directly, generates the cache, indexes for IntelliSense. Configuration file: `CMakePresets.json` (recommended, VS 2019 16.10+, same file works from VS Code, CI, command line) or older `CMakeSettings.json`. Build dir default shown as `out/build/<config>`. Startup Item dropdown lists executable targets; `launch.vs.json` customizes debug args. Targets View in Solution Explorer. Editing and saving CMakeLists triggers auto-reconfigure; "Delete Cache and Reconfigure" starts clean. Component "C++ CMake tools for Windows" is part of the Desktop C++ workload. Edit and Continue for MSVC needs `/ZI` and `/INCREMENTAL` options.
- **vcpkg with VS** — run `vcpkg integrate install` once. With `CMakeSettings.json` VS passes the vcpkg toolchain automatically (unless another toolchain is set); with `CMakePresets.json` you must set the toolchain path yourself (use `VCPKG_ROOT`).
- **Command-line parity** — with presets you can reproduce the IDE build outside VS; with CMakeSettings you must pass the arguments manually, after running `vsdevcmd.bat`.

## Definitions
| Term | Definition |
|---|---|
| Manifest | `vcpkg.json` declaring a project's dependencies |
| Baseline | Registry commit used as the version floor/reference for resolution |
| Overlay port | Local port recipe overriding or adding to registry ports |
| Toolchain file | CMake script loaded early to configure compilers/target platform |

## Worked examples
vcpkg hello-world (paraphrased): clone vcpkg, run `bootstrap-vcpkg.bat`, set `VCPKG_ROOT`; in the project run `vcpkg new --application` and `vcpkg add port fmt`; write CMakeLists with `find_package(fmt CONFIG REQUIRED)`; add presets with generator Ninja, `binaryDir ${sourceDir}/build` and the toolchain cache variable; `cmake --preset=default`, `cmake --build build`, run `build\HelloWorld.exe`.

## Common misconceptions / pitfalls
- Setting `CMAKE_TOOLCHAIN_FILE` after the first configure, or on an existing build dir, does not take effect cleanly; use a fresh build dir.
- Committing a machine-specific `VCPKG_ROOT` path; use `CMakeUserPresets.json` or an env var.
- On Windows, Ninja needs the MSVC environment (developer prompt or VS's own preset handling); this is not covered on these pages (unsourced beyond the VS note about vsdevcmd).
- Manifest mode and `builtin-baseline`: without it versions float with the registry checkout.

## Notable quotes
None used.

## Conflicts with other sources
The tutorial uses `cmake_minimum_required(VERSION 3.10)`; CMake 4.x deprecates/removes compatibility with versions below 3.5 and warns for below 3.10 (4.x change, verify in another source); the sample still configures fine on 4.x with a deprecation warning at most. vcpkg tutorial preset uses `"version": 2`, the lowest sufficient schema for that file.

## Usefulness for teaching
Day on third-party packages on Windows and IDE usage. Beginner-friendly tutorial plus reference. VS presets page is covered in S024; vcpkg-specific VS tutorial (get-started-vs) not fetched.
