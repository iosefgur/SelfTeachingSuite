# Week 2 review — CMake, mixed questions (day 9)

Covers the whole course so far, with two thirds of the questions on generated files, DLLs, tests, presets, dependencies and
packages (ST12–ST17). 18 questions, about 43 minutes. Pass mark 70 %.
Plan about 1 minute for a multiple-choice question, 1.25 for a short answer, 3 for an "explain" question and 5 for an exercise.
In open answers, a command without the reason earns at most 0.5.

**How the exercises work.** Each exercise is a Python program that drives the real `cmake` and `ctest` in a temporary folder.
Nothing is compiled, and no compiler is needed. The first 35 to 60 lines are the harness. Scroll to the marked block
(`your CMake code` or `your JSON`) and change nothing else. Without a Run button, write down only the lines of the marked
block: the question describes all given files and the wanted result.

## Questions

### W2-Q1
- subtopic: ST14
- type: mcq
- difficulty: 2
- question: A test has the property `WILL_FAIL TRUE`. Its program ends with exit code 3. What does `ctest` report for it?
- options: A) Failed B) Skipped C) Passed D) Not Run

### W2-Q2
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: python
- question: The script `tag.cmake` (in the source tree) reads the file `IN`, and writes `TAG(text)` into the file `OUT`; all three are given with `-D`. Build a chain of two custom commands: `model.ast` is made from `model.txt` with `TAG=parse`, and `model.bin` is made from `model.ast` with `TAG=pack`. Both outputs go into the build tree. A custom target `bundle` makes sure that `model.bin` is up to date. The variables `src` (source directory) and `bin` (build directory) are given. A change of `model.txt` **or** of `tag.cmake` must reach `model.bin`. The check builds `bundle` with `v1` and `v2` in `model.txt`, then changes the script to write `TAG<text>`; wanted contents of `model.bin`: `pack(parse(v1))`, `pack(parse(v2))`, `pack<parse<v2>>`.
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

  write("tag.cmake", r"""
  file(READ "${IN}" text)
  string(STRIP "${text}" text)
  file(WRITE "${OUT}" "${TAG}(${text})")
  """)
  write("model.txt", "v1")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(chain LANGUAGES NONE)
  set(src "${CMAKE_CURRENT_SOURCE_DIR}")
  set(bin "${CMAKE_CURRENT_BINARY_DIR}")
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  for text in ("v1", "v2"):
      write("model.txt", text)
      run("cmake --build build --target bundle")
      show("build/model.bin")
  write("tag.cmake", open("tag.cmake").read().replace("(${text})", "<${text}>"))
  run("cmake --build build --target bundle")
  show("build/model.bin")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  pack(parse(v1))
  pack(parse(v2))
  pack<parse<v2>>
  ```

### W2-Q3
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: A new `codec.dll` lies in the folder of `player.exe`; an old `codec.dll` lies in a folder that is on PATH. The program does not use any special loading call. Which DLL does Windows load when `player.exe` starts?
- options: A) The one in the folder of the program B) The one on PATH C) The one with the newer date D) None: the start fails because there are two

### W2-Q4
- subtopic: ST17
- type: short
- difficulty: 2
- question: The build tree `build` was made with a multi-config generator. Write the command that installs the Release build into the folder `dist`.

### W2-Q5
- subtopic: ST15
- type: explain
- difficulty: 3
- question: The CI script of a project has 14 lines of `cmake` and `ctest` options. The developers cannot reproduce its errors on their PCs. What do you propose, and what is gained? Mention one thing that your proposal does not do on Windows.

### W2-Q6
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: python
- question: The INTERFACE library `backup` may use the package `fastzip` (config mode, target `fastzip::fastzip`), but must also work without it. If the package is found: link it to `backup` and define `BACKUP_ZIP=1` for the consumers of `backup`. If it is not found: define `BACKUP_ZIP=0`. Neither case may stop CMake or print a warning. The check configures once without and once with `CMAKE_PREFIX_PATH` pointing to the package and prints the definitions that `backup` gives its consumers; wanted: `BACKUP_ZIP=0`, then `BACKUP_ZIP=1;FASTZIP_DLL` (the second definition comes from the package itself).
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

  write("sdk/lib/cmake/fastzip/fastzipConfig.cmake", r"""
  add_library(fastzip::fastzip INTERFACE IMPORTED)
  set_target_properties(fastzip::fastzip PROPERTIES INTERFACE_COMPILE_DEFINITIONS FASTZIP_DLL)
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(backup LANGUAGES NONE)
  add_library(backup INTERFACE)
  # --- your CMake code ---

  # --- check (do not change) ---
  file(GENERATE OUTPUT defs.txt CONTENT "$<TARGET_PROPERTY:backup,INTERFACE_COMPILE_DEFINITIONS>")
  """)
  run("cmake -S . -B plain -G Ninja")
  show("plain/defs.txt")
  run("cmake -S . -B with_sdk -G Ninja -DCMAKE_PREFIX_PATH=%CD%/sdk")
  show("with_sdk/defs.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  BACKUP_ZIP=0
  BACKUP_ZIP=1;FASTZIP_DLL
  ```

