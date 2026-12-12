---
id: S025
title: "Probe log: behaviour measured with the installed CMake 4.4.4 (Windows, Ninja 1.13.2, MSVC 19.51)"
authors: "topic-researcher (own measurements, 2026-12-11)"
type: docs
location: "local experiments in throwaway folders under the session temp directory; nothing kept in the project"
published: "2026-12-11"
accessed: 2026-12-11
reliability: A
subtopics: ["CMake language: lists, quoting, if(), scope", "variables: cache vs normal, -D, option()", "policies and cmake_minimum_required", "usage requirements PRIVATE/PUBLIC/INTERFACE", "target types", "generator expressions", "configure_file vs file(GENERATE)", "find_package and config packages", "install/export", "presets", "CTest", "custom commands", "multi-config vs single-config"]
---
## Overview
First-hand measurements (cmake 4.4.4, Ninja 1.13.2, VS 18 2026 / MSVC 19.51, Git Bash host). Each item gives the input in brief and the exact observed output. Most probes used `cmake -P` or `project(x LANGUAGES NONE)` with `-G Ninja`; three real builds were done (marked BUILD). Reliability A for "what 4.4.4 does"; behaviour of other versions is not tested. Paths and timings were removed. Reusable as exercise expected-output material (see plan/cmake_exercise_harness.md).

## 1. Language: lists, quoting, if() (cmake -P)
- `set(L a;b;c)`, `set(Q "a;b;c")`, `set(U a b c)` all give a list of length 3 (a list is just a `;`-separated string). `set(L2 "${S}" z)` with S=`x y` gives length 2 (a space inside a quoted arg is kept).
- Unquoted expansion vanishes when empty, quoted does not: a function called as `cnt(${T})` with T=`a;b` sees ARGC=2; `cnt("${T}")` ARGC=1; `cnt(${EMPTY})` ARGC=0; `cnt("${EMPTY}")` ARGC=1.
- `list(APPEND E x)` then `list(APPEND E "")` gives length 2 (an empty element counts when appended explicitly).
- `if(Y STREQUAL "hello")` with variable Y=hello is true (an unquoted name is dereferenced); `set(X Y)`: `if(X STREQUAL "Y")` is true (X derefs to the text Y).
- `if(F)` with F=OFF false; F=`FALSE-NOTFOUND` false (suffix -NOTFOUND is false); `if(0)` false; undefined variable false; `if(NOT DEFINED v)` true for unset.
- Pitfall: `set(yes OFF)` then `if(yes)` is TRUE and also `if("yes")` is true: `yes` is a true constant, constants are tested before variable lookup. (nothing printed for the "else" branch in the probe).
- Quoted argument in `if("yes")` is not dereferenced (CMP0054 NEW) so it is just a constant string.
- `if("1.10" VERSION_GREATER "1.9")` true; `if("1.10" GREATER "1.9")` false (GREATER is numeric: 1.10 is not a valid integer-compare here); `"10" STRLESS "9"` true; `10 LESS 9` false. `MATCHES "^a(b)c$"` sets CMAKE_MATCH_1=b.
- `if(A)` with A=B and B=1: A holds the string `B` (not a false constant) so true, no second-level deref.

## 2. Function vs macro, scope (cmake -P)
- Function: `set(v inner)` inside does not change caller's v (stays `top`); new variables do not leak (w empty).
- `set(pv x PARENT_SCOPE)` in a function sets the caller's variable but NOT the function's own: inside the function `${pv}` is still empty right after (observed `in g after PARENT_SCOPE set: r=[]`, caller then sees r=1).
- Macro: `set(v ...)` and new variables DO appear in the caller (after m(): v=inner_m, w=fromm).
- Macro arguments are text substitution: inside `macro(mm arg)`, `if(arg)` tests a variable literally named `arg` (undefined -> false); inside `function(ff arg)`, `if(arg)` is the variable arg (value zzz, true) and `ff(OFF)` is false. `ARGN` in a macro holds extra args (`extra1`).
- A `return()` inside a macro returns from the CALLING function: text after `mret()` in the function never ran.
- Output-parameter idiom works: `function(ret out) set(${out} 42 PARENT_SCOPE)`, caller sees 42. Nested: a PARENT_SCOPE set in `inner()` is visible in `outer()` but not globally (global iv empty).
- `block()` / `endblock()` (3.25+) gives a variable scope; `bv` set inside is empty outside. `foreach(i a b)` variable i is empty after the loop (CMake 3.x also, CMP0124 NEW).
- message modes in -P: STATUS goes to stdout; NOTICE, plain message, WARNING, FATAL_ERROR go to stderr; FATAL_ERROR stops the script, exit code 1.

