---
id: S031
title: "CMAKE_EXPORT_COMPILE_COMMANDS, the Ninja and Ninja Multi-Config generators, and using Ninja with MSVC from a developer prompt (+ local probes)"
authors: "Kitware (CMake docs); Microsoft Learn"
type: docs
location: "https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html ; https://cmake.org/cmake/help/latest/generator/Ninja%20Multi-Config.html ; https://cmake.org/cmake/help/latest/generator/Ninja.html ; https://learn.microsoft.com/en-us/cpp/build/building-on-the-command-line"
published: "CMake latest (4.5.1); Microsoft page updated 2026-06-04"
accessed: 2026-12-11
reliability: A
subtopics: ["compile_commands.json", "generators", "Ninja Multi-Config", "MSVC developer prompt", "single- vs multi-config"]
---
## Overview
Gap (c). Pages read through WebFetch extraction. Local probes with CMake 4.4.4 marked PROBE.

## Key concepts
- **CMAKE_EXPORT_COMPILE_COMMANDS** (since 3.5) — writes `compile_commands.json` (entries with directory, command, file, output). Only Makefile and Ninja generators implement it; others ignore it. It initializes the target property EXPORT_COMPILE_COMMANDS; an environment variable of the same name also initializes it. Poor fit with unity builds. The page does not give the file location. PROBE: the file appears in the build directory; with `-G "Visual Studio 18 2026"` no file and no error or warning. PROBE: with Ninja Multi-Config (3 configs, 1 source) the JSON had 3 entries, one per config.
- **Ninja Multi-Config** (3.17) — like Ninja but several configs at once. `CMAKE_CONFIGURATION_TYPES` defaults to Debug;Release;RelWithDebInfo (PROBE confirmed), unlike other multi-config generators. `CMAKE_DEFAULT_BUILD_TYPE` picks config for `build.ninja` (else first in the list); `CMAKE_CROSS_CONFIGS` (e.g. `all`) enables `target:Config` cross-config targets; `CMAKE_DEFAULT_CONFIGS` sets what a target builds in `build.ninja`. One `build-<Config>.ninja` per config (PROBE: build-Debug/Release/RelWithDebInfo.ninja plus build.ninja). `cmake --build . --config X` always uses `build-X.ninja`; without `--config` it uses `build.ninja` (PROBE: plain `--build` built Debug; output in `Release\m.exe` for `--config Release`). Cross-config custom commands since 3.20 with `$<OUTPUT_CONFIG:>` / `$<COMMAND_CONFIG:>`.
- **Ninja generator** — writes `build.ninja` (single config). Its page says nothing about compilers, Windows or developer prompts. Built-in targets include `all`, `install`, `install/strip`; `test_prep/*` since 4.4.
- **Developer prompt (Microsoft)** — MSVC tools need PATH, INCLUDE, LIB, LIBPATH etc.; Microsoft recommends the installer-made Developer/Native Tools prompt shortcuts or the command files (`vcvars64.bat`, `vcvarsall.bat <arch>` e.g. `amd64`, `x64`, `x86_amd64`) instead of setting variables by hand; the plain Developer Command Prompt targets x86 (32-bit tools building x86 code), x64 Native Tools for x64. Do not mix environments from different VS versions in one window. VS 2026 layout: `...\Microsoft Visual Studio\18\<edition>`. The page does not mention Ninja or CMake generators beyond a link. CMake with the Visual Studio generators does not need the prompt (MSBuild does not use the command-line environment since VS 2019 16.5); Ninja does.
- PROBE: in this session `cl` on PATH was the HostX86\x86 one, i.e. an x86 environment; the install prefix probed as `C:/Program Files (x86)/<proj>` (see S032). Always check which architecture the prompt targets before configuring with Ninja.

## Definitions
| Term | Definition |
|---|---|
| Developer prompt | Shell with MSVC environment variables set by vcvars/VsDevCmd |
| Cross-config | Ninja Multi-Config targets that build other configs from one build file |

## Worked examples
`cmake -S . -B build -G "Ninja Multi-Config" -DCMAKE_EXPORT_COMPILE_COMMANDS=ON` then `cmake --build build --config Release`. From plain cmd: `"...\VC\Auxiliary\Build\vcvarsall.bat" x64` then `cmake -S . -B build -G Ninja`.

## Common misconceptions / pitfalls
- Expecting compile_commands.json from the Visual Studio generator (silently absent).
- Running `cmake -G Ninja` in a plain prompt: cl not found, or wrong architecture picked up.
- Assuming `cmake --build` without `--config` of Ninja Multi-Config builds Release (it builds the default, Debug here).

## Notable quotes
none.

## Conflicts with other sources
S008 said output location not stated; confirmed (probe) as the build directory. S005 describes multi-config generators with CMAKE_CONFIGURATION_TYPES set by the user; Ninja Multi-Config has a default list (this page).

## Usefulness for teaching
Generators/IDE integration day, clangd setup. Gap: `CMAKE_DEFAULT_CONFIGS` vs `DEFAULT_CONFIG` naming taken from the page as extracted; verify on the live page before testing.
