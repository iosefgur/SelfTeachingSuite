---
id: S005
title: "The Rust Programming Language (\"the Book\")"
authors: "Steve Klabnik, Carol Nichols, Chris Krycho, with contributions from the Rust Community"
type: book
location: "https://doc.rust-lang.org/book/ (source https://github.com/rust-lang/book, src/SUMMARY.md and chapters fetched 2026-12-04)"
published: "living; this version 'assumes you're using Rust 1.98.0 (released 2026-08-20) or later with edition = \"2024\"' (front matter)"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE; GitHub: 'Apache-2.0, MIT licenses found'). Printed edition sold by No Starch Press."
subtopics: ["D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08", "D09", "D10", "D11", "D12", "D13", "D14", "D15", "D16", "D17"]
---
## Overview
The official introductory book; the course's main source for exact explanations. It's written for
programmers in general, not specifically for C++ programmers. It mentions C++ only occasionally, for example
RAII in ch. 4 and Stroustrup's zero-overhead principle in ch. 13.4. It assumes **edition 2024**, which
matches the course toolchain. The chapter numbers changed after the async chapter was added. Unsafe Rust is now
**ch. 20.1**, not 19.1 as some older links say (see S001).

## Structure (src/SUMMARY.md, chapter numbers exact)
1 Getting Started (incl. Hello, Cargo!); 2 Guessing Game; 3 Common Concepts (variables & mutability, data
types, functions, control flow); **4 Understanding Ownership** (what is ownership, references and
borrowing, slices); 5 Structs (methods); **6 Enums and Pattern Matching** (match; "Concise Control Flow
with `if let` and `let...else`"); 7 Packages, Crates, Modules; 8 Collections (Vec, String, HashMap);
**9 Error Handling** (panic!, Result, to panic or not); **10 Generics, Traits, Lifetimes**; **11 Writing
Automated Tests** (writing, running, organization); 12 I/O project (CLI); **13 Iterators and Closures**
(incl. 13.4 performance); **14 More about Cargo** (release profiles, crates.io, workspaces, cargo
install); **15 Smart Pointers** (Box, Deref, Drop, Rc, RefCell, reference cycles); **16 Fearless
Concurrency** (threads, message passing, shared state, Send/Sync); 17 Async (out of scope); 18 OOP
features (trait objects, OO design patterns); 19 Patterns and Matching; **20 Advanced Features** (20.1
Unsafe Rust, 20.2 advanced traits, 20.3 advanced types, 20.4 advanced fns/closures, 20.5 Macros);
21 Final project: multithreaded web server; Appendices incl. E Editions.

## Key concepts
- **Ownership rules** (4.1): each value has an owner; one owner at a time; value dropped when owner goes
  out of scope. A note maps this to C++ **RAII**.
- **Orphan rule / coherence** (10.2): you can't implement an external trait on an external type
  (e.g. `Display` for `Vec<T>` in your crate); it prevents two crates providing conflicting impls.
- **`?` operator** (9.2): error values pass through `From::from`, converting to the function's error type.
- **Closures** (13.1): `FnOnce` (all closures; ones that move captured values out are only this),
  `FnMut` (mutate captures), `Fn` (neither) - additive.
- **Zero-cost** (13.4): iterators compile to roughly the same code as hand-written loops; quotes
  Stroustrup's zero-overhead principle.
- **Trait objects** (18.2): dynamic dispatch has a runtime lookup cost and blocks inlining; static
  dispatch via generics is monomorphized.
- **Unsafe Rust** (20.1): five superpowers (deref raw pointer; call unsafe fn/method; access/modify
  mutable static; implement unsafe trait; access union fields); unsafe does **not** turn off the borrow
  checker; raw pointers created with `&raw const` / `&raw mut` (creating is safe, dereferencing unsafe);
  safe abstraction `split_at_mut` via `slice::from_raw_parts_mut`; **`unsafe extern "C" { ... }`**
  blocks whose items may be marked `safe fn`; **`#[unsafe(no_mangle)]`** on exported `pub extern "C" fn`;
  references to `static mut` are denied by a lint (use `&raw const`); `unsafe impl Send/Sync`; Miri
  (nightly: `rustup +nightly component add miri`, `cargo +nightly miri test`) only finds UB on executed paths.
- **Tests** (11.3): unit tests in `#[cfg(test)] mod tests` can test private fns; integration tests in
  `tests/` (each file a crate; shared code in `tests/common/mod.rs`); binary crates should keep logic in
  `src/lib.rs`; `cargo test` runs unit, integration, then doc tests. 11.1 covers `#[should_panic]`.

## Definitions
| Term | Definition |
|---|---|
| orphan rule | An impl needs the trait or the type to be local to the crate |
| `&raw const` / `&raw mut` | Raw borrow operators that create a raw pointer without an intermediate reference (Rust 1.82, S012) |

## Worked examples
- Listing 20-4..20-6 `split_at_mut`: the canonical "borrow checker can't prove it; wrap unsafe safely" example.
- 15.6 reference cycles with `Rc`/`RefCell` and fixing them with `Weak` (tree with parent pointers).
- 16.3 `Arc<Mutex<i32>>` counter across 10 threads.

## Common misconceptions / pitfalls
- "`unsafe` disables the borrow checker" (20.1 says no).
- "`Rc::clone` deep-copies" (15.4 convention `Rc::clone(&a)`).

## Notable quotes (≤ 2, attributed, with page/section)
- "Iterators are one of Rust’s _zero-cost abstractions_, by which we mean that using the abstraction imposes no additional runtime overhead." (ch. 13.4)

## Conflicts with other sources
- None in substance. Chapter numbering differs from older links (S001).

## Usefulness for teaching
Primary reference for every day except the capstone. Not C++-framed, so pair it with S003/S004/S007.
Chapter 17 (async) is skipped.
