---
id: L01
title: "What cmake really does: configure, generate, build"
subtopics: [ST01, ST02, ST03]
minutes: 60
prerequisites: []
---
## Objectives
By the end you can:
- **separate** the configure, generate and build steps, and say which command runs which;
- **find** a setting or a real compiler command line in the build tree;
- **choose** a generator, a configuration and the right terminal on Windows;
- **write** the first line of a project and **explain** each of its two numbers.

## Theory

### 1. Three steps, two trees (9 min)
CMake is a **build-system generator**, not a build system [S027]. It never calls the compiler itself. It writes files for a
native tool (Ninja, MSBuild, Make), and that tool calls the compiler [S004][S027].

Two commands do all the work [S004]:

| Command | Steps | Writes |
|---|---|---|
| `cmake -S . -B build` | **configure step** (runs your CMakeLists.txt), then **generate step** (writes the native files) | `build/CMakeCache.txt`, `build.ninja` or `.sln`/`.vcxproj` files |
| `cmake --build build` | **build step**: calls the native tool in `build` | object files, libraries, programs |

`-S` names the **source tree** (where CMakeLists.txt lives), `-B` the **build tree** [S004]. Keep them apart ("out of
source"). Then the build tree holds nothing you must keep: everything in it can be made again from the source tree and
your configure options [S004][S026].

You do not have to configure again after editing CMakeLists.txt. The build step notices the change and re-runs CMake by
itself (measured on CMake 4.4.4 with Ninja) [S025].

How to look inside, when something is unclear:
- `cmake --build build -v` prints the real compiler and linker command lines [S004][S025].
- `cmake -N -LA -B build` lists the cache entries without configuring again [S004].
- `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON` writes `compile_commands.json`, one entry per source file with its full command.
  Only the Ninja and Makefile generators write it; Visual Studio generators do not [S008][S031].
- `cmake -S . -B build --trace-expand` prints every CMake command as it runs, with variables already replaced [S004][S008].

▶ Check: L01-Q1, L01-Q2, L01-Q3

### 2. Generators and configurations (10 min)
The **generator** decides which native files are written. It is chosen with `-G` at the first configure [S004][S005].
A **configuration** is a build variant such as Debug or Release [S005]. The important split is single-config against
multi-config:

| Generator | Kind | Configuration chosen | How | Terminal on Windows | `compile_commands.json` |
|---|---|---|---|---|---|
| `Ninja` | single-config | at configure time | `-DCMAKE_BUILD_TYPE=Release` | Developer PowerShell for VS | yes |
| `Ninja Multi-Config` | multi-config | at build time | `cmake --build build --config Release` | Developer PowerShell for VS | yes |
| `Visual Studio 18 2026` | multi-config | at build time | `cmake --build build --config Release` | any terminal | no |

Sources: [S004][S005][S031].

The rule to remember: a single-config generator uses `CMAKE_BUILD_TYPE` and ignores `--config`; a multi-config
generator uses `--config` and ignores `CMAKE_BUILD_TYPE`. Neither complains [S004][S005]. Ninja Multi-Config without
`--config` builds Debug, the first entry of its list `Debug;Release;RelWithDebInfo` [S031].

What if you give no build type to Ninja? With MSVC you get Debug, because a platform file of CMake for MSVC sets it.
With GCC or Clang on Linux the build type stays empty, so no optimisation flags are added [S025][S005]. This is a
property of the compiler set-up, not of the CMake version [S005].

The generator and the platform are fixed for a build tree. CMake stores them in the cache and refuses another generator
in the same folder. Use another folder, or `--fresh`, which throws the old cache away [S004][S005].

**The terminal.** Visual Studio generators find the compiler on their own, so any terminal works. Ninja calls `cl.exe`
directly and needs the MSVC environment variables (PATH, INCLUDE, LIB, …) that the **Developer PowerShell for VS** or
`vcvarsall.bat` sets up [S031][S005]. In a plain terminal on this course's PC, `-G Ninja` stops at once: neither `ninja`
nor `cl` is found (measured on CMake 4.4.4).

To check in CMake code whether the generator is multi-config, read the global property
`GENERATOR_IS_MULTI_CONFIG` [S005]. The program below configures one project twice and prints it.

▶ Check: L01-Q4, L01-Q5, L01-Q6

### 3. Version and policies (8 min)
The first command of the top CMakeLists.txt is `cmake_minimum_required`, before `project()` [S006]. Every project of this
course starts like this:

```cmake
cmake_minimum_required(VERSION 3.25...4.4)
```

The two numbers mean different things [S006]:
- **3.25, the minimum.** An older CMake stops with an error. We take 3.25 because it is the first version with `block()`,
  `return(PROPAGATE)` and presets schema 6 with workflow presets [S006][S007], and because Debian 12 ships it [S026].
- **4.4, the policy maximum.** All policies known up to 4.4 get their NEW behaviour. It does **not** forbid newer
  versions: CMake 4.5 still runs the project. It says which version you tested with [S006].

A **policy** is a switch with an OLD and a NEW behaviour, named `CMP` plus a number. It exists for a transition: old
projects keep working while new ones get the fixed behaviour. It is not a feature switch, and OLD is deprecated from the
day the policy appears [S006].

Transitions end. CMake 4.0 removed the OLD behaviour of the policies CMP0000 to CMP0065 [S032]. Therefore a minimum below
3.5 is now an error, and one below 3.10 gives a deprecation warning [S006][S025]. A foreign project that you cannot edit can
still be configured with `-DCMAKE_POLICY_VERSION_MINIMUM=3.5` (new in 4.0) [S006]. In your own projects, raise the version
instead.

▶ Check: L01-Q7, L01-Q8

## Worked examples

### P1: one project, two generators
The first 35 to 60 lines of every program in this course are the harness. Scroll to the part after it. This program
configures a tiny project twice, into two build trees, and prints what each generator reports. It runs in the app; you do
not need a special terminal (the harness finds the Ninja that comes with Visual Studio).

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
project(gauge LANGUAGES NONE)
get_property(multi GLOBAL PROPERTY GENERATOR_IS_MULTI_CONFIG)
message(STATUS "${CMAKE_GENERATOR}: multi-config = ${multi}")
message(STATUS "  CMAKE_BUILD_TYPE = [${CMAKE_BUILD_TYPE}]")
message(STATUS "  CMAKE_CONFIGURATION_TYPES = [${CMAKE_CONFIGURATION_TYPES}]")
""")
run(r"""
cmake -S . -B out-single -G Ninja
cmake -S . -B out-multi -G "Ninja Multi-Config"
""")
print("build trees:", *[n for n in sorted(os.listdir()) if os.path.isdir(n)])
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Read the output: Ninja is single-config (0), Ninja Multi-Config is multi-config (1) and lists three configurations [S031].
`CMAKE_BUILD_TYPE` is empty in both: the project uses `LANGUAGES NONE`, so the MSVC platform file that would set Debug is
never loaded (measured on CMake 4.4.4). Two generators need two build trees [S005].

### P2: what the compiler would see
This program uses a trick of this course: a *pretend compiler*. CMake configures a C++ project and writes
`compile_commands.json`, but nothing is compiled [S031]. `flags()` prints the `-D`, `-I` and `-W` options per source file.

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
target_compile_definitions(tuner PRIVATE BAND=FM STEREO)
""")
write("tuner.cpp", "")
pretend("MSVC")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

