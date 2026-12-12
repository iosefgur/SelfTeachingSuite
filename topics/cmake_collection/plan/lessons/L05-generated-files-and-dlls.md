---
id: L05
title: "Generated files and Windows DLLs"
subtopics: [ST12, ST13]
minutes: 60
prerequisites: [L03, L04]
---
## Objectives
By the end you can:
- **choose** between `configure_file`, `file(GENERATE)` and `add_custom_command` for a file that must be made;
- **write** a custom command that runs again exactly when its inputs change, and never otherwise;
- **export** the functions of a DLL with a generated export header;
- **explain** why a program that links can still fail to start, and **repair** it in CMake.

## Theory

### 1. Three ways to generate a file (6 min)
CMake has three tools for files that do not exist in the source tree. They differ in **when** they run [S025][S026][S015]:

| Tool | Runs in | Replaces | Typical use |
|---|---|---|---|
| `configure_file(in out)` | configure step | `@VAR@`, `${VAR}`, `#cmakedefine` lines | version header, feature switches |
| `file(GENERATE OUTPUT … INPUT/CONTENT …)` | generate step | generator expressions only; one file per configuration | paths of targets, per-configuration values |
| `add_custom_command(OUTPUT …)` | build step | whatever your tool writes | code from data files, any program or script |

Details that bite [S025][S026]:
- `configure_file` reads normal variables. `#cmakedefine NAME` becomes `#define NAME` when the variable is true and
  `/* #undef NAME */` when it is false. `#cmakedefine01 NAME` always gives `#define NAME 0` or `1`.
- `@ONLY` replaces only `@VAR@`. Use it whenever the template may hold `${…}` text of its own, such as a shell script.
- A relative output path is in the **build tree** (`CMAKE_CURRENT_BINARY_DIR`), not beside the template. The compiler
  finds a generated header only after you add `${CMAKE_CURRENT_BINARY_DIR}` to the target's include directories [S026].
- When the content did not change, `configure_file` does not touch the output file, so nothing is rebuilt (measured on
  CMake 4.4.4) [S025].
- `file(GENERATE)` writes nothing while CMakeLists.txt runs; its file appears in the generate step [S025]. P1 shows all of this.

▶ Check question L05-Q2.

### 2. Custom commands (11 min)
A custom command is a **rule**: "this OUTPUT is made by these COMMANDs from these DEPENDS" [S015].

```cmake
add_custom_command(OUTPUT "${CMAKE_CURRENT_BINARY_DIR}/tiles.cpp"
  COMMAND tilegen "${CMAKE_CURRENT_SOURCE_DIR}/tiles.json" "${CMAKE_CURRENT_BINARY_DIR}/tiles.cpp"
  DEPENDS tilegen "${CMAKE_CURRENT_SOURCE_DIR}/tiles.json"
  VERBATIM)
add_executable(atlas main.cpp "${CMAKE_CURRENT_BINARY_DIR}/tiles.cpp")
```

Here `tilegen` is an executable target of the same project. Naming it in COMMAND and DEPENDS makes CMake build it first
and put in the path of the program [S015]. `VERBATIM` makes the arguments arrive exactly as written, with every generator [S015].

The rule runs only when **both** are true [S015][S025]:
1. the output is missing, or something in DEPENDS is newer than the output; **and**
2. a target **in the same directory** uses the output, as one of its sources or in the DEPENDS of a custom target.

An output that no target uses is never built: no error, just nothing [S025]. And DEPENDS is your promise to the build tool. List
the input data **and** the script or tool that does the work. Forget the script, and an edit of the script leaves the old
file in place [S015].

`add_custom_target(name [ALL] COMMAND …)` is something else. It has no output file, so the build tool can never call it
up to date: it runs **every time** it is built, and with `ALL` that is every build [S015][S025]. Use it for actions,
not for files. P2 shows both side by side.

For portable commands use CMake itself: `cmake -E copy_if_different`, `cmake -E make_directory`, `cmake -E rm`, or a
script run with `cmake -D NAME=value -P script.cmake` (the `-D` options come before `-P`) [S004]. The second form,
`add_custom_command(TARGET app POST_BUILD COMMAND …)`, attaches a step to an existing target; it runs after each link
of `app` [S015]. Section 4 uses it.

