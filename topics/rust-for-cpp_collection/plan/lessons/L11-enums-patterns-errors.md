---
id: L11
title: "Enums, patterns and errors: std::variant, nullptr and exceptions, rethought"
subtopics: [ST14, ST15]
minutes: 60
prerequisites: [L10]
---
# Enums, patterns and errors: std::variant, nullptr and exceptions, rethought

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **model** a closed set of alternatives as an enum with data, and compare it with `std::variant` + `std::visit`;
- **write** exhaustive `match`es with destructuring, guards, ranges, `|` and `@` bindings, and read E0004;
- **use** `if let`, `let … else` and edition-2024 let chains instead of nested checks;
- **replace** `nullptr`, errno and exceptions with `Option`, `Result` and `?`;
- **build** a custom error enum with `Display`, `Error` and `From`, and know when `Box<dyn Error>` is enough;
- **decide** between panicking and returning `Result`.

## Theory

### Enums are tagged unions the compiler checks
A Rust `enum` is a **sum type**: each variant can carry its own data, and the value records which
variant it holds [S001, S005]. In C you'd write a `struct { int tag; union { … }; }` and hope every
reader checks the tag. In C++17 you'd reach for `std::variant` and `std::visit`
[C++: cpp-for-c-programmers/S027]. Rust's version is built into the language:

```text
enum Shape {
    Circle { r: f64 },        // struct-like variant
    Rect { w: f64, h: f64 },
    Point,                    // no data
}
```

- You can only read a variant's data by **matching** on it, so you can't read the wrong union member [S003].
- `match` must be **exhaustive**. Leaving out a variant is **E0004**, "non-exhaustive patterns"
  (probe-verified). When someone adds a variant, the compiler lists every `match` that needs updating.
  A `switch` over a C enum only gives an optional warning [S001, S014].
- A `_` arm turns that check off for the remaining variants, so use it deliberately.
- Enums can have `impl` blocks and implement traits, like structs (L09).
- The size of an enum is roughly its largest variant plus a tag. `Option<&T>` and `Option<Box<T>>` need
  no tag: the null pointer stands for `None` (guaranteed, L07) [S009].

`Option<T>` and `Result<T, E>` are just library enums: `enum Option<T> { None, Some(T) }` and
`enum Result<T, E> { Ok(T), Err(E) }` [S005].

▶ Check: L11-Q1

### Patterns: destructuring, guards, ranges and bindings
A `match` arm is a **pattern**, which can test and take apart a value in one step [S005, S008]:

| Pattern | Meaning | C++ analogue |
|---|---|---|
| `Shape::Rect { w, h }` | match the variant and bind its fields | `std::get_if<Rect>` + structured binding |
| `Shape::Rect { w, .. }` | ignore the other fields | – |
| `0 \| 10` | either value | fall-through `case 0: case 10:` |
| `1..=9` | inclusive range | `case 1 ... 9` (GCC extension only) |
| `x @ 1..=9` | test a range and bind the value | – |
| `Some(n) if n > 3` | a **guard**: an extra boolean test | `if` inside the `case` |
| `_` | anything, binds nothing | `default:` |

Guards don't count toward exhaustiveness: the compiler can't see into the `if`, so you still need an
arm that covers the rest [S005].

**Match ergonomics.** When you match a *reference* (`&Shape`) against a non-reference pattern
(`Shape::Rect { w, h }`), the bindings become references automatically (`w: &f64`). Edition 2024
reserves some mixes of explicit `mut`/`ref`/`&` inside such a pattern so the rules can be cleaned up
later. For example, `let (mut a, b) = r;` where `r: &mut (i32, i32)` is rejected with "cannot mutably
bind by value within an implicitly-borrowing pattern". This error **has no E-code** (probe-verified)
[S011]. The fix is to write the reference pattern yourself: `let &mut (mut a, b) = r;`.

▶ Check: L11-Q2

### `if let`, `let … else` and let chains
- `if let Some(x) = opt { … }` matches one pattern and ignores the rest [S005].
- `let Some(x) = opt else { return …; };` binds `x` for the rest of the function or bails out. The
  `else` block **must diverge** (`return`, `break`, `continue` or `panic!`). If it doesn't, you get
  **E0308**, "`else` clause of `let...else` does not diverge" (probe-verified). This is the Rust spelling
  of a guard clause, `if (!p) return;`. Stable since 1.65 [S012].
- **Let chains** (edition 2024 only, stable since 1.88): `if let Some(x) = s && x > 3 { … }` mixes
  patterns and boolean tests with `&&`, without nesting (probe-verified) [S011, S012].

