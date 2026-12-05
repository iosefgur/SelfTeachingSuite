---
id: L09
title: "Structs, impl and traits instead of classes"
subtopics: [ST12]
minutes: 60
prerequisites: [L04]
---
# Structs, impl and traits instead of classes

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **translate** a C++ class into a struct, an `impl` block with associated functions as constructors, and methods with the right `self` form;
- **define** and implement traits with required and default methods, and explain the orphan rule (E0117);
- **overload** operators and printing with `std::ops` traits and `Display`;
- **replace** converting constructors and the four C++ casts with `From`/`Into`/`TryFrom`/`as`;
- **prefer** composition to inheritance, and recognise the `Deref`-polymorphism anti-pattern.

## Theory

### A class becomes a struct plus `impl`
Data goes in a `struct`, behaviour in one or more `impl` blocks [S001, S005]. There are no constructors in
the C++ sense. The only way to build a value is the struct literal `Point { x: 1, y: 2 }`, and every
"constructor" is an ordinary **associated function** (no `self`), by convention `new` [S007, S016]:
- overloads become distinct names: `new`, `with_capacity`, `from_parts` [S007];
- a constructor that can fail returns `Option<Self>` or `Result<Self, E>` instead of throwing [S007];
- the API guidelines' C-CTOR: constructors are static, inherent methods [S023].

Methods take `self` in one of three forms [S005, S001]:

| Rust | C++ analogue | Meaning |
|---|---|---|
| `fn len(&self)` | `size_t len() const` | reads |
| `fn push(&mut self, x: T)` | non-const member function | mutates |
| `fn into_bytes(self)` | an rvalue-qualified "sink" (`&&`), but enforced | consumes: the caller's value is moved in and is gone afterwards |

Calls auto-borrow: `v.len()` passes `&v` [S005]. Fields are private to their **module** unless marked
`pub`, which replaces `private:`/`public:` (L13) [S004]. There's no `this`: you write `self.x`.

▶ Check: L09-Q1

### Traits: interfaces without inheritance
A **trait** declares a set of methods a type can implement, like an abstract base class with pure
virtual functions, but implemented *outside* the type's definition [S003, S007]:

```text
trait Shape {
    fn area(&self) -> f64;                    // required ("pure virtual")
    fn describe(&self) -> String {            // default method ("virtual with a body")
        format!("shape with area {:.1}", self.area())
    }
}
impl Shape for Circle { fn area(&self) -> f64 { 3.14159 * self.r * self.r } }
```

- A default method can call other trait methods, but it **can't touch fields**: a trait has no data
  [S002, S005].
- Calling a method the type doesn't have, for example because the trait isn't implemented, is
  **E0599** (probe-verified).
- **derive** generates common trait impls: `Debug` (`{:?}`), `Clone`, `Copy`, `PartialEq`/`Eq` (`==`),
  `PartialOrd`/`Ord`, `Hash`, `Default`. Without `PartialEq`, `a == b` is E0369; without `Display`,
  `println!("{}", p)` is E0277 (both probe-verified). The API guidelines say to implement the common
  traits eagerly (C-COMMON-TRAITS) [S023].
- **The orphan rule:** you may `impl Trait for Type` only if the trait or the type is defined in your
  crate. `impl Display for Vec<u8>` is **E0117** [S005, S014]. It keeps two crates from providing
  conflicting impls. The workaround is a *newtype*, `struct Bytes(Vec<u8>);` [S024].

Calls through traits use static dispatch unless you ask for a vtable (`dyn Trait`, L10).

▶ Check: L09-Q2

### Operators and printing are traits
C++ overloads `operator+` and `operator<<`. Rust implements traits [S003, S004]:
- `std::ops::Add` (`+`), `Sub`, `Mul`, `Neg`, `Index`, `AddAssign` (`+=`) and so on;
- `PartialEq`/`PartialOrd` for comparisons, usually derived;
- `std::fmt::Display` for `{}` (the `operator<<` you write for users); `Debug` for `{:?}` (derived, for
  developers).

Keep overloads unsurprising: `+` should mean addition (C-OVERLOAD) [S023].

