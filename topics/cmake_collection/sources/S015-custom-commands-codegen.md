---
id: S015
title: "add_custom_command and add_custom_target (CMake latest manual), with code-generation usage"
authors: "Kitware / CMake community"
type: docs
location: "https://cmake.org/cmake/help/latest/command/add_custom_command.html ; https://cmake.org/cmake/help/latest/command/add_custom_target.html"
published: "latest manual (rendered as CMake 4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["add_custom_command", "add_custom_target", "code generation", "build events", "BYPRODUCTS and dependencies"]
---
## Overview
Reference for running arbitrary tools at build time: producing generated files (OUTPUT form), hooking steps into a target (TARGET form), and standalone always-run targets. Both pages were read only through a fetch summary (WebFetch). The tutorial's Step 7 (code generator) was not read.

## Key concepts
- **Two forms of add_custom_command** — (1) `OUTPUT file... COMMAND ... DEPENDS ...`: a rule to create files; it runs only if a target in the SAME directory lists the output as a source (or a custom target depends on it) and the output is missing or a DEPENDS item is newer. (2) `TARGET t PRE_BUILD|PRE_LINK|POST_BUILD COMMAND ...`: a step attached to an existing target in the same directory (3.29+ allows an ALIAS target). PRE_BUILD is real only for Visual Studio generators; with Ninja/Makefiles it behaves as PRE_LINK, which is a Windows/VS vs Ninja difference worth showing.
- **Generated file pattern** — `add_custom_command(OUTPUT gen.cpp COMMAND gen_tool in.txt gen.cpp DEPENDS gen_tool in.txt VERBATIM)` then `add_executable(app main.cpp gen.cpp)`. Naming the tool's target in COMMAND/DEPENDS makes CMake build it first and substitute the executable's path (unless cross-compiling without an emulator, then it is looked up on PATH). `$<TARGET_FILE:tool>` also adds the dependency.
- **Shared output across directories/targets** — the output must not appear in several independent targets that can build in parallel; the manual says to drive it through one `add_custom_target` and `add_dependencies`, since a rule is only attached for targets in the defining directory.
- **add_custom_target(Name [ALL] COMMAND ... DEPENDS ... BYPRODUCTS ... SOURCES ...)** — a target with no output file, so it is always out of date and re-runs every time it is built. Without ALL it runs only when requested (`cmake --build . --target Name`). By default nothing depends on it, so link it with `add_dependencies(app Name)`. Do not use it to generate files with proper incremental behavior; use add_custom_command for that.
- **Important options** — `VERBATIM` (recommended; escapes args as given), `COMMAND_EXPAND_LISTS` (3.8+; needed for list-valued genex such as TARGET_RUNTIME_DLLS), `BYPRODUCTS` (files whose timestamps may not change; Ninja needs them declared when other rules depend on them), `MAIN_DEPENDENCY` (primary input; hint for VS), `WORKING_DIRECTORY` (relative = build dir), `COMMENT`, `USES_TERMINAL` (Ninja console pool), `DEPFILE` (3.7+; supported by Ninja, Makefile 3.20+, Visual Studio 3.21+), `DEPENDS_EXPLICIT_ONLY` (3.27+, Ninja only), `CODEGEN` (3.31+, Ninja/Makefile only, needs CMP0171 NEW), `JOB_POOL` (Ninja).
- **Multiple COMMANDs run in order but not in a shared shell**; for complex logic write a script (configure_file / file(GENERATE)) or use `cmake -P`/`${CMAKE_COMMAND} -E` for portable file operations.
- **DEPENDS entry resolution** — a target (target-level dependency plus file-level for exe/libs), absolute path, known source, relative path in source dir, or binary-dir path. Without DEPENDS the command runs only if the output is missing.
- **target_sources also works for custom targets** (3.20+, PRIVATE only), see S011.

## Definitions
| Term | Definition |
|---|---|
| Custom command | Build rule that produces files or runs at a build event of a target |
| Custom target | Named target that runs commands, has no output file, always out of date |
| Byproduct | File created by a command that is not its declared OUTPUT |
| Build event | PRE_BUILD / PRE_LINK / POST_BUILD step of a target |

## Worked examples
1. Code generator: `add_executable(embedgen embedgen.cpp)` then OUTPUT rule producing `${CMAKE_CURRENT_BINARY_DIR}/data.cpp` from `data.bin`, consumed in `add_executable(app main.cpp ${CMAKE_CURRENT_BINARY_DIR}/data.cpp)`; edit data.bin and rebuild to see regeneration.
2. POST_BUILD: copy a config file next to the exe with `${CMAKE_COMMAND} -E copy_if_different`.
3. Always-run version stamp: `add_custom_target(version ALL COMMAND ... BYPRODUCTS ...)` and `add_dependencies(app version)` (contrast with the OUTPUT form).

## Common misconceptions / pitfalls
- Generated file in a different directory than the consuming target: no rule is attached, so the build says "missing and no known rule" (the doc states the rule requires a target in the same CMakeLists.txt).
- Forgetting `VERBATIM` causes quoting differences between generators.
- Expecting a custom target to be incremental.
- Assuming PRE_BUILD works under Ninja.
- Listing an executable as `tool.exe` in DEPENDS: no longer allowed from 4.4 (CMP0212); use the target name.

## 3.x vs 4.x
- 4.4: CMP0212 removes the `.exe`-suffix executable dependency form (affects scripts written for older CMake; installed 4.4.4 enforces it under NEW).
- 4.5 (newer than installed): generator expressions in OUTPUT.
- 3.20: genex in OUTPUT/BYPRODUCTS appeared (the page lists both 3.20 and a 4.5 change for OUTPUT; the exact difference could not be resolved from the summary).
- 3.28: CMP0154 byproduct/file-set privacy; 3.29 ALIAS targets in build events; 3.31 CODEGEN.

## Notable quotes
"Do not list the output in more than one independent target that may build in parallel." (add_custom_command, OUTPUT form)

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 7-8. Strong reference with solid detail; add a runnable example for the code generator exercise. Intermediate level.
