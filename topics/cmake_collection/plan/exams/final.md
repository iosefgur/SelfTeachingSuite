# Final exam — Modern CMake (day 10)

Covers every subtopic, ST01–ST17, with two questions each. 34 questions, about 66 minutes. Pass mark 70 %.
Plan about 1 minute for a multiple-choice question, 1.25 for a short answer, 3 for an "explain" question and 5 for an exercise.
In open answers, a command without the reason earns at most 0.5.

**How the exercises work.** Each exercise is a Python program that drives the real `cmake` and `ctest` in a temporary folder.
Nothing is compiled, and no compiler is needed. The first 35 to 60 lines are the harness. Scroll to the block
`your CMake code` and change nothing else. Without a Run button, write down only the lines of that block: the question
describes all given files and the wanted result.

## Questions

### F-Q1
- subtopic: ST01
- type: short
- difficulty: 1
- question: The build tree `build` exists. Write the command that builds only the target `docs`.

### F-Q2
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: "`cmake -S . -B build` recompiles the source files that changed since the last build."

### F-Q3
- subtopic: ST02
- type: explain
- difficulty: 3
- question: You want to debug in Visual Studio without opening a special terminal, and you also want to give your editor a `compile_commands.json`. Which generator do you use for which purpose, in which terminal, and may the two share one build tree?

### F-Q4
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: A CMakeLists.txt must know whether the current generator is a multi-config generator. Which test is reliable?
- options: A) `if(CMAKE_BUILD_TYPE)` B) `if(WIN32)` C) Read the global property `GENERATOR_IS_MULTI_CONFIG` D) Check whether the build folder is called `build`

### F-Q5
- subtopic: ST03
- type: short
- difficulty: 1
- question: In CMake 4, below which version does `cmake_minimum_required(VERSION …)` stop with an error? Give the number.

### F-Q6
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: Why write an upper bound as in `cmake_minimum_required(VERSION 3.25...4.4)`, when newer CMake versions are allowed anyway?
- options: A) Policies up to 4.4 get their NEW behaviour, while CMake 3.25 is still enough to configure B) CMake 4.5 refuses the project C) Configuring becomes faster D) Features of 4.4 become available in CMake 3.25

