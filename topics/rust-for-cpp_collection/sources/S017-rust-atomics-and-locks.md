---
id: S017
title: "Rust Atomics and Locks: Low-Level Concurrency in Practice"
authors: "Mara Bos (foreword by Paul E. McKenney)"
type: book
location: "https://mara.nl/atomics/ (marabos.nl/atomics redirects here); chapters read: 1 Basics of Rust Concurrency (basics.html), 3 Memory Ordering (memory-ordering.html)"
published: "2023 (O'Reilly, January 2023); free to read online"
accessed: 2026-12-04
reliability: A
license: "Copyrighted: '© 2023 Mara Bos'; the web edition shows a CC BY-NC-ND 4.0 badge (no derivatives) - summarize only, no adaptation. The companion code repo (github.com/m-ou-se/rust-atomics-and-locks) says 'You may use all code in this repository for any purpose'; attribution appreciated (title, author, O'Reilly, ISBN 978-1-098-11944-7)."
subtopics: ["D08 Interior mutability (Cell/RefCell/Mutex/atomics/UnsafeCell)", "D15 Threads, scoped threads, Arc, Send/Sync, Mutex/RwLock, Condvar, memory ordering"]
---
## Overview
The standard book on low-level Rust concurrency. Chapter list: 1 Basics of Rust Concurrency, 2 Atomics,
3 Memory Ordering, 4 Spin Lock, 5 Channels, 6 "Arc", 7 Understanding the Processor, 8 OS Primitives,
9 Locks, 10 Ideas and Inspiration. The course's D15 uses chapters 1 and 3. The parallel `cpp-concurrency`
course covers the C++ memory model, so this is the bridge between the two.

## Key concepts
- **Ch. 1 threads**: `thread::spawn` needs `'static` captures (hence `move`). Returning from `main` ends
  the process, and `join` returns the thread's value or its panic. `thread::Builder` sets name and stack
  size. **Scoped threads** (`thread::scope`, 1.63) may borrow locals. An earlier `thread::scoped` API was
  removed before 1.0 because it relied on destructors running ("leakpocalypse").
- **Sharing**: statics, `Box::leak`, `Rc` (not thread-safe) vs `Arc` (atomic count). Shared ownership
  gives only `&T`, so mutation needs interior mutability.
- **Interior mutability ladder**: `Cell` (copy in and out, single thread) -> `RefCell` (runtime borrow
  tracking, panics) -> `Mutex`/`RwLock` (the thread-safe `RefCell`, blocks instead of panicking) ->
  atomics (the thread-safe `Cell`) -> `UnsafeCell` (the primitive under all of them).
- **Send/Sync**: auto traits derived from fields. Raw pointers are neither. Opt out with
  `PhantomData<Cell<()>>`, or opt in with `unsafe impl`.
- **Mutex<T> owns its data** (unlike C++ `std::mutex`, which is separate from the data it guards).
  `lock()` returns a `MutexGuard` that unlocks on drop. **Poisoning**: a panic while locked marks the
  mutex, and `lock()` then returns `Err` that still gives access. **Guard-lifetime pitfall**: a guard
  created in an `if let`/`match` scrutinee lives to the end of the whole statement, so bind it with a
  separate `let` instead.
- **Waiting**: `thread::park`/`unpark` (spurious wakeups are possible; unparks don't stack) and `Condvar`
  with `Mutex` (`wait` unlocks atomically).
- **Ch. 3 memory ordering**: orderings are `Relaxed`, `Release`, `Acquire`, `AcqRel`, `SeqCst`, and
  **no Consume**, since compilers implement it as acquire. Happens-before comes from spawn/join,
  unlock -> lock, and release-store -> acquire-load that *reads that store*. Relaxed still gives a
  per-variable total modification order. Fences (`fence`, `compiler_fence`) can split a release-store or
  acquire-load. Rust's model is "mostly copied from C++".
- **Misconceptions listed in ch. 3**: stronger ordering does not make data visible faster;
  turning off optimizations doesn't remove the need for ordering; relaxed isn't free under contention;
  `SeqCst` isn't automatically correct and is rarely needed; there's no "release load" or "acquire store".

## Definitions
| Term | Definition |
|---|---|
| total modification order | The single order of all modifications of one atomic variable that all threads agree on |
| poisoning | A `Mutex` state after a panic while locked; `lock()` returns `Err(PoisonError)` |

## Worked examples
- Release/acquire flag publishing data (the `READY` pattern); lazy init with `AtomicPtr` +
  `compare_exchange` (Release on success, Acquire on failure).
- `Mutex` + `Condvar` queue; park/unpark consumer.

## Common misconceptions / pitfalls
- See the ch. 3 list above; plus "`Rc` is fine across threads" (E0277 at compile time).

## Notable quotes (≤ 2, attributed, with page/section)
- (none used - paraphrase only, licence is no-derivatives)

## Conflicts with other sources
- **Guard lifetime in `if let`** (2023, edition-2021 semantics): in **edition 2024** the scrutinee
  temporaries of `if let` are dropped before the `else` branch (S011), though still held through the
  `then` block, and `match` is unchanged. The advice "use a separate `let`" is still correct; only the
  `else`-branch case differs. Index Conflicts #3.

## Usefulness for teaching
D15's main conceptual source and the D08 interior-mutability ladder. Summarize only: no code or diagrams
copied from the book text (the repo code is permissive, but write our own anyway).
