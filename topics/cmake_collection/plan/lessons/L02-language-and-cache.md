---
id: L02
title: "The language in one sitting, and the cache"
subtopics: [ST04, ST05, ST06]
minutes: 60
prerequisites: [L01]
---
## Objectives
By the end you can:
- **predict** how a value is split into arguments, quoted and unquoted;
- **use** lists, `if()` conditions and loops without surprises;
- **return** a value from a function, and **explain** why macros are risky;
- **explain** why a `-D` value or a changed default is ignored, and **repair** the cache.

## Theory

### 1. Strings, lists, quoting (9 min)
Every value in CMake is a string. A **list** is a string whose elements are separated by `;` [S001]. So
`set(L a b c)` and `set(L "a;b;c")` store the same value [S001][S026].

When CMake calls a command, it builds the arguments [S001]:
- a **quoted** argument `"${L}"` is always exactly one argument, `;` included;
- an **unquoted** `${L}` is split at every `;`, and empty elements vanish. An empty variable, unquoted, gives no argument at
  all [S001][S025].

C analogy: unquoted `${L}` behaves a little like a macro that expands to several comma-separated arguments.

Rule of thumb: quote paths and single values. Leave a list unquoted only where you want many arguments, for example the
sources of a target [S026].

The list and string commands write their result into a variable [S002]:

```cmake
list(APPEND parts "gui")              # add at the end
list(LENGTH parts n)                  # number of elements
list(JOIN parts ", " text)            # one string
list(FILTER parts EXCLUDE REGEX "^test_")
list(TRANSFORM parts APPEND ".txt")   # change every element
string(TOUPPER "${name}" upper)
string(REPLACE "/" "_" flat "${path}")
foreach(p IN LISTS parts)             # loop over the elements of a list variable
  message(STATUS "${p}")
endforeach()
foreach(i RANGE 3)                    # 0, 1, 2, 3: RANGE includes the end
endforeach()
foreach(k v IN ZIP_LISTS keys vals)   # two lists side by side: k from keys, v from vals
endforeach()
```

`IN ZIP_LISTS` (CMake 3.17) walks several lists in step; if one list is shorter, its variable is empty in the
extra rounds [S002]. Before 3.17 the same was done with an index loop: `list(LENGTH …)`, `foreach(i RANGE …)` and
`list(GET list ${i} item)`.

`message(STATUS …)` prints to standard output with `-- ` in front; `message(…)` without a mode prints to standard
error [S008]. `cmake -P file.cmake` runs a script without any project, build tree or compiler: ideal for trying the
language [S004]. P1 below shows the splitting rules.

▶ Check: L02-Q1, L02-Q2, L02-Q3

### 2. if() (4 min)
Inside `if()`, a bare word that names a variable is replaced by its value. A quoted text is not looked up [S001]. So write
`if(VAR)` and `if(VAR STREQUAL "x")`, not `if(${VAR})`: the `${}` form expands before `if()` sees anything [S001].

False are: `0`, `OFF`, `NO`, `FALSE`, `N`, `IGNORE`, `NOTFOUND`, the empty string, and anything ending in `-NOTFOUND`.
`1`, `ON`, `YES`, `TRUE`, `Y` and other numbers are true [S001].

Compare versions with `VERSION_LESS`, `VERSION_GREATER`, `VERSION_EQUAL` and friends; plain `LESS`/`GREATER` compare
numbers and fail on `1.10` against `1.9` [S001][S025]. `if(text MATCHES "regex")` stores the first group in
`CMAKE_MATCH_1` [S025].

▶ Check: L02-Q1 (what a bare name and a `${}` reference stand for)

### 3. Functions, macros, scope (7 min)
A **function** has its own scope: variables set inside are gone when it returns [S001]. A function has no return value.
The caller passes the *name* of an output variable, and the function sets it one level up [S001][S026]:

```cmake
function(make_label out text)
  set(${out} "[${text}]" PARENT_SCOPE)
endfunction()
make_label(title "beta")     # title is now [beta]
```

