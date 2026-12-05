---
id: S007
title: "C++ to Rust Phrasebook"
authors: "Cognitive Engineering Lab, Brown University ('hand-written by expert C++ and Rust programmers'; individuals not named on the site)"
type: book
location: "https://cel.cs.brown.edu/crp/ ; source https://github.com/cognitive-engineering-lab/crp (cloned 2026-12-04, src/SUMMARY.md and idiom chapters)"
published: "2025 (LICENSE-MIT 'Copyright (c) 2025 Cognitive Engineering Lab'); some chapters state results 'based on rustc 1.87 using the 2024 language edition'"
accessed: 2026-12-04
reliability: B
license: "MIT OR Apache-2.0 (repo LICENSE-MIT, LICENSE-APACHE). Logos used under the Standard C++ Foundation and Rust Foundation terms (notices.md). The site includes a telemetry folder in the repo (reader feedback/analytics) - irrelevant to reuse."
subtopics: ["D03 Copy/move constructors", "D04 Destructors, rule of 3/5/0", "D09 Constructors, encapsulation, conversions, overloading, RTTI", "D10 Concepts/static dispatch, templates, specialization, CRTP, closures", "D11 Null, variant/tagged unions, exceptions", "D12 Iterators/ranges, headers", "D13 Tests", "D14 Build systems, documentation, libraries", "D17 FFI", "D18 Patterns (PIMPL, visitor, adapter)"]
---
## Overview
The phrasebook is organized **by C++ idiom**. Each chapter shows a C++ snippet next to its idiomatic Rust
equivalent, which makes it the closest fit to the course's "map every concept to C/C++" guideline. It isn't
listed in the user's outline. It was found through the Brown lab page while checking S006, and it's
added here because it fills the C++-idiom gap. Reliability is B: expert-written but not an official reference.

## Structure (src/SUMMARY.md, exact)
**Idioms:** Constructors (default; copy and move constructors; rule of three/five/zero); Destructors and
resource cleanup; Data modeling (abstract classes/interfaces/dynamic dispatch; concepts/interfaces/static
dispatch; enums; tagged unions and `std::variant`; inheritance and implementation reuse; template
classes/functions/methods; template specialization); Null (`nullptr`) (sentinel values; moved members;
zero-length arrays); Encapsulation (header files; anonymous namespaces and `static`; private members and
friends; private constructors; setters/getters); Exceptions and error handling (expected errors; errors
indicating bugs); Type equivalents; Type promotions and conversions; User-defined conversions;
Overloading; RTTI and `dynamic_cast`; Iterators and ranges; Lambdas, closures, function objects; Object
identity; Out parameters (multiple return values; optional return values; pre-allocated buffers); Rust
and C++ interoperability (FFI); NRVO and RVO; Placement new. **Patterns:** Adapter; Visitor and double
dispatch; CRTP; PIMPL. **Ecosystem:** Libraries; Tests; Documentation (e.g. Doxygen); Build systems
(e.g. CMake). (Concurrency is commented out of the summary - not covered.)

## Key concepts
- **Constructors**: a C++ constructor maps to an associated function, conventionally `new()`. Member
  initializer lists map to struct literal syntax, and there's no separate construction phase. Overloaded
  constructors become several named functions (`with_...`). Fallible constructors return `Result`/`Option`
  instead of throwing.
- **Copy/move constructors**: rarely hand-written in either language (rule of zero in C++, derived
  `Clone`/`Copy` in Rust). Moves are always bitwise in Rust, so there's nothing to customize.
- **Rule of three -> Rust**: a custom `Clone` or `Drop` usually implies needing both (the type manages
  a resource). The rule of five doesn't apply because of Rust's move semantics.
- **Destructors**: `Drop` plays the destructor role. `Drop::drop` can't be called directly, and "drop
  glue" drops the fields automatically. Local variables are dropped in reverse declaration order, as in
  C++. C++ also runs destructors of moved-from objects; Rust doesn't.
- **Moved members / null**: a member that may be "moved out, nothing left" must be `Option<Box<T>>` in
  Rust (in C++, just a possibly-null `unique_ptr`). Take ownership out of `&mut` with `Option::take`,
  `mem::swap` or `mem::replace`.
- **Tagged unions**: C-style `tag + union` and `std::variant` map to data-carrying `enum` + `match`.
- **NRVO/RVO**: Rust doesn't *guarantee* RVO (C++17 guarantees it for prvalues), but rustc applies it
  reliably in the measured cases (rustc 1.87, edition 2024, opt-level 2). Neither language guarantees NRVO.
- **FFI chapter**: points to the Rustonomicon FFI chapter (S016), `-sys` + safe wrapper crate pairs (e.g.
  `libgit2-sys` / `git2`) and bindgen (S020).

## Definitions
| Term | Definition |
|---|---|
| drop glue | Compiler-generated code that drops a value's fields after its `Drop::drop` |
| associated function | A function in an `impl` block with no `self` (used as a constructor) |

## Worked examples
- Side-by-side C++/Rust pairs in every chapter. Strong models for "translate this C++ snippet" questions;
  write our own pairs in the same style.

## Common misconceptions / pitfalls
- Writing a "move constructor" in Rust (impossible and unnecessary).
- Assuming RVO is guaranteed in Rust because it is in C++17.
- Using `Option<T>` for a pointer that is never null (use `Box<T>`/`&T`).

## Notable quotes (≤ 2, attributed, with page/section)
- "Unlike C++, Rust does not guarantee return value optimization (RVO)." (idioms/rvo.md)

## Conflicts with other sources
- Drop order: the phrasebook says local-variable drop order is like C++'s (reverse declaration order),
  and S010 confirms that for **variables**. But S010 also says struct **fields** are dropped in
  *declaration* order. C++ destroys members in reverse declaration order (C++ side not fetched in this
  collection, UNVERIFIED; see RR-001). This is a nuance, not a contradiction.

## Usefulness for teaching
The best source for mapping questions (D03, D04, D09-D12) and for the D18 patterns (PIMPL, visitor,
CRTP). It doesn't cover concurrency.
