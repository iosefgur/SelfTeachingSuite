# CMake — Source Index
Updated: 2026-12-11
Audience: experienced C/C++ programmer on Windows; 10-day course. Probe environment: CMake 4.4.4, Ninja 1.13.2, Visual Studio 18 2026 / MSVC 19.51 (S025, S031, S032). Docs 'latest' = CMake 4.5.1, newer than the installed 4.4.4; features marked 4.5 are not available locally. Web pages were read through WebFetch extraction (a small model's summary), not verbatim.

## Draft subtopics
C01 Language core; C02 Cache; C03 Command line; C04 Generators; C05 Targets and usage requirements (PRIVATE/PUBLIC/INTERFACE; C06 Project structure and layout; C07 Generator expressions; C08 Windows DLLs (export; C09 Warnings; C10 Custom commands; C11 Build speed; C12 find_package; C13 vcpkg; C14 CMake Presets; C15 Testing; C16 install(); C17 CPack and CI; C18 Policies; C19 Anti-patterns (GLOB; C20 compile_commands.json and editor/tool integration

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | CMake Language manual + function/macro/return/if | docs | A | C01, C18 |
| S002 | list(), string(), foreach() | docs | A | C01 |
| S003 | Cache vs normal variables, option(), CMP0126/CMP0077 | docs | A | C02, C18 |
| S004 | cmake(1) manual: configure/build/install, -E, script mode | docs | A | C03, C04, C16 |
| S005 | Generators and configurations (single vs multi-config) | docs | A | C04 |
| S006 | cmake_minimum_required, cmake_policy, policies, release notes 3.25-4.4 | docs | A | C18, C02 |
| S007 | cmake-presets(7) | docs | A | C14, C13 |
| S008 | Debugging, message(), trace, compile_commands, script mode | docs | A | C03, C20 |
| S009 | cmake-buildsystem(7), add_library/executable, target_link_libraries | docs | A | C05, C07 |
| S010 | target_* commands, compile features, MSVC_RUNTIME_LIBRARY | docs | A | C05, C09, C19 |
| S011 | target_sources/FILE_SET, add_subdirectory, official tutorial outline | docs | A | C06, C18 |
| S012 | cmake-generator-expressions(7) | docs | A | C07, C08, C09 |
| S013 | Windows DLLs: GenerateExportHeader, TARGET_RUNTIME_DLLS, DLL search order | docs | A | C08 |
| S014 | MSVC warning levels and ASan (Microsoft Learn) | docs | A | C09 |
| S015 | add_custom_command / add_custom_target | docs | A | C10 |
| S016 | PCH, unity builds, compiler launcher, C++20 modules | docs | A | C11 |
| S017 | find_package + Using Dependencies guide | docs | A | C12 |
| S018 | FetchContent module | docs | A | C12 |
| S019 | vcpkg manifest mode, toolchains, CMake in Visual Studio | docs | A | C13, C12, C14 |
| S020 | CTest: add_test, ctest(1), properties, fixtures | docs | A | C15 |
| S021 | GoogleTest + CMake GoogleTest module | docs | A | C15, C12 |
| S022 | install() and GNUInstallDirs | docs | A | C16 |
| S023 | cmake-packages(7), CMakePackageConfigHelpers | docs | A | C16 |
| S024 | cpack(1), presets, Presets in Visual Studio | docs | A | C17, C14, C04 |
| S025 | Probe log: CMake 4.4.4 on Windows/Ninja/MSVC | experiment | A | C01-C06, C07, C10, C12, C14-C16, C18 |
| S026 | Modern CMake (Schreiner) | web | B | C01, C03, C05, C06, C18, C19 |
| S027 | Effective Modern CMake (Binna) | web | B | C01, C05, C09, C19 |
| S028 | Official docs on anti-patterns (+ probes) | docs | A | C19, C05 |
| S029 | GCC sanitizers + per-compiler flags (reuses cpp collection S018/S019/S034) | docs | A | C09 |
| S030 | Pitchfork layout + official CMake tutorial | docs | B | C06 |
| S031 | compile_commands, Ninja / Ninja Multi-Config, MSVC developer prompt | docs | A | C20, C04 |
| S032 | cmake --install, install prefix, CMP0000-0065 removal | docs | A | C16, C18 |

Library check: library/ has no CMake book indexed for this topic; all material is web or experiment. Cross-collection reuse (by path): topics/cpp-for-c-programmers_collection/sources/S018-clang-sanitizers.md, S019-gcc-warning-options.md, S034-msvc-clang-tidy-tooling.md (cited from S029).

## Coverage matrix
Count = number of sources; [A n] = A-rated among them.
| Subtopic | Sources (count, A) | Examples? | Status |
|---|---|---|---|
| C01 Language core: variables, quoting, lists, strings, if/foreach, functions vs macros, scope | S001, S002, S025, S026, S027 (5, A 3) | yes | ok |
| C02 Cache, option(), -D, policies CMP0077/0126 | S003, S004, S006, S025, S026 (5, A 4) | yes | ok |
| C03 Command line, build steps, debugging, script mode | S004, S008, S025, S026, S032 (5, A 4) | yes | ok |
| C04 Generators, single vs multi-config, Ninja, Ninja Multi-Config, MSVC developer prompt | S004, S005, S024, S025, S031 (5, A 5) | yes | ok |
| C05 Targets and usage requirements (PRIVATE/PUBLIC/INTERFACE, alias, imported) | S009, S010, S025, S026, S027, S028 (6, A 4) | yes | ok |
| C06 Project structure and layout, add_subdirectory, official tutorial | S009, S011, S026, S030 (4, A 2) | partial | ok; layout rests on one B convention (Pitchfork) plus tutorial |
| C07 Generator expressions | S009, S010, S012, S013, S025, S026 (6, A 5) | yes | ok |
| C08 Windows DLLs (export, import lib, runtime lookup) | S012, S013, S025 (3, A 3) | yes | thin: 3 sources, one is the Win32 search order page inside S013 |
| C09 Warnings, sanitizers, per-compiler flags | S010, S012, S014, S027, S029 (5, A 4) | partial | ok; UBSan on Windows MSVC absent; GCC on Windows unverified |
| C10 Custom commands, code generation, configure_file | S015, S025, S026 (3, A 2) | yes | ok |
| C11 Build speed: PCH, unity, ccache, C++20 modules | S010, S016 (2, A 2) | partial | thin: 1 dedicated source, no timings; modules experimental parts |
| C12 find_package, FetchContent, dependencies | S017, S018, S019, S021, S025 (5, A 5) | yes | ok |
| C13 vcpkg, toolchain files, Visual Studio | S007, S019, S024 (3, A 3) | partial | ok |
| C14 CMake Presets | S004, S007, S019, S024, S025 (5, A 5) | yes | ok |
| C15 Testing: CTest, GoogleTest | S020, S021, S025 (3, A 3) | yes | ok |
| C16 install(), export, package config, cmake --install | S004, S022, S023, S025, S032 (5, A 5) | yes | ok |
| C17 CPack and CI | S024 (1, A 1) | partial | thin: single source, no CPack probe (WiX/NSIS generators unverified) |
| C18 Policies, minimum version, 3.x vs 4.x | S001, S003, S006, S011, S025, S026, S032 (7, A 6) | yes | ok |
| C19 Anti-patterns (GLOB, global flags, link order) | S010, S026, S027, S028 (4, A 2) | yes | ok |
| C20 compile_commands.json and editor/tool integration | S008, S031 (2, A 2) | yes | ok; clang-tidy/clangd configuration itself not sourced |

## Conflicts recorded
1. Windows default install prefix: docs say `c:/Program Files/<project>`; S022 had `C:/Program Files (x86)/<project>` (unsourced); probe in an x86-hosted MSVC environment gave `(x86)` (S032). Environment-dependent; teach `--prefix`.
2. CMAKE_BUILD_TYPE default: empty on GCC/Clang, Debug with MSVC because the platform module `Windows-MSVC.cmake` sets it (S025). It is NOT a CMake-version difference; S005 carries a correction note. Visual Studio generators ignore the variable.
3. CMP0000-CMP0065: S006 flagged "to verify"; S032 confirms the policies page lists all as removed in 4.0. Practical effect: min version < 3.5 is an error (S025); a missing cmake_minimum_required is still only an author warning (S032 probe).
4. Layout: Pitchfork (S030) has `examples/` and no `apps/`; S026 suggests `apps/`. Convention, not fact; the tutorial uses its own folder names.
5. Ninja Multi-Config default configs (Debug;Release;RelWithDebInfo) differ from other multi-config generators (S031 vs S005).
6. Style: S026/S027 (B) advise some patterns (e.g. `file(GLOB)` caution) that the official docs state more weakly (S028); official page wins where they differ.

## Gaps
- Not probed locally: CPack packaging (WiX/NSIS/ZIP), C++20 modules build, PCH/unity timings, clang-cl and MinGW toolchains, sanitizers on GCC/Clang for Windows, `cmake --install` without `--config` on multi-config.
- 4.5-only features (docs "latest" = 4.5.1) are unavailable on the installed 4.4.4; each source flags them, lessons must not test them.
- Pages were seen through extraction summaries; exact option names (e.g. Ninja Multi-Config `CMAKE_DEFAULT_CONFIGS`) should be re-checked on the live page before use in graded questions.
- Single B-rated source for project layout (Pitchfork, status DREAM); no Windows-specific layout guidance.
- C08 DLLs and C17 CPack have only 1 to 3 sources; C11 has no benchmarks.
- clangd/clang-tidy configuration with compile_commands.json is not sourced.
