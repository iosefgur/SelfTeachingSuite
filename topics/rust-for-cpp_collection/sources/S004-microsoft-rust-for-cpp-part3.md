---
id: S004
title: "Rust for C/C++ Programmers, Part III - Best Practices & Reference (ch. 17 Best Practices, ch. 18 C++ -> Rust Semantic Deep Dives, ch. 19 Rust Macros)"
authors: "Microsoft ('Rust Training Team'); repo microsoft/RustTraining"
type: docs
location: "https://microsoft.github.io/RustTraining/c-cpp-book/ch18-cpp-rust-semantic-deep-dives.html (and ch17-*, ch19-macros); source c-cpp-book/src at commit 26145f0 (2026-10-24)"
published: "2026"
accessed: 2026-12-04
reliability: B
license: "MIT + CC-BY-4.0 dual licence (see S003)."
subtopics: ["D02 const/constexpr/static", "D09 casts, access control, operator traits", "D10 SFINAE/concepts -> bounds; std::function -> Fn", "D11 exception safety -> panic safety", "D12 preprocessor -> cfg/macros; headers -> modules; macros", "D14 best practices", "D15 volatile vs atomics", "D18 idiom map / migration"]
---
## Overview
Part III is the "C++ → Rust Semantic Deep Dives" chapter the user's notes mention. The user's notes say
"Part III", and the book's Part III is "Best Practices & Reference", with chapter 18 as the deep-dive chapter.
It covers C++ concepts that have no obvious 1:1 Rust equivalent, with mapping tables. Chapter 17 gives best
practices and chapter 19 covers macros ("From Preprocessor to Metaprogramming"). This is the richest ready-made
material for the course's "C++ → Rust mapping" question type.

## Key concepts (ch. 18 mapping tables, paraphrased)
- **Four casts**: numeric `static_cast` -> `as` (may truncate/wrap) or `From/Into` (lossless) or
  `TryFrom/TryInto` (fallible, returns `Result`); `dynamic_cast` -> `match` on an enum or
  `Any::downcast_ref`; `const_cast` -> no equivalent (use `Cell`/`RefCell`); `reinterpret_cast` ->
  `std::mem::transmute` (unsafe; prefer `from_le_bytes` etc.).
- **Preprocessor**: `#define` constant -> `const`; function-like macro -> generic fn or `macro_rules!`
  (no double evaluation); `#ifdef DEBUG` -> `#[cfg(debug_assertions)]`; feature macros ->
  `#[cfg(feature = "x")]` managed by Cargo; `#include`/`#pragma once` -> `mod` + `use`.
- **Headers -> modules**: no headers, forward declarations or include guards; a file is a module;
  `using namespace` -> explicit `use`; nested namespaces -> nested `mod` / directories.
- **Access control**: private by default at **module** level; `pub`, `pub(crate)`, `pub(super)`,
  `pub(in path)`; `friend` -> put the types in the same module; no direct `protected`.
- **volatile**: MMIO -> `ptr::read_volatile`/`write_volatile` (unsafe); thread signalling -> atomics
  (the chapter notes C++ `volatile` is wrong for that too); `std::atomic<T>::load(memory_order_acquire)`
  -> `AtomicT::load(Ordering::Acquire)` 1:1.
- **Statics**: `constexpr` var -> `const`; mutable global -> atomic `static` or `Mutex`; complex
  runtime-initialized global -> `LazyLock` (Rust 1.80+) / `OnceLock` - no static-initialization-order
  problem; `thread_local` -> `thread_local!`.
- **constexpr -> `const fn`**; `consteval`, `if constexpr` have no direct equivalent; floating-point in
  `const fn` "stabilized in Rust 1.82" (claim from the chapter; not cross-checked - UNVERIFIED).
- **SFINAE / enable_if / concepts** -> trait bounds and `where` clauses; errors at the call site instead
  of deep template instantiation errors; "C++20 `concept` -> `trait`: nearly identical intent".
- **std::function** -> `fn` pointer (no captures), `impl Fn` (static dispatch), `Box<dyn Fn/FnMut/FnOnce>`
  (type-erased, stored).
- **STL containers**: `vector`->`Vec`, `array`->`[T; N]`, `deque`->`VecDeque`, `list`->`LinkedList`
  (rarely right), `unordered_map/set`->`HashMap/HashSet` (SipHash by default), `map/set`->`BTreeMap/BTreeSet`,
  `priority_queue`->`BinaryHeap` (max-heap), `stack`/`queue`->`Vec`/`VecDeque`, `string_view`->`&str`,
  `span`->`&[T]`, `tuple`->`(A, B, C)`.
- **Exception safety -> panic safety**: a table mapping Abrahams' guarantees; `throw` -> `return Err(..)`
  (or `panic!`), `catch(...)` -> `catch_unwind`, `-fno-exceptions` -> `panic = "abort"` profile,
  `uncaught_exceptions()` -> `thread::panicking()`.
- **Idiom map / migration strategy**: class hierarchy -> enum (closed set) or trait (open set);
  `vector<unique_ptr<Base>>` -> `Vec<Box<dyn Trait>>` only when genuinely polymorphic;
  `enable_shared_from_this` -> arena + indices; stored back-pointer to a framework -> pass `&mut Context`;
  `const std::string&` -> `&str`; `auto x = std::move(obj)` -> `let x = obj;`.
- **ch. 17**: avoid excessive `clone()`, avoid unchecked indexing (use `get`, iterators), collapse
  "assignment pyramids", logging/tracing ecosystem.
- **ch. 19 Macros**: `macro_rules!` syntax, repetition, `hashmap!` example, hygiene, `dbg!`, format
  strings (`{name}` capture is "Rust 1.58+", matching S012), derive macros and a derive decision tree,
  attribute and procedural macros (conceptual), macros vs functions vs generics; 4 tiered exercises.

## Definitions
| Term | Definition |
|---|---|
| panic safety | Rust analogue of exception safety: invariants hold if a panic unwinds through code |
| `LazyLock` | Thread-safe lazily-initialized static (Rust 1.80, S012) |

## Worked examples
- Mapping tables are ready-made sources for mapping MCQs (rewrite, don't copy rows verbatim).
- ch. 19 exercises (`min!`, `hashmap!`, `assert_approx_eq!`, `impl_display_for_enum!`) - models for D12.

## Common misconceptions / pitfalls
- "`as` is safe like `static_cast`" - it silently truncates; prefer `TryFrom`.
- "Use `volatile` for flags between threads" - use atomics.

## Notable quotes (≤ 2, attributed, with page/section)
- "Rust has no way to cast away `&` → `&mut` in safe code." (ch. 18, casting table)

## Conflicts with other sources
- **Concepts vs traits**: the "nearly identical intent" row glosses over a real difference S001 stresses:
  Rust checks a generic body against its bounds at definition; C++20 concepts constrain the
  interface but the template body is still checked only on instantiation (C++ side: not fetched here,
  UNVERIFIED in this collection - see RR-001).
- **Exception-safety table** maps "no-throw" to "returns `Result`"; returning `Result` doesn't
  guarantee absence of panics. Teach it as an analogy, not an equivalence.

## Usefulness for teaching
Core source for the mapping question type across D02, D09-D12, D15 and D18. Verify version claims
against S012 and exact semantics against S009/S010.
