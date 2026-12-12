---
id: L07
title: "Using packages, and becoming one"
subtopics: [ST16, ST17]
minutes: 60
prerequisites: [L03, L04, L05]
---
## Objectives
By the end you can:
- **explain** how `find_package` finds a package, and **repair** a miss from the error text;
- **choose** between `find_package`, FetchContent and vcpkg for a dependency, with a reason;
- **install** a library with `cmake --install` and **export** its targets under a namespace;
- **explain** each file of an installed package: targets file, config file, version file.

## Theory

### 1. find_package (8 min)
`find_package(Units 1.4 REQUIRED)` has two ways to find something [S017]:
- **Module mode** loads `FindUnits.cmake`, from `CMAKE_MODULE_PATH` or from CMake's own modules. A Find module is written
  by someone else, outside the package, and **guesses** where things are. It can be old [S017].
- **Config mode** loads `UnitsConfig.cmake` or `units-config.cmake`, which the **package itself** installed. It knows its
  own targets [S017]. Add `CONFIG` to ask for this mode only; the error messages are clearer then [S023].

Where config mode looks [S017]:
- `CMAKE_PREFIX_PATH` is a list of **install prefixes**, for example `D:/libs/geo`. Below each prefix CMake tries
  known patterns, among them `lib/cmake/<name>*/` and `<name>*/cmake/`. So you give the prefix, not `lib/cmake`.
- `Units_DIR` is the **folder of the config file** itself. Set it to skip the search.

The package's version file decides which requested versions fit: `UnitsConfigVersion.cmake` sets
`PACKAGE_VERSION_COMPATIBLE` [S017][S023]. Afterwards link the **imported target**, `units::units`, not variables like
`${UNITS_LIBRARIES}`: the target brings include directories, definitions and its own dependencies [S017].

When it fails, read the message: it names the files it looked for and tells you to set `CMAKE_PREFIX_PATH` or
`Units_DIR` [S025]. `cmake --debug-find-pkg=Units …` prints every place searched [S004][S008]. A found result is cached
in `Units_DIR`; after you move a package, configure with `--fresh` [S017][S004].

▶ Check question L07-Q1.

### 2. FetchContent and vcpkg (7 min)
**FetchContent** downloads the source at configure time and adds it with `add_subdirectory`, so the dependency is built
**as part of your project, with your flags and your generator** [S018]:

```cmake
include(FetchContent)
FetchContent_Declare(googletest
  URL https://github.com/google/googletest/archive/<commit>.zip
  FIND_PACKAGE_ARGS NAMES GTest)
FetchContent_MakeAvailable(googletest)
```

Rules [S018]:
- **The first declaration of a name wins.** Later ones are ignored, so the top project decides. Declare all dependencies
  first, then call `FetchContent_MakeAvailable`.
- Pin an exact commit, not a branch. `FETCHCONTENT_SOURCE_DIR_<NAME>` points to a local copy instead of a download.
- `FIND_PACKAGE_ARGS` (above) tries `find_package` first and downloads only if nothing is installed.
- Target names are global: two dependencies with a target of the same name break the configure step.

**vcpkg** installs prebuilt or locally built packages. A `vcpkg.json` lists the dependencies; you set
`CMAKE_TOOLCHAIN_FILE` to vcpkg's `scripts/buildsystems/vcpkg.cmake`, usually in a preset, and then write plain
`find_package(fmt CONFIG REQUIRED)` [S019].

| | `find_package` (installed, or vcpkg) | FetchContent |
|---|---|---|
| Build time | none for you | the dependency is built with your project |
| Flags | as the package was built | yours |
| Who provides it | someone must install it first | the configure step, with network or a local copy |
| Risk | wrong or missing version on a PC | name clashes, long first configure |

(The table is our summary of [S017][S018][S019].)

▶ Check question L07-Q3.

### 3. Install and export (13 min)
`install()` rules are written at configure time and run by a separate step [S022][S032]:

```powershell
cmake --install build --prefix C:/dist/geo
```

Always give `--prefix`: the default prefix depends on the terminal (in the x86 developer prompt it was `C:/Program Files (x86)/…`) [S032].
For a multi-config tree add `--config Release` [S032].

A library `geo` becomes a package in four parts [S022][S023]:

