---
id: S001
title: "Comprehensive Rust - Rust Fundamentals (Days 1-4) and course structure"
authors: "Google (Android team); Martin Geisler (maintainer) and contributors"
type: docs
location: "https://google.github.io/comprehensive-rust/ ; source https://github.com/google/comprehensive-rust (cloned 2026-12-04, commit fe9f54e, 2026-12-03): src/SUMMARY.md, running-the-course/course-structure.md, Day 1-4 chapters"
published: "living course (2022-); commit of 2026-12-03"
accessed: 2026-12-04
reliability: A
license: "Mixed, per README 'License' section: all source code and code examples embedded in the docs are Apache-2.0 (LICENSE); all non-code assets - Markdown files, documentation and images - are CC-BY-4.0 (LICENSE-CC-BY). Adapting is allowed with attribution; our lesson text stays our own words. Files carry SPDX headers (Apache-2.0 on code, CC-BY-4.0 on .md)."
subtopics: ["D01 Cargo & toolchain", "D02 Basics rewired", "D03 Move, Copy/Clone, slices & strings", "D04 Ownership & Drop", "D05 Borrowing", "D06 Lifetimes", "D07 Smart pointers & layout", "D08 Interior mutability", "D09 Structs, traits vs classes", "D10 Generics, dispatch, closures", "D11 Enums, Option/Result, errors", "D12 Iterators, modules, macros", "D13 Testing", "D16 Unsafe"]
---
## Overview
Google's classroom course, used internally to teach Rust to experienced engineers "typically with a
background in C++ or Java" (README). The 4-day **Rust Fundamentals** track is the natural backbone for
this course's D01-D13; each section ends with an exercise (with solution). Speaker notes (`<details>`)
hold most of the C/C++ comparisons. The README itself warns the course is less ideal for self-study
because the classroom discussion and the compiler errors triggered live are missing - our lessons must
supply those. Code samples use **edition 2024** (book.toml `edition = "2024"`; 33 of 34 exercise
Cargo.toml files are 2024).

## Structure (exact, from src/SUMMARY.md)
- **Pre-course:** Running the Course; Using Cargo (ecosystem, code samples, running Cargo locally).
- **Day 1 AM:** Hello World (what is Rust, benefits); Types and Values (variables, values, arithmetic,
  inference; ex. Fibonacci); Control Flow Basics (blocks/scopes, `if`/`match` expressions, loops,
  break/continue, functions, macros; ex. Collatz).
- **Day 1 PM:** Tuples and Arrays (iteration, destructuring; ex. nested arrays); References (shared,
  exclusive, slices, strings, reference validity; ex. geometry); User-Defined Types (named/tuple
  structs, enums, type aliases, `const`, `static`; ex. elevator events).
- **Day 2 AM:** Pattern Matching (irrefutable patterns, destructuring structs/enums, let control flow;
  ex. expression evaluation); Methods and Traits (methods, traits, deriving; ex. logger trait);
  Generics (generic fns, trait bounds, generic data/traits, `impl Trait`, `dyn Trait`; ex. generic `min`).
- **Day 2 PM:** Closures (syntax, capturing, closure traits; ex. log filter); Standard Library Types
  (`Option`, `Result`, `String`, `Vec`, `HashMap`; ex. counter); Standard Library Traits (comparisons,
  operators, `From`/`Into`, casting, `Read`/`Write`, `Default`; ex. ROT13).
- **Day 3 AM:** Memory Management (program memory review, approaches, ownership, move semantics,
  `Clone`, `Copy`, `Drop`; ex. builder type); Smart Pointers (`Box`, `Rc`, owned trait objects; ex. BST).