▶ Check question L05-Q4.

### 3. Exports (6 min)
On Windows a DLL exports **nothing** by itself. A function is exported only if it is marked `__declspec(dllexport)` or
listed in a `.def` file. Linux exports everything by default, which is why code from there can fail on Windows [S013].
Without a single export the linker makes **no import library** (`.lib`), and every consumer then fails to link [S013][S009].

CMake writes the macro for you [S013]:

```cmake
add_library(logo SHARED logo.cpp)
include(GenerateExportHeader)
generate_export_header(logo)      # writes logo_export.h into the current binary directory
target_include_directories(logo PUBLIC "${CMAKE_CURRENT_BINARY_DIR}")
```

In your public header: `#include "logo_export.h"` and `LOGO_EXPORT int draw(int size);`. The header switches by a
definition that CMake sets **only while the library itself is compiled** [S013]; P3 shows its name, `<target>_EXPORTS`
(measured on CMake 4.4.4). Analogy for C programmers: the classic `#ifdef BUILDING_DLL` pattern, written for you.

Two more facts [S013]:
- A header generated for a **STATIC** target has empty macros, so nothing extra is needed there (measured on CMake 4.4.4).
  `LOGO_STATIC_DEFINE` exists for one special case: a header made for the DLL that also serves a static build of the same code.
- `WINDOWS_EXPORT_ALL_SYMBOLS ON` exports every function without macros. Global **data** is not covered. Treat it as a help
  for porting, not as a designed interface.

▶ Check question L05-Q5.

### 4. Finding the DLL (7 min)
Linking needs the `.lib`. **Starting** needs the `.dll` [S013]. Windows does not look in your build tree. In short it
searches the folder of the `.exe`, the system folders, the current folder and then PATH [S013]. With
`add_subdirectory`, the DLL lands in the binary folder of its own directory and the program in another, so the program
links fine and then does not start. In PowerShell it ends at once, prints nothing, and `$LASTEXITCODE` is -1073741515,
which is 0xC0000135, "DLL not found" (measured for this course).

Two repairs in CMake:
1. **One output folder for all programs and DLLs.** Set the variable `CMAKE_RUNTIME_OUTPUT_DIRECTORY` once, at the top, before
   any target is created, to one folder of the build tree. It sets the `RUNTIME_OUTPUT_DIRECTORY` property of every target
   made after it, and on Windows the DLL is a runtime file [S010][S013].
2. **Copy after the build.** `$<TARGET_RUNTIME_DLLS:app>` is the list of DLLs that `app` needs from SHARED targets, also
   indirect ones [S012][S013]:

```cmake
add_custom_command(TARGET atlas POST_BUILD
  COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_RUNTIME_DLLS:atlas> $<TARGET_FILE_DIR:atlas>
  COMMAND_EXPAND_LISTS VERBATIM)
```

`COMMAND_EXPAND_LISTS` turns the list into separate arguments [S012][S015]. An imported DLL from a package appears in the
list only if its package names the `.dll` file [S013].

▶ Check question L05-Q6.

## Worked examples

The programs drive the real `cmake` in a temporary folder and compile nothing. The first 35 to 60 lines are the harness
(`write()`, `show()`, `run()`); scroll to the part after it. P3 uses a *pretend compiler*, a trick of this course: CMake
writes the real compile options, and `flags()` prints them.

### P1. One template, three tools
The same template goes through `configure_file` (twice, once with `@ONLY`) and through `file(GENERATE)`. Predict each
output before you run it [S025].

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
write("stamp.txt.in", r"""
name=@PROJECT_NAME@
version=${PROJECT_VERSION}
#cmakedefine GAUGE_FAST
#cmakedefine GAUGE_TRACE
config=$<CONFIG>
""")
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(gauge VERSION 1.3.0 LANGUAGES NONE)
set(GAUGE_FAST ON)
set(GAUGE_TRACE OFF)
configure_file(stamp.txt.in by_configure.txt)
configure_file(stamp.txt.in by_configure_only.txt @ONLY)
file(GENERATE OUTPUT by_generate.txt INPUT stamp.txt.in)
if(EXISTS "${CMAKE_CURRENT_BINARY_DIR}/by_generate.txt")
  message(STATUS "during configure: by_generate.txt exists")