```cmake
install(TARGETS geo EXPORT geoTargets
  RUNTIME DESTINATION bin        # .exe and .dll
  ARCHIVE DESTINATION lib)       # static libraries and import libraries (.lib)
install(DIRECTORY include/ DESTINATION include)
install(EXPORT geoTargets NAMESPACE geo:: DESTINATION lib/cmake/geo)

include(CMakePackageConfigHelpers)
write_basic_package_version_file(geoConfigVersion.cmake COMPATIBILITY SameMajorVersion)
install(FILES geoConfig.cmake "${CMAKE_CURRENT_BINARY_DIR}/geoConfigVersion.cmake"
  DESTINATION lib/cmake/geo)
```

1. **Binaries.** `install(TARGETS … EXPORT geoTargets)` copies them and adds the target to an export set. `RUNTIME` = programs
   and DLLs, `ARCHIVE` = static and import libraries [S022].
2. **Headers.** `install(DIRECTORY)`, `install(FILES)` or a header `FILE_SET`. `INCLUDES DESTINATION` in `install(TARGETS)` copies
   **nothing**: it only tells consumers where to look [S022].
3. **Targets file.** `install(EXPORT … NAMESPACE geo::)` writes `geoTargets.cmake`, which creates the imported target `geo::geo` [S022][S023].
4. **Config and version file.** `geoConfig.cmake` is what `find_package` loads. If `geo` links a package PUBLIC, the config
   file must find it first [S023]:

```cmake
include(CMakeFindDependencyMacro)
find_dependency(Threads)
include("${CMAKE_CURRENT_LIST_DIR}/geoTargets.cmake")
```

`write_basic_package_version_file` writes the version file. `SameMajorVersion` accepts requests with the same major
version, up to the installed one; `AnyNewerVersion` accepts every request up to the installed version, even of an older major version [S023].

**No paths of your PC in the package.** The include directory differs between the build tree and the installation [S009][S023]:

```cmake
target_include_directories(geo PUBLIC
  "$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>"
  "$<INSTALL_INTERFACE:include>")
```

The installed targets file then computes the path from its own location, so the folder can be moved [S025][S023].

**One name in both worlds.** Add `add_library(geo::geo ALIAS geo)` in the project. A consumer writes `geo::geo` whether it gets `geo`
by `add_subdirectory`, FetchContent or `find_package` [S026][S027][S023].

▶ Check question L07-Q4.

### 4. Know that it exists (3 min, not tested)
- **CPack** makes ZIP files or installers from the same install rules [S024].
- **Build speed:** precompiled headers, unity builds, and compiler launchers such as ccache (Ninja or Makefiles) [S016].
- **C++20 modules** need CMake 3.28 and a `CXX_MODULES` file set [S016].
- **`.cps` package files** are new in 4.x [S017].

None of this was tried for the course, except that CMake scans sources for modules: you see "Scanning … for CXX
dependencies" in the labs (measured on CMake 4.4.4).

▶ No check question for this box.

## Worked examples

The first lines of each program are the harness; scroll to the part after it.

### P1. Found, not found, refused
A hand-written package `palette` 3.1.0 lies in `sdk/palette`, with its config file in `lib/cmake/palette`. Its version file
accepts requests for major version 3 up to 3.1.0. The project `painter` asks three times [S017][S025].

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
write("sdk/palette/lib/cmake/palette/paletteConfig.cmake", r"""
if(NOT TARGET palette::palette)
  add_library(palette::palette INTERFACE IMPORTED)
endif()
""")
write("sdk/palette/lib/cmake/palette/paletteConfigVersion.cmake", r"""
set(PACKAGE_VERSION 3.1.0)
if(PACKAGE_FIND_VERSION_MAJOR EQUAL 3 AND PACKAGE_FIND_VERSION VERSION_LESS_EQUAL PACKAGE_VERSION)
  set(PACKAGE_VERSION_COMPATIBLE TRUE)
endif()
""")
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(painter LANGUAGES NONE)
find_package(palette ${WANT} CONFIG QUIET)
if(palette_FOUND)
  cmake_path(RELATIVE_PATH palette_DIR BASE_DIRECTORY "${CMAKE_SOURCE_DIR}" OUTPUT_VARIABLE where)
  message(STATUS "palette ${palette_VERSION} found, palette_DIR = ${where}")
else()
  message(STATUS "palette ${WANT} not found")
