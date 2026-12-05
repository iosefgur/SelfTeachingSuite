---
id: L01
title: "Compile in 10 minutes: Cargo, rustc and syntax habits rewired"
subtopics: [ST01, ST02]
minutes: 60
prerequisites: []
---
# Compile in 10 minutes: Cargo, rustc and syntax habits rewired

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **map** a CMake + vcpkg/Conan + clang-format/clang-tidy workflow to `cargo new/check/build/run/test/fmt/clippy`;
- **explain** what Cargo.toml, Cargo.lock and an *edition* are, and why a Rust project has no headers;
- **declare** immutable and mutable bindings, shadow a name, and choose between `const` and `static`;
- **predict** what Rust does with mixed integer types, overflow and `as` casts, where C and C++ would promote, convert or invoke UB.

## Theory

### Cargo replaces CMake, the package manager and half your scripts
In C++ you assemble a build from separate tools: CMake or Make generates the build, Ninja or MSBuild runs
it, vcpkg or Conan fetches libraries, and clang-format and clang-tidy are bolted on. Cargo is one tool
for all of it: it builds, resolves and downloads dependencies (*crates* from crates.io), runs tests,
formats and lints [S003, S005].

| C/C++ habit | Cargo |
|---|---|
| `CMakeLists.txt` + `vcpkg.json` | `Cargo.toml` (the *manifest*: package name, edition, dependency version requirements) |
| a lock file / pinned commits | `Cargo.lock` (exact resolved versions; generated, never hand-edited) [S021] |
| `cmake -B build && cmake --build build` | `cargo build` (debug profile, output in `target\debug\`) |
| `-O2` / Release config | `cargo build --release` (output in `target\release\`) [S021] |
| "does it even compile?" | `cargo check` (type-checks and borrow-checks, writes no binary; the fastest loop) [S005] |
| ctest / GoogleTest | `cargo test` (built in; L13) |
| clang-format / clang-tidy | `cargo fmt` / `cargo clippy` [S022] |

A Cargo.toml lists version **requirements**; Cargo.lock records the exact versions that were chosen, so
everybody builds the same thing. When in doubt, commit Cargo.lock [S021].

There are **no header files**. A crate is compiled as a whole; items can be used before they are
declared, so there are no forward declarations, include guards or `#pragma once`, and modules replace
`#include` (L13) [S004]. The C++ problems headers cause, duplicated declarations and ODR violations,
don't arise [C++: cpp-for-c-programmers/S013].

▶ Check: L01-Q1

### Editions, rustc and the Run button
An **edition** is a per-crate, opt-in set of language changes, chosen in Cargo.toml (`edition = "2024"`).
Crates of different editions link together, and `cargo fix --edition` migrates most code [S011]. Edition
2024 shipped with **Rust 1.85** (2025-02-20) [S012]. On this course's toolchain `cargo new` writes
`edition = "2024"` (probe-verified; see Lab 0).

Cargo drives the compiler `rustc`; you can call it yourself. Plain `rustc` has different defaults from
Cargo [S026]:
- `--edition` defaults to **2015** if you leave it out, which is why the Study App's Run button passes
  `--edition 2024`;
- `-C opt-level` defaults to 0, and at opt-level 0 *debug assertions* and *overflow checks* are on;
- `-O` means `-C opt-level=3`, which switches both off.

The Run button compiles one file with `rustc --edition 2024 -C debuginfo=0 -C opt-level=0 main.rs`: std
only, no crates, and it needs `fn main`. Anything that needs Cargo is an evidence lab in a throwaway
folder.

Much Rust code on the web is edition 2021 or older. This course writes 2024 code only and shows older
syntax as "what you'll see in older code" [S011].

▶ Check: L01-Q2

### Bindings: immutable by default
C++ makes everything mutable unless you write `const`. Rust flips the default: `let x = 5;` is
immutable, and assigning to it again is error **E0384**. Write `let mut x = 5;` when you mean to
mutate [S005, S014]. The compiler warns about a `mut` that is never used, so `mut` in Rust code is a
signal that something changes.

**Shadowing** declares a *new* binding with the same name, possibly of another type:
`let n = n.trim();` then `let n: i32 = n.parse().unwrap();`. The old value is still there, just no
longer nameable. This replaces the C habit of `buf`, `buf2`, `buf_trimmed` [S005].

`const` and `static` are the two kinds of global item [S001, S004]:
- `const MAX: usize = 4096;` is like `constexpr`: a compile-time value inlined at every use, with no
  fixed address. Use it for `#define` constants too.
- `static NAME: &str = "x";` is like a C++ global: one object, one address, lives for the whole program.
  A mutable `static mut` needs `unsafe`, and edition 2024 denies references to it (L16) [S011].

Rust has no constructor-ordering problem for statics: a `static` must be initialized by a constant
expression, and runtime-initialized globals use `LazyLock`/`OnceLock` (L15) [S004].

### Integers: exact sizes, no promotion, no implicit conversion
Integer types say their size: `i8 i16 i32 i64 i128`, `u8 … u128`, and `isize`/`usize` (pointer-sized,
like `intptr_t`/`size_t`; indexes are `usize`). An unsuffixed literal defaults to `i32` [S018].

What disappears from C/C++ [S018, S003]:
- **No integer promotion.** `u8 + u8` is a `u8` addition, not an `int` one.
- **No implicit conversion**, not even widening or signed/unsigned. `a_i32 + b_i64` doesn't compile
  (E0308, plus E0277 "cannot add `i64` to `i32`" on this toolchain), and passing an `i32` where a
  `usize` is expected is E0308. You convert explicitly.

**Overflow is never undefined behaviour** [S010]. In C and C++, signed overflow is UB. In Rust:
- with debug assertions on (Cargo `dev`, the Run button) arithmetic overflow **must panic**;
- with them off (Cargo `release` by default) it **wraps** in two's complement [S010, S021, S026];
- `i32::MIN / -1` is checked even with overflow checks off [S010];
- overflow in a constant expression (`let x: u8 = 255 + 1;`) is a compile error from the deny-by-default
  lint `arithmetic_overflow` (probe-verified).

When wrapping or saturation is what you want, say so: `wrapping_add`, `checked_add` (returns `None` on
overflow), `saturating_add`, `overflowing_add` (value plus a flag) [S001, S010].

▶ Check: L01-Q3

### `as` casts, and the safer alternative
`as` is Rust's numeric cast. It never fails and never invokes UB, but it can lose information [S010]:
- int → int **truncates** or extends: `300_i32 as u8 == 44`, `-1_i32 as u32 == 4294967295`;
- float → int **saturates**: `3.9 as i32 == 3`, `1e20 as i32 == i32::MAX`, and `NaN as i32 == 0`.
  In C, an out-of-range float-to-int conversion is UB, so "`as` is exactly a C cast" is only
  approximately true [S010, S018].

When a value might not fit, use the checked conversion: `u8::try_from(x)` returns `Ok(value)` or
`Err(...)` instead of silently truncating [S004]. (`Result` gets its full lesson in L11; for now,
`match` on `Ok`/`Err` or call `unwrap`.) Lossless widening has `From`: `i64::from(x_i32)`. The four C++
casts map as follows [S004] [C++: cpp-for-c-programmers/S031]: numeric `static_cast` → `as`, `From` or
`TryFrom`; `const_cast` has no equivalent; `reinterpret_cast` → `unsafe` `transmute` (rarely
right); `dynamic_cast` → `match` on an enum (L09–L11).

▶ Check: L01-Q4

## Worked examples

### 1. Casts and explicit overflow policies
```rust
fn main() {
    let big: i32 = 300;
    let neg: i32 = -1;
    println!("300 as u8   = {}", big as u8); // truncates: 300 - 256
    println!("-1 as u32   = {}", neg as u32); // same bits, reinterpreted
    println!("3.9 as i32  = {}", 3.9_f64 as i32); // towards zero
    println!("NaN as i32  = {}", f64::NAN as i32); // saturating, never UB
    println!("1e20 is MAX = {}", 1e20_f64 as i32 == i32::MAX);

    let x: u8 = 255;
    println!("wrapping    = {}", x.wrapping_add(1));
    println!("checked     = {:?}", x.checked_add(1));
    println!("saturating  = {}", x.saturating_add(1));
    println!("overflowing = {:?}", x.overflowing_add(1));

    match u8::try_from(big) {
        Ok(v) => println!("fits: {v}"),
        Err(_) => println!("300 does not fit in a u8"),
    }
    let wide: i64 = i64::from(neg); // lossless widening
    println!("widened     = {wide}");
}
```
Output: `44`, `4294967295`, `3`, `0`, `true`, `0`, `None`, `255`, `(0, true)`, the "does not fit"
line, and `-1`.

### 2. Shadowing, `const` and `static`
```rust
const MAX_USERS: usize = 4 * 1024; // like constexpr: inlined at each use
static GREETING: &str = "hello"; // one object with one address, like a C++ global

fn main() {
    let input = "  42 ";
    let input = input.trim(); // a new binding shadows the old one
    let input: i32 = input.parse().unwrap(); // and may even change the type
    let mut total = input; // mut: we are going to change it
    total += 8;
    println!("{GREETING}: {total} of {MAX_USERS}");
}
```
`{GREETING}` inside the format string captures the name directly (Rust 1.58+) [S012].

### 3. Overflow in the Run button (Try it: this one panics on purpose)
```rust
fn add(a: u8, b: u8) -> u8 {
    a + b // with overflow checks on, 200 + 100 panics
}

fn main() {
    println!("{}", add(200, 50));
    println!("{}", add(200, 100)); // panics: attempt to add with overflow
}
```
The Run button compiles at opt-level 0, so overflow checks are on and the second call panics (exit
code 101) [S026, S010]. Compile the same file with `rustc -O` and it prints `44` instead: the addition
wraps. Neither is UB. The values come in as function arguments on purpose: a constant `200u8 + 100`
would be rejected at compile time by the `arithmetic_overflow` lint.

## Common misconceptions
- "Release builds still check overflow." By default they don't; set `overflow-checks = true` in
  `[profile.release]` if you want it [S021].
- "Integer overflow in Rust is UB, like in C." Never: it panics or wraps [S010].
- "`as` is checked." It truncates and saturates silently; use `TryFrom` when a value may not fit [S004].
- "`const` and `static` are the same thing." `const` is inlined and has no address; `static` is one
  object [S001].
- "`rustc` uses the newest edition." Without `--edition` it uses 2015 [S026].

## Summary
- Cargo = build system + package manager + test runner + formatter + linter; Cargo.toml has the
  requirements, Cargo.lock the exact versions.
- No headers: a crate compiles as a unit; modules replace `#include`.
- Bindings are immutable unless `mut`; shadowing makes a new binding; `const` ≈ `constexpr`, `static` ≈ global.
- Exact-size integers, no promotion, no implicit conversions; overflow panics (debug/Run) or wraps
  (release), never UB.
- `as` truncates and saturates; prefer `From`/`TryFrom`.

## Lab 0: Your first Cargo project (evidence, ~10 min)
**Prerequisites:** `cargo --version` and `rustc --version` print 1.100.1 in PowerShell.

Setup (PowerShell):
```powershell
New-Item -ItemType Directory -Force $env:USERPROFILE\rust-labs | Out-Null
cd $env:USERPROFILE\rust-labs
cargo new lab-0
cd lab-0
```

Steps:
1. `Get-Content Cargo.toml`. Expected: `[package]` with `name = "lab-0"`, `version = "0.1.0"`,
   `edition = "2024"`, and an empty `[dependencies]` table. **Evidence (a).**
2. `cargo run`. Expected: Cargo compiles in the `dev` profile and prints `Hello, world!`.
3. `cargo build --release`, then `Get-ChildItem target\debug\lab-0.exe, target\release\lab-0.exe`.
   Expected: two executables in two folders, one per profile [S021]. **Evidence (b).**
4. Replace `src\main.rs` with:
   ```text
   fn main() {
       let v = vec![1, 2, 3];
       println!("empty? {}", v.len() == 0);
   }
   ```
   and run `cargo clippy`. Expected: style warnings. On 1.100.1 Clippy suggests `v.is_empty()`
   (`clippy::len_zero`) and points out the needless `vec!` [S022]. **Evidence (c).**
5. Change the first line to `fn  main(){` (two spaces, no space before `{`) and run `cargo fmt --check`.
   Expected: a diff showing the formatted line and no change to the file. Then run `cargo fmt` and
   check that the file was fixed [S022]. **Evidence (d).**

Evidence to paste (L01-Q5): Cargo.toml; the two `.exe` paths; the first Clippy warning (lint name and
suggestion); the `cargo fmt --check` diff; 2–4 sentences of interpretation.

Cleanup:
```powershell
cd $env:USERPROFILE\rust-labs
Remove-Item -Recurse -Force lab-0
```

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: A teammate wants the CI build to use exactly the same dependency versions as your machine. Which file pins those exact versions in a Cargo project?
- options: A) Cargo.toml, because it lists the dependencies B) Cargo.lock, which records the resolved versions C) `target\debug\deps`, the compiled dependency cache D) None: Cargo always downloads the newest compatible version on every build
- answer: B
- grading: 1 = B. Cargo.toml states version *requirements*; Cargo.lock records the exact resolved versions and sources and is generated, not hand-edited; committing it makes builds reproducible [S021]. A confuses requirements with resolution; C is build output; D is what would happen *without* a lock file.