## 3. Cache vs normal, -D, option()
Script set MYV as normal, then `set(MYV cachedval CACHE STRING "")`, then FORCE, `unset(MYV)`, `unset(MYV CACHE)`:
- start (no -D): empty; with `-DMYV=fromD`: start shows fromD (-D creates a cache entry).
- After `set(MYV normal)`, later `set(... CACHE ...)` does not change what `${MYV}` reads: still `normal`, even with FORCE (FORCE updates the cache entry, the normal variable hides it).
- `unset(MYV)` (normal only) reveals the cache value `forced`; `unset(MYV CACHE)` makes it empty. `$CACHE{NAME}` reads the cache entry directly.
- `option(OPT_N "doc" OFF)` after `set(OPT_N ON)` (normal): value stays ON, and NO cache entry is created when run without -D (cache value empty). With `-DOPT_N=OFF` the cache holds OFF but the normal ON still wins (CMP0077 NEW behaviour, policy default under VERSION 3.25).
- `option(OPT_D "doc" ON)` with `-DOPT_D=OFF` gives OFF; re-running `cmake -S . -B b2` without -D keeps OFF (cache persists); `-UOPT_D` removes it and ON returns; `-DOPT_D:BOOL=ON` sets it. `option(OPT_E "doc")` with no default gives OFF. `cmake -N -LA -B dir` lists the cache entries.

## 4. Minimum version and policies (4.4.4)
`cmake_minimum_required(VERSION X)` then `project(x LANGUAGES NONE)`:
| X | Result |
|---|---|
| 2.8, 3.4 | ERROR "Compatibility with CMake < 3.5 has been removed from CMake." Suggests `<min>...<max>` syntax or `-DCMAKE_POLICY_VERSION_MINIMUM=3.5` |
| 3.5 | works with deprecation warning "Compatibility with CMake < 3.10 will be removed from a future version" |
| 3.10, 3.31, 4.0 | works silently |
| 9.0 | ERROR "CMake 9.0 or higher is required. You are running version 4.4.4" |
| 3.4...3.31 | works (range form: policies of the max version apply) |
- `-DCMAKE_POLICY_VERSION_MINIMUM=3.5` lets a `VERSION 3.4` project configure (with the deprecation warning above).
- No `cmake_minimum_required` before `project()` gives an author warning "cmake_minimum_required() should be called prior to this top-level project() call" but still works.
- With VERSION 3.25: `cmake_policy(GET CMP0077/0054/0048/0135 ...)` all NEW; CMP0153 not yet known (empty) in that policy set. `cmake_policy(VERSION 3.5)` mid-file triggers the same deprecation warning. `cmake_policy(SET CMP0025 OLD)` is an ERROR: "may not be set to OLD behavior because this version of CMake no longer supports it" (old behaviour for old policies is being removed).
- 3.x vs 4.x: the < 3.5 removal is the 4.0 change; the < 3.10 deprecation warning is current in 4.4.4.

