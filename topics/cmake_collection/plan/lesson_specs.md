# Lesson specs: Modern CMake — from copy-paste to confident builds (cmake)

Writer briefs for lessons L01–L07 and all exam files. Writers load the `curriculum-design` skill and follow its
templates exactly. Schedule and goals: `teaching_plan.md`. Subtopics: `subtopics.json`.
**This file contains exam items and answers: teacher-only, never shown to the student.**

## 1. Binding rules for every writer
1. **Reader.** Experienced C/C++ programmer on Windows who has copied CMakeLists.txt files without understanding them.
   Do not explain compiling, linking, headers or what a DLL is for. C analogies are welcome (macro = preprocessor
   macro, usage requirements = the public part of an interface), marked as analogies. Short sentences.
2. **Versions.** CMake 4.4.4, Ninja 1.13.2, Visual Studio 18 (2026), MSVC 19.51. The web manual shows 4.5: never teach a
   feature marked 4.5. Mark features of 4.0–4.4 as "new in 4.x" and do not test them, except the removal below 3.5.
3. **First line of every project:** `cmake_minimum_required(VERSION 3.25...4.4)`. Reason, given once in L01: 3.25 is the
   first version with `block()`, `return(PROPAGATE)` and presets schema 6 with workflow presets [S006][S007], and
   Debian 12 ships it [S026]; 4.4 is the version the course was tested with, and the upper bound sets the policies, it
   does not forbid newer versions [S006].
4. **Target-based style only.** Never `include_directories`, `link_directories`, `add_definitions`, `link_libraries`,
   `CMAKE_CXX_FLAGS`, `file(GLOB)` in a recommended example; show them only as the anti-pattern [S026][S027][S028].
   `target_link_libraries` always has a keyword. Commands in lowercase, variables in uppercase, options and cache
   variables with the project name as prefix.
5. **Terms, fixed:** *source tree*, *build tree*, *configure step*, *generate step*, *build step*, *generator*,
   *single-config / multi-config generator*, *configuration* (Debug, Release), *target*, *usage requirement*, *cache
   entry*, *normal variable*, *generator expression* (say "genex" once), *consumer*, *package*, *install prefix*.
6. **Citations.** Every factual claim carries `[S###]`. No source and no argument: `[unsourced]`, not tested, and a new
   entry in `research_requests.md`. S026, S027 and S030 are B sources: good for advice, not for hard facts. Directory
   layout is a convention [S030][S026]; say so. S025 and section 10 here hold local measurements: write "measured on
   CMake 4.4.4".
7. **Terminal.** Say which terminal each command block needs. Plain terminal: the Visual Studio generator, `cmake -P`.
   **Developer PowerShell for VS**: everything with Ninja. In a plain terminal neither `cl` nor `ninja` is found on this PC.
8. **Questions.** IDs, subtopics, types, difficulties and data of section 6 are binding. `- key: value` fields, mcq
   options on one line `A) … B) … C) … D) …`, `True`/`False` keys. Vary the mcq letters: no more than three equal
   letters in a row, and the right option must not always be the longest.
9. **Short answers ignore letter case.** Never ask anything whose right and wrong answers differ only in case (for
   example `ctest -L` against `-l`). `accept` lists spelling variants, separated by a pipe character, so no accepted
   answer may contain one.
10. **Exams.** `## Questions` first (code questions: `language`, `starter`, `expected`), then `## Answer Key`
    (`solution`, `answer`, `accept`, `hint`, `grading`). `accept` never stands in `## Questions`.
11. **Read-only phone.** The phone has no Run button. Each code question states the given files, the task and the
    wanted result in words, so that it can be answered on paper. `answer` explains the solution; `grading` accepts
    equivalent CMake, but gives at most 0.5 for directory-wide commands that print the right text.
12. **Length.** Theory ≤ 1 300 words per lesson, in the sections and minutes of section 5, each section ending with a
    ▶ pointer to one check question.
13. **Validate.** `python -m apps.studyapp validate --topic cmake --files <your files> --run-code` from the project root;
    fix every PROBLEM.

## 2. Runnable exercises
Exercises are Python programs that drive the real `cmake` in a temporary directory. They configure, generate, run
`cmake -P`, `ctest` and custom commands. **They never compile C++.** Use the harness of this section, not the older one
in `cmake_exercise_harness.md`, for two reasons:
- The student starts the app from a plain terminal, where `ninja` is **not** on PATH (only Visual Studio's own copy
  exists). The old harness fails there. This one finds that copy.
- `LANGUAGES NONE` allows only INTERFACE libraries, so it cannot show PRIVATE against PUBLIC. **Harness C** adds a
  *pretend compiler*: `project(... LANGUAGES CXX)` configures in about 0.4 s, and `flags()` prints the real `-D`, `-I`, `-W`
  options that each source file would get. Nothing is compiled, and no compiler is needed. The `CMAKE_CXX_COMPILER_*`
  variables in it are internal to CMake: call it a trick of this course, and never teach them.

Use **B** for scripts, cache, presets, tests, custom commands and INTERFACE libraries; **C** for static or shared libraries
and executables.

### Harness B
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
```

### Harness C
Harness B (with `json` added to the first import line), followed by:
```python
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
```

### Harness end
```python
os.chdir(os.path.dirname(work.name))
work.cleanup()
```

### The assembler
Do not type the harness or the exercises again. Write these markers into your file, each alone on its line:
- `<<L01-Q2 starter>>`, `<<L01-Q2 expected>>`, `<<L01-Q2 solution>>` after `- starter:`, `- expected:`, `- solution:`.
  Each becomes a complete fenced block, built from section 7.
- `<<harness B>>` or `<<harness C>>` as the first line and `<<harness end>>` as the last line inside a fenced `python`
  block of your own (worked examples).

Save this script in a temporary folder and run it once per finished file:
`python assemble.py D:/proj/SelfTeachingSuite/topics/cmake_collection/plan/lesson_specs.md <your file>`.

#### assemble.py
```python
import re, sys

spec = open(sys.argv[1], encoding="utf-8").read()

def code(heading):                       # the first fenced block after a heading
    return re.search(r"^" + re.escape(heading) + r"$.*?^```\w*\n(.*?)^```$", spec, re.S | re.M).group(1)

B, END = code("### Harness B"), code("### Harness end")
HARNESS = {"B": B, "C": B.replace("import glob, os", "import glob, json, os") + "\n" + code("### Harness C")}

def part(qid, what):
    sec = re.search(r"^### " + re.escape(qid) + r" \((B|C)\)$(.*?)(?=^##)", spec, re.S | re.M)
    blocks = re.findall(r"^```\w*\n(.*?)^```$", sec.group(2), re.S | re.M)   # body, student, expected
    if what == "expected":
        lang, text = "", blocks[2]
    else:
        student = blocks[1] if what == "solution" else "\n"
        lang, text = "python", HARNESS[sec.group(1)] + "\n" + blocks[0].replace("@@\n", student) + "\n" + END
    lines = ["```" + lang, *text.rstrip("\n").split("\n"), "```"]
    return "\n".join("  " + line if line else "" for line in lines)

for name in sys.argv[2:]:
    text = open(name, encoding="utf-8").read()
    text = re.sub(r"^ *<<(\S+) (starter|expected|solution)>> *$", lambda m: part(m[1], m[2]), text, flags=re.M)
    text = re.sub(r"^ *<<harness (B|C)>> *$", lambda m: HARNESS[m[1]].rstrip("\n"), text, flags=re.M)
    text = re.sub(r"^ *<<harness end>> *$", lambda m: END.rstrip("\n"), text, flags=re.M)
    open(name, "w", encoding="utf-8", newline="\n").write(text)
```

### Rules for exercises and worked programs
- The student edits only the block under `your CMake code`, `your commands` or `your JSON`. With an empty block the program runs
  without a Python error and prints something different (checked for all 33 exercises).
- Commands in `run()` are lines for cmd.exe: double quotes only, `%CD%` for the current directory.
- Never print paths, times, versions of tools, or the compiler. No network, nothing outside the temporary folder.
- Standard output comes before standard error: `message(STATUS)` first, then warnings. Use STATUS when order matters.
- Stay below 3 s. Do not add commands to the programs of section 7 without timing them.
- Worked programs (`P#` in section 5) use **other project names, targets and situations** than the questions.
- Say once, next to the first exercise in L01: "The first 35 to 60 lines are the harness. Scroll to the marked block."

## 3. Optional terminal labs: the logstat project
One per lesson, after `## Summary`, heading `## Optional lab (ungraded, 15–20 min, outside the 75 minutes)`. The labs are
cumulative: they build **logstat**, a small library with a command line program, its tests and an installed package. Files,
commands and observed results: section 8. All commands were run on this PC in the given order.
- First line of every lab: "Open **Developer PowerShell for VS** from the Start menu. A plain PowerShell does not find
  `cl` and `ninja`." Then `mkdir $HOME\cmake-lab\logstat` (L01) and `cd $HOME\cmake-lab\logstat`.
- "Use only this folder." Not under `%TEMP%`: MSBuild then prints warning MSB8029 for every project.
- The default Developer PowerShell builds 32-bit (x86) programs [S031]; that is fine here. Do not mix its build trees
  with those of an x64 prompt.
- Each lab lists **all** files that change, in full, so a student who skipped a lab can copy the files of the earlier ones.
- Say what to look at; do not print long build logs. A first build takes 10–60 s on a busy PC, and the first start of a new
  program may also take 10–20 s (virus scanner). No network.
- End of L07: "You may delete the folder `cmake-lab` in Explorer." Do not print a recursive delete command.

## 4. Files and time budget (75 min per day)
| Lesson | File | Day | Subtopics | Prereq. | Repeat | Lesson | Checks | Quiz | Day total | `minutes` |
|---|---|---|---|---|---|---|---|---|---|---|
| L01 | `L01-build-model-and-generators.md` | 1 | ST01, ST02, ST03 | [] | 15 | 27 | 18 | 15 | 75 | 60 |
| L02 | `L02-language-and-cache.md` | 2 | ST04, ST05, ST06 | [L01] | 15 | 28 | 19 | 13 | 75 | 60 |
| L03 | `L03-targets-and-structure.md` | 3 | ST07, ST08, ST09 | [L01, L02] | 15 | 29 | 18 | 13 | 75 | 60 |
| L04 | `L04-generator-expressions-and-flags.md` | 4 | ST10, ST11 | [L03] | 15 | 30 | 17 | 12 | 74 | 59 |
| L05 | `L05-generated-files-and-dlls.md` | 6 | ST12, ST13 | [L03, L04] | 15 | 30 | 18 | 12 | 75 | 60 |
| L06 | `L06-tests-and-presets.md` | 7 | ST14, ST15 | [L01, L02, L03] | 15 | 30 | 17 | 12 | 74 | 59 |
| L07 | `L07-dependencies-and-packages.md` | 8 | ST16, ST17 | [L03, L04, L05] | 15 | 31 | 17 | 12 | 75 | 60 |

Exam files: `exams/Q-L01.md` … `exams/Q-L07.md`, `exams/W1-review.md`, `exams/W2-review.md`, `exams/final.md`.

`minutes` in the front matter = lesson + checks + quiz. Estimates per question: mcq 1, true-false 0.75, short 1.25,
explain 3, exercise 5 min (the program has to be read first). 15 of 75 minutes = 20 % for due repetitions; on day 1 nothing
is due, so they are for trying the Run button and a buffer.
Day 5: repetitions 15, W1 (15 questions) 34, mistakes 26. Day 9: repetitions 15, W2 (18 questions) 43, mistakes 17.
Day 10: final (34 questions) 66, mistakes 9.

## 5. Lesson briefs

### L01 — What cmake really does: configure, generate, build
- **Objectives:** separate configure, generate and build; find a setting or a compile command in the build tree; choose a
  generator, a configuration and the right terminal; write the first line of a project and explain each number.
- **§1 Three steps, two trees (ST01, 9 min):** CMake is a build-system generator, not a build system [S027]. `cmake -S . -B build`
  reads CMakeLists.txt, writes `CMakeCache.txt` and the native build files; `cmake --build build` calls the native tool
  [S004]. Out-of-source: the build tree holds nothing you must keep. The build re-runs CMake by itself when a
  CMakeLists.txt changed [S025]. Look inside: `--build … -v` (real command lines), `-N -LA -B build` (cache),
  `CMAKE_EXPORT_COMPILE_COMMANDS` (one entry per source file, Ninja and Makefiles only) [S004][S008][S031],
  `--trace-expand` for CMake's own commands [S004].
- **§2 Generators and configurations (ST02, 10 min):** table with rows "Ninja", "Ninja Multi-Config", "Visual Studio 18
  2026"; columns: configuration chosen when, how, terminal, compile_commands.json [S005][S031]. Single-config:
  `CMAKE_BUILD_TYPE` at configure time; multi-config: `--config` at build time; the other one is silently ignored
  [S004][S005]. No `--config` with Ninja Multi-Config: Debug, the first of its list [S031]. Default build type with MSVC and
  Ninja is Debug, because a platform file of CMake sets it; with GCC or Clang on Linux it is empty [S025][S005].
  Generator and platform are fixed for a build tree; other generator = other folder, or `--fresh` [S004][S005].
  Terminal: Visual Studio generators set up their own environment, Ninja needs the developer prompt [S005][S031].
- **§3 Version and policies (ST03, 8 min):** `cmake_minimum_required` first, before `project()` [S006]. `min...max`: error below min;
  policies up to max are NEW; newer CMake allowed [S006]. Policy = a switch with OLD and NEW behaviour, made for a
  transition, not a feature switch [S006]. CMake 4.0: below 3.5 is an error, below 3.10 a warning [S006][S025];
  OLD behaviour of CMP0000–CMP0065 is gone [S032]. Foreign old project: `-DCMAKE_POLICY_VERSION_MINIMUM=3.5` [S006]. State
  rule 3 of section 1 as the course default.
- **Programs:** P1 (B) configure the same project with "Ninja" and "Ninja Multi-Config" into two build trees and print
  `GENERATOR_IS_MULTI_CONFIG` for each. P2 (C) print `flags()` for one file with two `-D` definitions: "this is what the compiler
  would see".
