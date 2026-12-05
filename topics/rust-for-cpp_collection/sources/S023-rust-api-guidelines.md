---
id: S023
title: "Rust API Guidelines (checklist)"
authors: "Rust library team (rust-lang/api-guidelines)"
type: docs
location: "https://rust-lang.github.io/api-guidelines/checklist.html"
published: "living; no date or maintenance statement on the checklist page"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D09 Naming, conversions, common traits, constructors", "D11 Good error types", "D13 Documentation/examples", "D14 Ecosystem conventions", "D18 Capstone API review"]
---
## Overview
The official checklist of conventions for public Rust APIs. It's useful as the "idiomatic" yardstick for
the D18 capstone port and for D09/D14 naming and trait conventions. The page has no date or maintenance
status, so treat it as stable conventions rather than current news.

## Key concepts (checklist IDs)
- **Naming**: C-CASE (RFC 430 casing), C-CONV (`as_`/`to_`/`into_` prefixes signal cost/ownership),
  C-GETTER, C-ITER (`iter`/`iter_mut`/`into_iter`), C-ITER-TY.
- **Interoperability**: C-COMMON-TRAITS (eagerly implement `Copy`, `Clone`, `Eq`, `Hash`, `Debug`,
  `Default`...), C-CONV-TRAITS (`From`, `AsRef`, `AsMut`), C-COLLECT (`FromIterator`/`Extend`), C-SEND-SYNC
  (types `Send`/`Sync` where possible), C-GOOD-ERR (meaningful, well-behaved error types).
- **Documentation**: C-CRATE-DOC, C-EXAMPLE (every item has an example; doc tests), C-QUESTION-MARK
  (examples use `?`, not `unwrap`), C-FAILURE (document errors, panics, safety).
- **Predictability**: C-NO-OUT (no out-parameters, return tuples/structs - cf. C++ out-params, S007),
  C-CTOR (constructors are static inherent methods), C-DEREF (only smart pointers implement `Deref`),
  C-OVERLOAD (unsurprising operator overloads), C-METHOD.
- **Flexibility / type safety**: C-GENERIC, C-OBJECT (make traits dyn compatible when they may be
  objects), C-NEWTYPE, C-CUSTOM-TYPE (types instead of `bool`/`Option` args), C-BUILDER.
- **Dependability**: C-VALIDATE, **C-DTOR-FAIL** (destructors never fail), C-DTOR-BLOCK.
- **Debuggability / future proofing**: C-DEBUG, C-SEALED, C-STRUCT-PRIVATE, C-NEWTYPE-HIDE.

## Definitions
| Term | Definition |
|---|---|
| sealed trait | A public trait that downstream crates can't implement (private supertrait trick) |

## Worked examples
- Use the checklist as a rubric for the D18 capstone (e.g. LRU cache: `new`/`with_capacity`, `iter`,
  `Debug`, no out-params, errors as `Result`).

## Common misconceptions / pitfalls
- Implementing `Deref` to fake inheritance (C-DEREF; also S024 anti-pattern).
- Out-parameters carried over from C APIs (C-NO-OUT).

## Notable quotes (≤ 2, attributed, with page/section)
- (none used)

## Conflicts with other sources
- none.

## Usefulness for teaching
Rubric for D18 and conventions for D09, D11, D13 and D14. It has no exercises.