### W2-Q7
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: You want to see the complete compiler command lines while a project is built. Which command shows them?
- options: A) `cmake -S . -B build --trace` B) `cmake -N -LA -B build` C) `ctest -V` D) `cmake --build build -v`

### W2-Q8
- subtopic: ST05
- type: short
- difficulty: 1
- question: A function is called with more arguments than it has named parameters. Which variable holds the arguments that have no parameter name?

### W2-Q9
- subtopic: ST12
- type: true-false
- difficulty: 2
- question: "A file written with `file(GENERATE OUTPUT …)` can be read with `file(READ …)` in the next line of the same CMakeLists.txt."

### W2-Q10
- subtopic: ST17
- type: explain
- difficulty: 3
- question: Your installed package works on your own PC. On another PC its users get include paths below `D:/work/foo`, a folder that exists only on your PC. Where does this path come from, and how do you build a package that can be moved to any folder?

### W2-Q11
- subtopic: ST03
- type: true-false
- difficulty: 2
- question: "With CMake 4.4 you can still get the old behaviour of policy CMP0054 by writing `cmake_policy(SET CMP0054 OLD)`."

### W2-Q12
- subtopic: ST07
- type: mcq
- difficulty: 1
- question: What is an IMPORTED target?
- options: A) A copy of one of your targets in another directory B) A target for something that was built elsewhere; CMake has no rules to build it C) A library that CMake downloads at configure time D) Any target made by `add_subdirectory`

### W2-Q13
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: python
- question: Three tests are registered and must not be changed: `cli.version` prints `cli 3.1 (beta)` with exit code 0, `cli.bad_option` ends with a non-zero exit code on purpose, and `cli.print` prints `no printer found`. Set test properties so that `cli.version` passes only when the output contains a version 3.x (3, a dot, digits), `cli.bad_option` passes because it fails, and `cli.print` is reported as skipped when its output says `no printer`. Wanted: tests 1 and 2 passed, test 3 skipped, "100% tests passed out of 3".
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
  project(cli LANGUAGES NONE)
  enable_testing()
  add_test(NAME cli.version COMMAND ${CMAKE_COMMAND} -E echo "cli 3.1 (beta)")
  add_test(NAME cli.bad_option COMMAND ${CMAKE_COMMAND} -E false)
  add_test(NAME cli.print COMMAND ${CMAKE_COMMAND} -E echo "no printer found")
  # --- your CMake code ---

  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
      Start 1: cli.version
  1/3 Test #1: cli.version ......................   Passed
      Start 2: cli.bad_option
  2/3 Test #2: cli.bad_option ...................   Passed
      Start 3: cli.print
  3/3 Test #3: cli.print ........................***Skipped
  100% tests passed out of 3
  The following tests did not run:
  	  3 - cli.print (Skipped)
  ```

### W2-Q14
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: python
- question: `CMakePresets.json` (schema version 6) has one configure preset `dev` (Ninja, build tree `build`). Complete the file before its last brace: a build preset `dev` and a test preset `dev`, both using the configure preset `dev`, and a workflow preset `ci` that runs configure, build and test, in this order. The check runs `cmake --workflow --preset ci`; wanted: three workflow steps, the custom target prints `built`, and the test `smoke` passes.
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
  project(flow LANGUAGES NONE)
  enable_testing()
  add_custom_target(hello ALL COMMAND ${CMAKE_COMMAND} -E echo "built")
  add_test(NAME smoke COMMAND ${CMAKE_COMMAND} -E true)
  """)
  # --- your JSON goes before the last brace ---
  write("CMakePresets.json", r"""
  {
    "version": 6,
    "configurePresets": [
      { "name": "dev", "generator": "Ninja", "binaryDir": "${sourceDir}/build" }
    ]

  }
  """)
  # --- check (do not change) ---
  run("cmake --workflow --preset ci")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  Executing workflow step 1 of 3: configure preset "dev"
  Executing workflow step 2 of 3: build preset "dev"
  built
  Executing workflow step 3 of 3: test preset "dev"
      Start 1: smoke
  1/1 Test #1: smoke ............................   Passed
  100% tests passed out of 1
  ```

