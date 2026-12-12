---
id: S020
title: "CTest: add_test(), ctest(1) command line, test properties, FIXTURES_* and LABELS (CMake reference, latest = 4.5.1)"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/add_test.html ; https://cmake.org/cmake/help/latest/manual/ctest.1.html ; https://cmake.org/cmake/help/latest/manual/cmake-properties.7.html (Test Properties list) ; https://cmake.org/cmake/help/latest/prop_test/FIXTURES_REQUIRED.html ; https://cmake.org/cmake/help/latest/prop_test/LABELS.html"
published: "unknown (living docs, version 4.5.1 at access time)"
accessed: 2026-12-11
reliability: A
subtopics: ["CTest add_test", "test properties", "test fixtures", "labels", "ctest command line"]
---
## Overview
Official reference for registering tests and running them with `ctest`. All pages were read only through fetch summaries (the ctest manual summary covered only the first ~100k of ~118k characters; the dashboard/resource sections were not fully read).

## Key concepts
- **Enabling** — tests exist only after `enable_testing()` (top-level CMakeLists) or `include(CTest)` which calls it unless `BUILD_TESTING` is OFF. Common idiom: `include(CTest)` then `if(BUILD_TESTING) ... endif()`.
- **`add_test(NAME <n> COMMAND <cmd> [args] [CONFIGURATIONS ...] [WORKING_DIRECTORY dir] [COMMAND_EXPAND_LISTS])`** — the recommended form. If the first COMMAND word is an executable target, its built path is substituted; generator expressions work in COMMAND/WORKING_DIRECTORY. The old `add_test(name cmd args)` form does not substitute targets or allow generator expressions. Default working dir = `CMAKE_CURRENT_BINARY_DIR`. `COMMAND_EXPAND_LISTS` since 3.16.
- **Pass/fail** — exit code 0 = pass; otherwise fail; `WILL_FAIL` inverts; regex properties (`PASS_REGULAR_EXPRESSION`, `FAIL_REGULAR_EXPRESSION`, `SKIP_REGULAR_EXPRESSION` 3.16) and `SKIP_RETURN_CODE` change the verdict.
- **Properties** — set with `set_tests_properties()`/`set_property(TEST ...)`, only in the directory that created the test. Available (names from the properties manual): ATTACHED_FILES(_ON_FAIL), COST, DEPENDS, DISABLED, ENVIRONMENT, ENVIRONMENT_MODIFICATION, FAIL_REGULAR_EXPRESSION, FIXTURE_REPEAT_MODE (4.5), FIXTURES_CLEANUP/REQUIRED/SETUP, LABELS, PASS_REGULAR_EXPRESSION, PROCESSORS, REQUIRED_FILES, RESOURCE_LOCK, RESOURCE_GROUPS, RUN_SERIAL, SKIP_REGULAR_EXPRESSION, SKIP_RETURN_CODE, TIMEOUT (+ TIMEOUT_AFTER_MATCH etc.), WILL_FAIL, WORKING_DIRECTORY.
- **Fixtures (3.7+)** — `FIXTURES_SETUP` tests run once before every test that lists that fixture in `FIXTURES_REQUIRED`; `FIXTURES_CLEANUP` tests run after all of them (even if setup failed); if a setup fails dependents are skipped. Names are free-form and case sensitive. Differs from `RESOURCE_LOCK` (which only prevents parallel overlap) and from `DEPENDS` (plain ordering). Running a subset with `-R`/`--rerun-failed` automatically adds the needed setup/cleanup tests; suppress with `-FS`, `-FC`, `-FA`. Setup/cleanup must not require their own fixture. Cleanup tests are unordered relative to each other unless `DEPENDS` is used.
- **Labels** — `LABELS` property is a list of strings shown in ctest summary and usable for selection with `-L`/`-LE`; repeated `-L` options are ANDed.
- **ctest selection** — `-R regex`, `-E regex`, `-L`, `-LE`, `-I`, `--rerun-failed`, `--tests-from-file` (3.29), `-N`/`--show-only` list without running (3.14; json formats), `--print-labels`.
- **ctest execution** — `-C <cfg>` REQUIRED for multi-config generators (Visual Studio) to pick Debug/Release, irrelevant for Ninja single-config; `-j N`/`--parallel` (3.29 changed behavior when level omitted/0; `CTEST_PARALLEL_LEVEL` env), `--timeout`, `--repeat until-fail:N|until-pass:N|after-timeout:N`, `--schedule-random` (+ `--schedule-random-seed` 4.1), `--no-tests=error|ignore` (3.26), `--test-dir` (3.20).
- **ctest output** — `-V`, `-VV`, `--output-on-failure` (or env `CTEST_OUTPUT_ON_FAILURE`), `--output-junit` (3.21), `-Q`.
- **Presets** — `ctest --preset <name>` reads a test preset (binary dir via its configure preset); `--list-presets`; `--presets-file` (4.4); `ctest ... -- <args>` passes arguments to every test command (4.4), e.g. a GoogleTest filter.
- **Exit code** — 0 all passed; non-zero for failures/argument errors/no tests under `--no-tests=error`.
- **New in 4.4/4.5** — `add_test(... BUILD_DEPENDS ...)` (4.4) and `ctest --out-of-date` (4.5); `test_prep/` targets in some generators. These are newer than the installed 4.4.4 in part (4.5 features are NOT available locally).
- **Dashboard** — `-D Experimental|Nightly|Continuous`, `-T`, `-S`, `--build-and-test`; mention only briefly in the course.

## Definitions
| Term | Definition |
|---|---|
| Test | Named command registered with add_test, pass = exit 0 |
| Fixture | Named shared setup/cleanup requirement among tests |
| Label | Free text tag for grouping/selecting tests |
| CTestTestfile.cmake | Generated per-directory file in the build tree listing tests; what ctest reads |

## Worked examples
1. Register: `add_executable(unit_tests t.cpp)`, `add_test(NAME unit COMMAND unit_tests)`, `set_tests_properties(unit PROPERTIES LABELS "fast" TIMEOUT 10)`; run `ctest --test-dir build -C Debug -L fast --output-on-failure`.
2. Fixture example from the docs (paraphrased): `createDB`+`setupUsers` setup tests (`setupUsers` DEPENDS createDB), tests `dbOnly`/`dbWithFoo` require fixtures, `cleanupDB` cleans up.

## Common misconceptions / pitfalls
- Forgetting `-C Debug` with the Visual Studio generator: ctest reports "Test not available without configuration".
- `enable_testing()` must be in the top-level (or source root) CMakeLists for `ctest` to work at the build root.
- Tests are not built by `ctest`; build first (BUILD_DEPENDS arrives only in 4.4+).
- Properties must be set in the same directory as the `add_test`.
- `-L` repeated = AND, not OR (use one regex with `|`).

## Notable quotes
None used.

## Conflicts with other sources
none found. 3.x/4.x: `ctest --parallel` default behavior changed 3.29; `FIXTURE_REPEAT_MODE`, `--out-of-date`, `BUILD_DEPENDS` are 4.4/4.5 additions; fixtures/labels/properties themselves unchanged.

## Usefulness for teaching
Testing day (lesson on add_test/ctest). Intermediate. Pair with S021 for a real test framework.
