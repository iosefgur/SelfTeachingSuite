---
id: L04
title: "Generator expressions and compiler settings"
subtopics: [ST10, ST11]
minutes: 59
prerequisites: [L03]
---
## Objectives
By the end you can:
- **decide** between `if()` and a generator expression for a setting;
- **write** the common generator expressions: per configuration, per compiler, per option, with a choice of two values;
- **require** a C++ standard so that it reaches the consumers;
- **keep** warnings and sanitizers in one place, and PRIVATE.

## Theory

### 1. Why generator expressions exist (7 min)
A **generator expression** (short: genex) is text of the form `$<…>`. CMake evaluates it in the **generate step**,
separately for each configuration, target and language [S012]. While CMakeLists.txt runs, it is plain text [S012][S025].
Two results of that:
- `message()` prints it unchanged: `message(STATUS "$<BOOL:1>")` prints `$<BOOL:1>` [S025].
- `if()` cannot use it. Measured on CMake 4.4.4, `if($<CONFIG:Debug>)` was silently false.

Why so late? A multi-config generator (Visual Studio, Ninja Multi-Config) writes one build tree for Debug **and**
Release; the configuration is chosen at build time [S005][S012]. When CMakeLists.txt runs, there is no single
configuration yet. So `if(CMAKE_BUILD_TYPE STREQUAL "Debug")` is wrong there: the variable is ignored by these
generators [S005][S012]. A genex is evaluated once per configuration and gets each one right.

C analogy: CMakeLists.txt is like the preprocessor, which runs once; a genex is a value that is filled in later, once for
each configuration.

When is `if()` still fine? When the answer is known while CMakeLists.txt runs: an option, a variable, or the compiler,
which is chosen on the first configure run of a build tree [S026].

▶ Check question L04-Q1.

### 2. The useful ones (10 min)
| Expression | Gives | Source |
|---|---|---|
| `$<cond:text>` | `text` if cond is `1`, nothing if it is `0` | [S012] |
| `$<CONFIG>` | the name of the configuration | [S012] |
| `$<CONFIG:Debug>` | `1` in Debug, else `0`; a list `$<CONFIG:Release,MinSizeRel>` is allowed | [S012] |
| `$<IF:c,a,b>` | `a` if c is `1`, else `b` | [S012] |
| `$<BOOL:${OPT}>` | `1` or `0`, by the truth rules of `if()` | [S012][S025] |
| `$<CXX_COMPILER_ID:MSVC>` | `1` for that compiler; several IDs: `GNU,Clang` | [S012] |
| `$<TARGET_FILE:t>` | full path of the file that target `t` builds | [S012] |
| `$<BUILD_INTERFACE:…>`, `$<INSTALL_INTERFACE:…>` | a path for the build tree, a path for the installed package (lesson 7) | [S009][S010] |

Conditions are other expressions, so you nest them. **Read from the inside out:**
`$<$<CONFIG:Debug>:EXTRA_CHECKS>` first becomes `$<1:EXTRA_CHECKS>` or `$<0:EXTRA_CHECKS>`, then `EXTRA_CHECKS` or
nothing [S012]. Typical lines:

```cmake
target_compile_definitions(tuner PRIVATE $<$<CONFIG:Release>:TUNER_FAST_PATH>)
target_compile_options(tuner PRIVATE $<$<CXX_COMPILER_ID:MSVC>:/utf-8>)
```

An empty result adds nothing: the `target_*` commands drop empty items [S012][S010]. **Quote** an expression that
contains a space or a `;`, or it is split into several arguments [S012].

To see what an expression gives, write it into a file with `file(GENERATE)`, or print it with `cmake -E echo` in a
custom target [S012]. P1 below does the first.

▶ Check question L04-Q3.

### 3. Standard and runtime (5 min)
Ask for a language standard as a **compile feature**:

```cmake
target_compile_features(tuner PUBLIC cxx_std_20)
```