- **Worked:** read a given configure + build transcript line by line: which step prints what.
- **Misconceptions:** cmake compiles; `-DCMAKE_BUILD_TYPE=Release` works with Visual Studio; `3.25...4.4` forbids 4.5; a new
  CMakeLists.txt needs a new folder; the plain terminal is enough for Ninja.

### L02 — The language in one sitting, and the cache
- **Objectives:** predict how an argument is split; use lists, conditions and loops without surprises; return values from
  functions; say why a `-D` value is ignored.
- **§1 Strings, lists, quoting (ST04, 9 min):** every value is a string; a list is a string with `;` [S001]. Quoted = one argument;
  unquoted = split at `;`, empty elements vanish [S001][S025]. Rule: quote paths and values, leave lists unquoted only where many
  arguments are wanted. `list(LENGTH/APPEND/FILTER/TRANSFORM/JOIN)`, `string(REPLACE/TOUPPER)` [S002]. `foreach(x IN LISTS L)` [S002].
  `message(STATUS)` goes to stdout, `message()` without a mode to stderr [S008]. `cmake -P` runs a script without a project [S004].
- **§2 if() (ST04, 4 min):** a bare name is looked up, a quoted text is not [S001]. False: 0, OFF, NO, FALSE, N, IGNORE,
  NOTFOUND, empty, `…-NOTFOUND` [S001]. `VERSION_LESS` and friends for versions [S001][S025]. `MATCHES` fills `CMAKE_MATCH_1` [S025].
  Write `if(VAR)`, not `if(${VAR})` [S001].
- **§3 Functions, macros, scope (ST05, 7 min):** a function has its own scope; results go out with `set(${out} … PARENT_SCOPE)`
  [S001][S026]. `PARENT_SCOPE` does not set the variable inside the function [S025]. A macro is pasted text (like the C
  preprocessor): its parameters are no variables, `set()` writes to the caller, `return()` leaves the caller [S001][S025].
  `ARGN`, `cmake_parse_arguments` [S001][S026]. `block()` in one sentence [S006]. Prefer functions.
- **§4 Cache and options (ST06, 8 min):** cache entries live in `CMakeCache.txt` and survive; normal variables live for one run [S003].
  `${X}`: normal first, then cache [S003]. `set(X v CACHE STRING "doc")` is only a **default**: it never overwrites an existing
  entry, so `-DX=…` wins and a changed default has no effect in an old build tree; `FORCE` overwrites on every run [S003][S026].
  `option()` = BOOL cache entry, does nothing if a normal variable of that name exists (CMP0077) [S003]. `-U`, `--fresh`, `$CACHE{X}`
  [S003][S004].
- **Programs:** P1 (B, `-P`) count arguments of `f(${L})`, `f("${L}")`, `f(${EMPTY})`, `f("${EMPTY}")`. P2 (B) the same body as
  function and as macro; print the caller's variable after each. P3 (B) a cache entry hidden by a normal variable; print
  `${X}` and `$CACHE{X}`.
- **Worked:** "my -D is ignored": four causes in the order to check them (typo in the name, with CMake's "not used" warning;
  a normal variable hides it; FORCE; another build tree). Do not give the story of F-Q12.
- **Misconceptions:** `set(X "a b c")` makes three elements; quotes are decoration; macros are faster functions; editing the
  default in CMakeLists.txt changes an existing build; `set(… CACHE …)` overrides `-D`.

### L03 — Targets, usage requirements and project structure
- **Objectives:** choose a library type; place each setting as PRIVATE, PUBLIC or INTERFACE; predict a consumer's compile line;
  split a project into directories.
- **§1 Targets (ST07, 8 min):** target = object with properties; `target_*` commands are its methods [S027]. STATIC, SHARED, MODULE (loaded
  at run time, cannot be linked), OBJECT (no archive), INTERFACE (nothing built) [S009]. Without a type: STATIC, or SHARED with
  `BUILD_SHARED_LIBS=ON` [S009]. ALIAS: read-only second name; IMPORTED: built elsewhere [S009]. A name with `::` must be a target,
  a typo stops CMake; a typo without `::` becomes `-ltyp` / `typ.lib` and fails only in the linker [S009][S028].
- **§2 Usage requirements (ST08, 12 min):** the core of the course. Table: keyword → used for the target itself → given to
  consumers [S009][S010]. It works the same for include directories, definitions, options, features and link libraries. Rule of
  thumb: in my public header → PUBLIC; only in my .cpp → PRIVATE; only in the headers of a library without sources → INTERFACE [S009].
  Transitive over PUBLIC and INTERFACE links. A PRIVATE static dependency is still passed to the **linker** [S009]. Without a
  keyword the link is transitive: always write one [S009][S028].
- **§3 Structure (ST09, 9 min):** `add_subdirectory` runs the child at once; variables are copied into it, changes do not come
  back; targets are visible everywhere [S001][S025]. Child file describes its own target with paths relative to itself;
  `target_sources` too [S011]. One tree as a **convention**: `include/<name>/`, `src/`, `apps/`, `tests/` [S026][S030]. List
  sources by name: a GLOB is evaluated when CMake runs, so the build does not notice new files; `CONFIGURE_DEPENDS` helps but is
  still not recommended [S028]. Vendored code: `EXCLUDE_FROM_ALL`, `SYSTEM` [S011].
- **Programs:** P1 (C) one library with a define in all three keywords (`A_PRIVATE`, `A_PUBLIC`, `A_INTERFACE`) and a consumer; print `flags()`.
  P2 (C) the same two libraries linked PRIVATE, then PUBLIC; compare the line of `main.cpp`.
- **Worked:** place five settings of an image library (its header uses `std::span`, its .cpp uses a JPEG library, a tuning define, a
  header-only maths library in its header, `/W4`). Do not use the settings of section 7.
- **Misconceptions:** the keywords only concern linking; PUBLIC is the safe default; the include directory belongs in the
  application; a child directory can change a variable of its parent; GLOB saves work for free.

### L04 — Generator expressions and compiler settings
- **Objectives:** decide between `if()` and a generator expression; write the five common ones; require a C++ standard; keep warnings and
  sanitizers in one place and PRIVATE.
- **§1 Why they exist (ST10, 7 min):** evaluated in the generate step, per configuration, target and language; while CMakeLists.txt runs they
  are plain text, so `message()` prints them unchanged and `if($<…>)` cannot use them [S012][S025]. `if(CMAKE_BUILD_TYPE STREQUAL "Debug")` is wrong for
  multi-config generators [S005][S012].
- **§2 The useful ones (ST10, 10 min):** `$<cond:text>`, `$<CONFIG:Debug>`, `$<IF:c,a,b>`, `$<BOOL:${OPT}>`, `$<CXX_COMPILER_ID:MSVC>`,
  `$<TARGET_FILE:t>`, `$<BUILD_INTERFACE:…>`/`$<INSTALL_INTERFACE:…>` (details L07) [S012][S009]. Nesting, read from inside to outside.
  Empty result = nothing is added. Quote when there is a space or `;` [S012]. Debugging: `file(GENERATE)` or `cmake -E echo` in a
  custom target [S012].
- **§3 Standard and runtime (ST11, 5 min):** `target_compile_features(t PUBLIC cxx_std_20)` = "at least", passed to consumers; `CXX_STANDARD` without
  `CXX_STANDARD_REQUIRED` may silently fall back [S010]. `MSVC_RUNTIME_LIBRARY` instead of `/MT` by hand; do not mix [S010].
- **§4 Warnings and sanitizers (ST11, 8 min):** one INTERFACE library `<name>_warnings`, linked PRIVATE: our composition of [S009] and [S012]. `/W4` against
  `-Wall -Wextra` [S014][S029]. `-Wall` or `-Werror` as PUBLIC punishes consumers [S026][S027]. Not in `CMAKE_CXX_FLAGS`: it hits every target and
  every configuration [S028][S027]. Sanitizer behind an option, compile **and** link options; MSVC has ASan, no UBSan [S014][S029]. One sentence:
  MSVC's ASan does not work with `/RTC1` and edit-and-continue [S014], so a Debug build needs extra settings; not tested.
- **Programs:** P1 (B) `file(GENERATE)` with six expressions, printed for Debug and Release. P2 (C) a define only in Release and one only for
  MSVC; run with `pretend("GNU")` and `pretend("MSVC")`.
- **Worked:** translate four `if(MSVC)` / `if(CMAKE_BUILD_TYPE …)` blocks from an old file, and say which one may stay an `if()`
  (compiler checks are known at configure time).
- **Misconceptions:** expressions are evaluated by `message()`; `$<CONFIG:Debug>` gives true or false in `if()`; `/W4` PUBLIC is good for
  everybody; `CMAKE_CXX_STANDARD 20` guarantees C++20.

### L05 — Generated files and Windows DLLs
- **Objectives:** choose the right generator of files; write a custom command that re-runs exactly when needed; export symbols from a DLL;
  make a program find its DLL.
- **§1 Three ways to generate (ST12, 6 min):** table: `configure_file` (configure step, `@VAR@`, `#cmakedefine`), `file(GENERATE)` (generate step, generator
  expressions, one file per configuration), `add_custom_command(OUTPUT)` (build step, any tool) [S025][S026][S015]. Output goes to the build tree; add
  `${CMAKE_CURRENT_BINARY_DIR}` to the include directories [S026]. `configure_file` with unchanged content does not touch the file
  [S025]. `@ONLY` [S026].
- **§2 Custom commands (ST12, 11 min):** OUTPUT + COMMAND + DEPENDS + VERBATIM [S015]. It runs if the output is missing or a dependency is newer, **and** only
  if a target of the same directory uses the output [S015]. List data **and** the script in DEPENDS. `add_custom_target` has no output and runs every time
  [S015]. Portable tools: `cmake -E`, `cmake -P` [S004]. POST_BUILD form [S015].
- **§3 Exports (ST13, 6 min):** Windows exports nothing by itself; no export, no import library [S013][S009]. `generate_export_header(logo)` → `LOGO_EXPORT`
  [S013]. A header made for a STATIC target has empty macros; `LOGO_STATIC_DEFINE` is needed only when one header, made for the DLL, also serves a static
  target [S013], section 10. `WINDOWS_EXPORT_ALL_SYMBOLS`: functions yes, global data no; a help for porting [S013].
- **§4 Finding the DLL (ST13, 7 min):** linking needs the `.lib`, starting needs the `.dll` [S013]. Search order in short: folder of the .exe, system folders,
  current folder, PATH [S013]. Two remedies: one `CMAKE_RUNTIME_OUTPUT_DIRECTORY` for all targets [S010][S013]; copy `$<TARGET_RUNTIME_DLLS:app>` after the
  build with `COMMAND_EXPAND_LISTS` [S012][S013]. Error 0xC0000135 = DLL not found (measured, see section 10).
- **Programs:** P1 (B) one template through `configure_file` and `file(GENERATE)`: which placeholders are replaced by which. P2 (B) a custom command that counts
  its own runs in a file: three builds, one change. P3 (C, MSVC) print the `-D` options of a SHARED library and its consumer: only the library gets
  `<name>_EXPORTS`.
- **Worked:** what `LOGO_EXPORT` becomes while the DLL is compiled (`dllexport`, because only then `logo_EXPORTS` is defined) and in a consumer (`dllimport`).
  Do not tell the story of W2-Q18 (DLL and static library in one project).
- **Misconceptions:** a custom target is incremental; the generated header lies beside the template; it links, so it runs; a DLL exports like a
  Linux shared library.

### L06 — Tests with CTest, and presets
- **Objectives:** register tests, select them, set the pass rule; use fixtures; write a presets file for a team; run everything with one
  command.
- **§1 CTest basics (ST14, 8 min):** `include(CTest)` + `if(BUILD_TESTING)`, or `enable_testing()` in the top file [S020]. `add_test(NAME … COMMAND target …)`:
  a target name becomes the path of the program [S020]. Exit code 0 = passed. `ctest --test-dir build`, `-C` for multi-config, `-R`, `-L`, `-N`,
  `--output-on-failure` [S020]. Repeated `-L` means AND [S020]. **ctest does not build** [S020].
- **§2 Properties and fixtures (ST14, 8 min):** `LABELS`, `TIMEOUT`, `ENVIRONMENT`, `WILL_FAIL`, `PASS_/FAIL_/SKIP_REGULAR_EXPRESSION` [S020]. Fixtures: SETUP, REQUIRED, CLEANUP;
  selecting one test pulls in its setup and cleanup [S020]. GoogleTest: `GTest::gtest_main`, `gtest_discover_tests` registers every case after the
  build [S021]; show the quickstart fragment, not runnable here (network).
- **§3 Presets (ST15, 10 min):** the problem: long command lines that differ per person. `CMakePresets.json` is committed, `CMakeUserPresets.json` is
  personal and ignored by Git [S007]. Fields: `version` (6 = CMake 3.25; newest schema of 4.4 is 12), `name`, `hidden`, `inherits`, `generator`, `binaryDir`,
  `cacheVariables` [S007]. Build and test presets point to a configure preset [S007]. `-D` on the command line wins [S025]. Note: JSON has no comments and no
  trailing commas.
- **§4 One command (ST15, 4 min):** `cmake --workflow --preset ci`: configure, build, test [S007][S024]. A CI server runs the same line. A preset does not
  open the developer prompt: Ninja still needs it, Visual Studio supplies it itself [S024].
- **Programs:** P1 (B) one project, tests with exit codes 0 and 1, `ctest` before and after `WILL_FAIL`. P2 (B) a presets file with inheritance where the child
  overrides one variable; print it.
- **Worked:** turn three long command lines of a team into one presets file. Do not use the files of section 7.
- **Misconceptions:** ctest builds first; `-L a -L b` means "a or b"; a hidden preset can be used; presets replace the developer prompt; the highest
  schema version is the best one.

### L07 — Using packages, and becoming one
- **Objectives:** explain how `find_package` finds a package and repair a miss; choose between find_package, FetchContent and vcpkg; install a library and
  export its target; explain every file of the package.
