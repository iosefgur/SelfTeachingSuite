---
id: L02
title: "Everything is an expression; move by default"
subtopics: [ST02, ST03]
minutes: 60
prerequisites: [L01]
---
# Everything is an expression; move by default

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **use** blocks, `if`, `loop` and `match` as expressions where C++ needs a ternary, a lambda or a flag variable;
- **read** shallow `Option`/`Result` code (`Some`/`None`, `Ok`/`Err`, `if let`, `unwrap`) as a preview;
- **predict** when an assignment or call moves a value and which uses then fail with E0382;
- **choose** between `Copy`, `Clone` and a move, and explain why Rust has no copy or move constructors.

## Theory

### Blocks, `if` and `loop` are expressions
In C and C++, statements do things and expressions have values; you need `?:` or an immediately
invoked lambda to compute a value with logic in it. In Rust almost everything is an expression [S001, S005]:
- A **block** `{ ... }` has the value of its last expression, written *without* a trailing `;`.
  A trailing `;` turns it into a statement and the block's value becomes `()`, the unit type.
- **`if` is an expression**, so there is no ternary: `let sign = if x < 0 { -1 } else { 1 };`. Both
  branches must have the same type; `if c { 5 } else { "five" }` is E0308 (probe-verified). The
  condition must be a `bool`; there's no truthiness of integers or pointers [S018].
- **`loop`** is the infinite loop, and `break value` makes the loop itself evaluate to `value`, which
  replaces the "found" flag plus `break` idiom. `while cond {}` and `for x in iter {}` exist too;
  `for` iterates over ranges (`0..n`, `0..=n`) and collections, and there is no C-style
  `for (init; cond; step)` [S001, S005].
- Loops can be labelled (`'outer: for …`) and `break 'outer;` leaves the outer one: no `goto` needed.

Functions follow the same rule: the last expression is the return value; `return` is for early exits.

▶ Check: L02-Q1

### `match`: switch without fallthrough
`match` compares a value against **patterns**, top to bottom, and runs exactly one arm. There is no
fallthrough and no `break` [S001]. Arms can match literals, ranges (`1..=9`), alternatives (`'a' | 'e'`),
bind names, and use guards (`n if n % 2 == 0`). `_` is the wildcard. A `match` must be **exhaustive**:
leaving out a possible value is a compile error, not a silent default (the full rules come in L11) [S005].
Like `if`, a `match` is an expression, so every arm yields a value of one type.

**Preview of `Option` and `Result`** (full lesson in L11). Rust has no null pointer for "maybe a value"
and no exceptions for "maybe an error". Instead:
- `Option<T>` is `Some(value)` or `None`;
- `Result<T, E>` is `Ok(value)` or `Err(error)`.

For now you need only three forms: a `match` on the variants; `if let Some(x) = opt { … }` for "do
something if present"; and `unwrap()`/`expect("msg")`, which extract the value and **panic** if it's
missing. That's fine in examples and tests, not on real input [S005, S009].

▶ Check: L02-Q2

### Move by default
C++ copies by default: `std::string b = a;` copies the characters, and you opt into a move with
`std::move(a)`, which is only a cast that makes the move constructor eligible. Rust does the opposite
[S001, S003]:

```text
let a = String::from("hello");
let b = a;              // MOVE: b now owns the heap buffer
println!("{a}");        // error[E0382]: borrow of moved value: `a`
```

Three differences from `std::move`:
1. **The move is destructive.** The compiler treats `a` as uninitialized afterwards, so any later use is
   rejected at compile time with **E0382** [S014]. A moved-from C++ string still exists in a "valid but
   unspecified" state and can be reused by mistake [S001]. (That C++ guarantee is mentioned in S001; it
   isn't tested in this course.)
2. **A move is a bitwise copy of the value**, here the three-word string header, and never runs user
   code. There are no move constructors, and the heap buffer is not touched [S001, S016].
3. **The source is not destroyed again.** Only the new owner drops the buffer, so there is no double free
   and no destructor on a moved-from shell [S007].

Moves happen on every by-value use: `let`, assignment, passing an argument (`consume(s)`), returning,
storing into a struct or `Vec`. A move inside a loop is E0382 on the second iteration (probe-verified).
You can move *part* of a struct or tuple: after `let s = pair.1;`, `pair.0` is still usable but `pair`
as a whole is not [S010].

▶ Check: L02-Q3

