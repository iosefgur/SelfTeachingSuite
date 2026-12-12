---
id: S021
title: "GoogleTest CMake quickstart + CMake GoogleTest module (gtest_discover_tests)"
authors: "GoogleTest project (google.github.io/googletest); Kitware / CMake project"
type: docs
location: "https://google.github.io/googletest/quickstart-cmake.html ; https://cmake.org/cmake/help/latest/module/GoogleTest.html"
published: "unknown (living docs; CMake page = 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["GoogleTest integration", "gtest_discover_tests", "CTest", "FetchContent usage example"]
---
## Overview
The quickstart shows a complete minimal project that fetches GoogleTest, builds a test executable and registers each test case with CTest. The CMake module page documents `gtest_discover_tests()`/`gtest_add_tests()`. Both pages were read only through fetch summaries.

## Key concepts
- **Quickstart flow** — `cmake_minimum_required(VERSION 3.14)`, `project()`, set `CMAKE_CXX_STANDARD 17` (+ REQUIRED), `include(FetchContent)`, `FetchContent_Declare(googletest URL <github archive zip of a pinned commit>)`, `set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)` (Windows: use the same shared CRT as the parent so MSVC runtimes do not mismatch), `FetchContent_MakeAvailable(googletest)`, then `enable_testing()`, `add_executable(hello_test hello_test.cc)`, `target_link_libraries(hello_test GTest::gtest_main)`, `include(GoogleTest)`, `gtest_discover_tests(hello_test)`. Build: `cmake -S . -B build`, `cmake --build build`, `cd build && ctest`. The docs say GoogleTest needs a C++17 compiler.
- **gtest_discover_tests** — after the build, runs the test exe with `--gtest_list_tests` and creates one CTest test per case named `Suite.Case`; no need to re-run CMake when tests are added or removed. `gtest_add_tests` instead scans sources at configure time (older approach, works when cross-compiling).
- **Options** — `TEST_PREFIX`, `TEST_SUFFIX`, `WORKING_DIRECTORY`, `EXTRA_ARGS`, `PROPERTIES` (applied to every discovered test, e.g. LABELS), `TEST_LIST`, `DISCOVERY_TIMEOUT` (default 5 s; slow-starting exes may need more), `XML_OUTPUT_DIR` (3.18, preferred over EXTRA_ARGS for parallel runs), `DISCOVERY_MODE POST_BUILD|PRE_TEST` (3.18; `CMAKE_GTEST_DISCOVER_TESTS_DISCOVERY_MODE` for default), `TEST_FILTER` (3.22), `DISCOVERY_EXTRA_ARGS` (3.31).
- **Gotchas in the module doc** — discovery under cross-compiling needs `CROSSCOMPILING_EMULATOR`; `PRE_TEST` defers discovery to ctest time; names with `[` are omitted from `TEST_LIST` but still run; CMP0178 (3.31) preserves empty `EXTRA_ARGS`; 4.5: fixture interaction with `--repeat` (CMP0224).
- **Targets** — `GTest::gtest`, `GTest::gtest_main` (supplies `main`); the same names result from `find_package(GTest)` and from the FetchContent build (see S017/S018 FIND_PACKAGE_ARGS example).

## Definitions
| Term | Definition |
|---|---|
| gtest_main | GoogleTest library that provides a ready `main()` |
| Discovery | Enumerating test cases from the built exe to register them with CTest |

## Worked examples
Quickstart project above (hello_test with `EXPECT_STRNE` and `EXPECT_EQ(7*6, 42)`): result is a single CTest test `HelloTest.BasicAssertions`, "100% tests passed".

## Common misconceptions / pitfalls
- `gtest_discover_tests` needs the executable to run at build time; a crash/missing DLL at discovery fails the build step (Windows DLL placement is not covered by these pages; unsourced).
- With the Visual Studio generator run `ctest -C Debug`.
- Quickstart pins a commit URL archive; updating the hash is a manual task.

## Notable quotes
None used.

## Conflicts with other sources
none found. Quickstart sets minimum 3.14; fine under 4.x (policy minimum 3.5 and warnings below 3.10 is a 4.x change from other sources). GoogleTest recent releases require C++17 (older tutorials say C++11/14).

## Usefulness for teaching
Hands-on testing lesson: FetchContent + CTest + gtest in one exercise. Beginner-intermediate. Has a complete runnable example.