- **§1 find_package (ST16, 8 min):** module mode `FindX.cmake` (guesses), config mode `XConfig.cmake` (from the package) [S017]. `CMAKE_PREFIX_PATH` = list of install
  prefixes; `X_DIR` = folder of the config file [S017]. Version file decides what fits [S017][S023]. Link `X::X`, not `${X_LIBRARIES}` [S017]. Debug: read the message,
  `--debug-find-pkg=X` [S004][S008]; results are cached [S017].
- **§2 FetchContent and vcpkg (ST16, 7 min):** FetchContent builds the sources as part of your project, with your flags; declare everything first, the first
  declaration wins; pin a commit; `FETCHCONTENT_SOURCE_DIR_<NAME>` for a local copy [S018]. `FIND_PACKAGE_ARGS`: try an installed one first [S018]. vcpkg:
  `vcpkg.json` + toolchain file, then plain `find_package` [S019]. Comparison table: our synthesis, say so.
- **§3 Install and export (ST17, 13 min):** rules are written at configure time and run by `cmake --install build --prefix …` [S022][S032]. `install(TARGETS … EXPORT)`: RUNTIME = exe
  and DLL, ARCHIVE = static and import libraries [S022]. Headers with `install(DIRECTORY)` or a FILE_SET; `INCLUDES DESTINATION` copies nothing [S022]. `install(EXPORT … NAMESPACE)`
  writes the targets file; config file includes it and calls `find_dependency` for every public dependency; version file with
  `write_basic_package_version_file` [S023]. `BUILD_INTERFACE`/`INSTALL_INTERFACE`: no absolute paths of your PC in the package [S009][S023]. Alias = namespace: the same name in both
  worlds [S026][S027][S023].
- **§4 Know that it exists (3 min, box, not tested):** one line each: CPack makes ZIP files or installers from the install rules [S024]; precompiled headers, unity builds
  and compiler launchers such as ccache (Ninja or Makefiles) for build speed [S016]; C++20 modules need CMake 3.28 and a `CXX_MODULES` file set [S016]; `.cps` package
  files are new in 4.x [S017]. "None of this was tried for the course, except that CMake scans sources for modules" (visible in the labs).
- **Programs:** P1 (B) a hand-written package found by `CMAKE_PREFIX_PATH`, not found without it, and refused for a wrong version. P2 (B) install an INTERFACE library and print the
  list of files; then move the folder and use it from there ("relocatable").
- **Worked:** the search of `find_package` step by step for one miss, from the error text to the repair.
- **Misconceptions:** `CMAKE_PREFIX_PATH` points to `lib/cmake`; a Find module comes with the library; FetchContent takes the newest declaration; install copies headers by itself;
  the package works without `find_dependency`.


## 6. Question specs (binding IDs, subtopics, types, difficulties)
Answer or key fact in brackets. D = difficulty. Data are fixed; the wording is the writer's. The programs of all
`exercise` rows are in section 7.

### L01 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L01-Q1 | ST01 | mcq | 1 | What is the result of `cmake -S . -B build`? [files for a native build tool, plus the cache]; distractors: object files, an executable, a compiled CMakeLists.txt |
| L01-Q2 | ST01 | exercise | 1 | Write the two commands that configure the project with Ninja into `build` and build it; the source tree must stay clean |
| L01-Q3 | ST01 | true-false | 2 | "You changed CMakeLists.txt. Before `cmake --build build` you must configure again by hand, or the change is ignored." [False: the build re-runs CMake] |
| L01-Q4 | ST02 | mcq | 2 | A build tree was made with the Visual Studio generator. How do you get a Release build? [`cmake --build build --config Release`]; distractors: configure again with `-DCMAKE_BUILD_TYPE=Release`, `--target Release`, a second build tree is required |
| L01-Q5 | ST02 | exercise | 2 | Generator "Ninja Multi-Config": configure **once**, then build Debug and Release |
| L01-Q6 | ST02 | explain | 2 | `cmake -S . -B build -G Ninja` works for a colleague and fails for you in a plain PowerShell; with the Visual Studio generator it works for both. Give the reason and two ways out. [Ninja needs the compiler environment: PATH, INCLUDE, LIB; developer prompt or vcvars, or the VS generator] |
| L01-Q7 | ST03 | mcq | 1 | What does `cmake_minimum_required(VERSION 3.25...4.4)` say? [error below 3.25; policies up to 4.4 are NEW; newer CMake is allowed]; distractors: only 3.25 to 4.4 may be used, CMake 4.4 is downloaded, 4.4 is imitated in every detail |
| L01-Q8 | ST03 | short | 2 | A foreign project starts with `VERSION 3.1` and you cannot edit it. Complete the option that lets CMake 4 configure it: `cmake -S . -B build -D…` [CMAKE_POLICY_VERSION_MINIMUM=3.5; accept with -D, and a higher value such as 3.10] |

### Q-L01
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L01-1 | ST01 | true-false | 1 | "If you delete the build folder, you lose nothing that cannot be made again from the source tree and your configure options." [True] |
| Q-L01-2 | ST01 | explain | 3 | You configured `build` with Ninja; now `cmake -S . -B build -G "Visual Studio 18 2026"` stops with an error about the generator. Explain, name two repairs, and say what is lost with each. [the generator is fixed in the cache; other folder: nothing lost; `--fresh`: all cached settings are gone] |
| Q-L01-3 | ST02 | mcq | 2 | A Ninja tree was configured with `-DCMAKE_BUILD_TYPE=Debug`. What does `cmake --build build --config Release` build? [Debug; the option has no effect]; distractors: Release, both, an error |
| Q-L01-4 | ST02 | short | 1 | Which variable selects the configuration for a single-config generator? [CMAKE_BUILD_TYPE] |
| Q-L01-5 | ST03 | exercise | 1 | Add the missing first line: CMake 3.20 is required, policies as in 4.2 (other numbers than the course default, so it cannot be copied); the check prints the minimum and three policies |
| Q-L01-6 | ST03 | true-false | 1 | "`cmake_minimum_required` may stand anywhere in the top CMakeLists.txt." [False: first, before `project()`] |
| Q-L01-7 | ST03 | explain | 2 | A colleague silences a policy warning with `cmake_policy(SET CMP0135 OLD)`. Why is this only a delay, and what should happen instead? [OLD is deprecated from the start and is removed in a later major version, as 4.0 did with CMP0000–0065; adapt the code, raise the version] |

### L02 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L02-Q1 | ST04 | mcq | 1 | After `set(L red green blue)`: what does `"${L}"` contain? [`red;green;blue`]; distractors: `red green blue`, `red`, `(red, green, blue)` |
| L02-Q2 | ST04 | exercise | 2 | From `files`, keep only names ending in `.cpp`, put `engine/` before each, count them (`sources`, `count`) |
| L02-Q3 | ST04 | short | 1 | `set(F "a.c b.c")`, then `list(LENGTH F n)`: value of `n`? [1] |
| L02-Q4 | ST05 | exercise | 2 | Write the function `to_define(out name)`: `net-io` gives `HAVE_NET_IO`, through the output variable, without leaking variables |
| L02-Q5 | ST05 | mcq | 2 | Function `f` calls a macro whose body runs `return()`. What happens? [`f` itself ends]; distractors: only the macro ends, the script ends with an error, `return()` is ignored |
| L02-Q6 | ST06 | mcq | 1 | CMakeLists.txt has `set(LIMIT 5 CACHE STRING "")`; you configure a new tree with `-DLIMIT=7`. Value? [7]; distractors: 5, `5;7`, empty |
| L02-Q7 | ST06 | explain | 2 | You change `option(APP_GUI "…" OFF)` to `ON` in CMakeLists.txt and build: the GUI is still off. Why? Name two commands that repair your tree. [the cache entry exists, the default is only used for a new one; `-DAPP_GUI=ON`, `-UAPP_GUI`, `--fresh`] |
| L02-Q8 | ST06 | short | 1 | Which `cmake` option throws away the old cache and configures from the start? [--fresh] |

### Q-L02
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L02-1 | ST04 | true-false | 1 | "`message(\"ready\")` and `message(STATUS \"ready\")` write to the same output stream." [False: stderr, stdout] |
| Q-L02-2 | ST04 | explain | 3 | `if(${MODE} STREQUAL "fast")` works for weeks and then stops with "if given arguments: STREQUAL fast". What happened, and what are two right spellings? [MODE empty, the unquoted expansion vanished; `if(MODE STREQUAL "fast")`, `if("${MODE}" STREQUAL "fast")`] |
| Q-L02-3 | ST05 | mcq | 3 | In a function: `set(r 1 PARENT_SCOPE)`, next line `message(STATUS "[${r}]")`; `r` was never set before. Output? [`-- []`]; distractors: `-- [1]`, `-- [r]`, an error |
| Q-L02-4 | ST05 | exercise | 3 | One line inside `add_part(name …)`: read the flag `OPTIONAL`, the single value `LAYER` and the list `FILES` with `cmake_parse_arguments`, prefix `PART` |
| Q-L02-5 | ST05 | true-false | 1 | "A `set()` in the body of a macro changes a variable of the caller." [True] |
| Q-L02-6 | ST06 | mcq | 2 | Your project runs `set(USE_LOG OFF)` and then `add_subdirectory(lib)`; `lib` has `option(USE_LOG "" ON)`. Value inside `lib` (version range of this course)? [OFF: the normal variable exists, `option()` does nothing]; distractors: ON, the user is asked, an error |
| Q-L02-7 | ST06 | short | 2 | The cache holds `X=2`; CMakeLists.txt runs `set(X 1)`. What does `$CACHE{X}` give afterwards? [2] |

### L03 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L03-Q1 | ST07 | mcq | 1 | Type for a header-only library? [INTERFACE]; distractors: STATIC, OBJECT, MODULE |
| L03-Q2 | ST08 | exercise | 2 | `chat` → `net` → `core`: include directories, a define for `net` only, and links, so that each file gets exactly the wanted options (`net`'s public header includes `core`'s) |
| L03-Q3 | ST07 | short | 1 | `add_library(core core.cpp)`, nothing else set: which library type is built? [STATIC; accept static library] |
| L03-Q4 | ST08 | mcq | 1 | The public header `net.hpp` includes `core.hpp`. How does `net` link `core`? [PUBLIC]; distractors: PRIVATE, INTERFACE, no link, only an include directory |
| L03-Q5 | ST08 | explain | 2 | A library compiles, but its application stops with `Cannot open include file: 'lib.h'`. What is the likely mistake in the library, and why is adding the directory to the application the worse repair? [include directory is PRIVATE; every consumer would have to know it, and breaks when it moves] |
| L03-Q6 | ST07 | exercise | 2 | Static library `shapes`, second name `Shapes::shapes`, `viewer` links the second name |
| L03-Q7 | ST09 | true-false | 1 | "A target made in a subdirectory can be linked in the parent's CMakeLists.txt." [True] |
| L03-Q8 | ST09 | mcq | 2 | Sources are collected with `file(GLOB …)`. A colleague pulls your new `parser.cpp` and builds: unresolved symbols. Why? [the glob ran at configure time; no CMakeLists.txt changed, so CMake did not run again]; distractors: Ninja ignores new files for ever, GLOB finds only headers, the cache forbids new files |

### Q-L03
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L03-1 | ST07 | true-false | 2 | "A MODULE library can be named in `target_link_libraries` like a SHARED one." [False: loaded at run time only] |
| Q-L03-2 | ST07 | mcq | 2 | Advantage of linking `Foo::bar` instead of `bar`? [a misspelled name stops CMake; without `::` it would go to the linker as a library file name]; distractors: faster linking, the library is built as a DLL, headers are copied |
| Q-L03-3 | ST08 | short | 1 | Which keyword gives a definition to the consumers but **not** to the library itself? [INTERFACE] |
| Q-L03-4 | ST08 | explain | 3 | Static libraries: `core` has a PUBLIC include directory; `net` links `core` PRIVATE; `app` links `net` PRIVATE. Does `app` see `core`'s headers? Is `core` on `app`'s link line? Explain both. [no; yes: an archive does not contain its dependencies, so CMake passes them to the linker only] |
| Q-L03-5 | ST09 | exercise | 2 | Write `engine/CMakeLists.txt`: static library, public headers in `engine/include`, private ones in `engine/src` |
| Q-L03-6 | ST09 | true-false | 1 | "`set(LOG_LEVEL 3)` in a subdirectory changes `LOG_LEVEL` of the parent." [False: a copy; `PARENT_SCOPE` would] |
| Q-L03-7 | ST09 | mcq | 2 | The top directory defines `app`; `gui/CMakeLists.txt` calls `target_sources(app PRIVATE window.cpp)`. Where does CMake look for the file? [in `gui/`, the directory of the calling file]; distractors: top directory, build tree, every include directory |

### L04 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L04-Q1 | ST10 | mcq | 1 | When is `$<CONFIG:Debug>` evaluated? [in the generate step]; distractors: while the line of CMakeLists.txt runs, by the compiler, when the program starts |
| L04-Q2 | ST10 | exercise | 3 | `LOG_LEVEL` is 3 in Debug and 1 otherwise; `USE_TRACE` is defined only if the option is ON; one call, both configurations |
| L04-Q3 | ST10 | short | 2 | `target_compile_definitions(t PRIVATE $<$<CONFIG:Release>:FAST>)`: which definition does a Debug build get from this line? [none; accept nothing, no definition] |
| L04-Q4 | ST10 | explain | 3 | Why does `if(CMAKE_BUILD_TYPE STREQUAL "Debug")` fail with the Visual Studio generator, and how do you write "define TRACE in Debug" so that it works everywhere? [the configuration is chosen at build time, the variable is ignored; `target_compile_definitions(t PRIVATE $<$<CONFIG:Debug>:TRACE>)`] |
| L04-Q5 | ST11 | mcq | 2 | The public headers of a library use C++20. Best line? [`target_compile_features(lib PUBLIC cxx_std_20)`]; distractors: `set(CMAKE_CXX_FLAGS "/std:c++20")`, `target_compile_options(lib PRIVATE /std:c++20)`, `target_compile_features(lib PRIVATE cxx_std_20)` |
| L04-Q6 | ST11 | exercise | 3 | One INTERFACE library with `/W4` for MSVC and `-Wall -Wextra` for GCC/Clang; `core` and `tool` use it without passing it on |
| L04-Q7 | ST11 | true-false | 1 | "MSVC offers AddressSanitizer, but no UndefinedBehaviorSanitizer." [True] |

