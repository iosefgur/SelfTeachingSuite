---
id: S016
title: "The Rustonomicon - The Dark Arts of Unsafe Rust"
authors: "The Rust Project (rust-lang/nomicon)"
type: book
location: "https://doc.rust-lang.org/nomicon/ ; raw chapters from github.com/rust-lang/nomicon master (SUMMARY.md, what-unsafe-does, send-and-sync, atomics, constructors, leaking, ffi, other-reprs) fetched 2026-12-04"
published: "living; 'Code in the book uses the Rust 2024 edition unless noted otherwise'; self-described as incomplete"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (repo has LICENSE-MIT and LICENSE-APACHE)."
subtopics: ["D03 No copy/move constructors", "D04 Leaking, destructors", "D07 Data layout", "D15 Send/Sync, atomics", "D16 Unsafe", "D17 FFI, repr(C), unwinding across FFI"]
---
## Overview
The official advanced guide to unsafe Rust: layout, ownership internals, variance, uninitialized memory,
unwinding, concurrency, implementing `Vec` and `Arc`, FFI. It complements the Reference (S010) by showing
how the pieces combine. Its intro warns that the book is incomplete and partly outdated.

## Structure (SUMMARY.md)
Meet Safe and Unsafe (what unsafe can do, working with unsafe); Data Layout (repr(Rust), exotically sized
types, other reprs); Ownership (references, aliasing, lifetimes, limits, elision, unbounded lifetimes,
HRTB, subtyping & variance, drop check, `PhantomData`, splitting borrows); Type Conversions (coercions,
dot operator, casts, transmutes); Uninitialized Memory (checked, drop flags, unchecked); OBRM
(constructors, destructors, leaking); Unwinding (exception safety, poisoning); Concurrency (races,
Send/Sync, atomics); Implementing Vec; Implementing Arc and Mutex; FFI; Beneath std (`#[panic_handler]`).

## Key concepts
- **What unsafe adds**: deref raw pointers; call `unsafe` fns (incl. C functions, intrinsics, raw
  allocator); implement `unsafe` traits; access/modify mutable statics; access union fields. The list of
  UB is short compared with C: dangling or unaligned derefs, aliasing violations, wrong call/unwind ABI, data
  races, unsupported target features, and invalid values.
- **Constructors** (OBRM): unlike C++, Rust has no built-in kinds of constructor (no copy, default,
  assignment or move constructors). There's one way to build a value (the struct/enum literal), and every
  "constructor" is just a function. Types may not care about their address: every value can be
  memcopied, so on-stack intrusive lists aren't possible in safe Rust. `Clone` is the "moral equivalent
  of a copy constructor" but is never implicit; `Copy` is a bitwise `Clone`.
- **Leaking**: Rust doesn't guarantee destructors run. `mem::forget` is safe, so unsafe code must
  not rely on `Drop` for soundness ("leakpocalypse").
- **Send and Sync**: `T: Sync` iff `&T: Send`. Both are unsafe auto traits. Raw pointers are neither
  (a deliberate lint so containing types aren't auto-thread-safe), `UnsafeCell` (hence `Cell`/`RefCell`)
  isn't `Sync`, and `Rc` is neither.
- **Atomics**: Rust "pretty blatantly just inherits the memory model for atomics from C++20". It
  explicitly does not expose consume.
- **Other reprs**: `repr(C)` for FFI and layout control. An empty `repr(C)` struct is zero-sized, which
  differs from C++, where an empty type occupies a byte.
- **FFI chapter** (edition 2024 syntax): `#[link(name = ..)] unsafe extern "C" { .. }`; build a safe
  interface around raw-pointer C APIs (snappy example); callbacks from C to Rust; exporting Rust with
  `#[unsafe(no_mangle)] pub extern "C" fn`; `extern "stdcall"` etc. on Windows; nullable pointers via
  `Option<extern "C" fn>`; **unwinding**: use the `"C-unwind"` ABI when Rust panics or C++ exceptions
  may cross the boundary. Unwinding through plain `"C"` is not allowed.

## Definitions
| Term | Definition |
|---|---|
| soundness | Safe code can never cause UB, whatever it does with an API |
| `"C-unwind"` ABI | C calling convention that permits unwinding (panics/exceptions) to cross |
| drop check | The borrow-checker rule that a value's destructor may not see dangling borrowed data |

## Worked examples
- snappy FFI: raw `extern` declarations, then a safe Rust wrapper (`validate_compressed_buffer`,
  `compress` with `Vec::with_capacity` + `set_len`) - model for the D17 lab.
- Implementing `Vec` and `Arc` - optional reading for advanced students (D16).

## Common misconceptions / pitfalls
- "Rust guarantees no leaks" - leaks are safe; cycles and `mem::forget` exist.
- "Unwinding through `extern "C"` is fine" - use `"C-unwind"` or catch the panic at the boundary.

## Notable quotes (≤ 2, attributed, with page/section)
- "Unlike C++, Rust does not come with a slew of built-in kinds of constructor." (OBRM, Constructors)
- "Rust pretty blatantly just inherits the memory model for atomics from C++20." (Concurrency, Atomics)

## Conflicts with other sources
- none (it agrees with S009 and S017 on the C++20 model without consume).

## Usefulness for teaching
The authority for D16-D17 and part of D15. It's too deep to teach from directly, so use it for selected
facts and the snappy FFI pattern.
