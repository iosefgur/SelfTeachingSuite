# W2 review (day 14): traits, generics, enums, errors, closures, modules, testing, ecosystem

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

14 questions, about 25 minutes, closed book. Two code questions run on submission; you aren't told whether
the output matches before you submit. Every "does it compile" item is edition 2024.

## Questions

### W2-Q1
- subtopic: ST12
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  use std::fmt;
  impl fmt::Display for Vec<i32> {
      fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "{}", self.len()) }
  }
  fn main() {}
  ```
- accept: E0117 | e0117

### W2-Q2
- subtopic: ST12
- type: mcq
- difficulty: 2
- question: You port a C++ class `Port` whose constructor from `int` throws `std::out_of_range` for values above 65535. Which Rust conversion trait fits, and what does the caller write?
- options: A) `From<i32>`, panicking on bad values; `Port::from(n)` B) `TryFrom<i32>` with `type Error = …`; `Port::try_from(n)?` or `let p: Port = n.try_into()?` C) `Into<Port>` implemented directly instead of `From` D) `as`: `n as Port`

### W2-Q3
- subtopic: ST13
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  fn bigger<T>(a: T, b: T) -> T { if a > b { a } else { b } }
  fn main() { println!("{}", bigger(1, 2)); }
  ```
- accept: E0369 | e0369

### W2-Q4
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: rust
- question: Write `fn min_max<T: PartialOrd + Copy>(xs: &[T]) -> Option<(T, T)>` that returns `None` for an empty slice and otherwise the smallest and largest element, in one pass. Use `?` on the first element.
- starter:
  ```rust
  fn min_max<T: PartialOrd + Copy>(xs: &[T]) -> Option<(T, T)> {
      todo!()
  }

  fn main() {
      println!("{:?}", min_max(&[4, -2, 9, 0]));
      println!("{:?}", min_max(&[2.5, 0.5]));
      println!("{:?}", min_max(&['r', 'u', 's', 't']));
      println!("{:?}", min_max::<u8>(&[]));
  }
  ```
- expected:
  ```
  Some((-2, 9))
  Some((0.5, 2.5))
  Some(('r', 'u'))
  None
  ```

### W2-Q5
- subtopic: ST14
- type: short
- difficulty: 1
- question: Edition 2024. What does `label(10)` return? Give the string exactly.
  ```text
  fn label(x: u32) -> String {
      match (x % 3, x % 5) {
          (0, 0) => String::from("FizzBuzz"),
          (0, _) => String::from("Fizz"),
          (_, 0) => String::from("Buzz"),
          _ => x.to_string(),
      }
  }
  ```
- accept: Buzz | "Buzz" | buzz

### W2-Q6
- subtopic: ST14
- type: true-false
- difficulty: 2
- question: Edition 2024. `match opt { Some(n) if n > 0 => n, None => 0 }` on an `Option<i32>` compiles, because the two arms name both variants.

### W2-Q7
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: rust
- question: Write `fn parse_all(s: &str) -> Result<Vec<i32>, String>` that splits on `,`, trims each item, and parses it; the first bad item gives `Err("bad item '<item>'")`. Use one iterator chain ending in `collect()` into the `Result`. Then write `fn sum_all(s: &str) -> Result<i32, String>` using `?` on `parse_all`.
- starter:
  ```rust
  fn parse_all(s: &str) -> Result<Vec<i32>, String> {
      todo!()
  }

  fn sum_all(s: &str) -> Result<i32, String> {
      todo!()
  }

  fn main() {
      println!("{:?}", parse_all("1, 2, 3"));
      println!("{:?}", parse_all("1, x, 3, y"));
      println!("{:?} {:?}", sum_all("4,5,6"), sum_all(""));
  }
  ```
- expected:
  ```
  Ok([1, 2, 3])
  Err("bad item 'x'")
  Ok(15) Err("bad item ''")
  ```

### W2-Q8
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: Inside `fn load() -> Result<Config, AppError>`, the line `let n: u32 = text.parse()?;` compiles. What must be true?
- options: A) Nothing: `?` converts any error into any other error type automatically B) There is an `impl From<ParseIntError> for AppError` (directly or through a blanket impl), which `?` calls on the error path C) `AppError` must be `Box<dyn Error>` D) `?` catches the panic that `parse` throws on bad input

### W2-Q9
- subtopic: ST16
- type: mcq
- difficulty: 1
- question: `let mut count = 0; let mut bump = || count += 1;` Which is the most specific closure trait `bump` implements, and what's the C++ analogue?
- options: A) `Fn`; a `const` lambda B) `FnMut`; a lambda capturing `count` by reference that modifies it C) `FnOnce`; a lambda that can be called only once D) None: closures can't modify captured variables

### W2-Q10
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: `let v: Vec<u64> = (1..).map(|x| x * x).take(3).collect();` runs forever, because `(1..)` is an infinite range that `map` must process completely first.

### W2-Q11
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: A library crate wants a helper function to be callable from any module of the library, but not from crates that depend on it. Which visibility fits?
- options: A) `pub` B) `pub(crate)` C) `pub(super)` D) No modifier, plus a `friend` declaration

### W2-Q12
- subtopic: ST18
- type: true-false
- difficulty: 2
- question: An integration test in `tests/api.rs` can call a `pub(crate)` function of the library it tests.

### W2-Q13
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: What happens to a code example in a `///` doc comment of a library function when you run `cargo test`?
- options: A) Nothing; it's documentation only B) It's compiled and run as a doc test against the crate's public API, so a broken example fails the test run C) It's compiled but never run D) It's run only with `cargo doc`