### F-Q7
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: python
- question: The script `table.cmake` has two parallel lists: `names` with `zlib`, `fmt` and `my lib` (one name contains a space), and `versions` with `1.3`, `11.0` and `0.2`. Build the variable `text`: one entry `name=version` for every pair whose version is at least 1.0, joined with a comma and a space. The space inside a name must survive. Wanted output: `zlib=1.3, fmt=11.0`.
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

  write("table.cmake", r"""
  set(names zlib fmt "my lib")
  set(versions 1.3 11.0 0.2)
  # --- your CMake code ---

  # --- check (do not change) ---
  message(STATUS "${text}")
  """)
  run("cmake -P table.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- zlib=1.3, fmt=11.0
  ```

### F-Q8
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: `V` holds `1.10`. Which condition compares it correctly with `1.9`, so that it is true?
- options: A) `if(V GREATER 1.9)` B) `if(V VERSION_GREATER 1.9)` C) `if(V STRGREATER 1.9)` D) `if(V MATCHES 1.9)`

### F-Q9
- subtopic: ST05
- type: short
- difficulty: 1
- question: Which keyword of `set()` writes a variable into the scope of the function's caller?

### F-Q10
- subtopic: ST05
- type: short
- difficulty: 3
- question: The caller runs `set(v top)`. Macro `m` has the body `set(v A)`. Function `f` calls `m()`. The caller then calls `f()`. What is the value of `v` in the caller after `f()`?

### F-Q11
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: What is the price of `set(LIMIT 10 CACHE STRING "" FORCE)`?
- options: A) The whole cache is deleted on every run B) LIMIT becomes read-only for ever C) Only the CMake GUI can change it D) It overwrites the user's `-DLIMIT=…` in every configure run

### F-Q12
- subtopic: ST06
- type: explain
- difficulty: 3
- question: A user writes: "I pass `-DTOOL_FAST=ON`, but nothing changes." Give three different causes, and say how you would check each one.

### F-Q13
- subtopic: ST07
- type: true-false
- difficulty: 1
- question: "`add_library(core core.cpp)` makes a shared library if `BUILD_SHARED_LIBS` is ON."

### F-Q14
- subtopic: ST07
- type: short
- difficulty: 2
- question: `hdr` is an INTERFACE library. In `target_compile_definitions(hdr <keyword> X=1)`, which keyword is the only one allowed?

### F-Q15
- subtopic: ST08
- type: exercise
- difficulty: 3
- language: python
- question: Four targets are given: static libraries `money`, `db` and `orders`, and the program `shop` (from `main.cpp`). Headers: `money/include`, `db/include` and `orders/include`, each the public headers of its library. `db` needs `DB_POOL=8` for itself only, and gives `DB_CLIENT` to its consumers only, not to itself. The public header of `orders` includes a header of `money`; `db` is used only inside `orders.cpp`. `shop` uses `orders`. Write the include directories, definitions and links so that `main.cpp` sees nothing of `db`. Wanted options: `money.cpp: -Imoney/include`; `db.cpp: -DDB_POOL=8 -Idb/include`; `orders.cpp: -DDB_CLIENT -Iorders/include -Imoney/include -Idb/include`; `main.cpp: -Iorders/include -Imoney/include`.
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
  project(shop LANGUAGES CXX)
  add_library(money STATIC money.cpp)
  add_library(db STATIC db.cpp)
  add_library(orders STATIC orders.cpp)
  add_executable(shop main.cpp)
  # --- your CMake code ---

  """)
  for name in ("money", "db", "orders", "main"):
      write(name + ".cpp", "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  money.cpp: -Imoney/include
  db.cpp: -DDB_POOL=8 -Idb/include
  orders.cpp: -DDB_CLIENT -Iorders/include -Imoney/include -Idb/include
  main.cpp: -Iorders/include -Imoney/include
  ```

### F-Q16
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: Your library uses zlib only inside one of its .cpp files; no public header mentions zlib. How do you link zlib?
- options: A) PUBLIC B) PRIVATE C) INTERFACE D) Not at all: the application links it

### F-Q17
- subtopic: ST09
- type: short
- difficulty: 2
- question: Which keyword of `add_subdirectory` keeps the targets of a third-party project out of the default build, so that only the targets you link are built?

### F-Q18
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: What does the CMake documentation say about `file(GLOB … CONFIGURE_DEPENDS …)` for collecting source files?
- options: A) It is required since CMake 4.0 B) It was removed in CMake 4.0 C) It is still not recommended: it may not work with every generator, and it costs a check in every build D) It is the recommended way for large projects

### F-Q19
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: python
- question: The project `service` sets `SERVICE_PORT` to 8080 and is configured with "Ninja Multi-Config". With one `file(GENERATE)` call, write `service-Debug.ini` and `service-Release.ini` into the build tree. Each has two lines: `port=` and the port, then `log=verbose` in Debug and `log=errors` in every other configuration. Wanted contents: `port=8080`, `log=verbose` (Debug) and `port=8080`, `log=errors` (Release).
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
  project(service LANGUAGES NONE)
  set(SERVICE_PORT 8080)
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run('cmake -S . -B build -G "Ninja Multi-Config"')
  show("build/service-Debug.ini")
  show("build/service-Release.ini")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  port=8080
  log=verbose
  port=8080
  log=errors
  ```

### F-Q20
- subtopic: ST10
- type: true-false
- difficulty: 1
- question: "`if($<CONFIG:Debug>)` is a correct test for a Debug build in CMakeLists.txt."

### F-Q21
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: With MSVC, one static library must use the static C++ runtime, like the rest of your program. Which setting does CMake offer for this?
- options: A) The target property `MSVC_RUNTIME_LIBRARY` B) `BUILD_SHARED_LIBS=OFF` C) The target property `CXX_EXTENSIONS` D) `WINDOWS_EXPORT_ALL_SYMBOLS`

### F-Q22
- subtopic: ST11
- type: short
- difficulty: 1
- question: Which `target_*` command takes the argument `cxx_std_20`?

### F-Q23
- subtopic: ST12
- type: short
- difficulty: 1
- question: Which clause of `add_custom_command(OUTPUT …)` lists the files whose change makes the command run again?

### F-Q24
- subtopic: ST12
- type: explain
- difficulty: 2
- question: Choose a way to generate each file and give the reason: (a) a header with the project version; (b) a settings file that differs between Debug and Release; (c) C++ code made from a schema file that changes often.

### F-Q25
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: A DLL target has `WINDOWS_EXPORT_ALL_SYMBOLS` ON. What still needs a hand-written declaration?
- options: A) The free functions of the library B) The `main` function of the program C) Nothing at all D) Global variables of the library that the consumer uses (`dllimport`)

### F-Q26
- subtopic: ST13
- type: short
- difficulty: 2
- question: In `install(TARGETS codec …)` for a DLL, which artifact kind (keyword) covers the .dll file itself?

### F-Q27
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: python
- question: The script `check_data.cmake` in the source tree fails unless the environment variable `STORE_DATA` has the value `samples`. Register a test `store.read` that runs this script with `cmake -P`, and give it the environment variable `STORE_DATA=samples`, the label `data` and a time limit of 10 seconds. Wanted: the test passes, and the list of labels shows `data`.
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

  write("check_data.cmake", r"""
  if(NOT "$ENV{STORE_DATA}" STREQUAL "samples")
    message(FATAL_ERROR "STORE_DATA is not set")
  endif()
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(store LANGUAGES NONE)
  enable_testing()
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build --output-on-failure")
  run("ctest --test-dir build --print-labels")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
      Start 1: store.read
  1/1 Test #1: store.read .......................   Passed
  100% tests passed out of 1
  All Labels:
    data
  ```

