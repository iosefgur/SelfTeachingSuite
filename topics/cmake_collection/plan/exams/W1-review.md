# Week 1 review — CMake, mixed questions (day 5)

Covers ST01–ST11: build model, generators, version and policies, the language, the cache, targets, usage requirements,
structure, generator expressions and compiler settings. 15 questions, about 34 minutes. Pass mark 70 %.
Plan about 1 minute for a multiple-choice question, 1.25 for a short answer, 3 for an "explain" question and 5 for an exercise.
In open answers, a command without the reason earns at most 0.5.

**How the exercises work.** Each exercise is a Python program that drives the real `cmake` in a temporary folder. Nothing is
compiled, and no compiler is needed. The first 35 to 60 lines are the harness. Scroll to the marked block (`your CMake code` or
`your commands`) and change nothing else. Commands run in cmd.exe: use double quotes only. Without a Run button, write down
only the lines of the marked block: the question describes all given files and the wanted result.

## Questions

### W1-Q1
- subtopic: ST01
- type: short
- difficulty: 1
- question: You configured a project with several `-D` options. What is the name of the file in the build tree that keeps these settings for the next runs?

### W1-Q2
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: python
- question: The project `meter` has three targets: `config` (an INTERFACE library, header-only, its headers in `config/include`), `log` (a static library from `log.cpp`) and the program `meter` (from `main.cpp`). `log` uses `config` only inside `log.cpp`, never in its own public header. `log` needs the definition `LOG_BUFFER=4096` for itself only, and its public header needs `LOG_API=2`, also in every file that includes it. `meter` uses `log`. Write the `target_*` lines so that `log.cpp` gets `-DLOG_API=2 -DLOG_BUFFER=4096 -Iconfig/include` and `main.cpp` gets only `-DLOG_API=2`. Use relative paths as shown.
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
  project(meter LANGUAGES CXX)
  add_library(config INTERFACE)
  add_library(log STATIC log.cpp)
  add_executable(meter main.cpp)
  # --- your CMake code ---

  """)
  write("log.cpp", "")
  write("main.cpp", "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  log.cpp: -DLOG_API=2 -DLOG_BUFFER=4096 -Iconfig/include
  main.cpp: -DLOG_API=2
  ```

### W1-Q3
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: A build tree was configured with the generator "Ninja Multi-Config" and no other option. You run plain `cmake --build build`. Which configuration is built?
- options: A) Release B) Debug C) All configurations of the list, one after the other D) None: CMake stops and asks for `--config`

### W1-Q4
- subtopic: ST04
- type: short
- difficulty: 2
- question: After `set(L "a;;b")`, how many times does the body of `foreach(x ${L})` run? Give the number.

### W1-Q5
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: Your project starts with `cmake_minimum_required(VERSION 3.5)`. CMake 4.4 warns that compatibility with versions below 3.10 will be removed. What is the best reaction?
- options: A) Switch off deprecation warnings with `-Wno-deprecated` B) Install CMake 3 next to CMake 4 for this project C) Delete the line, so that CMake uses its own version D) Raise it to a range such as `3.25...4.4` and test the build

### W1-Q6
- subtopic: ST05
- type: explain
- difficulty: 3
- question: A helper is written as `macro(build_it verbose)` and contains `if(verbose)`. The branch is never taken, not even for `build_it(ON)`. Written as a `function` with the same body, it works. Explain the difference, and name one more danger of macros.

### W1-Q7
- subtopic: ST06
- type: exercise
- difficulty: 1
- language: python
- question: The project `cachedemo` contains `set(DEMO_LEVEL 1 CACHE STRING "Compression level")` and prints `level=${DEMO_LEVEL}`. Write three configure commands for one and the same build tree `build`, one per line, with the generator Ninja: (1) configure with level 9; (2) configure again without any option; (3) configure again so that the cache entry is removed and the default from CMakeLists.txt returns. Wanted output: `level=9`, `level=9`, `level=1`.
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
  project(cachedemo LANGUAGES NONE)
  set(DEMO_LEVEL 1 CACHE STRING "Compression level")
  message(STATUS "level=${DEMO_LEVEL}")
  """)
  # --- your commands, one per line ---
  run(r"""

  """)

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- level=9
  -- level=9
  -- level=1
  ```

### W1-Q8
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: What is special about a library made with `add_library(parts OBJECT a.cpp b.cpp)`?
- options: A) The sources are compiled, but no archive is made; the object files go into the targets that use it B) It is loaded at run time and cannot be linked C) It has no sources and builds nothing D) It is always built as a DLL on Windows

### W1-Q9
- subtopic: ST08
- type: true-false
- difficulty: 2
- question: "`target_link_libraries(net core)`, written without a keyword, hides `core` from the consumers of `net`."

### W1-Q10
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: A vendored library is added with `add_subdirectory(third_party/json SYSTEM)`. What is `SYSTEM` for?
- options: A) The library is installed into the Windows system folder B) Only an administrator can build it C) Its include directories count as system include directories, so your strict warnings stay quiet about its headers D) Its headers are searched before your own headers

### W1-Q11
- subtopic: ST10
- type: short
- difficulty: 2
- question: Write the generator expression that gives the text `PROFILE` in RelWithDebInfo builds and nothing in all other configurations.

### W1-Q12
- subtopic: ST11
- type: explain
- difficulty: 2
- question: An old top-level CMakeLists.txt contains `set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} /W4 /std:c++20")`. Name two disadvantages of this line and write the target-based replacement for a target `app`.

