---
id: L12
title: "Closures and iterators, then Lab 3: a small interpreter"
subtopics: [ST16, ST15]
minutes: 75
prerequisites: [L11]
---
# Closures and iterators, then Lab 3: a small interpreter

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **map** C++ lambda captures (`[&]`, `[=]`, init-captures) to Rust's capture modes and `move`;
- **choose** between `Fn`, `FnMut` and `FnOnce` bounds, and between generics and `Box<dyn Fn>` (the `std::function` analogue);
- **use** `iter`, `iter_mut` and `into_iter`, and write adapter chains instead of raw loops or STL algorithms;
- **explain** why iterators are lazy and zero-cost;
- **build** (Lab 3) a small interpreter that combines enums, `Result` and `?`, a custom error type, trait objects and iterators.

## Theory

### Closures and how they capture
A closure is written `|x| x + n`. Like a C++ lambda, it is an anonymous type that stores what it
captures [S001, S005] [C++: cpp-for-c-programmers/S009]. The difference is how captures are chosen:

| C++ | Rust | Notes |
|---|---|---|
| `[&]` (by reference) | default: the closure borrows what it uses, `&` or `&mut` as needed | the borrow checker keeps it from outliving the data (no dangling `[&]` captures) |
| `[=]` (by copy) | `move \|\| …` | moves (or copies, for `Copy` types) everything it uses into the closure |
| `[v = std::move(v)]` | `move \|\| …` | init-capture; in Rust, clone first if you need to keep the original |
| `mutable` lambda | nothing special: a closure that changes its captured state is `FnMut` | |

Rust picks the **least** powerful capture that works: a shared borrow if the body only reads, a
mutable borrow if it writes, and by value only if it consumes the value (or you wrote `move`) [S005].
A closure that mutably borrows `v` holds that borrow while it's alive, so reading `v` between creating
and calling it is **E0502**, the same rule as any `&mut` (probe-verified) [S014]. `move` is required
when the closure must outlive the current function, e.g. when you return it or hand it to a thread
(E0373, L15) [S005].

### `Fn`, `FnMut`, `FnOnce`
Every closure implements one or more of three traits, depending on what its body does with its
captures [S005, S004]:
- `FnOnce`: can be called at least once. A closure that **moves a captured value out** is only
  `FnOnce`; calling it twice is **E0382**, use of moved value (probe-verified).
- `FnMut`: can be called many times and may change its captures (a counter).
- `Fn`: can be called many times through a shared reference, with no mutation.

Every `Fn` is also `FnMut`, and every `FnMut` is also `FnOnce`. As a **parameter bound**, ask for the
weakest thing you need: `FnOnce` if you call it once, `FnMut` if you call it repeatedly, `Fn` only if
you need to share it [S005].

Passing closures around:
- `fn apply<F: Fn(i32) -> i32>(f: F)` or `f: impl Fn(i32) -> i32`: monomorphized, so the call can be
  inlined, like a template parameter `F f` in C++.
- `Box<dyn Fn(i32) -> i32>`: type-erased with an indirect call. This is the `std::function` analogue,
  used to store different closures in one `Vec` or struct field [S004, S007].
- `fn make() -> impl Fn(i32) -> i32`: return a closure without boxing (L10).
- Plain functions and non-capturing closures also coerce to function pointers `fn(i32) -> i32`, like
  a captureless lambda converting to a C function pointer [S005].

▶ Check: L12-Q1

### Iterators: three ways to iterate a collection
`Iterator` has one required method, `fn next(&mut self) -> Option<Self::Item>` [S005]. There's no
begin/end pair: the iterator itself knows when it's done, so you can't mix up iterators from two
containers. For a `Vec<T>` there are three entry points [S005, S004]:

| Call | Yields | C++ analogue |
|---|---|---|
| `v.iter()` (or `for x in &v`) | `&T` | `for (const auto& x : v)` |
| `v.iter_mut()` (or `for x in &mut v`) | `&mut T` | `for (auto& x : v)` |
| `v.into_iter()` (or `for x in v`) | `T`, and `v` is consumed | moving out of each element, then the vector is gone |

While an iterator borrows `v`, `v` can't be modified (L06's iterator-invalidation bug, E0502).

Edition 2024 note: `boxed_slice.into_iter()` on a `Box<[T]>` now yields `T` values; in edition 2021
the method call yields `&T` (probe-verified: collecting it into `Vec<String>` fails with E0277 under
2021) [S011].