### W2-Q15
- subtopic: ST09
- type: explain
- difficulty: 3
- question: A project has one CMakeLists.txt of 600 lines: a library, two programs and the tests, all sources collected with `file(GLOB …)`, and `include_directories(...)` at the top. Propose a directory structure and three concrete changes, each with its reason.

### W2-Q16
- subtopic: ST08
- type: short
- difficulty: 2
- question: `core` has `target_compile_definitions(core PRIVATE CACHE_SIZE=8)`. `net` links `core` PUBLIC, and `app` links `net` PRIVATE. How many of the three targets are compiled with `CACHE_SIZE`? Give the number.

### W2-Q17
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: After `find_package(fmt CONFIG REQUIRED)`, why should you link `fmt::fmt` instead of using `${FMT_LIBRARIES}` and `${FMT_INCLUDE_DIRS}`?
- options: A) The target brings its include directories, definitions and own dependencies with it B) A target is always linked statically C) Variables of packages are forbidden in CMake 4 D) With a target you do not need `find_package`

### W2-Q18
- subtopic: ST13
- type: explain
- difficulty: 3
- question: One project builds `codec` (SHARED) and `codec_static` (STATIC) from the same sources. `generate_export_header(codec)` is called once, and both targets use the generated header. Programs linked with `codec` work. Programs linked with `codec_static` stop with unresolved symbols whose names start with `__imp_`. Explain and repair.

## Answer Key

### W2-Q1
- answer: C. `WILL_FAIL` inverts the result: a non-zero exit code counts as passed [S020].
- grading: 1 = C; 0 otherwise.

### W2-Q2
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

  write("tag.cmake", r"""
  file(READ "${IN}" text)
  string(STRIP "${text}" text)
  file(WRITE "${OUT}" "${TAG}(${text})")
  """)
  write("model.txt", "v1")
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(chain LANGUAGES NONE)
  set(src "${CMAKE_CURRENT_SOURCE_DIR}")
  set(bin "${CMAKE_CURRENT_BINARY_DIR}")
  # --- your CMake code ---
  add_custom_command(OUTPUT "${bin}/model.ast"
    COMMAND ${CMAKE_COMMAND} "-DIN=${src}/model.txt" "-DOUT=${bin}/model.ast" -DTAG=parse -P "${src}/tag.cmake"
    DEPENDS "${src}/model.txt" "${src}/tag.cmake" VERBATIM)
  add_custom_command(OUTPUT "${bin}/model.bin"
    COMMAND ${CMAKE_COMMAND} "-DIN=${bin}/model.ast" "-DOUT=${bin}/model.bin" -DTAG=pack -P "${src}/tag.cmake"
    DEPENDS "${bin}/model.ast" "${src}/tag.cmake" VERBATIM)
  add_custom_target(bundle DEPENDS "${bin}/model.bin")
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  for text in ("v1", "v2"):
      write("model.txt", text)
      run("cmake --build build --target bundle")
      show("build/model.bin")
  write("tag.cmake", open("tag.cmake").read().replace("(${text})", "<${text}>"))
  run("cmake --build build --target bundle")
  show("build/model.bin")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: Two `add_custom_command(OUTPUT …)` rules, each with `COMMAND ${CMAKE_COMMAND} -DIN=… -DOUT=… -DTAG=… -P tag.cmake`, `DEPENDS` and `VERBATIM` [S015][S004]. The first lists `model.txt` **and** `tag.cmake` in `DEPENDS`; the second lists `model.ast` (the output of the first rule, which creates the chain) **and** `tag.cmake` [S015]. A command runs only if a target of the same directory uses its output, so `add_custom_target(bundle DEPENDS …/model.bin)` is needed [S015].
