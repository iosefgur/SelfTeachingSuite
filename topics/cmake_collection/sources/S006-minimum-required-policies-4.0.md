---
id: S006
title: "cmake_minimum_required(), cmake_policy(), cmake-policies(7) and CMake release notes 3.25 to 4.4"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/cmake_minimum_required.html ; .../command/cmake_policy.html ; .../manual/cmake-policies.7.html ; .../release/4.0.html ; .../release/{3.25,3.31,4.1,4.2,4.3,4.4}.html (4.5 release notes not fetched)"
published: "latest manual (4.5.1); 4.0 release notes"
accessed: 2026-12-11
reliability: A
subtopics: ["cmake_minimum_required", "min...max form", "policies", "CMake 4.0 changes", "3.x vs 4.x differences"]
---
Read method: all four pages read ONLY through the fetch tool's summary.

## Overview
How a project declares the CMake version it needs and which behaviors it expects (policies), and what CMake 4.0 changed (removal of pre-3.5 compatibility). Essential for understanding why old CMakeLists.txt files copied from the web fail on 4.x.

## Key concepts
- **Signature** — `cmake_minimum_required(VERSION <min>[...<policy_max>] [FATAL_ERROR])`. The `...` is literal; `<policy_max>` form added in 3.12 (older CMake treats the dots as separators and ignores max). Must be first in top-level CMakeLists.txt, before project(). FATAL_ERROR is accepted but ignored since 2.6.
- **Meaning** — error if running CMake < `<min>`; sets CMAKE_MINIMUM_REQUIRED_VERSION. The policy version = `<policy_max>` if given, else `<min>`, raised to CMAKE_POLICY_VERSION_MINIMUM if that is higher. Policies introduced at or before it are NEW; later ones are unset (use CMAKE_POLICY_DEFAULT_CMP<NNNN> to default). `<policy_max>` never forbids newer CMake; it states the newest version the project was tested with.
- **Deprecation timeline** — below 2.8.12 warns from 3.19; below 3.5 warns from 3.27; below 3.10 warns from 3.31; **4.0 removes compatibility below 3.5: policy version below 3.5 is an error.** Projects can keep old minimums by using `3.5...4.x` style ranges.
- **Policies** — each has OLD (deprecated) and NEW behavior; they are deprecation mechanisms, not feature toggles. Unset policy means OLD plus maybe a warning. `cmake_policy(SET CMPxxxx NEW)`, `GET`, `PUSH`/`POP`, `VERSION`. `block(SCOPE_FOR POLICIES)` (3.25) auto-pops. cmake_minimum_required implicitly calls cmake_policy(VERSION). Functions/macros record policy settings at definition time. OLD should almost never be chosen.
- **Removal policy** — warning for OLD at least ~2 years after introduction; error for not-NEW at least ~6 years, in a major version. In 4.0 all of CMP0000-CMP0065 had their OLD behavior removed (always NEW).
- **Escape hatch for old projects** — `-DCMAKE_POLICY_VERSION_MINIMUM=3.5` (variable and env var, new in 4.0) lets CMake 4 configure a project that declares a too-old minimum, without editing it.
- **4.0 release notes** — new policies CMP0181-CMP0185; new CLI `--project-file`, `--link-no-warning-as-error`, `--sarif-output`; variables CMAKE_LINK_WARNING_AS_ERROR, CMAKE_POLICY_VERSION_MINIMUM, CMAKE_EXECUTE_PROCESS_COMMAND_ERROR_IS_FATAL, CMAKE_EXPORT_SARIF, `<LANG>_LINK_MODE`; `$<PATH:NATIVE_PATH>`; removed: CTest declarative scripting mode, VS 2015/2017 generator platform in generator name; deprecated FindGDAL. Windows: paths in project code are no longer converted to on-disk case. `cmake --preset` prints the configure summary only at VERBOSE or finer.
- **Policy list 3.25 to 4.5 (selected, from cmake-policies)** — 3.25 CMP0140 (return() checks arguments, gates PROPAGATE), CMP0141 (MSVC debug info flags via CMAKE_MSVC_DEBUG_INFORMATION_FORMAT); 3.27 CMP0148 FindPythonInterp removed; 3.30 CMP0167 FindBoost removed, CMP0168/0169 FetchContent changes, CMP0165 enable_language before project() disallowed; 3.31 CMP0174 cmake_parse_arguments empty-string variables, CMP0171 `codegen` reserved target name; 4.0 CMP0181-0185; 4.1 CMP0186 (regex `^` once); 4.2 CMP0198 (CMAKE_PARENT_LIST_FILE undefined in CMakeLists.txt); 4.4 CMP0219 (macro invocations preserve backslashes), CMP0218 (CMAKE_WARN_DEPRECATED/ERROR_DEPRECATED ignored); 4.5 CMP0222/0223 (if PATH_IS_PREFIX / empty path not a prefix).

