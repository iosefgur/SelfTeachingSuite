---
id: L10
title: "Generics and dispatch: templates, concepts and vtables revisited"
subtopics: [ST13]
minutes: 60
prerequisites: [L09]
---
# Generics and dispatch: templates, concepts and vtables revisited

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **write** generic functions and types with trait bounds and `where` clauses;
- **explain** how Rust's checking of generic bodies differs from C++ templates and concepts (E0369 vs instantiation errors);
- **choose** between `impl Trait`, `dyn Trait` and an enum, and justify the choice by cost and openness;
- **describe** a trait object's layout (data pointer + vtable pointer) and compare it with a C++ vptr;
- **diagnose** dyn-compatibility errors (E0038).

## Theory

### Generic functions: monomorphized like templates, checked like nothing in C++
```text
fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T { … }
```
Like a C++ template, a generic function is **monomorphized**: the compiler generates a separate copy for
each concrete type it's used with, so generic code runs as fast as hand-written code. That's the
zero-cost part, and the cost is more machine code [S001, S005].

The difference is *when* the body is checked [S001]:
- C++ templates generate code only when instantiated [C++: cpp-for-c-programmers/S023], so an error in
  the body appears only for the types that trigger it, deep inside the instantiation. C++20 concepts
  constrain the *interface* and give call-site diagnostics [C++: cpp-for-c-programmers/S010].
- Rust type-checks a generic body **once, against its bounds**. The body may use only what the bounds
  promise. `fn sum<T>(a: T, b: T) -> T { a + b }` is rejected with **E0369** ("cannot add `T` to `T`")
  even if you only ever call it with integers (probe-verified). Add the bound `T: Add<Output = T>`.
- A caller whose type doesn't satisfy a bound gets **E0277** at the call site (probe-verified with a
  type lacking `PartialOrd` and `Copy`), similar to a concept failure.

So traits and concepts have a **similar purpose but a different checking model**. Microsoft's table
calls them "nearly identical intent" [S004]. True for intent, not for checking.

▶ Check: L10-Q1

### Bounds, `where` clauses and generic types
- Bounds can be written inline (`<T: Display + Clone>`) or in a `where` clause when they get long,
  the Rust spelling of `requires` / `enable_if` [S004, S005].
- Generic structs and enums: `struct Pair<T> { a: T, b: T }`, and `impl<T: PartialOrd> Pair<T> { … }`
  adds methods only when `T` qualifies, like a constrained member function [S005].
- **Const generics** (`struct Ring<T, const N: usize>`) are the `template<std::size_t N>` analogue,
  stable since Rust 1.51 [S012].
- There's no specialization and no SFINAE trickery. One impl per (trait, type) pair, checked for
  overlap [S007].

### `impl Trait`: static dispatch with an unnamed type
- In **argument** position, `fn print_all(items: impl Iterator<Item = u32>)` is shorthand for a
  generic parameter: still monomorphized [S001, S005].
- In **return** position, `fn evens() -> impl Iterator<Item = u32>` returns *one* concrete type that the
  caller can't name. It's how you return closures and iterator chains (L12) without boxing, like
  `auto` return types. Returning `Dog` from one branch and `Cat` from another doesn't work: the branches
  have different types (E0308, probe-verified). That case needs `Box<dyn Animal>` [S005].
- Edition 2024: a return-position `impl Trait` captures *all* in-scope generic parameters, lifetimes
  included; `use<..>` narrows it [S011]. (Note only.)

▶ Check: L10-Q2

### `dyn Trait`: an explicit vtable
A **trait object** `&dyn Shape` or `Box<dyn Shape>` erases the concrete type and dispatches at run time
[S001, S005]:
- It's a **fat pointer**: one pointer to the data and one to a vtable for that (type, trait) pair
  [S010, S001]. A C++ polymorphic object instead carries its vptr *inside* the object, in every instance.
  In Rust, plain structs carry no vptr: you pay only where you erase the type.
- The cost: an indirect call that the optimizer usually can't inline [S005].
- `Vec<Box<dyn Shape>>` is the counterpart of `std::vector<std::unique_ptr<Shape>>` [S004].
- Only **dyn-compatible** traits (formerly "object safe") can be used this way. A method that returns
  `Self` or has its own type parameters can't go in a vtable: using such a trait as `dyn` is **E0038**
  (probe-verified). Exclude such a method from the vtable with `where Self: Sized` [S010].
- A `Box<dyn Pet>` can be upcast to `Box<dyn Animal>` when `Animal` is a supertrait (trait upcasting,
  Rust 1.86) [S012].

▶ Check: L10-Q3

### Generic, `dyn` or enum?
Both Comprehensive Rust and Microsoft's training frame the choice as three kinds of polymorphism
[S002, S003]:

| Choose | When | C++ analogue |
|---|---|---|
| **generics / `impl Trait`** | the type is known at compile time; hot paths | templates |
| **`dyn Trait`** | the set of types is **open** (plugins, user-supplied types), or a heterogeneous collection is needed | virtual functions |
| **enum + `match`** | the set of variants is **closed** and known (L11) | `std::variant` + `std::visit` |

Microsoft's case study 1 warns against translating every class hierarchy 1:1 into `Box<dyn Trait>`;
a closed hierarchy is usually an enum. Case study 5 shows when trait objects *are* right [S003].

▶ Check: L10-Q4

## Worked examples

### 1. A bounded generic, a `where` clause and const generics
```rust
use std::fmt::Display;
use std::ops::Add;

fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T {
    let mut m = xs[0];
    for &x in xs {
        if x > m {
            m = x;
        }
    }
    m
}

fn sum_all<T>(xs: &[T]) -> T
where
    T: Add<Output = T> + Copy + Default,
{
    let mut acc = T::default();
    for &x in xs {
        acc = acc + x;
    }
    acc
}

struct Ring<T, const N: usize> {
    slots: [T; N],
}

impl<T: Display, const N: usize> Ring<T, N> {
    fn show(&self) -> String {
        let mut parts = Vec::new();
        for s in &self.slots {
            parts.push(s.to_string());
        }
        format!("{} slots: {}", N, parts.join(","))
    }
}

fn main() {
    println!("{} {} {}", largest(&[3, 9, 4]), largest(&[1.5, -2.0]), largest(&['q', 'z', 'a']));
    println!("{} {}", sum_all(&[1, 2, 3]), sum_all(&[0.5, 0.25]));
    let r = Ring { slots: [7, 8, 9] };
    println!("{}", r.show());
}
```

### 2. Static and dynamic dispatch side by side
```rust
trait Shape {
    fn area(&self) -> f64;
    fn name(&self) -> String {
        String::from("shape")
    }
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
    fn name(&self) -> String {
        format!("square {}", self.0)
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.0 * self.0 // pi = 3 keeps the output short
    }
}

fn print_static(s: &impl Shape) {
    // one copy of this function per concrete type (monomorphized)
    println!("static: {} -> {}", s.name(), s.area());
}

fn total(shapes: &[Box<dyn Shape>]) -> f64 {
    // one copy; each call goes through the vtable
    let mut t = 0.0;
    for s in shapes {
        t += s.area();
    }
    t
}

fn main() {
    print_static(&Square(2.0));
    print_static(&Circle(1.0));
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Square(1.0)), Box::new(Circle(2.0))];
    println!("dynamic total = {}", total(&shapes));
    for s in &shapes {
        println!("dyn: {}", s.name());
    }
}
```

## Common misconceptions
- "Rust generics are checked only when used, like templates." Bodies are checked against their bounds at definition (E0369) [S001].
- "Traits and concepts are identical." Similar purpose, different checking model [S001, S004] [C++: cpp-for-c-programmers/S010].
- "Every struct with a trait impl carries a vtable pointer." Only trait objects carry one, in the fat pointer [S010].
- "`impl Trait` in return position can return different types from different branches." It's one hidden concrete type (E0308); use `Box<dyn Trait>` [S005].
- "Any trait can be used as `dyn Trait`." Only dyn-compatible ones (E0038) [S010].

## Summary
- Generics are monomorphized (zero-cost, more code) and type-checked once against their bounds.
- Unbounded operations in a generic body: E0369; caller's type lacks a bound: E0277.
- `impl Trait` = static dispatch with an unnamed type; `dyn Trait` = fat pointer with a vtable.
- dyn compatibility: no `Self` returns or generic methods in the vtable (E0038; `where Self: Sized` opts a method out).
- Closed set → enum; open set → `dyn`; known at compile time → generics.

## Check questions

### L10-Q1
- subtopic: ST13
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code, explain why the equivalent C++ template `template <class T> T sum(T a, T b) { return a + b; }` would compile and work for `sum(1, 2)`, and fix the Rust version.
  ```text
  fn sum<T>(a: T, b: T) -> T {
      a + b
  }
  fn main() { println!("{}", sum(1, 2)); }
  ```
- answer: It doesn't compile: **E0369**, cannot add `T` to `T` (probe-verified). Rust checks the generic body once against its declared bounds, and an unbounded `T` promises no `+` [S001]. A C++ template body is only compiled when instantiated, and `int` has `+`, so `sum(1, 2)` works; an error would only appear for a type without `+`, at instantiation [C++: cpp-for-c-programmers/S023]. Fix: `fn sum<T: std::ops::Add<Output = T>>(a: T, b: T) -> T` [S005].
- grading: 1 = E0369, checking-at-definition vs instantiation, correct bound. 0.5 = two of the three. 0 = says it compiles.