`PARENT_SCOPE` sets the variable only in the caller; inside the function it stays as it was [S025].

A **macro** is pasted text, like a C preprocessor macro [S001]. Three consequences [S001][S025]:
- its parameters are not variables, only text replacements, so `if(param)` does not see them;
- `set()` in its body writes into the caller's scope;
- `return()` in its body leaves the *caller*.

Arguments without a parameter name land in `ARGN`. For keyword arguments such as `NAME x FILES a b`, use
`cmake_parse_arguments(<prefix> "<flags>" "<single values>" "<lists>" ${ARGN})`; it sets variables
`<prefix>_<keyword>` [S001][S026]. `block()` opens a scope without defining a function [S006]. Prefer functions; use a
macro only when you really want to change the caller.

▶ Check: L02-Q4, L02-Q5

### 4. Cache and options (8 min)
There are two kinds of variables [S003]:
- a **normal variable** lives for one run of CMake;
- a **cache entry** is stored in `CMakeCache.txt` of the build tree and survives into the next run.

`${X}` looks for a normal variable first, then for a cache entry [S001][S003]. `$CACHE{X}` reads only the cache [S003].

`set(X value CACHE STRING "doc")` is only a **default**. It creates the entry if it does not exist and never overwrites one
that does [S003][S026]. Consequences:
- `-DX=…` on the command line creates the entry first, so the user wins;
- if you edit the default in CMakeLists.txt, an existing build tree keeps the old value;
- `FORCE` overwrites the entry on every run, and with it every `-D` of the user [S003][S026].

`option(NAME "doc" ON)` creates a BOOL cache entry. With the policies of our version range (CMP0077 NEW), it does
nothing if a normal variable of that name already exists [S003].

Tools to repair a cache [S004][S003]:
- `-DX=value`: set the entry;
- `-UX`: remove the entry, so the default of CMakeLists.txt applies again;
- `--fresh`: throw the whole cache away and configure from the start.

▶ Check: L02-Q6, L02-Q7, L02-Q8

## Worked examples

### P1: how many arguments?
Script mode, no project. The function prints how many arguments it got.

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
write("count.cmake", r"""
function(count_args)
  message(STATUS "${ARGC} argument(s): [${ARGV}]")
endfunction()
set(COLORS red green blue)
set(NOTHING "")
count_args(${COLORS})
count_args("${COLORS}")
count_args(${NOTHING})
count_args("${NOTHING}")
""")
run("cmake -P count.cmake")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

Output: 3, 1, 0, 1. The unquoted list is split; the quoted one stays one argument; the empty variable vanishes unquoted
and is one empty argument quoted [S001].

### P2: the same body as function and as macro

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
write("scope.cmake", r"""
function(paint_f)
  set(colour "blue")
endfunction()
macro(paint_m)
  set(colour "blue")
endmacro()

set(colour "red")
paint_f()
message(STATUS "after the function: ${colour}")
paint_m()
message(STATUS "after the macro:    ${colour}")
""")
run("cmake -P scope.cmake")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

The function changes its own copy; the caller still says `red`. The macro body is pasted into the caller, so the
caller's `colour` becomes `blue` [S001].