You see `tuner.cpp: -DBAND=FM -DSTEREO`. This is exactly what `cl.exe` would get. Try it: add a third definition and run
again.

### P3: reading a transcript
A shortened transcript of `cmake -S . -B build -G Ninja` and `cmake --build build` in the Developer PowerShell (paths and
times left out; your text differs in details):

```text
-- The CXX compiler identification is MSVC 19.51...      (1)
-- Detecting CXX compiler ABI info - done                  (1)
-- Configuring done                                        (2)
-- Generating done                                         (3)
-- Build files have been written to: .../build             (3)
[1/2] Building CXX object CMakeFiles/app.dir/main.cpp.obj   (4)
[2/2] Linking CXX executable app.exe                        (4)
```

1. Configure step, first run only: CMake looks at the compiler once and stores the result in the cache [S004][S025].
2. Configure step ends: every CMakeLists.txt has run, and every `message()` has been printed [S004].
3. Generate step: `build.ninja` is written [S004].
4. Build step: these lines come from Ninja, not from CMake. Ninja calls `cl.exe` and the linker [S004][S027].

If a line `-- Configuring done` appears in the middle of a build, CMake was re-run by the build because a CMakeLists.txt
changed [S025].

## Common misconceptions
- **"cmake compiles my code."** No: the configure and generate steps only write files. Ninja or MSBuild runs the
  compiler [S027][S004].