## 5. Usage requirements through INTERFACE libraries
- Chain `top INTERFACE-links mid INTERFACE-links leaf`, each with `INTERFACE` definitions: `$<TARGET_PROPERTY:top,INTERFACE_COMPILE_DEFINITIONS>` evaluated by `file(GENERATE)` gives `TOP_I=1;MID_I=1;LEAF_I=1` (transitive closure, own first). `get_target_property(p mid INTERFACE_COMPILE_DEFINITIONS)` gives only mid's own `MID_I=1` (no transitive part). `INTERFACE_LINK_LIBRARIES` of top is just `mid`.
- A genex used in `message(STATUS ...)` at configure time is printed literally (`$<TARGET_PROPERTY:...>`); it is only evaluated in generate-time contexts such as `file(GENERATE)`, target properties, `add_custom_command`.
- `get_target_property(p top COMPILE_DEFINITIONS)` on an INTERFACE library gives `p-NOTFOUND` (non-interface properties do not exist there).
- `target_compile_definitions(iface PRIVATE X=1)` or `PUBLIC X=1` on an INTERFACE library: ERROR "may only set INTERFACE properties on INTERFACE targets".
- ALIAS: `ns::i` reports TYPE INTERFACE_LIBRARY and ALIASED_TARGET=i; `target_compile_definitions(ns::i ...)` is an ERROR "can not be used on an ALIAS target".

## 6. Target types with `LANGUAGES NONE`
| Target | Result |
|---|---|
| `add_library(i INTERFACE)`, ALIAS of it, `IMPORTED` (STATIC, INTERFACE), `add_custom_target` (TYPE UTILITY) | OK |
| STATIC/OBJECT/SHARED/MODULE library, executable with a `.c` source | generate ERROR "CMake can not determine linker language for target: x" |
| `add_library(x STATIC)` with no sources | ERROR "No SOURCES given to target: x" |
- Unknown names in `target_link_libraries(iface INTERFACE ns::typo)` produced no error when nothing consumed the target (error appears only for generated consumers; not measured).

## 7. Generator expressions (Ninja Multi-Config, file(GENERATE) per config)
Defs list for `A=1`, `$<$<CONFIG:Debug>:DBG>`, `$<$<CONFIG:Release>:NDBG>`, `$<$<BOOL:${MODE}>:MODE_ON>`, `$<$<BOOL:${UNSET}>:NEVER>`, `$<IF:$<CONFIG:Debug>,dbgpath,relpath>`: Debug gives `A=1;DBG;MODE_ON;dbgpath`, Release `A=1;NDBG;MODE_ON;relpath`. Also observed: `$<JOIN:a;b;c,-->`=`a--b--c`; `$<LIST:TRANSFORM,list,PREPEND,x_>` = `x_a;x_b;x_c`; `$<UPPER_CASE:abc>`=ABC; `$<STREQUAL:a,a>`=1; `$<AND:1,0>`=0; `$<OR:1,0>`=1; `$<NOT:1>`=0; `$<0:text>` empty; `$<PLATFORM_ID>`=Windows; `$<VERSION_GREATER_EQUAL:4.0,3.5>`=1; `$<IN_LIST:b,list>`=1; `$<PATH:GET_FILENAME,/a/b/c.txt>`=c.txt; `$<TARGET_EXISTS:i>`=1, nope=0. `$<BOOL:>` 0, `$<BOOL:N>` 0, `$<BOOL:OFF>` 0, `$<BOOL:foo>` 1, `$<BOOL:x-NOTFOUND>` 0. `$<BUILD_INTERFACE:...>`/`$<INSTALL_INTERFACE:...>` are accepted in include dirs. With Ninja single-config and no build type `$<CONFIG>` is empty (but see section 13).

## 8. configure_file vs file(GENERATE)
Input lines `a=@FOO@`, `b=${FOO}`, `c=#cmakedefine FEAT`, `d=$<CONFIG>` with FOO=bar, FEAT=ON:
- `configure_file`: `a=bar b=bar c=#define FEAT d=$<CONFIG>` (both `@FOO@` and `${FOO}` replaced; genex untouched). With `@ONLY`: `b=${FOO}` stays.
- `file(GENERATE INPUT ...)`: NO variable substitution (`a=@FOO@`, `#cmakedefine` untouched), but genex evaluated (`$<CONFIG>` -> empty here).
- Timing: the configure_file output exists immediately at configure time; the file(GENERATE) output does not exist until the generate step (an `if(EXISTS)` right after returns false).
- Header template `#cmakedefine FEAT / #cmakedefine01 FEAT2 / #cmakedefine VAL @VAL@ / #cmakedefine OFFV` gives `#define FEAT`, `#define FEAT2 0`, `#define VAL 42`, `/* #undef OFFV */`.
- Re-running configure with unchanged content keeps the file's mtime (no needless rebuild).

