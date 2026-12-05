---
id: S020
title: "The bindgen User Guide"
authors: "The Rust Project (rust-lang/rust-bindgen) and contributors"
type: docs
location: "https://rust-lang.github.io/rust-bindgen/ (intro), /requirements.html, /cpp.html"
published: "living"
accessed: 2026-12-04
reliability: A
license: "BSD-3-Clause (rust-lang/rust-bindgen LICENSE)."
subtopics: ["D17 Generating Rust bindings from C/C++ headers (overview)"]
---
## Overview
`bindgen` generates Rust FFI declarations (`#[repr(C)]` types, `extern "C"` blocks) from C headers, with
partial C++ support. It runs either as a **library in `build.rs`** (the usual way) or as a **CLI**. The
course covers it as an overview and an optional evidence lab, because it needs libclang and Cargo.

## Key concepts
- **Requirements**: Clang **9.0+** (libclang). On Windows: `winget install LLVM.LLVM` (or the LLVM
  installer) and set `LIBCLANG_PATH` to LLVM's `bin` directory. The MSVC toolchain isn't discussed on the page.
- **Customization**: allowlist/blocklist items, treat types as opaque blobs, replace types, choose
  derives (Copy, Clone, Debug, Default), `#[must_use]`, field visibility, unions, bitfields, flexible
  array members.
- **C++ support** (cpp.html): it handles methods, overloading, most inheritance, and templates *without*
  specialization (field access). It does **not** handle inline functions, template functions or methods of
  template classes (it can't monomorphize), partial or full specialization and SFINAE, cross-language
  inheritance, automatic copy/move constructor or destructor calls (constructors and destructors are bound
  but must be called manually), or non-trivial types passed by hidden pointer. An exception escaping
  through a bindgen interface is **UB**. `std::*` is generally unsupported, so mark it opaque and allowlist.
- Common layering: a `-sys` crate holds raw bindgen output, and a separate safe wrapper crate sits on top
  (S007's `libgit2-sys`/`git2` example).

## Definitions
| Term | Definition |
|---|---|
| allowlist | Generate bindings only for the named functions/types (and their dependencies) |
| opaque type | Bound as an array of bytes of the right size/alignment; fields not exposed |

## Worked examples
- Intro example: a C header with a struct + function becomes a `#[repr(C)]` struct and an `extern "C"`
  declaration (describe; regenerate ourselves for any lab).

## Common misconceptions / pitfalls
- "bindgen makes C++ safe" - output is raw and `unsafe`; a safe wrapper is your job.
- Letting C++ exceptions unwind into Rust through generated bindings (UB).

## Notable quotes (≤ 2, attributed, with page/section)
- (constructors/destructors) are "not implicitly or automatically invoked" (cpp.html)

## Conflicts with other sources
- Generated `extern` blocks must be valid for edition 2024. Recent bindgen versions are expected to emit
  `unsafe extern "C"` - UNVERIFIED (not checked on the fetched pages); check in the lab.

## Usefulness for teaching
D17: the "which tool" decision (bindgen vs cbindgen vs cxx) and the limitations list. It's an optional
lab on Windows (needs LLVM).
