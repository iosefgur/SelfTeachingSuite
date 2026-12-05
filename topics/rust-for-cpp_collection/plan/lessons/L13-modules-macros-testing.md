---
id: L13
title: "Modules, macros and testing: life without headers and the preprocessor"
subtopics: [ST17, ST18]
minutes: 60
prerequisites: [L12]
---
# Modules, macros and testing: life without headers and the preprocessor

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **organize** code into modules and files, and control visibility with `pub`, `pub(crate)` and `pub(super)`;
- **map** `#include`, `using namespace`, `friend`, `protected` and `#ifdef` to their Rust counterparts (or explain their absence);
- **write** `macro_rules!` macros and explain why they avoid the classic `#define` pitfalls;
- **write** unit tests, integration tests, doc tests and `#[should_panic]` tests, and read `cargo test` output (Lab T).

## Theory

### No headers: crates and modules
A **crate** is one compilation unit: a library or a binary. Inside it, **modules** form a tree that
gives both namespacing and privacy [S005, S001]:
- `mod net { … }` declares an inline module. `mod net;` tells the compiler to load `net.rs` (or
  `net/mod.rs`). There is no textual `#include`: each module is compiled once, as part of the crate,
  so there are no include guards, no ODR violations from mismatched headers, and no declaration that
  can drift from its definition [S003, S004] [C++: cpp-for-c-programmers/S013].
