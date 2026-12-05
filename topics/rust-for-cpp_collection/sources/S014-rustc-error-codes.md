---
id: S014
title: "Rust Compiler Error Index (rustc error codes)"
authors: "The Rust Project"
type: docs
location: "https://doc.rust-lang.org/error_codes/ (e.g. https://doc.rust-lang.org/error_codes/E0502.html fetched); sources rust-lang/rust compiler/rustc_error_codes/src/error_codes/E*.md (first lines fetched 2026-12-04)"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/rust)."
subtopics: ["D03 Moves", "D05 Borrowing errors", "D06 Lifetime errors", "D10 Trait-bound errors", "D11 Exhaustiveness", "D15 Closure capture in threads", "D16 Unsafe"]
---
## Overview
Every rustc diagnostic code has a page with an erroneous example and a fix. The course's tip "compiler
errors are the curriculum" relies on these. Each "Does this compile?" question can name the error code
and cite its page.

## Key concepts (one-line meanings, from the first line of each page)
| Code | Meaning | Typical C++ bug it prevents | Day |
|---|---|---|---|
| E0382 | Use of a value after it was moved | use-after-move | D03 |
| E0384 | Immutable variable reassigned | (const-correctness) | D02 |
| E0596 | Mutable borrow of a non-`mut` variable | - | D02/D05 |
| E0499 | Borrowed as mutable more than once | aliasing writes | D05 |
| E0502 | Mutable and shared borrow overlap | iterator invalidation | D05 |
| E0505 | Value moved out while still borrowed | dangling reference | D05 |
| E0506 | Assignment to a borrowed value | - | D05 |
| E0507 | Move out of borrowed content | - | D05 |
| E0597 | Value dropped while still borrowed | dangling reference | D06 |
| E0716 | Temporary dropped while borrowed | dangling ref to temporary | D06 |
| E0106 | Missing lifetime specifier | returning ref to ? | D06 |
| E0373 | Closure may outlive borrowed captured variable (e.g. `thread::spawn` without `move`) | dangling capture | D15 |
| E0277 | Type doesn't implement a required trait (e.g. `Rc` not `Send`) | template error at use | D10/D15 |
| E0004 | Non-exhaustive patterns | missing `switch` case | D11 |
| E0133 | Unsafe operation outside an unsafe block | - | D16 |

## Worked examples
- E0502 page: take `&a` (shared), then pass `a` mutably while the shared ref is still used -> error;
  fixed by ordering the borrows so they don't overlap.

## Common misconceptions / pitfalls
- Error messages change wording between releases. Quote the code and the gist, not the exact text,
  in graded answers.

## Notable quotes (≤ 2, attributed, with page/section)
- "A variable was borrowed as mutable more than once." (E0499)

## Conflicts with other sources
- none.

## Usefulness for teaching
Answer keys for compile-error questions (D02-D06, D10, D11, D15, D16). `rustc --explain E0502` shows
the same page offline.