else()
  message(STATUS "during configure: by_generate.txt does not exist yet")
endif()
""")
run("cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release")
for name in ("by_configure.txt", "by_configure_only.txt", "by_generate.txt"):
    print("---", name)
    show("build/" + name)
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Read the result: `configure_file` replaced `@…@` and `${…}` and the `#cmakedefine` lines, but left `$<CONFIG>` alone.
With `@ONLY` the `${PROJECT_VERSION}` text survived. `file(GENERATE)` did the opposite: only the generator expression was
replaced, and the file did not exist yet while CMakeLists.txt ran.

### P2. A rule, and a target that is not a rule
`render.cmake` writes an upper-case copy of `menu.txt` and adds a line to `render.log` each time it runs. The custom
target `clock` adds a line to `clock.log`. Three builds: the first one, one with no change, one after an edit [S015][S025].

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
write("render.cmake", r"""
file(READ "${SRC}" text)
string(TOUPPER "${text}" text)
file(WRITE "${DST}" "${text}")
file(APPEND "${LOG}" "x\n")
""")
write("tick.cmake", 'file(APPEND clock.log "x\\n")\n')
write("menu.txt", "soup\n")
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(menu LANGUAGES NONE)
set(src "${CMAKE_CURRENT_SOURCE_DIR}/menu.txt")
set(script "${CMAKE_CURRENT_SOURCE_DIR}/render.cmake")
set(dst "${CMAKE_CURRENT_BINARY_DIR}/menu.upper.txt")
set(log "${CMAKE_CURRENT_BINARY_DIR}/render.log")
add_custom_command(OUTPUT "${dst}"
  COMMAND ${CMAKE_COMMAND} "-DSRC=${src}" "-DDST=${dst}" "-DLOG=${log}" -P "${script}"
  DEPENDS "${src}" "${script}"
  VERBATIM)
add_custom_target(menu_page ALL DEPENDS "${dst}")
add_custom_target(clock ALL
  COMMAND ${CMAKE_COMMAND} -P "${CMAKE_CURRENT_SOURCE_DIR}/tick.cmake"
  VERBATIM)
""")
run("cmake -S . -B build -G Ninja")
def count(name):
    path = "build/" + name
    return len(open(path).readlines()) if os.path.exists(path) else 0

for step in ("first build", "nothing changed", "menu.txt edited"):
    if step == "menu.txt edited":
        write("menu.txt", "soup\nbread\n")
    run("cmake --build build")
    print(f"after '{step}': render ran {count('render.log')}x, clock ran {count('clock.log')}x")
show("build/menu.upper.txt")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

The rule ran once for the first build, not for the build without changes, and again after the edit. `clock` ran in all
three builds: it has no output, so it is never up to date.