### W1-Q13
- subtopic: ST02
- type: explain
- difficulty: 3
- question: Two colleagues both configure with `-DCMAKE_BUILD_TYPE=Release` and then run `cmake --build build`. One uses the Ninja generator, the other the Visual Studio generator. Only the second one gets a slow program. Explain why, and give the right commands for both of them.

### W1-Q14
- subtopic: ST04
- type: exercise
- difficulty: 3
- language: python
- question: The script `tag.cmake` is run with `cmake -DTAG=<tag> -P tag.cmake`. Write code that splits a tag such as `v2.14.3-rc1` with `MATCHES` into `major` (2) and `minor` (14), and sets `modern` to `yes` from version 2.10 on and to `no` below. A tag without a version, such as `nightly`, gives `major=0 minor=0 modern=no`. The check runs the tags `v2.14.3-rc1`, `v2.9.0` and `nightly`; wanted output: `major=2 minor=14 modern=yes`, `major=2 minor=9 modern=no`, `major=0 minor=0 modern=no`.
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
  # --- your CMake code ---

  # --- check (do not change) ---
  message(STATUS "major=${major} minor=${minor} modern=${modern}")
  """)
  for tag in ("v2.14.3-rc1", "v2.9.0", "nightly"):
      run(f"cmake -DTAG={tag} -P tag.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- major=2 minor=14 modern=yes
  -- major=2 minor=9 modern=no
  -- major=0 minor=0 modern=no
  ```

### W1-Q15
- subtopic: ST06
- type: mcq
- difficulty: 3
- question: CMakeLists.txt contains `set(WITH_SSL ON)` and later `if(WITH_SSL)`. A user configures a new build tree with `-DWITH_SSL=OFF`. Which value does the `if()` see?
- options: A) OFF, because the command line always wins B) ON, because the normal variable hides the cache entry C) CMake stops with an error about two values D) OFF, but only in a new build tree

## Answer Key

### W1-Q1
- answer: CMakeCache.txt. The configure step writes the cache entries into `CMakeCache.txt` in the build tree, and later runs read them again [S003][S004].
- accept: CMakeCache.txt | CMakeCache | build/CMakeCache.txt
- grading: 1 = CMakeCache.txt; 0 = CMakeLists.txt or any other file.

### W1-Q2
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
  project(meter LANGUAGES CXX)
  add_library(config INTERFACE)
  add_library(log STATIC log.cpp)
  add_executable(meter main.cpp)
  # --- your CMake code ---
  target_include_directories(config INTERFACE config/include)
  target_compile_definitions(log PRIVATE LOG_BUFFER=4096 PUBLIC LOG_API=2)
  target_link_libraries(log PRIVATE config)
  target_link_libraries(meter PRIVATE log)
  """)
  write("log.cpp", "")
  write("main.cpp", "")
  # --- check (do not change) ---
  pretend("GNU")
  run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
  flags("build")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `config` gets `target_include_directories(config INTERFACE config/include)`: an INTERFACE library builds nothing, so it can only hand settings to its consumers [S009]. `log` gets `target_compile_definitions(log PRIVATE LOG_BUFFER=4096 PUBLIC LOG_API=2)`: PRIVATE is for the target itself, PUBLIC for itself and its consumers [S009][S010]. `log` links `config` PRIVATE, because only `log.cpp` uses it, so `config/include` does not reach `main.cpp`. `meter` links `log` PRIVATE (any keyword works here, because `meter` has no consumers) [S009].
