---
id: S013
title: "Rustlings - small exercises to get you used to reading and writing Rust code"
authors: "The Rust Project (rust-lang/rustlings) and contributors"
type: docs
location: "https://rustlings.rust-lang.org/ (home, usage page source website/content/usage/index.md) ; https://github.com/rust-lang/rustlings (exercises/ folder list, Cargo.toml, latest release)"
published: "v6.5.0 (released 2025-08-21); Cargo.toml: edition 2024, rust-version 1.88"
accessed: 2026-12-04
reliability: A
license: "MIT (repo LICENSE)."
subtopics: ["Exercise style for all days", "D13 Tests", "D14 Clippy"]
---
## Overview
The official "fix the broken program" exercise set, recommended alongside the Book. The course uses its
**style** for our own questions. We don't copy its exercises; the proposal plans our own items in that style.

## Key concepts
- **Install/run**: `cargo install rustlings`, `rustlings init`, `cd rustlings`, then `rustlings` (watch
  mode). The CLI needs Rust 1.88+ (rust-version), and the exercises are edition 2024.
- **Mechanics** (usage page): most exercises contain an error that stops them compiling, and you fix it.
  Some also have tests that must pass. You find the spots via `TODO` / `todo!()`. Watch mode re-runs the
  current exercise on every save, `h` shows a hint and `l` opens the exercise list. Each topic folder has a
  README pointing to reading material.
- **Topic order** (exercises/ folders): 00_intro, 01_variables, 02_functions, 03_if, 04_primitive_types,
  05_vecs, 06_move_semantics, 07_structs, 08_enums, 09_strings, 10_modules, 11_hashmaps, 12_options,
  13_error_handling, 14_generics, 15_traits, 16_lifetimes, 17_tests, 18_iterators, 19_smart_pointers,
  20_threads, 21_macros, 22_clippy, 23_conversions, 24_async (skip), plus quizzes.

## Definitions
| Term | Definition |
|---|---|
| watch mode | Rustlings' loop that recompiles/re-tests the current exercise on file change |

## Worked examples
- Format to imitate: one tiny program, one compile error or failing test, one hint. It maps directly to
  our "Does this compile? If not, why?" and code-fix question types.

## Common misconceptions / pitfalls
- Rustlings is beginner-paced and doesn't map to C++. Use it as homework and style guide only.

## Notable quotes (≤ 2, attributed, with page/section)
- "Most exercises contain an error that keeps them from compiling, and it's up to you to fix it!" (usage page)

## Conflicts with other sources
- none.

## Usefulness for teaching
Question style and optional homework (it can be suggested as an extra evidence lab, since it needs Cargo).
Covers every day except D16-D17.