### L10-Q2
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: Edition 2024. `Dog` and `Cat` both implement `Animal`. Why does `fn make(dog: bool) -> impl Animal { if dog { Dog } else { Cat } }` fail to compile, and what is the fix?
- options: A) `impl Trait` can't be used in return position; return a generic `T: Animal` instead B) `impl Animal` stands for one concrete hidden type, but the branches have two different types (E0308); return `Box<dyn Animal>` and box both values C) `Animal` isn't dyn compatible (E0038); add `where Self: Sized` D) Return types must be `Sized`; add `?Sized`
- answer: B
- grading: 1 = B: return-position `impl Trait` is a single concrete type chosen by the function; two branch types don't unify (E0308, probe-verified). Runtime choice of type needs a trait object, `Box<dyn Animal>` [S005]. A is wrong (RPIT exists), and a generic `T` would be chosen by the caller, not the function. C and D are unrelated.

### L10-Q3
- subtopic: ST13
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  trait Shape { fn area(&self) -> f64; fn scaled(&self, k: f64) -> Self; }
  struct Sq(f64);
  impl Shape for Sq {
      fn area(&self) -> f64 { self.0 * self.0 }
      fn scaled(&self, k: f64) -> Self { Sq(self.0 * k) }
  }
  fn main() {
      let s: Box<dyn Shape> = Box::new(Sq(2.0));
      println!("{}", s.area());
  }
  ```
- accept: E0038 | e0038
- answer: **E0038**: `Shape` isn't dyn compatible, because `scaled` returns `Self`, whose size and type a vtable can't know (probe-verified) [S010]. Fix: add `where Self: Sized` to `scaled` (it then isn't callable through `dyn Shape`), or return `Box<dyn Shape>`.
- grading: 1 = E0038. 0.5 = E0277. 0 = otherwise.

### L10-Q4
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: rust
- question: A C++ plugin host keeps `std::vector<std::unique_ptr<Filter>>`, where third-party code can add new filter classes. Port it: define `trait Filter { fn name(&self) -> &str; fn apply(&self, x: i64) -> i64; }`, implement `AddN(i64)` (name `add`) and `Clamp { lo: i64, hi: i64 }` (name `clamp`), store them in a `Vec<Box<dyn Filter>>` and write `fn run(filters: &[Box<dyn Filter>], x: i64) -> i64` that applies them in order, printing `<name>: <value>` after each step.
- starter:
  ```rust
  trait Filter {
      fn name(&self) -> &str;
      fn apply(&self, x: i64) -> i64;
  }

  // struct AddN(i64);  struct Clamp { lo: i64, hi: i64 }  + impls

  fn run(filters: &[Box<dyn Filter>], x: i64) -> i64 {
      // your code
      x
  }

  fn main() {
      // build the pipeline: add 50, clamp to 0..=100, add -30
      // println!("result {}", run(&pipeline, 70));
  }
  ```
- expected:
  ```
  add: 120
  clamp: 100
  add: 70
  result 70
  ```
- solution:
  ```rust
  trait Filter {
      fn name(&self) -> &str;
      fn apply(&self, x: i64) -> i64;
  }

  struct AddN(i64);

  struct Clamp {
      lo: i64,
      hi: i64,
  }

  impl Filter for AddN {
      fn name(&self) -> &str {
          "add"
      }
      fn apply(&self, x: i64) -> i64 {
          x + self.0
      }
  }

  impl Filter for Clamp {
      fn name(&self) -> &str {
          "clamp"
      }
      fn apply(&self, x: i64) -> i64 {
          x.clamp(self.lo, self.hi)
      }
  }

  fn run(filters: &[Box<dyn Filter>], x: i64) -> i64 {
      let mut v = x;
      for f in filters {
          v = f.apply(v);
          println!("{}: {}", f.name(), v);
      }
      v
  }

  fn main() {
      let pipeline: Vec<Box<dyn Filter>> = vec![
          Box::new(AddN(50)),
          Box::new(Clamp { lo: 0, hi: 100 }),
          Box::new(AddN(-30)),
      ];
      println!("result {}", run(&pipeline, 70));
  }
  ```
- answer: The set of filters is open (third parties add types), so a trait object is the right tool: `Vec<Box<dyn Filter>>` ≈ `vector<unique_ptr<Filter>>`, each call through the vtable [S004, S003]. An enum would close the set.
- grading: 1 = exact output with `dyn Filter` in a `Vec<Box<…>>`. 0.5 = exact output with an enum (works, but closes the set the question says is open). 0 = wrong output or doesn't compile.