### L01-Q2
- subtopic: ST01
- type: short
- difficulty: 2
- question: You save a Rust file that uses an edition-2024 feature and compile it with plain `rustc main.rs`, without any `--edition` flag. Which edition does rustc compile it as?
- accept: 2015 | edition 2015 | rust 2015 | the 2015 edition
- answer: 2015. rustc's `--edition` defaults to 2015 when it is not given; Cargo hides this by writing the edition into Cargo.toml, and the Study App passes `--edition 2024` explicitly [S026].
- grading: 1 = 2015. 0 = 2024 or 2021 (assumes rustc picks the newest edition).

### L01-Q3
- subtopic: ST02
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code(s) and fix it so that `total` is an `i64`.
  ```text
  fn main() {
      let count: i32 = 40;
      let bytes: i64 = 2;
      let total = count + bytes;
      println!("{total}");
  }
  ```
- answer: It doesn't compile: Rust has no implicit integer conversion or promotion, so `i32 + i64` is rejected with **E0308** (mismatched types), reported together with **E0277** ("cannot add `i64` to `i32`") on this toolchain (probe-verified) [S018, S014]. Fix: widen explicitly and losslessly, `let total = i64::from(count) + bytes;` (or `count as i64 + bytes`, which is also lossless here) [S004].
- grading: 1 = "doesn't compile", E0308 (E0277 also accepted), reason = no implicit conversion, and an explicit widening fix. 0.5 = correct reason and fix without a code, or a code without the reason. 0 = says it compiles and promotes like C.