- **"`-DCMAKE_BUILD_TYPE=Release` gives a Release build with Visual Studio."** The variable is silently ignored by
  multi-config generators; use `--config Release` when building [S005].
- **"`3.25...4.4` forbids CMake 4.5."** The upper number only sets the policies; newer CMake runs the project [S006].
- **"After changing CMakeLists.txt I need a new build folder."** The build re-runs CMake by itself; a new folder is needed
  only for another generator or platform [S025][S004].
- **"A plain terminal is enough for Ninja."** Ninja needs the MSVC environment from the developer prompt; only the Visual
  Studio generator works everywhere [S031].

## Summary
- `cmake -S . -B build` configures and generates; `cmake --build build` lets the native tool build [S004].
- The build tree can always be deleted and made again; the build re-runs CMake when a CMakeLists.txt changes [S004][S025].
- Single-config: `CMAKE_BUILD_TYPE` at configure time. Multi-config: `--config` at build time. The other one is ignored [S005].
- One generator per build tree; Ninja needs the Developer PowerShell, Visual Studio generators do not [S005][S031].
- `cmake_minimum_required(VERSION 3.25...4.4)` comes first: error below 3.25, policies NEW up to 4.4, newer CMake allowed [S006].

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
mkdir $HOME\cmake-lab\logstat
cd $HOME\cmake-lab\logstat
```

Use only this folder. Do not work under `%TEMP%`: MSBuild then prints warning MSB8029 for every project. The default
Developer PowerShell builds 32-bit (x86) programs [S031]; that is fine here, but do not mix its build trees with those of
an x64 prompt.

This lab starts **logstat**, a small project that grows over the whole course: a program that counts lines with a
keyword in a log file. Create three files in the folder (the C++ file is shown as plain text: you build it here, not with Try it).

`main.cpp`
```text
#include <fstream>
#include <iostream>
#include <string>

int main(int argc, char** argv) {
    if (argc < 2) { std::cerr << "usage: logstat_cli FILE\n"; return 2; }
    std::ifstream in(argv[1]);
    std::string line;
    int hits = 0;
    while (std::getline(in, line))
        if (line.find("ERROR") != std::string::npos) ++hits;
    std::cout << "ERROR: " << hits << "\n";
}
```

`sample.log`
```text
INFO start
ERROR disk full
WARN slow
ERROR timeout
```

`CMakeLists.txt`
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat VERSION 0.1.0 LANGUAGES CXX)
add_executable(logstat_cli main.cpp)
target_compile_features(logstat_cli PRIVATE cxx_std_20)
```

Build it twice, once with each kind of generator (Developer PowerShell for VS):
```powershell
cmake -S . -B build-ninja -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build-ninja
.\build-ninja\logstat_cli.exe sample.log
cmake -S . -B build-vs -G "Visual Studio 18 2026"
cmake --build build-vs --config Release
.\build-vs\Release\logstat_cli.exe sample.log
cmake --build build-ninja --clean-first -v
```

What to look at:
- Both programs print `ERROR: 2`. A first build may take 10–60 s, and the first start of a new program 10–20 s (virus
  scanner).
- The Ninja program lies directly in `build-ninja`; the Visual Studio one in `build-vs\Release`, one folder per
  configuration.