### `Option` instead of `nullptr`, `Result` instead of errno or exceptions
- A function that may have no answer returns `Option<T>`. The caller **can't** use the value without
  handling `None`. C++'s `std::optional` is similar, but `*opt` on an empty optional is undefined
  behaviour, while Rust's `unwrap()` on `None` panics [S003, S004].
- A function that can fail returns `Result<T, E>`. This is close to C++23 `std::expected<T, E>`
  [C++: cpp-for-c-programmers/S014]. Unlike errno, the error is part of the return type, and ignoring
  a `Result` triggers the `unused_must_use` warning [S005].
- Rust has **no exceptions**. The error path is ordinary return values, visible in every signature
  [S001, S003].
- Useful combinators: `unwrap_or`, `unwrap_or_default`, `map`, `and_then`, `ok_or`, `ok()`. They act
  on the value without a `match` [S005].

▶ Check: L11-Q3

### The `?` operator and `From`
`let n = text.parse::<i64>()?;` means: if the result is `Ok(v)`, continue with `v`; if it's `Err(e)`,
**return early** with `Err(From::from(e))` [S005]. So `?` does two jobs:
1. It is the early-return that C code writes as `if (rc != 0) return rc;` after every call.
2. It **converts** the error. With `impl From<ParseIntError> for ConfigError`, a `ParseIntError` turns
   into your error type automatically [S005, S004].

`?` only works inside a function that returns `Result` or `Option` (or another type that supports it).
Using it in a plain `fn main()` is **E0277** (probe-verified) [S014]. `fn main() -> Result<(), E>` is
allowed when `E: Debug`.

### Custom errors, `Box<dyn Error>`, and panic vs Result
- **Library code:** define an error **enum**, with one variant per failure and the data needed to
  report it. Implement `Display` (the message for people) and `std::error::Error`, and add `From` impls
  for the errors you wrap [S005, S023]. Callers can `match` on it, like catching specific exception
  types.
- **Application code:** `Box<dyn Error>` accepts any error type through `?` (the standard library
  provides the `From` conversion). It is less precise but quick [S005]. The crates `thiserror` (derives
  the boilerplate for enums) and `anyhow` (a richer `Box<dyn Error>`) are the usual choices, mentioned
  here only because the course uses std only [S003].
- **`panic!`** is for bugs: a broken invariant, an index out of range, `unwrap()` where you know the
  value exists. It unwinds the stack and runs `Drop`, like an uncaught exception, but you don't use it
  for expected failures [S005, S003]. `Result` is for failures the caller should handle: bad input,
  missing files, network errors.
- **Exception safety is only an analogy.** Microsoft's guide maps C++ "no-throw" to "returns `Result`",
  but a `Result`-returning function **can still panic** (an overflow, an out-of-range index, an
  `unwrap`) [S004]. A `Result` in the signature doesn't promise "never fails abruptly". What carries
  over is the idea behind the guarantees: if a panic unwinds through your code, leave your data
  structures in a valid state [S004] [C++: cpp-for-c-programmers/S005].

▶ Check: L11-Q4

## Worked examples

### 1. An enum with data, guards, `@` and a let chain
```rust
#[derive(Debug)]
enum Shape {
    Circle { r: f64 },
    Rect { w: f64, h: f64 },
    Point,
}

fn area(s: &Shape) -> f64 {
    match s {
        Shape::Circle { r } => 3.0 * r * r, // pi = 3 keeps the output short
        Shape::Rect { w, h } => w * h,
        Shape::Point => 0.0,
    }
}

fn describe(s: &Shape) -> String {
    match s {
        Shape::Rect { w, h } if w == h => format!("square {w}"),
        Shape::Rect { w, .. } => format!("rect w={w}"),
        Shape::Circle { r: r @ 0.0..=1.0 } => format!("small circle {r}"),
        Shape::Circle { .. } => String::from("circle"),
        Shape::Point => String::from("point"),
    }
}

// Option instead of a nullable pointer
fn first_wide(shapes: &[Shape]) -> Option<&Shape> {
    for s in shapes {
        if let Shape::Rect { w, h } = s && w > h {
            return Some(s);
        }
    }
    None
}

fn main() {
    let shapes = vec![
        Shape::Circle { r: 1.0 },
        Shape::Rect { w: 2.0, h: 2.0 },
        Shape::Rect { w: 4.0, h: 1.0 },
        Shape::Point,
        Shape::Circle { r: 2.0 },
    ];
    for s in &shapes {
        println!("{} -> {}", describe(s), area(s));
    }
    match first_wide(&shapes) {
        Some(s) => println!("first wide: {:?}", s),
        None => println!("none"),
    }
    println!("{:?}", first_wide(&shapes[..2]));
}
```
`s` is a `&Shape`, so match ergonomics make `w` and `h` into `&f64`. `w * h` and `w > h` still work,
because arithmetic and comparison are implemented for references too.

