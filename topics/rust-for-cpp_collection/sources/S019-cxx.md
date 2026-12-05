---
id: S019
title: "CXX - safe interop between Rust and C++ (cxx.rs guide + README)"
authors: "David Tolnay (dtolnay/cxx) and contributors"
type: docs
location: "https://cxx.rs/ (intro), https://cxx.rs/bindings.html (builtin bindings), https://cxx.rs/context.html (other interop tools); README https://github.com/dtolnay/cxx"
published: "crate cxx 1.0.205 (GitHub release 2026-10-11)"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D17 C++ interop (cxx), overview only"]
---
## Overview
CXX is the standard library for **safe** Rust <-> C++ calls. The boundary is declared once, in a
`#[cxx::bridge]` module, and code generators emit both the Rust and C++ glue plus static assertions that
both sides agree. The course covers it as an overview only: it needs crates and a C++ build via
`cxx-build` in `build.rs`, so it can only be an evidence lab, not a Run-button program. S002 shows how
Chromium and Android use it.

## Key concepts
- **Bridge module**: `extern "Rust" { ... }` lists Rust items exposed to C++; `unsafe extern "C++" {
  include!("..."); ... }` lists C++ items callable from Rust. **Shared structs** have fields visible to
  both languages; **opaque types** hide their fields from the other side (handled by reference or smart
  pointer).
- **Zero or negligible overhead**: no copying, serialization, allocation or runtime checks at the
  boundary. CXX targets the semantic overlap of the two languages.
- **Builtin bindings** (bindings.html): `String`<->`rust::String`, `&str`<->`rust::Str`,
  `&[T]`/`&mut [T]`<->`rust::Slice<const T>`/`rust::Slice<T>`, `CxxString`<->`std::string` (not by
  value), `Box<T>`<->`rust::Box<T>`, `UniquePtr<T>`<->`std::unique_ptr<T>`, `SharedPtr<T>`<->
  `std::shared_ptr<T>`, `[T; N]`<->`std::array<T, N>`, `Vec<T>`<->`rust::Vec<T>`, `CxxVector<T>`<->
  `std::vector<T>` (not by value), raw pointers (functions taking them must be `unsafe`), `fn(T)->U`<->
  `rust::Fn` (Rust->C++ only), and `Result<T>` <-> throw/catch (return type only). **Not yet:** `Option<T>`,
  `Arc<T>`, `HashMap`/`BTreeMap`, `std::map`/`std::unordered_map`.
- **Build**: `cxx` + `cxx-build` (build-dependency) for Cargo builds. Bazel/Buck are supported via an
  alternate code-generator path.
- **Other tools** (context.html): hand-written `extern "C"` shims for small stable APIs; **bindgen**
  (C++ -> Rust, best-effort C++ support, best when the code is "effectively C"); **cbindgen** (Rust ->
  C/C++ header from an `extern "C"` Rust API); **autocxx** (generates `cxx::bridge` from C++ headers -
  promising but not ready for broad use, per the page).

## Definitions
| Term | Definition |
|---|---|
| `#[cxx::bridge]` | Module that declares the complete Rust-C++ boundary |
| opaque type | A type passed across the bridge whose fields the other language can't see |

## Worked examples
- The blobstore client demo (Rust calls a C++ client that uploads chunks) - describe, don't reproduce.

## Common misconceptions / pitfalls
- "CXX handles any C++ API": templates and arbitrary STL types aren't supported. Draft the bridge first
  to see if the interface is simple enough (S002 Chromium advice).
- Passing C++ objects **by value** into Rust: not allowed for `CxxString`/`CxxVector`, because Rust moves
  are memcpy (S002).

## Notable quotes (≤ 2, attributed, with page/section)
- "If the code you are binding is already _effectively C_, the above has you covered." (context.html, on bindgen/cbindgen)

## Conflicts with other sources
- none (consistent with S002's limitations list, e.g. no `Option`).

## Usefulness for teaching
D17 overview: a mapping table (unique_ptr <-> UniquePtr, std::string <-> CxxString) and "which tool
when" MCQs. There's no runnable single-file code.
