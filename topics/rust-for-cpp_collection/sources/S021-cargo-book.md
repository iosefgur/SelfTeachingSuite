---
id: S021
title: "The Cargo Book - Profiles; Features; Workspaces; Cargo.toml vs Cargo.lock"
authors: "The Cargo Team (rust-lang/cargo)"
type: docs
location: "https://doc.rust-lang.org/cargo/reference/profiles.html ; https://doc.rust-lang.org/cargo/reference/features.html ; https://doc.rust-lang.org/cargo/reference/workspaces.html ; https://doc.rust-lang.org/cargo/guide/cargo-toml-vs-cargo-lock.html"
published: "living (current with Cargo 1.100)"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/cargo has LICENSE-MIT, LICENSE-APACHE)."
subtopics: ["D01 Cargo.toml, Cargo.lock, cargo commands", "D02 overflow-checks", "D14 Profiles, features, workspaces, lints, crates.io", "D11 panic=abort/unwind"]
---
## Overview
The official reference for the build tool that replaces CMake + Make/Ninja + vcpkg/Conan in the course's
mapping. Four pages were read; they cover D14 and D01's "what is Cargo.toml" fully.

## Key concepts
- **Cargo.toml vs Cargo.lock**: the manifest states version *requirements*; the lock file records exact
  resolved versions/sources and isn't hand-edited. Current guidance: "when in doubt" commit `Cargo.lock`
  and also test latest deps in CI. `cargo update [-p name]` refreshes it.
- **Profiles** (defaults): `dev`: opt-level 0, debug info, debug-assertions **on**, **overflow-checks
  on**, incremental, 256 codegen units. `release`: opt-level 3, no debug info, debug-assertions **off**,
  **overflow-checks off**, 16 codegen units. `lto = false` and `panic = "unwind"` in both. `panic =
  "abort"` terminates the process on panic (tests, build scripts and proc macros ignore it). Profiles are
  only read from the workspace root. Per-package overrides (`[profile.dev.package.foo]`) and custom
  profiles (`inherits = "release"`) are possible.
- **Features**: `[features]` with `default = [...]`; `#[cfg(feature = "x")]` in code; optional
  dependencies create implicit features; `dep:name` (Rust 1.60+) hides that; `pkg?/feat` syntax. **Feature
  unification**: a crate is built once with the union of all requested features, so features must be
  **additive** (prefer a `std` feature over a `no_std` one; guard mutually exclusive features with
  `compile_error!`). CLI: `--features`, `--all-features`, `--no-default-features`. Resolver 2 stops
  dev/build/platform-specific dependency features leaking into normal builds. Edition 2024 implies resolver 3 (S011).
- **Workspaces**: several packages share one `Cargo.lock` and one `target/`. `[profile]`, `[patch]` and
  `[replace]` are read only from the root. A root package or a virtual manifest (virtual needs an
  explicit `resolver`). `members` globs (`crates/*`), `exclude`, `default-members`, `-p`/`--workspace`.
  Inheritance: `[workspace.package]` (1.64+), `[workspace.dependencies]` (`dep.workspace = true`; features
  additive; can't be `optional`), `[workspace.lints]` + `[lints] workspace = true` (1.74+, e.g. `unsafe_code = "forbid"`).

## Definitions
| Term | Definition |
|---|---|
| profile | Named set of compiler settings (`dev`, `release`, `test`, `bench`, custom) |
| feature unification | Cargo enables the union of requested features of a shared dependency |
| virtual manifest | A root `Cargo.toml` with `[workspace]` but no `[package]` |

## Worked examples
- `[profile.release] overflow-checks = true` to keep overflow panics in release builds (D02 tie-in).
- A workspace with `[workspace.lints.rust] unsafe_code = "forbid"` (D14/D16 tie-in).

## Common misconceptions / pitfalls
- "Release builds check overflow" - not by default.
- Subtractive features (`no_std`-style) break under unification.
- Setting `[profile]` in a member crate (ignored).

## Notable quotes (≤ 2, attributed, with page/section)
- "When overflow-checks are enabled, a panic will occur on overflow." (Profiles, overflow-checks)

## Conflicts with other sources
- none. It supplies the mechanism behind Conflicts #1 (overflow).

## Usefulness for teaching
D14 core (with S005 ch. 14 and S022), D01 basics, and D02's overflow answer key. Cargo-based labs are
evidence labs (the Run button is single-file `rustc` only).