### Q-L04
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L04-1 | ST10 | short | 1 | Value of `$<IF:$<BOOL:OFF>,red,blue>`? [blue] |
| Q-L04-2 | ST10 | mcq | 2 | `message(STATUS "$<CONFIG>")` prints? [the text `$<CONFIG>` itself]; distractors: `Debug`, an empty line, an error |
| Q-L04-3 | ST10 | true-false | 2 | "If a condition of `$<cond:text>` gives 0, the whole expression becomes empty and nothing is added." [True] |
| Q-L04-4 | ST11 | explain | 3 | A library on GitHub has `target_compile_options(fastxml PUBLIC -Wall -Werror)`. Describe two different problems for its users and write the better line(s). [consumers get foreign warnings and errors; flags are not understood by MSVC; PRIVATE, chosen per compiler, `-Werror` only as an option] |
| Q-L04-5 | ST11 | mcq | 2 | `CXX_STANDARD 23` is set, `CXX_STANDARD_REQUIRED` is not, and the compiler knows only C++20. What happens? [CMake silently uses an older standard]; distractors: CMake stops, the compiler is updated, the target is skipped |
| Q-L04-6 | ST11 | exercise | 2 | Option `CODEC_ASAN`: if ON, `codec_sanitize` gives `-fsanitize=address` to compiling **and** linking |

### W1-review (day 5, 15 questions, about 34 min; mixed order, no lesson names in the text)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| W1-Q1 | ST01 | short | 1 | Name of the file in the build tree that keeps your `-D` settings? [CMakeCache.txt] |
| W1-Q2 | ST08 | exercise | 2 | `meter` → `log` → `config` (header-only): place an include directory and two definitions so that `main.cpp` gets only `LOG_API` |
| W1-Q3 | ST02 | mcq | 2 | Generator "Ninja Multi-Config", plain `cmake --build build`, nothing else set. Which configuration? [Debug]; distractors: Release, all of them, none: error |
| W1-Q4 | ST04 | short | 2 | `set(L "a;;b")`: how often does the body of `foreach(x ${L})` run? [2; the empty element vanishes] |
| W1-Q5 | ST03 | mcq | 2 | Your project says `VERSION 3.5`; CMake 4.4 warns that compatibility below 3.10 will go away. Best reaction? [raise it to a range such as `3.25...4.4` and test]; distractors: switch deprecation warnings off, install CMake 3, delete the line |
| W1-Q6 | ST05 | explain | 3 | `macro(build_it verbose)` contains `if(verbose)` and never takes the branch, even for `build_it(ON)`; as a function it works. Explain, and name one more danger of macros. [the parameter is replaced text, no variable: `if()` looks up a variable `verbose`; writes into the caller, `return()` leaves the caller] |
| W1-Q7 | ST06 | exercise | 1 | Three configure commands for one tree: level 9; then again without any option; then remove the entry, so that the default returns |
| W1-Q8 | ST07 | mcq | 2 | What is special about an OBJECT library? [the sources are compiled, but no archive is made; the object files go into the consumers]; distractors: it is loaded at run time, it has no sources, it is always a DLL |
| W1-Q9 | ST08 | true-false | 2 | "`target_link_libraries(net core)`, without a keyword, hides `core` from the consumers of `net`." [False: transitive] |
| W1-Q10 | ST09 | mcq | 2 | `add_subdirectory(third_party/json SYSTEM)`: what is `SYSTEM` for? [its headers count as system headers, so your strict warnings stay quiet about them]; distractors: it is installed into Windows, only administrators build it, it is searched before your own headers |
| W1-Q11 | ST10 | short | 2 | Write the generator expression that gives the text `PROFILE` in RelWithDebInfo builds and nothing otherwise (not the TRACE/Debug pair of L04-Q4). [$<$<CONFIG:RelWithDebInfo>:PROFILE>; accept the $<IF:…> form] |
| W1-Q12 | ST11 | explain | 2 | Top of an old file: `set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} /W4 /std:c++20")`. Name two disadvantages and the target-based replacement. [every target, third-party ones too; only MSVC spelling, language standard hidden from CMake; `target_compile_options`, `target_compile_features`] |
| W1-Q13 | ST02 | explain | 3 | Two colleagues both configure with `-DCMAKE_BUILD_TYPE=Release` and run `cmake --build build`. One uses Ninja, the other Visual Studio, and only the second one gets a slow program. Explain, and give the right commands for both. [multi-config ignores the variable and builds its default, Debug; `--config Release`] |
| W1-Q14 | ST04 | exercise | 3 | Split a tag such as `v2.14.3-rc1` into major and minor with `MATCHES`; `modern` is yes from 2.10 on; a tag without a version gives 0 and 0 |
| W1-Q15 | ST06 | mcq | 3 | CMakeLists.txt: `set(WITH_SSL ON)`, later `if(WITH_SSL)`. A user configures with `-DWITH_SSL=OFF`. Result? [ON: the normal variable hides the cache entry]; distractors: OFF, an error, OFF only in a new tree |

### L05 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L05-Q1 | ST12 | mcq | 1 | `tables.cpp` is made from `tables.csv` by a script and must follow every edit of the CSV file. Which command? [`add_custom_command(OUTPUT …)`]; distractors: `configure_file`, `file(GENERATE)`, `execute_process` in CMakeLists.txt |
| L05-Q2 | ST12 | exercise | 1 | Make `generated/build_info.h` from the template; `${HOME}` in it must stay as it is |
| L05-Q3 | ST12 | short | 2 | The template has the line `#cmakedefine USE_ZLIB`, the variable is OFF. Which line appears in the generated header? [/* #undef USE_ZLIB */] |
| L05-Q4 | ST12 | exercise | 3 | Rule for `list.txt`: made by the script from `words.txt`, part of the normal build, repeated after a change |
| L05-Q5 | ST13 | mcq | 1 | What does the MSVC linker need to link a program against a DLL? [the import library (.lib)]; distractors: the .dll itself, the .pdb, the .def file of the program |
| L05-Q6 | ST13 | explain | 2 | A program links without an error, but ends at once with exit code 0xC0000135. What is wrong, and what are two ways to repair it in CMake? [DLL not found at run time; common runtime output directory, copying `TARGET_RUNTIME_DLLS` after the build] |
| L05-Q7 | ST13 | short | 2 | Which generator expression lists all DLLs that target `app` needs at run time? [$<TARGET_RUNTIME_DLLS:app>; accept TARGET_RUNTIME_DLLS] |