### Adapters, consumers and laziness
Adapters such as `map`, `filter`, `enumerate`, `zip`, `take`, `skip` and `rev` build a new iterator
from an old one. Consumers such as `collect`, `sum`, `count`, `fold`, `position`, `max_by_key`,
`any` and `for` loops actually drive it [S005, S008]. This is the Rust spelling of
`std::transform` / `std::copy_if` / `std::accumulate`, or of C++20 ranges pipelines.

- Iterators are **lazy**: `v.iter().map(f);` on its own does nothing. The compiler warns that the
  `Map` is unused and must be used (probe-verified) [S005].
- Elements flow through the chain **one at a time**: `map` then `filter` for the first element, then
  for the second, and so on. `take(1)` stops the pipeline early.
- `collect` needs to know the target type: `let v: Vec<_> = …` or `collect::<Vec<_>>()`. It can also
  build a `String`, a `HashMap`, or even `Result<Vec<_>, E>`, which stops at the first error.
- **Zero-cost:** after monomorphization and inlining, a chain usually compiles to the same loop you
  would write by hand, often without bounds checks [S005, S001].

▶ Check: L12-Q2

## Worked examples

### 1. Capture modes and the three closure traits
```rust
fn make_adder(n: i32) -> impl Fn(i32) -> i32 {
    move |x| x + n // `n` must be moved in: the closure outlives this call
}

fn make_counter() -> impl FnMut() -> u32 {
    let mut c = 0;
    move || {
        c += 1;
        c
    }
}

fn apply_twice<F: Fn(i32) -> i32>(f: F, x: i32) -> i32 {
    f(f(x))
}

fn call_once<F: FnOnce() -> String>(f: F) -> String {
    f()
}

fn main() {
    let add5 = make_adder(5);
    println!("{} {}", add5(1), apply_twice(&add5, 0));

    let mut next = make_counter();
    println!("{} {} {}", next(), next(), next());

    let name = String::from("ferris");
    let greet = move || format!("hello {name}");
    println!("{}", call_once(greet));

    // std::function-like: different closure types behind one trait object type
    let ops: Vec<(&str, Box<dyn Fn(i32) -> i32>)> = vec![
        ("double", Box::new(|x| x * 2)),
        ("add5", Box::new(make_adder(5))),
    ];
    for (n, f) in &ops {
        println!("{n}: {}", f(10));
    }

    // FnMut borrowing local state; the borrow ends after the last call
    let mut log = Vec::new();
    let mut record = |s: &str| log.push(s.to_uppercase());
    record("a");
    record("b");
    println!("{:?}", log);
}
```

### 2. Iterator chains instead of loops
```rust
fn main() {
    let words = vec!["apple", "fig", "banana", "kiwi", "cherry"];
    let lens: Vec<usize> = words.iter().map(|w| w.len()).collect();
    let long: Vec<&str> = words.iter().copied().filter(|w| w.len() > 4).collect();
    let total: usize = words.iter().map(|w| w.len()).sum();
    let first_k = words.iter().position(|w| w.starts_with('k'));
    println!("{:?}\n{:?}\n{} {:?}", lens, long, total, first_k);

    let mut nums = vec![1, 2, 3, 4];
    for n in nums.iter_mut() {
        *n *= 10;
    }
    let big: Vec<i32> = nums.into_iter().filter(|n| n % 20 == 0).collect(); // nums is consumed
    println!("{:?}", big);

    let pairs: Vec<(usize, char)> = "abc".chars().enumerate().collect();
    println!("{:?}", pairs);
    let zipped: Vec<String> = [1, 2, 3].iter().zip(["x", "y"]).map(|(n, s)| format!("{n}{s}")).collect();
    println!("{:?}", zipped); // zip stops at the shorter side

    // An infinite range is fine: laziness means only what `take` asks for is computed.
    let picked: Vec<u64> = (1..).map(|x: u64| x * x).filter(|x| x % 3 == 1).take(4).collect();
    println!("{:?}", picked);

    // Edition 2024: into_iter() on a boxed slice yields owned values.
    let b: Box<[String]> = vec![String::from("p"), String::from("q")].into_boxed_slice();
    let owned: Vec<String> = b.into_iter().collect();
    println!("{}", owned.join("+"));
}
```