- Items are **private by default**, visible only in their own module and its children (probe-verified:
  a child module can call its parent's private function through `super::`).
- `pub` makes an item visible to the parent and beyond. `pub(crate)` limits it to this crate, roughly
  "internal linkage for the library", and `pub(super)` limits it to the parent module [S005].
- A `pub struct` can still have **private fields**. Outside the module you can't read them (**E0616**)
  or build the struct with a literal (**E0451**); calling a private function is **E0603** (all
  probe-verified) [S014]. This is how invariants are protected, as with `private:` members in C++.
- There's no `friend` and no `protected`. Privacy follows the module, not the type. Code that needs
  access goes in the same module or a child; there's no inheritance, so `protected` has nothing to
  protect [S004, S007].

### `use` is not `using namespace`
`use std::collections::HashMap;` brings one name into scope. It's closer to a `using` declaration than
to `using namespace std;` [C++: cpp-for-c-programmers/S016]. Glob imports (`use foo::*;`) exist but
are discouraged except for preludes and in test modules. Paths start at `crate::`, `self::` or
`super::`, or at an external crate name [S005]. `pub use` re-exports an item, so a library can show a
flat public API while keeping a deep internal module tree [S005].

### `#[cfg]` instead of `#ifdef`
Conditional compilation is an attribute on an item or a statement, not a textual preprocessor block
[S004, S008]:
- `#[cfg(target_os = "windows")]` or `#[cfg(not(debug_assertions))]` keeps or removes the next item.
- `cfg!(…)` is a macro that evaluates to `true` or `false`. Both branches must still compile.
- `#[cfg(test)]` code exists only in `cargo test` builds.
- Cargo **features** set `cfg(feature = "…")` from `Cargo.toml` (L14).

The code removed by `#[cfg]` must still parse, and attributes can't cut an expression in half, so
the `#ifdef` spaghetti of half-open braces can't happen.

▶ Check: L13-Q1

### `macro_rules!`: macros that work on syntax trees
A `macro_rules!` macro matches **token patterns** with typed fragments (`$e:expr`, `$name:ident`,
`$t:ty`, `$($x:expr),*` repetitions) and expands into code [S005, S004, S008]. You can tell a macro
call by its `!`. Compared with `#define`:
- **No precedence surprises:** an `$e:expr` fragment is substituted as a single expression. With
  `macro_rules! double { ($e:expr) => { $e * 2 }; }`, `double!(1 + 2)` is `6` (probe-verified).
  `#define DOUBLE(e) e * 2` gives `5`.
- **No double evaluation if you bind once:** `let v = $e; v * v` evaluates the argument once, even
  when it's a call with side effects.
- **Hygiene:** a `let v` inside the macro can't capture or shadow a `v` at the call site [S004].
- **Scoped and checked:** a macro must be defined (or imported) before use, and its expansion is type-checked like normal code.

Common std macros: `println!`/`format!`/`write!`, `vec!`, `assert!`/`assert_eq!`, `panic!`,
`todo!`/`unimplemented!`, `matches!`, `dbg!` (prints to stderr). **Procedural macros** (`#[derive]`
and custom attributes) are Rust programs that run at compile time. They need a separate crate type,
so this course only uses the std derives [S005]. Prefer a function or a generic when one will do;
macros are for things functions can't do, such as variadic arguments or generating items.

▶ Check: L13-Q2

### Testing is built in
There's no GoogleTest or Catch2 to install: `cargo test` builds and runs three kinds of tests [S005, S003]:

| Kind | Where | Can see |
|---|---|---|
| **Unit tests** | a `#[cfg(test)] mod tests { use super::*; #[test] fn …() {} }` in the same file | private items too (it's a child module) |
| **Integration tests** | each file in `tests/` is a separate crate | only the library's `pub` API |
| **Doc tests** | ```` ``` ```` code blocks in `///` comments | the `pub` API; examples can't go stale, because they're compiled and run |

- `assert!`, `assert_eq!` and `assert_ne!` fail the test by panicking; `assert_eq!` prints both values.
- `#[should_panic(expected = "odd")]` passes only if the function panics with a message containing that text.
- A test can return `Result<(), E>` and use `?`; returning `Err` fails it.
- Tests run in parallel threads by default; `cargo test name_filter` runs a subset.
- Edition 2024 compiles doc tests together into one binary where possible, which makes them much faster [S011].

**Run-button rule for this course:** a single-file `rustc` build doesn't run `#[test]` functions. In
Run code, put `assert!`/`assert_eq!` in `main`. Real test suites are what Lab T is for.

▶ Check: L13-Q3

## Worked examples

### 1. Modules, visibility and three macros in one file
```rust
mod geometry {
    pub mod shapes {
        pub struct Rect {
            pub w: u32,
            h: u32, // private: only code inside `shapes` can touch it
        }

        impl Rect {
            pub fn new(w: u32, h: u32) -> Rect {
                Rect { w, h }
            }
            pub fn area(&self) -> u32 {
                self.w * self.h
            }
            pub(crate) fn debug_h(&self) -> u32 {
                self.h
            }
        }

        pub(super) fn helper() -> &'static str {
            "helper visible to geometry"
        }
    }

    pub fn describe() -> String {
        shapes::helper().to_string()
    }
}

use geometry::shapes::Rect;

macro_rules! square {
    ($e:expr) => {{
        let v = $e; // evaluated once
        v * v
    }};
}

macro_rules! max_of {
    ($x:expr) => { $x };
    ($x:expr, $($rest:expr),+) => {{
        let a = $x;
        let b = max_of!($($rest),+);
        if a > b { a } else { b }
    }};
}

macro_rules! make_getter {
    ($name:ident, $field:ident, $t:ty) => {
        fn $name(r: &Rect) -> $t {
            r.$field
        }
    };
}

make_getter!(width, w, u32);

fn main() {
    let r = Rect::new(3, 4);
    println!("{} {} {}", r.area(), r.debug_h(), width(&r));
    println!("{}", geometry::describe());

    let mut n = 0;
    let mut next = || {
        n += 1;
        n
    };
    println!("{}", square!(next() + 1)); // (1 + 1)^2, and next() ran once
    println!("n = {n}");
    println!("{}", max_of!(3, 9, 4, 7));

    if cfg!(debug_assertions) {
        println!("debug assertions on"); // true for the Run button (opt-level 0)
    }
}
```
With `#define SQUARE(e) ((e) * (e))`, `SQUARE(next() + 1)` would call `next()` twice. `make_getter!`
generates a whole function from identifiers, which no C++ template can do and only the preprocessor
can imitate.

### 2. Testing inside the Run button: asserts in `main`
```rust
fn halve(x: u32) -> Option<u32> {
    if x % 2 == 0 { Some(x / 2) } else { None }
}

fn main() {
    // In a Cargo project these would be #[test] functions in a #[cfg(test)] mod tests.
    assert_eq!(halve(8), Some(4));
    assert_eq!(halve(3), None);
    assert!(halve(0).is_some());
    println!("all checks passed");
}
```

## Lab T: a real test suite (10 min, evidence)
Work in `%USERPROFILE%\rust-labs\lab-t`:
1. `cargo new --lib lab-t` and replace `src/lib.rs` with a small library:
   - a public `pub fn add(a: i32, b: i32) -> i32` with a doc comment containing an example (```` ``` ```` block calling `lab_t::add` and asserting the result);
   - a private `fn halve(x: u32) -> u32` that panics with the message `odd` on odd input.
2. Add `#[cfg(test)] mod tests` with: a test of the private `halve`; a `#[should_panic(expected = "odd")]`
   test; and a test returning `Result<(), String>`.
3. Add `tests/api.rs` with one integration test of `add`.
4. Run `cargo test` and keep the output.

What to expect (observed on this course's machine with rustc 1.100.1):
- three sections: `Running unittests src\lib.rs`, `Running tests\api.rs`, and `Doc-tests lab_t`;
- the should-panic test is listed as `… - should panic ... ok`;
- a closing line saying the merged doc tests were compiled together (edition 2024);
- a `dead_code` warning that `halve` is never used. The normal library build doesn't compile the
  `#[cfg(test)]` module, so nothing outside the tests calls `halve`.

Answer in check question L13-Q4.

## Common misconceptions
- "`mod foo;` is `#include \"foo.h\"`." It adds `foo.rs` to the module tree once; there's no textual inclusion [S005].
- "`pub struct` makes the fields public." Each field needs its own `pub` (E0616, E0451) [S005].
- "Rust has `friend` for tests." Unit tests sit in a child module and see private items anyway [S005].
- "Rust macros are as dangerous as `#define`." Fragments are parsed as syntax, macros are hygienic and their expansion is type-checked [S004].
- "Integration tests can test private functions." Files in `tests/` are separate crates and see only `pub` items [S005].

## Summary
- Crates and a module tree replace headers; private by default; `pub`, `pub(crate)`, `pub(super)`.
- Private items: E0603; private fields: E0616 to read, E0451 to construct.
- `use` imports names; `#[cfg]`/`cfg!` replace `#ifdef` with checked syntax.
- `macro_rules!`: typed fragments, hygiene, no precedence surprises; bind arguments once.
- `cargo test`: unit (private access), integration (`tests/`, public API), doc tests; `should_panic`; `Result` tests.

## Check questions

### L13-Q1
- subtopic: ST17
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  mod a {
      fn hidden() {}
  }
  fn main() {
      a::hidden();
  }
  ```
- accept: E0603 | e0603
- answer: **E0603**: `hidden` is private to module `a` (probe-verified) [S014]. Mark it `pub fn hidden()`, or `pub(crate)` if it should stay internal to the crate [S005].
- grading: 1 = E0603. 0 = otherwise.

### L13-Q2
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: Edition 2024. Given `macro_rules! double { ($e:expr) => { $e * 2 }; }`, what does `println!("{}", double!(1 + 2));` print, and why does it differ from `#define DOUBLE(e) e * 2` with `DOUBLE(1 + 2)` in C?
- options: A) `5`, the same as C: macros are text substitution B) `6`: the `$e:expr` fragment is parsed as one expression and substituted as a unit, so precedence is preserved; the C macro expands to `1 + 2 * 2` = 5 C) It doesn't compile: arithmetic isn't allowed in macro bodies D) `6`, because Rust evaluates macro arguments twice
- answer: B
- grading: 1 = B: `macro_rules!` works on token trees and parsed fragments, not text (probe-verified: prints 6) [S004, S005]. A is the `#define` behaviour. C is false. D is false: substitution doesn't evaluate anything; double evaluation is avoided by binding `let v = $e;` once.

