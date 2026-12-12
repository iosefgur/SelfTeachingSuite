---
id: L03
title: "Targets, usage requirements and project structure"
subtopics: [ST07, ST08, ST09]
minutes: 60
prerequisites: [L01, L02]
---
## Objectives
By the end you can:
- **choose** a library type: STATIC, SHARED, MODULE, OBJECT or INTERFACE, and say when an ALIAS or IMPORTED target appears;
- **place** each setting of a library as PRIVATE, PUBLIC or INTERFACE;
- **predict** the compile line that a consumer of a library gets;
- **split** a project into directories, with each directory describing its own target.

Today is the most important day of the course: the rest of the course builds on usage requirements.

## Theory

### 1. Targets (8 min)
A **target** is an object with properties. `add_library` and `add_executable` are its constructors, the properties are
its data, and the `target_*` commands are its methods [S027]. C analogy: a struct plus the functions that work on it.
Think about one target at a time; CMake works out what passes from one target to the next [S027].

`add_library` makes one of these types [S009]:

| Type | What is built | Use it for |
|---|---|---|
| `STATIC` | an archive (`.lib`) | code that goes into the program at link time |
| `SHARED` | a DLL (with an import library on Windows) | code shared at run time (lesson 5) |
| `MODULE` | a plugin that is loaded at run time | plugins; it **cannot** be named in `target_link_libraries` |
| `OBJECT` | object files only, no archive | objects that go straight into the targets that use them |
| `INTERFACE` | nothing | header-only libraries, bundles of settings |

Without a type, `add_library(x x.cpp)` makes a STATIC library, or a SHARED one when the cache entry
`BUILD_SHARED_LIBS` is ON [S009].

Two more kinds do not build anything themselves [S009]:
- **ALIAS** — a read-only second name: `add_library(Img::img ALIAS img)`. In CMake 4.4 the `target_*` commands
  refuse an alias name, so configure the real name [S025][S010].
- **IMPORTED** — a target for something built elsewhere, without build rules. `find_package` creates them (lesson 7).

Why the `::`? `target_link_libraries` accepts target names, but also plain names, which go to the linker as
`-lname` or `name.lib` [S009][S028]. A name **with** `::` must be a target, so a typo stops CMake at configure time
[S009][S028]. A typo without `::` is passed on in silence; measured on CMake 4.4.4, it showed up only as `-ltypo` on the
link line, so the error came from the linker.

▶ Check question L03-Q1.

### 2. Usage requirements (12 min)
This is the core of the course. Every `target_*` command wants a keyword before its items [S010]:

| Keyword | Used for the target itself | Given to the consumers |
|---|---|---|
| `PRIVATE` | yes | no |
| `PUBLIC` | yes | yes |
| `INTERFACE` | no | yes |

Behind the table: PRIVATE and PUBLIC fill the target's own property, for example `COMPILE_DEFINITIONS`; PUBLIC and
INTERFACE fill its twin `INTERFACE_COMPILE_DEFINITIONS`, which the consumers read [S010][S009]. A **usage requirement** is
such an `INTERFACE_*` entry: something a consumer must have to use the target [S009]. The same rule holds for include
directories, definitions, compile options, compile features and link libraries [S009][S010].

C analogy: PUBLIC is what you would write into the header file, PRIVATE is a `static` in the .c file.

Rule of thumb [S009]:
- it appears in my **public header** → `PUBLIC`;
- it is used only in my **.cpp** files → `PRIVATE`;
- it is needed only by the headers of a library **without sources** → `INTERFACE`. An INTERFACE library accepts no
  other keyword [S025].

Usage requirements travel along links. If `a` links `b` PUBLIC or INTERFACE, the consumers of `a` also get `b`'s
usage requirements; a PRIVATE link stops them [S009]. You declare each target once, and CMake computes every compile line.
Programs P1 and P2 below show it.

One exception concerns the **linker**. A static library is an archive; it does not contain the libraries it uses. So
CMake passes the dependencies of a static library on to the link line of its consumers, even over a PRIVATE link
[S009]. Include directories and definitions do not follow that way; only the library files do.

Always write a keyword. `target_link_libraries(a b)` without one makes the link transitive, and mixing both forms on one
target gives confusing results [S009][S028][S026].

▶ Check question L03-Q4.

### 3. Project structure (9 min)
`add_subdirectory(audio)` runs `audio/CMakeLists.txt` **at once**, and the build tree gets a matching folder [S011]. The
child starts with a **copy** of the parent's variables; its own `set()` calls do not come back to the parent
(only `PARENT_SCOPE` writes one level up) [S001][S025]. Targets are different: they are global, so a target made in a
child can be linked anywhere in the project [S025].