### Q-L05
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L05-1 | ST12 | true-false | 1 | "A command in `add_custom_target(docs ALL COMMAND …)` runs in every build, even if nothing changed." [True] |
| Q-L05-2 | ST12 | explain | 3 | Two complaints: (a) after a change in the generator script the generated file stays old; (b) a second custom command is never run at all. Give the cause and repair of each. [(a) script missing in DEPENDS; (b) no target uses the output: list it as a source or in a custom target of the same directory] |
| Q-L05-3 | ST12 | mcq | 2 | `configure_file(version.h.in version.h)` works, yet the compiler does not find `version.h`. Repair? [add `${CMAKE_CURRENT_BINARY_DIR}` to the target's include directories]; distractors: write the header into the source tree, add `${CMAKE_SOURCE_DIR}`, run the build twice |
| Q-L05-4 | ST13 | mcq | 2 | A library is switched from STATIC to SHARED without any other change. With MSVC, the program that uses it no longer links because the .lib file is missing. Why? [nothing is exported, so no import library is made]; distractors: DLLs have no .lib files, the DLL must be built in Release, the .lib is in the install prefix |
| Q-L05-5 | ST13 | short | 1 | Which CMake command writes a header with the export macro for a library? [generate_export_header] |
| Q-L05-6 | ST13 | exercise | 2 | One line at the top: `player.exe` and `codec.dll`, made in different directories, both land in `bin` of the build tree |

### L06 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L06-Q1 | ST14 | mcq | 1 | When does a test pass, if no property is set? [exit code 0]; distractors: no output on stderr, the word "passed" in the output, it ends within one second |
| L06-Q2 | ST14 | exercise | 2 | Register three tests and label two of them `fast` (commands are given: `cmake -E true`, `cmake -E echo big`) |
| L06-Q3 | ST14 | short | 1 | Which option makes `ctest` print the output of failed tests only? [--output-on-failure] |
| L06-Q4 | ST14 | explain | 2 | You break a function on purpose, run `ctest --test-dir build`, and everything passes. Why, and which two steps belong together? [ctest runs the old program, it does not build; build, then test, e.g. as a workflow preset] |
| L06-Q5 | ST15 | mcq | 1 | Where does the path to your own private toolchain belong? [`CMakeUserPresets.json`, not committed]; distractors: `CMakePresets.json`, `CMakeLists.txt`, `CMakeCache.txt` committed to Git |
| L06-Q6 | ST15 | exercise | 2 | Write `CMakePresets.json`: hidden `base`, `debug` and `release` inherit from it, build trees in `out/<preset name>` |
| L06-Q7 | ST15 | true-false | 1 | "`cmake --preset base` works for a preset with `\"hidden\": true`." [False: only for inheriting] |

### Q-L06
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L06-1 | ST14 | mcq | 1 | Visual Studio generator; `ctest --test-dir build` says "Test not available without configuration". Repair? [add `-C Debug`]; distractors: set `CMAKE_BUILD_TYPE`, call `enable_testing()`, `--config Debug` |
| Q-L06-2 | ST14 | true-false | 2 | "`ctest -L net -L slow` runs the tests that have the label `net`, the label `slow`, or both." [False: only those with both] |
| Q-L06-3 | ST14 | exercise | 3 | `open`, `query`, `close`: use a fixture, so that `ctest -R query` opens the store first and closes it afterwards |
| Q-L06-4 | ST15 | short | 1 | Command that configures the project in the current directory with the configure preset `dev`? [cmake --preset dev; accept --preset=dev] |
| Q-L06-5 | ST15 | explain | 3 | Your presets file says `"version": 12`. It works for you, but a colleague with CMake 3.28 gets an error. Explain, choose a better number and give the rule. [the schema needs CMake 4.4; 6 is enough for workflow presets (3.25); lowest version that has the fields you use] |
| Q-L06-6 | ST15 | mcq | 2 | Preset `dev` sets `LEVEL` to 1; you run `cmake --preset dev -DLEVEL=5`. Value? [5: the command line wins]; distractors: 1, an error, both as a list |

### L07 checks
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| L07-Q1 | ST16 | mcq | 1 | Which file does `find_package(Units CONFIG)` look for? [`UnitsConfig.cmake` or `units-config.cmake`, delivered by the package]; distractors: `FindUnits.cmake`, `units.lib`, `vcpkg.json` |
| L07-Q2 | ST16 | exercise | 2 | `rocket` needs package `units`, at least 1.4, with a hard error if it is missing; link its target |
| L07-Q3 | ST16 | explain | 2 | Give one situation in which you would take FetchContent and one for an installed package (`find_package`, for example through vcpkg), each with a reason and one disadvantage. [small source library, same flags, pinned commit: builds with your project, name clashes; large or binary library: no build time, but must be provided] |
| L07-Q4 | ST17 | exercise | 3 | Install rules for a header-only library: target in an export set, headers, targets file with namespace |
| L07-Q5 | ST17 | short | 1 | Option of `cmake --install build` that chooses another target folder without configuring again? [--prefix] |
| L07-Q6 | ST17 | mcq | 2 | Why is the include directory written as `$<BUILD_INTERFACE:…/include>` and `$<INSTALL_INTERFACE:include>`? [the installed package must not contain a path of your source tree]; distractors: faster builds, Debug and Release headers differ, Ninja needs both |
| L07-Q7 | ST17 | true-false | 2 | "`install(TARGETS lib … INCLUDES DESTINATION include)` copies the header files." [False: only a search path for consumers] |

### Q-L07
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| Q-L07-1 | ST16 | short | 1 | A package is installed in `C:/sdk/units`, in a subfolder `lib/cmake/units`. Which variable do you set to `C:/sdk/units`? [CMAKE_PREFIX_PATH] |
| Q-L07-2 | ST16 | true-false | 2 | "If two parts of a build declare the same name with `FetchContent_Declare`, the first declaration counts." [True] |
| Q-L07-3 | ST16 | mcq | 2 | How does plain `find_package(fmt CONFIG REQUIRED)` find the packages of vcpkg? [through vcpkg's toolchain file, set in `CMAKE_TOOLCHAIN_FILE`]; distractors: vcpkg copies them into the source tree, CMake asks the vcpkg server, through `FindVcpkg.cmake` |
| Q-L07-4 | ST17 | mcq | 2 | Installed is 1.4.0, the version file has `SameMajorVersion`. Which request is refused? [`find_package(x 2.0)`]; distractors: `1.2`, `1.4`, a call without a version |
| Q-L07-5 | ST17 | explain | 3 | `netlib` links `fmt::fmt` PUBLIC. Its `netlibConfig.cmake` only includes `netlibTargets.cmake`. What does a consumer see, and what is missing? [CMake stops: target `fmt::fmt` not found; `include(CMakeFindDependencyMacro)` and `find_dependency(fmt)` before the include] |
| Q-L07-6 | ST17 | exercise | 3 | Complete the package `ringbuf`: version file (same major version) and installation of config and version file; the check asks for 1.2, 1.5 and 2.0 |

### W2-review (day 9, 18 questions, about 43 min; mixed order, no lesson names in the text)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| W2-Q1 | ST14 | mcq | 2 | A test has `WILL_FAIL TRUE`; its program ends with exit code 3. Result? [passed]; distractors: failed, skipped, not run |
| W2-Q2 | ST12 | exercise | 3 | Two rules in a chain: `model.txt` → `model.ast` → `model.bin`, target `bundle`; a change of the text **or** the script must reach the end |
| W2-Q3 | ST13 | mcq | 2 | `codec.dll` (new) lies beside the program, an old `codec.dll` in a folder on PATH. Which one is loaded? [the one beside the program]; distractors: the one on PATH, the newer one by date, an error because of the doubt |
| W2-Q4 | ST17 | short | 2 | Build tree `build` of a multi-config generator: command that installs the Release build into `dist`? [cmake --install build --config Release --prefix dist; accept the other order] |
| W2-Q5 | ST15 | explain | 3 | The CI script of a project has 14 lines of cmake and ctest options; developers cannot reproduce its errors. What do you propose, and what is gained? [workflow preset with configure, build, test; the same command everywhere, reviewed in Git; the developer prompt is still needed on Windows] |
| W2-Q6 | ST16 | exercise | 2 | Optional dependency: with `fastzip` link it and define `BACKUP_ZIP=1`, without it `BACKUP_ZIP=0`; no error in either case |
| W2-Q7 | ST01 | mcq | 1 | You want to see the complete compiler command lines during a build. Which command? [`cmake --build build -v`]; distractors: `cmake -S . -B build --trace`, `cmake -N -LA -B build`, `ctest -V` |
| W2-Q8 | ST05 | short | 1 | Which variable holds the arguments of a function that have no parameter name? [ARGN] |
| W2-Q9 | ST12 | true-false | 2 | "A file made with `file(GENERATE)` can be read in the next line of CMakeLists.txt." [False: it exists only after the generate step] |
| W2-Q10 | ST17 | explain | 3 | A package works on your PC. On another PC its users get include paths below `D:/work/foo`. Where does this path come from, and how do you build a package that can be moved? [absolute path in the interface; `INSTALL_INTERFACE` relative to the prefix, imported targets instead of paths] |
| W2-Q11 | ST03 | true-false | 2 | "With CMake 4.4 you can still get the old behaviour of CMP0054 by setting the policy to OLD." [False: removed in 4.0] |
| W2-Q12 | ST07 | mcq | 1 | What is an IMPORTED target? [a target for something built elsewhere, without build rules]; distractors: a copy of your target in another directory, a library downloaded by CMake, a target made by `add_subdirectory` |
| W2-Q13 | ST14 | exercise | 2 | Set the pass rules of three tests: version 3.x in the output, expected failure, skipped when there is no printer |
| W2-Q14 | ST15 | exercise | 2 | Complete the presets file: build preset and test preset `dev`, workflow preset `ci` with three steps |
| W2-Q15 | ST09 | explain | 3 | One CMakeLists.txt of 600 lines: library, two programs, tests, all sources by GLOB, `include_directories` at the top. Propose a structure and three changes. [a directory and file per part; targets with explicit sources and PUBLIC/PRIVATE include directories; any reasonable layout counts] |
| W2-Q16 | ST08 | short | 2 | `core` has `target_compile_definitions(core PRIVATE CACHE_SIZE=8)`; `net` links `core` PUBLIC, `app` links `net`. How many of the **three** targets are compiled with `CACHE_SIZE`? [1; accept one, only core] |
| W2-Q17 | ST16 | mcq | 2 | Why link `fmt::fmt` instead of `${FMT_LIBRARIES}` and `${FMT_INCLUDE_DIRS}`? [the target brings include directories, definitions and its own dependencies with it]; distractors: it is linked statically, variables are forbidden in CMake 4, it needs no `find_package` |
| W2-Q18 | ST13 | explain | 3 | One project builds `codec` (SHARED) and `codec_static` (STATIC) from the same sources. `generate_export_header(codec)` is called once, and both targets use that header. Programs linked with `codec` work; programs linked with `codec_static` stop with unresolved symbols that start with `__imp_`. Explain and repair. [the header was made for the DLL and says dllimport to everybody else; `target_compile_definitions(codec_static PUBLIC CODEC_STATIC_DEFINE)`; PUBLIC, because the program includes the header too] |

### final (day 10, 34 questions, 2 per subtopic, about 66 min)
| ID | ST | Type | D | Content |
|---|---|---|---|---|
| F-Q1 | ST01 | short | 1 | Command that builds only the target `docs` in the existing build tree `build`? [cmake --build build --target docs; accept -t docs] |
| F-Q2 | ST01 | true-false | 1 | "`cmake -S . -B build` recompiles the changed source files." [False: it only configures and generates] |
| F-Q3 | ST02 | explain | 3 | You want to debug in Visual Studio without opening a special terminal, and also give your editor a `compile_commands.json`. Which generator for which purpose, in which terminal, and may they share a build tree? [VS generator, any terminal; Ninja in the developer prompt; two trees] |
| F-Q4 | ST02 | mcq | 2 | How does a CMakeLists.txt find out reliably whether the generator is multi-config? [global property `GENERATOR_IS_MULTI_CONFIG`]; distractors: `if(CMAKE_BUILD_TYPE)`, `if(WIN32)`, the name of the build folder |
| F-Q5 | ST03 | short | 1 | Below which version does `cmake_minimum_required` become an error in CMake 4? Give the number. [3.5] |
| F-Q6 | ST03 | mcq | 2 | Why give an upper bound as in `3.25...4.4`, when newer versions are allowed anyway? [policies up to 4.4 become NEW, although 3.25 is still enough to configure]; distractors: CMake 4.5 refuses the project, it makes configuring faster, features of 4.4 become available in 3.25 |
| F-Q7 | ST04 | exercise | 2 | Two parallel lists: join `name=version` for all versions from 1.0 on; one name contains a space |
| F-Q8 | ST04 | mcq | 1 | Which condition compares the versions 1.10 and 1.9 correctly? [`if(V VERSION_GREATER 1.9)`]; distractors: `GREATER`, `STRGREATER`, `MATCHES` |
| F-Q9 | ST05 | short | 1 | Which keyword of `set()` writes into the caller of a function? [PARENT_SCOPE] |
| F-Q10 | ST05 | short | 3 | `set(v top)`; macro `m` runs `set(v A)`; function `f` calls `m()`. Value of `v` in the caller after `f()`? [top] |
| F-Q11 | ST06 | mcq | 2 | What is the price of `set(LIMIT 10 CACHE STRING "" FORCE)`? [it overwrites the user's `-DLIMIT` in every configure run]; distractors: the cache is deleted, LIMIT becomes read-only for ever, only the GUI can change it |
| F-Q12 | ST06 | explain | 3 | "I pass `-DTOOL_FAST=ON`, but nothing changes." Give three different causes and how you would check each. [typo: "not used by the project" warning, cache listing; normal variable hides it: `$CACHE{}`, search for `set(`; FORCE; other build tree] |
| F-Q13 | ST07 | true-false | 1 | "`add_library(core core.cpp)` makes a shared library if `BUILD_SHARED_LIBS` is ON." [True] |
| F-Q14 | ST07 | short | 2 | `target_compile_definitions(hdr … X=1)` for an INTERFACE library `hdr`: which keyword is the only one allowed? [INTERFACE] |
| F-Q15 | ST08 | exercise | 3 | `shop` → `orders` → `money`, `db`: include directories, private and consumer-only definitions, links; `main.cpp` must see nothing of `db` |
| F-Q16 | ST08 | mcq | 2 | Your library uses zlib only in one .cpp file. How do you link it? [PRIVATE]; distractors: PUBLIC, INTERFACE, not at all, the application links it |
| F-Q17 | ST09 | short | 2 | Which keyword of `add_subdirectory` keeps the targets of a third-party project out of the default build? [EXCLUDE_FROM_ALL] |
| F-Q18 | ST09 | mcq | 2 | What does the CMake manual say about `file(GLOB … CONFIGURE_DEPENDS)` for source files? [still not recommended: not reliable with every generator, and it costs a check in each build]; distractors: required since 4.0, removed in 4.0, recommended for large projects |
| F-Q19 | ST10 | exercise | 2 | One `file(GENERATE)`: `service-Debug.ini` and `service-Release.ini` with the same port and different log levels |
| F-Q20 | ST10 | true-false | 1 | "`if($<CONFIG:Debug>)` is a correct test for a Debug build." [False: not evaluated at configure time] |
| F-Q21 | ST11 | mcq | 2 | One static library must use the static C++ runtime like the rest of your program. Which setting does CMake offer? [the target property `MSVC_RUNTIME_LIBRARY`]; distractors: `BUILD_SHARED_LIBS=OFF`, `CXX_EXTENSIONS`, `WINDOWS_EXPORT_ALL_SYMBOLS` |
| F-Q22 | ST11 | short | 1 | Which command belongs to the argument `cxx_std_20`? [target_compile_features] |
| F-Q23 | ST12 | short | 1 | Which clause of `add_custom_command(OUTPUT …)` lists the files whose change repeats the command? [DEPENDS] |
| F-Q24 | ST12 | explain | 2 | Choose a tool for each and give the reason: (a) header with the project version, (b) settings file that differs between Debug and Release, (c) C++ code from a schema file that changes often. [configure_file; file(GENERATE); add_custom_command] |
| F-Q25 | ST13 | mcq | 2 | `WINDOWS_EXPORT_ALL_SYMBOLS` is ON. What still needs a hand-written declaration? [global variables used by the consumer (`dllimport`)]; distractors: free functions of the library, the program's `main`, nothing |
| F-Q26 | ST13 | short | 2 | `install(TARGETS codec …)` for a DLL: which artifact kind (keyword) covers the .dll file itself? [RUNTIME] |
| F-Q27 | ST14 | exercise | 2 | Register `store.read` (a `cmake -P` script) with an environment variable, the label `data` and a time limit of 10 seconds |
| F-Q28 | ST14 | mcq | 1 | What does `gtest_discover_tests(unit)` do? [it asks the built program for its cases and registers each one with CTest]; distractors: it searches the sources with GLOB, it downloads GoogleTest, it writes tests for public functions |
| F-Q29 | ST15 | explain | 2 | A new colleague clones a project with a configure, build and test preset `dev`. Write the three commands, and say what she would put into `CMakeUserPresets.json` and what not. [cmake --preset dev; cmake --build --preset dev; ctest --preset dev; own paths and variants, not the shared settings; do not commit] |
| F-Q30 | ST15 | short | 2 | Which macro in `binaryDir` is replaced by the name of the preset? [${presetName}; accept presetName] |
| F-Q31 | ST16 | exercise | 3 | Declare `tinylog` with FetchContent (URL and commit are given) and link it; the check supplies a local copy, so there is no download |
| F-Q32 | ST16 | mcq | 2 | `find_package(Foo)` finds nothing, although Foo is installed. Which option shows every place CMake has searched? [`--debug-find-pkg=Foo`]; distractors: `--log-level=ERROR`, `--build build -v`, `-N -LA` |
| F-Q33 | ST17 | explain | 3 | Name the files that an installed library package with a DLL consists of, and the purpose of each one. [header, .dll in bin, .lib in lib, Targets file(s), Config file, ConfigVersion file] |
| F-Q34 | ST17 | mcq | 2 | Why should the alias in your build (`logo::logo`) and the namespace in `install(EXPORT)` give the same name? [consumers write the same line, whether the library is a subdirectory or an installed package]; distractors: CMake refuses other names, the linker needs it, the DLL gets this file name |

### Non-overlap rules
- An item may touch a fact that another item tests, but with another situation, direction or answer. The groups most
  at risk, and the difference to keep:
  - L01-Q1, F-Q2: what configuring makes · what it does not do
  - L01-Q4, Q-L01-3, W1-Q3, W1-Q13: option for VS · useless option with Ninja · default of Multi-Config · two colleagues compared
  - L01-Q6, F-Q3, W2-Q5: why Ninja fails · choose generators for two purposes · CI proposal
  - L01-Q7, Q-L01-5, F-Q6, W1-Q5: meaning · write it · reason for the upper bound · react to a warning
  - L01-Q8, F-Q5, Q-L01-7, W2-Q11: escape option · number 3.5 · OLD is a delay · removed policies
  - L02-Q3, W1-Q4, Q-L02-2: space in quotes · empty element · empty condition
  - L02-Q5, Q-L02-5, W1-Q6, F-Q10: `return()` · `set()` · parameter · macro inside a function
  - Q-L02-3, F-Q9: effect inside the function · name of the keyword
  - L02-Q6, L02-Q7, W1-Q7, W1-Q15, F-Q11, F-Q12: -D wins · changed default · commands · hidden by a normal variable · FORCE · diagnosis
  - L03-Q2, W1-Q2, F-Q15: chain PUBLIC · header-only and PRIVATE · four targets with a consumer-only define
  - L03-Q4, F-Q16, Q-L03-3: PUBLIC · PRIVATE · INTERFACE
  - L03-Q5, Q-L03-4, W2-Q16: missing header · header and link line · counting definitions
  - Q-L03-2, F-Q34: typo protection · one name in both worlds
  - L03-Q8, F-Q18, W2-Q15: symptom · manual's opinion · restructure
  - L04-Q4, W1-Q11, F-Q20: argue · write the expression · `if($<…>)`
  - L04-Q6, Q-L04-4, W1-Q12: build it · PUBLIC in a library · global flags
  - L05-Q4, W2-Q2, Q-L05-2: one rule · chain · diagnosis
  - L05-Q6, Q-L05-6, W2-Q3, W2-Q18: not found · common folder · search order · one header for two library types
  - Q-L06-3, W2-Q13, F-Q27: fixture · pass rules · environment, label, time limit
  - L06-Q6, W2-Q14, F-Q29: configure presets · the other presets · use them
  - L07-Q2, W2-Q6, F-Q31: required · optional · FetchContent
  - L07-Q4, Q-L07-6, F-Q33: rules · version and config · explain the files
  - L07-Q6, W2-Q10: why two interfaces · a package with a wrong path
- Lessons and labs never show the data or the solved lines of a quiz, review or final item. Worked programs differ from all
  exercises in section 7 (project, target and variable names, situation). Labs may repeat ideas.
- Everything under "Not tested" in the teaching plan: no question anywhere.


## 7. Tested prototypes of the 33 exercises (teacher-only)
Each ran three times with identical output on CMake 4.4.4 and Python 3.12: twice with the environment of a plain terminal,
once inside the Visual Studio environment; the slowest took 1.7 s. With an empty student block the program runs without a Python
error and the output differs. The letter in the heading is the harness (B or C). Blocks: program body (`@@` = student
part), student part = reference solution (goes into `solution` only), expected output. Use the assembler of section 2.

### L01-Q2 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(hello LANGUAGES NONE)
add_custom_target(greet ALL COMMAND ${CMAKE_COMMAND} -E echo "hello from the build")
""")
# --- your commands, one per line ---
run(r"""
@@
""")
# --- check (do not change) ---
print("source tree:", *sorted(os.listdir()))
```
Student:
```
cmake -S . -B build -G Ninja
cmake --build build
```
Expected:
```
hello from the build
source tree: CMakeLists.txt build
```

### L01-Q5 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(hello LANGUAGES NONE)
add_custom_target(which ALL COMMAND ${CMAKE_COMMAND} -E echo "building $<CONFIG>")
""")
# --- your commands, one per line ---
run(r"""
@@
""")
# --- check (do not change) ---
print("build trees:", *[n for n in sorted(os.listdir()) if os.path.isdir(n)])
```
Student:
```
cmake -S . -B build -G "Ninja Multi-Config"
cmake --build build --config Debug
cmake --build build --config Release
```
Expected:
```
building Debug
building Release
build trees: build
```

### Q-L01-5 (B)
```python
write("CMakeLists.txt", r"""
# --- your CMake code ---
@@
project(old LANGUAGES NONE)
# --- check (do not change) ---
message(STATUS "minimum: ${CMAKE_MINIMUM_REQUIRED_VERSION}")
foreach(p CMP0077 CMP0140 CMP0186)
  cmake_policy(GET ${p} value)
  message(STATUS "${p}: ${value}")
endforeach()
""")
run("cmake -S . -B build -G Ninja")
```
Student:
```
cmake_minimum_required(VERSION 3.20...4.2)
```
Expected:
```
-- minimum: 3.20
-- CMP0077: NEW
-- CMP0140: NEW
-- CMP0186: NEW
```

### L02-Q2 (B)
```python
write("pick.cmake", r"""
set(files src/lexer.cpp src/lexer.hpp README.md src/net/socket.cpp docs/cpp.txt)
# --- your CMake code ---
@@
# --- check (do not change) ---
message(STATUS "${count} files")
foreach(f IN LISTS sources)
  message(STATUS "${f}")
endforeach()
""")
run("cmake -P pick.cmake")
```
Student:
```
set(sources ${files})
list(FILTER sources INCLUDE REGEX "\\.cpp$")
list(TRANSFORM sources PREPEND "engine/")
list(LENGTH sources count)
```
Expected:
```
-- 2 files
-- engine/src/lexer.cpp
-- engine/src/net/socket.cpp
```

### L02-Q4 (B)
```python
write("macro_name.cmake", r"""
# --- your CMake code ---
@@
# --- check (do not change) ---
to_define(first net-io)
to_define(second tls)
message(STATUS "${first} ${second}")
message(STATUS "leaked: [${name}${upper}${result}]")
""")
run("cmake -P macro_name.cmake")
```
Student:
```
function(to_define out name)
  string(REPLACE "-" "_" result "${name}")
  string(TOUPPER "${result}" result)
  set(${out} "HAVE_${result}" PARENT_SCOPE)
endfunction()
```
Expected:
```
-- HAVE_NET_IO HAVE_TLS
-- leaked: []
```

### Q-L02-4 (B)
```python
write("parts.cmake", r"""
function(add_part name)
# --- your CMake code ---
@@
  # --- check (do not change) ---
  list(LENGTH PART_FILES n)
  message(STATUS "${name}: layer=${PART_LAYER} files=${n} optional=${PART_OPTIONAL}")
endfunction()
add_part(net LAYER core FILES socket.c dns.c OPTIONAL)
add_part(ui FILES window.c LAYER front)
""")
run("cmake -P parts.cmake")
```
Student:
```
cmake_parse_arguments(PART "OPTIONAL" "LAYER" "FILES" ${ARGN})
```
Expected:
```
-- net: layer=core files=2 optional=TRUE
-- ui: layer=front files=1 optional=FALSE
```

### L03-Q2 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(chat LANGUAGES CXX)
add_library(core STATIC core/core.cpp)
add_library(net STATIC net/net.cpp)
add_executable(chat main.cpp)
# --- your CMake code ---
@@
""")
for name in ("core/core.cpp", "net/net.cpp", "main.cpp"):
    write(name, "")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
```
Student:
```
target_include_directories(core PUBLIC core/include)
target_include_directories(net PUBLIC net/include)
target_compile_definitions(net PRIVATE NET_TRACE)
target_link_libraries(net PUBLIC core)
target_link_libraries(chat PRIVATE net)
```
Expected:
```
core.cpp: -Icore/include
net.cpp: -DNET_TRACE -Inet/include -Icore/include
main.cpp: -Inet/include -Icore/include
```

### L03-Q6 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(paint LANGUAGES CXX)
add_executable(viewer viewer.cpp)
# --- your CMake code ---
@@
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
```
Student:
```
add_library(shapes STATIC shapes.cpp)
add_library(Shapes::shapes ALIAS shapes)
target_link_libraries(viewer PRIVATE Shapes::shapes)
```
Expected:
```
-- type: STATIC_LIBRARY
-- real name: shapes
-- viewer links: Shapes::shapes
```

### Q-L03-5 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(game LANGUAGES CXX)
add_subdirectory(engine)
add_executable(game main.cpp)
target_link_libraries(game PRIVATE engine)
""")
write("engine/CMakeLists.txt", r"""
# --- your CMake code ---
@@
""")
for name in ("main.cpp", "engine/src/engine.cpp"):
    write(name, "")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
```
Student:
```
add_library(engine STATIC src/engine.cpp)
target_include_directories(engine PUBLIC include PRIVATE src)
```
Expected:
```
main.cpp: -Iengine/include
engine.cpp: -Iengine/include -Iengine/src
```

### L04-Q2 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(levels LANGUAGES NONE)
option(LEVELS_TRACE "Write a trace file" OFF)
add_library(levels INTERFACE)
# --- your CMake code ---
@@
# --- check (do not change) ---
file(GENERATE OUTPUT "defs-$<CONFIG>.txt" CONTENT "$<CONFIG>: $<TARGET_PROPERTY:levels,INTERFACE_COMPILE_DEFINITIONS>")
""")
for trace in ("OFF", "ON"):
    run(f'cmake -S . -B build -G "Ninja Multi-Config" -DLEVELS_TRACE={trace}')
    show("build/defs-Debug.txt")
    show("build/defs-Release.txt")
```
Student:
```
target_compile_definitions(levels INTERFACE
  LOG_LEVEL=$<IF:$<CONFIG:Debug>,3,1>
  $<$<BOOL:${LEVELS_TRACE}>:USE_TRACE>)
```
Expected:
```
Debug: LOG_LEVEL=3
Release: LOG_LEVEL=1
Debug: LOG_LEVEL=3;USE_TRACE
Release: LOG_LEVEL=1;USE_TRACE
```

### L04-Q6 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(tool LANGUAGES CXX)
add_library(core STATIC core.cpp)
add_executable(tool main.cpp)
target_link_libraries(tool PRIVATE core)
# --- your CMake code ---
@@
""")
write("core.cpp", "")
write("main.cpp", "")
# --- check (do not change) ---
for compiler in ("GNU", "MSVC"):
    print(compiler)
    pretend(compiler)
    run(f"cmake -S . -B {compiler} -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
    flags(compiler)
```
Student:
```
add_library(tool_warnings INTERFACE)
target_compile_options(tool_warnings INTERFACE
  $<$<CXX_COMPILER_ID:MSVC>:/W4>
  $<$<CXX_COMPILER_ID:GNU,Clang>:-Wall>
  $<$<CXX_COMPILER_ID:GNU,Clang>:-Wextra>)
target_link_libraries(core PRIVATE tool_warnings)
target_link_libraries(tool PRIVATE tool_warnings)
```
Expected:
```
GNU
core.cpp: -Wall -Wextra
main.cpp: -Wall -Wextra
MSVC
core.cpp: /W4
main.cpp: /W4
```

### Q-L04-6 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(codec LANGUAGES CXX)
add_library(codec_sanitize INTERFACE)
# --- your CMake code ---
@@
add_library(codec STATIC codec.cpp)
target_link_libraries(codec PRIVATE codec_sanitize)
add_executable(play main.cpp)
target_link_libraries(play PRIVATE codec codec_sanitize)
# --- check (do not change) ---
file(GENERATE OUTPUT link.txt CONTENT "play link options: $<TARGET_PROPERTY:play,LINK_OPTIONS>")
""")
write("codec.cpp", "")
write("main.cpp", "")
pretend("GNU")
for tree, arg in (("plain", ""), ("asan", "-DCODEC_ASAN=ON")):
    print(tree)
    run(f"cmake -S . -B {tree} -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON {arg}")
    flags(tree)
    show(f"{tree}/link.txt")
```
Student:
```
option(CODEC_ASAN "Build with AddressSanitizer" OFF)
if(CODEC_ASAN)
  target_compile_options(codec_sanitize INTERFACE -fsanitize=address)
  target_link_options(codec_sanitize INTERFACE -fsanitize=address)
endif()
```
Expected:
```
plain
codec.cpp:
main.cpp:
play link options:
asan
codec.cpp: -fsanitize=address
main.cpp: -fsanitize=address
play link options: -fsanitize=address
```

### W1-Q2 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(meter LANGUAGES CXX)
add_library(config INTERFACE)
add_library(log STATIC log.cpp)
add_executable(meter main.cpp)
# --- your CMake code ---
@@
""")
write("log.cpp", "")
write("main.cpp", "")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
```
Student:
```
target_include_directories(config INTERFACE config/include)
target_compile_definitions(log PRIVATE LOG_BUFFER=4096 PUBLIC LOG_API=2)
target_link_libraries(log PRIVATE config)
target_link_libraries(meter PRIVATE log)
```
Expected:
```
log.cpp: -DLOG_API=2 -DLOG_BUFFER=4096 -Iconfig/include
main.cpp: -DLOG_API=2
```

### W1-Q7 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(cachedemo LANGUAGES NONE)
set(DEMO_LEVEL 1 CACHE STRING "Compression level")
message(STATUS "level=${DEMO_LEVEL}")
""")
# --- your commands, one per line ---
run(r"""
@@
""")
```
Student:
```
cmake -S . -B build -G Ninja -DDEMO_LEVEL=9
cmake -S . -B build
cmake -S . -B build -UDEMO_LEVEL
```
Expected:
```
-- level=9
-- level=9
-- level=1
```

### W1-Q14 (B)
```python
write("tag.cmake", r"""
# --- your CMake code ---
@@
# --- check (do not change) ---
message(STATUS "major=${major} minor=${minor} modern=${modern}")
""")
for tag in ("v2.14.3-rc1", "v2.9.0", "nightly"):
    run(f"cmake -DTAG={tag} -P tag.cmake")
```
Student:
```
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
```
Expected:
```
-- major=2 minor=14 modern=yes
-- major=2 minor=9 modern=no
-- major=0 minor=0 modern=no
```

### L05-Q2 (B)
```python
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
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
show("build/generated/build_info.h")
```
Student:
```
configure_file(build_info.h.in generated/build_info.h @ONLY)
```
Expected:
```
#define APP_VERSION "2.7.1"
#define APP_MAJOR 2
#define APP_WITH_JSON 1
#define APP_SHELL_VAR "${HOME}"
```

### L05-Q4 (B)
```python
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
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
run("cmake --build build")
show("build/list.txt")
write("words.txt", "pear\nfig\napple\n")
run("cmake --build build")
show("build/list.txt")
```
Student:
```
add_custom_command(OUTPUT "${out}"
  COMMAND ${CMAKE_COMMAND} "-DIN=${in}" "-DOUT=${out}" -P "${tool}"
  DEPENDS "${in}" "${tool}"
  VERBATIM)
add_custom_target(word_list ALL DEPENDS "${out}")
```
Expected:
```
fig,pear
apple,fig,pear
```

### Q-L05-6 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(player LANGUAGES CXX)
# --- your CMake code ---
@@
add_subdirectory(codec)
add_executable(player main.cpp)
target_link_libraries(player PRIVATE codec)
# --- check (do not change) ---
file(GENERATE OUTPUT where.txt CONTENT "$<PATH:RELATIVE_PATH,$<TARGET_FILE:player>,${CMAKE_BINARY_DIR}>
$<PATH:RELATIVE_PATH,$<TARGET_RUNTIME_DLLS:player>,${CMAKE_BINARY_DIR}>")
""")
write("codec/CMakeLists.txt", "add_library(codec SHARED codec.cpp)")
write("codec/codec.cpp", "")
write("main.cpp", "")
pretend("MSVC")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake")
show("build/where.txt")
```
Student:
```
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin")
```
Expected:
```
bin/player.exe
bin/codec.dll
```

### L06-Q2 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(calc LANGUAGES NONE)
# --- your CMake code ---
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
run("ctest --test-dir build -N")
run("ctest --test-dir build -L fast")
```
Student:
```
enable_testing()
add_test(NAME calc.add COMMAND ${CMAKE_COMMAND} -E true)
add_test(NAME calc.div COMMAND ${CMAKE_COMMAND} -E true)
add_test(NAME calc.big COMMAND ${CMAKE_COMMAND} -E echo big)
set_tests_properties(calc.add calc.div PROPERTIES LABELS fast)
```
Expected:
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

### L06-Q6 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(demo LANGUAGES NONE)
cmake_path(GET CMAKE_BINARY_DIR FILENAME dir)
message(STATUS "dir=${dir} type=${CMAKE_BUILD_TYPE} tests=${DEMO_TESTS}")
""")
# --- your JSON ---
write("CMakePresets.json", r"""
@@
""")
# --- check (do not change) ---
run("cmake --list-presets")
run("cmake --preset debug")
run("cmake --preset release")
```
Student:
```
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
```
Expected:
```
Available configure presets:
  "debug"
  "release"
-- dir=debug type=Debug tests=ON
-- dir=release type=Release tests=ON
```

### Q-L06-3 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(store LANGUAGES NONE)
enable_testing()
add_test(NAME close COMMAND ${CMAKE_COMMAND} -E rm store.db)
add_test(NAME query COMMAND ${CMAKE_COMMAND} -E cat store.db)
add_test(NAME open COMMAND ${CMAKE_COMMAND} -E touch store.db)
add_test(NAME unrelated COMMAND ${CMAKE_COMMAND} -E true)
# --- your CMake code ---
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
run("ctest --test-dir build -R query")
print("left over:", os.path.exists("build/store.db"))
```
Student:
```
set_tests_properties(open PROPERTIES FIXTURES_SETUP database)
set_tests_properties(close PROPERTIES FIXTURES_CLEANUP database)
set_tests_properties(query PROPERTIES FIXTURES_REQUIRED database)
```
Expected:
```
    Start 3: open
1/3 Test #3: open .............................   Passed
    Start 2: query
2/3 Test #2: query ............................   Passed
    Start 1: close
3/3 Test #1: close ............................   Passed
100% tests passed out of 3
left over: False
```

### L07-Q2 (C)
```python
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
@@
message(STATUS "units ${units_VERSION}")
""")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
    " -DCMAKE_PREFIX_PATH=%CD%/deps/units")
flags("build")
```
Student:
```
find_package(units 1.4 CONFIG REQUIRED)
target_link_libraries(rocket PRIVATE units::units)
```
Expected:
```
-- units 1.6.0
main.cpp: -DUNITS_SI -isystem deps/units/include
```

### L07-Q4 (B)
```python
write("include/minijson/minijson.hpp", "#pragma once\n")
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(minijson VERSION 0.3.0 LANGUAGES NONE)
add_library(minijson INTERFACE)
target_include_directories(minijson INTERFACE
  "$<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>" "$<INSTALL_INTERFACE:include>")
# --- your CMake code ---
@@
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
```
Student:
```
install(TARGETS minijson EXPORT minijsonTargets)
install(DIRECTORY include/ DESTINATION include)
install(EXPORT minijsonTargets NAMESPACE minijson:: DESTINATION lib/cmake/minijson)
```
Expected:
```
dist/include/minijson/minijson.hpp
dist/lib/cmake/minijson/minijsonTargets.cmake
add_library(minijson::minijson INTERFACE IMPORTED)
INTERFACE_INCLUDE_DIRECTORIES "${_IMPORT_PREFIX}/include"
```

### Q-L07-6 (B)
```python
write("lib/ringbufConfig.cmake", r"""
include("${CMAKE_CURRENT_LIST_DIR}/ringbufTargets.cmake")
""")
write("lib/CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(ringbuf VERSION 1.4.0 LANGUAGES NONE)
add_library(ringbuf INTERFACE)
install(TARGETS ringbuf EXPORT ringbufTargets)
install(EXPORT ringbufTargets NAMESPACE ringbuf:: DESTINATION lib/cmake/ringbuf)
# --- your CMake code ---
@@
""")
write("user/CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(user LANGUAGES NONE)
find_package(ringbuf ${WANT} CONFIG QUIET)
message(STATUS "want ${WANT}: found=${ringbuf_FOUND}")
""")
# --- check (do not change) ---
run("cmake -S lib -B build -G Ninja")
run("cmake --install build --prefix dist")
for want in ("1.2", "1.5", "2.0"):
    run(f"cmake -S user -B user-{want} -G Ninja -DWANT={want} -DCMAKE_PREFIX_PATH=%CD%/dist")
```
Student:
```
include(CMakePackageConfigHelpers)
write_basic_package_version_file(ringbufConfigVersion.cmake
  COMPATIBILITY SameMajorVersion ARCH_INDEPENDENT)
install(FILES ringbufConfig.cmake "${CMAKE_CURRENT_BINARY_DIR}/ringbufConfigVersion.cmake"
  DESTINATION lib/cmake/ringbuf)
```
Expected:
```
-- want 1.2: found=1
-- want 1.5: found=0
-- want 2.0: found=0
```

### W2-Q2 (B)
```python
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
@@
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
```
Student:
```
add_custom_command(OUTPUT "${bin}/model.ast"
  COMMAND ${CMAKE_COMMAND} "-DIN=${src}/model.txt" "-DOUT=${bin}/model.ast" -DTAG=parse -P "${src}/tag.cmake"
  DEPENDS "${src}/model.txt" "${src}/tag.cmake" VERBATIM)
add_custom_command(OUTPUT "${bin}/model.bin"
  COMMAND ${CMAKE_COMMAND} "-DIN=${bin}/model.ast" "-DOUT=${bin}/model.bin" -DTAG=pack -P "${src}/tag.cmake"
  DEPENDS "${bin}/model.ast" "${src}/tag.cmake" VERBATIM)
add_custom_target(bundle DEPENDS "${bin}/model.bin")
```
Expected:
```
pack(parse(v1))
pack(parse(v2))
pack<parse<v2>>
```

### W2-Q6 (B)
```python
write("sdk/lib/cmake/fastzip/fastzipConfig.cmake", r"""
add_library(fastzip::fastzip INTERFACE IMPORTED)
set_target_properties(fastzip::fastzip PROPERTIES INTERFACE_COMPILE_DEFINITIONS FASTZIP_DLL)
""")
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(backup LANGUAGES NONE)
add_library(backup INTERFACE)
# --- your CMake code ---
@@
# --- check (do not change) ---
file(GENERATE OUTPUT defs.txt CONTENT "$<TARGET_PROPERTY:backup,INTERFACE_COMPILE_DEFINITIONS>")
""")
run("cmake -S . -B plain -G Ninja")
show("plain/defs.txt")
run("cmake -S . -B with_sdk -G Ninja -DCMAKE_PREFIX_PATH=%CD%/sdk")
show("with_sdk/defs.txt")
```
Student:
```
find_package(fastzip CONFIG QUIET)
if(fastzip_FOUND)
  target_link_libraries(backup INTERFACE fastzip::fastzip)
  target_compile_definitions(backup INTERFACE BACKUP_ZIP=1)
