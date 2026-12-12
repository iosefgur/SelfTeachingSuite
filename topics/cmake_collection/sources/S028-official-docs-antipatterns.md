---
id: S028
title: "cmake.org reference pages on anti-patterns: file(GLOB) note, include_directories note, target_link_libraries link-order rules, CMAKE_<LANG>_FLAGS (with link-order and global-command probes)"
authors: "Kitware / CMake community (official documentation)"
type: docs
location: "https://cmake.org/cmake/help/latest/command/file.html ; .../command/include_directories.html ; .../command/target_link_libraries.html ; .../variable/CMAKE_LANG_FLAGS.html"
published: "latest manual (page header at access time said CMake 4.5.1; installed version is 4.4.4)"
accessed: 2026-12-11
reliability: A
subtopics: ["anti-patterns", "file(GLOB)", "global include_directories", "CMAKE_CXX_FLAGS", "link order", "target_link_libraries keywords", "static library cycles", "link options LINKER: prefix"]
---
## Overview
Pages were downloaded in full and converted to text with a script (not a fetch-model summary), then the relevant sections were read. The "latest" docs were for CMake 4.5.1 at access time, newer than the installed 4.4.4, so a command or option added in 4.5 could be missing locally. The final section adds link-line measurements made by configuring (not building) a Ninja tree with the installed 4.4.4; they agree with the pages.