### Conversions: `From`, `Into`, `TryFrom`
C++ converts implicitly through single-argument constructors and conversion operators, unless you write
`explicit`. Rust never converts user types implicitly [S007, S004]:
- `impl From<f64> for Meters` defines a lossless conversion; it automatically gives
  `let m: Meters = 3.5.into();` [S004, S005];
- `impl TryFrom<&str> for Color` defines a fallible one, returning `Result<Self, Self::Error>`;
- `as` stays for primitive numeric casts (L01).

The four C++ casts map like this [S004] [C++: cpp-for-c-programmers/S031]:

| C++ | Rust |
|---|---|
| `static_cast` (numeric) | `as` (may truncate), `From` (lossless), `TryFrom` (checked) |
| `dynamic_cast` | `match` on an enum (L11), or `Any::downcast_ref` |
| `const_cast` | none: interior mutability (L08) |
| `reinterpret_cast` | `unsafe` `std::mem::transmute`; prefer `from_le_bytes` etc. |

The naming conventions follow the cost: `as_*` is a cheap view, `to_*` an expensive copy, `into_*`
consumes `self` (C-CONV) [S023].

▶ Check: L09-Q3

### Composition over inheritance
Rust has **no implementation inheritance**: a struct can't extend another struct [S001, S002]. What you
use instead [S002, S003, S004]:
- **composition**: a `Car` *has* an `Engine` field and delegates the methods it wants to expose;
- **traits** for the interface part of a base class; a *supertrait* (`trait Pet: Animal`) only means
  "implementors of `Pet` must also implement `Animal`". It doesn't inherit data;
- **enums** for closed hierarchies (L11), and `dyn Trait` for open ones (L10).

**Anti-pattern: `Deref` polymorphism.** Implementing `Deref<Target = Base>` on `Derived` so that
`derived.base_method()` works fakes inheritance. It confuses readers and the guidelines reserve `Deref`
for smart pointers (C-DEREF) [S024, S023].

▶ Check: L09-Q4

## Worked examples

### 1. A value type with constructors, operators, `Display` and conversions
```rust
use std::fmt;
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Money {
    cents: i64,
}

impl Money {
    fn new(euros: i64, cents: i64) -> Money {
        Money { cents: euros * 100 + cents }
    }
    fn parse(s: &str) -> Option<Money> {
        // fallible "constructor": returns Option instead of throwing
        let (e, c) = s.split_once('.')?;
        Some(Money::new(e.parse().ok()?, c.parse().ok()?))
    }
}

impl Add for Money {
    type Output = Money;
    fn add(self, other: Money) -> Money {
        Money { cents: self.cents + other.cents }
    }
}

impl fmt::Display for Money {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "EUR {}.{:02}", self.cents / 100, self.cents % 100)
    }
}

impl From<i64> for Money {
    fn from(euros: i64) -> Money {
        Money::new(euros, 0)
    }
}

fn main() {
    let a = Money::new(3, 50);
    let b: Money = 2.into(); // From<i64> gives Into for free
    let c = Money::parse("10.05").unwrap();
    println!("{} + {} = {}", a, b, a + b);
    println!("{c} {:?} equal? {}", Money::parse("oops"), a + b == Money::new(5, 50));
}
```
The `?` inside `parse` returns `None` early when a step fails. L11 covers it properly.

### 2. A trait with a default method, and composition
```rust
trait Logger {
    fn write(&mut self, line: &str);
    fn info(&mut self, msg: &str) {
        // default method: built only on the required one
        self.write(&format!("[info] {msg}"));
    }
}

struct MemoryLog {
    lines: Vec<String>,
}

impl Logger for MemoryLog {
    fn write(&mut self, line: &str) {
        self.lines.push(line.to_string());
    }
}

struct Engine {
    rpm: u32,
}

struct Car {
    engine: Engine, // has-a, not is-a
    log: MemoryLog,
}

impl Car {
    fn rev(&mut self, rpm: u32) {
        self.engine.rpm = rpm; // delegate to the component
        self.log.info(&format!("revved to {rpm}"));
    }
}

fn main() {
    let mut car = Car { engine: Engine { rpm: 0 }, log: MemoryLog { lines: Vec::new() } };
    car.rev(3000);
    car.rev(4500);
    println!("rpm = {}", car.engine.rpm);
    for line in &car.log.lines {
        println!("{line}");
    }
}
```

