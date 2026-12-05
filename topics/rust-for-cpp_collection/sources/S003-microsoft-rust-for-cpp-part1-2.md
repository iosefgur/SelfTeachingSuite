---
id: S003
title: "Rust for C/C++ Programmers (Rust Bootstrap Course for C/C++ Programmers), Parts I-II (ch. 1-16)"
authors: "Microsoft ('Rust Training Team', book.toml); repo microsoft/RustTraining"
type: docs
location: "https://microsoft.github.io/RustTraining/c-cpp-book/ ; source https://github.com/microsoft/RustTraining (cloned 2026-12-04, commit 26145f0, 2026-10-24), folder c-cpp-book/src"
published: "2026 (repo commit 2026-10-24)"
accessed: 2026-12-04
reliability: B
license: "Dual: MIT License (LICENSE) and Creative Commons Attribution 4.0 International (LICENSE-DOCS), per the README banner 'This project is dual-licensed under the MIT License and CC-BY-4.0'. The README does not say which licence covers code vs prose; attribute Microsoft when adapting. Microsoft trademarks may not be used to imply sponsorship."
subtopics: ["D01 Cargo vs CMake", "D02 Basics", "D04 Ownership/Drop", "D05 Borrowing", "D06 Lifetimes & elision", "D07 Smart pointers", "D08 Interior mutability; arenas", "D09 Traits vs C++ interfaces/concepts", "D10 Generics, closures", "D11 Enums, errors", "D12 Iterators, modules", "D13 Testing", "D15 Concurrency", "D16 Unsafe", "D17 FFI", "D18 Case studies"]
---
## Overview
This is the Microsoft training the user's notes refer to. It's **found and verified**: repo
`microsoft/RustTraining`, rendered at `microsoft.github.io/RustTraining/c-cpp-book/`. It's one of seven books
(C/C++, C#, Python bridges; Async; Rust Patterns; Type-Driven Correctness; Engineering Practices). The
C/C++ book has three parts. This summary covers **Part I - Foundations (ch. 1-14)** and **Part II - Deep
Dives (ch. 15 no_std/embedded - out of scope; ch. 16 C++-to-Rust case studies)**. Part III is S004.
The README calls itself "training material, not an authoritative reference" and tells readers to verify
details against the official docs, so the reliability is B. Exercises are tiered 🟢 Starter, 🟡 Intermediate and 🔴 Challenge.

## Structure (SUMMARY.md)
1 Introduction and Motivation (+ Why C/C++ developers need Rust); 2 Getting Started (Cargo vs traditional
C build systems, dependency management, project structure, common commands); 3 Built-in Types;
4 Control Flow; 5 Data Structures; 6 Enums and Pattern Matching; 7 Ownership and Borrowing (+ Lifetimes
and Borrowing Deep Dive; + Smart Pointers and Interior Mutability); 8 Crates and Modules (+ Testing
Patterns); 9 Error Handling (+ best practices); 10 Traits (+ Generics); 11 From and Into Traits;
12 Closures (+ Iterator Power Tools); 13 Concurrency; 14 Unsafe Rust and FFI; 15 no_std (+ Embedded);
16 Case Studies: Real-World C++ to Rust (+ cases 3-5).

The self-study pacing table suggests ch. 1-4 in 1 day, 5-7 in 1-2 days, 8-9 in 1 day, 10-12 in 1-2
days and 13-14 in 1 day. Its checkpoints include "explain *why* `let s2 = s1` invalidates `s1`" and
"write a thread-safe counter with `Arc<Mutex<T>>`".

## Key concepts
- **ch2 Cargo vs C build systems**: comparison tables (CMake/Make + vcpkg/Conan vs Cargo + crates.io).
- **ch7 Ownership**: move, `Clone`, `Copy`, `Drop` sections, each framed against C/C++ pointer and
  ownership management; a "C Programmer Mental Model" box for the **three lifetime elision rules** with
  a "predict the elision" exercise; the `'static` lifetime.
- **ch7.2 Smart pointers**: `Box` (recursive types), `Cell` (Copy types) vs `RefCell` (runtime borrow
  checking) decision guide, `Rc` + `Weak` to break cycles, `Rc<RefCell<T>>`.
- **ch8.1 Testing patterns for C++ programmers**: test attributes beyond `#[test]`, builder helpers,
  mocking with traits, temp files, property-based testing (`proptest`), snapshot testing (`insta`),
  a C++ vs Rust testing comparison, integration tests in `tests/`.
- **ch10 Traits vs C++ concepts and interfaces**: traditional inheritance vs traits; trait bounds;
  operator overloading -> `std::ops` traits; associated types; `dyn` traits; "choosing between
  `impl Trait`, `dyn Trait`, and enums". ch10.1: type-state and builder patterns with generics.
- **ch13 Concurrency**: threads, `thread::scope` for borrowing from the environment, `RwLock`, mutex
  poisoning, atomics, `Condvar`, why `Send`/`Sync` prevent data races; exercise: multi-threaded word count.
- **ch14 Unsafe and FFI**: `CString`/`CStr`, a Rust static library called from C, a larger logger FFI
  example, "Ensuring correctness of unsafe code", **Miri vs Valgrind vs C++ sanitizers** table;
  exercise: writing a safe FFI wrapper.
- **ch16 Case studies** (real C++ -> Rust translation): (1) event class hierarchy -> enum dispatch
  (and why not `Vec<Box<dyn Trait>>`); (2) `shared_ptr` tree -> arena + index linkage; (3) raw pointer to
  framework -> lifetime-borrowing context; (4) god object -> composable state structs; (5) when trait
  objects ARE right; translation metrics and "hardest parts".

## Definitions
| Term | Definition |
|---|---|
| arena / index linkage | Store nodes in a `Vec` and link them by index instead of pointers (case study 2) |
| enum dispatch | Replace a closed class hierarchy with an enum + `match` (case study 1) |

## Worked examples
- Case studies 1-2 are the best C++-flavoured material for D08 (graphs via arenas) and D11 (enums vs
  inheritance); case 5 balances them for D10.
- Exercises per chapter (e.g. logger trait, word count, safe FFI wrapper) - adapt, don't copy.

## Common misconceptions / pitfalls
- Translating class hierarchies 1:1 into `Box<dyn Trait>` (case study 1).
- Reaching for `Rc<RefCell<T>>` where an arena/indices are simpler (case study 2).

## Notable quotes (≤ 2, attributed, with page/section)
- "Struggling with the borrow checker is part of learning — the compiler's error messages are your teacher" (ch00 Self-Study Guide)

## Conflicts with other sources
- **Edition**: ch14 FFI examples use `#[no_mangle]` and plain `extern "C"` (edition-2021 style). In edition
  2024 these are errors: `#[unsafe(no_mangle)]` and `unsafe extern "C" {}` are required (S011, S005, S016).
  Playground links use `edition=2021`. See index Conflicts #2.
- **Miri and FFI**: ch14 table says Miri "Cannot cross FFI boundary (skips C calls)"; the Miri README
  (S025) says Miri has no access to most FFI and reports an *unsupported operation* error. The
  speed figures in the table (~100x, ~10-50x, ~2-5x) are unsourced - don't test them.

## Usefulness for teaching
The best single source for **C++-framed** explanations and realistic translation case studies (D08, D10,
D11, D18). Use the official docs for exact rules (it disclaims authority) and update the FFI syntax to edition 2024.