## Key concepts
- **file(GLOB) is officially discouraged** — a note on the page says GLOB is not recommended for collecting sources: if no CMakeLists.txt changes when a source is added or removed, the generated build system cannot know it must ask CMake to regenerate. `CONFIGURE_DEPENDS` may not work reliably on all generators (or future ones) and, even if reliable, costs a check on every rebuild. (file, GLOB section)
- **include_directories is discouraged for new code** — the page states it makes unencapsulated changes with unintentionally broad effect (extra build dependencies) and cannot express interface usage requirements; use `target_include_directories`. It adds to the directory property INCLUDE_DIRECTORIES and to the INCLUDE_DIRECTORIES property of every target in that CMakeLists file (so also targets that never asked for it). Supports `AFTER|BEFORE` and `SYSTEM`. (include_directories)
- **PUBLIC / PRIVATE / INTERFACE on target_link_libraries** — items after PUBLIC are linked and become part of the link interface; PRIVATE are linked but not part of the interface; INTERFACE are appended to the interface only and not linked into the target itself. The plain signature (no keyword) is transitive by default and is stored in INTERFACE_LINK_LIBRARIES; mixing keyword and keyword-less signatures for one target makes the plain-signature libraries effectively private (so keyword-less linking is a trap). (target_link_libraries)
- **Item kinds** — a target name, a full path, a plain name (-lfoo/foo.lib), a link flag (starts with `-`, not -l/-framework; treated as a library item for transitivity so keep PRIVATE; prefer `target_link_options`, 3.13+), a generator expression (quote it if it can contain `;`), and the legacy `debug`/`optimized`/`general` keywords (not interpreted inside genex). Names containing `::` must be an existing IMPORTED/ALIAS target or configuration errors (policy CMP0028). (target_link_libraries)
- **Link order** — repeated calls append in call order; CMake orders direct link dependencies on the linker command line according to a strategy variable CMAKE_LINK_LIBRARIES_STRATEGY / property LINK_LIBRARIES_STRATEGY (see that page for the available strategies); transitive dependencies of a library are placed after it. For mutually dependent STATIC libraries CMake allows a cycle in the dependency graph and repeats the whole component on the link line (the page's A/B example gives `A B A B`); if one repetition is not enough use `LINK_INTERFACE_MULTIPLICITY` or repeat manually; truly interdependent archives should probably be merged, e.g. via an OBJECT library. (target_link_libraries)
- **Do not put absolute paths into INTERFACE_LINK_LIBRARIES** — it would hard-code the producer machine's paths into installed packages. (target_link_libraries, Creating Relocatable Packages)
- **LINKER: prefix** (CMake 4.0+ per the page) — portable way to pass options to the linker through the compiler driver; `SHELL:` variant for space-separated. (target_link_libraries)
- **CMAKE_<LANG>_FLAGS** — language-wide flags used for all configurations and passed to every compiler invocation including those that drive linking; initialised from the CXXFLAGS/CFLAGS environment variables plus toolchain defaults; it is a command-line string fragment (space separated); the per-config `CMAKE_<LANG>_FLAGS_<CONFIG>` are appended after. Hence hard-coding it affects every target and every config. (CMAKE_LANG_FLAGS; per-config part not re-read)

## Definitions
| Term | Definition |
|---|---|
| Link interface | the set of libraries that users of a target must also link (INTERFACE_LINK_LIBRARIES) |
| CONFIGURE_DEPENDS | GLOB flag making the build re-check the glob and regenerate if the result changed |
| SYSTEM include | directory treated by the compiler as a system header location, which can silence warnings from it |

## Worked examples
- Cycle example from the page (A and B static, each linking the other, `main` links A) gives link line A B A B.
- Probe (4.4.4, configure only, Ninja/MSVC C project; library a PUBLIC-links b; c unrelated): `target_link_libraries(m1 PRIVATE c a)` produced link inputs `c.lib a.lib b.lib`; `target_link_libraries(m2 PRIVATE a c)` produced `a.lib c.lib b.lib` (note b, a's dependency, is placed after ALL direct items, not immediately after a). Cyclic static pair x <-> y linked by exe gave `x y x y`. So the order you write is respected for direct items, and the dependents' libraries follow.
- Probe: with `include_directories(/global/inc)` at the top, the compile command of EVERY target (`a`, `b`, `c`, `m1`...) contained the global include path; `target_include_directories(m1 PRIVATE /target/inc)` added it for m1 only. With `set(CMAKE_C_FLAGS "/DFROM_FLAGS")` the define reached every target's compile line (`FLAGS = /DFROM_FLAGS /Ob0 /Od /RTC1 -MDd -Zi`, the default Debug flags appended after it); `target_compile_options(m1 PRIVATE /W4)` and `target_compile_definitions(... FROM_TARGET)` appeared for m1 only (`DEFINES = -DFROM_TARGET`, `/W4` at the end of FLAGS).

## Common misconceptions / pitfalls
- "Link order does not matter in CMake": it matters for direct items; CMake's job is only to put dependencies of a library after it. For ordinary targets with correct PUBLIC/PRIVATE declarations you rarely reorder by hand. A "link order myth" is believing you must hand-write libraries in dependency order or repeat them; only cyclic static archives need repetition, and CMake already does it.
- "CONFIGURE_DEPENDS fixes GLOB": the official note still recommends against GLOB.
- Setting `CMAKE_CXX_FLAGS` at the top "for the whole project" affects third-party subprojects too and bypasses visibility.
- A global `include_directories` lets targets compile with headers they never declared a dependency on.

## Notable quotes (<= 2)
- "We do not recommend using GLOB to collect a list of source files from your source tree." (file command page, GLOB note)
- "Use of the include_directories command for new development is discouraged." (include_directories page note)

## Conflicts with other sources
- S026 presents `CONFIGURE_DEPENDS` as making GLOB "far better"; this official page recommends against GLOB regardless and warns about reliability/cost. Prefer the official stance for teaching; mention CONFIGURE_DEPENDS as a mitigation.
- S027 says link/usage options should be PRIVATE etc.; consistent. S027 (2017) predates CMAKE_LINK_LIBRARIES_STRATEGY; no conflict.
- The docs header said 4.5.1 whereas installed is 4.4.4: verify anything marked "added in 4.5" before using it in exercises (none used here).

## Usefulness for teaching
Best authoritative backing for the "anti-patterns" lesson and the link-order discussion (strongest myth-busting evidence). Intermediate. Gaps: did not read the cmake-buildsystem(7) manual's propagation chapter (downloaded, not summarised), nor the LINK_LIBRARIES_STRATEGY page; no Kitware blog post was used, no claim here depends on one.