else()
  target_compile_definitions(backup INTERFACE BACKUP_ZIP=0)
endif()
```
Expected:
```
BACKUP_ZIP=0
BACKUP_ZIP=1;FASTZIP_DLL
```

### W2-Q13 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(cli LANGUAGES NONE)
enable_testing()
add_test(NAME cli.version COMMAND ${CMAKE_COMMAND} -E echo "cli 3.1 (beta)")
add_test(NAME cli.bad_option COMMAND ${CMAKE_COMMAND} -E false)
add_test(NAME cli.print COMMAND ${CMAKE_COMMAND} -E echo "no printer found")
# --- your CMake code ---
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
run("ctest --test-dir build")
```
Student:
```
set_tests_properties(cli.version PROPERTIES PASS_REGULAR_EXPRESSION "cli 3\\.[0-9]+")
set_tests_properties(cli.bad_option PROPERTIES WILL_FAIL TRUE)
set_tests_properties(cli.print PROPERTIES SKIP_REGULAR_EXPRESSION "no printer")
```
Expected:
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

### W2-Q14 (B)
```python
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
@@
}
""")
# --- check (do not change) ---
run("cmake --workflow --preset ci")
```
Student:
```
  , "buildPresets": [ { "name": "dev", "configurePreset": "dev" } ]
  , "testPresets": [ { "name": "dev", "configurePreset": "dev" } ]
  , "workflowPresets": [ { "name": "ci", "steps": [
      { "type": "configure", "name": "dev" },
      { "type": "build", "name": "dev" },
      { "type": "test", "name": "dev" } ] } ]
```
Expected:
```
Executing workflow step 1 of 3: configure preset "dev"
Executing workflow step 2 of 3: build preset "dev"
built
Executing workflow step 3 of 3: test preset "dev"
    Start 1: smoke
1/1 Test #1: smoke ............................   Passed
100% tests passed out of 1
```

