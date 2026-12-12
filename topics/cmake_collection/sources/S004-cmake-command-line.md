---
id: S004
title: "cmake(1) manual: configure/generate, build, install, script mode, -E tools, diagnostics"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake.1.html"
published: "latest manual (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["configure/generate/build steps", "cmake command line", "script mode cmake -P", "debugging flags", "3.x vs 4.x differences"]
---
Read method: read ONLY through the fetch tool's summary (one page, long). Version-added numbers are from that summary.

## Overview
The reference for the `cmake` executable: how a build tree is created, how to build and install from it without calling the native tool, script mode, the `-E` portable tools, and the debugging/diagnostic options.

## Key concepts
- **Steps** — (1) configure+generate: reads CMakeLists.txt files, writes a native build system and CMakeCache.txt in the build tree; (2) build: native tool or `cmake --build`; (3) install: `cmake --install`. Out-of-source builds keep the source tree clean.
- **Generate signatures** — `cmake -S <src> -B <build>` (-B since 3.13) is the unambiguous form; `cmake <src>` uses cwd as build tree; `cmake <existing-build>` reuses cached source path.
- **Options** — `-G` generator (else CMAKE_GENERATOR env, then built-in default), `-A` platform, `-T` toolset, `-D var[:type]=value`, `-C` preload cache script, `-U` remove cache entries, `--fresh` (3.24: delete cache and CMakeFiles), `--toolchain` and `--install-prefix` (3.21), `-N` (cache only), `-L[A][H]` list cache variables.
- **Build** — `cmake --build <dir> [--config C] [-t target] [-j N] [--clean-first] [-v] [--preset name] [-- native-opts]`; `--config` matters only for multi-config generators; `CMAKE_BUILD_PARALLEL_LEVEL` env gives default -j (3.12 for -j).
- **Install** — `cmake --install <dir> [--config C] [--component c] [--prefix dir] [--strip]`.
- **Script mode** — `cmake [-D var=value]... -P script.cmake [-- args]`: no configure/generate, cache not modified; `-D` must come before `-P`.
- **-E tools** — portable file/process commands: copy, copy_if_different, make_directory, rm (3.17), rename, create_symlink, touch, cat, echo, env, time, tar, sha256sum..., capabilities. copy_if_newer is 4.2; bin2c 4.3.
- **Workflow presets** — `cmake --workflow --preset X` (3.25).
- **Diagnostics** — `--trace`, `--trace-expand`, `--trace-format=human|json-v1`, `--trace-source=file`, `--trace-redirect=file`; `--debug-output`; `--debug-find` (3.17), `--debug-find-pkg`, `--debug-find-var` (3.23); `--log-level=ERROR|WARNING|NOTICE|STATUS|VERBOSE|DEBUG|TRACE` (3.16; `CMAKE_MESSAGE_LOG_LEVEL` persists it; command line wins); `--log-context`; `--sarif-output` (4.0); `--debugger` (Debug Adapter Protocol); `--profiling-format=google-trace` (3.18).
- **Warning controls** — `-W<category>`, `-Wno-<category>`, `-Werror=<category>`; in 4.4 the old `-Wdev/-Wno-dev` are deprecated synonyms for `-Wauthor/-Wno-author`, `--warn-uninitialized` -> `-Wuninitialized`.
- **Presets on command line** — `--preset`, `--list-presets`, `--presets-file <file>` (4.4).
- **4.x-only items** — `--project-file` (4.0), `--link-no-warning-as-error` (4.0), `--sarif-output` (4.0), `--help-diagnostic` etc. (4.4), `-D` now records help strings for known variables (4.4), `--list-presets` filters (4.5).
- Exit status 0 on success; message(FATAL_ERROR) gives non-zero.

## Definitions
| Term | Definition |
|---|---|
| build tree | directory holding CMakeCache.txt and the generated build system |
| script mode | `-P`; runs a .cmake file with no project/targets |
| preload script | file given to `-C` that sets cache entries before the first configure |

## Worked examples
```
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build -j
cmake --install build --prefix out
cmake -DNAME=world -P hello.cmake
cmake -S . -B build --trace-expand --trace-redirect=trace.txt
```

## Common misconceptions / pitfalls
- `-D` after `-P` is not parsed as a definition for the script.
- `--config` on a single-config generator (Ninja, Makefiles) has no effect; set CMAKE_BUILD_TYPE at configure time.
- `-D` overrides only non-FORCE set(CACHE); stale cache is why `--fresh` exists.
- The summary did NOT cover how CMAKE_BUILD_TYPE or a default --build config behave on multi-config (see S005), nor the default generator on Windows.

## Notable quotes
None.

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 1 and debugging lesson. The "latest" page is 4.5.1; installed is 4.4.4, so 4.5-only flags (e.g. --list-presets suffixes) may not exist locally; `cmake --help` locally is authoritative.