### 2. `let … else` as a guard clause
```rust
fn parse_kv(line: &str) -> Option<(&str, i32)> {
    let Some((k, v)) = line.split_once('=') else {
        return None;
    };
    let Ok(n) = v.trim().parse::<i32>() else {
        return None;
    };
    Some((k.trim(), n))
}

fn main() {
    for line in ["w = 3", "h=x", "nothing", "depth=12"] {
        match parse_kv(line) {
            Some((k, n)) => println!("{k} -> {n}"),
            None => println!("skip {line:?}"),
        }
    }
}
```

### 3. A custom error enum, `From` and `?`, then `Box<dyn Error>`
```rust
use std::error::Error;
use std::fmt;
use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    Missing(String),
    BadNumber(ParseIntError),
    OutOfRange { key: String, value: i64 },
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ConfigError::Missing(k) => write!(f, "missing key '{k}'"),
            ConfigError::BadNumber(e) => write!(f, "bad number: {e}"),
            ConfigError::OutOfRange { key, value } => write!(f, "{key}={value} out of range"),
        }
    }
}

impl Error for ConfigError {}

impl From<ParseIntError> for ConfigError {
    fn from(e: ParseIntError) -> Self {
        ConfigError::BadNumber(e)
    }
}

fn lookup<'a>(text: &'a str, key: &str) -> Result<&'a str, ConfigError> {
    for line in text.lines() {
        if let Some((k, v)) = line.split_once('=') && k.trim() == key {
            return Ok(v.trim());
        }
    }
    Err(ConfigError::Missing(key.to_string()))
}

fn port(text: &str) -> Result<u16, ConfigError> {
    let raw = lookup(text, "port")?;
    let n: i64 = raw.parse()?; // ParseIntError -> ConfigError through From
    if !(1..=65535).contains(&n) {
        return Err(ConfigError::OutOfRange { key: "port".into(), value: n });
    }
    Ok(n as u16)
}

// Application level: any error type goes into the box.
fn total_ports(texts: &[&str]) -> Result<u32, Box<dyn Error>> {
    let mut sum = 0u32;
    for t in texts {
        sum += u32::from(port(t)?);
    }
    Ok(sum)
}

fn main() {
    let configs = ["host = a\nport = 8080", "host = b", "port = 80x", "port = 70000"];
    for c in configs {
        match port(c) {
            Ok(p) => println!("ok {p}"),
            Err(e) => println!("error: {e}"),
        }
    }
    println!("{:?}", total_ports(&configs[..1]).map_err(|e| e.to_string()));
    match total_ports(&configs) {
        Ok(s) => println!("sum {s}"),
        Err(e) => println!("first failure: {e}"),
    }
}
```
Compare with C++: `port` would throw `std::invalid_argument` from `std::stoi` and a custom exception for
the range check, and nothing in its signature would say so. Here, every failure is in the return
type, and `?` makes propagating it as short as letting an exception fly [S003, S005].

## Common misconceptions
- "`match` is just `switch`." It destructures, binds, and must be exhaustive (E0004) [S001, S014].
- "A guard arm covers its pattern." The compiler doesn't count guarded arms toward exhaustiveness [S005].
- "`let … else` can fall through with a default value." The `else` must diverge (E0308) [S005].
- "`?` is a `try`/`catch`." It's an early return plus a `From` conversion; nothing is caught [S005].
- "A function returning `Result` never panics." It still can; `Result` vs no-throw is only an analogy [S004].
- "Use `Box<dyn Error>` everywhere." Fine in applications, but libraries should expose an enum callers can match [S005, S023].

## Summary
- Enums with data are checked tagged unions; `match` is exhaustive (E0004).
- Patterns destructure, test ranges, bind with `@`, and add guards; reference matching borrows automatically (the 2024 reservation error has no code).
- `if let`, `let … else` (must diverge, else E0308) and 2024 let chains replace nested `if`s.
- `Option` replaces null; `Result` + `?` replaces errno checks and exceptions; `?` converts errors through `From`.
- Libraries: error enum + `Display` + `Error` + `From`. Applications: `Box<dyn Error>`. Bugs: `panic!`.

## Check questions