### `Copy`, `Clone`, and the missing copy constructor
Some types are **`Copy`**: a by-value use copies the bits and the source stays usable. All the
integer and float types, `bool`, `char`, shared references `&T`, and tuples and arrays of `Copy`
types are `Copy` [S001, S005]. A copy can't run custom logic, unlike a C++ copy constructor [S001].

Everything else is copied only when you ask: **`clone()`** performs the deep copy (for a `String`, a new
heap buffer). Rust makes the expensive operation visible in the source [S001]. The Rustonomicon calls
`Clone` the moral equivalent of a copy constructor, except it is never implicit; `Copy` is a `Clone`
that is just a bit copy [S016].

Your own types opt in with **derive**: `#[derive(Clone, Copy, Debug)]` on a struct whose fields are all
`Copy`; `#[derive(Clone)]` alone if a field owns heap memory. `Debug` lets you print with `{:?}`.
A type with a destructor (`impl Drop`, L04) **cannot** be `Copy`: error **E0184** (probe-verified). A
bit copy of something that frees a resource would free it twice [S014].

| C++ | Rust |
|---|---|
| implicit copy constructor | `Copy` (bits only) or explicit `.clone()` |
| `std::move(x)` | plain `let y = x;` |
| move constructor / move assignment | none: every move is a memcpy [S016] |
| rule of zero | `#[derive(Clone)]` and no `Drop` [S007] |

▶ Check: L02-Q4

## Worked examples

### 1. `if`, `loop` and `match` as values
```rust
fn classify(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "negative",
        0 => "zero",
        1..=9 => "digit",
        _ => "large",
    }
}

fn main() {
    let x = -7;
    let abs = if x < 0 { -x } else { x }; // no ternary operator needed
    println!("abs = {abs}");

    // loop with a value: find the first power of two above 1000
    let mut p = 1;
    let first = loop {
        p *= 2;
        if p > 1000 {
            break p;
        }
    };
    println!("first power of two > 1000: {first}");

    for n in [-3, 0, 7, 42] {
        println!("{n} is {}", classify(n));
    }

    let parity = {
        let r = first % 2;
        r == 0 // last expression, no semicolon: the block's value
    };
    println!("even: {parity}");
}
```

### 2. Moves, partial moves and clones
```rust
fn consume(s: String) -> usize {
    s.len() // s is dropped at the end of this function
}

fn main() {
    let a = String::from("hello");
    let b = a.clone(); // explicit deep copy: a stays valid
    let n = consume(a); // a is moved into the call
    println!("consumed {n} bytes, b is still {b}");
    // println!("{a}");  // would be E0382: a was moved

    let pair = (7, String::from("seven"));
    let name = pair.1; // partial move: only the String moves
    println!("{} is {}", pair.0, name); // pair.0 (an i32) is still usable

    let x = 5;
    let y = x; // i32 is Copy: x stays usable
    println!("{x} {y}");
}
```

### 3. Deriving `Copy` and `Clone`
```rust
#[derive(Clone, Copy, Debug)]
struct Point {
    x: i32,
    y: i32,
}

#[derive(Clone, Debug)]
struct Label {
    text: String, // owns heap memory, so Label can be Clone but not Copy
}

fn main() {
    let p = Point { x: 1, y: 2 };
    let q = p; // copy
    println!("{p:?} {q:?} sum={}", q.x + q.y);

    let l = Label { text: String::from("origin") };
    let m = l.clone(); // explicit
    println!("{} {}", l.text, m.text);
    println!("{:?}", m);
}
```

## Common misconceptions
- "`let b = a;` copies like in C++." For non-`Copy` types it moves, and `a` can't be used again [S001].
- "A Rust move copies the heap data." Only the header (pointer, length, capacity) is copied bitwise;
  the heap buffer changes owner [S001].
- "I can write a move constructor to fix up pointers." There are no move constructors; every move is a
  memcpy [S016].
- "`match` falls through like `switch`." Exactly one arm runs [S001].
- "A trailing semicolon doesn't matter." It turns the block's value into `()` [S005].

## Summary
- Blocks, `if`, `loop` (with `break value`) and `match` produce values; the last expression without `;` is the value.
- `match` is exhaustive and never falls through.
- Non-`Copy` values move on assignment, call and return; using the source is E0382.
- Moves are bitwise and run no user code; there are no copy or move constructors.
- `Copy` = implicit bit copy for plain data; `Clone` = explicit deep copy; `Copy` + `Drop` is E0184.

