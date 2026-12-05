---
id: S022
title: "Clippy documentation (lint groups) + Book Appendix D 'Useful Development Tools'"
authors: "The Rust Project (rust-lang/rust-clippy; rust-lang/book)"
type: docs
location: "https://doc.rust-lang.org/clippy/ ; https://doc.rust-lang.org/book/appendix-04-useful-development-tools.html (raw source fetched 2026-12-04)"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-clippy has LICENSE-MIT and LICENSE-APACHE; Book likewise)."
subtopics: ["D01 cargo fmt / clippy / fix", "D14 Lints and code quality"]
---
## Overview
Clippy is the official linter ("a collection of lints to catch common mistakes and improve your Rust
code"; the page says over 800 lints). Book Appendix D introduces the standard tool trio: `cargo fmt`
(rustfmt), `cargo fix` (rustfix, also used for edition migration) and `cargo clippy`, plus rust-analyzer
for IDEs. In the C++ mapping this is clang-format + clang-tidy, but built in.

## Key concepts
- **Lint groups and default levels**: `clippy::correctness` **deny** (outright wrong code);
  `suspicious`, `style`, `complexity`, `perf` **warn**; `clippy::all` = those groups; `pedantic`,
  `restriction`, `nursery`, `cargo` **allow** (opt-in). Don't enable `restriction` wholesale; pick lints
  individually.
- **Configuring**: lint levels via attributes (`#[allow(clippy::...)]`, `#[deny(...)]`) or the Cargo
  `[lints.clippy]` table (Cargo `[lints]` is stable since 1.74, S012/S021). `cargo clippy --fix` applies
  machine-applicable suggestions. These configuration details come from general Clippy usage, *not* the
  fetched page (marked UNVERIFIED there); `[lints]` itself is verified via S021.
- S001 testing/lints.md demo: `#[deny(clippy::cast_possible_truncation)]` on a lossy `as u16`.

## Definitions
| Term | Definition |
|---|---|
| lint group | A named set of lints sharing a default level |

## Worked examples
- The S001 truncation-cast demo (rewrite our own): `x as u16` flagged by a pedantic/restriction lint.

## Common misconceptions / pitfalls
- Using `#![deny(warnings)]` in libraries (listed as an anti-pattern in S024).

## Notable quotes (≤ 2, attributed, with page/section)
- "Clippy is a collection of lints to catch common mistakes and improve your Rust code." (Clippy docs intro)

## Conflicts with other sources
- none.

## Usefulness for teaching
D01 (tool commands), D14 (lint levels, CI-style settings). Clippy output can't be produced by the Run
button, so questions use pasted output or concepts.
