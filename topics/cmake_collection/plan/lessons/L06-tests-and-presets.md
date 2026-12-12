---
id: L06
title: "Tests with CTest, and presets"
subtopics: [ST14, ST15]
minutes: 59
prerequisites: [L01, L02, L03]
---
## Objectives
By the end you can:
- **register** tests with `add_test`, **select** them by name or label, and **set** the rule that decides pass or fail;
- **use** a fixture, so that one selected test still gets its setup and cleanup;
- **write** a `CMakePresets.json` that a whole team can commit;
- **run** configure, build and test with one command, and **explain** what a preset does not do.

## Theory

### 1. CTest basics (8 min)
CTest is the test runner that comes with CMake. Tests exist only after `enable_testing()` in the top `CMakeLists.txt`.
The usual form is `include(CTest)`: it adds the option `BUILD_TESTING` and calls `enable_testing()` for you,
unless that option is OFF [S020].

```cmake
include(CTest)
if(BUILD_TESTING)
  add_executable(test_parser test_parser.cpp)
  target_link_libraries(test_parser PRIVATE parser)
  add_test(NAME parser.basic COMMAND test_parser --quick)
endif()
```

`add_test(NAME … COMMAND …)`: if the first word of the command is an executable target, CMake puts in the path of the
built program [S020]. With no property set, a test **passes when the command ends with exit code 0**
[S020].

Run the tests from the build tree, or name it [S020]:

| Command | Effect |
|---|---|
| `ctest --test-dir build` | run all tests |
| `ctest --test-dir build -C Debug` | multi-config tree (Visual Studio, Ninja Multi-Config): choose the configuration |
| `-R parser` / `-E slow` | only names that match / do not match a regular expression |
| `-L fast` | only tests with this label; `-L fast -L net` means **both** labels |
| `-N` | list the tests, run nothing |
| `--output-on-failure` | print the output of failed tests only |

Without `-C` on a multi-config tree, every test is "Not Run" with "Test not available without configuration" (measured on
CMake 4.4.4). And the most common surprise: **`ctest` does not build**. It runs whatever program is in the build tree,
old or new [S020].

▶ Check question L06-Q1.

### 2. Properties and fixtures (8 min)
`set_tests_properties(<tests> PROPERTIES …)`, in the same directory as the `add_test` [S020]:
- `LABELS` – tags for `-L`; `TIMEOUT` – seconds until the test is stopped; `ENVIRONMENT` – variables for this test only;
- `WILL_FAIL TRUE` – inverts the result: a non-zero exit code passes;
- `PASS_REGULAR_EXPRESSION`, `FAIL_REGULAR_EXPRESSION`, `SKIP_REGULAR_EXPRESSION` – decide by the output, not by the exit code.

**Fixtures** describe setup and cleanup that other tests need. A test with `FIXTURES_SETUP x` runs before every test with
`FIXTURES_REQUIRED x`; a test with `FIXTURES_CLEANUP x` runs after them. The best part: when you select one test with `-R`,
CTest adds its setup and cleanup tests by itself [S020]. If a setup test fails, the tests that need it are skipped [S020].

GoogleTest fits into this. Link `GTest::gtest_main` (it brings its own `main`), then let CMake register every test case [S021]:

```cmake
include(GoogleTest)
add_executable(unit_tests unit_tests.cpp)
target_link_libraries(unit_tests PRIVATE parser GTest::gtest_main)
gtest_discover_tests(unit_tests)
```

`gtest_discover_tests` runs the program **after the build** with `--gtest_list_tests` and creates one CTest test per case,
named `Suite.Case`. A new test case needs no new CMake run [S021]. Getting GoogleTest itself is a topic of L07; this fragment
is not runnable here.

▶ Check question L06-Q2.

### 3. Presets (10 min)
Every developer types long command lines, and every one types them a little differently. Presets write them down once [S007]:
- `CMakePresets.json` in the root of the source tree: the project's presets, **committed**.
- `CMakeUserPresets.json`: personal ones (your toolchain path, your experiments), **ignored by Git**. It sees the project
  file and may inherit from its presets [S007].