`cxx_std_20` means "at least C++20". CMake adds the right flag for the compiler, stops if the compiler cannot do it, and
with PUBLIC the requirement reaches the consumers [S010]. The target property `CXX_STANDARD` (or the variable
`CMAKE_CXX_STANDARD`) works too, but without `CXX_STANDARD_REQUIRED ON` CMake may silently fall back to an older
standard [S010].

The MSVC runtime library (`/MD`, `/MT` and their Debug forms) is chosen with the target property `MSVC_RUNTIME_LIBRARY`,
not with flags written by hand [S010]. All parts of one program should use the same runtime; mixing them is a classic
link problem [S010].

▶ Check question L04-Q5.

### 4. Warnings and sanitizers (8 min)
Warning flags differ per compiler: MSVC recommends `/W4` [S014]; GCC and Clang use `-Wall -Wextra` [S029].

**Where to put them.** Not in `CMAKE_CXX_FLAGS`: that string goes to every target, also to third-party code in your tree,
and to every configuration; and it hides the flags from CMake's target model [S028][S027]. Not PUBLIC either: `-Wall` or
`-Werror` in a library's interface forces your warnings on every consumer [S026][S027].

**A pattern for one place.** Our composition of two documented features, an INTERFACE library [S009] and per-compiler
expressions [S012]: put the flags into one INTERFACE library, for example `radio_warnings`, and link it **PRIVATE** to each
of your own targets:

```cmake
add_library(radio_warnings INTERFACE)
target_compile_options(radio_warnings INTERFACE
  $<$<CXX_COMPILER_ID:MSVC>:/W4>
  "$<$<CXX_COMPILER_ID:GNU,Clang>:-Wall;-Wextra>")
target_link_libraries(tuner PRIVATE radio_warnings)
```

INTERFACE, because the library itself has nothing to compile; PRIVATE at the link, so the flags stop at `tuner`.
`-Werror` or `/WX` belongs behind an option, switched on in CI when the code is clean [S027].

**Sanitizers** follow the same pattern behind an option, for example `RADIO_ASAN`. With GCC and Clang the flag is needed
when compiling **and** when linking: `target_compile_options` plus `target_link_options` [S029]. MSVC offers
AddressSanitizer (`/fsanitize=address`), but no UndefinedBehaviorSanitizer [S014][S029]. MSVC's AddressSanitizer does not
work together with `/RTC1` checks and edit-and-continue, so a Debug build needs extra settings [S014].

▶ Check question L04-Q7.

## Worked examples

### P1. Six expressions, two configurations
One configure run with "Ninja Multi-Config" writes one file per configuration. The program then prints each expression
beside its value. `${DEMO_COLOR}` is replaced by `ON` while CMakeLists.txt runs, before the genex is evaluated.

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
expressions = ["$<CONFIG>", "$<CONFIG:Debug>", "$<$<CONFIG:Debug>:EXTRA_CHECKS>",
               "$<IF:$<CONFIG:Release>,fast,careful>", "$<BOOL:${DEMO_COLOR}>",
               "$<$<CONFIG:Release,MinSizeRel>:SMALL_LOGS>"]
content = "\\n".join(f"[{e}]" for e in expressions)
write("CMakeLists.txt", f"""
cmake_minimum_required(VERSION 3.25...4.4)
project(genex_demo LANGUAGES NONE)
set(DEMO_COLOR ON)
message(STATUS "message() sees: $<CONFIG:Debug>")
file(GENERATE OUTPUT "genex-$<CONFIG>.txt" CONTENT "{content}")
""")
run('cmake -S . -B build -G "Ninja Multi-Config"')
for config in ("Debug", "Release"):
    print(config)
    values = open(f"build/genex-{config}.txt").read().splitlines()
    for expression, value in zip(expressions, values):
        print(f"  {expression:44} -> {value}")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Output:
