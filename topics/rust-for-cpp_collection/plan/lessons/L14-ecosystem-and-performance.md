---
id: L14
title: "Ecosystem and performance: Cargo beyond hello world, Clippy, and measuring honestly"
subtopics: [ST19, ST09]
minutes: 60
prerequisites: [L13]
---
# Ecosystem and performance: Cargo beyond hello world, Clippy, and measuring honestly

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **read** dependency requirements as SemVer ranges and explain `Cargo.lock`;
- **use** features, workspaces and profiles, and say how they differ from CMake options and build types;
- **configure** Clippy lint groups and the `[lints]` table, and know what rustfmt and the API guidelines are for;
- **measure** performance honestly: release builds, `black_box`, and why `#[bench]` and criterion aren't in a std-only course;
- **verify** a zero-cost claim by reading assembly (Lab E).

## Theory

### Dependencies, SemVer and `Cargo.lock`
In `Cargo.toml`, `serde = "1.0.200"` doesn't mean exactly 1.0.200. It's a **caret requirement**:
any SemVer-compatible version, `>=1.0.200, <2.0.0`. For `0.x` crates the minor number is the
compatibility boundary (`"0.4.3"` means `>=0.4.3, <0.5.0`) [S021, S005]. `=1.0.200` pins exactly.
- `Cargo.lock` records the exact versions resolved. Commit it for applications and binaries so builds
  are reproducible [S021].
- Packages come from **crates.io** by default; `cargo add serde` edits `Cargo.toml` for you. The C++
  counterpart is vcpkg or Conan plus CMake glue, and here it's built into the toolchain [S005, S003].
- Edition 2024 packages default to **resolver 3**, which takes `rust-version` into account when
  choosing dependency versions [S011, S012].

### Features: additive switches, unified across the graph
`[features]` declares named switches that turn on optional code (`#[cfg(feature = "json")]`) and
optional dependencies [S021]. Two rules matter:
- **Additive:** a feature may add API and code but shouldn't remove or change behaviour, because
- **Unification:** if two crates in your build depend on the same crate with different features,
  Cargo builds it **once**, with the union of the features [S021].

So "feature A disables B" designs break as soon as someone else enables B. This is unlike a CMake
`option()`, which is set once for the whole build tree.

### Workspaces and profiles
- A **workspace** is several packages sharing one `Cargo.lock` and one `target/` directory, like a
  CMake super-project [S021].
- **Profiles** are the build types. `dev` (`cargo build`) uses `opt-level = 0` with
  `debug-assertions` and `overflow-checks` on. `release` (`--release`) uses `opt-level = 3` with both
  off [S021]. Plain `rustc` follows the same logic: overflow checks follow debug-assertions, which are
  on only at `opt-level=0`, and `-O` means `opt-level=3` [S026]. That's why the Run button
  (`-C opt-level=0`) panics on overflow.
- `panic = "abort"` in a profile turns panics into an immediate abort, with no unwinding and a smaller
  binary [S021].
- Integer overflow in release builds **wraps** silently. That isn't UB as in C, but it's still a bug.
  Use `checked_*`, `wrapping_*`, `saturating_*` or `overflowing_*` when you mean it [S005, S010].

▶ Check: L14-Q1

### Clippy, `[lints]`, rustfmt and the API guidelines
- **Clippy** lints are grouped [S022]:
  - `correctness`: deny by default;
  - `suspicious`, `style`, `complexity` and `perf`: warn by default;
  - `pedantic`, `restriction`, `nursery` and `cargo`: allowed (off) until you turn them on.

  `restriction` lints such as `unwrap_used` are meant to be picked individually, not enabled as a group.
- The **`[lints]` table** in `Cargo.toml` (since 1.74) sets levels for the whole package, instead of
  `#![warn(...)]` at the top of every crate root [S021, S012]:
  ```text
  [lints.clippy]
  unwrap_used = "warn"
  ```
- `#[expect(lint)]` (since 1.81) is like `#[allow]`, but it warns if the lint *stops* firing, so
  stale suppressions get cleaned up [S012].
- **rustfmt** (`cargo fmt`) is the one standard formatting style, so there are no style-guide debates.
- The **Rust API Guidelines** checklist covers naming (`as_`/`to_`/`into_`), the common traits to
  implement (`Debug`, `Clone`, `Default`, `PartialEq`…), and constructors and conversions (C-CTOR,
  C-CONV), among others. Use it to review a library's public API [S023].