### L01-Q4
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: rust
- question: Four sensor readings are stored as `u8`. Their sum (270) doesn't fit in a `u8`. Complete the program so that it prints the sum computed four ways: with wrapping arithmetic, with saturating arithmetic, with checked arithmetic (printing the `Option` with `{:?}`, which becomes `None` once any step overflows), and widened to `u32` (no overflow possible). Don't use `as` for the `u32` sum; use `u32::from`.
- starter:
  ```rust
  fn main() {
      let readings: [u8; 4] = [100, 90, 50, 30];
      let mut wrapping: u8 = 0;
      let mut saturating: u8 = 0;
      let mut checked: Option<u8> = Some(0);
      let mut wide: u32 = 0;
      for r in readings {
          // your code: update all four
      }
      println!("wrapping={wrapping}");
      println!("saturating={saturating}");
      println!("checked={checked:?}");
      println!("wide={wide}");
  }
  ```
- expected:
  ```
  wrapping=14
  saturating=255
  checked=None
  wide=270
  ```
- solution:
  ```rust
  fn main() {
      let readings: [u8; 4] = [100, 90, 50, 30];
      let mut wrapping: u8 = 0;
      let mut saturating: u8 = 0;
      let mut checked: Option<u8> = Some(0);
      let mut wide: u32 = 0;
      for r in readings {
          wrapping = wrapping.wrapping_add(r);
          saturating = saturating.saturating_add(r);
          checked = match checked {
              Some(sum) => sum.checked_add(r),
              None => None,
          };
          wide += u32::from(r);
      }
      println!("wrapping={wrapping}");
      println!("saturating={saturating}");
      println!("checked={checked:?}");
      println!("wide={wide}");
  }
  ```