```text
-- message() sees: $<CONFIG:Debug>
Debug
  $<CONFIG>                                    -> [Debug]
  $<CONFIG:Debug>                              -> [1]
  $<$<CONFIG:Debug>:EXTRA_CHECKS>              -> [EXTRA_CHECKS]
  $<IF:$<CONFIG:Release>,fast,careful>         -> [careful]
  $<BOOL:${DEMO_COLOR}>                        -> [1]
  $<$<CONFIG:Release,MinSizeRel>:SMALL_LOGS>   -> []
Release
  $<CONFIG>                                    -> [Release]
  $<CONFIG:Debug>                              -> [0]
  $<$<CONFIG:Debug>:EXTRA_CHECKS>              -> []
  $<IF:$<CONFIG:Release>,fast,careful>         -> [fast]
  $<BOOL:${DEMO_COLOR}>                        -> [1]
  $<$<CONFIG:Release,MinSizeRel>:SMALL_LOGS>   -> [SMALL_LOGS]
```
`message()` printed the text itself. The file of each configuration got its own values.

### P2. A definition per configuration and per compiler
The program `tuner` gets `TUNER_FAST_PATH` only in Release and `TUNER_ON_MSVC` only with MSVC. The pretend compiler of
lesson 3 plays GCC once and MSVC once. Here the program reads `compile_commands.json` itself, one entry per configuration.