Relative paths are read from the directory of the file that contains them: in `target_include_directories` [S010] and
in `target_sources` [S011]. So each child file describes its own target with short paths:

```cmake
# audio/CMakeLists.txt
add_library(audio STATIC mixer.cpp)
target_include_directories(audio PUBLIC include)    # means audio/include
```

A common layout is a **convention**, not a rule of CMake [S026][S030]:

```text
CMakeLists.txt         top file: version line, project(), add_subdirectory() calls
include/<name>/        public headers
src/                   sources and private headers
apps/                  programs
tests/                 tests
```

Pitchfork, a published layout, uses `examples/` and has no `apps/` [S030]; choose one layout and keep it.

**List the sources by name.** `file(GLOB)` is evaluated when CMake runs. A new file changes no CMakeLists.txt, so the
build does not run CMake again and does not know the file [S028][S027]. `CONFIGURE_DEPENDS` makes every build check the
glob, but the manual still advises against GLOB: it may not work with every generator, and the check costs time in each
build [S028].

**Third-party code in your tree:** `add_subdirectory(extern/zip EXCLUDE_FROM_ALL SYSTEM)`. `EXCLUDE_FROM_ALL` keeps its
targets out of the default build; `SYSTEM` makes its headers system headers, so your strict warnings stay quiet about
them [S011].

▶ Check question L03-Q7.

## Worked examples

The exercises of this lesson use a **pretend compiler**, a trick of this course: CMake writes the real compile
lines, but nothing is compiled. `flags()` prints the `-D` and `-I` options that each source file would get. Scroll past
the harness to the project.

### P1. One definition in each keyword
Library `alpha` has three definitions, one per keyword. The program `probe` links it.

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
project(scope_demo LANGUAGES CXX)
add_library(alpha STATIC alpha.cpp)
target_compile_definitions(alpha
  PRIVATE   A_PRIVATE
  PUBLIC    A_PUBLIC
  INTERFACE A_INTERFACE)
add_executable(probe probe.cpp)
target_link_libraries(probe PRIVATE alpha)
""")
write("alpha.cpp", "")
write("probe.cpp", "")
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Output:
```text
alpha.cpp: -DA_PRIVATE -DA_PUBLIC
probe.cpp: -DA_INTERFACE -DA_PUBLIC
```
The table of section 2, line by line: the library gets PRIVATE and PUBLIC, the consumer gets PUBLIC and INTERFACE.

### P2. A PRIVATE link stops the headers
`filters` uses `pixels`. The same project is configured twice: once with a PRIVATE link, once with a PUBLIC link (the
keyword comes in through `-DFILTERS_LINK=…`). Watch the line of `main.cpp`.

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
project(photo LANGUAGES CXX)
add_library(pixels STATIC pixels/pixels.cpp)
target_include_directories(pixels PUBLIC pixels/include)
add_library(filters STATIC filters/filters.cpp)
target_include_directories(filters PUBLIC filters/include)
target_link_libraries(filters ${FILTERS_LINK} pixels)
add_executable(editor main.cpp)
target_link_libraries(editor PRIVATE filters)
""")
for name in ("pixels/pixels.cpp", "filters/filters.cpp", "main.cpp"):
    write(name, "")
pretend("GNU")
for keyword in ("PRIVATE", "PUBLIC"):
    print(f"filters links pixels {keyword}:")
    run(f"cmake -S . -B {keyword} -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON -DFILTERS_LINK={keyword}")
    flags(keyword)
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Output:
```text
filters links pixels PRIVATE:
pixels.cpp: -Ipixels/include
filters.cpp: -Ifilters/include -Ipixels/include
main.cpp: -Ifilters/include
filters links pixels PUBLIC:
pixels.cpp: -Ipixels/include
filters.cpp: -Ifilters/include -Ipixels/include
main.cpp: -Ifilters/include -Ipixels/include
```
`filters.cpp` gets `pixels/include` in both cases. `main.cpp` gets it only with PUBLIC. If a header of `filters`
includes a header of `pixels`, only PUBLIC is right.

### Placing five settings of an image library
The static library `thumb` makes thumbnails. Its facts:

| Fact | Where it is used | Line |
|---|---|---|
| its public header `thumb.hpp` takes a `std::span` | public header | `target_compile_features(thumb PUBLIC cxx_std_20)` [S010] |
| `thumb.cpp` decodes JPEG files with the target `jpegdec` | .cpp only | `target_link_libraries(thumb PRIVATE jpegdec)` |
| a tuning value `THUMB_TILE=64` | .cpp only | `target_compile_definitions(thumb PRIVATE THUMB_TILE=64)` |
| `thumb.hpp` includes a header of the header-only library `vecmath` | public header | `target_link_libraries(thumb PUBLIC vecmath)` |
| MSVC warning level `/W4` for its own code | its own build | `target_compile_options(thumb PRIVATE /W4)` |

