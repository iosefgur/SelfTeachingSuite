---
id: S013
title: "Windows DLLs with CMake: GenerateExportHeader, WINDOWS_EXPORT_ALL_SYMBOLS, TARGET_RUNTIME_DLLS, and the Win32 DLL search order"
authors: "Kitware / CMake community; Microsoft Learn (Win32 DLL search order)"
type: docs
location: "https://cmake.org/cmake/help/latest/module/GenerateExportHeader.html ; https://cmake.org/cmake/help/latest/prop_tgt/WINDOWS_EXPORT_ALL_SYMBOLS.html ; TARGET_RUNTIME_DLLS section of https://cmake.org/cmake/help/latest/manual/cmake-generator-expressions.7.html ; https://learn.microsoft.com/en-us/windows/win32/dlls/dynamic-link-library-search-order"
published: "CMake latest (4.5.1 render); Microsoft page updated 2025-04-15 per its metadata"
accessed: 2026-12-11
reliability: A
subtopics: ["Windows DLL export", "generate_export_header", "WINDOWS_EXPORT_ALL_SYMBOLS", "runtime DLL lookup", "TARGET_RUNTIME_DLLS", "import library"]
---
## Overview
Everything needed to build a SHARED library on Windows and run an executable that uses it. The three CMake pages were read only through a fetch summary (WebFetch); the Microsoft page came back as full text and was read directly.

## Key concepts
- **Why DLLs differ** — on Windows a symbol is exported only if marked `__declspec(dllexport)` (or listed in a .def file); consumers need `__declspec(dllimport)`. The linker uses the import library (.lib) to bind to the .dll; the .lib exists only if at least one symbol is exported (see S009). Linux/macOS export everything by default, so code that works there can fail to link on Windows.
- **generate_export_header** — `include(GenerateExportHeader)` then `generate_export_header(mylib)` writes `<lowercase target>_export.h` into the current binary dir, defining `<NAME>_EXPORT`, `<NAME>_NO_EXPORT`, `<NAME>_DEPRECATED` (+ combined forms), `<NAME>_NO_DEPRECATED` and `<NAME>_STATIC_DEFINE`. Mark public classes/functions with `MYLIB_EXPORT`. For a static build of the same sources define `MYLIB_STATIC_DEFINE` (makes the macros expand to nothing). Options: BASE_NAME, EXPORT_MACRO_NAME, EXPORT_FILE_NAME, PREFIX_NAME, CUSTOM_CONTENT_FROM_VARIABLE (3.7+), INCLUDE_GUARD_NAME (3.11+). C projects supported since 3.12, OBJECT libs since 3.1. The header is part of the public API, so install it with the public headers and add `${CMAKE_CURRENT_BINARY_DIR}` to the public include dirs.
- **Build vs consume switch** — the macro switches between export and import by a per-target define set when compiling the library itself (customize with the DEFINE_SYMBOL property; the default name `<target>_EXPORTS` is NOT stated on the fetched page, only implied; verify before teaching).
- **Visibility presets** — `CXX_VISIBILITY_PRESET hidden` and `VISIBILITY_INLINES_HIDDEN ON` (or the CMAKE_ variables) make non-Windows builds mimic Windows export rules, so missing exports show up on every platform. 
- **WINDOWS_EXPORT_ALL_SYMBOLS (3.4+)** — CMake scans the .obj files with a tool and generates a .def file so all global function symbols are exported; additional .def files in the sources are merged. Initialized from CMAKE_WINDOWS_EXPORT_ALL_SYMBOLS. Limits: MS-compatible tools on Windows only; global DATA still needs `__declspec(dllimport)` in the consumer; classes with vtable references (e.g. delegating constructor of a virtual class) may need the whole class marked dllimport. The summary did not mention the 64K-ordinal limit of one DLL (a real Windows limit, but not confirmed by these sources). It is a migration convenience, not a substitute for a designed API.
- **TARGET_RUNTIME_DLLS (3.21+)** — expands to the DLLs of transitive SHARED dependencies (executable/shared/module targets only); empty on non-DLL platforms; imported shared targets must have IMPORTED_LOCATION pointing at the .dll. Typical use is a POST_BUILD copy next to the exe with COMMAND_EXPAND_LISTS (see S012). `TARGET_RUNTIME_DLL_DIRS` (3.27+) gives directories for a PATH script.
- **How Windows finds DLLs (unpackaged desktop app, safe search mode on)** — order: DLL redirection, API sets, SxS manifest, already-loaded modules, Known DLLs, (Win11 21H2+: package graph), the folder the application was loaded from, system folder, 16-bit system folder, Windows folder, current folder, then PATH directories. Hence the standard CMake answers are: put DLLs beside the .exe (copy step or common RUNTIME_OUTPUT_DIRECTORY for all targets), or add their directories to PATH for the test/debug environment. Dependent DLLs of a DLL are searched as if loaded by bare module name, even when the first DLL was loaded by full path. Calling SetDllDirectory or LoadLibraryEx flags alters the order. A warning on the page: a writable directory early in the search order is an attack vector (DLL planting).
- **Typical symptom** — program exits with 0xC0000135 (STATUS_DLL_NOT_FOUND) or popup "DLL was not found": a runtime lookup problem, not a link problem (error code from general Windows knowledge, not from these pages).

## Definitions
| Term | Definition |
|---|---|
| Import library | .lib listing a DLL's exports, linked into the consumer |
| dllexport / dllimport | MSVC attributes placed on definitions / on consumer-side declarations |
| .def file | Module-definition text file listing exported names |
| Known DLLs | Registry list of system DLLs always loaded from the system folder |

## Worked examples
1. `add_library(mylib SHARED mylib.cpp)`, `include(GenerateExportHeader)`, `generate_export_header(mylib)`, `target_include_directories(mylib PUBLIC $<BUILD_INTERFACE:${CMAKE_CURRENT_BINARY_DIR}>)`; in the header `class MYLIB_EXPORT Foo {...};` and `#include "mylib_export.h"`.
2. Quick port: `set(CMAKE_WINDOWS_EXPORT_ALL_SYMBOLS ON)` before add_library; build, then replace with explicit export macros.
3. Run-from-build-tree fix: POST_BUILD copy of `$<TARGET_RUNTIME_DLLS:app>` to `$<TARGET_FILE_DIR:app>` (see S012 example).

## Common misconceptions / pitfalls
- "It links, so it will run": the .lib satisfies the linker; the .dll must still be found at run time.
- Data exports and templates/inline function interplay with WINDOWS_EXPORT_ALL_SYMBOLS.
- Forgetting `<NAME>_STATIC_DEFINE` in static builds with the same header produces dllimport on static symbols (link error LNK2019 with `__imp_` prefix; consequence reasoned from the macro behavior, not stated verbatim).
- Using the current directory or PATH as the DLL source on a shared machine.

## 3.x vs 4.x
None of these pages mark behavior changes between 3.x and 4.x; TARGET_RUNTIME_DLLS requires 3.21, TARGET_RUNTIME_DLL_DIRS 3.27, WINDOWS_EXPORT_ALL_SYMBOLS 3.4. All available in installed 4.4.4.

## Notable quotes
None.

## Conflicts with other sources
None found. Microsoft page and CMake pages are complementary.

## Usefulness for teaching
Day 3-5, high value for this Windows learner. Best paired with a hands-on exercise (build lib+exe, delete the DLL copy, observe failure, fix with TARGET_RUNTIME_DLLS).