```python
import glob, json, os, re, shutil, subprocess, tempfile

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

# A pretend compiler: CMake writes the real command lines, but nothing is ever compiled.
def pretend(compiler):
    version = {"GNU": "14.2", "MSVC": "19.51"}[compiler]
    write("pretend.cmake", f"""
set(CMAKE_CXX_COMPILER "${{CMAKE_COMMAND}}")
set(CMAKE_CXX_COMPILER_ID_RUN TRUE)
set(CMAKE_CXX_COMPILER_ID {compiler})
set(CMAKE_CXX_COMPILER_VERSION {version})
set(CMAKE_CXX_COMPILER_FORCED TRUE)
""")

def flags(build):                  # the -D, -I, -W ... options each source file would be compiled with
    if not os.path.exists(build + "/compile_commands.json"):
        return print("(not configured)")
    here = os.getcwd().replace("\\", "/") + "/"
    for entry in json.load(open(build + "/compile_commands.json")):
        line = entry["command"].replace("\\", "/").replace(here, "")
        found = re.findall(r" (-isystem \S+|[-/][DIWf]\S+)", line)
        print(os.path.basename(entry["file"]) + ":", *[f for f in found if not re.search("WIN32|_WINDOWS|_MBCS|_WINDLL", f)])
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(radio LANGUAGES CXX)
add_executable(tuner tuner.cpp)
target_compile_definitions(tuner PRIVATE
  $<$<CONFIG:Release>:TUNER_FAST_PATH>
  $<$<CXX_COMPILER_ID:MSVC>:TUNER_ON_MSVC>)
""")
write("tuner.cpp", "")
for compiler in ("GNU", "MSVC"):
    pretend(compiler)
    run(f'cmake -S . -B {compiler} -G "Ninja Multi-Config" --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON')
    for entry in json.load(open(compiler + "/compile_commands.json")):
        config = re.search(r"CMAKE_INTDIR=\W*(\w+)", entry["command"]).group(1)
        defines = re.findall(r" [-/]D(TUNER\w+|NDEBUG)", entry["command"])
        print(f"{compiler:5} {config:15}", *defines)
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Output:
```text
GNU   Debug
GNU   Release         TUNER_FAST_PATH NDEBUG
GNU   RelWithDebInfo  NDEBUG
MSVC  Debug           TUNER_ON_MSVC
MSVC  Release         TUNER_FAST_PATH TUNER_ON_MSVC NDEBUG
MSVC  RelWithDebInfo  TUNER_ON_MSVC NDEBUG
```
`NDEBUG` comes from CMake's own default flags for the optimized configurations (measured on CMake 4.4.4). Note
RelWithDebInfo: it is not Release, so `$<CONFIG:Release>` is `0` there. List it when you mean it.

### Translating an old file
Four blocks from an old CMakeLists.txt of the target `parser`, and their target-based form:

| Old block | New line | Why |
|---|---|---|
| `if(CMAKE_BUILD_TYPE STREQUAL "Debug")` `add_definitions(-DPARSER_CHECKS)` | `target_compile_definitions(parser PRIVATE $<$<CONFIG:Debug>:PARSER_CHECKS>)` | the configuration is known only per configuration [S005][S012] |
| `if(CMAKE_BUILD_TYPE MATCHES "Rel")` `add_definitions(-DPARSER_QUIET)` | `target_compile_definitions(parser PRIVATE $<$<CONFIG:Release,RelWithDebInfo,MinSizeRel>:PARSER_QUIET>)` | the same; a list of configurations [S012] |
| `if(CMAKE_BUILD_TYPE STREQUAL "Release")` `link_libraries(fastalloc)` | `target_link_libraries(parser PRIVATE $<$<CONFIG:Release>:fastalloc>)` | link items may be expressions [S009][S028] |
| `if(MSVC)` `add_compile_options(/utf-8)` `endif()` | `if(MSVC)` `target_compile_options(parser PRIVATE /utf-8)` `endif()` | may stay an `if()`: the compiler of a build tree is fixed on the first configure run [S026] |

In all four, the directory-wide command becomes a `target_*` command [S028][S027]. The last block could also use
`$<$<CXX_COMPILER_ID:MSVC>:/utf-8>` [S012]; both forms are correct.

## Common misconceptions
- **"`message()` shows what an expression gives."** It shows the text; values exist only after the generate
  step [S012][S025].
- **"`if($<CONFIG:Debug>)` tests for Debug."** `if()` sees a plain string; measured on CMake 4.4.4, the test was
  silently false.
- **"`/W4` PUBLIC is good for everybody."** It forces your warnings on code you do not own [S026][S027].
- **"`set(CMAKE_CXX_STANDARD 20)` guarantees C++20."** Without `CXX_STANDARD_REQUIRED ON` CMake may fall back to an
  older standard [S010].

## Summary
- Generator expressions are evaluated in the generate step, per configuration, target and language [S012].
- Use them for anything that depends on the configuration; `if()` is fine for options and the compiler [S005][S026].
- Read nested expressions from the inside out; an empty result adds nothing [S012][S010].
- `target_compile_features(... PUBLIC cxx_std_20)` asks for at least C++20 and passes it on [S010].
- Warnings and sanitizers: one INTERFACE library, linked PRIVATE, flags chosen per compiler [S009][S012][S014][S029].

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder. Today logstat gets a warnings library, a trace message in Debug, and a multi-config build tree.
All other files stay as in the lab of lesson 3.

`cmake/warnings.cmake` (new)
```cmake
option(LOGSTAT_WERROR "Treat warnings as errors" OFF)
add_library(logstat_warnings INTERFACE)
target_compile_options(logstat_warnings INTERFACE
  $<$<CXX_COMPILER_ID:MSVC>:/W4>
  "$<$<CXX_COMPILER_ID:GNU,Clang>:-Wall;-Wextra>"
  $<$<AND:$<BOOL:${LOGSTAT_WERROR}>,$<CXX_COMPILER_ID:MSVC>>:/WX>)
```

`src/CMakeLists.txt`
```cmake
add_library(logstat logstat.cpp)
add_library(logstat::logstat ALIAS logstat)
target_include_directories(logstat PUBLIC "${PROJECT_SOURCE_DIR}/include")
target_compile_features(logstat PUBLIC cxx_std_20)
target_compile_definitions(logstat PRIVATE $<$<CONFIG:Debug>:LOGSTAT_TRACE>)
target_link_libraries(logstat PRIVATE $<BUILD_INTERFACE:logstat_warnings>)
```
The `$<BUILD_INTERFACE:…>` around `logstat_warnings` is needed only in lesson 7, when logstat is installed.

`src/logstat.cpp` (lab file, C++; it builds only inside the lab project, not with the Run button)
```text
#include "logstat/logstat.hpp"
#include <fstream>
#include <iostream>

