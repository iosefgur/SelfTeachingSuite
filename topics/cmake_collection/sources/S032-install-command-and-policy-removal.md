---
id: S032
title: "cmake --install options, CMAKE_INSTALL_PREFIX defaults, and removal of policies CMP0000-CMP0065 in CMake 4.0 (+ local probes)"
authors: "Kitware (CMake docs)"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake.1.html (Install a Project) ; https://cmake.org/cmake/help/latest/variable/CMAKE_INSTALL_PREFIX.html ; https://cmake.org/cmake/help/latest/manual/cmake-policies.7.html ; https://cmake.org/cmake/help/latest/policy/CMP0000.html"
published: "CMake latest (4.5.1)"
accessed: 2026-12-11
reliability: A
subtopics: ["cmake --install", "install prefix", "install on Windows", "policies", "CMake 4.0 changes"]
---
## Overview
Closes gaps (d) and (e). Pages read through WebFetch extraction. Local probes with CMake 4.4.4 marked PROBE.

## Key concepts
- **cmake --install `<dir>`** — options: `--config <cfg>` (multi-config generators: which configuration to install), `--component <c>` (since 4.4 several components allowed: `--component A B` or repeated), `--prefix <p>` (temporarily replaces CMAKE_INSTALL_PREFIX), `--strip`, `--default-directory-permissions`, `-v/--verbose`, `-j/--parallel <n>` (3.31; only if global property INSTALL_PARALLEL is on; env CMAKE_INSTALL_PARALLEL_LEVEL gives the default). The page gives no defaults for these and does not mention DESTDIR (that is in S022).
- **--prefix caveat** — with GNUInstallDirs some paths (special-cased prefixes) still derive from the configure-time prefix; results persist even when `--prefix` is used at install time.
- **Default prefix** — docs: Windows `c:/Program Files/${PROJECT_NAME}`, UNIX `/usr/local`. Since 3.29 the environment variable CMAKE_INSTALL_PREFIX provides the default. `CMAKE_INSTALL_PREFIX_INITIALIZED_TO_DEFAULT` lets a project set its own default. `CMAKE_FIND_NO_INSTALL_PREFIX` (before first project()) stops find_package searching the prefix.
- **PROBE (4.4.4, Ninja, x86-hosted cl on PATH)** — `CMAKE_INSTALL_PREFIX` came out as `C:/Program Files (x86)/<project>`, not `c:/Program Files/<project>`. The prefix follows the process's ProgramFiles environment (x86 vs x64 environment), so the doc value is the usual 64-bit case. Teach: always pass `--prefix` or `--install-prefix`.
- **Policies CMP0000-CMP0065 removed in 4.0** — cmake-policies lists all 66 under "Unsupported Policies", each "Removed by CMake 4.0": calls to cmake_minimum_required/cmake_policy must set them NEW; OLD behavior is gone. Removal schedule: 6+ years after introduction and in a higher major version, not setting NEW may be an error. CMP0000 (introduced 2.6.0, "a minimum required CMake version must be specified") page says OLD behavior was removed in 4.0. The CMake 4.0 new policies are CMP0181-CMP0185, none in that range.
- **PROBE** — a CMakeLists with no cmake_minimum_required still configures in 4.4.4, giving only an author warning "cmake_minimum_required() should be called prior to this top-level project() call" (so CMP0000's hard error is not what happens; the warning is the current behavior). Resolves the S006 "to-verify" note: the range removal is confirmed by the policies page.
- **Debug default is not a policy/version matter** — see S025: it comes from the platform module for MSVC.

## Definitions
| Term | Definition |
|---|---|
| Unsupported policy | Policy whose OLD behavior was removed; always NEW |
| Install prefix | Root directory prepended to relative install DESTINATIONs |

## Worked examples
`cmake --install build --config Release --prefix C:/dist` (multi-config), `cmake --install build --prefix out --component Runtime`. For single-config generators `--config` is ignored by the docs' wording (only described for multi-config).

## Common misconceptions / pitfalls
- Believing 4.0 removed `cmake_minimum_required` need: it is still expected (warning), and versions below 3.5 are an error (S006, S025).
- Installing a Release build from a multi-config tree without `--config` (installs the default, Debug-like config).
- Expecting the Windows prefix to be exactly `C:/Program Files/...` regardless of environment.

## Notable quotes
none.

## Conflicts with other sources
- S022 said the Windows default prefix was `C:/Program Files (x86)/<project>` (unsourced); docs say `c:/Program Files/<project>`; probe on an x86 environment gave `(x86)`. Both explained by the environment.
- S006/S026 describe 4.0 as removing compatibility below 3.5; the policies page additionally states all CMP0000-CMP0065 are unsupported. Consistent; S026's "3.4 fails" is the practical effect.
- Correction to apply: S006 line "to-verify" is now verified.

## Usefulness for teaching
Install day and migration-to-4.x note. Gap: `--config` default behavior when omitted not documented; behavior not probed (no install rules built).
