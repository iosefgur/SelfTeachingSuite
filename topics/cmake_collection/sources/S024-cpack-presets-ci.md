---
id: S024
title: "cpack(1), cmake-presets(7) and Configure and build with CMake Presets in Visual Studio (Microsoft Learn)"
authors: "Kitware / CMake project (cpack, presets); Microsoft (Visual Studio presets)"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cpack.1.html ; https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html ; https://learn.microsoft.com/en-us/cpp/build/cmake-presets-vs"
published: "VS presets page updated 2026-05 (page metadata); CMake pages = 4.5.1 living docs"
accessed: 2026-12-11
reliability: A
subtopics: ["CPack", "CMake presets", "CI with presets", "workflow presets", "Windows Ninja environment"]
---
## Overview
How to describe configure/build/test/package steps once in `CMakePresets.json` and reuse them from the command line, Visual Studio and CI, plus a brief look at `cpack`. The Microsoft page was returned near-verbatim; the two cmake.org pages were read only through fetch summaries (cpack page does not cover generators or `include(CPack)`; see cpack-generators(7) / CPack module if needed, not fetched).

## Key concepts
- **Files** — `CMakePresets.json` (committed, project-wide) and `CMakeUserPresets.json` (personal, git-ignored); root of the source tree; `--preset` needs at least one of them (unless `--presets-file`, 4.4).
- **Schema `version` (integer) -> minimum CMake** — 1: 3.19; 2: 3.20 (build/test presets); 3: 3.21 (conditions, `toolchainFile`, optional generator/binaryDir); 4: 3.23 (`include`); 5: 3.24; 6: 3.25 (package and workflow presets); 7: 3.27; 8: 3.28 (`$schema`); 9: 3.30; 10: 3.31; 11: 4.3; 12: 4.4; 13: 4.5. Visual Studio documents support only through schema 5 (VS 2022 17.5) on its page (the page may lag); choose the lowest version that supports the fields used.
- **configurePresets** — `name`, `hidden`, `inherits` (earlier parents win; user presets may inherit from project presets but not the reverse), `generator`, `binaryDir`, `cacheVariables` (string/bool/object with type+value; `null` unsets), `toolchainFile`, `installDir`, `environment`, `condition` (e.g. `equals` on `${hostSystemName}`), `architecture`/`toolset` with `strategy` `set` (default; for VS generators) or `external` (Ninja: environment supplied outside), `warnings`/`errors`, `vendor`.
- **Other preset kinds** — `buildPresets` (`configurePreset`, `targets`, `configuration`, `jobs`, `verbose`), `testPresets` (`output.outputOnFailure`, `filter` incl. labels, `execution.noTestsAction`, `jobs`, `timeout`), `packagePresets` (`generators`, `configurations`), `workflowPresets` (steps configure -> build -> test -> package).
- **Macros** — `${sourceDir}`, `${presetName}`, `${generator}`, `${hostSystemName}`, `$env{X}`, `$penv{X}`, `${fileDir}`, `${pathListSep}`, `${dollar}`; `$vendor{}`.
- **Commands** — `cmake --preset <n>`, `cmake --build --preset <n>`, `ctest --preset <n>`, `cpack --preset <n>`, `cmake --workflow --preset <n>`, `cmake --list-presets` (also validates the JSON).
- **CI pattern** — one hidden base preset (shared binaryDir `${sourceDir}/build/${presetName}`, build type), a platform preset inheriting it; `cmake --workflow --preset ci` (or the 3 commands) in the pipeline so the CI is the same as local. The docs' illustrative example uses `noTestsAction: error` so a CI run with zero tests fails.
- **Windows + Ninja environment** — Ninja/NMake presets do not set up MSVC by themselves: you must source `vcvarsall.bat <arch>` (or use a Developer prompt) before calling cmake; Visual Studio does this for you by reading `architecture`/`toolset` with `strategy: external`. With Visual Studio generators no such step is needed. Default VS-generated Windows preset: Ninja, `binaryDir ${sourceDir}/out/build/${presetName}`, `CMAKE_INSTALL_PREFIX ${sourceDir}/out/install/${presetName}`, `architecture` x64 external, `vendor` map with `hostOS`.
- **Visual Studio specifics** — VS never reads CMakePresets.json and CMakeSettings.json together; presets are the recommended file (VS 2019 16.10+); VS no longer injects the vcpkg toolchain when presets are active, so set `CMAKE_TOOLCHAIN_FILE` to `$env{VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake` yourself; select compilers via `environment.CC/CXX`; use forward slashes; `x86` (Ninja) vs `Win32` (VS generator) naming difference; `cmake --list-presets` to check validity; `vendor.microsoft.com/VisualStudioSettings/CMake/1.0` (`hostOS`, `intelliSenseMode`).
- **cpack basics** — `cpack` reads `CPackConfig.cmake` (generated when the project includes the CPack module) from the build dir; `-G <gens>` (or `CPACK_GENERATOR`), `-C <config>` (required for multi-config generators, build that config first), `--config`, `-D var=val`, `--preset`, overrides `-P` name, `-R` version, `-B` output dir; key variables `CPACK_PACKAGE_NAME`, `CPACK_PACKAGE_VERSION`, `CPACK_PACKAGE_VENDOR`, `CPACK_GENERATOR`. Packages are built from the project's `install()` rules (components relate to CPACK_COMPONENTS; not covered on the fetched page). 4.x: `-D<var>=<value>` single-argument form (4.0), `--presets-file` (4.4), `--list-presets=defined` (4.5).

## Definitions
| Term | Definition |
|---|---|
| Preset | Named, shareable set of options for one CMake stage |
| Workflow preset | Ordered chain of configure/build/test/package presets |
| strategy external | Preset field is only informational; environment is provided by the caller/IDE |
| Generator (CPack) | Backend producing one package format |

## Worked examples
1. VS default Windows preset above (Ninja, x64 external, out/build binaryDir).
2. Command-line on Windows with Ninja (from the VS page, paraphrased): run `vcvarsall.bat x64`, then `cmake --list-presets`, `cmake --preset <configure>`, `cmake --build --preset <build>`.
3. The CMake docs' CI sketch with hidden `ci-base`, `ci-linux`, a test preset, and a workflow preset run via `cmake --workflow --preset ci-linux`.

## Common misconceptions / pitfalls
- Using a preset `version` higher than the installed CMake supports -> parse error ("could not read presets"). Installed 4.4.4 supports up to schema 12 only; schema 13 needs 4.5.
- Ninja preset run from a plain PowerShell (no vcvars) fails to find `cl`.
- Presets do not remove the need for `-C <cfg>`-style choices on multi-config generators: set `configuration` in build/test presets.
- `packageName`/`packageVersion` in package presets do not change the output filename (docs advise avoiding).
- Committing `CMakeUserPresets.json`.

## Notable quotes
None used.

## Conflicts with other sources
The VS page lists supported schema versions only up to 5 while CMake's own page lists up to 13; they refer to different tools (VS support lags, and the VS page is written for older VS versions). VS page example still names "Visual Studio 16 2019" generators; the installed generator is Visual Studio 18 (see CMake generators docs; not fetched). Differences 3.x vs 4.x: schema versions 11-13, `--presets-file`, `testPassthroughArguments`.

## Usefulness for teaching
Final days: CI day and packaging. Intermediate. Gap: cpack-generators(7) (ZIP/NSIS/WIX) and the CPack module variable list not fetched; no GitHub Actions page fetched (CI platform syntax out of scope, unsourced).