### 3. Laziness, made visible
```rust
fn main() {
    let v = vec![3, 1, 4];
    let r: Vec<i32> = v
        .iter()
        .map(|x| {
            println!("map {x}");
            x * 2
        })
        .filter(|x| {
            println!("filter {x}");
            *x > 2
        })
        .take(1)
        .collect();
    println!("{:?}", r);
}
```
Only `3` goes through the pipeline: `take(1)` is satisfied after the first element, so `1` and `4` are
never mapped. A C++ version with `std::transform` into a temporary vector followed by `std::copy_if`
would process all three elements twice. C++20 views are lazy like this.

## Lab 3: a command interpreter (25 min, runnable)

You'll build a tiny stack machine that runs a fixed script. It combines everything since L09:
- **Enums** for tokens and the machine state (`Running` / `Halted`).
- **Parsing** with `Result` and `?`.
- **A custom error enum** with `Display`.
- **Commands behind a trait.** The `Vec<Box<dyn Command>>` registry is the plugin point: adding a
  command means adding a type, not editing a `switch`.
- **An iterator** over the script lines (`lines().enumerate()`).

Rules of the machine:
- `push N` pushes a number.
- `add` and `mul` pop two numbers and push the result.
- `dup` duplicates the top of the stack, and `print` prints it.
- `halt` stops the machine: later lines are not executed.
- An error is printed as `line <n>: <message>`, the line is skipped and execution continues.
- At the end, print `<State:?> after <executed> lines, <errors> errors, stack <stack:?>`.

The messages are `unknown command '<word>'`, `bad number '<text>'` and `stack underflow in '<op>'`.
A command that underflows leaves the stack unchanged. Do it in check question L12-Q4.

```text
C++ starting point (sketch):
  enum class Op { Push, Add, Mul, Dup, Print, Halt };
  int run(const char* script, std::string& err);   // returns -1 and fills err
  switch (op) { case Op::Add: if (st.size() < 2) { err = "..."; return -1; } ... }
```

## Common misconceptions
- "A closure is always a heap-allocated `std::function`." Each closure has its own type, stored inline; boxing happens only with `Box<dyn Fn>` [S005].
- "`move` closures copy everything." They move what they use; `Copy` values are copied, others are moved [S005].
- "`map` runs immediately." Adapters are lazy; nothing happens until a consumer pulls items [S005].
- "Iterator chains are slower than loops." They usually compile to the same code [S005, S001].
- "`into_iter()` always yields references." It depends on the receiver: `for x in v` consumes `v`, and in edition 2024 a boxed slice's `into_iter()` yields values [S011].

## Summary
- Closures capture by the weakest mode that works; `move` forces by-value capture.
- `FnOnce` ⊇ `FnMut` ⊇ `Fn` as abilities; ask for the weakest bound you need. Calling an `FnOnce` closure twice: E0382.
- Generic closure parameters are monomorphized; `Box<dyn Fn>` is the type-erased `std::function` analogue.
- `iter` / `iter_mut` / `into_iter` give `&T` / `&mut T` / `T`.
- Adapters are lazy, process one element at a time, and compile down to plain loops.

## Check questions

