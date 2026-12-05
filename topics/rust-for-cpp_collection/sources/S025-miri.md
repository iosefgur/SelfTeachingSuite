---
id: S025
title: "Miri - an Undefined Behavior detection tool for Rust (README)"
authors: "The Rust Project (rust-lang/miri)"
type: docs
location: "https://github.com/rust-lang/miri (README.md fetched 2026-12-04)"
published: "living"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D13 Testing unsafe code", "D16 Checking unsafe code"]
---
## Overview
Miri is an interpreter for Rust's mid-level IR that runs binaries and test suites and reports UB in
unsafe code. It's the Rust analogue (and complement) of ASan/UBSan/valgrind for C++ (S003 ch. 14 compares
them). Requires the **nightly** toolchain: `rustup +nightly component add miri`, then `cargo miri test` /
`cargo miri run` (S005 ch. 20.1 gives the same commands). The course PC has stable only, so a Miri lab
needs nightly installed (optional evidence lab).

## Key concepts
- **Detects**: out-of-bounds accesses, use-after-free, invalid use of uninitialized data, violated
  intrinsic preconditions, misaligned accesses, invalid values (bool not 0/1, bad enum discriminant),
  data races and *some* weak-memory effects, and **experimentally** Stacked Borrows / Tree Borrows
  aliasing violations. It also reports memory leaks at exit.
- **Determinism / isolation**: by default the host (entropy, env vars, clocks) is replaced by fakes;
  `-Zmiri-disable-isolation` lifts that. The isolation isn't a sandbox.
- **Limits**: it doesn't catch every violation, because there's no full specification. It only checks
  executed paths. It has **no access to most platform-specific APIs or FFI**: calling a foreign function
  stops with an "unsupported operation: can't call foreign function" error. On Windows the README suggests
  `--target x86_64-unknown-linux-gnu` (cross-interpretation), because Linux targets are better supported.

## Definitions
| Term | Definition |
|---|---|
| cross-interpretation | Running Miri for a different target (e.g. big-endian) on the host |
| Tree Borrows | An alternative experimental aliasing model to Stacked Borrows |

## Worked examples
- Book Listing 20-7 (arbitrary-address slice) is flagged by Miri (S005); Too Many Lists ch. 5 (S015)
  walks through Miri on a raw-pointer queue.

## Common misconceptions / pitfalls
- "Miri passing = no UB" - only for the executed paths and modelled semantics.
- "Miri skips C calls" (S003) - it errors on them.

## Notable quotes (≤ 2, attributed, with page/section)
- "Miri is an Undefined Behavior detection tool for Rust." (README, first line)

## Conflicts with other sources
- S003 ch. 14 says Miri "skips" C calls; the README says it can't call foreign functions and reports an
  unsupported-operation error. Index Conflicts #6.

## Usefulness for teaching
D16 (how to check unsafe code) and D13 (testing). An optional nightly lab only.