## 9. find_package with a hand-written config package
Layout `pkg/lib/cmake/foo/{fooConfig.cmake,fooConfigVersion.cmake}` (version file sets PACKAGE_VERSION 2.3.1 and compatibility logic):
- Without hints: `find_package(foo 2.0 CONFIG QUIET)` gives `foo_FOUND=0`, `foo_DIR=foo_DIR-NOTFOUND`. REQUIRED failure text (4.4.4): searched file names are `foo.cps`, `fooConfig.cmake`, `foo-config.cmake` (the `.cps` Common Package Specification files are new in 4.x); advice: add prefix to CMAKE_PREFIX_PATH or set `foo_DIR`.
- `-DCMAKE_PREFIX_PATH=<pkg>` finds it: foo_FOUND=1, `foo_VERSION=2.3.1`, foo_DIR is the cmake folder (`lib/cmake/foo`; prefix/lib/cmake/<name> is searched under every prefix). `-Dfoo_DIR=<dir>` also works.
- Requested 3.0: not found. `find_package(foo 2.3 EXACT)`: not found because the version file I wrote compares the whole string 2.3.1 vs 2.3 (version-file logic decides, not CMake).
- Pitfall seen: calling find_package(foo) a second time with a different arguments in the same project re-runs fooConfig.cmake; my config did an unguarded `add_library(foo::foo INTERFACE IMPORTED)` and the second run failed "cannot create imported target ... because another target with the same name already exists". Real configs guard with `if(NOT TARGET ...)`. Imported targets are directory-scoped (IMPORTED_GLOBAL=FALSE).

## 10. install/export of an INTERFACE library (cmake --install --prefix)
Project mylib 1.2.3 with `target_include_directories(mylib INTERFACE $<BUILD_INTERFACE:src/include> $<INSTALL_INTERFACE:include>)`, `install(TARGETS mylib EXPORT mylibTargets)`, `install(DIRECTORY include/ ...)`, `install(EXPORT mylibTargets NAMESPACE mylib:: DESTINATION lib/cmake/mylib)`, `write_basic_package_version_file(... SameMajorVersion ARCH_INDEPENDENT)`, one-line mylibConfig.cmake that includes the Targets file:
- Installed files: `include/mylib/h.h`, `lib/cmake/mylib/{mylibConfig,mylibConfigVersion,mylibTargets}.cmake`. Targets file defines `mylib::mylib INTERFACE IMPORTED` with `INTERFACE_COMPILE_DEFINITIONS "MYLIB=1"`, `INTERFACE_COMPILE_FEATURES "cxx_std_17"`, `INTERFACE_INCLUDE_DIRECTORIES "${_IMPORT_PREFIX}/include"` (relocatable via computing _IMPORT_PREFIX from the file location).
- Consumer: `find_package(mylib 1.0 CONFIG REQUIRED)` with `-DCMAKE_PREFIX_PATH=<inst>` sets mylib_VERSION=1.2.3; include dir resolves to `<inst>/include`. Requesting 2.0 fails: "Could not find a configuration file ... compatible with requested version 2.0 ... version found is not compatible".
- Error when forgetting BUILD_INTERFACE: exporting a target whose INTERFACE_INCLUDE_DIRECTORIES holds a path inside the source dir is a generate ERROR "contains path ... which is prefixed in the source directory".
- `include(GNUInstallDirs)` under LANGUAGES NONE warns "Unable to determine default CMAKE_INSTALL_LIBDIR ... no target architecture is known" (use a language or set the dirs).
- `cmake --install <build> --prefix <dir>` prints `-- Installing: ...` per file.