Every placement follows the rule of thumb [S009]. Two notes. The consumers of `thumb` include `thumb.hpp`, so they need
C++20 and `vecmath` as well; that is why both are PUBLIC. A warning level is a wish of the library's authors, not a need
of its users, so it stays PRIVATE [S027]; lesson 4 makes the line work with every compiler.

## Common misconceptions
- **"The keywords only concern linking."** They control include directories, definitions, options and features in the
  same way [S009].
- **"PUBLIC is the safe default."** PUBLIC hands your internal choices to every consumer, who then depends on them. Keep
  internal things PRIVATE [S027].
- **"The include directory belongs in the application."** Then every consumer must know a path inside your library, and
  breaks when it moves. The library states it as PUBLIC once [S009][S025].
- **"A child directory can change a variable of its parent."** It changes its own copy [S001][S025].
- **"GLOB saves work for free."** New files go unnoticed until CMake runs again [S028].

## Summary
- A target is an object; the `target_*` commands set its properties [S027].
- STATIC, SHARED, MODULE, OBJECT and INTERFACE differ in what is built; a `::` name protects you from typos [S009].
- PRIVATE = me, INTERFACE = my consumers, PUBLIC = both; the rule of thumb follows your headers [S009][S010].
- Usage requirements travel along PUBLIC and INTERFACE links; static libraries still reach the linker [S009].
- One CMakeLists.txt per directory, sources listed by name, no global settings [S011][S028].

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder. Today logstat becomes a library with a program, in the layout of section 3. If you skipped the
earlier labs, first copy `sample.log` and `cmake/summary.cmake` from the labs of lessons 1 and 2.

Delete `main.cpp`: its code moves to `src/` and `apps/`. Then write these files.

`include/logstat/logstat.hpp` (lab file, C++; it builds only inside the lab project, not with the Run button)
```text
#pragma once
#include <string>

namespace logstat {
int count(const std::string& file, const std::string& word);
}
```

`src/logstat.cpp` (lab file, C++; it builds only inside the lab project, not with the Run button)
```text
#include "logstat/logstat.hpp"
#include <fstream>

namespace logstat {
int count(const std::string& file, const std::string& word) {
    std::ifstream in(file);
    std::string line;
    int hits = 0;
    while (std::getline(in, line))
        if (line.find(word) != std::string::npos) ++hits;
    return hits;
}
}
```

`src/CMakeLists.txt`
```cmake
add_library(logstat logstat.cpp)
add_library(logstat::logstat ALIAS logstat)
target_include_directories(logstat PUBLIC "${PROJECT_SOURCE_DIR}/include")
target_compile_features(logstat PUBLIC cxx_std_20)
```

`apps/main.cpp` (lab file, C++; it builds only inside the lab project, not with the Run button)
```text
#include "logstat/logstat.hpp"
#include <iostream>

int main(int argc, char** argv) {
    if (argc < 2) { std::cerr << "usage: logstat_cli FILE\n"; return 2; }
    const int hits = logstat::count(argv[1], LOGSTAT_KEYWORD);
    std::cout << LOGSTAT_KEYWORD << ": " << hits << "\n";
}
```

`apps/CMakeLists.txt`
```cmake
add_executable(logstat_cli main.cpp)
target_compile_definitions(logstat_cli PRIVATE LOGSTAT_KEYWORD="${LOGSTAT_KEYWORD}")
target_link_libraries(logstat_cli PRIVATE logstat::logstat)
```

`CMakeLists.txt`
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat VERSION 0.1.0 LANGUAGES CXX)

set(LOGSTAT_KEYWORD "ERROR" CACHE STRING "Word that logstat_cli counts")
include(cmake/summary.cmake)
logstat_summary("logstat settings" LOGSTAT_KEYWORD CMAKE_BUILD_TYPE)