- answer: Use `wrapping_add`, `saturating_add`, `checked_add` (keeping `None` once it appears; `checked.and_then(|s| s.checked_add(r))` is the short form you'll meet in L11) and `u32::from(r)`. 270 wraps to 14, saturates at 255, and the checked sum becomes `None` on the third reading [S001, S010].
- grading: 1 = correct output using the explicit methods and `u32::from`. 0.5 = correct output but a plain `+` on `u8` guarded by manual comparisons, or `as u32`. 0 = panics (plain `+` overflow in the Run button) or wrong output.

### L01-Q5
- subtopic: ST01
- type: exercise
- difficulty: 2
- question: Lab 0 evidence. Paste (a) your Cargo.toml, (b) the paths of the debug and release executables, (c) the first Clippy warning (lint name and suggestion), (d) the `cargo fmt --check` diff. Then explain in 2–4 sentences: which file states the edition and why plain `rustc` needs a flag instead; what the two profiles are for; which C++ tools Clippy and rustfmt replace.
- answer: (a) Cargo.toml with `edition = "2024"` (the `cargo new` default on 1.100.1) and an empty `[dependencies]`. (b) `...\lab-0\target\debug\lab-0.exe` and `...\target\release\lab-0.exe`. (c) A style warning such as `clippy::len_zero` suggesting `v.is_empty()` (a `useless_vec` note may also appear). (d) A diff from `fn  main(){` to `fn main() {`. Interpretation: Cargo passes the manifest's edition to rustc, which otherwise defaults to 2015 [S026, S011]; `dev` is unoptimized with debug assertions and overflow checks, `release` is optimized without them [S021]; Clippy ≈ clang-tidy and rustfmt ≈ clang-format, built in [S022].
- grading: Lab rubric (lesson_specs.md). 1 = all four items, consistent paths, and the three interpretation points. 0.5 = an item missing or the interpretation missing or partly wrong (e.g. "release also checks overflow"). 0 = no evidence or invented output (e.g. an edition other than 2024 from `cargo new` on 1.100.1).