- hint: Ask for each setting: does only `log.cpp` need it, or also every file that includes the public header of `log`?
- grading: 1 = output as wanted with `target_*` commands, PRIVATE link to `config`, keyword in every `target_link_libraries`; 0.5 = right output but a missing keyword, or `config` linked PUBLIC with an explanation that is otherwise right; at most 0.5 for directory-wide commands such as `include_directories` or `add_definitions` that print the right text; 0 = `main.cpp` gets `LOG_BUFFER` or `config/include`.

### W1-Q3
- answer: B. Without `--config`, Ninja Multi-Config builds the first configuration of its list, which is Debug [S031].
- grading: 1 = B; 0 otherwise.

### W1-Q4
- answer: 2. The unquoted `${L}` is split at every `;`, and empty elements vanish, so the loop sees `a` and `b` [S001][S025].
- accept: 2 | two
- grading: 1 = 2; 0 = 3 or anything else.

### W1-Q5
- answer: D. CMake 4.0 made versions below 3.5 an error and warns below 3.10; the warning announces a future removal [S006][S025]. Raise the minimum to a version you test with, as a range: the course default `3.25...4.4` [S006]. Hiding the warning only postpones the break; deleting the line leaves the project without a stated version and gives an author warning [S032].
- grading: 1 = D; 0 otherwise.

### W1-Q6
- answer: In a macro the parameters are no variables: CMake replaces `${verbose}` in the text, like a C preprocessor macro (analogy) [S001]. `if(verbose)` looks up a variable named `verbose`, which does not exist, so the condition is false; measured on CMake 4.4.4, the function takes the branch for `ON` and the macro does not [S025]. In a function `verbose` is a real variable of its own scope [S001]. More dangers: a `set()` in a macro writes into the caller's scope, and `return()` in a macro leaves the caller [S001][S025].
- grading: 1 = parameter is replaced text, not a variable, so `if()` finds no variable, **and** one more danger (writes into the caller, `return()` leaves the caller); 0.5 = only one of the two parts; 0 = "macros are faster" or no reason.

