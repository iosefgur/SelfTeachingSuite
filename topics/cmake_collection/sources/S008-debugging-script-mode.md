---
id: S008
title: "Debugging CMake and script mode: message(), log levels, trace, find debugging, compile_commands.json, cmake_language(), cmake -P, diagnostics"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/message.html ; .../variable/CMAKE_EXPORT_COMPILE_COMMANDS.html ; .../variable/CMAKE_FIND_DEBUG_MODE.html ; .../command/cmake_language.html ; .../command/variable_watch.html ; .../manual/cmake-diagnostics.7.html ; script mode and trace options from .../manual/cmake.1.html (see S004)"
published: "latest manual (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["debugging", "message levels", "--trace", "--debug-find", "compile_commands.json", "script mode cmake -P", "diagnostics"]
---
Read method: all pages read ONLY through the fetch tool's summary.

## Overview
Tools for seeing what CMake is doing: message() modes and the log level, trace and find debugging, compile_commands.json, watching variables, and writing/running standalone scripts with `cmake -P`.

## Key concepts
- **message() modes** — FATAL_ERROR (stop, non-zero exit), SEND_ERROR (continue, skip generation), WARNING, AUTHOR_WARNING, DEPRECATION (these two are reported as the CMD_AUTHOR / CMD_DEPRECATED diagnostics), NOTICE (default when no mode; stderr), STATUS, VERBOSE, DEBUG, TRACE (3.15 for NOTICE/VERBOSE/DEBUG/TRACE). Multiple strings are concatenated without separator.
- **Output streams** — error/warning/NOTICE go to stderr; STATUS..TRACE go to stdout prefixed with `-- `. `--log-level` / `CMAKE_MESSAGE_LOG_LEVEL` (cache; command line wins) filter them; default level is STATUS (stated in cmake(1), see S004), so VERBOSE/DEBUG/TRACE are hidden unless asked for.
- **Message decoration** — CMAKE_MESSAGE_INDENT (3.16), CMAKE_MESSAGE_CONTEXT (3.17; shown with `--log-context`), CHECK_START/CHECK_PASS/CHECK_FAIL (3.17, always STATUS), CONFIGURE_LOG (3.26, no effect in -P mode).
- **Tracing** — `--trace` prints each command run; `--trace-expand` shows variables expanded; `--trace-source=<file>` narrows; `--trace-redirect=<file>`; `--trace-format=json-v1`; `--debug-output`; in code `cmake_language(TRACE ON [EXPAND])` / `TRACE OFF` (4.2; command-line trace options override); `--profiling-format=google-trace`; `--debugger` (DAP).
- **Find debugging** — `--debug-find` (3.17), `--debug-find-pkg=`, `--debug-find-var=` (3.23); in code `set(CMAKE_FIND_DEBUG_MODE TRUE)` around specific find_* calls (3.17), output to stderr for humans.
- **variable_watch(var [command])** — prints/handles accesses (read, modify, remove) to a non-cache variable; cache variables cannot be watched; list(APPEND) triggers twice; if(DEFINED) does not trigger.
- **compile_commands.json** — `CMAKE_EXPORT_COMPILE_COMMANDS=ON` (since 3.5) writes the exact compiler command per translation unit for tools like clangd/clang-tidy. Only Makefile and Ninja generators implement it; Visual Studio generators ignore it. Poor fit with unity builds. Initializes the EXPORT_COMPILE_COMMANDS target property. The page summary did not state the output location (it is the build directory; verify locally).
- **cmake_language()** — CALL (3.18), EVAL CODE, DEFER (3.19; runs at end of directory even after return(); variable references evaluated at run time), SET_DEPENDENCY_PROVIDER (3.24), GET_MESSAGE_LOG_LEVEL (3.25), EXIT (3.29; script mode only, code 0-125 portable), TRACE (4.2), PRINT_TARGETS/PRINT_VARIABLES/PRINT_PROPERTIES (4.5 only).
- **Script mode** — `cmake [-Dvar=value]... -P script.cmake [-- args]`: executes the file as a script; no configure/generate; cache not modified; `-D` before `-P`; only a subset of commands is meaningful (no target commands). option() sets a normal variable in script mode (S003). Useful for exercises without a project.
- **Diagnostics system (4.4)** — nine categories (CMD_AUTHOR, CMD_DEPRECATED, CMD_EXPERIMENTAL, CMD_INSTALL_ABSOLUTE_DESTINATION, CMD_NON_TARGET_DIRECTIVE, CMD_POLICY, CMD_STRICT, CMD_UNINITIALIZED, CMD_UNUSED_CLI); controlled by default action, cache, preset `warnings`/`errors`, and `-W[no-][error=]` options (later options override; `-Wparent` raises children too); `cmake_diagnostic()` command queries/changes state. Old `-Wdev/-Wno-dev` become deprecated synonyms of `-Wauthor/-Wno-author`.

## Definitions
| Term | Definition |
|---|---|
| log level | minimum verbosity of message() shown (ERROR..TRACE) |
| script mode | `cmake -P`: run a .cmake file without a project |
| DEFER | schedule a command at end of directory processing |

## Worked examples
```cmake
# hello.cmake  ->  cmake -DNAME=world -P hello.cmake
message(STATUS "hello ${NAME}")
message(VERBOSE "only with --log-level=VERBOSE")
message(WARNING "stderr, continues")
cmake_language(EXIT 3)       # 3.29+, script mode
```
```
cmake -S . -B build -G Ninja -DCMAKE_EXPORT_COMPILE_COMMANDS=ON --log-level=VERBOSE
cmake -S . -B build --trace-expand --trace-redirect=trace.txt
cmake -S . -B build --debug-find-pkg=ZLIB
```

## Common misconceptions / pitfalls
- message(STATUS ...) is on stdout and message(WARNING ...) on stderr; scripts capturing output must consider both.
- `message("text")` with no mode is NOTICE (stderr), not STATUS.
- compile_commands.json is not produced with Visual Studio generators; use Ninja for clangd on Windows.
- `-D` after `-P` is not seen by the script (S004).
- cmake_language(EXIT) outside script mode is a fatal error.

## Notable quotes
None.

## Conflicts with other sources
Minor: the message() page summary said no default log level is stated; cmake(1) summary (S004) names STATUS as the default. Not contradictory.

## Usefulness for teaching
Day 2 (script mode exercises) and a debugging lesson. 4.x-only: cmake_language(TRACE) 4.2, diagnostics 4.4, PRINT_* 4.5 (not available in local 4.4.4).
