---
id: S024
title: "Rust Design Patterns"
authors: "rust-unofficial/patterns contributors (maintainers not named on the intro page)"
type: book
location: "https://rust-unofficial.github.io/patterns/ ; source https://github.com/rust-unofficial/patterns (src/SUMMARY.md fetched 2026-12-04; site lists last change 2026-09-21)"
published: "living (PDF since 2024-03-17)"
accessed: 2026-12-04
reliability: B
license: "MPL-2.0 (GitHub SPDX for rust-unofficial/patterns)."
subtopics: ["D04 Finalisation in destructors, RAII guards", "D08 mem::take/replace", "D09 Constructor, Default, newtype, compose structs", "D10 On-stack dynamic dispatch, generics as type classes, strategy/visitor", "D12 Builder", "D16 Contain unsafety in small modules", "D17 FFI idioms (errors, strings, object-based APIs)", "D18 Capstone idioms, anti-patterns"]
---
## Overview
A community catalogue of Rust idioms, design patterns and anti-patterns. It notes that Rust isn't OO,
so classic patterns change shape. Use it to name idioms in the capstone and in the "Rust way" mapping
questions. Reliability is B (community, unofficial).

## Structure (SUMMARY.md)
- **Idioms**: use borrowed types for arguments (`&str` not `&String`); `format!` concatenation;
  Constructor; the `Default` trait; collections are smart pointers; finalisation in destructors;
  `mem::{take, replace}`; on-stack dynamic dispatch; FFI (idiomatic errors, accepting strings, passing
  strings); iterating over an `Option`; pass variables to closure; privacy for extensibility; easy doc
  initialization; temporary mutability; return consumed arg on error.
- **Design patterns**: Behavioural (Command, Interpreter, **Newtype**, **RAII guards**, Strategy,
  Visitor); Creational (**Builder**, Fold); Structural (compose structs, prefer small crates, **contain
  unsafety in small modules**, custom traits to avoid complex bounds); FFI (object-based APIs, type
  consolidation into wrappers).
- **Anti-patterns**: **clone to satisfy the borrow checker**; `#![deny(warnings)]`; **Deref
  polymorphism** (faking inheritance with `Deref`).
- **Functional**: paradigms, generics as type classes, functional optics.

## Key concepts
- **RAII guards**: an object whose `Drop` releases a resource (like `MutexGuard`), C++'s scope guards.
- **mem::take/replace**: move a value out of `&mut` by leaving a default/replacement behind (S007 moved members).
- **Contain unsafety in small modules**: keep the invariant-maintaining unsafe code in a minimal module
  with a safe API (matches S001/S005 guidance).
- **Deref polymorphism anti-pattern**: using `Deref` to emulate base-class method inheritance (C++ habit).

## Definitions
| Term | Definition |
|---|---|
| newtype | A single-field tuple struct giving a distinct type over an existing one |

## Worked examples
- Builder and newtype pages (adapt ideas for D09/D12 exercises in our own code).

## Common misconceptions / pitfalls
- Cloning to silence the borrow checker (anti-pattern page).
- `Deref` for inheritance.

## Notable quotes (≤ 2, attributed, with page/section)
- (none used)

## Conflicts with other sources
- none found (consistent with S023 C-DEREF and S002 OOP-to-Rust).

## Usefulness for teaching
Capstone (D18) idiom vocabulary and anti-pattern MCQs for D08-D10. MPL-2.0 is file-level copyleft, so
don't copy text; summarize.