- hint: A rule runs again when a file in its `DEPENDS` is newer than its output. Which files does each rule read?
- grading: 1 = all three wanted lines, both rules with the script in DEPENDS, a custom target that depends on the last output; 0.5 = the first two lines right but the script change not seen (script missing in DEPENDS), or `add_custom_target` with commands instead of rules (runs every time); 0 = `execute_process` or `configure_file` at configure time.

### W2-Q3
- answer: A. In the standard search order the folder of the application comes before the system folders, the current folder and PATH [S013].
- grading: 1 = A; 0 otherwise.

### W2-Q4
- answer: `cmake --install build --config Release --prefix dist`. A multi-config tree needs `--config`; measured on CMake 4.4.4, without it Ninja Multi-Config installed Debug [S004][S032]. `--prefix` chooses the target folder without a new configure run [S004][S032].
- accept: cmake --install build --config Release --prefix dist | cmake --install build --prefix dist --config Release | cmake --install build --config=Release --prefix=dist | cmake --install build --prefix=dist --config=Release
- grading: 1 = an accepted command; 0.5 = `--prefix dist` without `--config Release`; 0 = `cmake --build … --target install` without a reason, or a new configure run.

### W2-Q5
- answer: Put the settings into `CMakePresets.json`, committed to Git: a configure, a build and a test preset, and a workflow preset `ci` that runs them in order [S007]. CI and every developer run the same single line `cmake --workflow --preset ci` [S007][S024]. Gains: identical options everywhere, changes are reviewed in Git, personal paths go into `CMakeUserPresets.json`, which is not committed [S007]. Not done: a preset does not open the developer environment; with Ninja on Windows the developer prompt is still needed, while the Visual Studio generator sets up its own [S024][S005].
- grading: 1 = presets with a workflow preset, one common command, a real gain, and the developer-prompt limit; 0.5 = presets without the workflow idea or without the limit; 0 = "write a longer script" or a batch file only.

### W2-Q6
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

  write("sdk/lib/cmake/fastzip/fastzipConfig.cmake", r"""
  add_library(fastzip::fastzip INTERFACE IMPORTED)
  set_target_properties(fastzip::fastzip PROPERTIES INTERFACE_COMPILE_DEFINITIONS FASTZIP_DLL)
  """)
  write("CMakeLists.txt", r"""
  cmake_minimum_required(VERSION 3.25...4.4)
  project(backup LANGUAGES NONE)
  add_library(backup INTERFACE)
  # --- your CMake code ---
  find_package(fastzip CONFIG QUIET)
  if(fastzip_FOUND)
    target_link_libraries(backup INTERFACE fastzip::fastzip)
    target_compile_definitions(backup INTERFACE BACKUP_ZIP=1)
  else()
    target_compile_definitions(backup INTERFACE BACKUP_ZIP=0)
  endif()
  # --- check (do not change) ---
  file(GENERATE OUTPUT defs.txt CONTENT "$<TARGET_PROPERTY:backup,INTERFACE_COMPILE_DEFINITIONS>")
  """)
  run("cmake -S . -B plain -G Ninja")
  show("plain/defs.txt")
  run("cmake -S . -B with_sdk -G Ninja -DCMAKE_PREFIX_PATH=%CD%/sdk")
  show("with_sdk/defs.txt")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `find_package(fastzip CONFIG QUIET)` without `REQUIRED`: a missing package is no error, and `QUIET` suppresses the warning; then branch on `fastzip_FOUND` [S017]. In the found case link `fastzip::fastzip` and define `BACKUP_ZIP=1`, both INTERFACE because `backup` is an INTERFACE library; otherwise only `BACKUP_ZIP=0` [S009][S017]. The `FASTZIP_DLL` definition reaches `backup`'s consumers through the imported target [S017].