## Check questions

### L02-Q1
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: What does this print (edition 2024)?
  ```text
  fn main() {
      let n = 6;
      let label = {
          let half = n / 2;
          if half > 2 { "big" } else { "small" }
      };
      let steps = loop {
          break n * 2;
      };
      println!("{label} {steps}");
  }
  ```
- options: A) `big 12` B) `small 12` C) It doesn't compile: a block can't produce a value D) It doesn't compile: `loop` has no value
- answer: A
- grading: 1 = A. The block's value is its last expression (the `if`, which yields "big" because 3 > 2), and `break n * 2` gives the loop the value 12 [S001, S005]. C and D are C/C++ habits.

### L02-Q2
- subtopic: ST02
- type: true-false
- difficulty: 1
- question: Edition 2024. This compiles and prints `5`, because Rust picks a common type for the two branches like C's `?:` does:
  ```text
  fn main() {
      let flag = true;
      let y = if flag { 5 } else { "five" };
      println!("{y}");
  }
  ```
- answer: False
- grading: 1 = False: both branches of an `if` expression must have the same type, and there are no implicit conversions; this is E0308 ("`if` and `else` have incompatible types", probe-verified) [S005, S014]. 0 = True.

### L02-Q3
- subtopic: ST03
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code, explain on which line and why, and give a fix that keeps `log` taking a `String` by value.
  ```text
  fn log(msg: String) {
      println!("[log] {msg}");
  }

  fn main() {
      let msg = String::from("disk full");
      for _ in 0..2 {
          log(msg);
      }
  }
  ```
- answer: It doesn't compile: **E0382** (use of moved value), at `log(msg)`. The first iteration moves `msg` into `log`; on the second iteration `msg` is already moved-from, and the compiler rejects the use (probe-verified) [S014]. Fixes that keep the signature: `log(msg.clone())` inside the loop (one explicit copy per call), or build the string inside the loop. Changing `log` to take `&str` is the better design (L05), but the question asks to keep `String`.
- grading: 1 = E0382, "moved in the first iteration", and a valid fix. 0.5 = correct reason without the code, or the code without a reason. 0 = "it compiles: the String is copied each time".

### L02-Q4
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: rust
- question: Make this program compile and print the expected output by adding the right `derive` attributes to the two structs and changing **one** line in `main` (don't change the `println!` lines). `Pixel` is plain data and should be copied implicitly; `Sprite` owns a `String`, so copying it must be explicit.
- starter:
  ```rust
  struct Pixel {
      x: u16,
      y: u16,
  }

  struct Sprite {
      name: String,
      at: Pixel,
  }

  fn main() {
      let p = Pixel { x: 3, y: 4 };
      let q = p;
      println!("p=({}, {}) q=({}, {})", p.x, p.y, q.x, q.y);

      let s = Sprite { name: String::from("hero"), at: q };
      let t = s;
      println!("{} at ({}, {}) and {} at ({}, {})", s.name, s.at.x, s.at.y, t.name, t.at.x, t.at.y);
  }
  ```
- expected:
  ```
  p=(3, 4) q=(3, 4)
  hero at (3, 4) and hero at (3, 4)
  ```
- solution:
  ```rust
  #[derive(Clone, Copy)]
  struct Pixel {
      x: u16,
      y: u16,
  }

  #[derive(Clone)]
  struct Sprite {
      name: String,
      at: Pixel,
  }

  fn main() {
      let p = Pixel { x: 3, y: 4 };
      let q = p;
      println!("p=({}, {}) q=({}, {})", p.x, p.y, q.x, q.y);

      let s = Sprite { name: String::from("hero"), at: q };
      let t = s.clone();
      println!("{} at ({}, {}) and {} at ({}, {})", s.name, s.at.x, s.at.y, t.name, t.at.x, t.at.y);
  }
  ```
- answer: `#[derive(Clone, Copy)]` on `Pixel` (all fields `Copy`), `#[derive(Clone)]` on `Sprite` (a `String` field can't be `Copy`), and `let t = s.clone();` [S001, S005].
- grading: 1 = Copy+Clone on Pixel, Clone only on Sprite, one explicit clone. 0.5 = correct output but Sprite fields cloned by hand, or `Clone` without `Copy` on Pixel plus extra `.clone()` calls. 0 = doesn't compile or tries to derive `Copy` on Sprite.
