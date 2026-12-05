---
id: S008
title: "Rust By Example"
authors: "The Rust Project contributors (rust-lang/rust-by-example)"
type: docs
location: "https://doc.rust-lang.org/rust-by-example/ ; source https://github.com/rust-lang/rust-by-example (src/SUMMARY.md, scope/raii.md, std_misc/ffi.md fetched 2026-12-04)"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D02 Basics", "D03 Strings, conversion", "D04 RAII/Drop", "D05 Borrowing", "D06 Lifetimes", "D09 Traits", "D10 Generics, impl Trait/dyn, closures", "D11 Error handling", "D12 Macros, modules", "D13 Testing incl. doc tests", "D15 Threads/channels", "D16 Unsafe", "D17 FFI"]
---
## Overview
A collection of minimal, runnable examples with little prose. Use it as a syntax reference and a source of
small "predict the output" programs. It isn't C++-framed.

## Structure (top-level, exact)
1 Hello World; 2 Primitives; 3 Custom Types; 4 Variable Bindings; 5 Types; 6 Conversion; 7 Expressions;
8 Flow of Control; 9 Functions (methods, closures, higher-order); 10 Modules; 11 Crates; 12 Cargo;
13 Attributes; 14 Generics; **15 Scoping rules** (RAII, ownership and moves, borrowing, lifetimes);
**16 Traits** (`dyn`, `Drop`, iterators, `impl Trait`, `Clone`, supertraits, disambiguation);
**17 `macro_rules!`**; **18 Error handling** (`?` on Option/Result, boxing errors, iterating over
Results); 19 Std library types (`Box`, `Result`, `Rc`, `Arc`...); **20 Std misc** (threads, channels,
path, file I/O, program arguments, **FFI**); **21 Testing** (unit, documentation, integration,
dev-dependencies); 22 Unsafe operations (inline assembly); 23 Compatibility; 24 Meta (docs, benchmarking).

## Key concepts
- **RAII** (scope/raii.md): variables own resources and free them when they go out of scope. The page
  checks for leaks with valgrind, and its Destructor section introduces `Drop`.
- **Doc tests** (testing/doc_testing.md): code in `///` comments is compiled and run by `cargo test`.
- **FFI** (std_misc/ffi.md): an `extern` block with `#[link(name = "...")]` (msvcrt on Windows, libm on
  Unix), plus safe wrapper functions around the unsafe calls.

## Worked examples
- Short programs per feature; good seeds for predict-the-output questions (write new ones, don't copy).

## Common misconceptions / pitfalls
- (none specific)

## Notable quotes (≤ 2, attributed, with page/section)
- (none used)

## Conflicts with other sources
- **Edition**: the FFI page writes `extern { ... }` without `unsafe`. That's a compile error in edition
  2024, which requires `unsafe extern` (S011). Use S005/S016 syntax. See index Conflicts #2.

## Usefulness for teaching
A quick syntax source and corroboration for most days. Its FFI page is out of date for edition 2024.