```json
{
  "version": 6,
  "configurePresets": [
    { "name": "common", "hidden": true, "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/${presetName}" },
    { "name": "debug", "inherits": "common",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug" } }
  ],
  "buildPresets": [ { "name": "debug", "configurePreset": "debug" } ],
  "testPresets": [ { "name": "debug", "configurePreset": "debug",
                     "output": { "outputOnFailure": true } } ]
}
```

The fields [S007]:
- `version` – the schema. 6 needs CMake 3.25 and is the first with workflow presets; 12 is the newest that CMake 4.4 reads.
  A file with a newer schema than the running CMake is an error [S007][S024].
- `name`; `hidden: true` – only a parent for others: `--list-presets` does not show it and `--preset` refuses it [S007][S025].
- `inherits` – take fields from a parent; the child may override single cache variables.
- `generator`, `binaryDir` (macros: `${sourceDir}`, `${presetName}`), `cacheVariables`.
- Build and test presets name a configure preset and take the build tree from it.

Use them with `cmake --preset debug`, `cmake --build --preset debug`, `ctest --preset debug`, and `cmake --list-presets`
[S007]. A `-D` on the command line still wins over `cacheVariables` (measured on CMake 4.4.4) [S025]. JSON has no comments
and no trailing commas.

▶ Check question L06-Q6.

### 4. One command (4 min)
A workflow preset lists steps: configure first, then build and test (and package) [S007]. Then

```powershell
cmake --workflow --preset ci
```

runs all of them in order [S004][S007]. A CI server runs the same line as you do, so "works on my machine" and "works on
the server" mean the same thing [S024].

What a preset does **not** do: open the developer prompt. A Ninja preset with MSVC still needs Developer PowerShell for VS
(or Visual Studio, which sets the environment itself). The Visual Studio generator needs nothing extra [S024].

▶ Check question L06-Q4.

## Worked examples

The first lines of each program are the harness; scroll to the part after it.

### P1. Exit codes and `WILL_FAIL`
Two tests: `shelf.load` ends with exit code 0, `shelf.rejects_bad_input` with 1, because it checks that bad input is
refused. The project is configured twice: without and with `WILL_FAIL` on the second test [S020][S025].

```python
import glob, os, re, shutil, subprocess, tempfile

if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
    os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
        r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
    del os.environ[name]           # your personal settings must not change the result

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text.lstrip("\n"))

def show(path):
    print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

def run(script):                   # one command per line; times, paths and progress lines are dropped
    for command in script.strip().splitlines():
        r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
        for line in (r.stdout + r.stderr).splitlines():
            if line.strip() and not re.match(NOISE, line.strip()):
                print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.chdir(work.name)
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(shelf LANGUAGES NONE)
enable_testing()
add_test(NAME shelf.load COMMAND ${CMAKE_COMMAND} -E true)
add_test(NAME shelf.rejects_bad_input COMMAND ${CMAKE_COMMAND} -E false)
if(SHELF_MARK_EXPECTED)
  set_tests_properties(shelf.rejects_bad_input PROPERTIES WILL_FAIL TRUE)
endif()
""")
for mark in ("OFF", "ON"):
    print(f"--- SHELF_MARK_EXPECTED={mark}")
    run(f"cmake -S . -B build -G Ninja -DSHELF_MARK_EXPECTED={mark}")
    r = subprocess.run("ctest --test-dir build", shell=True, capture_output=True, text=True)
    for line in r.stdout.splitlines():
        if re.match(r"\d+/\d+ Test|\d+% tests", line):
            print(re.sub(r" +\d+\.\d+ sec.*", "", line))
    print("ctest reports failure:", r.returncode != 0)
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Without the property, exit code 1 is a failure, and `ctest` itself ends with a non-zero exit code, which stops a CI
job. With `WILL_FAIL TRUE` the same exit code counts as a pass.

### P2. Inheritance in presets
`common` is hidden and holds the generator, the folder and two cache variables. `lobby` inherits everything;
`lobby-quiet` inherits from `lobby` and overrides one variable [S007][S025].

```python
import glob, os, re, shutil, subprocess, tempfile