## Common misconceptions
- "A trait's default method can use the implementor's fields." Traits have no fields; go through trait methods [S002].
- "I can implement `Display` for `Vec<T>` in my crate." Orphan rule, E0117; wrap it in a newtype [S005, S024].
- "`impl From` makes conversions implicit." You still call `.into()` or `T::from`; nothing converts silently [S004].
- "Use `Deref` to inherit a base struct's methods." That's the Deref-polymorphism anti-pattern [S024].
- "Rust has constructors with initializer lists." There's one struct literal; `new` is a plain function [S016].

## Summary
- struct = data, `impl` = behaviour; constructors are associated functions (`new`, fallible ones return `Option`/`Result`).
- `&self` / `&mut self` / `self` = const method / mutating method / consuming method.
- Traits = interfaces with optional default methods, implemented outside the type; derive the common ones; orphan rule (E0117).
- Operators and printing are traits (`Add`, `Display`); conversions are explicit (`From`/`Into`/`TryFrom`).
- Composition plus traits replace inheritance; don't fake it with `Deref`.

## Check questions

### L09-Q1
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: A C++ class has `std::vector<uint8_t> Buffer::release() &&`, which may only be called on an rvalue and hands the internal vector to the caller. Which Rust method signature expresses this, with the compiler enforcing that the buffer can't be used afterwards?
- options: A) `fn release(&self) -> Vec<u8>` B) `fn release(&mut self) -> Vec<u8>` C) `fn release(self) -> Vec<u8>` D) `fn release() -> Vec<u8>`
- answer: C
- grading: 1 = C: taking `self` by value consumes the buffer; the caller's variable is moved and any later use is E0382 [S005, S001]. A would have to clone; B could take the vector with `mem::take` but leaves a usable empty buffer; D is an associated function with no receiver.

### L09-Q2
- subtopic: ST12
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code, the rule behind it, and an idiomatic workaround that still lets you print a byte vector with `{}`.
  ```text
  use std::fmt;
  impl fmt::Display for Vec<u8> {
      fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
          write!(f, "{} bytes", self.len())
      }
  }
  fn main() { println!("{}", vec![1u8, 2]); }
  ```
- answer: It doesn't compile: **E0117** (probe-verified). The orphan rule: an impl needs the trait *or* the type to be local to the crate, and both `Display` and `Vec` come from std. The rule prevents two crates from supplying conflicting impls [S005, S014]. Workaround: a newtype `struct Bytes(Vec<u8>);` with `impl fmt::Display for Bytes` [S024].
- grading: 1 = E0117, orphan rule with its reason, newtype. 0.5 = two of the three. 0 = says it compiles.

### L09-Q3
- subtopic: ST12
- type: exercise
- difficulty: 2
- language: rust
- question: Port this C++ colour type. Implement `From<(u8, u8, u8)> for Rgb` (lossless), `TryFrom<&str> for Rgb` that accepts exactly `#rrggbb` hex (use `u8::from_str_radix(&s[1..3], 16)` etc.) and returns `Err(String)` with the message `bad colour: <input>` otherwise, and `Display` printing `#rrggbb` in lowercase.
  ```text
  struct Rgb { uint8_t r, g, b;
      Rgb(std::tuple<uint8_t, uint8_t, uint8_t> t);    // implicit converting constructor
      static Rgb parse(std::string_view s);             // throws std::invalid_argument
      friend std::ostream& operator<<(std::ostream&, const Rgb&);
  };
  ```
