---
id: S009
title: "The Rust Standard Library documentation - std::option (Representation), std::cell, std::rc, std::sync::atomic, std::thread::scope, std::marker::Send"
authors: "The Rust Project"
type: docs
location: "https://doc.rust-lang.org/std/option/index.html#representation ; https://doc.rust-lang.org/std/cell/index.html ; https://doc.rust-lang.org/std/rc/index.html ; https://doc.rust-lang.org/std/sync/atomic/index.html ; https://doc.rust-lang.org/std/thread/fn.scope.html ; https://doc.rust-lang.org/std/marker/trait.Send.html"
published: "stable docs, current with Rust 1.100.x"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/rust)."
subtopics: ["D07 Smart pointers & zero-cost layout", "D08 Interior mutability, Rc/Weak", "D11 Option API", "D15 Threads, Send/Sync, atomics"]
---
## Overview
The authoritative API reference. These pages pin down the facts the course's "zero overhead" and
concurrency lessons rely on.

## Key concepts
- **Option representation / null-pointer optimization** (std::option, "Representation"): Rust
  *guarantees* that `Option<T>` has the same size, alignment and call ABI as `T` for `T` = `Box<U>`, `&U`,
  `&mut U`, `fn`/`extern "C" fn` pointers, `num::NonZero*`, `ptr::NonNull<U>`, and `#[repr(transparent)]`
  wrappers of these. For most of them (with `U: Sized`), all-zero bytes are `None`, which is what makes
  `Option<&T>` / `Option<extern "C" fn>` usable as a nullable pointer across FFI. Transmuting
  `None::<T>` to `T` is UB. The same optimization sometimes applies inside `Result` (the "NPO").
- **Option API**: `?` in `Option`-returning fns; `map`, `and_then`, `unwrap_or`, `ok_or(_else)`,
  `take` (leave `None`), `as_ref`, `as_deref`.
- **std::cell**: interior mutability = mutation through `&T`. `Cell<T>` moves values in and out
  (never hands out `&T`); `RefCell<T>` checks borrows at **run time** and panics on conflict
  (`try_borrow*` returns errors instead); `OnceCell<T>` is write-once; `LazyCell<T, F>` initializes on
  first deref. None of these are `Sync`; the thread-safe counterparts are `Mutex`/`RwLock`, `OnceLock`,
  `LazyLock` and atomics. `UnsafeCell` is the primitive underneath all of them. Use cases: mutability
  inside `Rc`, caches behind `&self`, and `Clone` impls with bookkeeping (Rc's counts are `Cell<usize>`).
- **std::rc**: `Rc<T>` gives single-threaded shared ownership with non-atomic counts, so it's `!Send`.
  `Arc` is the atomic version. The docs prefer `Rc::clone(&a)` to signal a pointer copy. `Weak` comes
  from `Rc::downgrade`, and `upgrade()` returns an `Option`. A tree with `Weak` parent pointers is the
  standard cycle breaker, because `Rc` cycles leak.
- **std::sync::atomic**: Rust atomics follow the C++20 rules (`[intro.races]`) **without consume**.
  A data race (conflicting non-synchronized accesses, at least one non-atomic) is UB. Mixed-size atomic
  accesses must not partially overlap. Types: `AtomicBool`, `AtomicPtr`, `AtomicI8..I64/Isize`,
  `AtomicU8..U64/Usize`. Portability: some 32-bit PowerPC/MIPS targets lack 64-bit atomics, and
  `thumbv6m` has only load/store; gate with `cfg(target_has_atomic)`.
- **thread::scope** (stable since 1.63.0): threads spawned on the scope may borrow locals, because they
  are all joined before `scope` returns. If an auto-joined thread panicked, `scope` panics.
- **Send**: an `unsafe auto trait`, implemented automatically when all fields are `Send`. Explicitly
  `!Send`: `Rc`/`Weak` (racy count updates would be UB), raw pointers, `NonNull`, and `MutexGuard`
  (must be dropped on the locking thread on pthreads platforms). The `Sync` definition
  ("`T: Sync` iff `&T: Send`") is taken from S016.

## Definitions
| Term | Definition |
|---|---|
| null pointer optimization (NPO) | Using the forbidden null value of a non-null type as the `None` tag |
| interior mutability | Mutation through a shared reference, with the checking moved to run time or made impossible to misuse |

## Worked examples
- `size_of::<Option<&T>>() == size_of::<&T>()` and `size_of::<Option<Box<T>>>() == size_of::<Box<T>>()`
  are *guaranteed*, so they're safe to assert in auto-graded programs. `size_of::<&[T]>()` / `&dyn Trait`
  are currently 2 words (S010 says not to rely on that, so don't hard-code it in graded output).
- The `thread::scope` example: two threads borrow `a` and `x` mutably/immutably, then `a` is usable again.
- Rc tree with `Weak` parent (std::rc docs).

## Common misconceptions / pitfalls
- "`Option<T>` is always the size of `T`" - only for the listed types.
- "`RefCell` is a lock" - it panics instead of blocking, and it's single-threaded.
- "Relaxed atomics give ordering" - they order only the variable itself.

## Notable quotes (≤ 2, attributed, with page/section)
- "Rust atomics currently follow the same rules as C++20 atomics, specifically the rules from the `intro.races` section, without the "consume" memory ordering." (std::sync::atomic, module docs)

## Conflicts with other sources
- none found.

## Usefulness for teaching
The ground truth for D07, D08 and D15 assertions, and for any `size_of`-based graded output.