### W2-Q14
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: Which Clippy lint group is **deny** by default (an error unless you change it)?
- options: A) `pedantic` B) `correctness` C) `restriction` D) `style`

## Answer Key

### W2-Q1
- answer: E0117
- grading: 1 = E0117, the orphan rule: neither `Display` nor `Vec<i32>` is local to this crate (probe-verified) [S014]. Fix with a newtype, `struct Ids(Vec<i32>)`, and implement `Display` for that [S005]. 0 = otherwise.

### W2-Q2
- answer: B
- grading: 1 = B: fallible conversions use `TryFrom` (which gives `TryInto`), returning `Result` instead of throwing [S004, S005]. A turns an expected failure into a panic. C: implement `From`/`TryFrom` and get the `Into` side for free. D: `as` only casts between primitive types.

### W2-Q3
- answer: E0369
- grading: 1 = E0369: `>` can't be applied to an unbounded `T`, because the generic body is checked once against its bounds (probe-verified) [S014, S001]. Fix: `T: PartialOrd`. 0 = otherwise.

### W2-Q4
- solution:
  ```rust
  fn min_max<T: PartialOrd + Copy>(xs: &[T]) -> Option<(T, T)> {
      let mut it = xs.iter();
      let first = *it.next()?;
      let mut lo = first;
      let mut hi = first;
      for &x in it {
          if x < lo {
              lo = x;
          }
          if x > hi {
              hi = x;
          }
      }
      Some((lo, hi))
  }

  fn main() {
      println!("{:?}", min_max(&[4, -2, 9, 0]));
      println!("{:?}", min_max(&[2.5, 0.5]));
      println!("{:?}", min_max(&['r', 'u', 's', 't']));
      println!("{:?}", min_max::<u8>(&[]));
  }
  ```
- answer: `PartialOrd` (not `Ord`) so floats work; `Copy` to return values. `?` on `it.next()` returns `None` for an empty slice, and the loop continues from the second element. Monomorphized once per element type [S005, S001].
- grading: 1 = exact output, generic with these bounds, `?` for the empty case. 0.5 = exact output but `if xs.is_empty()` instead of `?`, or two passes. 0 = wrong output, doesn't compile, or panics on the empty slice.

### W2-Q5
- answer: Buzz
- grading: 1 = `Buzz`: `(10 % 3, 10 % 5)` is `(1, 0)`, which first matches `(_, 0)` (probe-verified) [S005]. 0 = otherwise.

### W2-Q6
- answer: False
- grading: 1 = False: guarded arms don't count toward exhaustiveness, so `Some(_)` is not covered: E0004 (probe-verified) [S005, S014]. Add `Some(_) => …`. 0 = True.

### W2-Q7
- solution:
  ```rust
  fn parse_all(s: &str) -> Result<Vec<i32>, String> {
      s.split(',')
          .map(|t| t.trim().parse::<i32>().map_err(|_| format!("bad item '{}'", t.trim())))
          .collect()
  }

  fn sum_all(s: &str) -> Result<i32, String> {
      let v = parse_all(s)?;
      Ok(v.iter().sum())
  }

  fn main() {
      println!("{:?}", parse_all("1, 2, 3"));
      println!("{:?}", parse_all("1, x, 3, y"));
      println!("{:?} {:?}", sum_all("4,5,6"), sum_all(""));
  }
  ```
- answer: Collecting an iterator of `Result<T, E>` into `Result<Vec<T>, E>` stops at the first `Err`, so `'y'` is never reported [S005]. `"".split(',')` yields one empty item, which fails to parse. `?` in `sum_all` passes the `String` error up unchanged.
- grading: 1 = exact output with `collect` into `Result` and `?`. 0.5 = exact output with an explicit loop. 0 = wrong output or doesn't compile.

### W2-Q8
- answer: B
- grading: 1 = B: on `Err(e)`, `?` returns `Err(From::from(e))`, so a `From<ParseIntError>` conversion into `AppError` must exist [S005, S004]. A is false: without a `From` impl it doesn't compile. C is one option that works, not a requirement. D: `parse` returns a `Result`; nothing panics and nothing is caught.

### W2-Q9
- answer: B
- grading: 1 = B: the body mutates a captured variable, so the closure borrows `count` mutably and implements `FnMut` (and `FnOnce`), but not `Fn` [S005] [C++: cpp-for-c-programmers/S009]. A needs a closure that doesn't mutate. C is too weak: it can be called repeatedly. D is false.

### W2-Q10
- answer: False
- grading: 1 = False: adapters are lazy, and `take(3)` stops pulling after three items, so only `1`, `4`, `9` are computed [S005]. 0 = True.

### W2-Q11
- answer: B
- grading: 1 = B: `pub(crate)` is visible anywhere in the defining crate and nowhere else [S005]. A also exports it to dependents. C limits it to the parent module. D: Rust has no `friend`.

### W2-Q12
- answer: False
- grading: 1 = False: each file in `tests/` is a separate crate, so it sees only `pub` items of the library [S005]. Test crate-internal functions with unit tests in a `#[cfg(test)]` module. 0 = True.

### W2-Q13
- answer: B
- grading: 1 = B: `cargo test` compiles and runs doc examples (in edition 2024, merged into one binary where possible) [S005, S011]. A, C and D are wrong.

### W2-Q14
- answer: B
- grading: 1 = B: `correctness` lints (code that is outright wrong) are deny by default; `style` warns; `pedantic` and `restriction` are allowed (off) by default [S022].