## 11. Presets (CMakePresets.json version 6), CTest
- `cmake --list-presets` lists only non-hidden presets. `cmake --preset base` (hidden) errors "Cannot use hidden configure preset". Presets: `generator`, `binaryDir` with `${sourceDir}/out/${presetName}`, `inherits`, `cacheVariables` (string or `{type,value}`), `environment`.
- Observed: preset `dev` (cache GREETING=dev, CMAKE_BUILD_TYPE=Debug, env XVAR) shows GREETING=dev BT=Debug and `$ENV{XVAR}`=fromPreset; `cmake --preset dev -DGREETING=cli` gives cli (command-line -D beats preset). Child `rel` inherits cache variable GREETING=base from hidden `base` but NOT dev's environment (ENV empty).
- CTest with non-compiled tests (`add_test(NAME ... COMMAND ${CMAKE_COMMAND} -E ...)`, `enable_testing()`): `ctest --test-dir <build> -N` lists tests; `-L fast` runs by label; `-R regex`. PASS_REGULAR_EXPRESSION passes on output `version 7` regardless of exit code mode; `WILL_FAIL TRUE` makes exit 1 count as pass; `SKIP_RETURN_CODE 0` reports "Skipped"; summary lines `75% tests passed, 2 tests failed out of 8`; a COMMAND that does not exist reports `***Not Run` with a long "Looked in the following places" list; non-zero exit is `***Failed`. `ctest --preset dev -R t_fail` works with a testPreset. Exit code of ctest non-zero when any failed. `$<CONFIG>` in add_test works.

## 12. add_custom_command dependency rebuilds (Ninja, no compiler)
- `add_custom_command(OUTPUT out.txt COMMAND copy in.txt out.txt DEPENDS in.txt)` + `add_custom_target(all_gen ALL DEPENDS out.txt)`: first build runs it; second build (nothing changed) does not; after editing in.txt it runs again and out.txt has the new content.
- Same without `DEPENDS in.txt`: ran once; after in.txt changed it was NOT re-run (output stayed `one` while input was `two`). Always list inputs in DEPENDS.
- An OUTPUT not attached to any target (no `add_custom_target`/target source uses it) is never built: `cmake --build b --target orphan.txt` gives `ninja: error: unknown target`.
- `add_custom_target(always COMMAND ...)` has no output so it runs on every `--build --target always`; with `ALL` it runs on every plain build ("inall-ran" each time).
- `cmake --build b -- -v` shows full commands (Windows: wrapped in `cmd.exe /C "cd /D ... && cmake.exe -E ..."`). `cmake --build b --target help` lists targets. Ninja re-runs CMake itself when CMakeLists.txt changed (the edit in section 13 was picked up by `--build` without an explicit configure).