### P3: a cache entry hidden by a normal variable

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
project(pool LANGUAGES NONE)
set(POOL_THREADS 4 CACHE STRING "Worker threads")
message(STATUS "before set(): normal/cache  ${POOL_THREADS} / $CACHE{POOL_THREADS}")
set(POOL_THREADS 2)
message(STATUS "after set():  normal/cache  ${POOL_THREADS} / $CACHE{POOL_THREADS}")
""")
run(r"""
cmake -S . -B build -G Ninja -DPOOL_THREADS=8
""")
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

The `-D` value 8 wins over the default 4. After the plain `set()`, `${POOL_THREADS}` gives 2, while the cache still holds
8 [S003].

### P4: "my -D is ignored", in the order to check
1. **A typo in the name.** CMake warns at the end of configuring that manually-specified variables were not used by the
   project (measured on CMake 4.4.4). Compare with `cmake -N -LA -B build` [S004].
2. **A normal variable hides the entry.** Search CMakeLists.txt for a plain `set(NAME …)`; print `${NAME}` and
   `$CACHE{NAME}` side by side, as in P3 [S003].
3. **FORCE.** A `set(NAME … CACHE … FORCE)` overwrites your value in every run [S003][S026].
4. **Another build tree.** The value went into `build`, but you build `out`. Each build tree has its own cache [S004].

## Common misconceptions
- **"`set(X "a b c")` makes three elements."** One element: lists are separated by `;`, not by spaces [S001].
- **"Quotes are decoration."** They decide whether a value is one argument or many [S001].
- **"A macro is a faster function."** It is pasted text, with other rules for parameters, `set()` and `return()` [S001].
- **"Editing the default in CMakeLists.txt changes my build."** The existing cache entry wins; use `-D`, `-U` or `--fresh` [S003][S004].
- **"`set(… CACHE …)` overrides `-D`."** Only with `FORCE` [S003].

## Summary
- Values are strings; lists use `;`; unquoted expansion splits and drops empty elements, quoted gives one argument [S001].
- In `if()` write bare variable names; compare versions with `VERSION_…` [S001][S025].
- Functions have their own scope and return through `set(${out} … PARENT_SCOPE)`; macros paste text into the caller [S001][S026].
- Cache entries survive in `CMakeCache.txt`; `set(… CACHE …)` and `option()` only give defaults [S003].
- Repair a cache with `-D`, `-U` or `--fresh` [S004].

## Optional lab (ungraded, 15–20 min, outside the 75 minutes)
Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find `cl` and `ninja`.

```powershell
cd $HOME\cmake-lab\logstat
```

Use only this folder. If you skipped the L01 lab, create `sample.log` from it first. This lab makes the counted word a
cache entry and adds a small helper function. Create or replace these files (the C++ file is shown as plain text: it needs the definition from CMake, so you build it here, not with Try it).

`cmake/summary.cmake` (new)
```cmake
function(logstat_summary title)
  message(STATUS "${title}")
  foreach(name IN LISTS ARGN)
    message(STATUS "  ${name} = ${${name}}")
  endforeach()
endfunction()
```

`main.cpp` (changed)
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
        if (line.find(LOGSTAT_KEYWORD) != std::string::npos) ++hits;
    std::cout << LOGSTAT_KEYWORD << ": " << hits << "\n";
}
```

`CMakeLists.txt` (changed)
```cmake
cmake_minimum_required(VERSION 3.25...4.4)
project(logstat VERSION 0.1.0 LANGUAGES CXX)

set(LOGSTAT_KEYWORD "ERROR" CACHE STRING "Word that logstat_cli counts")
include(cmake/summary.cmake)
logstat_summary("logstat settings" LOGSTAT_KEYWORD CMAKE_BUILD_TYPE)

add_executable(logstat_cli main.cpp)
target_compile_features(logstat_cli PRIVATE cxx_std_20)
target_compile_definitions(logstat_cli PRIVATE LOGSTAT_KEYWORD="${LOGSTAT_KEYWORD}")
```

Commands (Developer PowerShell for VS):
```powershell
cmake -S . -B build -G Ninja -DLOGSTAT_KEYWORD=WARN
cmake --build build
.\build\logstat_cli.exe sample.log
cmake -S . -B build
Select-String LOGSTAT build\CMakeCache.txt
cmake -S . -B build -ULOGSTAT_KEYWORD
cmake --build build
.\build\logstat_cli.exe sample.log
```

What to look at:
- The first program run prints `WARN: 1`.
- The second configure, without `-D`, still reports `LOGSTAT_KEYWORD = WARN`: the value comes from the cache.
  `Select-String` shows the entry `LOGSTAT_KEYWORD:STRING=WARN`.
- After `-U` the default is back, and the program prints `ERROR: 2`.
- `CMAKE_BUILD_TYPE` is `Debug`, although nobody set it: the MSVC platform default from L01.

## Check questions

### L02-Q1
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: After `set(L red green blue)`, what text does `"${L}"` stand for?
- options: A) `red green blue` B) `red` C) `(red, green, blue)` D) `red;green;blue`
- answer: D
- hint: How does CMake store the elements of a list in one string?
- grading: 1 = D: a list is one string with `;` between the elements, and the quotes keep it in one piece [S001]. 0 = A (spaces are not separators), B (no element is chosen), C.

### L02-Q2
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: python
- question: A script has the list `files` with five paths: `src/lexer.cpp`, `src/lexer.hpp`, `README.md`, `src/net/socket.cpp`, `docs/cpp.txt`. In the block `your CMake code`, make the list `sources` with only the names that end in `.cpp`, each with `engine/` in front, and the variable `count` with their number. Wanted output: `-- 2 files`, `-- engine/src/lexer.cpp`, `-- engine/src/net/socket.cpp`.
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

  write("pick.cmake", r"""
  set(files src/lexer.cpp src/lexer.hpp README.md src/net/socket.cpp docs/cpp.txt)
  # --- your CMake code ---

  # --- check (do not change) ---
  message(STATUS "${count} files")
  foreach(f IN LISTS sources)
    message(STATUS "${f}")
  endforeach()
  """)
  run("cmake -P pick.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- 2 files
  -- engine/src/lexer.cpp
  -- engine/src/net/socket.cpp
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

  write("pick.cmake", r"""
  set(files src/lexer.cpp src/lexer.hpp README.md src/net/socket.cpp docs/cpp.txt)
  # --- your CMake code ---
  set(sources ${files})
  list(FILTER sources INCLUDE REGEX "\\.cpp$")
  list(TRANSFORM sources PREPEND "engine/")
  list(LENGTH sources count)
  # --- check (do not change) ---
  message(STATUS "${count} files")
  foreach(f IN LISTS sources)
    message(STATUS "${f}")
  endforeach()
  """)
  run("cmake -P pick.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: Copy the list, keep the `.cpp` names with `list(FILTER sources INCLUDE REGEX "\\.cpp$")`, add the prefix with `list(TRANSFORM sources PREPEND "engine/")` and count with `list(LENGTH sources count)` [S002]. The regex must escape the dot and anchor the end, or `docs/cpp.txt` would pass too.
- hint: `list(FILTER … INCLUDE REGEX …)`, `list(TRANSFORM … PREPEND …)`, `list(LENGTH …)`. In a quoted CMake string, a regex backslash is written twice.
- grading: 1 = right output with `list()` commands (a `foreach` loop with `if(MATCHES)` and `list(APPEND)` is also fine). 0.5 = `docs/cpp.txt` slips through, or `files` itself is changed and the output is otherwise right. 0 = output wrong in more than one line.

### L02-Q3
- subtopic: ST04
- type: short
- difficulty: 1
- question: `set(F "a.c b.c")`, then `list(LENGTH F n)`. What is the value of `n`?
- answer: 1
- accept: 1 | one
- hint: What separates list elements: a space or a `;`?
- grading: 1 = 1: the quoted value is one string without `;`, so the list has one element [S001]. 0 = 2.

### L02-Q4
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: python
- question: In the block `your CMake code`, write the function `to_define(out name)`. It turns a feature name into a macro name: `net-io` gives `HAVE_NET_IO` (dash to underscore, upper case, `HAVE_` in front) and returns it through the output variable whose name is passed in `out`. No helper variable may leak to the caller. Wanted output: `-- HAVE_NET_IO HAVE_TLS`, then `-- leaked: []`.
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

  write("macro_name.cmake", r"""
  # --- your CMake code ---

  # --- check (do not change) ---
  to_define(first net-io)
  to_define(second tls)
  message(STATUS "${first} ${second}")
  message(STATUS "leaked: [${name}${upper}${result}]")
  """)
  run("cmake -P macro_name.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- expected:
  ```
  -- HAVE_NET_IO HAVE_TLS
  -- leaked: []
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

  write("macro_name.cmake", r"""
  # --- your CMake code ---
  function(to_define out name)
    string(REPLACE "-" "_" result "${name}")
    string(TOUPPER "${result}" result)
    set(${out} "HAVE_${result}" PARENT_SCOPE)
  endfunction()
  # --- check (do not change) ---
  to_define(first net-io)
  to_define(second tls)
  message(STATUS "${first} ${second}")
  message(STATUS "leaked: [${name}${upper}${result}]")
  """)
  run("cmake -P macro_name.cmake")

  os.chdir(os.path.dirname(work.name))
  work.cleanup()
  ```
- answer: A function, not a macro: its helper variables stay in its own scope. `string(REPLACE "-" "_" …)` and `string(TOUPPER …)` build the text, and `set(${out} "HAVE_${result}" PARENT_SCOPE)` writes it into the variable that the caller named [S001][S002][S026].
- hint: The caller passes the *name* of a variable. Which keyword of `set()` reaches the caller?
- grading: 1 = function with `PARENT_SCOPE`, right output, nothing leaks. 0.5 = a macro that prints the right names but leaks (`leaked:` not empty), or `set(out …)` instead of `set(${out} …)` fixed by hard-coding the caller's names. 0 = wrong names.

### L02-Q5
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: The function `f` calls a macro, and the body of that macro runs `return()`. What happens?
- options: A) `f` itself ends at that point B) Only the macro ends; `f` goes on C) The script stops with an error D) `return()` is ignored inside a macro
- answer: A
- hint: Where does the text of a macro body end up?
- grading: 1 = A: the macro body is pasted into `f`, so `return()` leaves `f` [S001]. 0 = B (that would be a function), C, D.

### L02-Q6
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: CMakeLists.txt contains `set(LIMIT 5 CACHE STRING "")`. You configure a new build tree with `-DLIMIT=7`. What is the value of `LIMIT`?
- options: A) 5 B) `5;7` C) 7 D) Empty
- answer: C
- hint: Which one exists first: the entry made by `-D` or the one made by `set(… CACHE …)`?
- grading: 1 = C: `-D` creates the cache entry before CMakeLists.txt runs, and `set(… CACHE …)` without FORCE never overwrites an existing entry [S003][S026]. 0 = A (that would need FORCE), B, D.

### L02-Q7
- subtopic: ST06
- type: explain
- difficulty: 2
- question: You change `option(APP_GUI "Build the GUI" OFF)` to `ON` in CMakeLists.txt and build your existing tree: the GUI is still off. Why? Name two commands that repair your tree.
- answer: `option()` creates a cache entry only if none exists. The tree already has `APP_GUI=OFF` in `CMakeCache.txt`, so the new default is never used [S003]. Repairs: `cmake -S . -B build -DAPP_GUI=ON` sets the entry; `cmake -S . -B build -UAPP_GUI` removes it, so the new default ON applies; `cmake -S . -B build --fresh` throws the whole cache away [S004]. Deleting the build tree works too.
- hint: Where does the value OFF still live?
- grading: 1 = the cause (existing cache entry, the default only counts for a new one) and two working repairs. 0.5 = the cause without repairs, or two repairs without the cause. 0 = "you must run `cmake --build` twice" or another wrong cause.

### L02-Q8
- subtopic: ST06
- type: short
- difficulty: 1
- question: Which option of `cmake` throws away the old cache of a build tree and configures it from the start?
- answer: --fresh
- accept: --fresh | fresh | cmake --fresh
- hint: It came in CMake 3.24; its name says "new".
- grading: 1 = `--fresh` [S004]. 0.5 = "delete CMakeCache.txt" (works, but is not an option). 0 = `-U` (removes single entries) or `--clean-first` (cleans build results, not the cache).