### Zero-cost abstractions, and how to measure
"Zero-cost" means you couldn't hand-write it faster, not that it's free [S005]. To check a claim:
1. **Measure release builds only.** Debug builds of iterator chains are slow because nothing gets
   inlined.
2. Keep the optimizer from deleting the work: `std::hint::black_box(x)` hides a value's origin and use
   from the optimizer.
3. Time with `std::time::Instant` over many iterations. Timings depend on the machine and the run, so
   this course **never grades timings**.
4. `#[bench]` and `test::Bencher` are nightly-only. On stable, `#![feature(test)]` is **E0554**
   (probe-verified). The usual stable tool is the `criterion` crate, outside this std-only course.
5. Read the assembly: `cargo rustc --release -- --emit asm` writes a `.s` file [S026]. For a function
   taking `Option<&u64>`, the "is it `None`?" check compiles to a single pointer test against zero,
   thanks to the null-pointer optimization from L07 [S009].

### Layout facts again: guaranteed vs observed
L07's rule matters when you write tests or reason about performance. Only rely on layout that is
**guaranteed**:
- `Option<&T>` has the same size as `&T`;
- `#[repr(C)]` follows the C rules;
- primitive sizes and `()` are fixed [S009, S010].

Default `repr(Rust)` field order, the size of `Option<u32>`, and the size of `String` are what this
compiler happens to do today. They are fine to *observe* with `size_of` and never fine to depend on.

▶ Check: L14-Q2

## Worked examples

### 1. Overflow you mean versus overflow you don't
```rust
use std::hint::black_box;

fn main() {
    let x: u8 = black_box(250);
    // `x + 10` would panic here (Run button: opt-level 0, overflow checks on)
    // and wrap to 4 in a release build. Say what you mean instead:
    println!("checked:     {:?}", x.checked_add(10));
    println!("wrapping:    {}", x.wrapping_add(10));
    println!("saturating:  {}", x.saturating_add(10));
    println!("overflowing: {:?}", x.overflowing_add(10));
    println!("in range:    {:?}", x.checked_add(5));
}
```

### 2. A guaranteed layout fact, checked as a comparison
```rust
use std::mem::size_of;

fn main() {
    // Guaranteed by the std docs and the Reference: safe to assert.
    println!("{}", size_of::<Option<&u64>>() == size_of::<&u64>());
    println!("{}", size_of::<Option<Box<u64>>>() == size_of::<Box<u64>>());
    println!("{} {} {}", size_of::<u8>(), size_of::<u64>(), size_of::<()>());
}
```

## Lab E: profiles, lints and assembly (10 min, evidence)
Work in `%USERPROFILE%\rust-labs\lab-e`:
1. `cargo new lab-e`. In `main.rs`, compute `let x: u8 = std::hint::black_box(250); let y = x + 10;`,
   then print `y`, and also print `v.first().unwrap()` for some `Vec<u64>`.
2. Run `cargo run`, then `cargo run --release`. Keep both outputs.
3. Add `[lints.clippy]` with `unwrap_used = "warn"` to `Cargo.toml`, then run `cargo clippy` and keep
   the warning.
4. *Optional (Q3 (b)):* add
   `#[inline(never)] fn get_or_zero(x: Option<&u64>) -> u64 { match x { Some(v) => *v, None => 0 } }`,
   call it from `main` through `black_box`, run `cargo rustc --release -- --emit asm`, find the `.s`
   file under `target\release` (`dir /s /b target\release\*.s`) and copy the function's instructions.

What to expect (observed with rustc 1.100.1 on x86_64 MSVC):
- `cargo run`: a panic, "attempt to add with overflow";
- `--release`: prints `4`;
- Clippy: "used `unwrap()` on an `Option` value", with a help line pointing at `unwrap_used`;
- the asm: about six instructions, a `test` of the pointer register against itself, a `je` to the
  zero branch, and a load.

Answer in L14-Q3 and L14-Q4.

## Common misconceptions
- "`serde = \"1.0.200\"` pins that version." It's a caret range; `Cargo.lock` pins [S021].
- "Features can turn things off." They're unified across the build, so they must be additive [S021].
- "Release builds check overflow too." They wrap unless you set `overflow-checks = true` [S021, S026].
- "Clippy's defaults include `unwrap_used`." It's a restriction lint, off until you enable it [S022].
- "Benchmarking a debug build tells you how fast Rust is." Only optimized builds count; `#[bench]` is nightly (E0554).