namespace logstat {
int count(const std::string& file, const std::string& word) {
    std::ifstream in(file);
    std::string line;
    int unused = 0;             // /W4 reports this line; /W3 does not
    int hits = 0;
    while (std::getline(in, line))
        if (line.find(word) != std::string::npos) ++hits;
#ifdef LOGSTAT_TRACE
    std::cerr << "trace: scanned " << file << "\n";
#endif
    return hits;
}
}
```

`apps/CMakeLists.txt`
```cmake
add_executable(logstat_cli main.cpp)
target_compile_definitions(logstat_cli PRIVATE LOGSTAT_KEYWORD="${LOGSTAT_KEYWORD}")
target_link_libraries(logstat_cli PRIVATE logstat::logstat logstat_warnings)
```

`CMakeLists.txt`
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat VERSION 0.1.0 LANGUAGES CXX)

set(LOGSTAT_KEYWORD "ERROR" CACHE STRING "Word that logstat_cli counts")
include(cmake/summary.cmake)
logstat_summary("logstat settings" LOGSTAT_KEYWORD CMAKE_BUILD_TYPE)
include(cmake/warnings.cmake)

add_subdirectory(src)
add_subdirectory(apps)
```

Commands (Developer PowerShell for VS). The sixth line counts the entries of `compile_commands.json` that contain `/W4`.
```powershell
cmake -S . -B build-multi -G "Ninja Multi-Config" -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake --build build-multi --config Debug
cmake --build build-multi --config Release
.\build-multi\apps\Debug\logstat_cli.exe sample.log
.\build-multi\apps\Release\logstat_cli.exe sample.log
Select-String W4 build-multi\compile_commands.json | Measure-Object | Select-Object -ExpandProperty Count
cmake -S . -B build-multi -DLOGSTAT_WERROR=ON
cmake --build build-multi --config Debug
```

What to look at:
- Both builds print warning C4189 about the variable `unused`: `/W4` reached `logstat.cpp` in both configurations.
- Only the Debug program prints `trace: scanned sample.log`; both print `ERROR: 2`.
- The count is 6: two source files times three configurations, all with `/W4`.
- With `LOGSTAT_WERROR=ON` the last build stops with error C2220: the warning became an error.
- At the end, delete the line with `unused` from `src/logstat.cpp`; the next lab starts without it.

## Check questions

### L04-Q1
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: When is the generator expression `$<CONFIG:Debug>` evaluated?
- options: A) While the line of CMakeLists.txt that contains it runs B) In the generate step, once for each configuration C) By the compiler, like a preprocessor macro D) When the built program starts
- answer: B
- hint: The name says who evaluates it.
- grading: 1 = B: generator expressions are evaluated when the build system is generated, per configuration [S012]. A is the misconception that `message()` disproves; C and D are too late, CMake is gone by then. 0 = any other option.