- hint: Without `REQUIRED`, `find_package` sets `<name>_FOUND` and lets you decide.
- grading: 1 = both wanted lines, no `REQUIRED`, branch on `fastzip_FOUND`, link the imported target; 0.5 = right logic but a warning in the plain run (no `QUIET`), or definitions set with `add_definitions`; 0 = `REQUIRED` or no branch.

### W2-Q7
- answer: D. `cmake --build build -v` (verbose) makes the native tool print every command line [S004][S031]. `--trace` shows CMake's own commands, `-N -LA` lists the cache, `ctest -V` shows test output [S004][S008][S020].
- grading: 1 = D; 0 otherwise.

### W2-Q8
- answer: ARGN holds the arguments after the last named parameter [S001].
- accept: ARGN | ${ARGN}
- grading: 1 = ARGN; 0.5 = ARGV (all arguments, not only the extra ones); 0 otherwise.

### W2-Q9
- answer: False. `file(GENERATE)` writes its file in the generate step, after all of CMakeLists.txt has run; during the configure step the file does not exist yet [S012][S025].
- grading: 1 = False; 0 = True.

### W2-Q10
- answer: The path is an absolute path of your PC in the interface of the exported target, for example `target_include_directories(foo PUBLIC D:/work/foo/include)` or `${CMAKE_CURRENT_SOURCE_DIR}/include` without a wrapper; `install(EXPORT)` writes it into the targets file as it is [S023][S009]. Repair: `$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>` for the build and `$<INSTALL_INTERFACE:include>`, which is relative to the install prefix [S009][S023]. Dependencies as imported targets (`fmt::fmt`), found again with `find_dependency`, not as paths [S023][S017]. Measured on CMake 4.4.4, CMake even refuses an include path of the source tree in an exported target.
- grading: 1 = absolute path in the exported interface **and** BUILD_INTERFACE/INSTALL_INTERFACE relative to the prefix; 0.5 = only one part, or "use relative paths" without the generator expressions; 0 = "install into the same folder on every PC".

### W2-Q11
- answer: False. CMake 4.0 removed the OLD behaviour of CMP0000 to CMP0065; CMP0054 is among them, and `cmake_policy(SET CMP0054 OLD)` is an error [S032][S006]. Measured on CMake 4.4.4: "may not be set to OLD behavior".
- grading: 1 = False; 0 = True.

### W2-Q12
- answer: B. An IMPORTED target stands for a file built elsewhere, for example by a package; it carries properties but no build rules [S009].
- grading: 1 = B; 0 otherwise.