### L13-Q3
- subtopic: ST18
- type: mcq
- difficulty: 2
- question: You want to test the private helper `fn parse_header(b: &[u8]) -> Option<u16>` in `src/lib.rs`. Where does the test go?
- options: A) In `tests/header.rs`, calling `my_crate::parse_header` B) In a `#[cfg(test)] mod tests { use super::*; … }` inside `src/lib.rs`, because a child module can see its parent's private items C) Declare the test a `friend` of the function D) In a doc comment on `parse_header`, which can call private items
- answer: B
- grading: 1 = B: unit tests live next to the code in a child module, which sees private items; `#[cfg(test)]` leaves them out of normal builds [S005]. A fails because integration tests are separate crates that see only `pub` items. C doesn't exist in Rust. D: doc tests also compile as a separate crate using the public API.

### L13-Q4
- subtopic: ST18
- type: exercise
- difficulty: 2
- question: Lab T evidence. Paste (a) your `src/lib.rs` and `tests/api.rs`, and (b) the full `cargo test` output. Then explain in 2–4 sentences: what the three sections of the output are and what each kind of test can access; why the should-panic test passes; and why the build warns that `halve` is never used.
- answer: (a) `lib.rs` has a doc-commented `pub fn add` with an example, a private `halve` panicking with `odd`, and a `#[cfg(test)] mod tests` with three tests (private call, `#[should_panic(expected = "odd")]`, `-> Result<(), String>`); `tests/api.rs` has one `#[test]` calling `lab_t::add`. (b) Output with `Running unittests src\lib.rs` (3 passed, one listed as `- should panic ... ok`), `Running tests\api.rs` (1 passed), `Doc-tests lab_t` (1 passed) and a line about merged doc tests. Interpretation: unit tests are a child module and see private items; integration tests and doc tests are separate crates that use only the public API [S005]; the should-panic test passes because the panic message contains `odd`; `halve` is only called from `#[cfg(test)]` code, which the non-test library build omits, hence `dead_code` [S005, S008]. Edition 2024 merges doc tests into one binary [S011].
- grading: Lab rubric (lesson_specs.md). 1 = both files, consistent output with the three sections, and the access/should_panic/dead_code explanations. 0.5 = a section or an explanation missing or partly wrong. 0 = no evidence or output that doesn't match the files.