### L04-Q2
- subtopic: ST10
- type: exercise
- difficulty: 3
- language: python
- question: The INTERFACE library `levels` and the option `LEVELS_TRACE` are given. With **one** `target_compile_definitions` call, give `levels`' consumers `LOG_LEVEL=3` in Debug and `LOG_LEVEL=1` in every other configuration, and also `USE_TRACE`, but only when `LEVELS_TRACE` is ON. The check configures with "Ninja Multi-Config", first with the option OFF, then ON, and prints the definitions of Debug and Release each time. Wanted: `LOG_LEVEL=3` / `LOG_LEVEL=1` the first time, the same plus `;USE_TRACE` the second time.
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
  project(levels LANGUAGES NONE)
  option(LEVELS_TRACE "Write a trace file" OFF)
  add_library(levels INTERFACE)
  # --- your CMake code ---

  # --- check (do not change) ---
  file(GENERATE OUTPUT "defs-$<CONFIG>.txt" CONTENT "$<CONFIG>: $<TARGET_PROPERTY:levels,INTERFACE_COMPILE_DEFINITIONS>")
  """)
  for trace in ("OFF", "ON"):
      run(f'cmake -S . -B build -G "Ninja Multi-Config" -DLEVELS_TRACE={trace}')
      show("build/defs-Debug.txt")
      show("build/defs-Release.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  Debug: LOG_LEVEL=3
  Release: LOG_LEVEL=1
  Debug: LOG_LEVEL=3;USE_TRACE
  Release: LOG_LEVEL=1;USE_TRACE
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
  project(levels LANGUAGES NONE)
  option(LEVELS_TRACE "Write a trace file" OFF)
  add_library(levels INTERFACE)
  # --- your CMake code ---
  target_compile_definitions(levels INTERFACE
    LOG_LEVEL=$<IF:$<CONFIG:Debug>,3,1>
    $<$<BOOL:${LEVELS_TRACE}>:USE_TRACE>)
  # --- check (do not change) ---
  file(GENERATE OUTPUT "defs-$<CONFIG>.txt" CONTENT "$<CONFIG>: $<TARGET_PROPERTY:levels,INTERFACE_COMPILE_DEFINITIONS>")
  """)
  for trace in ("OFF", "ON"):
      run(f'cmake -S . -B build -G "Ninja Multi-Config" -DLEVELS_TRACE={trace}')
      show("build/defs-Debug.txt")
      show("build/defs-Release.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `target_compile_definitions(levels INTERFACE LOG_LEVEL=$<IF:$<CONFIG:Debug>,3,1> $<$<BOOL:${LEVELS_TRACE}>:USE_TRACE>)`. `$<IF:…>` chooses one of two values per configuration; `$<BOOL:…>` turns the option into `1` or `0`, and the outer `$<…:USE_TRACE>` adds the name only for `1`; an empty result adds nothing [S012][S010]. The keyword must be INTERFACE, because `levels` is an INTERFACE library [S025].
- hint: Two expressions: one that chooses between `3` and `1`, one that is empty unless the option is ON.
- grading: 1 = output matches with one call and generator expressions (`$<$<CONFIG:Debug>:LOG_LEVEL=3>` plus `$<$<NOT:$<CONFIG:Debug>>:LOG_LEVEL=1>` is fine; an `if(LEVELS_TRACE)` around a second call is acceptable for the option, but not for the configuration). 0.5 = configuration part right, option part wrong or missing. 0 = uses `CMAKE_BUILD_TYPE`, or Debug and Release give the same value.

### L04-Q3
- subtopic: ST10
- type: short
- difficulty: 2
- question: A target has `target_compile_definitions(t PRIVATE $<$<CONFIG:Release>:FAST>)`. Which definition does a Debug build of `t` get from this line? (One word.)
- answer: none
- accept: none | nothing | no definition | no definitions | empty | no
- hint: Evaluate from the inside out. What does `$<0:FAST>` give?
- grading: 1 = none: in Debug the inner expression gives `0`, so the whole expression is empty and adds nothing [S012][S010]. 0 = FAST, or "an empty definition".

### L04-Q4
- subtopic: ST10
- type: explain
- difficulty: 3
- question: Why does `if(CMAKE_BUILD_TYPE STREQUAL "Debug")` fail as a test for Debug builds with the Visual Studio generator? Write the line "define `TRACE` in Debug builds of target `t`" so that it works with every generator.
- answer: Visual Studio is a multi-config generator: one build tree holds all configurations, and the configuration is chosen at build time (`--config`), after CMakeLists.txt has run. `CMAKE_BUILD_TYPE` is ignored by such a generator, so the test is false and the define is never set (or set for all, if someone sets the variable) [S005][S012]. A generator expression is evaluated per configuration in the generate step: `target_compile_definitions(t PRIVATE $<$<CONFIG:Debug>:TRACE>)` [S012].
- hint: When does Visual Studio learn whether you build Debug or Release? And when does `if()` run?
- grading: 1 = reason (configuration chosen at build time; the variable is ignored or empty for multi-config generators) and a correct genex line with a keyword. 0.5 = only the reason or only the line. 0 = "set CMAKE_BUILD_TYPE to Debug" or another `if()`-based repair.

### L04-Q5
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: The public headers of a library `lib` use C++20 features. Which line states this best?
- options: A) `set(CMAKE_CXX_FLAGS "/std:c++20")` B) `target_compile_options(lib PRIVATE /std:c++20)` C) `target_compile_features(lib PRIVATE cxx_std_20)` D) `target_compile_features(lib PUBLIC cxx_std_20)`
- answer: D
- hint: Who else compiles the public headers? And who should choose the flag's spelling?
- grading: 1 = D: a compile feature lets CMake choose the flag for each compiler, and PUBLIC passes "at least C++20" to every consumer that includes the headers [S010]. A hits every target and only MSVC understands it [S028][S027]; B and C keep the requirement from the consumers. 0 = any other option.