## Summary
- Caret SemVer requirements, `Cargo.lock` for reproducibility, crates.io built in; resolver 3 with edition 2024.
- Features are additive and unified; workspaces share a lock file and a `target/`.
- `dev` = opt 0, debug assertions and overflow checks on; `release` = opt 3, both off (wrapping).
- Clippy groups, the `[lints]` table, `#[expect]`, rustfmt, and the API guidelines checklist.
- Measure release builds with `black_box`; check zero-cost claims in the assembly; never rely on observed-only layout.

## Check questions

### L14-Q1
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: Crate `app` depends on `img = { version = "2", features = ["png"] }` and on crate `thumbs`, which depends on `img = { version = "2", features = ["jpeg"] }`. How many copies of `img` are built, and with which features?
- options: A) Two copies: one with `png`, one with `jpeg` B) One copy with both `png` and `jpeg`: Cargo unifies the features of compatible versions, which is why features must be additive C) One copy with `png` only, because the top-level crate wins D) It's a build error: features must match across the graph
- answer: B
- grading: 1 = B: SemVer-compatible requirements resolve to one version, built once with the union of the requested features [S021]. A is what happens with *incompatible* versions (e.g. `1` and `2`), not different features. C and D are invented rules.

### L14-Q2
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: You're writing tests for a library that must work on any target. Which assertion is safe to include?
- options: A) `assert_eq!(size_of::<Option<u32>>(), 8)` B) `assert_eq!(size_of::<String>(), 24)` C) `assert_eq!(size_of::<Option<&u64>>(), size_of::<&u64>())` D) `assert!(size_of::<(u8, u32, u8)>() < 12)`, because Rust reorders fields
- answer: C
- grading: 1 = C: the null-pointer optimization for `Option<&T>` is guaranteed [S009]. A and B are observed values on this course's x86_64 rustc 1.100.1, not guarantees (and B depends on the pointer width). D relies on `repr(Rust)` reordering, which the compiler may do but doesn't promise [S010].

### L14-Q3
- subtopic: ST19
- type: exercise
- difficulty: 2
- question: Lab E evidence, part 1. Paste (a) the output of `cargo run` and of `cargo run --release` for the overflow program, and (b) *optional*: the assembly of `get_or_zero` from `--emit asm`. Explain in 2–4 sentences which profile settings cause the difference in (a), why neither is undefined behaviour, and (if you did (b)) which instruction implements "is it `None`?" and why there's no separate tag.
- answer: (a) Debug: a panic, "attempt to add with overflow" (the thread id varies); release: `4`. The `dev` profile has `opt-level = 0` with debug assertions, so overflow checks are on; `release` has `opt-level = 3` and turns them off, so arithmetic wraps [S021, S026]. Either way the behaviour is defined (a panic or two's-complement wrap), unlike signed overflow in C [S010]. (b) A `test rcx, rcx` (or similar) followed by a conditional jump to the zero branch, then a load: `None` is represented by the null pointer, so `Option<&u64>` is one pointer and no tag exists [S009].
- grading: Lab rubric (lesson_specs.md). 1 = both outputs, the profile explanation and "not UB" (plus a correct reading of the asm if (b) was done; (b) is optional and doesn't lower the score). 0.5 = outputs present but the interpretation missing or partly wrong (e.g. "release ignores the error"). 0 = missing or invented output.

### L14-Q4
- subtopic: ST19
- type: exercise
- difficulty: 2
- question: Lab E evidence, part 2. Paste your `Cargo.toml` with the `[lints.clippy]` table and the `cargo clippy` warning. Then explain in 2–3 sentences: which Clippy group `unwrap_used` belongs to and why it isn't on by default; why a `[lints]` table is better than `#![warn(clippy::unwrap_used)]` in each crate root; and what you'd write instead of the `unwrap()` in library code.
- answer: `Cargo.toml` with `edition = "2024"` and `[lints.clippy] unwrap_used = "warn"`; the warning says `unwrap()` was used on an `Option` value and suggests `expect()`, with a help link naming `unwrap_used`. `unwrap_used` is a **restriction** lint: these are allowed by default and meant to be enabled one by one where a project wants the restriction [S022]. The `[lints]` table (1.74+) applies to every target of the package in one place [S021, S012]. In library code, return `Option`/`Result` and let the caller decide, or use `expect("reason")` where the invariant really holds [S005, S023].
- grading: Lab rubric (lesson_specs.md). 1 = table, matching warning, restriction group, why `[lints]`, an alternative to `unwrap`. 0.5 = evidence present but an explanation missing or wrong. 0 = missing or inconsistent evidence.