- The last command rebuilds everything and shows the complete `cl.exe` line. Find `/O2` (Release) and `-std:c++20`.
- Open `build-ninja\CMakeCache.txt` in an editor and find `CMAKE_BUILD_TYPE`.

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: You run `cmake -S . -B build` in a project folder. What is in `build` afterwards?
- options: A) The object files of all sources B) Files for a native build tool, such as `build.ninja`, and the cache `CMakeCache.txt` C) The finished executable D) A compiled form of CMakeLists.txt that the compiler reads
- answer: B
- hint: Which of the three steps does this command run, and which one does it leave out?
- grading: 1 = B: the command configures and generates; it writes the native build files and the cache, and compiles nothing [S004][S027]. 0 = any other option; A and C need the build step, and D does not exist.

### L01-Q2
- subtopic: ST01
- type: exercise
- difficulty: 1
- language: python
- question: The first 35 to 60 lines are the harness. Scroll to the marked block. The program writes a small project whose build prints `hello from the build`. In the block `your commands`, write the two commands that (1) configure the project with the generator Ninja into the build tree `build` and (2) build it. The source tree must stay clean: afterwards it may contain only `CMakeLists.txt` and the folder `build`. Wanted output: the line `hello from the build`, then `source tree: CMakeLists.txt build`.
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
  project(hello LANGUAGES NONE)
  add_custom_target(greet ALL COMMAND ${CMAKE_COMMAND} -E echo "hello from the build")
  """)
  # --- your commands, one per line ---
  run(r"""

  """)
  # --- check (do not change) ---
  print("source tree:", *sorted(os.listdir()))

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  hello from the build
  source tree: CMakeLists.txt build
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
  project(hello LANGUAGES NONE)
  add_custom_target(greet ALL COMMAND ${CMAKE_COMMAND} -E echo "hello from the build")
  """)
  # --- your commands, one per line ---
  run(r"""
  cmake -S . -B build -G Ninja
  cmake --build build
  """)
  # --- check (do not change) ---
  print("source tree:", *sorted(os.listdir()))

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `cmake -S . -B build -G Ninja` configures and generates into `build`; `cmake --build build` runs Ninja there [S004]. Because `-B build` names a separate build tree, nothing is written next to CMakeLists.txt.
- hint: One command with `-S`, `-B` and `-G`; one with `--build`.
- grading: 1 = both commands correct, generator Ninja, build tree `build`, output as wanted. 0.5 = builds, but in another folder name, without `-G Ninja`, or in the source tree (`cmake .`). 0 = no build.

### L01-Q3
- subtopic: ST01
- type: true-false
- difficulty: 2
- question: "You changed CMakeLists.txt. Before `cmake --build build` you must configure again by hand, or the change is ignored."
- answer: False
- hint: What does the build step check before it calls the compiler?
- grading: 1 = False: the generated build files know which CMakeLists.txt they came from, and the build re-runs CMake when one changed [S025]. 0 = True.

### L01-Q4
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: A build tree `build` was made with the generator "Visual Studio 18 2026". How do you get a Release build?
- options: A) Configure again with `-DCMAKE_BUILD_TYPE=Release`, then build B) `cmake --build build --target Release` C) `cmake --build build --config Release` D) A second build tree is required for Release
- answer: C
- hint: Is the Visual Studio generator single-config or multi-config, and when does a multi-config generator choose?
- grading: 1 = C: Visual Studio generators are multi-config; the configuration is chosen at build time with `--config` [S004][S005]. 0 = A (the variable is ignored by multi-config generators), B (`--target` names a target, not a configuration), D (one tree holds all configurations).