### F-Q7 (B)
```python
write("table.cmake", r"""
set(names zlib fmt "my lib")
set(versions 1.3 11.0 0.2)
# --- your CMake code ---
@@
# --- check (do not change) ---
message(STATUS "${text}")
""")
run("cmake -P table.cmake")
```
Student:
```
set(parts)
foreach(name version IN ZIP_LISTS names versions)
  if(version VERSION_GREATER_EQUAL 1.0)
    list(APPEND parts "${name}=${version}")
  endif()
endforeach()
list(JOIN parts ", " text)
```
Expected:
```
-- zlib=1.3, fmt=11.0
```

### F-Q15 (C)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(shop LANGUAGES CXX)
add_library(money STATIC money.cpp)
add_library(db STATIC db.cpp)
add_library(orders STATIC orders.cpp)
add_executable(shop main.cpp)
# --- your CMake code ---
@@
""")
for name in ("money", "db", "orders", "main"):
    write(name + ".cpp", "")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON")
flags("build")
```
Student:
```
target_include_directories(money PUBLIC money/include)
target_include_directories(db PUBLIC db/include)
target_compile_definitions(db PRIVATE DB_POOL=8 INTERFACE DB_CLIENT)
target_include_directories(orders PUBLIC orders/include)
target_link_libraries(orders PUBLIC money PRIVATE db)
target_link_libraries(shop PRIVATE orders)
```
Expected:
```
money.cpp: -Imoney/include
db.cpp: -DDB_POOL=8 -Idb/include
orders.cpp: -DDB_CLIENT -Iorders/include -Imoney/include -Idb/include
main.cpp: -Iorders/include -Imoney/include
```

### F-Q19 (B)
```python
write("CMakeLists.txt", r"""
cmake_minimum_required(VERSION 3.25...4.4)
project(service LANGUAGES NONE)
set(SERVICE_PORT 8080)
# --- your CMake code ---
@@
""")
# --- check (do not change) ---
run('cmake -S . -B build -G "Ninja Multi-Config"')
show("build/service-Debug.ini")
show("build/service-Release.ini")
```
Student:
```
file(GENERATE OUTPUT "service-$<CONFIG>.ini"
  CONTENT "port=${SERVICE_PORT}\nlog=$<IF:$<CONFIG:Debug>,verbose,errors>\n")
```
Expected:
```
port=8080
log=verbose
port=8080
log=errors
```

### F-Q27 (B)
```python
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
@@
""")
# --- check (do not change) ---
run("cmake -S . -B build -G Ninja")
run("ctest --test-dir build --output-on-failure")
run("ctest --test-dir build --print-labels")
```
Student:
```
add_test(NAME store.read
  COMMAND ${CMAKE_COMMAND} -P "${CMAKE_CURRENT_SOURCE_DIR}/check_data.cmake")
set_tests_properties(store.read PROPERTIES ENVIRONMENT "STORE_DATA=samples" LABELS data TIMEOUT 10)
```
Expected:
```
    Start 1: store.read
1/1 Test #1: store.read .......................   Passed
100% tests passed out of 1
All Labels:
  data