### F-Q28
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: What does `gtest_discover_tests(unit)` do?
- options: A) It searches the sources of `unit` with GLOB B) After the build, it asks the program `unit` for its test cases and registers each one with CTest C) It downloads GoogleTest D) It writes tests for all public functions

### F-Q29
- subtopic: ST15
- type: explain
- difficulty: 2
- question: A new colleague clones a project whose `CMakePresets.json` has a configure, a build and a test preset, each named `dev`. Write the three commands she runs, and say what she would put into `CMakeUserPresets.json` and what not.

### F-Q30
- subtopic: ST15
- type: short
- difficulty: 2
- question: Which macro in the `binaryDir` field of a preset is replaced by the name of the preset?

### F-Q31
- subtopic: ST16
- type: exercise
- difficulty: 3
- language: python
- question: The program `agent` must use the library `tinylog` through FetchContent. Declare it with the Git repository `https://example.com/tinylog.git`, pinned to the commit `3f1c2a9d5b7e8f60112233445566778899aabbcc`, make it available, and link its target `tinylog::tinylog` to `agent`. The check gives CMake a local copy, so nothing is downloaded. Wanted: `main.cpp` and `tinylog.cpp` both get `-Ivendor/tinylog/include`.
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

  write("vendor/tinylog/CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(tinylog LANGUAGES CXX)
  add_library(tinylog STATIC tinylog.cpp)
  add_library(tinylog::tinylog ALIAS tinylog)
  target_include_directories(tinylog PUBLIC include)
  """)
  write("vendor/tinylog/tinylog.cpp", "")
  write("main.cpp", "")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(agent LANGUAGES CXX)
  add_executable(agent main.cpp)
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
      " -DFETCHCONTENT_SOURCE_DIR_TINYLOG=%CD%/vendor/tinylog")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  main.cpp: -Ivendor/tinylog/include
  tinylog.cpp: -Ivendor/tinylog/include
  ```

### F-Q32
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: `find_package(Foo)` finds nothing, although Foo is installed. Which `cmake` option shows every place CMake searched?
- options: A) `--log-level=ERROR` B) `--build build -v` C) `--debug-find-pkg=Foo` D) `-N -LA`

### F-Q33
- subtopic: ST17
- type: explain
- difficulty: 3
- question: Name the files that an installed library package with a DLL consists of on Windows, and the purpose of each one.

### F-Q34
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: Why should the alias in your build (`add_library(logo::logo ALIAS logo)`) and the namespace in `install(EXPORT … NAMESPACE logo::)` give the same name?
- options: A) Consumers write the same `target_link_libraries` line, whether the library is a subdirectory or an installed package B) CMake refuses other names C) The linker needs the name D) The DLL gets this file name

## Answer Key

### F-Q1
- answer: `cmake --build build --target docs` builds only that target and what it depends on [S004].
- accept: cmake --build build --target docs | cmake --build build -t docs | cmake --build build --target=docs
- grading: 1 = an accepted command; 0 = a configure command or `ninja docs` without `cmake --build`.

### F-Q2
- answer: False. This command runs only the configure and generate steps; compiling happens in the build step, `cmake --build build` [S004].
- grading: 1 = False; 0 = True.

### F-Q3
- answer: For debugging: a Visual Studio generator; it sets up its own compiler environment, so any terminal works [S005][S031]. For `compile_commands.json`: Ninja with `CMAKE_EXPORT_COMPILE_COMMANDS=ON`, which only Ninja and Makefile generators write; Ninja needs the Developer PowerShell for VS (or vcvars) [S008][S031]. Not one tree: the generator is fixed for a build tree, so use two folders, for example `build-vs` and `build-ninja` [S004][S005].
- grading: 1 = VS generator for debugging in any terminal, Ninja in the developer prompt for compile_commands.json, two build trees; 0.5 = two of the three parts; 0 = one generator for both in one tree.

### F-Q4
- answer: C. `get_property(multi GLOBAL PROPERTY GENERATOR_IS_MULTI_CONFIG)` tells it directly [S005]. `CMAKE_BUILD_TYPE` can be empty with a single-config generator and set with a multi-config one, `WIN32` says nothing about the generator [S005].
- grading: 1 = C; 0 otherwise.

### F-Q5
- answer: 3.5. CMake 4.0 made a minimum below 3.5 an error [S006][S025].
- accept: 3.5 | 3.5.0
- grading: 1 = 3.5; 0 otherwise (3.10 is only the warning limit).

### F-Q6
- answer: A. The lower number is the oldest CMake that may configure the project; the upper number sets the policies: all policies up to 4.4 are NEW. A newer CMake is still allowed [S006].
- grading: 1 = A; 0 otherwise.

### F-Q7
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

  write("table.cmake", r"""
  set(names zlib fmt "my lib")
  set(versions 1.3 11.0 0.2)
  # --- your CMake code ---
  set(parts)
  foreach(name version IN ZIP_LISTS names versions)
    if(version VERSION_GREATER_EQUAL 1.0)
      list(APPEND parts "${name}=${version}")
    endif()
  endforeach()
  list(JOIN parts ", " text)
  # --- check (do not change) ---
  message(STATUS "${text}")
  """)
  run("cmake -P table.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `foreach(name version IN ZIP_LISTS names versions)` walks both lists in parallel [S002]. `if(version VERSION_GREATER_EQUAL 1.0)` compares as versions [S025]. `list(APPEND parts "${name}=${version}")` with quotes, so `my lib` stays one element, and `list(JOIN parts ", " text)` [S002][S001].
- hint: `foreach` can walk two lists at once; look at `ZIP_LISTS`.
- grading: 1 = wanted output with list commands; 0.5 = right output with an index loop and `list(GET)` but a comparison that is not a version comparison, or a hand-made join that leaves a trailing comma; 0 = the lists written out by hand.

### F-Q8
- answer: B. `VERSION_GREATER` compares component by component, so 1.10 > 1.9 [S025]. `GREATER` compares numbers (1.10 < 1.9), `STRGREATER` compares text; measured on CMake 4.4.4, `if("1.10" GREATER "1.9")` is false.
- grading: 1 = B; 0 otherwise.

### F-Q9
- answer: PARENT_SCOPE [S001].
- accept: PARENT_SCOPE
- grading: 1 = PARENT_SCOPE; 0 otherwise (CACHE writes a cache entry, not the caller's variable).

### F-Q10
- answer: top. The macro is pasted into `f`, so its `set(v A)` writes into the scope of `f`; the function's scope ends with `f`, and the caller keeps its own value [S001]. Measured on CMake 4.4.4: same result.
- accept: top
- grading: 1 = top; 0 = A or empty.

### F-Q11
- answer: D. `FORCE` writes the value into the cache on every configure run, so a `-DLIMIT=…` of the user is overwritten each time; measured on CMake 4.4.4, `-DLIMIT=9` gave 10 [S003][S026].
- grading: 1 = D; 0 otherwise.

### F-Q12
- answer: Any three of: (1) a typo in the name, for example `TOOL_FAST` against `TOOLS_FAST`: CMake warns that manually-specified variables were not used by the project; check with `cmake -N -LA -B build` or a search in CMakeLists.txt [S003][S004][S025]. (2) A normal variable of the same name hides the cache entry: compare `${TOOL_FAST}` with `$CACHE{TOOL_FAST}` in a `message()`, search for `set(TOOL_FAST` [S003][S025]. (3) `set(… CACHE … FORCE)` overwrites it on every run: search for FORCE [S003]. (4) Another build tree is built than the one configured: compare the `-B` folders [S004].
- grading: 1 = three different causes, each with a way to check; 0.5 = three causes without checks, or two with checks; 0 = one cause.

### F-Q13
- answer: True. Without a type, `add_library` makes a STATIC library, or a SHARED one when `BUILD_SHARED_LIBS` is ON [S009].
- grading: 1 = True; 0 = False.

### F-Q14
- answer: INTERFACE. An INTERFACE library has nothing to compile, so it has only usage requirements for its consumers [S009][S010].
- accept: INTERFACE
- grading: 1 = INTERFACE; 0 otherwise.

### F-Q15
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
  project(shop LANGUAGES CXX)
  add_library(money STATIC money.cpp)
  add_library(db STATIC db.cpp)
  add_library(orders STATIC orders.cpp)
  add_executable(shop main.cpp)
  # --- your CMake code ---
  target_include_directories(money PUBLIC money/include)
  target_include_directories(db PUBLIC db/include)
  target_compile_definitions(db PRIVATE DB_POOL=8 INTERFACE DB_CLIENT)
  target_include_directories(orders PUBLIC orders/include)
  target_link_libraries(orders PUBLIC money PRIVATE db)
  target_link_libraries(shop PRIVATE orders)
  """)
  for name in ("money", "db", "orders", "main"):
      write(name + ".cpp", "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: Each library gives its own `include` folder PUBLIC, because these are its public headers [S009][S010]. `db`: `PRIVATE DB_POOL=8` and `INTERFACE DB_CLIENT` (consumers only) [S009]. `orders` links `money` PUBLIC (its public header includes `money`'s) and `db` PRIVATE (only `orders.cpp` uses it), so `main.cpp` gets nothing of `db` [S009]. `shop` links `orders` PRIVATE.
- hint: Decide for each link: does the public header of `orders` need it, or only `orders.cpp`?
- grading: 1 = wanted output with `target_*` commands and a keyword on every link; 0.5 = right output except that `main.cpp` sees `db`, or a missing keyword; at most 0.5 for directory-wide commands that print the right text; 0 = `DB_POOL` reaches another target.

### F-Q16
- answer: B. Used only in a .cpp file: PRIVATE; the consumers do not get zlib's include directories, but CMake still passes a static zlib to the linker of the program [S009].
- grading: 1 = B; 0 otherwise.

### F-Q17
- answer: EXCLUDE_FROM_ALL. The targets of that directory are built only when something depends on them [S011][S009].
- accept: EXCLUDE_FROM_ALL
- grading: 1 = EXCLUDE_FROM_ALL; 0.5 = SYSTEM with a remark about warnings (another purpose); 0 otherwise.

### F-Q18
- answer: C. The documentation still recommends against GLOB for sources: `CONFIGURE_DEPENDS` may not work reliably with every generator, and even then it costs a check on every build [S028].
- grading: 1 = C; 0 otherwise.

### F-Q19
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
  project(service LANGUAGES NONE)
  set(SERVICE_PORT 8080)
  # --- your CMake code ---
  file(GENERATE OUTPUT "service-$<CONFIG>.ini"
    CONTENT "port=${SERVICE_PORT}\nlog=$<IF:$<CONFIG:Debug>,verbose,errors>\n")
  """)
  # --- check (do not change) ---
  run('cmake -S . -B build -G "Ninja Multi-Config"')
  show("build/service-Debug.ini")
  show("build/service-Release.ini")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `file(GENERATE OUTPUT "service-$<CONFIG>.ini" CONTENT "port=${SERVICE_PORT}\nlog=$<IF:$<CONFIG:Debug>,verbose,errors>\n")`. `${SERVICE_PORT}` is replaced while CMakeLists.txt runs; the generator expressions are evaluated in the generate step, once per configuration, so the `$<CONFIG>` in the name makes one file per configuration [S012].
- hint: The output name may contain a generator expression too.
- grading: 1 = both files with the wanted content from one call; 0.5 = two `file(GENERATE)` calls or `$<$<CONFIG:Debug>:verbose>` without the `errors` part; 0 = `if(CMAKE_BUILD_TYPE …)` or `configure_file`.

### F-Q20
- answer: False. While CMakeLists.txt runs, generator expressions are plain text; they are evaluated only in the generate step [S012]. Measured on CMake 4.4.4, `if($<CONFIG:Debug>)` is silently false.
- grading: 1 = False; 0 = True.

### F-Q21
- answer: A. `MSVC_RUNTIME_LIBRARY` chooses the runtime per target, for example `MultiThreaded$<$<CONFIG:Debug>:Debug>`, instead of `/MT` written by hand; mixing runtimes between a library and its consumer is a classic link problem [S010].
- grading: 1 = A; 0 otherwise.

### F-Q22
- answer: target_compile_features, for example `target_compile_features(lib PUBLIC cxx_std_20)`, meaning "at least C++20" [S010].
- accept: target_compile_features
- grading: 1 = target_compile_features; 0 otherwise (`set_target_properties` with `CXX_STANDARD` takes a number, not `cxx_std_20`).

### F-Q23
- answer: DEPENDS. The command runs again if its output is missing or one of these files is newer [S015].
- accept: DEPENDS
- grading: 1 = DEPENDS; 0 otherwise.

### F-Q24
- answer: (a) `configure_file`: runs in the configure step, replaces `@PROJECT_VERSION@`, and the version is known then [S026][S025]. (b) `file(GENERATE)`: runs in the generate step, evaluates generator expressions such as `$<CONFIG>` and writes one file per configuration [S012]. (c) `add_custom_command(OUTPUT …)` with the schema and the generator in `DEPENDS`: runs in the build step, and only when the schema or the generator changed [S015].
- grading: 1 = all three tools with a reason each (step or what it can evaluate); 0.5 = three tools without reasons, or two with reasons; 0 = fewer than two right.

### F-Q25
- answer: D. `WINDOWS_EXPORT_ALL_SYMBOLS` exports the functions, but global data used by the consumer still needs `__declspec(dllimport)` in its declaration [S013].
- grading: 1 = D; 0 otherwise.

### F-Q26
- answer: RUNTIME. On Windows it covers programs and DLLs; ARCHIVE covers static libraries and import libraries [S022].
- accept: RUNTIME
- grading: 1 = RUNTIME; 0 = LIBRARY or ARCHIVE.

### F-Q27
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

  write("check_data.cmake", r"""
  if(NOT "$ENV{STORE_DATA}" STREQUAL "samples")
    message(FATAL_ERROR "STORE_DATA is not set")
  endif()
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(store LANGUAGES NONE)
  enable_testing()
  # --- your CMake code ---
  add_test(NAME store.read
    COMMAND ${CMAKE_COMMAND} -P "${CMAKE_CURRENT_SOURCE_DIR}/check_data.cmake")
  set_tests_properties(store.read PROPERTIES ENVIRONMENT "STORE_DATA=samples" LABELS data TIMEOUT 10)
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build --output-on-failure")
  run("ctest --test-dir build --print-labels")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `add_test(NAME store.read COMMAND ${CMAKE_COMMAND} -P "${CMAKE_CURRENT_SOURCE_DIR}/check_data.cmake")` [S020][S004]. `set_tests_properties(store.read PROPERTIES ENVIRONMENT "STORE_DATA=samples" LABELS data TIMEOUT 10)`: `ENVIRONMENT` is set only for this test, `LABELS` allows `ctest -L data`, `TIMEOUT` is in seconds [S020].
- hint: One `add_test` and one `set_tests_properties` with three properties.
- grading: 1 = wanted output with all three properties; 0.5 = test passes but the label or the time limit is missing; 0 = the environment variable set outside the test, or no test.

### F-Q28
- answer: B. After the program is built, `gtest_discover_tests` asks it for its cases and registers each one as a CTest test [S021].
- grading: 1 = B; 0 otherwise.

### F-Q29
- answer: `cmake --preset dev`, `cmake --build --preset dev`, `ctest --preset dev` [S007]. Into `CMakeUserPresets.json`: her own presets, for example local paths, a private toolchain or an extra variant, inheriting from the shared presets [S007]. Not: the shared team settings, which stay in `CMakePresets.json`; and the user file is not committed to Git [S007].
- grading: 1 = three right commands and what belongs (personal) and does not belong (shared, not committed) in the user file; 0.5 = commands right but the user file unclear, or the reverse; 0 = commands with `-S . -B` and all options by hand.

### F-Q30
- answer: `${presetName}`, for example `"binaryDir": "${sourceDir}/out/${presetName}"` [S007].
- accept: ${presetName} | presetName
- grading: 1 = presetName; 0.5 = `${sourceDir}` with the remark that it is the source folder (wrong macro); 0 otherwise.

### F-Q31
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

  write("vendor/tinylog/CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(tinylog LANGUAGES CXX)
  add_library(tinylog STATIC tinylog.cpp)
  add_library(tinylog::tinylog ALIAS tinylog)
  target_include_directories(tinylog PUBLIC include)
  """)
  write("vendor/tinylog/tinylog.cpp", "")
  write("main.cpp", "")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(agent LANGUAGES CXX)
  add_executable(agent main.cpp)
  # --- your CMake code ---
  include(FetchContent)
  FetchContent_Declare(tinylog
    GIT_REPOSITORY https://example.com/tinylog.git
    GIT_TAG 3f1c2a9d5b7e8f60112233445566778899aabbcc)
  FetchContent_MakeAvailable(tinylog)
  target_link_libraries(agent PRIVATE tinylog::tinylog)
  """)
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
      " -DFETCHCONTENT_SOURCE_DIR_TINYLOG=%CD%/vendor/tinylog")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `include(FetchContent)`, `FetchContent_Declare(tinylog GIT_REPOSITORY … GIT_TAG <commit>)` with a full commit hash, so the build is reproducible, then `FetchContent_MakeAvailable(tinylog)` and `target_link_libraries(agent PRIVATE tinylog::tinylog)` [S018]. The check sets `FETCHCONTENT_SOURCE_DIR_TINYLOG`, which replaces the download with a local folder [S018]. The library is built as part of the project, with its flags [S018].
