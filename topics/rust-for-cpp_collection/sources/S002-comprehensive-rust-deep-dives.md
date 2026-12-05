---
id: S002
title: "Comprehensive Rust - deep dives: Concurrency (morning), Unsafe (deep dive), Chromium/Android C++ interop, Idiomatic Rust"
authors: "Google (Android team) and contributors"
type: docs
location: "https://google.github.io/comprehensive-rust/ ; repo commit fe9f54e (2026-12-03): src/concurrency/*, src/unsafe-deep-dive/*, src/chromium/interoperability-with-cpp/*, src/android/interoperability/*, src/idiomatic/*"
published: "living course; Unsafe deep dive marked 'Work in Progress'"
accessed: 2026-12-04
reliability: A
license: "Same as S001: code Apache-2.0, Markdown/docs/images CC-BY-4.0 (README 'License')."
subtopics: ["D09 Traits vs classes (Idiomatic: From OOP to Rust)", "D10 Polymorphism kinds (generics/enums/dyn)", "D15 Concurrency", "D16 Unsafe", "D17 FFI, cxx", "D18 Capstone idioms"]
---
## Overview
The deep-dive modules beyond the Fundamentals. Relevant here: **Concurrency** (full day; we use only the
morning = classic threads; the afternoon is async and is out of scope), **Unsafe** (2-day deep dive,
WIP), **Rust in Chromium** and **Rust in Android** (half days each; both include C++ interop via CXX),
and **Idiomatic Rust** (2 days, API design, type-system patterns, polymorphism, OOP-to-Rust).
Bare-Metal is out of scope (user decision: no `no_std`).

## Structure (exact, from SUMMARY.md)
- **Concurrency: Morning** - Threads (plain, scoped); Channels (senders/receivers, unbounded, bounded);
  `Send` and `Sync` (marker traits, `Send`, `Sync`, examples); Shared State (`Arc`, `Mutex`, example);
  exercises: Dining Philosophers, multi-threaded link checker (the link checker needs crates).
- **Unsafe deep dive** - Introduction (definition, purpose, two roles of `unsafe`, responsibility
  shift, impact on workflow); Safety Preconditions (common, semantic, determining, defining your own);
  Rules of the game (Rust is sound, copying memory, 3 shapes of sound Rust, soundness proof); Memory
  lifecycle; Initialization (`MaybeUninit<T>`, partial init); Pinning (what a move is, `Pin<Ptr>`,
  `Unpin`, `PhantomPinned`, self-referential buffer modelled in C++ and Rust, `Pin` and `Drop`); FFI
  (language interop, strategies, type safety, language differences C++↔C and Rust↔C++, `abs(3)`,
  `rand(3)`, exercises: C library, C++ library).
- **Chromium: Interoperability with C++** - example bindings, limitations of CXX, CXX error handling,
  using CXX in Chromium; plus exercises. **Android: Interoperability** - with C (bindgen), with C++
  (bridge, generated C++, shared types/enums, Rust/C++ error handling), with Java.
- **Idiomatic Rust** - foundations of API design; newtype, RAII, extension traits, typestate,
  borrow-checker invariants, token types; polymorphism (generics vs enums vs `dyn`); From OOP to Rust
  (inheritance, why no inheritance, supertraits, composition over inheritance).

## Key concepts
- **Send/Sync table** (concurrency/send-sync/examples.md): most types are `Send + Sync`; `Send + !Sync`:
  `Cell`, `RefCell`, `mpsc::Receiver`; `!Send + Sync`: `MutexGuard` (OS lock must be released on the
  locking thread); `!Send + !Sync`: `Rc` (non-atomic count), raw pointers. `mpsc::Sender` became `Sync`
  in Rust 1.72 (confirmed by S012).
- **Thread comparison note** (threads/plain.md): compare `thread::spawn` to pthreads / C++ `std::thread`.
- **Rust vs C++ at the FFI boundary** (unsafe-deep-dive/ffi/language-differences/rust-and-cpp.md):
  every Rust move is a `memcpy` ("trivially relocatable") while C++ objects may be self-referential and
  have side-effecting move constructors -> C++ objects cannot be safely moved on the Rust side (pin
  them or keep them on the C++ heap); C++ destructors may run on moved-from objects, Rust `drop` runs
  only at the original owner; panics vs exceptions - neither may cross the boundary, catch at the
  boundary; neither language has a stable ABI (interop goes through the C ABI).
- **Strategies**: hand-written C ABI layer, bindgen-generated bindings, or a bridge such as CXX.
- **Limitations of CXX** (chromium/.../limitations-of-cxx.md): suits interfaces small enough to declare
  completely and using only CXX-supported types (`std::unique_ptr`, `std::string`, `&[u8]`...); e.g. no
  `Option`; error handling is built around C++ exceptions; function pointers are awkward; hence Rust is
  used for isolated "leaf nodes" in Chromium.
- **Edition-2024 FFI syntax** is used throughout the unsafe deep dive: `unsafe extern "C" { ... }`,
  `#[unsafe(no_mangle)]` (consistent with S005/S016/S011).
- **From OOP to Rust**: no implementation inheritance; supertraits are not inheritance of data;
  prefer composition; enums vs `dyn` as two forms of runtime polymorphism.

## Definitions
| Term | Definition |
|---|---|
| scoped thread | A thread spawned in `thread::scope`, joined before the scope returns, may borrow locals |
| safety precondition | A condition the caller of an `unsafe` fn must guarantee (documented in `# Safety`) |
| trivially relocatable | A type that can be moved with a plain byte copy (all Rust types) |

## Worked examples
- Dining Philosophers with threads + channels (good D15 capstone-style exercise; std-only).
- C library / C++ library (string interner) FFI exercises - templates for the D17 lab (needs Cargo + a C/C++ compiler: an evidence lab).
- Self-referential buffer modelled in C++ then Rust (why Rust can't express it without `Pin`).

## Common misconceptions / pitfalls
- "Raw pointers are fine to send between threads" - they are `!Send`/`!Sync` on purpose (S016).
- "CXX makes any C++ API usable" - only a declared, supported subset.
- "A C++ object can be held by value in Rust" - Rust moves would break self-referential C++ objects.

## Notable quotes (≤ 2, attributed, with page/section)
- "Cannot safely move C++ objects on the Rust side; must pin or keep in C++ heap." (unsafe-deep-dive/ffi/language-differences/rust-and-cpp.md)

## Conflicts with other sources
- none found (async parts deliberately ignored).

## Usefulness for teaching
D15 (std threads part), D16, D17, and the OOP-to-Rust framing for D09/D10. The Unsafe deep dive is WIP
- treat individual slides as B-level until checked against S016/S010.