### L11-Q1
- subtopic: ST14
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  enum Cmd { Start, Stop, Speed(u32) }
  fn f(c: Cmd) -> u32 {
      match c {
          Cmd::Start => 1,
          Cmd::Speed(n) => n,
      }
  }
  fn main() { println!("{}", f(Cmd::Stop)); }
  ```
- accept: E0004 | e0004
- answer: **E0004**, non-exhaustive patterns: `Cmd::Stop` isn't covered (probe-verified) [S014]. Add a `Cmd::Stop => 0` arm. A `_` arm would also compile, but then the compiler can't warn you when someone adds a variant later [S001].
- grading: 1 = E0004. 0 = otherwise.

### L11-Q2
- subtopic: ST14
- type: mcq
- difficulty: 2
- question: Edition 2024. You want a guard clause: "if `opt` is `None`, return early; otherwise keep going with the value". Which code compiles and does that?
- options: A) `let Some(x) = opt else { 0 };` B) `let Some(x) = opt else { return 0; };` C) `let Some(x) = opt;` D) `if let Some(x) = opt else { return 0; }`
- answer: B
- grading: 1 = B: the `else` block of `let … else` must diverge [S005]. A is **E0308**, "`else` clause of `let...else` does not diverge" (probe-verified). C is a refutable pattern in a plain `let`, which is rejected because `None` isn't covered. D isn't valid syntax: `if let` needs a block before `else`.

### L11-Q3
- subtopic: ST15
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let n: i32 = "42".parse()?;
      println!("{n}");
  }
  ```
- accept: E0277 | e0277
- answer: **E0277**: `?` can only be used in a function that returns `Result` or `Option` (or another type that supports it), and this `main` returns `()` (probe-verified) [S014]. Fix it with `fn main() -> Result<(), std::num::ParseIntError>` and `Ok(())` at the end, or handle the error with `match` [S005].
- grading: 1 = E0277. 0 = otherwise.

### L11-Q4
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: rust
- question: The C version of this parser returns `-1` and sets a global error code. Port it with a proper error type. Each line of an inventory is `name:qty`. Define `enum LineError { NoColon, BadQty(ParseIntError) }` with a `Display` impl (`no ':'` and `bad quantity`) and `impl From<ParseIntError> for LineError`. Write `fn parse_line(line: &str) -> Result<(String, u32), LineError>` and `fn total(text: &str) -> Result<u32, LineError>`, using `?` in both (no `match` on the parse result). `main` prints `total N` or `error: <message>` for each of the three inputs.
- starter:
  ```rust
  use std::fmt;
  use std::num::ParseIntError;

  // enum LineError + Display + From

  // fn parse_line(line: &str) -> Result<(String, u32), LineError>
  // fn total(text: &str) -> Result<u32, LineError>

  fn main() {
      for text in ["apple:3\npear:4", "apple:3\npear", "apple:x"] {
          // print "total N" or "error: <message>"
      }
  }
  ```
- expected:
  ```
  total 7
  error: no ':'
  error: bad quantity
  ```
- solution:
  ```rust
  use std::fmt;
  use std::num::ParseIntError;

  #[derive(Debug)]
  enum LineError {
      NoColon,
      #[allow(dead_code)] // the wrapped error is kept for callers; this program prints only the message
      BadQty(ParseIntError),
  }

  impl fmt::Display for LineError {
      fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
          match self {
              LineError::NoColon => write!(f, "no ':'"),
              LineError::BadQty(_) => write!(f, "bad quantity"),
          }
      }
  }

  impl From<ParseIntError> for LineError {
      fn from(e: ParseIntError) -> Self {
          LineError::BadQty(e)
      }
  }

  fn parse_line(line: &str) -> Result<(String, u32), LineError> {
      let (name, qty) = line.split_once(':').ok_or(LineError::NoColon)?;
      let n: u32 = qty.trim().parse()?;
      Ok((name.trim().to_string(), n))
  }

  fn total(text: &str) -> Result<u32, LineError> {
      let mut sum = 0;
      for line in text.lines() {
          let (_name, n) = parse_line(line)?;
          sum += n;
      }
      Ok(sum)
  }

  fn main() {
      for text in ["apple:3\npear:4", "apple:3\npear", "apple:x"] {
          match total(text) {
              Ok(n) => println!("total {n}"),
              Err(e) => println!("error: {e}"),
          }
      }
  }
  ```
- answer: `ok_or` turns the `Option` from `split_once` into a `Result`, the first `?` propagates `NoColon`, and the second `?` converts `ParseIntError` into `LineError::BadQty` through `From` [S005]. Compared with the C version, the failure is part of the signature and there's no global error state to forget to check [S003].
- grading: 1 = exact output, `?` used for both failures, a `From` impl. 0.5 = exact output but errors handled by `match` instead of `?`/`From`. 0 = wrong output, doesn't compile, or panics.
