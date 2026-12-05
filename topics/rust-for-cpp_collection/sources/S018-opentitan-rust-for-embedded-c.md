---
id: S018
title: "Rust for Embedded C Programmers (OpenTitan documentation, doc/rust_for_c_devs.md)"
authors: "OpenTitan project / lowRISC contributors (original author not named in the document; file history from 2023 shows maintenance commits only)"
type: docs
location: "https://opentitan.org/book/doc/rust_for_c_devs.html ; source https://github.com/lowRISC/opentitan/blob/master/doc/rust_for_c_devs.md (downloaded 2026-12-04; last commit 2024-08-08)"
published: "unknown original date; content dated (rustup example 'nightly-2020-03-22', links to the Rust 1.8 book)"
accessed: 2026-12-04
reliability: B
license: "Apache-2.0 (OpenTitan repository LICENSE). The document itself has no separate licence notice."
subtopics: ["D02 Integers, casts, no promotion, overflow", "D03 Slices, string literals", "D04 Ownership, destructors/RAII", "D05 References", "D09 Structs, methods, traits", "D11 Enums/unions, pattern matching, Option/Result", "D12 Modules, macros, iterators", "D16 Unsafe, volatile", "D17 Talking to C, repr(C)"]
---
## Overview
A long (≈120 KB) single-page introduction aimed at engineers with "deep exposure to embedded systems C,
and little to no experience with C++". It's organized as Part I "Rewriting your C in Rust" (types,
items, expressions, talking to C, volatile, inline asm, bit casting, linker attributes) and Part II
"Rust-Specific Features" (ownership, references & lifetimes, methods, slices, destructors/RAII, pattern
matching, traits, generics, smart pointers, closures, Option/Result, iterators, modules, interior
mutability, unsafe), with "language-lawyer" footnotes. It's the C-side counterpart to the C++-oriented
S003/S007. The embedded parts are out of scope, but most of the document is general.

## Key concepts
- **Integers**: exact-size types only (`i8..i128`, `u8..u128`); `isize`/`usize` ~ `intptr_t`/`uintptr_t`;
  no integer promotion; no implicit conversion between integer types (even signed/unsigned); `as` is the
  cast; literals with suffixes and `_` separators; unconstrained literals default to `i32`.
- **Structs** aren't laid out like C unless `#[repr(C)]`; `packed`/`align(N)` cover other C layouts.
- **Enums** are real types with namespaced variants; discriminant layout is unspecified unless `#[repr(C)]`
  or an integer repr. Data-carrying enums replace tag + union.
- **Pointers vs references**: raw `*const T`/`*mut T` are C pointers (deref needs `unsafe`); references
  are always valid and non-null, checked by the borrow checker.
- **Ownership**: moves by default; a moved-from variable is unusable, which rules out double free and
  use after free in safe Rust. `Copy` types are copied.
- **Talking to C**: an `extern` block forward-declares C symbols for the linker; `extern {}` defaults
  to `"C"`. Exported Rust functions need `#[no_mangle]` to keep their names. Function-pointer types carry
  `unsafe`/`extern` (`unsafe extern "C" fn() -> u32`).
- **Volatile**: `read_volatile`/`write_volatile` on raw pointers for MMIO.
- **Slices** are fat pointers (pointer + length) with bounds-checked indexing.

## Definitions
| Term | Definition |
|---|---|
| discriminant | The integer value that identifies an enum variant |
| fat pointer | Pointer plus length (slice) or vtable (trait object) |

## Worked examples
- C struct/enum/union declarations rewritten in Rust with `repr(C)`; good for D17 layout questions (rewrite).

## Common misconceptions / pitfalls
- Assuming integer promotion or implicit widening (Rust refuses to compile).
- Assuming default struct layout equals C's.

## Notable quotes (≤ 2, attributed, with page/section)
- "Use-after-free errors (and double-free errors) are impossible in Safe Rust." (Part II, Ownership)

## Conflicts with other sources
- **Overflow**: calls overflow "implementation-defined: must either crash the program or wrap" (its
  footnote: rustc panics in debug, wraps in release). That's compatible with, but less precise than, S010
  (debug *must* panic; other builds may panic or wrap; never UB) and S021 (profile `overflow-checks`). It
  conflicts in wording with S001 ("defined"). Index Conflicts #1.
- **`as` "behaves exactly the same way as in C"**: not quite. Float-to-int `as` saturates in Rust (S010).
- **Edition**: `extern "C" {}` / `extern {}` without `unsafe` and `#[no_mangle]` are errors in edition 2024
  (S011). Index Conflicts #2.

## Usefulness for teaching
Good C-side mapping for D02-D05, D11, D17. It's dated, so cross-check syntax with S005/S011.