add_subdirectory(src)
add_subdirectory(apps)
```

Commands (Developer PowerShell for VS). The fourth line turns the PUBLIC include directory into a PRIVATE one, the sixth
line turns it back.
```powershell
cmake -S . -B build -G Ninja
cmake --build build
.\build\apps\logstat_cli.exe sample.log
(Get-Content src\CMakeLists.txt) -replace 'PUBLIC "', 'PRIVATE "' | Set-Content src\CMakeLists.txt
cmake --build build
(Get-Content src\CMakeLists.txt) -replace 'PRIVATE "', 'PUBLIC "' | Set-Content src\CMakeLists.txt
cmake --build build
```

What to look at:
- The program now lies in `build\apps`, the folder that matches `apps/`. It prints `ERROR: 2`. A first build may take
  10–60 s.
- With PRIVATE, the build runs CMake again by itself and then stops in `apps\main.cpp` with error C1083: it cannot open
  `logstat/logstat.hpp`. `logstat.cpp` itself still compiles. That is section 2 in a real build.
- With PUBLIC back, everything builds again.

## Check questions

### L03-Q1
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: You write a library that consists only of header files. Which type do you give it in `add_library`?
- options: A) STATIC B) OBJECT C) INTERFACE D) MODULE
- answer: C
- hint: Nothing has to be compiled for this library. Which type builds nothing?
- grading: 1 = C: an INTERFACE library builds nothing and carries only usage requirements, such as the include directory [S009]. A and B compile sources, D is a run-time plugin. 0 = any other option.

### L03-Q2
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: python
- question: Three targets are given: the static libraries `core` (`core/core.cpp`) and `net` (`net/net.cpp`), and the program `chat` (`main.cpp`). The public headers of `core` lie in `core/include`, those of `net` in `net/include`. The public header of `net` includes a header of `core`; `main.cpp` includes the header of `net`. Write the include directories, the definition `NET_TRACE` (wanted only in `net`'s own files) and the links, so that each file gets exactly these options: `core.cpp` gets `-Icore/include`; `net.cpp` gets `-DNET_TRACE -Inet/include -Icore/include`; `main.cpp` gets `-Inet/include -Icore/include`. Use only `target_*` commands. Edit only the block marked `your CMake code`, below the harness.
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
  project(chat LANGUAGES CXX)
  add_library(core STATIC core/core.cpp)
  add_library(net STATIC net/net.cpp)
  add_executable(chat main.cpp)
  # --- your CMake code ---

  """)
  for name in ("core/core.cpp", "net/net.cpp", "main.cpp"):
      write(name, "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  core.cpp: -Icore/include
  net.cpp: -DNET_TRACE -Inet/include -Icore/include
  main.cpp: -Inet/include -Icore/include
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
  project(chat LANGUAGES CXX)
  add_library(core STATIC core/core.cpp)
  add_library(net STATIC net/net.cpp)
  add_executable(chat main.cpp)
  # --- your CMake code ---
  target_include_directories(core PUBLIC core/include)
  target_include_directories(net PUBLIC net/include)
  target_compile_definitions(net PRIVATE NET_TRACE)
  target_link_libraries(net PUBLIC core)
  target_link_libraries(chat PRIVATE net)
  """)
  for name in ("core/core.cpp", "net/net.cpp", "main.cpp"):
      write(name, "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: Each library states its own include directory as PUBLIC, because its headers are used by others. `NET_TRACE` is PRIVATE to `net`. `net` links `core` PUBLIC, because `net`'s public header includes `core`'s header, so `chat` must see both directories; `chat` links `net` PRIVATE, because nobody consumes a program [S009][S010].
- hint: Ask for each item: does it appear in a public header? For the link from `net` to `core`, remember what `main.cpp` includes indirectly.
- grading: 1 = output matches with target commands: PUBLIC include directories, PRIVATE definition, `net` → `core` PUBLIC, `chat` → `net` with a keyword. 0.5 = output matches only through extra or global lines (for example `include_directories`, or `chat` linking `core` by itself instead of a PUBLIC link), or one item wrong. 0 = more than one item wrong, or no keywords.

### L03-Q3
- subtopic: ST07
- type: short
- difficulty: 1
- question: A project contains `add_library(core core.cpp)` and sets nothing else. Which library type is built? Answer with one word.
- answer: STATIC
- accept: STATIC | static library | a static library | static lib
- hint: The type depends on one cache entry, which nobody set here.
- grading: 1 = STATIC: without a type, `add_library` builds a static library unless `BUILD_SHARED_LIBS` is ON [S009]. 0 = SHARED, OBJECT or any other type.

### L03-Q4
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: The public header `net.hpp` of library `net` includes `core.hpp` of library `core`. How should `net` link `core`?
- options: A) PRIVATE B) PUBLIC C) INTERFACE D) It needs no link; add `core`'s include directory to `net` instead
- answer: B
- hint: Who else reads `net.hpp`, apart from `net`'s own files?
- grading: 1 = B: `net` itself uses `core`, and so does every consumer that includes `net.hpp`; something in a public header is PUBLIC [S009]. A would hide `core`'s headers from the consumers; C would not let `net` use `core` itself; D hides the dependency and loses the link. 0 = any other option.

### L03-Q5
- subtopic: ST08
- type: explain
- difficulty: 2
- question: A library compiles without errors, but the application that uses it stops with `Cannot open include file: 'lib.h'`. What is the likely mistake in the library's CMakeLists.txt? A colleague wants to add the include directory to the application instead. Why is that the worse repair?
- answer: The library states its include directory as PRIVATE (for example `target_include_directories(lib PRIVATE inc)`): its own files find `lib.h`, its consumers do not [S009][S025]. The repair is PUBLIC (or INTERFACE for headers only the consumers need). Adding the path to the application puts knowledge of the library's insides into every consumer: each one has to repeat it, and all of them break when the library moves its headers. With PUBLIC the library says it once, and every consumer gets it through the link [S009][S027].
- hint: The library itself finds the header. Which keyword gives a directory to the library but not to its users?
- grading: 1 = PRIVATE include directory named as cause, PUBLIC as repair, and the reason that every consumer would have to know and repeat the path. 0.5 = right cause and repair without a reason, or only the reason. 0 = blames the compiler, the order of links or a missing file.

### L03-Q6
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: python
- question: The program `viewer` (`viewer.cpp`) is given. Make a static library `shapes` from `shapes.cpp`, give it the second name `Shapes::shapes`, and let `viewer` link the library through that second name. The check prints the type behind `Shapes::shapes`, its real name and what `viewer` links; wanted: `STATIC_LIBRARY`, `shapes`, `Shapes::shapes`.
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
  project(paint LANGUAGES CXX)
  add_executable(viewer viewer.cpp)
  # --- your CMake code ---

  # --- check (do not change) ---
  get_target_property(type Shapes::shapes TYPE)
  get_target_property(real Shapes::shapes ALIASED_TARGET)
  get_target_property(links viewer LINK_LIBRARIES)
  message(STATUS "type: ${type}")
  message(STATUS "real name: ${real}")
  message(STATUS "viewer links: ${links}")
  """)
  write("shapes.cpp", "")
  write("viewer.cpp", "")
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- type: STATIC_LIBRARY
  -- real name: shapes
  -- viewer links: Shapes::shapes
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
  project(paint LANGUAGES CXX)
  add_executable(viewer viewer.cpp)
  # --- your CMake code ---
  add_library(shapes STATIC shapes.cpp)
  add_library(Shapes::shapes ALIAS shapes)
  target_link_libraries(viewer PRIVATE Shapes::shapes)
  # --- check (do not change) ---
  get_target_property(type Shapes::shapes TYPE)
  get_target_property(real Shapes::shapes ALIASED_TARGET)
  get_target_property(links viewer LINK_LIBRARIES)
  message(STATUS "type: ${type}")
  message(STATUS "real name: ${real}")
  message(STATUS "viewer links: ${links}")
  """)
  write("shapes.cpp", "")
  write("viewer.cpp", "")
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `add_library(shapes STATIC shapes.cpp)`, then `add_library(Shapes::shapes ALIAS shapes)`, then `target_link_libraries(viewer PRIVATE Shapes::shapes)`. The alias is a read-only second name; linking it gives the same result as linking `shapes`, but a misspelled `::` name would stop CMake at once [S009].
- hint: The second name is made with `add_library` too, with the keyword `ALIAS`.
- grading: 1 = output matches, ALIAS used, link with a keyword. 0.5 = output matches, but the link has no keyword, or `shapes` is a second real library. 0 = no alias.

### L03-Q7
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: A target made in a subdirectory can be linked in the parent's CMakeLists.txt.
- answer: True
- hint: Variables of a child stay in the child. Are targets variables?
- grading: 1 = True: targets are global to the project; only variables are copied per directory [S025]. 0 = False.

### L03-Q8
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: Your project collects its sources with `file(GLOB …)`. You add `parser.cpp` and push. A colleague pulls and runs `cmake --build build` in his existing build tree: unresolved symbols from the linker. Why?
- options: A) Ninja ignores new source files until the build tree is deleted B) GLOB finds only header files unless you add a pattern for .cpp C) The glob ran when CMake last ran; no CMakeLists.txt changed, so CMake did not run again and the build does not know `parser.cpp` D) The cache keeps the old list of files and forbids new ones until you delete CMakeCache.txt by hand
- answer: C
- hint: When is a `file(GLOB)` evaluated: by the build tool, or by CMake?
- grading: 1 = C: the glob is expanded when CMake runs; adding a file changes no CMakeLists.txt, so the build does not re-run CMake [S028][S027]. A, B and D describe rules that do not exist. 0 = any other option.