if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
    os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
        r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
    del os.environ[name]           # your personal settings must not change the result

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="\n") as f:
        f.write(text.lstrip("\n"))

def show(path):
    print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

def run(script):                   # one command per line; times, paths and progress lines are dropped
    for command in script.strip().splitlines():
        r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
        for line in (r.stdout + r.stderr).splitlines():
            if line.strip() and not re.match(NOISE, line.strip()):
                print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.chdir(work.name)
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(kiosk LANGUAGES NONE)
cmake_path(GET CMAKE_BINARY_DIR FILENAME folder)
message(STATUS "${folder}: KIOSK_LOG=${KIOSK_LOG} KIOSK_SCREEN=${KIOSK_SCREEN}")
""")
write("CMakePresets.json", r"""
{
  "version": 6,
  "configurePresets": [
    {
      "name": "common",
      "hidden": true,
      "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/${presetName}",
      "cacheVariables": { "KIOSK_LOG": "info", "KIOSK_SCREEN": "1080p" }
    },
    { "name": "lobby", "inherits": "common" },
    { "name": "lobby-quiet", "inherits": "lobby", "cacheVariables": { "KIOSK_LOG": "error" } }
  ]
}
""")
run("cmake --list-presets")
run("cmake --preset lobby")
run("cmake --preset lobby-quiet")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

`common` is not listed. Each preset got its own build tree named after it. `lobby-quiet` kept `KIOSK_SCREEN` from
`common` and replaced only `KIOSK_LOG`.

### Three command lines become one file
A team, project `orbit`, has these lines in a wiki page:

```text
cmake -S . -B builds/dbg -G Ninja -DCMAKE_BUILD_TYPE=Debug -DCMAKE_EXPORT_COMPILE_COMMANDS=ON -DORBIT_CHECKS=ON
cmake -S . -B builds/rel -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake -S . -B builds/vs -G "Visual Studio 18 2026" -A x64
```

Step 1: what do the Ninja lines share? Generator, folder pattern, `compile_commands.json`. That becomes a hidden parent.
Step 2: what differs? Build type, and one project option. Those go into the children. Step 3: the Visual Studio line has
its own generator and platform (`architecture`), and its configuration is chosen at build time, so its build preset names one [S007][S005].

```json
{
  "version": 6,
  "configurePresets": [
    { "name": "ninja-common", "hidden": true, "generator": "Ninja",
      "binaryDir": "${sourceDir}/builds/${presetName}",
      "cacheVariables": { "CMAKE_EXPORT_COMPILE_COMMANDS": "ON" } },
    { "name": "dbg", "inherits": "ninja-common",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug", "ORBIT_CHECKS": "ON" } },
    { "name": "rel", "inherits": "ninja-common",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Release" } },
    { "name": "vs", "generator": "Visual Studio 18 2026", "architecture": "x64",
      "binaryDir": "${sourceDir}/builds/vs" }
  ],
  "buildPresets": [
    { "name": "dbg", "configurePreset": "dbg" },
    { "name": "vs-release", "configurePreset": "vs", "configuration": "Release" }
  ]
}
```

Now the wiki page says `cmake --preset dbg` and `cmake --build --preset dbg`. Schema 6 is enough for every field used, so
colleagues with CMake 3.25 or newer can read it [S007]. The private toolchain of one developer goes into their own
`CMakeUserPresets.json`, never here.

## Common misconceptions
- **"`ctest` builds first."** It runs what is in the build tree. Build, then test, or use a workflow preset [S020].
- **"`-L a -L b` means a or b."** Repeated `-L` means both; one regular expression `-L "a|b"` means either [S020].
- **"A hidden preset can be used if I name it."** `--preset` refuses it; it exists only to be inherited [S007][S025].
- **"A preset replaces the developer prompt."** It does not set up MSVC for Ninja [S024].
- **"The highest schema version is the best."** It locks out everyone with an older CMake; take the lowest that has
  the fields you use [S024].

## Summary
- `include(CTest)` + `if(BUILD_TESTING)`; `add_test(NAME … COMMAND target …)`; exit code 0 = pass.
- `ctest --test-dir build` with `-R`, `-L` (repeated = and), `-N`, `--output-on-failure`, and `-C` for multi-config trees. It does not build.
- Properties change the verdict (`WILL_FAIL`, regular expressions); fixtures pull in setup and cleanup for a selected test.
- `CMakePresets.json` is committed, `CMakeUserPresets.json` is personal; `hidden` presets are parents only; `-D` still wins.
- `cmake --workflow --preset …` runs configure, build and test; the environment for Ninja still comes from the developer prompt.

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder. This lab adds tests and a presets file to `logstat`. All files that change are listed in full;
the files of the L05 lab stay as they are. The C++ file is shown as plain text: it builds only inside the project, so it
has no Try it button.

`tests/test_count.cpp`
```text
#include "logstat/logstat.hpp"
#include <fstream>
#include <iostream>

int main() {
    std::ofstream("test.log") << "ERROR a\nINFO b\nERROR c\n";
    int errors = logstat::count("test.log", "ERROR");
    int none = logstat::count("missing.log", "ERROR");
    if (errors != 2 || none != 0) {
        std::cerr << "expected 2 and 0, got " << errors << " and " << none << "\n";
        return 1;
    }
}
```

`tests/CMakeLists.txt`
```cmake
add_executable(test_count test_count.cpp)
target_link_libraries(test_count PRIVATE logstat::logstat logstat_warnings)

add_test(NAME logstat.count COMMAND test_count)
add_test(NAME cli.counts_errors COMMAND logstat_cli "${PROJECT_SOURCE_DIR}/sample.log")
add_test(NAME cli.needs_argument COMMAND logstat_cli)
set_tests_properties(cli.counts_errors PROPERTIES PASS_REGULAR_EXPRESSION "ERROR: 2")
set_tests_properties(cli.needs_argument PROPERTIES WILL_FAIL TRUE)
set_tests_properties(cli.counts_errors cli.needs_argument PROPERTIES LABELS cli)
```

`CMakeLists.txt`
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat VERSION 0.1.0 LANGUAGES CXX)

set(LOGSTAT_KEYWORD "ERROR" CACHE STRING "Word that logstat_cli counts")
include(cmake/summary.cmake)
logstat_summary("logstat settings" LOGSTAT_KEYWORD CMAKE_BUILD_TYPE)
include(cmake/warnings.cmake)

set(CMAKE_RUNTIME_OUTPUT_DIRECTORY "${PROJECT_BINARY_DIR}/runtime")   # exe and DLL side by side
add_subdirectory(src)
add_subdirectory(apps)

include(CTest)                                                    # option BUILD_TESTING, enable_testing()
if(BUILD_TESTING)
  add_subdirectory(tests)
endif()
```

`CMakePresets.json`
```json
{
  "version": 6,
  "configurePresets": [
    { "name": "base", "hidden": true, "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/${presetName}",
      "cacheVariables": { "CMAKE_EXPORT_COMPILE_COMMANDS": "ON" } },
    { "name": "dev", "inherits": "base",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug", "LOGSTAT_WERROR": "ON" } },
    { "name": "release", "inherits": "base",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Release", "BUILD_SHARED_LIBS": "ON" } }
  ],
  "buildPresets": [
    { "name": "dev", "configurePreset": "dev" },
    { "name": "release", "configurePreset": "release" }
  ],
  "testPresets": [
    { "name": "dev", "configurePreset": "dev", "output": { "outputOnFailure": true } },
    { "name": "release", "configurePreset": "release", "output": { "outputOnFailure": true } }
  ],
  "workflowPresets": [
    { "name": "release", "steps": [
      { "type": "configure", "name": "release" },
      { "type": "build", "name": "release" },
      { "type": "test", "name": "release" } ] }
  ]
}
```

Commands, one at a time:
```powershell
cmake --list-presets
cmake --preset dev
cmake --build --preset dev
ctest --preset dev
ctest --preset dev -L cli
cmake --workflow --preset release
```

What to look for:
- `dev` and `release` are listed, `base` is not.
- `ctest --preset dev` runs 3 tests, all passed; with `-L cli` only the 2 tests of the program.
- `cli.needs_argument` passes because the program ends with exit code 2 and `WILL_FAIL` inverts that.
- The workflow configures, builds and tests the shared Release build with one command. The very first start of each new
  program may take 10–40 s (virus scanner); later starts are fast.

## Check questions

### L06-Q1
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: A test has no properties set. When does CTest count it as passed?
- options: A) When its command ends with exit code 0 B) When it writes nothing to standard error C) When the word "passed" appears in its output D) When it ends within one second
- answer: A
- hint: Think of how a shell script decides whether a command succeeded.
- grading: 1 = A: without properties the exit code decides, and 0 means passed [S020]. Output matters only with the regular expression properties, and time only with `TIMEOUT`. 0 = any other option.

### L06-Q2
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: python
- question: Given: an empty project `calc` (no compiler). Task: in the marked block, register three tests: `calc.add` and `calc.div`, both with the command `${CMAKE_COMMAND} -E true`, and `calc.big` with the command `${CMAKE_COMMAND} -E echo big`. Give the label `fast` to `calc.add` and `calc.div`. Wanted result: `ctest -N` lists the three tests in this order, and `ctest -L fast` runs only `calc.add` and `calc.div`, both passed.
- starter:
  ```python
  import glob, os, re, shutil, subprocess, tempfile

  if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
      os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
          r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
  for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
      del os.environ[name]           # your personal settings must not change the result

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text.lstrip("\n"))

  def show(path):
      print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

  NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

  def run(script):                   # one command per line; times, paths and progress lines are dropped
      for command in script.strip().splitlines():
          r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
          for line in (r.stdout + r.stderr).splitlines():
              if line.strip() and not re.match(NOISE, line.strip()):
                  print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

  work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
  os.chdir(work.name)

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(calc LANGUAGES NONE)
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build -N")
  run("ctest --test-dir build -L fast")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
    Test #1: calc.add
    Test #2: calc.div
    Test #3: calc.big
  Total Tests: 3
      Start 1: calc.add
  1/2 Test #1: calc.add .........................   Passed
      Start 2: calc.div
  2/2 Test #2: calc.div .........................   Passed
  100% tests passed out of 2
  ```
- solution:
  ```python
  import glob, os, re, shutil, subprocess, tempfile

  if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
      os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
          r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
  for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
      del os.environ[name]           # your personal settings must not change the result

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text.lstrip("\n"))

  def show(path):
      print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

  NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

  def run(script):                   # one command per line; times, paths and progress lines are dropped
      for command in script.strip().splitlines():
          r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
          for line in (r.stdout + r.stderr).splitlines():
              if line.strip() and not re.match(NOISE, line.strip()):
                  print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

  work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
  os.chdir(work.name)

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(calc LANGUAGES NONE)
  # --- your CMake code ---
  enable_testing()
  add_test(NAME calc.add COMMAND ${CMAKE_COMMAND} -E true)
  add_test(NAME calc.div COMMAND ${CMAKE_COMMAND} -E true)
  add_test(NAME calc.big COMMAND ${CMAKE_COMMAND} -E echo big)
  set_tests_properties(calc.add calc.div PROPERTIES LABELS fast)
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build -N")
  run("ctest --test-dir build -L fast")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `enable_testing()` (or `include(CTest)`) first, then three `add_test(NAME … COMMAND …)` lines, then `set_tests_properties(calc.add calc.div PROPERTIES LABELS fast)`. Without `enable_testing()` CTest finds no tests at all [S020][S025].
- hint: Tests must be switched on before `add_test` means anything. Which command sets a property on several tests at once?
- grading: 1 = tests enabled, three tests with the given names and commands in this order, label `fast` on exactly two of them. 0.5 = all right except `enable_testing()`/`include(CTest)` missing, or the label on the wrong tests. 0 = no `add_test`.

### L06-Q3
- subtopic: ST14
- type: short
- difficulty: 1
- question: Which `ctest` option prints the output of the failed tests, and only of those?
- answer: `--output-on-failure` [S020].
- accept: --output-on-failure | output-on-failure | ctest --output-on-failure
- hint: Three words joined by hyphens: what, when, which kind.
- grading: 1 = `--output-on-failure`. 0 = `-V` or `-VV` (they print the output of all tests).

### L06-Q4
- subtopic: ST14
- type: explain
- difficulty: 2
- question: To check your tests, you break a function on purpose, save the file and run `ctest --test-dir build`. Every test passes. Why? Which two steps belong together, and how can one command do both?
- answer: `ctest` does not build. It ran the test programs that were already in the build tree, made from the old, working code [S020]. Build first (`cmake --build build`), then run `ctest`. A workflow preset with a build and a test step does both with `cmake --workflow --preset <name>` [S007]. (CMake 4.4 also has a new `BUILD_DEPENDS` option for `add_test`; not used in this course.)
- hint: Which program does CTest run, and when was it made?
- grading: 1 = ctest runs the old program because it does not build, plus "build, then test", plus one way to combine them (workflow preset, or a script or CI step with both commands). 0.5 = the cause without the order, or the order without the cause. 0 = "the test is wrong" or "CTest caches results".

### L06-Q5
- subtopic: ST15
- type: mcq
- difficulty: 1
- question: The path to a toolchain that exists only on your own PC should go into a preset. Where does that preset belong?
- options: A) `CMakePresets.json`, committed to Git B) `CMakeLists.txt`, as a cache variable C) `CMakeUserPresets.json`, not committed D) `CMakeCache.txt`, committed to Git
- answer: C
- hint: One of the two presets files is shared by the team, the other one is not.
- grading: 1 = C: personal settings go into `CMakeUserPresets.json`, which Git ignores and which may inherit from the project's presets [S007]. A would force your path on everyone. B is the same mistake in another file. D is a generated file of one build tree and never belongs in Git. 0 = any other option.

### L06-Q6
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: Given: a project `demo` (no compiler) whose CMakeLists.txt prints the name of its build folder, `CMAKE_BUILD_TYPE` and `DEMO_TESTS`. Task: write the whole `CMakePresets.json` (schema 6) in the marked block: a hidden configure preset `base` with the generator Ninja, the build tree `out/<preset name>` in the source tree and the cache variable `DEMO_TESTS` set to `ON`; and two configure presets `debug` and `release` that inherit from `base` and set `CMAKE_BUILD_TYPE` to `Debug` and `Release`. Wanted result: `--list-presets` shows only `debug` and `release`; configuring prints `dir=debug type=Debug tests=ON` and `dir=release type=Release tests=ON`.
- starter:
  ```python
  import glob, os, re, shutil, subprocess, tempfile

  if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
      os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
          r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
  for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
      del os.environ[name]           # your personal settings must not change the result

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text.lstrip("\n"))

  def show(path):
      print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

  NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

  def run(script):                   # one command per line; times, paths and progress lines are dropped
      for command in script.strip().splitlines():
          r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
          for line in (r.stdout + r.stderr).splitlines():
              if line.strip() and not re.match(NOISE, line.strip()):
                  print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

  work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
  os.chdir(work.name)

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(demo LANGUAGES NONE)
  cmake_path(GET CMAKE_BINARY_DIR FILENAME dir)
  message(STATUS "dir=${dir} type=${CMAKE_BUILD_TYPE} tests=${DEMO_TESTS}")
  """)
  # --- your JSON ---
  write("CMakePresets.json", r"""

  """)
  # --- check (do not change) ---
  run("cmake --list-presets")
  run("cmake --preset debug")
  run("cmake --preset release")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  Available configure presets:
    "debug"
    "release"
  -- dir=debug type=Debug tests=ON
  -- dir=release type=Release tests=ON
  ```
- solution:
  ```python
  import glob, os, re, shutil, subprocess, tempfile

  if not shutil.which("ninja"):      # plain terminal: use the Ninja that comes with Visual Studio
      os.environ["PATH"] += "".join(os.pathsep + p for p in glob.glob(
          r"C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja"))
  for name in [n for n in os.environ if n.startswith(("CMAKE_", "CTEST_"))]:
      del os.environ[name]           # your personal settings must not change the result

  def write(path, text):
      os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
      with open(path, "w", newline="\n") as f:
          f.write(text.lstrip("\n"))

  def show(path):
      print(open(path).read().strip() if os.path.exists(path) else f"(no file {path})")

  NOISE = r"-- (Configuring|Generating|Build files|Install)|Test project|Internal ctest|Total Test time|Label Time|\w+ += +\d|\[\d|ninja: "

  def run(script):                   # one command per line; times, paths and progress lines are dropped
      for command in script.strip().splitlines():
          r = subprocess.run(command.strip(), shell=True, capture_output=True, text=True)
          for line in (r.stdout + r.stderr).splitlines():
              if line.strip() and not re.match(NOISE, line.strip()):
                  print(re.sub(r" +\d+\.\d+ sec.*", "", line).rstrip())

  work = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
  os.chdir(work.name)

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(demo LANGUAGES NONE)
  cmake_path(GET CMAKE_BINARY_DIR FILENAME dir)
  message(STATUS "dir=${dir} type=${CMAKE_BUILD_TYPE} tests=${DEMO_TESTS}")
  """)
  # --- your JSON ---
  write("CMakePresets.json", r"""
  {
    "version": 6,
    "configurePresets": [
      {
        "name": "base",
        "hidden": true,
        "generator": "Ninja",
        "binaryDir": "${sourceDir}/out/${presetName}",
        "cacheVariables": { "DEMO_TESTS": "ON" }
      },
      { "name": "debug", "inherits": "base", "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug" } },
      { "name": "release", "inherits": "base", "cacheVariables": { "CMAKE_BUILD_TYPE": "Release" } }
    ]
  }
  """)
  # --- check (do not change) ---
  run("cmake --list-presets")
  run("cmake --preset debug")
  run("cmake --preset release")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: One hidden parent and two children. `base` has `"hidden": true`, `"generator": "Ninja"`, `"binaryDir": "${sourceDir}/out/${presetName}"` and `"cacheVariables": { "DEMO_TESTS": "ON" }`. `debug` and `release` have `"inherits": "base"` and only their own `CMAKE_BUILD_TYPE`. `${presetName}` is replaced by the name of the preset that is used, so each child gets its own folder [S007].
- hint: Put everything the two presets share into `base`. Which macro gives the name of the preset that is being used?
- grading: 1 = valid JSON with schema 6, hidden `base` with generator, binaryDir using `${presetName}` and the cache variable, two inheriting presets with their build types. 0.5 = works, but without inheritance (fields copied), or `base` not hidden (it is then listed). 0 = invalid JSON or presets that cannot configure.

### L06-Q7
- subtopic: ST15
- type: true-false
- difficulty: 1
- question: `cmake --preset base` works for a configure preset that has `"hidden": true`.
- answer: False
- hint: What is a hidden preset for?
- grading: 1 = False: a hidden preset is only a parent for other presets; `--preset` refuses it with "Cannot use hidden configure preset", and `--list-presets` does not show it [S007][S025]. 0 = True.