### L01-Q5
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: python
- question: The project prints `building <configuration>` when it is built. In the block `your commands`, configure the project **once** with the generator "Ninja Multi-Config" into `build`, then build the Debug and then the Release configuration in that same tree. Wanted output: `building Debug`, `building Release`, `build trees: build`.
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
  project(hello LANGUAGES NONE)
  add_custom_target(which ALL COMMAND ${CMAKE_COMMAND} -E echo "building $<CONFIG>")
  """)
  # --- your commands, one per line ---
  run(r"""

  """)
  # --- check (do not change) ---
  print("build trees:", *[n for n in sorted(os.listdir()) if os.path.isdir(n)])

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  building Debug
  building Release
  build trees: build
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
  project(hello LANGUAGES NONE)
  add_custom_target(which ALL COMMAND ${CMAKE_COMMAND} -E echo "building $<CONFIG>")
  """)
  # --- your commands, one per line ---
  run(r"""
  cmake -S . -B build -G "Ninja Multi-Config"
  cmake --build build --config Debug
  cmake --build build --config Release
  """)
  # --- check (do not change) ---
  print("build trees:", *[n for n in sorted(os.listdir()) if os.path.isdir(n)])

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `cmake -S . -B build -G "Ninja Multi-Config"`, then `cmake --build build --config Debug` and `cmake --build build --config Release`. A multi-config generator writes the rules for all configurations at once; `--config` picks one when building [S005][S031]. The generator name contains a space, so it needs double quotes.
- hint: Configure one time; choose the configuration in the build command.
- grading: 1 = one configure with Ninja Multi-Config, two builds with `--config Debug` and `--config Release`, one build tree. 0.5 = right output, but configured twice or with two trees; or the Debug build without `--config` (works, because Debug is the default, but is not explicit). 0 = `CMAKE_BUILD_TYPE` used to choose, or no Release build.

### L01-Q6
- subtopic: ST02
- type: explain
- difficulty: 2
- question: `cmake -S . -B build -G Ninja` works for a colleague, but fails for you in a plain PowerShell. With the generator "Visual Studio 18 2026" it works for both of you. Give the reason, and two ways out.
- answer: Ninja calls the compiler directly and needs the MSVC environment: `cl.exe` and `ninja` on PATH, and the INCLUDE and LIB variables. The developer prompt (or `vcvarsall.bat`) sets them up; a plain PowerShell does not. Your colleague works in a developer prompt. Visual Studio generators let MSBuild find the compiler on its own [S031][S005]. Ways out: open **Developer PowerShell for VS** (or run `vcvarsall.bat x64` first), or use the Visual Studio generator.
- hint: Which program finds the compiler with the Visual Studio generator, and which one with Ninja?
- grading: 1 = reason (missing compiler environment of the developer prompt: PATH/INCLUDE/LIB, or "Ninja and cl are not found") and two ways out. 0.5 = only the reason, or only the two ways without a reason. 0 = "Ninja is not installed" alone, or a wrong reason such as a cache problem.

### L01-Q7
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: What does `cmake_minimum_required(VERSION 3.25...4.4)` say?
- options: A) CMake older than 3.25 stops with an error; policies up to 4.4 get their NEW behaviour; newer CMake versions are allowed B) Only CMake versions from 3.25 to 4.4 may run the project C) CMake 4.4 is downloaded if it is missing D) CMake imitates version 4.4 in every detail, including its bugs
- answer: A
- hint: The two numbers do different jobs. Which one is a hard limit?
- grading: 1 = A [S006]. 0 = B (the upper number never forbids newer versions), C (CMake downloads nothing), D (only the policies are set, not every detail).

### L01-Q8
- subtopic: ST03
- type: short
- difficulty: 2
- question: A foreign project starts with `cmake_minimum_required(VERSION 3.1)`, and you cannot edit it. CMake 4 refuses it. Complete the option that lets CMake 4 configure it anyway: `cmake -S . -B build -D…` (write what comes after `-D`).
- answer: CMAKE_POLICY_VERSION_MINIMUM=3.5
- accept: CMAKE_POLICY_VERSION_MINIMUM=3.5 | -DCMAKE_POLICY_VERSION_MINIMUM=3.5 | CMAKE_POLICY_VERSION_MINIMUM=3.10 | -DCMAKE_POLICY_VERSION_MINIMUM=3.10 | CMAKE_POLICY_VERSION_MINIMUM=3.25 | -DCMAKE_POLICY_VERSION_MINIMUM=3.25
- hint: The variable is new in 4.0 and raises the policy version of a project that asks for too little.
- grading: 1 = `CMAKE_POLICY_VERSION_MINIMUM` with a value of 3.5 or higher [S006]. 0.5 = the right variable without a value or with a value below 3.5. 0 = anything else (for example `CMAKE_MINIMUM_REQUIRED_VERSION`).