### L04-Q6
- subtopic: ST11
- type: exercise
- difficulty: 3
- language: python
- question: The static library `core` (`core.cpp`) and the program `tool` (`main.cpp`) are given. Make one INTERFACE library that carries `/W4` for MSVC and `-Wall -Wextra` for GCC and Clang, and let `core` and `tool` use it **without passing it on** to their consumers. The check configures twice with the pretend compiler, as GCC and as MSVC, and prints the options of both files. Wanted: `-Wall -Wextra` for both files with GCC, `/W4` for both files with MSVC, and nothing else.
- starter:
  ```python
  import glob, json, os, re, shutil, subprocess, tempfile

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

  # A pretend compiler: CMake writes the real command lines, but nothing is ever compiled.
  def pretend(compiler):
      version = {"GNU": "14.2", "MSVC": "19.51"}[compiler]
      write("pretend.cmake", f"""
  set(CMAKE_CXX_COMPILER "${{CMAKE_COMMAND}}")
  set(CMAKE_CXX_COMPILER_ID_RUN TRUE)
  set(CMAKE_CXX_COMPILER_ID {compiler})
  set(CMAKE_CXX_COMPILER_VERSION {version})
  set(CMAKE_CXX_COMPILER_FORCED TRUE)
  """)

  def flags(build):                  # the -D, -I, -W ... options each source file would be compiled with
      if not os.path.exists(build + "/compile_commands.json"):
          return print("(not configured)")
      here = os.getcwd().replace("\\", "/") + "/"
      for entry in json.load(open(build + "/compile_commands.json")):
          line = entry["command"].replace("\\", "/").replace(here, "")
          found = re.findall(r" (-isystem \S+|[-/][DIWf]\S+)", line)
          print(os.path.basename(entry["file"]) + ":", *[f for f in found if not re.search("WIN32|_WINDOWS|_MBCS|_WINDLL", f)])

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(tool LANGUAGES CXX)
  add_library(core STATIC core.cpp)
  add_executable(tool main.cpp)
  target_link_libraries(tool PRIVATE core)
  # --- your CMake code ---

  """)
  write("core.cpp", "")
  write("main.cpp", "")
  # --- check (do not change) ---
  for compiler in ("GNU", "MSVC"):
      print(compiler)
      pretend(compiler)
      run(f"cmake -S . -B {compiler} -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
      flags(compiler)

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  GNU
  core.cpp: -Wall -Wextra
  main.cpp: -Wall -Wextra
  MSVC
  core.cpp: /W4
  main.cpp: /W4
  ```
