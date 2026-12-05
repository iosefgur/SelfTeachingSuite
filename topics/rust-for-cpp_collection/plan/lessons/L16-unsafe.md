---
id: L16
title: "Unsafe Rust: five superpowers, one contract"
subtopics: [ST21]
minutes: 60
prerequisites: [L15]
---
# Unsafe Rust: five superpowers, one contract

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **list** the five things `unsafe` allows, and what it does *not* switch off;
- **use** raw pointers (`*const T`, `*mut T`, `&raw const`/`&raw mut`) and explain when creating vs dereferencing them is unsafe;
- **compare** Rust's undefined-behaviour list with C/C++'s;
- **wrap** unsafe code in a safe abstraction with a documented `# Safety` contract and `// SAFETY:` comments;
- **apply** the edition-2024 rules: `unsafe_op_in_unsafe_fn`, `static_mut_refs`, unsafe `env::set_var`;
- **describe** what Miri checks (concept only in this course).

## Theory

### What `unsafe` unlocks, and what it doesn't
An `unsafe { … }` block (or `unsafe fn`, `unsafe impl`, `unsafe trait`) allows exactly five extra
operations [S005, S001]:
1. Dereference a raw pointer.
2. Call an `unsafe` function, including foreign (FFI) functions.
3. Access or modify a `static mut`.
4. Implement an `unsafe` trait (such as `Send` or `Sync`).
5. Read a field of a `union`.

Everything else stays on: the borrow checker, type checking, bounds checks on slice indexing, and
overflow checks in debug builds [S005, S002]. `unsafe` doesn't mean "anything goes". It means "I, the
programmer, guarantee the invariants the compiler can't check here". Doing one of the five outside
`unsafe` is **E0133** (probe-verified for a raw-pointer dereference and for calling
`std::env::set_var`, which edition 2024 made unsafe) [S014, S011].

### Raw pointers
- `*const T` and `*mut T` are C pointers: they may be null, dangling or unaligned, they have no lifetime, and they aren't
  tracked by the borrow checker [S005, S016].
- **Creating** one is safe: `&raw const x`, `&raw mut x` (Rust 1.82), `v.as_ptr()`, `ptr::null()`.
  Only **dereferencing** it needs `unsafe` [S012, S005]. `&raw` creates a pointer without first
  creating a reference, which matters for unaligned fields and `static mut`.
- Pointer arithmetic is in elements, as in C: `p.add(i)` (it must stay within the same allocation, or one past its end).

### Undefined behaviour: Rust's list vs C/C++'s
Safe Rust can't cause UB. Unsafe code must avoid it, and the Reference lists the rules [S010, S016]:
- **The same as C/C++:** data races; dereferencing dangling, null or misaligned pointers; reading
  uninitialized memory; calling a function through the wrong ABI.
- **Stricter than C/C++:**
  - breaking the **aliasing rules for references**: a `&mut T` must be unique, and data behind a `&T`
    mustn't change, except inside `UnsafeCell`;
  - producing an **invalid value**: a `bool` that isn't 0 or 1, a `char` that isn't a valid scalar
    value, a null reference or `Box`, an enum with an invalid tag.

  The aliasing rules are much stronger than C's strict aliasing [C++: cpp-for-c-programmers/S011],
  which is why converting raw pointers to references needs care.
- **Not UB in Rust:**
  - integer overflow: it panics in debug builds and wraps in release;
  - out-of-bounds indexing of a slice: it panics;
  - leaking memory (`mem::forget` is safe).

The Rustonomicon's point: the *unsafe* code is responsible, but its soundness can depend on the
*safe* code around it in the same module, for example on the field invariants a safe method keeps.
So the boundary of trust is the module, not the `unsafe` block [S016].

▶ Check: L16-Q1, L16-Q2

### Safe abstractions and the contract
The standard pattern: a small `unsafe` core behind a safe API that makes misuse impossible
[S005, S002]. The book's example is `split_at_mut`. Safe Rust can't hand out two `&mut` into one slice,
but splitting at `mid` produces two **disjoint** halves, and the function proves it with an
`assert!(mid <= len)` before building them with `slice::from_raw_parts_mut`.

Conventions, checked by Clippy and expected in reviews [S002, S024]:
- `unsafe fn` has a `/// # Safety` doc section stating what the *caller* must guarantee.
- Every `unsafe { }` block has a `// SAFETY:` comment explaining why the guarantee holds *here*.

**Edition 2024 changes** [S011] (all probe-verified):
- `unsafe_op_in_unsafe_fn` now **warns**: the body of an `unsafe fn` is no longer one big unsafe
  block. Wrap each unsafe operation in its own `unsafe { }`. The warning is shown as
  `warning[E0133]`.
- `static_mut_refs` is **deny**: taking `&COUNT` or `&mut COUNT` of a `static mut` is an error
  ("creating a shared reference to mutable static", no E-code). Prefer an atomic or a `Mutex` in a
  `static`. If you really must, use `&raw const COUNT`.
- `std::env::set_var` and `remove_var` are now `unsafe fn`s (they race with other threads reading the
  environment).