## Release-note highlights 3.25 to 4.4 (fetch summaries)
- **3.25** — block()/endblock() (scope variables or policies), return(PROPAGATE), `cmake --workflow`, presets schema 6 (package/workflow presets), try_compile/try_run keyword signatures, find_* VALIDATOR; VS 2010 generator removed.
- **3.31** — policy versions below 3.10 deprecated (warning); VS 2013 generator removed; CMP0171 `codegen`, CMP0174 (cmake_parse_arguments empty values), CMP0180 (project() sets *_SOURCE_DIR etc. as normal and cache variables); `cmake -LR`; presets `$comment`; TLS verification on by default for file(DOWNLOAD)/CTest.
- **4.1** — deprecations: FindGCCXML, FindCABLE, CMakeDetermineVSServicePack, FindProtobuf protobuf_generate_cpp; CMP0186 regex anchor; `CMAKE_FIND_REQUIRED`; `cmake --build` with Xcode workspace.
- **4.2** — `set(CACHE{var})`/`unset(CACHE{var})`, `cmake_language(TRACE)`, string(REGEX QUOTE), Visual Studio 18 2026 and FASTBuild generators, `cmake -E copy_if_newer`; VS 14 2015 generator deprecated; VS generators no longer add default flags -fp:precise, -Gd, -GS unless requested; CMP0198 CMAKE_PARENT_LIST_FILE undefined in CMakeLists.txt.
- **4.3** — presets schema 11, `cmake-instrumentation(7)`, `cmake -E bin2c`, CPS package import; CMAKE_ENABLE_EXPORTS deprecated (use CMAKE_EXECUTABLE_ENABLE_EXPORTS / CMAKE_SHARED_LIBRARY_ENABLE_EXPORTS); `cmake -E tar` and file(ARCHIVE_EXTRACT) reject absolute/`..` entries.
- **4.4** — `cmake_diagnostic()` command and diagnostic categories (replaces CMAKE_WARN_DEPRECATED/ERROR_DEPRECATED, -Wdev -> -Wauthor); `--presets-file`, presets schema 12; MACROS directory property removed; CMP0219 macros/variable_watch preserve backslashes; user-function modes for list(FILTER/SORT/TRANSFORM); `discover_tests()`; Ninja test_prep targets. Local 4.4.4 made no documented feature changes beyond 4.4.0-4.4.3.

## Definitions
| Term | Definition |
|---|---|
| policy version | CMake version up to which policies default to NEW for a given scope |
| OLD / NEW | legacy / preferred behavior of a policy |
| CMAKE_POLICY_VERSION_MINIMUM | floor for the policy version; lets packagers configure old projects |

## Worked examples
```cmake
cmake_minimum_required(VERSION 3.20...4.4)   # needs >= 3.20, policies NEW up to 4.4
project(demo LANGUAGES CXX)

# Old project declaring VERSION 2.8 fails on 4.x:
#   Compatibility with CMake < 3.5 has been removed
# Workaround without editing:  cmake -S . -B b -DCMAKE_POLICY_VERSION_MINIMUM=3.5
```

## Common misconceptions / pitfalls
- `min...max` does NOT forbid newer CMake; and "max" does not make CMake behave like version max beyond policies.
- Raising `<min>` silently switches many policies to NEW.
- On CMake older than 3.12 the range syntax falls back to min only.
- Setting a policy to OLD to silence warnings postpones, not fixes, the problem.
- The exact error text above is paraphrased from memory of the release notes, not quoted from the fetched page (verify before using in lessons).

## Notable quotes
"Compatibility with versions of CMake older than 3.5 has been removed." (CMake 4.0 release notes, Backward Compatibility)

## Conflicts with other sources
cmake-policies summary says all policies CMP0000-CMP0065 were removed in 4.0; 4.0 release notes (as fetched) did not list that explicitly and said nothing about CMP0000. Verified in S032: the cmake-policies page lists all of CMP0000-CMP0065 as unsupported (removed by 4.0).

## Usefulness for teaching
Day 1-2 and "porting old projects". Local CMake 4.4.4 sits between the 4.0 baseline and the 4.5.1 docs.