- solution:
  ```python
  import glob, json, os, re, shutil, subprocess, tempfile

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

  # A pretend compiler: CMake writes the real command lines, but nothing is ever compiled.
  def pretend(compiler):
      version = {"GNU": "14.2", "MSVC": "19.51"}[compiler]
      write("pretend.cmake", f"""
  set(CMAKE_CXX_COMPILER "${{CMAKE_COMMAND}}")
  set(CMAKE_CXX_COMPILER_ID_RUN TRUE)
  set(CMAKE_CXX_COMPILER_ID {compiler})
  set(CMAKE_CXX_COMPILER_VERSION {version})
  set(CMAKE_CXX_COMPILER_FORCED TRUE)
  """)

  def flags(build):                  # the -D, -I, -W ... options each source file would be compiled with
      if not os.path.exists(build + "/compile_commands.json"):
          return print("(not configured)")
      here = os.getcwd().replace("\\", "/") + "/"
      for entry in json.load(open(build + "/compile_commands.json")):
          line = entry["command"].replace("\\", "/").replace(here, "")
          found = re.findall(r" (-isystem \S+|[-/][DIWf]\S+)", line)
          print(os.path.basename(entry["file"]) + ":", *[f for f in found if not re.search("WIN32|_WINDOWS|_MBCS|_WINDLL", f)])

  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(tool LANGUAGES CXX)
  add_library(core STATIC core.cpp)
  add_executable(tool main.cpp)
  target_link_libraries(tool PRIVATE core)
  # --- your CMake code ---
  add_library(tool_warnings INTERFACE)
  target_compile_options(tool_warnings INTERFACE
    $<$<CXX_COMPILER_ID:MSVC>:/W4>
    $<$<CXX_COMPILER_ID:GNU,Clang>:-Wall>
    $<$<CXX_COMPILER_ID:GNU,Clang>:-Wextra>)
  target_link_libraries(core PRIVATE tool_warnings)
  target_link_libraries(tool PRIVATE tool_warnings)
  """)
  write("core.cpp", "")
  write("main.cpp", "")
  # --- check (do not change) ---
  for compiler in ("GNU", "MSVC"):
      print(compiler)
      pretend(compiler)
      run(f"cmake -S . -B {compiler} -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
      flags(compiler)

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `add_library(tool_warnings INTERFACE)`; `target_compile_options(tool_warnings INTERFACE $<$<CXX_COMPILER_ID:MSVC>:/W4> $<$<CXX_COMPILER_ID:GNU,Clang>:-Wall> $<$<CXX_COMPILER_ID:GNU,Clang>:-Wextra>)`; then `target_link_libraries(core PRIVATE tool_warnings)` and `target_link_libraries(tool PRIVATE tool_warnings)`. INTERFACE options reach whoever links the library; the PRIVATE link stops them at `core` and `tool` [S009][S012]. The per-compiler spellings come from [S014][S029].
- hint: The flags must be INTERFACE on the warnings library, but the link to it must stop there. Choose the flags with `$<CXX_COMPILER_ID:…>`.
- grading: 1 = output matches with an INTERFACE library, per-compiler expressions and PRIVATE links (the quoted form `"$<$<CXX_COMPILER_ID:GNU,Clang>:-Wall;-Wextra>"` is fine). 0.5 = output matches with `target_compile_options` on each target instead of one library, or with PUBLIC links, or through `add_compile_options`/`CMAKE_CXX_FLAGS`. 0 = flags for one compiler only, or the output differs.

### L04-Q7
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: MSVC offers AddressSanitizer, but no UndefinedBehaviorSanitizer.
- answer: True
- hint: Which `/fsanitize=` value does the MSVC documentation describe?
- grading: 1 = True: MSVC has `/fsanitize=address`; for UBSan you need GCC or Clang [S014][S029]. 0 = False.
