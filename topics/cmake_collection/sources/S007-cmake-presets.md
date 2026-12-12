---
id: S007
title: "cmake-presets(7): CMakePresets.json and CMakeUserPresets.json"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html"
published: "latest manual (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["CMakePresets.json", "configure/build/test/workflow presets", "presets schema versions", "Windows/MSVC presets"]
---
Read method: read ONLY through the fetch tool's summary (long page). Example JSON below was composed from that summary; the schema-version table is the summary's.

## Overview
Describes the JSON format that stores shared (CMakePresets.json) and personal (CMakeUserPresets.json) configure, build, test, package and workflow settings so the same command lines work in terminals, IDEs and CI.

## Key concepts
- **Files** — CMakePresets.json (commit it) and CMakeUserPresets.json (git-ignore it) in the source root; user file implicitly includes the project file; user presets may inherit from project presets, not the reverse. Use `cmake --preset <n>`, `cmake --build --preset <n>`, `ctest --preset <n>`, `cmake --workflow --preset <n>`, `cmake --list-presets`.
- **Schema `version`** (required integer) vs CMake: 1 = 3.19 (configure), 2 = 3.20 (build/test), 3 = 3.21 (condition, installDir, toolchainFile, generator/binaryDir optional), 4 = 3.23 (include), 5 = 3.24, 6 = 3.25 (package/workflow presets), 7 = 3.27, 8 = 3.28 ($schema), 9 = 3.30, 10 = 3.31 ($comment), 11 = 4.3, 12 = 4.4 (dev -> author renames, new warning/error flags), 13 = 4.5. A preset file with a newer version than the running CMake fails; local 4.4.4 supports up to 12.
- **Configure preset fields** — name, hidden, inherits (earlier parents win), condition, generator, architecture, toolset, binaryDir (relative to source dir), installDir, toolchainFile, cacheVariables, environment, warnings/errors, debug/trace, displayName, description, vendor.
- **cacheVariables** values: null (unset), boolean (type BOOL), string (macros expand), or object {type, value}. Merged across inheritance.
- **environment** merges; `$penv{NAME}` reads only the parent process environment (use for PATH prepend), `$env{NAME}` honors preset environment.
- **Macros** — `${sourceDir}`, `${sourceDirName}`, `${presetName}`, `${generator}`, `${hostSystemName}`, `${fileDir}`, `${pathListSep}`, `${dollar}`, `${configurePresetName}` (v13+), `$env{}`, `$penv{}`, `$vendor{}`.
- **Conditions** — const, equals, notEquals, inList, notInList, matches, notMatches, anyOf, allOf, not; e.g. `{"type":"equals","lhs":"${hostSystemName}","rhs":"Windows"}` enables a preset only on Windows.
- **architecture/toolset strategy** — object `{value, strategy}`; "set" (default) passes the value to the generator, "external" ignores it for CMake (an IDE sets up the environment). Use `architecture` instead of appending a platform to the Visual Studio generator name; for Ninja with MSVC when an IDE/developer environment already configures the compiler, use "external" so CMake does not try to apply it.
- **Build presets** — configurePreset, jobs, targets, configuration (maps to --config), cleanFirst, verbose, nativeToolOptions, inheritConfigureEnvironment. **Test presets** — output, filter, execution (stopOnFailure, jobs, timeout, repeat, noTestsAction). **Package presets**. **Workflow presets** — `steps` array, first must be configure, then build/test/package.
- **Include** (v4+) — include other preset files; relative to the including file; nested allowed, cycles not.
- **--presets-file** (4.4) loads a given file instead of the default two.

## Definitions
| Term | Definition |
|---|---|
| hidden preset | base preset not usable with --preset; need not have generator or binaryDir |
| inherits | parent preset(s) providing defaults |
| strategy external | CMake ignores architecture/toolset value; environment comes from IDE |

## Worked examples
```json
{
  "version": 6,
  "configurePresets": [
    { "name": "base", "hidden": true,
      "binaryDir": "${sourceDir}/build/${presetName}",
      "cacheVariables": { "CMAKE_EXPORT_COMPILE_COMMANDS": "ON" } },
    { "name": "debug", "inherits": "base", "generator": "Ninja",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug" } }
  ],
  "buildPresets": [ { "name": "debug", "configurePreset": "debug" } ],
  "testPresets":  [ { "name": "debug", "configurePreset": "debug",
                      "output": { "outputOnFailure": true } } ]
}
```
Usage: `cmake --preset debug` then `cmake --build --preset debug` then `ctest --preset debug`.

## Common misconceptions / pitfalls
- Presets do not run CMake from a Developer Command Prompt; a Ninja+MSVC preset still needs the MSVC environment (cl on PATH) unless launched from an IDE or developer prompt (inference from the "external" strategy text; verify locally).
- Build/test presets need a configure preset (they take the build directory from it).
- `version` too high for the installed CMake produces an error.
- Per 4.0 notes, `cmake --preset` prints the configure summary only at VERBOSE or finer.

## Notable quotes
None.

## Conflicts with other sources
None found. The CLI summary (S004) says `--presets-file` is 4.4, same as this page.

## Usefulness for teaching
Late-course lesson (day 8-9). Good hands-on exercise: write a debug/release preset pair for Ninja on Windows.
