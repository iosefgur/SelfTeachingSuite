---
id: S011
title: "The Rust Edition Guide - Rust 2024 (all chapters listed; key pages read)"
authors: "The Rust Project (rust-lang/edition-guide)"
type: docs
location: "https://doc.rust-lang.org/edition-guide/rust-2024/index.html ; pages read: temporary-if-let-scope, temporary-tail-expr-scope, static-mut-references, let-chains, unsafe-extern, unsafe-attributes, unsafe-op-in-unsafe-fn, newly-unsafe-functions, cargo-resolver, intoiterator-box-slice, prelude, never-type-fallback, match-ergonomics, rpit-lifetime-capture (raw markdown from github.com/rust-lang/edition-guide master)"
published: "living; Rust 2024 released with 1.85.0 (2025-02-20)"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 ('dual licensed under MIT/Apache2, just like Rust itself', README)."
subtopics: ["D01 Editions, cargo fix --edition", "D06 Temporary scopes", "D10 RPIT capture", "D11 let chains, match ergonomics", "D14 resolver 3, rustfmt style edition", "D15 if-let lock pitfall", "D16 static mut, unsafe_op_in_unsafe_fn", "D17 unsafe extern, unsafe attributes"]
---
## Overview
Editions are opt-in, per-crate language versions (`edition = "2024"` in Cargo.toml). Crates of different
editions link together. The course toolchain is rustc 1.100.1, and the course uses **2024**. That `cargo new` writes
`edition = "2024"` by default on this version is expected but UNVERIFIED here; check it in the D01 lab. Many
web examples, including S003, S008 and S018, are edition-2021 or older, so this guide is how we spot
code that no longer compiles.

## Rust 2024 changes (complete chapter list, one line each)
- **Language:** RPIT lifetime capture: return-position `impl Trait` implicitly captures *all* in-scope
  generic parameters, including lifetimes; precise capture with `use<..>` (stable 1.82, S012). **`if let`
  temporary scope**: scrutinee temporaries are dropped before the `else` branch. **`let` chains** in
  `if`/`while` (`if let Some(a) = x && let Some(b) = y && cond`), edition-gated because they depend on
  the if-let rescope (stabilized 1.88, S012). **Tail-expression temporary scope**: temporaries in a block's
  tail expression drop before the block's locals (so `c.borrow().len()` as a tail expression compiles in
  2024 but is E0597 in 2021). **Match ergonomics reservations**: no `mut`/`ref`/`ref mut` or `&` patterns
  after the default binding mode has switched. **Unsafe `extern` blocks**: `extern` blocks must be
  written `unsafe extern`. **Unsafe attributes**: `export_name`, `link_section` and `no_mangle` must be
  written `#[unsafe(...)]`. **`unsafe_op_in_unsafe_fn`** now warns: unsafe operations inside an
  `unsafe fn` need their own `unsafe {}` block. **Disallow references to `static mut`**: the
  `static_mut_refs` lint is deny-by-default; alternatives are atomics, `Mutex`/`RwLock`, `LazyLock`,
  `OnceLock`, `&raw const`/`&raw mut`, or `UnsafeCell` + `Sync`. There's no automatic migration. **Never type
  fallback**: per the page, *no longer edition-specific as of Rust 1.100*. **Macro fragment specifiers**
  (`expr` also matches `const`/`_`); missing fragment specifiers become errors. **`gen` keyword** reserved;
  **reserved syntax** (guarded strings `#"..."#`).
- **Standard library:** `Future`/`IntoFuture` added to the prelude; `IntoIterator for Box<[T]>`
  (`boxed_slice.into_iter()` now yields values); `std::env::set_var`/`remove_var` (and Unix
  `before_exec`) are now `unsafe`.
- **Cargo:** `edition = "2024"` implies `resolver = "3"` (Rust-version-aware dependency resolution);
  table/key-name consistency; a member's `default-features` can override the inherited workspace value.
- **Rustdoc:** combined doctests; nested `include!` change. **Rustfmt:** style edition 2024, formatting
  fixes, raw-identifier and version sorting.

## Key concepts
- **If-let rescope example**: `if let Some(x) = *lock.read().unwrap() { .. } else { lock.write() }`
  deadlocks in 2021, because the read guard lives through the `else`. In 2024 the guard is dropped before
  `else`. The guard still lives through the `then` block, and `match` still keeps scrutinee temporaries
  to the end of the statement. Migration lint: `if_let_rescope` (it rewrites to `match`, which keeps
  the old behaviour, so review each rewrite).
- `cargo fix --edition` migrates most changes automatically. `static mut` refs need manual rewriting.

## Definitions
| Term | Definition |
|---|---|
| edition | A per-crate opt-in set of language changes; editions interoperate |
| temporary scope | Where a temporary value (e.g. a lock guard from a method call) is dropped |

## Worked examples
- The `RwLock` deadlock example (2021) vs fixed (2024) is a perfect D15 "does this deadlock?" question.
- `fn f() -> usize { let c = RefCell::new(".."); c.borrow().len() }`: E0597 in 2021, OK in 2024 (D06).

## Common misconceptions / pitfalls
- Copying 2021-era FFI code (`extern "C" {}`, `#[no_mangle]`) into a 2024 crate gives errors.
- Assuming `match` and `if let` keep guards alive equally long (they no longer do in 2024).

## Notable quotes (≤ 2, attributed, with page/section)
- "In an `if let $pat = $expr { .. } else { .. }` expression, the temporary values generated from evaluating `$expr` will be dropped before the program enters the `else` branch instead of after." (temporary-if-let-scope, Summary)

## Conflicts with other sources
- This is the source that makes S003 ch. 14, S008 FFI and S018 "Talking to C" outdated for 2024 (index
  Conflicts #2). It also refines S017's 2023 guard-lifetime pitfall (Conflicts #3).

## Usefulness for teaching
Needed for D01 (what an edition is), D06, D15, D16 and D17. Every code sample must be checked against
2024 rules (`validate --run-code` with `--edition 2024`).