### L12-Q1
- subtopic: ST16
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let s = String::from("hi");
      let consume = move || { let t = s; println!("{t}"); };
      consume();
      consume();
  }
  ```
- accept: E0382 | e0382
- answer: **E0382**, use of moved value `consume`: the body moves `s` out of the closure's environment, so the closure is only `FnOnce`, and calling it consumes it (probe-verified) [S014, S005]. Fix: print `s` by reference (`println!("{s}")`), which makes the closure `Fn`, or clone inside it.
- grading: 1 = E0382. 0 = otherwise.

### L12-Q2
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: Edition 2024. What does this print?
  ```text
  fn main() {
      let v = vec![1, 2, 3];
      v.iter().map(|x| { println!("saw {x}"); x * 2 });
      println!("done");
  }
  ```
- options: A) `saw 1`, `saw 2`, `saw 3`, then `done` B) only `done` (with a compiler warning that the unused `Map` must be used) C) It doesn't compile: the result of `map` must be used D) `done`, then `saw 1`, `saw 2`, `saw 3`
- answer: B
- grading: 1 = B: iterator adapters are lazy; with no consumer, the closure never runs. The compiler warns about an unused `Map` but still builds (probe-verified) [S005]. A is what an eager `std::transform` would do. C is wrong: it's a warning, not an error.

### L12-Q3
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: rust
- question: Port this C++ loop code to iterator chains, with no `for` loops and no `mut` accumulators. Print three lines: (1) the names with a score of 60 or more, uppercased and joined by `,`; (2) `avg N`, the integer average of those passing scores; (3) the `{:?}` of the index of the first failing score and of the name with the highest score.
  ```text
  std::vector<std::string> pass; int sum = 0, cnt = 0;
  for (auto& [n, s] : scores) if (s >= 60) { pass.push_back(upper(n)); sum += s; ++cnt; }
  auto it = std::find_if(scores.begin(), scores.end(), [](auto& p){ return p.second < 60; });
  auto best = std::max_element(..., by score);
  ```
- starter:
  ```rust
  fn main() {
      let scores = [("ana", 72), ("ben", 45), ("cy", 90), ("dov", 60), ("eli", 59)];
      // passing names, avg, first_fail (Option<usize>), best (Option<&str>)
  }
  ```
- expected:
  ```
  ANA,CY,DOV
  avg 74
  Some(1) Some("cy")
  ```
- solution:
  ```rust
  fn main() {
      let scores = [("ana", 72), ("ben", 45), ("cy", 90), ("dov", 60), ("eli", 59)];
      let passing: Vec<String> = scores
          .iter()
          .filter(|(_, s)| *s >= 60)
          .map(|(n, _)| n.to_uppercase())
          .collect();
      let (sum, count) = scores
          .iter()
          .filter(|(_, s)| *s >= 60)
          .fold((0, 0), |(t, c), (_, s)| (t + s, c + 1));
      let first_fail = scores.iter().position(|&(_, s)| s < 60);
      let best = scores.iter().max_by_key(|(_, s)| *s).map(|(n, _)| *n);
      println!("{}", passing.join(","));
      println!("avg {}", sum / count);
      println!("{:?} {:?}", first_fail, best);
  }
  ```
- answer: `filter` + `map` + `collect` replaces the push-back loop, `fold` (or `sum` and `count` separately) replaces the accumulators, `position` is `find_if` returning an index as `Option`, and `max_by_key` is `max_element` returning `Option` instead of an end iterator [S005, S004].
- grading: 1 = exact output with adapter chains. 0.5 = exact output but with explicit loops for part of it. 0 = wrong output or doesn't compile.

### L12-Q4
- subtopic: ST15
- type: exercise
- difficulty: 3
- language: rust
- question: **Lab 3.** Implement the interpreter described in the lab section. Required pieces: `enum VmError` (unknown command, bad number, stack underflow, empty line) with `Display`; `enum Token { Push(i64), Halt, Word(&str) }` and `fn parse(line: &str) -> Result<Token<'_>, VmError>` using `?`; `#[derive(Debug, PartialEq)] enum State { Running, Halted }`; `trait Command { fn name(&self) -> &str; fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError>; }` with `add` and `mul` as one `BinOp` type holding a `fn(i64, i64) -> i64`, plus `Dup` and `Print`; a `Vm` struct with a `Vec<Box<dyn Command>>` registry and `fn step(&mut self, line: &str) -> Result<(), VmError>`. The script is embedded as a `const`.
- starter:
  ```rust
  use std::fmt;

  const SCRIPT: &str = "push 3
  push 4
  add
  print
  mul
  push x
  dup
  mul
  print
  jump
  halt
  print";

  // enum VmError + Display
  // enum Token<'a> { Push(i64), Halt, Word(&'a str) }
  // #[derive(Debug, PartialEq)] enum State { Running, Halted }
  // trait Command { fn name(&self) -> &str; fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError>; }
  // struct BinOp { name: &'static str, f: fn(i64, i64) -> i64 }, struct Dup, struct Print
  // fn parse(line: &str) -> Result<Token<'_>, VmError>
  // struct Vm { stack: Vec<i64>, commands: Vec<Box<dyn Command>>, state: State } + new() + step()

  fn main() {
      // for (i, line) in SCRIPT.lines().enumerate() { ... stop when Halted ... }
      // println!("{:?} after {executed} lines, {errors} errors, stack {:?}", vm.state, vm.stack);
  }
  ```
- expected:
  ```
  7
  line 5: stack underflow in 'mul'
  line 6: bad number 'x'
  49
  line 10: unknown command 'jump'
  Halted after 11 lines, 3 errors, stack [49]
  ```