- starter:
  ```rust
  use std::fmt;

  #[derive(Debug, PartialEq)]
  struct Rgb {
      r: u8,
      g: u8,
      b: u8,
  }

  // impl From<(u8, u8, u8)> for Rgb { ... }
  // impl TryFrom<&str> for Rgb { type Error = String; ... }
  // impl fmt::Display for Rgb { ... }

  fn main() {
      let teal: Rgb = (0, 128, 128).into();
      println!("{teal}");
      println!("{:?}", Rgb::try_from("#FF8000").map(|c| c.to_string()));
      println!("{:?}", Rgb::try_from("orange"));
      println!("{}", Rgb::try_from("#008080") == Ok(teal));
  }
  ```
- expected:
  ```
  #008080
  Ok("#ff8000")
  Err("bad colour: orange")
  true
  ```
- solution:
  ```rust
  use std::fmt;

  #[derive(Debug, PartialEq)]
  struct Rgb {
      r: u8,
      g: u8,
      b: u8,
  }

  impl From<(u8, u8, u8)> for Rgb {
      fn from((r, g, b): (u8, u8, u8)) -> Rgb {
          Rgb { r, g, b }
      }
  }

  impl TryFrom<&str> for Rgb {
      type Error = String;
      fn try_from(s: &str) -> Result<Rgb, String> {
          let bad = || format!("bad colour: {s}");
          if s.len() != 7 || !s.starts_with('#') || !s.is_ascii() {
              return Err(bad());
          }
          let part = |i: usize| u8::from_str_radix(&s[i..i + 2], 16).map_err(|_| bad());
          Ok(Rgb { r: part(1)?, g: part(3)?, b: part(5)? })
      }
  }

  impl fmt::Display for Rgb {
      fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
          write!(f, "#{:02x}{:02x}{:02x}", self.r, self.g, self.b)
      }
  }

  fn main() {
      let teal: Rgb = (0, 128, 128).into();
      println!("{teal}");
      println!("{:?}", Rgb::try_from("#FF8000").map(|c| c.to_string()));
      println!("{:?}", Rgb::try_from("orange"));
      println!("{}", Rgb::try_from("#008080") == Ok(teal));
  }
  ```
- answer: `From` replaces the implicit converting constructor (callers write `.into()` explicitly); `TryFrom` with `type Error = String` replaces the throwing parse; `Display` replaces `operator<<` [S004, S005]. Checking `is_ascii` before slicing keeps the byte slices on character boundaries.
- grading: 1 = exact output with all three trait impls. 0.5 = exact output but parsing in an inherent `parse` instead of `TryFrom`, or no length/ASCII check (would panic on e.g. "#ééé"). 0 = wrong output or doesn't compile.

### L09-Q4
- subtopic: ST12
- type: explain
- difficulty: 3
- question: A C++ hierarchy has `class Widget { protected: Rect bounds; public: virtual void draw() = 0; void move_by(int dx, int dy); };` and `class Button : public Widget { std::string label; void draw() override; };`. A colleague ports it as `struct Button { base: Widget, label: String }` plus `impl Deref for Button { type Target = Widget; … }` so that `button.move_by(1, 1)` works. (a) Name the anti-pattern and give two reasons against it. (b) Sketch the idiomatic Rust design: where do `bounds`, `move_by` and `draw` go? (c) What replaces calling `draw()` on a list of mixed widgets (just name it; it's L10's topic)?
- answer: (a) **Deref polymorphism**, faking inheritance with `Deref` [S024]. Against it: `Deref` is meant for smart pointers (C-DEREF) [S023]; it gives only one "base", doesn't make `Button` usable where a `Widget` is expected through a trait, and surprises readers with implicit method lookup [S024]. (b) Composition plus a trait: a plain `struct Bounds`/`Rect` field inside `Button` (has-a); `move_by` either as a method on `Rect` that `Button` delegates to, or as a trait default method built on a required accessor (`fn bounds_mut(&mut self) -> &mut Rect`); `draw` as a required method of `trait Widget` [S002, S004, S005]. (c) A `Vec<Box<dyn Widget>>` (trait objects, dynamic dispatch), or an enum if the set of widgets is closed [S004, S003].
- grading: 1 = names the anti-pattern with reasons, a composition + trait design that places all three members, and `dyn`/enum for (c). 0.5 = design right but (a) vague, or (c) missing. 0 = endorses the `Deref` design.