- hint: Three FetchContent lines (include, declare, make available) and one link.
- grading: 1 = wanted output, commit pinned, link with keyword; 0.5 = a branch name such as `main` instead of the commit, or a missing keyword; 0 = `find_package` or `add_subdirectory` of the vendor folder.

### F-Q32
- answer: C. `--debug-find-pkg=Foo` prints every candidate path that `find_package(Foo)` tried [S004][S008]. Results are cached, so after a repair use `-U` or `--fresh` if the miss stays [S017].
- grading: 1 = C; 0 otherwise.

### F-Q33
- answer: The headers in `include/`, so consumers can compile [S022]. The `.dll` in `bin/` (RUNTIME), needed at run time [S022][S013]. The import library `.lib` in `lib/` (ARCHIVE), needed to link [S022][S013]. The targets file(s) written by `install(EXPORT)`, for example `logoTargets.cmake`, which define the imported target `logo::logo` with its paths and usage requirements [S023]. `logoConfig.cmake`, which `find_package` looks for; it calls `find_dependency` for public dependencies and includes the targets file [S023][S017]. `logoConfigVersion.cmake`, which decides whether the requested version fits [S023].
- grading: 1 = headers, .dll, .lib, targets file, config file and version file, each with a purpose; 0.5 = four or five of them with purposes, or all without purposes; 0 = fewer than three.

### F-Q34
- answer: A. With the same name, `target_link_libraries(app PRIVATE logo::logo)` works unchanged whether `logo` comes from `add_subdirectory`/FetchContent or from `find_package` [S026][S027][S023].
- grading: 1 = A; 0 otherwise.