endif()
""")
print("--- want 3.0, no CMAKE_PREFIX_PATH")
run("cmake -S . -B b1 -G Ninja -DWANT=3.0")
print("--- want 3.0, CMAKE_PREFIX_PATH = sdk/palette")
run('cmake -S . -B b2 -G Ninja -DWANT=3.0 "-DCMAKE_PREFIX_PATH=%CD%/sdk/palette"')
print("--- want 4.0, CMAKE_PREFIX_PATH = sdk/palette")
run('cmake -S . -B b3 -G Ninja -DWANT=4.0 "-DCMAKE_PREFIX_PATH=%CD%/sdk/palette"')
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Without a prefix the package is not found. With the prefix it is, and `palette_DIR` is the folder of the config file, not
the prefix. A request for 4.0 finds the file, but the version file refuses it.

### P2. Install, move, use
`clamp` is an INTERFACE (header-only) library with a header `FILE_SET`: the set gives the include directory in the build
tree, and `install(TARGETS … FILE_SET HEADERS)` copies the headers [S011][S022]. The program installs it, lists the files,
**moves** the whole folder, and lets a consumer find it there [S023].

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
write("clamp/include/clamp/clamp.hpp", "#pragma once\n")
write("clamp/clampConfig.cmake", r"""
include("${CMAKE_CURRENT_LIST_DIR}/clampTargets.cmake")
""")
write("clamp/CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(clamp VERSION 2.0.0 LANGUAGES NONE)
add_library(clamp INTERFACE)
add_library(clamp::clamp ALIAS clamp)
target_compile_definitions(clamp INTERFACE CLAMP_CHECKED)
target_sources(clamp INTERFACE FILE_SET HEADERS BASE_DIRS include FILES include/clamp/clamp.hpp)

install(TARGETS clamp EXPORT clampTargets FILE_SET HEADERS DESTINATION include)
install(EXPORT clampTargets NAMESPACE clamp:: DESTINATION lib/cmake/clamp)
include(CMakePackageConfigHelpers)
write_basic_package_version_file(clampConfigVersion.cmake COMPATIBILITY AnyNewerVersion ARCH_INDEPENDENT)
install(FILES clampConfig.cmake "${CMAKE_CURRENT_BINARY_DIR}/clampConfigVersion.cmake"
  DESTINATION lib/cmake/clamp)
""")
write("client/CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(client LANGUAGES NONE)
find_package(clamp 1.5 CONFIG REQUIRED)
add_library(client INTERFACE)
target_link_libraries(client INTERFACE clamp::clamp)
message(STATUS "clamp ${clamp_VERSION} found")
file(GENERATE OUTPUT seen.txt CONTENT
  "include: $<PATH:RELATIVE_PATH,$<TARGET_PROPERTY:clamp::clamp,INTERFACE_INCLUDE_DIRECTORIES>,${CMAKE_SOURCE_DIR}/..>
defines: $<TARGET_PROPERTY:clamp::clamp,INTERFACE_COMPILE_DEFINITIONS>
")
""")
run("cmake -S clamp -B clamp-build -G Ninja")
run("cmake --install clamp-build --prefix dist")
for folder, _, names in sorted(os.walk("dist")):
    for name in sorted(names):
        print(os.path.join(folder, name).replace(os.sep, "/"))
os.rename("dist", "moved")          # move the whole package to another folder
run('cmake -S client -B client-build -G Ninja "-DCMAKE_PREFIX_PATH=%CD%/moved"')
show("client-build/seen.txt")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

The consumer sees the include folder in the **new** place (`moved/include`) and the definition `CLAMP_CHECKED`. Nothing in
the package remembered the old folder: it is relocatable.

### A miss, step by step
`find_package(palette 3.0 CONFIG REQUIRED)` stops. The message says, in short: no package configuration file provided by
"palette" with any of the names `palette.cps`, `paletteConfig.cmake`, `palette-config.cmake`; add the installation prefix to
`CMAKE_PREFIX_PATH` or set `palette_DIR` [S025].
1. **Which mode?** File names ending in `Config.cmake`: config mode. A `FindPalette.cmake` would not help [S017].
2. **Where is the file?** Search the disk: `C:\sdk\palette\lib\cmake\palette\paletteConfig.cmake`.
3. **Prefix or folder?** The prefix is `C:/sdk/palette`, because `lib/cmake/palette` is one of the patterns below a
   prefix [S017]. So: `-DCMAKE_PREFIX_PATH=C:/sdk/palette`, or `-Dpalette_DIR=C:/sdk/palette/lib/cmake/palette`.
4. **Still nothing?** If the message now says "version found is not compatible", the file was found and the version file
   refused the request (P1) [S025]. Otherwise run `cmake --debug-find-pkg=palette …` and read the list of searched places [S004].
5. **Make it stick** for the team: the prefix goes into a user preset, because it is a path of your PC [S007].

## Common misconceptions
- **"`CMAKE_PREFIX_PATH` points to `lib/cmake`."** It names install prefixes; CMake adds `lib/cmake/<name>` itself [S017].
- **"A Find module comes with the library."** Config files come with the package; Find modules are written by others [S017].
- **"FetchContent takes the newest declaration."** The first one wins [S018].
- **"`install(TARGETS)` copies my headers."** Only `install(DIRECTORY/FILES)` or a file set does [S022].
- **"The package works without `find_dependency`."** A consumer then fails on the missing target of the dependency [S023].

## Summary
- Config mode loads `<Name>Config.cmake` from the package; `CMAKE_PREFIX_PATH` = install prefixes, `<Name>_DIR` = folder of the config file.
- Link imported targets (`units::units`); read the error text, then `--debug-find-pkg`.
- FetchContent builds the source with your project; first declaration wins; pin commits. vcpkg = toolchain file + plain `find_package`.
- A package = binaries + headers + targets file (`install(EXPORT … NAMESPACE)`) + config file (with `find_dependency`) + version file.
- `BUILD_INTERFACE`/`INSTALL_INTERFACE` keep your paths out; an ALIAS gives the same name in both worlds; install with `--prefix`.

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder (and the two new sibling folders `dist` and `logstat-user` that this lab makes). `logstat` becomes an
installed package, and a second project uses it. All files that change are listed in full; the files of the L06 lab stay as
they are. The C++ file is shown as plain text: it builds only inside its project, so it has no Try it button.

`cmake/logstatConfig.cmake`
```cmake
include("${CMAKE_CURRENT_LIST_DIR}/logstatTargets.cmake")
```

`src/CMakeLists.txt`
```cmake
add_library(logstat logstat.cpp)
add_library(logstat::logstat ALIAS logstat)

include(GenerateExportHeader)
generate_export_header(logstat)                  # writes logstat_export.h into this binary directory

target_include_directories(logstat PUBLIC
  "$<BUILD_INTERFACE:${PROJECT_SOURCE_DIR}/include>"
  "$<BUILD_INTERFACE:${CMAKE_CURRENT_BINARY_DIR}>"
  "$<INSTALL_INTERFACE:include>")
target_compile_features(logstat PUBLIC cxx_std_20)
target_compile_definitions(logstat PRIVATE $<$<CONFIG:Debug>:LOGSTAT_TRACE>)
target_link_libraries(logstat PRIVATE $<BUILD_INTERFACE:logstat_warnings>)

include(GNUInstallDirs)
include(CMakePackageConfigHelpers)
set(package_dir "${CMAKE_INSTALL_LIBDIR}/cmake/logstat")
install(TARGETS logstat EXPORT logstatTargets)
install(DIRECTORY "${PROJECT_SOURCE_DIR}/include/" DESTINATION "${CMAKE_INSTALL_INCLUDEDIR}")
install(FILES "${CMAKE_CURRENT_BINARY_DIR}/logstat_export.h" DESTINATION "${CMAKE_INSTALL_INCLUDEDIR}")
install(EXPORT logstatTargets NAMESPACE logstat:: DESTINATION "${package_dir}")
write_basic_package_version_file(logstatConfigVersion.cmake COMPATIBILITY SameMajorVersion)
install(FILES "${PROJECT_SOURCE_DIR}/cmake/logstatConfig.cmake"
  "${CMAKE_CURRENT_BINARY_DIR}/logstatConfigVersion.cmake" DESTINATION "${package_dir}")
```

`../logstat-user/main.cpp`
```text
#include <logstat/logstat.hpp>
#include <iostream>

int main(int argc, char** argv) {
    std::cout << "lines with WARN: " << (argc > 1 ? logstat::count(argv[1], "WARN") : 0) << "\n";
}
```

`../logstat-user/CMakeLists.txt`
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat_user LANGUAGES CXX)
find_package(logstat 0.1 CONFIG REQUIRED)
add_executable(user main.cpp)
target_link_libraries(user PRIVATE logstat::logstat)
add_custom_command(TARGET user POST_BUILD
  COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_RUNTIME_DLLS:user> $<TARGET_FILE_DIR:user>
  COMMAND_EXPAND_LISTS VERBATIM)
```

Commands, one at a time:
```powershell
cmake --workflow --preset release
cmake --install build/release --prefix ../dist
Get-ChildItem ..\dist -Recurse -File -Name
cd ..\logstat-user
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$PWD/../dist"
cmake --build build
.\build\user.exe ..\logstat\sample.log
Get-ChildItem build -Filter *.dll -Name
cmake -S . -B build-none -G Ninja
cd ..\logstat
```

What to look for:
- `dist` holds `bin\logstat.dll`, `include\logstat_export.h`, `include\logstat\logstat.hpp`, `lib\logstat.lib` and four files
  in `lib\cmake\logstat`: Config, ConfigVersion, Targets and Targets-release. Say for each one what it is for.
- The consumer prints `lines with WARN: 1`, and `logstat.dll` was copied beside `user.exe` by the POST_BUILD step.
- The last configure has no `CMAKE_PREFIX_PATH` and stops on purpose: "Could not find a package configuration file provided
  by "logstat"". Compare it with the miss in the worked example.

You may delete the folder `cmake-lab` in Explorer.

## Check questions

### L07-Q1
- subtopic: ST16
- type: mcq
- difficulty: 1
- question: Which file does `find_package(Units CONFIG)` look for?
- options: A) `FindUnits.cmake` in `CMAKE_MODULE_PATH` B) `units.lib` in the folders of PATH C) `vcpkg.json` in the source tree D) `UnitsConfig.cmake` or `units-config.cmake`, installed by the package
- answer: D
- hint: `CONFIG` names the mode, and the mode names the file.
- grading: 1 = D: config mode loads the config file that the package installed [S017]. A is the file of module mode, which `CONFIG` excludes. B: `find_package` looks for CMake files, not libraries. C is vcpkg's list of dependencies, not a package file [S019]. 0 = any other option.

### L07-Q2
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: python
- question: Given: the package `units` 1.6.0 is installed below `deps/units` (config file in `lib/cmake/units`), and the check passes that folder in `CMAKE_PREFIX_PATH`. Its config file creates the imported target `units::units`, which brings an include directory and the definition `UNITS_SI`. The project `rocket` has the program `rocket`. Task: in the marked block, find `units` in config mode, at least version 1.4, so that configuring stops with an error if it is missing; then link its target to `rocket` (only `rocket` itself uses it). Wanted result: the line `-- units 1.6.0`, and `main.cpp` compiled with `-DUNITS_SI` and the include directory of the package.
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

  write("deps/units/lib/cmake/units/unitsConfig.cmake", r"""
  if(NOT TARGET units::units)
    add_library(units::units INTERFACE IMPORTED)
    get_filename_component(prefix "${CMAKE_CURRENT_LIST_DIR}/../../.." ABSOLUTE)
    set_target_properties(units::units PROPERTIES
      INTERFACE_INCLUDE_DIRECTORIES "${prefix}/include" INTERFACE_COMPILE_DEFINITIONS UNITS_SI)
  endif()
  """)
  write("deps/units/lib/cmake/units/unitsConfigVersion.cmake", r"""
  set(PACKAGE_VERSION 1.6.0)
  if(PACKAGE_FIND_VERSION_MAJOR EQUAL 1 AND PACKAGE_FIND_VERSION VERSION_LESS_EQUAL PACKAGE_VERSION)
    set(PACKAGE_VERSION_COMPATIBLE TRUE)
  endif()
  """)
  write("deps/units/include/units.hpp", "")
  write("main.cpp", "")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(rocket LANGUAGES CXX)
  add_executable(rocket main.cpp)
  # --- your CMake code ---

  message(STATUS "units ${units_VERSION}")
  """)
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
      " -DCMAKE_PREFIX_PATH=%CD%/deps/units")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- units 1.6.0
  main.cpp: -DUNITS_SI -isystem deps/units/include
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

  write("deps/units/lib/cmake/units/unitsConfig.cmake", r"""
  if(NOT TARGET units::units)
    add_library(units::units INTERFACE IMPORTED)
    get_filename_component(prefix "${CMAKE_CURRENT_LIST_DIR}/../../.." ABSOLUTE)
    set_target_properties(units::units PROPERTIES
      INTERFACE_INCLUDE_DIRECTORIES "${prefix}/include" INTERFACE_COMPILE_DEFINITIONS UNITS_SI)
  endif()
  """)
  write("deps/units/lib/cmake/units/unitsConfigVersion.cmake", r"""
  set(PACKAGE_VERSION 1.6.0)
  if(PACKAGE_FIND_VERSION_MAJOR EQUAL 1 AND PACKAGE_FIND_VERSION VERSION_LESS_EQUAL PACKAGE_VERSION)
    set(PACKAGE_VERSION_COMPATIBLE TRUE)
  endif()
  """)
  write("deps/units/include/units.hpp", "")
  write("main.cpp", "")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(rocket LANGUAGES CXX)
  add_executable(rocket main.cpp)
  # --- your CMake code ---
  find_package(units 1.4 CONFIG REQUIRED)
  target_link_libraries(rocket PRIVATE units::units)
  message(STATUS "units ${units_VERSION}")
  """)
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
      " -DCMAKE_PREFIX_PATH=%CD%/deps/units")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `find_package(units 1.4 CONFIG REQUIRED)` and `target_link_libraries(rocket PRIVATE units::units)`. The version is a minimum that the package's version file checks; `REQUIRED` turns a miss into an error; linking the imported target brings the include directory and the definition [S017]. Include directories of imported targets appear as `-isystem` with GCC, the option for system header folders (measured on CMake 4.4.4).
- hint: The version comes right after the package name. Link the target with `::`, not a variable.
- grading: 1 = `find_package` with 1.4 and REQUIRED (CONFIG optional), plus `target_link_libraries(rocket PRIVATE units::units)`. 0.5 = no REQUIRED, or no version, or PUBLIC instead of PRIVATE, or link by variables or by a path. 0 = `include_directories`/`add_definitions` by hand.

### L07-Q3
- subtopic: ST16
- type: explain
- difficulty: 2
- question: Describe one situation in which you would take FetchContent, and one in which you would take an installed package through `find_package` (for example from vcpkg). Give a reason and one disadvantage for each.
- answer: FetchContent: a small library given as source, which you want built with your own flags and generator, pinned to one commit, for example a test framework. Reason: no one has to install anything; the build is the same on every PC. Disadvantage: it is built with your project (longer first configure and build), and its target names can clash with yours [S018]. Installed package (`find_package`, vcpkg): a large or prebuilt library such as a GUI toolkit. Reason: no build time for you, and the package describes itself with imported targets. Disadvantage: someone must provide the right version on every PC or in a toolchain file [S017][S019]. `FIND_PACKAGE_ARGS` combines both: an installed copy first, the download otherwise [S018].
- hint: Ask two questions: who builds the dependency, and who must provide it?
- grading: 1 = one fitting situation for each, each with a reason and a disadvantage that match the mechanism. 0.5 = both situations without disadvantages, or only one of the two fully right. 0 = no difference in mechanism (for example "FetchContent is newer").

### L07-Q4
- subtopic: ST17
- type: exercise
- difficulty: 3
- language: python
- question: Given: the header-only (INTERFACE) library `minijson` 0.3.0 with the header `include/minijson/minijson.hpp` and include directories already written with `BUILD_INTERFACE`/`INSTALL_INTERFACE`. The check installs into `dist` and prints all installed files and two lines of the targets file. Task: write three install rules in the marked block: put the target into the export set `minijsonTargets`; install the folder `include/` to `include`; and write the targets file of that export set with the namespace `minijson::` to `lib/cmake/minijson`. Wanted result: the files `dist/include/minijson/minijson.hpp` and `dist/lib/cmake/minijson/minijsonTargets.cmake`, and in the targets file the imported target `minijson::minijson` with the include directory `${_IMPORT_PREFIX}/include`.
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

  write("include/minijson/minijson.hpp", "#pragma once\n")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(minijson VERSION 0.3.0 LANGUAGES NONE)
  add_library(minijson INTERFACE)
  target_include_directories(minijson INTERFACE
    "$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>" "$<INSTALL_INTERFACE:include>")
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("cmake --install build --prefix dist")
  for folder, _, names in sorted(os.walk("dist")):
      for name in sorted(names):
          print(os.path.join(folder, name).replace(os.sep, "/"))
  targets = "dist/lib/cmake/minijson/minijsonTargets.cmake"
  if os.path.exists(targets):
      print(*re.findall(r"add_library.*|INTERFACE_INCLUDE.*", open(targets).read()), sep="\n")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  dist/include/minijson/minijson.hpp
  dist/lib/cmake/minijson/minijsonTargets.cmake
  add_library(minijson::minijson INTERFACE IMPORTED)
  INTERFACE_INCLUDE_DIRECTORIES "${_IMPORT_PREFIX}/include"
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

  write("include/minijson/minijson.hpp", "#pragma once\n")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(minijson VERSION 0.3.0 LANGUAGES NONE)
  add_library(minijson INTERFACE)
  target_include_directories(minijson INTERFACE
    "$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>" "$<INSTALL_INTERFACE:include>")
  # --- your CMake code ---
  install(TARGETS minijson EXPORT minijsonTargets)
  install(DIRECTORY include/ DESTINATION include)
  install(EXPORT minijsonTargets NAMESPACE minijson:: DESTINATION lib/cmake/minijson)
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("cmake --install build --prefix dist")
  for folder, _, names in sorted(os.walk("dist")):
      for name in sorted(names):
          print(os.path.join(folder, name).replace(os.sep, "/"))
  targets = "dist/lib/cmake/minijson/minijsonTargets.cmake"
  if os.path.exists(targets):
      print(*re.findall(r"add_library.*|INTERFACE_INCLUDE.*", open(targets).read()), sep="\n")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `install(TARGETS minijson EXPORT minijsonTargets)` adds the target to the export set (an INTERFACE library has no binaries to copy); `install(DIRECTORY include/ DESTINATION include)` copies the headers; `install(EXPORT minijsonTargets NAMESPACE minijson:: DESTINATION lib/cmake/minijson)` writes the targets file with the imported target `minijson::minijson`. The include path is computed from `_IMPORT_PREFIX`, so the package can be moved [S022][S023][S025].
- hint: Three signatures: TARGETS, DIRECTORY, EXPORT. Which one writes the file that creates `minijson::minijson`?
- grading: 1 = all three rules, right export name, namespace and destinations. 0.5 = two of three, or the headers in another folder than `dist/include/minijson`, or the namespace missing. 0 = `INCLUDES DESTINATION` as the only way to install headers and no targets file.

### L07-Q5
- subtopic: ST17
- type: short
- difficulty: 1
- question: Which option of `cmake --install build` installs into another folder, without configuring again?
- answer: `--prefix <folder>`: it replaces `CMAKE_INSTALL_PREFIX` for this install only [S032][S004].
- accept: --prefix | --prefix <dir> | --prefix=<dir> | prefix
- hint: The folder under which everything is installed has a name of its own in CMake.
- grading: 1 = `--prefix`. 0.5 = `-DCMAKE_INSTALL_PREFIX=…` (works, but only when configuring). 0 = `--config` or `--component`.

### L07-Q6
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: Why is an include directory written as `$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>` and `$<INSTALL_INTERFACE:include>`, instead of the plain path?
- options: A) It makes the build faster, because headers are found earlier B) The installed package must not contain a path of your source tree; the install form is relative to the prefix C) Debug and Release builds use different headers D) Ninja needs both forms, Visual Studio only one
- answer: B
- hint: Who will use the installed package, and on which PC?
- grading: 1 = B: an exported absolute path of the source tree is an error ("prefixed in the source directory") and would not exist on another PC; the install form is relative to the install prefix, so the package can be moved [S009][S023][S025]. A, C and D name effects that these expressions do not have. 0 = any other option.

### L07-Q7
- subtopic: ST17
- type: true-false
- difficulty: 2
- question: `install(TARGETS mylib EXPORT mylibTargets INCLUDES DESTINATION include)` copies the header files of `mylib` to `include`.
- answer: False
- hint: Does `INCLUDES DESTINATION` name files at all?
- grading: 1 = False: `INCLUDES DESTINATION` only adds a search path to the exported target for consumers; headers are copied by `install(DIRECTORY)`, `install(FILES)` or a header file set (measured on CMake 4.4.4) [S022]. 0 = True.