### `unsafe impl Send` / `Sync`
A type holding raw pointers isn't `Send` or `Sync` automatically. If you know it's safe (say, it owns
its allocation exclusively, like `Vec`), you write `unsafe impl Send for MyBuf {}`. That's a promise
the compiler can't check, and getting it wrong reintroduces data races [S005, S016].

### Checking unsafe code: Miri (concept only)
**Miri** is an interpreter for Rust's mid-level IR that detects many kinds of UB at run time [S025]:
- out-of-bounds and use-after-free accesses;
- invalid values;
- violations of the aliasing rules, checked against the experimental Stacked Borrows or Tree Borrows models;
- data races;
- memory leaks.

It needs the nightly toolchain (`cargo +nightly miri test`); on this course's stable install,
`cargo miri` reports that the component isn't available, so Miri is **concept-only** here. It checks only the paths your tests execute,
and it stops with an "unsupported operation" error when the program calls a foreign function; it
does not skip the call [S025]. In C++ terms, it's closest to ASan + UBSan + TSan, but it works from
the language's own semantics.

▶ Check: L16-Q3

## Worked examples

### 1. Raw pointers, a safe abstraction, an unsafe fn with a contract
```rust
use std::slice;

fn split_at_mut(v: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = v.len();
    assert!(mid <= len);
    let p = v.as_mut_ptr();
    // SAFETY: [0, mid) and [mid, len) don't overlap and lie inside `v`,
    // whose exclusive borrow lasts as long as the two results.
    unsafe { (slice::from_raw_parts_mut(p, mid), slice::from_raw_parts_mut(p.add(mid), len - mid)) }
}

/// # Safety
/// `p` must be non-null, aligned, and point to an initialized `i32`.
unsafe fn read_twice(p: *const i32) -> i32 {
    // Edition 2024: each unsafe operation gets its own block, even inside an unsafe fn.
    // SAFETY: guaranteed by the caller (see the contract above).
    let a = unsafe { *p };
    // SAFETY: as above.
    let b = unsafe { p.read() };
    a + b
}

static mut CALLS: u32 = 0;

fn bump() -> u32 {
    // SAFETY: single-threaded program, and no reference to CALLS is created
    // (`&CALLS` would be rejected by the static_mut_refs lint).
    unsafe {
        CALLS += 1;
        CALLS
    }
}

fn main() {
    let mut x = 10;
    let p = &raw mut x; // creating raw pointers is safe
    let q = &raw const x;
    // SAFETY: p and q point to the live local x, and no reference to x is used meanwhile.
    unsafe {
        *p += 1;
        println!("{}", *q);
    }
    // SAFETY: &x is a valid, aligned pointer to an initialized i32.
    println!("{}", unsafe { read_twice(&x) });

    let mut arr = [1, 2, 3, 4, 5];
    let (a, b) = split_at_mut(&mut arr, 2);
    a[0] = 100;
    b[0] = 300;
    println!("{:?}", arr);

    bump();
    println!("calls = {}", bump());
    println!("{}", std::ptr::null::<i32>().is_null());
}
```
`static mut` appears here only to show the rule. In real code, `static CALLS: AtomicU32` needs no
`unsafe` at all.

## Common misconceptions
- "`unsafe` turns off the borrow checker." It doesn't; it allows five specific operations [S005].
- "Creating a raw pointer is unsafe." Only dereferencing it is [S005].
- "Unsafe Rust is as permissive as C." Its reference rules are stricter (aliasing, valid values), so naive C-style code can be UB [S010, S016].
- "An `unsafe fn` body is one unsafe block." Not in edition 2024 style: `unsafe_op_in_unsafe_fn` warns [S011].
- "Miri skips C calls." It stops with "unsupported operation" [S025].

## Summary
- Five capabilities: raw deref, unsafe calls, `static mut`, unsafe traits, union fields. Outside `unsafe`: E0133.
- Raw pointers: creating is safe (`&raw const`/`&raw mut`), dereferencing is unsafe.
- Rust UB includes broken reference aliasing and invalid values; overflow and OOB indexing are not UB.
- Safe abstraction = small unsafe core + checks + `# Safety` docs + `// SAFETY:` comments; soundness is a module-level property.
- Edition 2024: `unsafe_op_in_unsafe_fn` warns, `static_mut_refs` denies, `set_var` is unsafe. Miri checks UB on nightly.

## Check questions

### L16-Q1
- subtopic: ST21
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let x = 5;
      let p = &raw const x;
      println!("{}", *p);
  }
  ```
- accept: E0133 | e0133
- answer: **E0133**: dereferencing a raw pointer requires an `unsafe` block (probe-verified) [S014]. Creating `p` with `&raw const` is fine; the `*p` needs `unsafe { *p }` with a `// SAFETY:` comment [S005].
- grading: 1 = E0133. 0 = otherwise.