- **Day 3 PM:** Borrowing (borrow checking, borrow errors, interior mutability; ex. wizard's inventory);
  Lifetimes (borrowing and functions, returning borrows, multiple borrows, elision, lifetimes in
  structs; ex. protobuf parsing).
- **Day 4 AM:** Iterators (`Iterator`, helpers, `collect`, `IntoIterator` incl. on references; ex.
  method chaining); Modules (filesystem hierarchy, visibility, encapsulation, paths); Testing (unit,
  other tests, compiler lints and Clippy; ex. Luhn).
- **Day 4 PM:** Error Handling (panics, `Result`, try operator, try conversions, error-type
  compatibility, `thiserror`, dynamic error types, `anyhow`; ex. rewriting with `Result`); Unsafe Rust
  (raw pointers, mutable statics, unions, unsafe fns, unsafe traits; ex. FFI wrapper).
- Optional **Macros** day (macro_rules techniques, hygiene, proc macros). Deep dives: see S002.

## Key concepts (C/C++ mappings found in the speaker notes)
- **Move vs copy** (memory-management/move.md): Rust's default is the opposite of C++, which copies
  unless you use `std::move` (and a move constructor exists). After `s2 = std::move(s1)` a C++ `s1` is
  "valid but unspecified" and may still be used; a moved-from Rust variable cannot be used. In C++ `=`
  can run arbitrary user code; in Rust a move is only an ownership transfer (bit copy, often optimized
  away) and clones are explicit.
- **Copy types** (copy-types.md): copying cannot run custom logic, unlike a C++ copy constructor.
- **Box** (smart-pointers/box.md): like `std::unique_ptr` except it can never be null; that non-null
  guarantee enables the "niche optimization" of enums such as `Option<Box<T>>`. A recursive type
  without indirection fails with "recursive without indirection".
- **Rc** (smart-pointers/rc.md): like `std::shared_ptr`.
- **`&str`** (references/strings.md): think `std::string_view`, but always UTF-8; `String` ~ `std::string`.
- **References** (references/shared.md): no `->` operator; assigning to a reference variable re-binds
  the reference, unlike C++ where assignment through a reference changes the referent.
- **Integer overflow** (types-and-values/arithmetic.md): signed overflow is UB in C/C++ but defined in
  Rust - panics (checked) in debug builds, wraps in release; explicit `wrapping_*`, `saturating_*`,
  `checked_*` methods exist. Constant-expression overflow is a compile error.
- **Generics vs templates** (generics/generic-functions.md): Rust type-checks a generic body against
  its bounds once, so a body that would only fail for some instantiations is rejected even if never
  instantiated that way - C++ templates would accept it. Monomorphization makes generics zero-cost.
- **`const`** behaves like C++ `constexpr`; **`static`** is like a C++ global.
- **`as`** casts are like a C++ `static_cast` and can silently truncate.
- **Structs**: no inheritance between structs; no `typedef` needed (as in C++).
- **match** generalizes C/C++ `switch` with patterns.
- **Unsafe** (unsafe-rust/unsafe.md): five extra capabilities - deref raw pointers, access/modify
  mutable statics, access union fields, call `unsafe` fns (incl. `extern`), implement `unsafe` traits.
  Unsafe code should be small, isolated, documented and wrapped in a safe layer.
- **Option size** (user-defined-types/enums.md): for some types Rust guarantees
  `size_of::<T>() == size_of::<Option<T>>()`; the bit pattern of other enums is *not* guaranteed.
- **Trait-object sizes** (smart-pointers/trait-objects.md): a `size_of` demo comparing `&Dog`,
  `&dyn Pet` and `Box<dyn Pet>` (fat pointers) - directly reusable for the "zero overhead" lesson.

## Definitions
| Term | Definition |
|---|---|
| exclusive reference | CR's name for `&mut T` (emphasizes uniqueness over mutability) |
| niche optimization | Using invalid bit patterns of a type (e.g. null for `Box`) to store an enum tag for free |

## Worked examples
- Every section has a short exercise with solution (Fibonacci, Collatz, geometry, elevator events,
  expression evaluator, logger trait, generic `min`, ROT13, builder type, BST, protobuf parser, Luhn,
  FFI wrapper). Good models for our "write a function" code questions (rewrite in our own words/code).
- `size_of` demos for enums and trait objects (D07).

## Common misconceptions / pitfalls
- "A move copies the heap data" - only ownership moves.
- "Box is unique_ptr" - it cannot be null; use `Option<Box<T>>` for nullable.
- "Generic code is checked only when instantiated" (C++ habit).
- "unsafe turns off checking" - it adds 5 capabilities only.

## Notable quotes (≤ 2, attributed, with page/section)
- "Rust makes it harder than C++ to inadvertently create copies by making move semantics the default, and by forcing programmers to make clones explicit." (memory-management/move.md, speaker notes)

## Conflicts with other sources
- Overflow wording: CR says overflow is "defined" (panic in debug, wrap in release); S018 calls it
  "implementation-defined"; S010/S021 give the precise rule. See index Conflicts #1.
- unsafe-rust/unsafe.md links "Chapter 19.1 in the Rust Book" - the current Book (S005) has Unsafe Rust
  in **chapter 20.1**; stale link.

## Usefulness for teaching
Best structural backbone for D01-D13 and D16; exercise ideas for every day. Thin on Cargo depth
(D14), on lifetimes in depth and on C++-specific idioms - complement with S003/S004/S007.