### W2-Q13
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
  project(cli LANGUAGES NONE)
  enable_testing()
  add_test(NAME cli.version COMMAND ${CMAKE_COMMAND} -E echo "cli 3.1 (beta)")
  add_test(NAME cli.bad_option COMMAND ${CMAKE_COMMAND} -E false)
  add_test(NAME cli.print COMMAND ${CMAKE_COMMAND} -E echo "no printer found")
  # --- your CMake code ---
  set_tests_properties(cli.version PROPERTIES PASS_REGULAR_EXPRESSION "cli 3\\.[0-9]+")
  set_tests_properties(cli.bad_option PROPERTIES WILL_FAIL TRUE)
  set_tests_properties(cli.print PROPERTIES SKIP_REGULAR_EXPRESSION "no printer")
  """)
  # --- check (do not change) ---
  run("cmake -S . -B build -G Ninja")
  run("ctest --test-dir build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `PASS_REGULAR_EXPRESSION "cli 3\\.[0-9]+"` makes the output, not the exit code, decide [S020]. `WILL_FAIL TRUE` inverts the result of `cli.bad_option` [S020]. `SKIP_REGULAR_EXPRESSION "no printer"` reports `cli.print` as skipped when the text appears [S020]. All with `set_tests_properties(<test> PROPERTIES …)` [S020].
- hint: Three properties: one for a wanted text, one for an expected failure, one for a skip text.
- grading: 1 = the wanted output with the three properties; 0.5 = two of three right, or a pass pattern that also accepts other major versions (for example only `[0-9]`); 0 = tests changed or removed.

### W2-Q14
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
  project(flow LANGUAGES NONE)
  enable_testing()
  add_custom_target(hello ALL COMMAND ${CMAKE_COMMAND} -E echo "built")
  add_test(NAME smoke COMMAND ${CMAKE_COMMAND} -E true)
  """)
  # --- your JSON goes before the last brace ---
  write("CMakePresets.json", r"""
  {
    "version": 6,
    "configurePresets": [
      { "name": "dev", "generator": "Ninja", "binaryDir": "${sourceDir}/build" }
    ]
    , "buildPresets": [ { "name": "dev", "configurePreset": "dev" } ]
    , "testPresets": [ { "name": "dev", "configurePreset": "dev" } ]
    , "workflowPresets": [ { "name": "ci", "steps": [
        { "type": "configure", "name": "dev" },
        { "type": "build", "name": "dev" },
        { "type": "test", "name": "dev" } ] } ]
  }
  """)
  # --- check (do not change) ---
  run("cmake --workflow --preset ci")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `buildPresets` and `testPresets` each with `{ "name": "dev", "configurePreset": "dev" }` [S007]. `workflowPresets` with `{ "name": "ci", "steps": [...] }`, the steps of type `configure`, `build` and `test`, each naming the preset `dev`; the first step of a workflow must be the configure step [S007]. Workflow presets need schema version 6 (CMake 3.25) [S007].
- hint: Each of the three steps is an object with `type` and `name`.
- grading: 1 = wanted output, valid JSON; 0.5 = build and test presets right but the workflow incomplete; 0 = invalid JSON (for example a comment or a trailing comma).

### W2-Q15
- answer: A sample answer, any reasoned layout counts, since directory layout is a convention [S026][S030]: `include/<name>/` and `src/` for the library, `apps/` for the two programs, `tests/`, each with its own CMakeLists.txt called through `add_subdirectory` [S011][S026][S030]. Changes: (1) list the sources by name in `add_library`/`add_executable` or `target_sources`, because a GLOB runs only at configure time and the build does not notice new files [S028]; (2) replace `include_directories` by `target_include_directories` with PUBLIC for the library's public headers and PRIVATE for internal ones, so consumers get exactly what they need [S009][S028]; (3) link with keywords, for example `target_link_libraries(app PRIVATE mylib)`, and put the tests behind `include(CTest)` and `if(BUILD_TESTING)` [S009][S020].
- grading: 1 = a structure with one file per part and three changes, each with a reason (GLOB, directory-wide includes, keywords or tests); 0.5 = structure plus one or two reasoned changes; 0 = only "split the file".

### W2-Q16
- answer: 1. A PRIVATE definition is used only for `core` itself; the PUBLIC link passes on only the usage requirements of `core`, and PRIVATE ones are not among them [S009][S010].
- accept: 1 | one | only core | one, only core
- grading: 1 = 1; 0 = 2 or 3.

### W2-Q17
- answer: A. An imported target carries its usage requirements: include directories, definitions and its own dependencies; the old variables need extra lines and miss what they do not list [S017][S009].
- grading: 1 = A; 0 otherwise.

### W2-Q18
- answer: The export header was made for the DLL: `CODEC_EXPORT` becomes `dllexport` while `codec` is compiled (only then `codec_EXPORTS` is defined) and `dllimport` everywhere else [S013]. `codec_static` and its programs therefore declare the functions as `dllimport`, and the linker looks for `__imp_` names that a static library does not have; measured on CMake 4.4.4: warning C4273, then LNK2019. Repair: `target_compile_definitions(codec_static PUBLIC CODEC_STATIC_DEFINE)`, which makes the macros empty [S013]. PUBLIC, because the programs include the header too; PRIVATE (as in the documentation's example) helps only the library itself (measured on CMake 4.4.4).
- grading: 1 = header made for the DLL says dllimport, the `STATIC_DEFINE` definition, and PUBLIC with its reason; 0.5 = the right definition but PRIVATE, or the cause without the repair; 0 = "build everything as DLLs" without the cause.