### L16-Q2
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: Which of these is undefined behaviour in Rust (but would be fine, or at least defined, in C)?
- options: A) `let x: u8 = 255; let y = x.wrapping_add(1);` B) In `unsafe`, creating two live `&mut i32` to the same variable from one raw pointer and writing through both C) `std::mem::forget(vec![1, 2, 3])`, which leaks the allocation D) Indexing `v[10]` on a 3-element `Vec`
- answer: B
- grading: 1 = B: two simultaneously live `&mut` to the same place break the uniqueness rule for references, which is UB even if the writes look harmless; C has no such rule for plain pointers [S010, S016] [C++: cpp-for-c-programmers/S011]. A is defined wrapping. C is safe (leaks aren't UB). D panics, which is defined behaviour.

### L16-Q3
- subtopic: ST21
- type: short
- difficulty: 2
- question: Edition 2024. This is rejected with "creating a shared reference to mutable static". There's no E-code. Which lint (deny by default in edition 2024) produces it?
  ```text
  static mut COUNT: u32 = 0;
  fn main() {
      unsafe {
          COUNT += 1;
          let r = &COUNT;
          println!("{r}");
      }
  }
  ```
- accept: static_mut_refs | static-mut-refs | #[deny(static_mut_refs)]
- answer: **`static_mut_refs`**, deny by default in edition 2024 (probe-verified, no E-code) [S011]. References to a `static mut` are almost impossible to use soundly, because any other access while the reference lives is UB. Use an `AtomicU32` or a `Mutex` in a plain `static`; if you must, read through `&raw const COUNT`.
- grading: 1 = `static_mut_refs`. 0.5 = "mutable static references are denied in 2024" without the lint name. 0 = an invented E-code.

### L16-Q4
- subtopic: ST21
- type: exercise
- difficulty: 3
- language: rust
- question: Write two small safe abstractions over unsafe code. (1) `fn first_and_last_mut(v: &mut [i32]) -> Option<(&mut i32, &mut i32)>`, returning `None` for fewer than 2 elements, and otherwise building both references from `v.as_mut_ptr()`. (2) `unsafe fn sum_raw(p: *const i32, len: usize) -> i32` with a `/// # Safety` section, and a safe `fn sum(v: &[i32]) -> i32` that calls it. Every `unsafe` block gets a `// SAFETY:` comment, and the program must compile without warnings (edition 2024).
- starter:
  ```rust
  fn first_and_last_mut(v: &mut [i32]) -> Option<(&mut i32, &mut i32)> {
      todo!()
  }

  // /// # Safety ...
  // unsafe fn sum_raw(p: *const i32, len: usize) -> i32
  // fn sum(v: &[i32]) -> i32

  fn main() {
      let mut a = [1, 2, 3, 4];
      if let Some((f, l)) = first_and_last_mut(&mut a) {
          std::mem::swap(f, l);
      }
      println!("{:?} {}", a, first_and_last_mut(&mut [7]).is_none());
      println!("{} {}", sum(&a), sum(&[]));
  }
  ```
- expected:
  ```
  [4, 2, 3, 1] true
  10 0
  ```
- solution:
  ```rust
  fn first_and_last_mut(v: &mut [i32]) -> Option<(&mut i32, &mut i32)> {
      let len = v.len();
      if len < 2 {
          return None;
      }
      let p = v.as_mut_ptr();
      // SAFETY: len >= 2, so indices 0 and len - 1 are distinct and in bounds;
      // the exclusive borrow of `v` covers both results.
      unsafe { Some((&mut *p, &mut *p.add(len - 1))) }
  }

  /// # Safety
  /// `p` must point to `len` initialized, consecutive `i32`s that stay valid during the call.
  unsafe fn sum_raw(p: *const i32, len: usize) -> i32 {
      let mut total = 0;
      for i in 0..len {
          // SAFETY: i < len, so p.add(i) is in bounds per the contract.
          total += unsafe { *p.add(i) };
      }
      total
  }

  fn sum(v: &[i32]) -> i32 {
      // SAFETY: a slice's pointer and length describe exactly its initialized elements.
      unsafe { sum_raw(v.as_ptr(), v.len()) }
  }

  fn main() {
      let mut a = [1, 2, 3, 4];
      if let Some((f, l)) = first_and_last_mut(&mut a) {
          std::mem::swap(f, l);
      }
      println!("{:?} {}", a, first_and_last_mut(&mut [7]).is_none());
      println!("{} {}", sum(&a), sum(&[]));
  }
  ```
- answer: The length check is what makes the two `&mut` disjoint, so the safe signature can't be misused [S005, S016]. `sum_raw`'s contract moves the burden to its caller; the safe `sum` discharges it because a slice always describes valid memory. In edition 2024 the dereference inside `sum_raw` needs its own `unsafe` block, or you get the `unsafe_op_in_unsafe_fn` warning [S011]. (In production, safe code does both jobs: `split_first_mut` + `last_mut`, and `iter().sum()`. Unsafe is for when no safe API exists.)
- grading: 1 = exact output, no warnings, length check before creating the references, `# Safety` and `SAFETY:` comments. 0.5 = exact output but missing contract/comments, or the `unsafe_op_in_unsafe_fn` warning left in. 0 = wrong output, doesn't compile, or creates overlapping `&mut` for a 1-element slice.