### P3. Who gets the export definition?
A SHARED library `gauge` and a program `panel` that links it. The program prints the `-D` options of each source file and
the lines of the generated export header that matter [S013].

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
project(dash LANGUAGES CXX)
add_library(gauge SHARED gauge.cpp)
add_executable(panel panel.cpp)
target_link_libraries(panel PRIVATE gauge)
include(GenerateExportHeader)
generate_export_header(gauge)
""")
write("gauge.cpp", "")
write("panel.cpp", "")
pretend("MSVC")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON --log-level=WARNING")
flags("build")
for line in open("build/gauge_export.h"):
    if re.search(r"ifdef gauge_EXPORTS|define GAUGE_EXPORT |dllexport|dllimport", line):
        print(line.rstrip())
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Only `gauge.cpp` gets `-Dgauge_EXPORTS`. `panel.cpp` gets no such definition.

### What `LOGO_EXPORT` becomes
Take the `logo` library of section 3 and its header `logo.h`, which contains `LOGO_EXPORT int draw(int size);`.

| Compiled file | `logo_EXPORTS` defined? | `LOGO_EXPORT` becomes | Effect |
|---|---|---|---|
| `logo.cpp` (inside the DLL) | yes, set by CMake for the target `logo` | `__declspec(dllexport)` | `draw` is exported; the linker writes `logo.lib` |
| `main.cpp` of a program that links `logo` | no | `__declspec(dllimport)` | the call goes through the import table to `logo.dll` |

The same header gives two different declarations, and nobody has to define anything by hand [S013]. If `logo` were a
STATIC library, the generated header would make `LOGO_EXPORT` empty on both sides (measured on CMake 4.4.4).

## Common misconceptions
- **"A custom target only runs when something changed."** It has no output and runs in every build it is part of. Files
  belong in `add_custom_command(OUTPUT)` [S015].
- **"The generated header lies beside the template."** A relative output goes to the build tree; add
  `${CMAKE_CURRENT_BINARY_DIR}` to the include directories [S026].
- **"It links, so it runs."** The linker needs only the `.lib`; Windows must still find the `.dll` at start [S013].
- **"A DLL exports like a Linux shared library."** Windows exports only what is marked; with no exports there is no `.lib` [S013].

## Summary
- `configure_file` = configure step and variables; `file(GENERATE)` = generate step and generator expressions;
  `add_custom_command(OUTPUT)` = build step and any tool.
- A custom command runs when its output is missing or older than a DEPENDS item, and only if a target of the same
  directory uses the output. List data **and** script in DEPENDS.
- `add_custom_target` has no output and runs every time; use it for actions.
- `generate_export_header` writes `<NAME>_EXPORT`: `dllexport` inside the DLL, `dllimport` in consumers.
- Link needs the `.lib`, start needs the `.dll`: one runtime output folder, or copy `$<TARGET_RUNTIME_DLLS:app>` after the build.

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder. This lab turns `logstat` into a library that can be a DLL, makes a version header with
`configure_file`, and embeds the help text with a custom command. All files that change are listed in full. The root
`CMakeLists.txt` and the other files of the L04 lab stay as they are (`sample.log` comes from the L01 lab).
The C++ files are shown as plain text: they build only inside the project, so they have no Try it button.

`include/logstat/logstat.hpp`
```text
#pragma once
#include "logstat_export.h"
#include <string>

namespace logstat {
LOGSTAT_EXPORT int count(const std::string& file, const std::string& word);
}
```

`src/logstat.cpp`
```text
#include "logstat/logstat.hpp"
#include <fstream>
#include <iostream>

namespace logstat {
int count(const std::string& file, const std::string& word) {
    std::ifstream in(file);
    std::string line;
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

`src/CMakeLists.txt`
```cmake
add_library(logstat logstat.cpp)
add_library(logstat::logstat ALIAS logstat)

include(GenerateExportHeader)
generate_export_header(logstat)                  # writes logstat_export.h into this binary directory

target_include_directories(logstat PUBLIC
  "${PROJECT_SOURCE_DIR}/include" "${CMAKE_CURRENT_BINARY_DIR}")
target_compile_features(logstat PUBLIC cxx_std_20)
target_compile_definitions(logstat PRIVATE $<$<CONFIG:Debug>:LOGSTAT_TRACE>)
target_link_libraries(logstat PRIVATE $<BUILD_INTERFACE:logstat_warnings>)
```

`apps/version.h.in`
```text
#pragma once
#define LOGSTAT_VERSION "@PROJECT_VERSION@"
```

`apps/usage.txt`
```text
usage: logstat_cli FILE
```

`cmake/embed.cmake`
```cmake
file(READ "${IN}" text)
file(WRITE "${OUT}" "inline constexpr const char* usage_text = R\"(${text})\";\n")
```

`apps/CMakeLists.txt`
```cmake
configure_file(version.h.in version.h @ONLY)

set(usage_header "${CMAKE_CURRENT_BINARY_DIR}/usage.h")
add_custom_command(OUTPUT "${usage_header}"
  COMMAND ${CMAKE_COMMAND} "-DIN=${CMAKE_CURRENT_SOURCE_DIR}/usage.txt" "-DOUT=${usage_header}"
          -P "${PROJECT_SOURCE_DIR}/cmake/embed.cmake"
  DEPENDS usage.txt "${PROJECT_SOURCE_DIR}/cmake/embed.cmake"
  VERBATIM)

add_executable(logstat_cli main.cpp "${usage_header}")
target_include_directories(logstat_cli PRIVATE "${CMAKE_CURRENT_BINARY_DIR}")
target_compile_definitions(logstat_cli PRIVATE LOGSTAT_KEYWORD="${LOGSTAT_KEYWORD}")
target_link_libraries(logstat_cli PRIVATE logstat::logstat logstat_warnings)
```

`apps/main.cpp`
```text
#include "logstat/logstat.hpp"
#include "usage.h"
#include "version.h"
#include <iostream>

int main(int argc, char** argv) {
    if (argc < 2) { std::cerr << "logstat " LOGSTAT_VERSION "\n" << usage_text; return 2; }
    const int hits = logstat::count(argv[1], LOGSTAT_KEYWORD);
    std::cout << LOGSTAT_KEYWORD << ": " << hits << "\n";
}
```

Commands, one at a time:
```powershell
cmake -S . -B build-dll -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=ON
cmake --build build-dll
.\build-dll\apps\logstat_cli.exe sample.log; "exit code: $LASTEXITCODE"
cmake -S . -B build-dll "-DCMAKE_RUNTIME_OUTPUT_DIRECTORY=$PWD/build-dll/bin"
cmake --build build-dll
Get-ChildItem build-dll\bin -Name
.\build-dll\bin\logstat_cli.exe sample.log
.\build-dll\bin\logstat_cli.exe
Add-Content apps\usage.txt "Counts the lines that contain the keyword."
cmake --build build-dll
.\build-dll\bin\logstat_cli.exe
cmake -S . -B build-static -G Ninja
cmake --build build-static
```

What to look for:
- The first build takes 10–60 s on a busy PC, and the first start of a new program may take another 10–20 s (virus scanner).
- The first start prints nothing and ends with exit code -1073741515 (0xC0000135): `logstat.dll` is in `build-dll\src`, the
  program in `build-dll\apps`.
- With one runtime output folder both lie in `bin`, and the program prints `ERROR: 2`. Without an argument it prints the
  version and the help text.
- After the edit of `usage.txt` the build shows `Generating usage.h` and compiles `main.cpp` again; the new line appears in
  the help text. Build once more without a change: the rule stays quiet.
- The same sources also build as a static library (`build-static`): the export macros are then empty.

## Check questions

### L05-Q1
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: A Python script turns `tables.csv` into `tables.cpp`. The generated file must follow every edit of the CSV file, without running CMake by hand. Which command do you use?
- options: A) `configure_file(tables.csv tables.cpp)` B) `file(GENERATE OUTPUT tables.cpp INPUT tables.csv)` C) `add_custom_command(OUTPUT tables.cpp …)` with the CSV file and the script in DEPENDS D) `execute_process(COMMAND python …)` in CMakeLists.txt
- answer: C
- hint: Which of the four runs in the build step, and can call any program?
- grading: 1 = C: a custom command is a build rule that runs any tool and repeats when a DEPENDS item is newer than the output [S015]. A only replaces variables in a template and runs in the configure step; B only evaluates generator expressions in the generate step [S025]. D runs the script once while CMake configures, not when the CSV file changes. 0 = any other option.

### L05-Q2
- subtopic: ST12
- type: exercise
- difficulty: 1
- language: python
- question: Given: the template `build_info.h.in` with the lines `#define APP_VERSION "@PROJECT_VERSION@"`, `#define APP_MAJOR @PROJECT_VERSION_MAJOR@`, `#cmakedefine01 APP_WITH_JSON` and `#define APP_SHELL_VAR "${HOME}"`, and a project `app` with version 2.7.1 and the option `APP_WITH_JSON` (ON). Task: write **one** line in the marked block that creates `generated/build_info.h` in the build tree from the template. The text `${HOME}` must stay as it is in the result. Wanted result: version `"2.7.1"`, major `2`, `#define APP_WITH_JSON 1`, and `"${HOME}"` unchanged.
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

  write("build_info.h.in", r"""
  #define APP_VERSION "@PROJECT_VERSION@"
  #define APP_MAJOR @PROJECT_VERSION_MAJOR@
  #cmakedefine01 APP_WITH_JSON
  #define APP_SHELL_VAR "${HOME}"
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(app VERSION 2.7.1 LANGUAGES NONE)
  option(APP_WITH_JSON "JSON output" ON)
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  show("build/generated/build_info.h")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  #define APP_VERSION "2.7.1"
  #define APP_MAJOR 2
  #define APP_WITH_JSON 1
  #define APP_SHELL_VAR "${HOME}"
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

  write("build_info.h.in", r"""
  #define APP_VERSION "@PROJECT_VERSION@"
  #define APP_MAJOR @PROJECT_VERSION_MAJOR@
  #cmakedefine01 APP_WITH_JSON
  #define APP_SHELL_VAR "${HOME}"
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(app VERSION 2.7.1 LANGUAGES NONE)
  option(APP_WITH_JSON "JSON output" ON)
  # --- your CMake code ---
  configure_file(build_info.h.in generated/build_info.h @ONLY)
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  show("build/generated/build_info.h")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `configure_file(build_info.h.in generated/build_info.h @ONLY)`. `configure_file` runs in the configure step and replaces `@VAR@` and the `#cmakedefine01` line; the relative output path is in the build tree. Without `@ONLY` it would also replace `${HOME}`, with an empty value [S025][S026].
- hint: Which option of `configure_file` limits the replacement to one of the two placeholder styles?
- grading: 1 = `configure_file` with `@ONLY` and the output `generated/build_info.h` (an absolute path in `CMAKE_CURRENT_BINARY_DIR` is fine). 0.5 = `configure_file` without `@ONLY` (the `${HOME}` line breaks), or the output in the source tree. 0 = `file(GENERATE)`, `file(COPY)` or a custom command.

### L05-Q3
- subtopic: ST12
- type: short
- difficulty: 2
- question: A template for `configure_file` contains the line `#cmakedefine USE_ZLIB`. The variable `USE_ZLIB` is OFF. Write the line that appears in the generated header.
- answer: `/* #undef USE_ZLIB */`. A true variable gives `#define USE_ZLIB`; a false one gives this comment, so `#ifdef USE_ZLIB` is false [S025][S026].
- accept: /* #undef USE_ZLIB */ | /*#undef USE_ZLIB*/ | #undef USE_ZLIB
- hint: The line is not deleted, and it does not become `#define USE_ZLIB 0`.
- grading: 1 = `/* #undef USE_ZLIB */` (with or without the comment markers). 0 = `#define USE_ZLIB 0`, an empty line, or `#define USE_ZLIB`.

### L05-Q4
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: python
- question: Given: the CMake script `make_list.cmake`, which reads the file `${IN}`, sorts the words and writes them, joined by commas, to `${OUT}`; the data file `words.txt`; and the variables `in`, `tool` and `out` (the full paths of `words.txt`, of the script, and of `list.txt` in the build tree). Task: in the marked block, make `list.txt` part of the normal build (`cmake --build build` with no target named). It must be made again after a change of `words.txt` or of the script, and only then. Wanted result: `fig,pear` after the first build, `apple,fig,pear` after the check adds `apple` to `words.txt` and builds again.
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

  write("make_list.cmake", r"""
  file(STRINGS "${IN}" words)
  list(SORT words)
  list(JOIN words "," text)
  file(WRITE "${OUT}" "${text}")
  """)
  write("words.txt", "pear\nfig\n")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(gen LANGUAGES NONE)
  set(in "${CMAKE_CURRENT_SOURCE_DIR}/words.txt")
  set(tool "${CMAKE_CURRENT_SOURCE_DIR}/make_list.cmake")
  set(out "${CMAKE_CURRENT_BINARY_DIR}/list.txt")
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("cmake --build build")
  show("build/list.txt")
  write("words.txt", "pear\nfig\napple\n")
  run("cmake --build build")
  show("build/list.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  fig,pear
  apple,fig,pear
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

  write("make_list.cmake", r"""
  file(STRINGS "${IN}" words)
  list(SORT words)
  list(JOIN words "," text)
  file(WRITE "${OUT}" "${text}")
  """)
  write("words.txt", "pear\nfig\n")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(gen LANGUAGES NONE)
  set(in "${CMAKE_CURRENT_SOURCE_DIR}/words.txt")
  set(tool "${CMAKE_CURRENT_SOURCE_DIR}/make_list.cmake")
  set(out "${CMAKE_CURRENT_BINARY_DIR}/list.txt")
  # --- your CMake code ---
  add_custom_command(OUTPUT "${out}"
    COMMAND ${CMAKE_COMMAND} "-DIN=${in}" "-DOUT=${out}" -P "${tool}"
    DEPENDS "${in}" "${tool}"
    VERBATIM)
  add_custom_target(word_list ALL DEPENDS "${out}")
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("cmake --build build")
  show("build/list.txt")
  write("words.txt", "pear\nfig\napple\n")
  run("cmake --build build")
  show("build/list.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: Two parts. `add_custom_command(OUTPUT "${out}" COMMAND ${CMAKE_COMMAND} "-DIN=${in}" "-DOUT=${out}" -P "${tool}" DEPENDS "${in}" "${tool}" VERBATIM)` is the rule: it runs when `list.txt` is missing or older than the data or the script. `add_custom_target(word_list ALL DEPENDS "${out}")` gives the rule a user in the same directory and puts it into the default build; without such a user the rule never runs [S015][S025]. The `-D` options must come before `-P` [S004].
- hint: The rule alone is not enough. Which target, part of every build, could ask for `list.txt`?
- grading: 1 = custom command with OUTPUT, a `cmake -P` command with both `-D` values, DEPENDS on the data file **and** the script, plus a custom target with `ALL` that DEPENDS on the output. 0.5 = right output, but the script is missing in DEPENDS, or the work is done in `add_custom_target(… ALL COMMAND …)` alone (runs every time), or in `execute_process` (runs at configure time). 0 = no rule that runs at build time.

### L05-Q5
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: With MSVC, a program links against a DLL. Which file does the **linker** need for that?
- options: A) The `.dll` file itself B) The import library (`.lib`) of the DLL C) The `.pdb` file of the DLL D) A `.def` file of the program
- answer: B
- hint: One file is for linking, another one for starting.
- grading: 1 = B: the import library tells the linker what the DLL exports; it exists only if the DLL exports at least one symbol [S013][S009]. A is needed when the program starts, not when it links. C holds debug information. D, if used at all, belongs to the DLL and lists its exports. 0 = any other option.

### L05-Q6
- subtopic: ST13
- type: explain
- difficulty: 2
- question: A program and the DLL it uses are built in two different directories of one CMake project. The program links without an error, but when you start it from PowerShell it ends at once, prints nothing, and the exit code is 0xC0000135 (-1073741515). What is wrong? Give two ways to repair it in CMake.
- answer: The DLL is not found at start. Linking used only the import library; Windows looks for the `.dll` in the folder of the `.exe`, the system folders, the current folder and PATH, and the build tree puts the DLL in another folder [S013]. Repair 1: set `CMAKE_RUNTIME_OUTPUT_DIRECTORY` at the top, before the targets, to one folder of the build tree, so that all programs and DLLs land there [S010][S013]. Repair 2: a POST_BUILD custom command on the program that copies `$<TARGET_RUNTIME_DLLS:app>` to `$<TARGET_FILE_DIR:app>` with `COMMAND_EXPAND_LISTS` [S012][S013]. (Adding the DLL folder to PATH works for a test run, but it is not a repair in CMake.)
- hint: The linker was satisfied. What does Windows need when the program starts, and where does it look?
- grading: 1 = DLL not found at run time, with two CMake repairs (common runtime output directory; copy of the runtime DLLs after the build, or an equivalent copy). 0.5 = right cause with one repair, or two repairs without the cause. 0 = a link or export problem, or "build in Release".

### L05-Q7
- subtopic: ST13
- type: short
- difficulty: 2
- question: Write the generator expression that gives the list of all DLLs that the target `app` needs at run time.
- answer: `$<TARGET_RUNTIME_DLLS:app>`: the DLLs of all SHARED targets that `app` depends on, also indirectly; it is empty on platforms without DLLs [S012][S013].
- accept: $<TARGET_RUNTIME_DLLS:app> | TARGET_RUNTIME_DLLS | $<TARGET_RUNTIME_DLLS: app> | TARGET_RUNTIME_DLLS:app
- hint: It starts with `$<TARGET_` and names what the program needs while it runs.
- grading: 1 = `$<TARGET_RUNTIME_DLLS:app>` (the name alone is accepted). 0.5 = `$<TARGET_RUNTIME_DLL_DIRS:app>` (folders, not files). 0 = `$<TARGET_FILE:app>` or any other expression.