## 13. BUILD results (real MSVC builds; each finished in about 3 s here, far below the 70-120 s in the harness note, so the machine was idle)
BUILD 1 (Ninja, C++): static lib `lib` with `target_include_directories(lib PUBLIC inc)` and exe `app` linking it, both including `secret.h`/`lib.h`. Builds and links (`Building CXX object ...`, `Linking CXX static library lib.lib`, `Linking CXX executable app.exe`).
BUILD 2 (same sources, `PRIVATE inc`): lib.cpp compiles, `main.cpp` fails: `fatal error C1083: Cannot open include file: 'lib.h': No such file or directory`, then `ninja: build stopped: subcommand failed`, exit code 2 (the compile command line has no `/I` for inc). I edited CMakeLists.txt after build 1 and `cmake --build` regenerated automatically.
BUILD 3 (Visual Studio 18 2026 generator, `-A x64`, C++): shared lib `d` plus two exes from the same source, with CMAKE_RUNTIME_OUTPUT_DIRECTORY/LIBRARY_OUTPUT_DIRECTORY set so dll goes to `libs/` and exes to `bad/` and `good/`; `good` has a POST_BUILD `copy_if_different $<TARGET_RUNTIME_DLLS:good> $<TARGET_FILE_DIR:good>` with COMMAND_EXPAND_LISTS.
- `cmake --build b --config Release` created only `Release` subfolders: `libs/Release/d.dll`, `bad/Release/bad.exe`, `good/Release/{good.exe,d.dll}`, import lib `Release/d.lib` (multi-config appends the config name to output dirs; no `Debug` folder existed).
- Running `bad.exe` (no d.dll beside it) failed to start (here via Git Bash: "error while loading shared libraries: d.dll", exit 127; a native Windows shell gives the loader error, typically STATUS_DLL_NOT_FOUND 0xC0000135, not re-measured). Running `good.exe` returned 7 (the DLL function's value), proving the copy worked. Windows has no rpath: the DLL must sit next to the exe or on PATH.
- Visual Studio generator also printed warning MSB8029 because the build tree was under the Temp directory (an artifact of this test location).
- Ninja vs VS and --config: for the single-config Ninja tree, `--config` has no effect (build type is fixed at configure time with CMAKE_BUILD_TYPE); VS/Ninja Multi-Config choose the config at build time via `--config` (and `ctest -C`). Not re-measured for Ninja by a second build because of the build limit.
- Default build type: with Ninja and MSVC, `CMAKE_BUILD_TYPE` defaults to `Debug` when a language is enabled (cache: `CMAKE_BUILD_TYPE:STRING=Debug`, flags `/Ob0 /Od /RTC1 -MDd -Zi`). This comes from the platform, not from the CMake version: `Modules/Platform/Windows-MSVC.cmake` sets `CMAKE_BUILD_TYPE_INIT Debug`. GCC/Clang on Linux have no such line, so there the default stays empty (S005). The Visual Studio generator ignores the variable (multi-config).

### Additional probes (2026-12-11, cmake 4.4.4, main session)
- **Default generator on this PC:** `cmake --help` marks `Visual Studio 18 2026` with `*` (no `CMAKE_GENERATOR` set).
- **`add_subdirectory` scope:** the child sees the parent's `V=parent`. After `set(V child)`, `set(W only-child)` and `set(X up PARENT_SCOPE)` in the child, the parent has `V=parent`, empty `W`, `X=up`. A target created in the child is visible in the parent (targets are global to the project).
- **Generator expressions in `message()`:** `$<BOOL:1>` is printed literally at configure time, not evaluated.
- **Empty list elements:** `set(L "a;;b")`: `list(LENGTH)` 3, `foreach(x IN LISTS L)` 3 iterations, `foreach(x ${L})` 2 iterations (unquoted expansion drops empty elements).
- **Old minimum version:** `cmake_minimum_required(VERSION 3.4)` fails with "Compatibility with CMake < 3.5 has been removed from CMake." The message suggests raising `<min>`, the `<min>...<max>` form, or `-DCMAKE_POLICY_VERSION_MINIMUM=3.5`.
- **`compile_commands.json`:** with Ninja and `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON` it is written to the top of the build directory.
- **Environment:** these builds ran in a terminal started from a Visual Studio developer environment (`VSCMD_VER` set, x86 `cl` on PATH). In a plain terminal Ninja does not find `cl`; use a Developer PowerShell / Developer Command Prompt, or the Visual Studio generator.

## Common misconceptions / pitfalls (measured)
- `PARENT_SCOPE` does not set the local variable; macros are text substitution; `return()` in a macro returns from the caller.
- `if(yes)`/`if("yes")` constants beat variables; unquoted vs quoted empty expansion changes ARGC.
- Normal variables hide cache entries; `option()` does nothing when a normal variable of that name exists.
- Genex are not evaluated in `message()`; `file(GENERATE)` output appears only after generate.
- PRIVATE include dirs are not seen by consumers; INTERFACE-only libraries reject PRIVATE/PUBLIC.
- DEPENDS missing = stale generated files; output not used by a target is never built.

## Conflicts with other sources
none found yet (to be compared with S026-S028 and the cmake.org manual sources).

## Usefulness for teaching
Best source for exact expected outputs of runnable exercises (language, scope, cache, genex, usage requirements, find_package/install round trip, presets, ctest, custom commands) and for 3.x vs 4.x notes. Version caveat: everything is 4.4.4-specific.