### W1-Q7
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
  project(cachedemo LANGUAGES NONE)
  set(DEMO_LEVEL 1 CACHE STRING "Compression level")
  message(STATUS "level=${DEMO_LEVEL}")
  """)
  # --- your commands, one per line ---
  run(r"""
  cmake -S . -B build -G Ninja -DDEMO_LEVEL=9
  cmake -S . -B build
  cmake -S . -B build -UDEMO_LEVEL
  """)

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: (1) `cmake -S . -B build -G Ninja -DDEMO_LEVEL=9` writes 9 into the cache, and `set(... CACHE ...)` never overwrites an existing entry [S003]. (2) `cmake -S . -B build` reads the cache again: still 9 [S003]. (3) `cmake -S . -B build -UDEMO_LEVEL` removes the entry, so `set(... CACHE ...)` creates it again with its default 1 [S004]. `--fresh` would also give 1, but it throws away the whole cache [S004].
- hint: The third command removes a single cache entry; look for the option that is the opposite of `-D`.
- grading: 1 = output 9, 9, 1 with `-U` in the third line; 0.5 = `--fresh` or deleting `CMakeCache.txt` in the third step (works, but loses every setting), or `-G Ninja` missing in a later line only; 0 = a new build tree in any step.

### W1-Q8
- answer: A. An OBJECT library compiles its sources but makes no archive; its object files become part of the targets that use it [S009].
- grading: 1 = A; 0 otherwise.

### W1-Q9
- answer: False. Without a keyword the link is transitive: consumers of `net` also get `core` [S009]. Always write a keyword, so that the choice is visible [S009][S028].
- grading: 1 = False; 0 = True.

### W1-Q10
- answer: C. With `SYSTEM` the include directories of the added project are treated as system include directories, so compilers do not warn about its headers [S011].
- grading: 1 = C; 0 otherwise.

### W1-Q11
- answer: `$<$<CONFIG:RelWithDebInfo>:PROFILE>`. The inner `$<CONFIG:RelWithDebInfo>` gives 1 or 0; `$<1:PROFILE>` gives `PROFILE`, `$<0:PROFILE>` gives nothing [S012].
- accept: $<$<CONFIG:RelWithDebInfo>:PROFILE> | $<IF:$<CONFIG:RelWithDebInfo>,PROFILE,>
- grading: 1 = one of the accepted forms; 0.5 = an `if()` block with `CMAKE_BUILD_TYPE` (wrong for multi-config, see the reasons in the course); 0 otherwise.

### W1-Q12
- answer: Disadvantages: the line hits every target of the directory and below, also third-party code added with `add_subdirectory` [S028][S027]; it is written in MSVC spelling only, so GCC or Clang fail [S014][S029]; the language standard is hidden from CMake, so it cannot pass it on to consumers or check it [S010]. Replacement: `target_compile_options(app PRIVATE $<$<CXX_COMPILER_ID:MSVC>:/W4>)` (or a warnings INTERFACE library linked PRIVATE) and `target_compile_features(app PUBLIC cxx_std_20)` [S010][S012].
- grading: 1 = two real disadvantages and both target commands; 0.5 = two disadvantages and only one replacement, or the replacements without reasons; 0 = no target-based replacement.

### W1-Q13
- answer: Ninja is a single-config generator: it reads `CMAKE_BUILD_TYPE` at configure time and builds Release [S005]. Visual Studio is a multi-config generator: the configuration is chosen at build time and `CMAKE_BUILD_TYPE` is silently ignored, so without `--config` it builds its default, Debug [S004][S005]. Right commands: Ninja `cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release` then `cmake --build build`; Visual Studio `cmake -S . -B build -G "Visual Studio 18 2026"` then `cmake --build build --config Release` [S004][S005].
- grading: 1 = single against multi-config, the variable ignored, Debug as the default, and `--config Release` for VS; 0.5 = right commands without the reason, or the reason without the VS command; 0 = "Visual Studio is slower".

### W1-Q14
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
  # --- your CMake code ---
  if(TAG MATCHES "^v([0-9]+)\\.([0-9]+)")
    set(major "${CMAKE_MATCH_1}")
    set(minor "${CMAKE_MATCH_2}")
  else()
    set(major 0)
    set(minor 0)
  endif()
  if("${major}.${minor}" VERSION_GREATER_EQUAL "2.10")
    set(modern yes)
  else()
    set(modern no)
  endif()
  # --- check (do not change) ---
  message(STATUS "major=${major} minor=${minor} modern=${modern}")
  """)
  for tag in ("v2.14.3-rc1", "v2.9.0", "nightly"):
      run(f"cmake -DTAG={tag} -P tag.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: `if(TAG MATCHES "^v([0-9]+)\\.([0-9]+)")` fills `CMAKE_MATCH_1` and `CMAKE_MATCH_2` with the two groups [S025]; `else()` sets both to 0. Compare as versions: `if("${major}.${minor}" VERSION_GREATER_EQUAL "2.10")`, because as numbers 2.9 would be greater than 2.10 [S025][S012]. `TAG` is written without `${}` in `if()`, so it is looked up as a variable [S001].
- hint: `MATCHES` stores the groups of the regular expression in `CMAKE_MATCH_1`, `CMAKE_MATCH_2`, …
- grading: 1 = the three wanted lines, with `MATCHES` and a version comparison; 0.5 = right for the two version tags but wrong for `nightly`, or `GREATER` instead of a version comparison (2.9 then counts as modern); 0 = no `MATCHES`.

### W1-Q15
- answer: B. `${WITH_SSL}` and `if(WITH_SSL)` find the normal variable first, so the cache entry OFF from the command line is hidden; measured on CMake 4.4.4, `$CACHE{WITH_SSL}` is OFF while the variable is ON [S003][S025].
- grading: 1 = B; 0 otherwise.