```

### F-Q31 (C)
```python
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
@@
""")
# --- check (do not change) ---
pretend("GNU")
run("cmake -S . -B build -G Ninja --toolchain pretend.cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON"
    " -DFETCHCONTENT_SOURCE_DIR_TINYLOG=%CD%/vendor/tinylog")
flags("build")
```
Student:
```
include(FetchContent)
FetchContent_Declare(tinylog
  GIT_REPOSITORY https://example.com/tinylog.git
  GIT_TAG 3f1c2a9d5b7e8f60112233445566778899aabbcc)
FetchContent_MakeAvailable(tinylog)
target_link_libraries(agent PRIVATE tinylog::tinylog)
```
Expected:
```
main.cpp: -Ivendor/tinylog/include
tinylog.cpp: -Ivendor/tinylog/include
```

## 8. The labs: logstat, step by step (tested files and commands)
Run in this order on this PC, in one Developer PowerShell session per lab, started from a plain environment. Each lab lists
the files that are new or changed, in full. "Seen" = what the commands really showed; describe it, do not promise exact text.
Folder: `$HOME\cmake-lab\logstat`; L07 also uses the neighbours `logstat-user` and `dist`.

### L01 lab

`main.cpp`
```cpp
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

Commands (Developer PowerShell for VS):
```powershell
cmake -S . -B build-ninja -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build-ninja
.\build-ninja\logstat_cli.exe sample.log
cmake -S . -B build-vs -G "Visual Studio 18 2026"
cmake --build build-vs --config Release
.\build-vs\Release\logstat_cli.exe sample.log
cmake --build build-ninja --clean-first -v
```
Seen: `ERROR: 2` from both programs. The Ninja program lies directly in `build-ninja`, the Visual Studio one in `build-vs\Release`. `-v` shows the complete `cl.exe` line with `/O2` and `-std:c++20`.

### L02 lab

`cmake/summary.cmake`
```cmake
function(logstat_summary title)
  message(STATUS "${title}")
  foreach(name IN LISTS ARGN)
    message(STATUS "  ${name} = ${${name}}")
  endforeach()
endfunction()
```

`main.cpp`
```cpp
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

`CMakeLists.txt`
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
Seen: `WARN: 1`; the second configure still prints `LOGSTAT_KEYWORD = WARN` (read from the cache; `Select-String` finds the entry `LOGSTAT_KEYWORD:STRING=WARN`); after `-U` the default is back and the program prints `ERROR: 2`. `CMAKE_BUILD_TYPE` is `Debug` although nobody set it.

### L03 lab

`main.cpp`: delete it (its code moves to `src/` and `apps/`).

`include/logstat/logstat.hpp`
```cpp
#pragma once
#include <string>

namespace logstat {
int count(const std::string& file, const std::string& word);
}
```

`src/logstat.cpp`
```cpp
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

`apps/main.cpp`
```cpp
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

Commands (Developer PowerShell for VS):
```powershell
cmake -S . -B build -G Ninja
cmake --build build
.\build\apps\logstat_cli.exe sample.log
(Get-Content src\CMakeLists.txt) -replace 'PUBLIC "', 'PRIVATE "' | Set-Content src\CMakeLists.txt
cmake --build build
(Get-Content src\CMakeLists.txt) -replace 'PRIVATE "', 'PUBLIC "' | Set-Content src\CMakeLists.txt
cmake --build build
```
Seen: `ERROR: 2`. With PRIVATE the build re-runs CMake by itself, then stops in `apps\main.cpp`: `fatal error C1083: Cannot open include file: 'logstat/logstat.hpp'`; `logstat.cpp` itself compiles. After PUBLIC is back, everything builds.

### L04 lab

`cmake/warnings.cmake`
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

`src/logstat.cpp`
```cpp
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

Commands (Developer PowerShell for VS):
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
Seen: `warning C4189: 'unused': local variable is initialized but not referenced` in both configurations. Only the Debug program prints `trace: scanned sample.log`; both print `ERROR: 2`. `compile_commands.json` has `/W4` in 6 entries (2 files × 3 configurations). With `LOGSTAT_WERROR=ON` the last build stops with error C2220. Task at the end: delete the line with `unused` (the L05 version of the file has it removed).

### L05 lab

`include/logstat/logstat.hpp`
```cpp
#pragma once
#include "logstat_export.h"
#include <string>

namespace logstat {
LOGSTAT_EXPORT int count(const std::string& file, const std::string& word);
}
```

`src/logstat.cpp`
```cpp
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
```cpp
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

Commands (Developer PowerShell for VS):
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
Seen: The first program ends with exit code -1073741515 (= 0xC0000135) and prints nothing: `logstat.dll` is in `src`, the .exe in `apps`. With one runtime output directory both lie in `bin`, and it prints `ERROR: 2`. After the change of `usage.txt` the build shows `Generating usage.h`, compiles `main.cpp` again, and the new line appears in the help text. The same sources also build as a static library. Note: the root `CMakeLists.txt` of L04 stays as it is; L06 writes the output directory into it.

### L06 lab

`tests/test_count.cpp`
```cpp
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

set(CMAKE_RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin")   # exe and DLL side by side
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

Commands (Developer PowerShell for VS):
```powershell
cmake --list-presets
cmake --preset dev
cmake --build --preset dev
ctest --preset dev
ctest --preset dev -L cli
cmake --workflow --preset release
```
Seen: Presets `dev` and `release` are listed, `base` is not. `ctest --preset dev`: 3 tests passed; with `-L cli` 2 tests. The workflow runs configure, build and test of the shared Release build in one command. The very first start of each new program took 10–40 s here (virus scanner), later ones 0.02 s.

### L07 lab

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
```cpp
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

Commands (Developer PowerShell for VS):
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
Seen: `dist` holds `bin\logstat.dll`, `include\logstat_export.h`, `include\logstat\logstat.hpp`, `lib\logstat.lib` and four files in `lib\cmake\logstat` (Config, ConfigVersion, Targets, Targets-release). The consumer prints `lines with WARN: 1`, and `logstat.dll` was copied beside `user.exe`. The last configure has no `CMAKE_PREFIX_PATH` and stops on purpose: "Could not find a package configuration file provided by "logstat"".

## 9. Question budget (writers must hit these numbers) and work packages
M = mcq, T = true-false, S = short, E = explain, X = code exercise. W = weight.

| Subtopic | W | Lesson checks | Quiz | W1 | W2 | Final | Total |
|---|---|---|---|---|---|---|---|
| ST01 | 3 | L01: 1M 1T 1X = 3 | Q-L01: 1T 1E = 2 | 1S = 1 | 1M = 1 | 1T 1S = 2 | **9** |
| ST02 | 3 | L01: 1M 1E 1X = 3 | Q-L01: 1M 1S = 2 | 1M 1E = 2 | — | 1M 1E = 2 | **9** |
| ST03 | 2 | L01: 1M 1S = 2 | Q-L01: 1T 1E 1X = 3 | 1M = 1 | 1T = 1 | 1M 1S = 2 | **9** |
| ST04 | 3 | L02: 1M 1S 1X = 3 | Q-L02: 1T 1E = 2 | 1S 1X = 2 | — | 1M 1X = 2 | **9** |
| ST05 | 2 | L02: 1M 1X = 2 | Q-L02: 1M 1T 1X = 3 | 1E = 1 | 1S = 1 | 2S = 2 | **9** |
| ST06 | 3 | L02: 1M 1S 1E = 3 | Q-L02: 1M 1S = 2 | 1M 1X = 2 | — | 1M 1E = 2 | **9** |
| ST07 | 3 | L03: 1M 1S 1X = 3 | Q-L03: 1M 1T = 2 | 1M = 1 | 1M = 1 | 1T 1S = 2 | **9** |
| ST08 | 3 | L03: 1M 1E 1X = 3 | Q-L03: 1S 1E = 2 | 1T 1X = 2 | 1S = 1 | 1M 1X = 2 | **10** |
| ST09 | 2 | L03: 1M 1T = 2 | Q-L03: 1M 1T 1X = 3 | 1M = 1 | 1E = 1 | 1M 1S = 2 | **9** |
| ST10 | 3 | L04: 1M 1S 1E 1X = 4 | Q-L04: 1M 1T 1S = 3 | 1S = 1 | — | 1T 1X = 2 | **10** |
| ST11 | 2 | L04: 1M 1T 1X = 3 | Q-L04: 1M 1E 1X = 3 | 1E = 1 | — | 1M 1S = 2 | **9** |
| ST12 | 2 | L05: 1M 1S 2X = 4 | Q-L05: 1M 1T 1E = 3 | — | 1T 1X = 2 | 1S 1E = 2 | **11** |
| ST13 | 2 | L05: 1M 1S 1E = 3 | Q-L05: 1M 1S 1X = 3 | — | 1M 1E = 2 | 1M 1S = 2 | **10** |
| ST14 | 3 | L06: 1M 1S 1E 1X = 4 | Q-L06: 1M 1T 1X = 3 | — | 1M 1X = 2 | 1M 1X = 2 | **11** |
| ST15 | 3 | L06: 1M 1T 1X = 3 | Q-L06: 1M 1S 1E = 3 | — | 1E 1X = 2 | 1S 1E = 2 | **10** |
| ST16 | 3 | L07: 1M 1E 1X = 3 | Q-L07: 1M 1T 1S = 3 | — | 1M 1X = 2 | 1M 1X = 2 | **10** |
| ST17 | 3 | L07: 1M 1T 1S 1X = 4 | Q-L07: 1M 1E 1X = 3 | — | 1S 1E = 2 | 1M 1E = 2 | **11** |
| **Total** | | 52 | 45 | 15 | 18 | 34 | **164** |

| File | Questions | mcq | true-false | short | explain | exercise | d1 | d2 | d3 | est. min |
|---|---|---|---|---|---|---|---|---|---|---|
| L01 | 8 | 3 | 1 | 1 | 1 | 2 | 3 | 5 | 0 | 18 |
| Q-L01 | 7 | 1 | 2 | 1 | 2 | 1 | 4 | 2 | 1 | 15 |
| L02 | 8 | 3 | 0 | 2 | 1 | 2 | 4 | 4 | 0 | 18 |
| Q-L02 | 7 | 2 | 2 | 1 | 1 | 1 | 2 | 2 | 3 | 13 |
| L03 | 8 | 3 | 1 | 1 | 1 | 2 | 4 | 4 | 0 | 18 |
| Q-L03 | 7 | 2 | 2 | 1 | 1 | 1 | 2 | 4 | 1 | 13 |
| L04 | 7 | 2 | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 17 |
| Q-L04 | 6 | 2 | 1 | 1 | 1 | 1 | 1 | 4 | 1 | 12 |
| L05 | 7 | 2 | 0 | 2 | 1 | 2 | 3 | 3 | 1 | 18 |
| Q-L05 | 6 | 2 | 1 | 1 | 1 | 1 | 2 | 3 | 1 | 12 |
| L06 | 7 | 2 | 1 | 1 | 1 | 2 | 4 | 3 | 0 | 17 |
| Q-L06 | 6 | 2 | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 12 |
| L07 | 7 | 2 | 1 | 1 | 1 | 2 | 2 | 4 | 1 | 17 |
| Q-L07 | 6 | 2 | 1 | 1 | 1 | 1 | 1 | 3 | 2 | 12 |
| W1-review | 15 | 5 | 1 | 3 | 3 | 3 | 2 | 9 | 4 | 34 |
| W2-review | 18 | 5 | 2 | 3 | 4 | 4 | 3 | 10 | 5 | 42 |
| final | 34 | 11 | 3 | 10 | 5 | 5 | 10 | 18 | 6 | 66 |
| **Total** | 164 | 51 | 21 | 32 | 27 | 33 | 51 | 82 | 31 | 353 |

Mix: mcq 31 % (limit 40 %); difficulty 31 / 50 / 19 % (target 30 / 50 / 20); final 10 / 18 / 6 questions.
Every subtopic has at least 9 questions (required: 8). Exactly 9: ST01, ST02, ST03, ST04, ST05, ST06, ST07, ST09, ST11. A dropped item there must be replaced.

### Work packages for parallel writers
| Package | Files |
|---|---|
| A | L01, L02 + Q-L01, Q-L02 |
| B | L03, L04 + Q-L03, Q-L04 |
| C | L05, L06, L07 + Q-L05, Q-L06, Q-L07 |
| D | W1-review, W2-review, final |

All item data are fixed here, so D can run in parallel with A–C. After all packages: check the groups in section 6, then
`validate --topic cmake --run-code` over the whole course, and `import`.

## 10. Facts checked in the design probes (2026-12-11, CMake 4.4.4, throwaway folders)
Evidence for wording; the sources named in section 5 stay the citations. Where only the probe supports a detail, write
"measured on CMake 4.4.4" and do not test it.
- **Plain terminal on this PC:** `cmake` is on PATH, `ninja`, `cl` and `nmake` are not. `-G Ninja` stops with "CMake was unable to find a build
  program corresponding to "Ninja""; with Ninja but without a compiler: "No CMAKE_CXX_COMPILER could be found". The Visual Studio
  generator works there.
- **Changing the generator** of a build tree: "generator : Ninja Multi-Config Does not match the generator used previously: Ninja". `--fresh` or
  another folder repairs it.
- **`project(… LANGUAGES CXX)` with MSVC and the version range of this course:** the default flags contain no `/W3`, so adding `/W4` gives no D9025 warning (S014
  had this open).
- **if():** `if(${NAME} STREQUAL "x")` with an empty `NAME`: "if given arguments: "STREQUAL" "x" Unknown arguments specified". The quoted form works. `if($<CONFIG:Debug>)`
  is silently false. `if("1.10" GREATER "1.9")` is false.
- **Macro parameter:** `macro(m verbose)` + `if(verbose)` does not take the branch for `m(ON)`; the function does. A macro called in a function sets the function's
  variable; after the function the caller still has its own value.
- **Cache:** normal `set(BUILD_X ON)` with `-DBUILD_X=OFF`: `${BUILD_X}` is ON, `$CACHE{BUILD_X}` is OFF. `set(X 1 CACHE STRING "" FORCE)` with `-DX=9`: 1. A misspelled
  `-D` gives a warning "(unused-cli): Manually-specified variables were not used by the project".
- **Links:** `net` PRIVATE → `core` (both static), `app` PRIVATE → `net`: no include directory of `core` in `app`, but the link line has both libraries. A MODULE library in
  `target_link_libraries`: error. `Foo::typo`: "Target "app" links to: Foo::typo but the target was not found", at the end of the generate step. `typo`
  without `::`: no error from CMake, `-ltypo` on the link line.
- **GLOB:** a new file is not noticed by `cmake --build`; with `CONFIGURE_DEPENDS` it is ("GLOB mismatch!").
- **Imported targets** give their include directories as `-isystem` (seen in L07-Q2). Explain the word in one sentence; no source, not tested.
- **Relative `--toolchain` path:** works in the exercises because source tree and current directory are the same; write an absolute path elsewhere.
- **CTest:** `-L fast -L net` selects only tests with both labels, `-L "fast|net"` those with one of them. Without `-C` on a multi-config tree: "Test not available without
  configuration. (Missing "-C <config>"?)", result "Not Run". `add_test` without `enable_testing()`: "No tests were found!!!".
- **Presets:** schema 13 gives "Unrecognized "version" 13: must be >=1 and <=12". `-D` beats `cacheVariables`.
- **FetchContent:** two declarations of one name: the first is used.
- **Packages:** a config file that does not provide `fmt::fmt`: "The link interface of target "foo::foo" contains: fmt::fmt but the target was not found".
  An include path of the source tree in an exported target: "which is prefixed in the source directory". A library with a PRIVATE link to
  an INTERFACE library that is not exported cannot be exported ("requires target … that is not in any export set"); `$<BUILD_INTERFACE:…>` around it
  solves this, and that is why the labs use it. `INCLUDES DESTINATION` copied no header.
- **`cmake --install` without `--config`** on a Ninja Multi-Config tree installed the Debug configuration.
- **Policies:** `cmake_policy(SET CMP0054 OLD)` is an error: "may not be set to OLD behavior because this version of CMake no longer supports it".
- **Export header:** made for a STATIC target, its macros are empty, and the program links without any extra define. One header made for a SHARED
  target and also used by a STATIC one: warning C4273, then LNK2019 with `__imp_`; `target_compile_definitions(<static> PUBLIC <NAME>_STATIC_DEFINE)` repaired it. The
  example in CMake's own documentation writes PRIVATE there, which helps only the library itself, not the program that includes the header.
- **DLL not found:** a program without its DLL ends with exit code -1073741515 in PowerShell, which is 0xC0000135; no text appears.
- **Module scanning:** with `cxx_std_20` Ninja builds print "Scanning … for CXX dependencies": CMake looks for C++20 modules. Harmless.
- **Version number in the cache:** the default `CMAKE_INSTALL_PREFIX` was `C:/Program Files (x86)/logstat` in the x86 developer prompt; always use `--prefix`.