- solution:
  ```rust
  use std::fmt;

  const SCRIPT: &str = "push 3
  push 4
  add
  print
  mul
  push x
  dup
  mul
  print
  jump
  halt
  print";

  #[derive(Debug)]
  enum VmError {
      UnknownCommand(String),
      BadNumber(String),
      StackUnderflow(String),
      EmptyLine,
  }

  impl fmt::Display for VmError {
      fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
          match self {
              VmError::UnknownCommand(c) => write!(f, "unknown command '{c}'"),
              VmError::BadNumber(t) => write!(f, "bad number '{t}'"),
              VmError::StackUnderflow(op) => write!(f, "stack underflow in '{op}'"),
              VmError::EmptyLine => write!(f, "empty line"),
          }
      }
  }

  enum Token<'a> {
      Push(i64),
      Halt,
      Word(&'a str),
  }

  #[derive(Debug, PartialEq)]
  enum State {
      Running,
      Halted,
  }

  trait Command {
      fn name(&self) -> &str;
      fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError>;
  }

  struct BinOp {
      name: &'static str,
      f: fn(i64, i64) -> i64,
  }

  impl Command for BinOp {
      fn name(&self) -> &str {
          self.name
      }
      fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError> {
          if stack.len() < 2 {
              return Err(VmError::StackUnderflow(self.name.to_string()));
          }
          let b = stack.pop().unwrap();
          let a = stack.pop().unwrap();
          stack.push((self.f)(a, b));
          Ok(())
      }
  }

  struct Dup;

  impl Command for Dup {
      fn name(&self) -> &str {
          "dup"
      }
      fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError> {
          let top = *stack.last().ok_or(VmError::StackUnderflow("dup".to_string()))?;
          stack.push(top);
          Ok(())
      }
  }

  struct Print;

  impl Command for Print {
      fn name(&self) -> &str {
          "print"
      }
      fn exec(&self, stack: &mut Vec<i64>) -> Result<(), VmError> {
          let top = stack.last().ok_or(VmError::StackUnderflow("print".to_string()))?;
          println!("{top}");
          Ok(())
      }
  }

  fn parse(line: &str) -> Result<Token<'_>, VmError> {
      let mut parts = line.split_whitespace();
      let word = parts.next().ok_or(VmError::EmptyLine)?;
      match word {
          "push" => {
              let arg = parts.next().unwrap_or("");
              let n = arg.parse().map_err(|_| VmError::BadNumber(arg.to_string()))?;
              Ok(Token::Push(n))
          }
          "halt" => Ok(Token::Halt),
          other => Ok(Token::Word(other)),
      }
  }

  struct Vm {
      stack: Vec<i64>,
      commands: Vec<Box<dyn Command>>,
      state: State,
  }

  impl Vm {
      fn new() -> Vm {
          Vm {
              stack: Vec::new(),
              commands: vec![
                  Box::new(BinOp { name: "add", f: |a, b| a + b }),
                  Box::new(BinOp { name: "mul", f: |a, b| a * b }),
                  Box::new(Dup),
                  Box::new(Print),
              ],
              state: State::Running,
          }
      }

      fn step(&mut self, line: &str) -> Result<(), VmError> {
          match parse(line)? {
              Token::Push(n) => self.stack.push(n),
              Token::Halt => self.state = State::Halted,
              Token::Word(w) => {
                  let cmd = self
                      .commands
                      .iter()
                      .find(|c| c.name() == w)
                      .ok_or_else(|| VmError::UnknownCommand(w.to_string()))?;
                  cmd.exec(&mut self.stack)?;
              }
          }
          Ok(())
      }
  }

  fn main() {
      let mut vm = Vm::new();
      let mut errors = 0;
      let mut executed = 0;
      for (i, line) in SCRIPT.lines().enumerate() {
          if vm.state == State::Halted {
              break;
          }
          executed += 1;
          if let Err(e) = vm.step(line) {
              errors += 1;
              println!("line {}: {e}", i + 1);
          }
      }
      println!("{:?} after {executed} lines, {errors} errors, stack {:?}", vm.state, vm.stack);
  }
  ```
- answer: Errors are values: `parse` and `exec` return `Result`, `step` chains them with `?`, and `main` decides to report and continue, which the C++ version could only do by checking a return code after every call [S005, S003]. The registry is a `Vec<Box<dyn Command>>` searched with `iter().find`, so a new command is a new type, not another `case` [S004]. Non-capturing closures coerce to `fn(i64, i64) -> i64` [S005].
- grading: 1 = exact output, custom error enum with `Display`, `?` in `parse`/`step`, `dyn Command` registry. 0.5 = exact output but errors as `String`s or commands in one big `match` (no trait objects). 0 = wrong output or doesn't compile.
