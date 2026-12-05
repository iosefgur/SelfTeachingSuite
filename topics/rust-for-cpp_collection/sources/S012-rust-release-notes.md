---
id: S012
title: "Rust release notes (RELEASES.md) - stabilization versions of features used in the course"
authors: "The Rust Project"
type: docs
location: "https://github.com/rust-lang/rust/blob/master/RELEASES.md (downloaded 2026-12-04; latest entry 'Version 1.100.1 (2026-11-27)'); also https://doc.rust-lang.org/edition-guide/ for edition release versions"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/rust)."
subtopics: ["Version notes for all days"]
---
## Overview
The primary record of when each language and library feature became stable. It's used for the course's
"Rust version / edition that introduced it" notes. Every row below was found in RELEASES.md. Edition
dates come from S011 and the release notes.

## Key facts (feature -> first stable version, release date)
| Feature | Version (date) | Day |
|---|---|---|
| `?` operator | 1.13 (2016-11-10) | D11 |
| `impl Trait` (abstract return types) | 1.26 | D10 |
| Edition 2018 (NLL with it; 2015 got NLL in 1.36; migrate mode removed 1.63) | 1.31 (2018-12-06) | D05 |
| `min_const_generics` ("const generics") | 1.51 (2021-03-25) | D10 |
| Edition 2021 | 1.56 | D01 |
| Inline format args `"{ident}"` | 1.58 (2022-01-13) | D02 |
| `thread::scope` | 1.63 (2022-08-11) | D15 |
| `let`-`else`; generic associated types (GATs) | 1.65 (2022-11-03) | D11; D10 |
| `crossbeam-channel` merged into `std::sync::mpsc` | 1.67 | D15 |
| `OnceCell`, `OnceLock` | 1.70 (2023-06-01) | D08, D15 |
| `mpsc::Sender: Sync` | 1.72 (2023-08-24) | D15 |
| Cargo `[lints]` table | 1.74 (2023-11-16) | D14 |
| `async fn` and return-position `impl Trait` in traits (async out of scope; RPITIT relevant) | 1.75 (2023-12-28) | D10 |
| C-string literals `c"..."` | 1.77 (2024-03-21) | D17 |
| `LazyLock`, `LazyCell` | 1.80 (2024-07-25) | D08, D15 |
| `#[expect]` lint attribute | 1.81 (2024-09-05) | D14 |
| `&raw const`/`&raw mut`; unsafe `extern` blocks (RFC 3484); explicit unsafe attributes; `use<..>` precise capturing | 1.82 (2024-10-17) | D16, D17, D10 |
| **Edition 2024**; async closures | 1.85 (2025-02-20) | all |
| Trait-object upcasting to supertraits | 1.86 (2025-04-03) | D10 |
| `let` chains (edition 2024 only) | 1.88 (2025-06-26) | D11 |
| Never-type fallback no longer edition-specific (S011) | 1.100 (2026-11-12) | - |
| Current stable on the course PC | 1.100.1 (2026-11-27) | D01 |

## Key concepts
- New stable versions ship every six weeks (dates above). Old editions stay supported, and features
  that need new syntax may be edition-gated (let chains).
- The 1.82 FFI items were usable in all editions. Edition 2024 made them *mandatory* (S011).

## Definitions
| Term | Definition |
|---|---|
| stabilization | A feature becoming usable on the stable channel without `#![feature]` |

## Worked examples
- (none - reference table)

## Common misconceptions / pitfalls
- "let chains work in any edition" - 2024 only.
- "`async fn` in traits needs a crate" - it's built in since 1.75 (mention only).

## Notable quotes (≤ 2, attributed, with page/section)
- "Stabilize `#![feature(let_chains)]` in the 2024 edition." (Version 1.88.0, Language)

## Conflicts with other sources
- S003/S004 give the same versions where they mention them (LazyLock 1.80, `{name}` 1.58). No conflict.

## Usefulness for teaching
The source for every "since Rust 1.xx" note in lessons. Don't test version numbers except edition 2024 / 1.85.
