# Rust for C/C++ Programmers: Final exam (day 18)

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

46 questions, about 45 minutes, closed book. Pass mark 70 %. Every subtopic ST01–ST23 has two questions. The three code questions run on submission, and you aren't told whether the output matches before you submit. Every "does it compile" item is edition 2024.

## Questions

### F-Q1
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: On this course's toolchain (rustc 1.100.1), `cargo new` writes `edition = "2015"` into `Cargo.toml` unless you pass an edition flag, just as plain `rustc` defaults to 2015.

### F-Q2
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: You compile a single file with plain `rustc main.rs` (no `--edition` flag, no Cargo). Which edition is used?
- options: A) 2024, the newest B) 2015: rustc's default edition; Cargo passes the manifest's `edition` instead C) 2021 D) The edition of the installed toolchain's release notes

### F-Q3
- subtopic: ST02
- type: short
- difficulty: 2
- question: Edition 2024. What does `let x: u8 = 300_i32 as u8; println!("{x}");` print?
- accept: 44

### F-Q4
- subtopic: ST02
- type: mcq
- difficulty: 1
- question: Does `let input = "42"; let input: i32 = input.parse().unwrap();` compile?
- options: A) No: `input` isn't `mut` B) Yes: the second `let` declares a new variable that shadows the first, and it may have a different type C) No: a variable can't change type (E0308) D) Only with `let mut input` on the first line

### F-Q5
- subtopic: ST03
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  fn total(v: Vec<i32>) -> i32 { v.iter().sum() }
  fn main() {
      let data = vec![1, 2, 3];
      let t = total(data);
      println!("{} {}", t, data.len());
  }
  ```
- accept: E0382 | e0382

### F-Q6
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: Which list contains only `Copy` types?
- options: A) `i32`, `String`, `&str` B) `(u8, char)`, `[i32; 4]`, `&str` C) `Vec<u8>`, `&mut i32`, `bool` D) `Box<i32>`, `f64`, `()`

### F-Q7
- subtopic: ST04
- type: short
- difficulty: 2
- question: Edition 2024. What does `println!("{}", "héllo".len());` print?
- accept: 6

### F-Q8
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: A function only reads a piece of text. Which parameter type is idiomatic, accepting `String`s, string literals and substrings alike?
- options: A) `String` B) `&str` C) `&String` D) `*const u8`

### F-Q9
- subtopic: ST05
- type: short
- difficulty: 3
- question: Edition 2024. List the names in the order they are dropped (comma-separated), given `struct N(&'static str)` whose `Drop` prints its name and `struct Pair { first: N, second: N }`:
  ```text
  fn main() {
      let _a = N("a");
      let _p = Pair { first: N("f"), second: N("s") };
      let _b = N("b");
  }
  ```
- accept: b, f, s, a | b,f,s,a | b f s a

### F-Q10
- subtopic: ST05
- type: true-false
- difficulty: 2
- question: When you assign a new value to a variable that holds a value with a `Drop` impl (`x = N("new");`), the old value is dropped right at that assignment, not at the end of the scope.

### F-Q11
- subtopic: ST06
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let mut total = 10;
      let r = &total;
      total = 20;
      println!("{r} {total}");
  }
  ```
- accept: E0506 | e0506

### F-Q12
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: rust
- question: The C++ version `for (int x : v) if (x % 2 == 0) v.push_back(x * 2);` is undefined behaviour (iterator invalidation). Write `fn extend_evens(v: &mut Vec<i32>)` that appends, in order, the double of every even element that was in `v` at the start. The borrow checker must be satisfied without `clone()` of the whole vector.
- starter:
  ```rust
  fn extend_evens(v: &mut Vec<i32>) {
      // for x in v.iter() { if x % 2 == 0 { v.push(x * 2); } }   // E0502: fix this
  }

  fn main() {
      let mut v = vec![1, 2, 3, 4];
      extend_evens(&mut v);
      println!("{:?}", v);
      let mut odd = vec![1, 3];
      extend_evens(&mut odd);
      println!("{:?}", odd);
  }
  ```
- expected:
  ```
  [1, 2, 3, 4, 4, 8]
  [1, 3]
  ```

### F-Q13
- subtopic: ST07
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  fn longest(a: &str, b: &str) -> &str { if a.len() > b.len() { a } else { b } }
  fn main() { println!("{}", longest("ab", "c")); }
  ```
- accept: E0106 | e0106

### F-Q14
- subtopic: ST07
- type: mcq
- difficulty: 3
- question: In `impl Parser { fn token(&self, input: &str) -> &str { … } }`, which lifetime does the elided return type get, and what follows for a body that returns a slice of `input`?
- options: A) The lifetime of `input`, because it's the only `&str` parameter B) The lifetime of `&self` (third elision rule), so returning a slice of `input` is rejected; annotate `fn token<'a>(&self, input: &'a str) -> &'a str` C) `'static` D) Elision fails with two reference parameters, so this signature is always E0106

### F-Q15
- subtopic: ST08
- type: short
- difficulty: 2
- question: Edition 2024. What does this print?
  ```text
  use std::rc::Rc;
  fn main() {
      let a = Rc::new(5);
      let _b = Rc::clone(&a);
      { let _c = Rc::clone(&a); }
      println!("{}", Rc::strong_count(&a));
  }
  ```
- accept: 2

### F-Q16
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: How do you express "a `std::unique_ptr<Node>` that may be `nullptr`" in Rust?
- options: A) `Box<Node>`, which may be null B) `Option<Box<Node>>`, because a `Box` is never null C) `*mut Node` D) `Rc<Node>`

### F-Q17
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: `size_of::<Option<Box<u64>>>() == size_of::<Box<u64>>()` is guaranteed to be `true`.

### F-Q18
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: What do the fat pointers `&[u8]` and `&dyn Shape` carry besides the data pointer?
- options: A) Both carry a length B) `&[u8]` carries the length; `&dyn Shape` carries a pointer to the vtable for the concrete type C) Both carry a vtable pointer D) Nothing; they're thin pointers like in C

### F-Q19
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: Which statement about `Cell<T>` and `RefCell<T>` is correct?
- options: A) Both hand out `&mut T` freely; no checks happen B) `Cell<T>` moves values in and out (`get`/`set`/`replace`) without handing out references; `RefCell<T>` hands out `Ref`/`RefMut` guards and checks the borrow rules at run time, panicking on a conflict (or returning `Err` from `try_borrow*`) C) `RefCell<T>` is thread-safe D) Both are the same as a C++ `const_cast`

### F-Q20
- subtopic: ST10
- type: short
- difficulty: 3
- question: Edition 2024. What does this print?
  ```text
  use std::cell::RefCell;
  fn main() {
      let cell = RefCell::new(vec![1]);
      let r = cell.borrow();
      println!("{} {}", cell.try_borrow_mut().is_err(), r.len());
  }
  ```
- accept: true 1

### F-Q21
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: Two `Rc<RefCell<Node>>` values that point at each other are freed automatically when the last outside reference goes away.

### F-Q22
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: A tree node keeps its parent as `Weak<RefCell<Node>>`. What does `parent.upgrade()` return?
- options: A) `Rc<RefCell<Node>>`, always B) `Option<Rc<RefCell<Node>>>`: `Some` while a strong reference to the parent exists, `None` after the parent was dropped C) A raw pointer D) `Result<&Node, BorrowError>`

### F-Q23
- subtopic: ST12
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  #[derive(Clone, Copy)]
  struct Handle(u32);
  impl Drop for Handle { fn drop(&mut self) {} }
  fn main() { let h = Handle(1); let _g = h; }
  ```
- accept: E0184 | e0184

### F-Q24
- subtopic: ST12
- type: mcq
- difficulty: 3
- question: In your crate you define `struct Id(u32)` and `trait Describe`. Which `impl` is rejected by the orphan rule?
- options: A) `impl std::fmt::Display for Id` B) `impl Describe for Vec<i32>` C) `impl std::fmt::Display for Vec<Id>` D) `impl Describe for Id`

### F-Q25
- subtopic: ST13
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  trait Visitor { fn visit<T: std::fmt::Debug>(&self, t: T); }
  struct P;
  impl Visitor for P { fn visit<T: std::fmt::Debug>(&self, t: T) { println!("{:?}", t); } }
  fn main() { let v: &dyn Visitor = &P; let _ = v; }
  ```
- accept: E0038 | e0038

### F-Q26
- subtopic: ST13
- type: true-false
- difficulty: 1
- question: `fn show(x: impl Display)` is shorthand for a generic parameter: it's monomorphized for each argument type, with no vtable.

### F-Q27
- subtopic: ST14
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn get(s: Option<i32>) -> i32 {
      let Some(x) = s else { 0 };
      x
  }
  fn main() { println!("{}", get(Some(1))); }
  ```
- accept: E0308 | e0308

### F-Q28
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: A C++ lookup returns `User*`, or `nullptr` when the name is unknown. What's the Rust signature?
- options: A) `fn find(&self, name: &str) -> &User`, panicking when missing B) `fn find(&self, name: &str) -> Option<&User>` C) `fn find(&self, name: &str) -> *const User` D) `fn find(&self, name: &str) -> Result<&User, ()>` is the only option

### F-Q29
- subtopic: ST15
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn first_even(v: &[i32]) -> Result<i32, String> {
      let x = v.iter().find(|x| *x % 2 == 0)?;
      Ok(*x)
  }
  fn main() { println!("{:?}", first_even(&[1, 2])); }
  ```
- accept: E0277 | e0277

### F-Q30
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: `fn main() -> Result<(), Box<dyn std::error::Error>>` uses `?` on a `std::io::Error` and on a `ParseIntError`. Why does that compile?
- options: A) `?` ignores error types B) Both error types implement `Error`, and the standard library provides `From<E> for Box<dyn Error>`, which `?` uses to convert each error C) `Box<dyn Error>` catches panics D) It doesn't compile; `main` can't return `Result`

### F-Q31
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: rust
- question: Write `fn top_words(text: &str, n: usize) -> Vec<(String, usize)>`: count whitespace-separated words with a `HashMap` and its `entry` API, then return the `n` most frequent, sorted by count (descending) and then by word (ascending), so the output doesn't depend on the map's iteration order.
- starter:
  ```rust
  use std::collections::HashMap;

  fn top_words(text: &str, n: usize) -> Vec<(String, usize)> {
      todo!()
  }

  fn main() {
      for (w, c) in top_words("the cat and the hat and the bat", 3) {
          println!("{w} {c}");
      }
      println!("{:?}", top_words("", 2));
  }
  ```
- expected:
  ```
  the 3
  and 2
  bat 1
  []
  ```

### F-Q32
- subtopic: ST16
- type: short
- difficulty: 2
- question: Edition 2024. What does this print?
  ```text
  fn main() {
      let v = vec![1, 2, 3];
      let s: i32 = v.iter().map(|x| x * 10).filter(|x| *x > 10).sum();
      println!("{s}");
  }
  ```
- accept: 50

### F-Q33
- subtopic: ST17
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  mod a { pub struct S { x: i32 } }
  fn main() { let s = a::S { x: 1 }; let _ = s; }
  ```
- accept: E0451 | e0451

### F-Q34
- subtopic: ST17
- type: mcq
- difficulty: 2
- question: What's the difference between `#[cfg(windows)]` on a function and `if cfg!(windows) { … } else { … }` inside a function?
- options: A) None B) `#[cfg]` removes the item from compilation when the condition is false; `cfg!` is an expression evaluating to `true`/`false`, so both branches must still type-check on every platform C) `cfg!` is evaluated at run time by reading the OS D) `#[cfg]` is textual like `#ifdef` and may cut expressions in half

### F-Q35
- subtopic: ST18
- type: true-false
- difficulty: 1
- question: In a library package, one `cargo test` run builds and runs the unit tests, the integration tests in `tests/`, and the doc tests, in that order.

### F-Q36
- subtopic: ST18
- type: mcq
- difficulty: 2
- question: What does declaring a test as `#[test] fn parses() -> Result<(), String>` allow?
- options: A) Nothing; tests must return `()` B) Using `?` inside the test; returning `Err` fails the test C) Skipping the test when it returns `Err` D) Running the test only in release builds

### F-Q37
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: You want integer overflow to panic in release builds as well. What do you change?
- options: A) Nothing; release builds already check overflow B) Add `overflow-checks = true` under `[profile.release]` in `Cargo.toml` C) Add `#![deny(overflow)]` to `main.rs` D) Use `cargo build --release --checked`

### F-Q38
- subtopic: ST19
- type: true-false
- difficulty: 1
- question: `#[expect(clippy::some_lint)]` suppresses the lint like `#[allow]`, and additionally warns if the lint no longer fires there.

### F-Q39
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: Inside `std::thread::scope(|s| { … })`, why may spawned threads borrow local variables of the enclosing function?
- options: A) Scoped threads copy all locals B) `scope` joins every thread spawned on `s` before it returns, so the borrows can't outlive the data C) Borrowing is unchecked inside `scope` D) Locals become `'static` inside `scope`

### F-Q40
- subtopic: ST20
- type: true-false
- difficulty: 3
- question: In safe Rust, using `Arc<Mutex<T>>` for all shared state guarantees that the program can't deadlock.

### F-Q41
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: Which of these is **not** something an `unsafe` block allows?
- options: A) Dereferencing a raw pointer B) Calling an `unsafe fn` C) Accessing a `static mut` D) Holding two `&mut` references to the same variable, skipping the borrow checker

### F-Q42
- subtopic: ST21
- type: true-false
- difficulty: 1
- question: Creating a raw pointer with `let p = &raw const x;` requires an `unsafe` block.

### F-Q43
- subtopic: ST22
- type: short
- difficulty: 3
- question: Edition 2024, x86_64. What is `size_of::<R>()` for `#[repr(C)] struct R { a: u16, b: u64, c: u8 }`?
- accept: 24

### F-Q44
- subtopic: ST22
- type: mcq
- difficulty: 3
- question: Which code passes a valid string to a C function `void log_msg(const char*)` declared in an `unsafe extern "C"` block?
- options: A) `let p = CString::new(msg).unwrap().as_ptr(); unsafe { log_msg(p) };` B) `let c = CString::new(msg).unwrap(); unsafe { log_msg(c.as_ptr()) };` C) `unsafe { log_msg(msg.as_ptr()) };` with `msg: String` D) `unsafe { log_msg(msg.as_ptr() as *const c_char) };` with `msg: &str`

### F-Q45
- subtopic: ST23
- type: exercise
- difficulty: 3
- language: rust
- question: Change the capstone policy: instead of overwriting, the buffer should **reject** a value when full and give it back. Add `fn is_full(&self) -> bool` and `fn try_push(&mut self, value: T) -> Result<(), T>` to the given `RingBuffer<T>` (the `Err` carries the rejected value back to the caller).
- starter:
  ```rust
  struct RingBuffer<T> {
      slots: Vec<Option<T>>,
      head: usize,
      len: usize,
  }

  impl<T> RingBuffer<T> {
      fn with_capacity(cap: usize) -> Self {
          let mut slots = Vec::with_capacity(cap);
          slots.resize_with(cap, || None);
          RingBuffer { slots, head: 0, len: 0 }
      }

      // fn is_full, fn try_push

      fn pop(&mut self) -> Option<T> {
          if self.len == 0 {
              return None;
          }
          let v = self.slots[self.head].take();
          self.head = (self.head + 1) % self.slots.len();
          self.len -= 1;
          v
      }
  }

  fn main() {
      let mut rb = RingBuffer::with_capacity(2);
      for s in ["a", "b", "c"] {
          match rb.try_push(String::from(s)) {
              Ok(()) => println!("stored {s}"),
              Err(back) => println!("full, got back {back}"),
          }
      }
      println!("{:?}", rb.pop());
      println!("{:?} {}", rb.try_push(String::from("d")), rb.is_full());
      println!("{:?} {:?} {:?}", rb.pop(), rb.pop(), rb.pop());
  }
  ```
- expected:
  ```
  stored a
  stored b
  full, got back c
  Some("a")
  Ok(()) true
  Some("b") Some("d") None
  ```

### F-Q46
- subtopic: ST23
- type: explain
- difficulty: 3
- question: Summarize the C++ → Rust idiom map you used in the capstone: for each of (a) raw storage with placement new, (b) the destructor, (c) deleted copy operations, (d) `pop()` throwing on empty, (e) unchecked `operator[]` and (f) begin/end iterators, give the Rust counterpart in one line.

## Answer Key

### F-Q1
- answer: False
- grading: 1 = False: `cargo new` writes `edition = "2024"` (observed in Lab 0), and Cargo passes it to rustc; only plain `rustc` without `--edition` falls back to 2015 [S026, S011]. 0 = True.

### F-Q2
- answer: B
- grading: 1 = B: `--edition` defaults to 2015 for plain `rustc`, which is why the course's Run button passes `--edition 2024`; Cargo passes the `edition` key from `Cargo.toml` [S026, S011].

### F-Q3
- answer: 44
- grading: 1 = 44: `as` from a wider integer truncates to the low 8 bits, 300 − 256 = 44, with no panic even with overflow checks on (probe-verified) [S010]. 0 = otherwise (e.g. "panics" or 255).

### F-Q4
- answer: B
- grading: 1 = B: shadowing creates a new binding, which may change type, unlike `mut` [S005]. A, C and D confuse shadowing with mutation.

### F-Q5
- answer: E0382
- grading: 1 = E0382: `data` was moved into `total`, so `data.len()` borrows a moved value (probe-verified) [S014]. Fix: take `&[i32]` in `total`. 0 = otherwise.

### F-Q6
- answer: B
- grading: 1 = B: tuples and arrays of `Copy` types are `Copy`, and shared references `&T` are `Copy` [S005]. `String`, `Vec`, `Box` own heap memory (Clone only); `&mut T` isn't `Copy`, because it must stay unique.

### F-Q7
- answer: 6
- grading: 1 = 6: `len()` counts UTF-8 bytes, and `é` takes two (probe-verified) [S005, S004]. 0 = 5 (counts characters) or anything else.

### F-Q8
- answer: B
- grading: 1 = B: `&str` accepts literals, `&String` (by deref coercion) and slices, like a `std::string_view` parameter [S004, S024]. A forces an allocation or move; C is less flexible; D loses safety.

### F-Q9
- answer: b, f, s, a
- grading: 1 = `b, f, s, a`: locals drop in reverse declaration order (`_b`, `_p`, `_a`), and a struct's fields drop in declaration order (`first`, then `second`) (probe-verified) [S010, S005]. 0 = any other order.

### F-Q10
- answer: True
- grading: 1 = True: assignment drops the previous value immediately (probe-verified in L04) [S010]. 0 = False.

### F-Q11
- answer: E0506
- grading: 1 = E0506: `total` is assigned while `r` still borrows it (`r` is used afterwards) (probe-verified) [S014]. 0 = otherwise.

### F-Q12
- solution:
  ```rust
  fn extend_evens(v: &mut Vec<i32>) {
      let extra: Vec<i32> = v.iter().filter(|x| *x % 2 == 0).map(|x| x * 2).collect();
      v.extend(extra);
  }

  fn main() {
      let mut v = vec![1, 2, 3, 4];
      extend_evens(&mut v);
      println!("{:?}", v);
      let mut odd = vec![1, 3];
      extend_evens(&mut odd);
      println!("{:?}", odd);
  }
  ```
- answer: Separate reading from writing: the shared borrow for `iter()` ends when `collect` finishes, then `extend` takes the mutable borrow. Pushing inside the loop is E0502, the compile-time form of C++ iterator invalidation [S005, S006]. An index loop over the original length also works.
- grading: 1 = exact output without cloning the whole vector. 0.5 = exact output with `v.clone()`. 0 = wrong output or doesn't compile.

### F-Q13
- answer: E0106
- grading: 1 = E0106, missing lifetime specifier: two input references and no `self`, so elision can't choose (probe-verified) [S014, S005]. Fix: `fn longest<'a>(a: &'a str, b: &'a str) -> &'a str`. 0 = otherwise.

### F-Q14
- answer: B
- grading: 1 = B: with a `&self` parameter, the elided output lifetime is `self`'s; returning data borrowed from `input` then fails to compile, and an explicit `'a` on `input` and the result fixes it [S005, S010]. A applies only without `&self`. C and D are wrong.

### F-Q15
- answer: 2
- grading: 1 = 2: `a` and `_b` remain; `_c` was dropped at the end of its block (probe-verified) [S005, S009]. 0 = otherwise.

### F-Q16
- answer: B
- grading: 1 = B: `Box` always points to a valid allocation; nullability is explicit with `Option`, and it costs no space [S005, S009]. A is false, C is unsafe, D is shared ownership.

### F-Q17
- answer: True
- grading: 1 = True: the null-pointer optimization for `Option<Box<T>>` is guaranteed by the std docs [S009]. 0 = False.

### F-Q18
- answer: B
- grading: 1 = B: a slice reference is (pointer, length) and a trait-object reference is (pointer, vtable pointer) [S010, S001]. Their exact byte size is observed (16 on this course's x86_64 build), not something to rely on.

### F-Q19
- answer: B
- grading: 1 = B: `Cell` never lends out references; `RefCell` tracks borrows at run time [S009, S005]. C is false (`RefCell` isn't `Sync`); D: mutating through `const_cast` on a really `const` object is UB, while these types are the sanctioned interior mutability.

### F-Q20
- answer: true 1
- grading: 1 = `true 1`: the shared `Ref` guard `r` is still alive, so a mutable borrow would conflict and `try_borrow_mut` returns `Err` instead of panicking (probe-verified) [S009]. 0 = otherwise (e.g. "panics").

### F-Q21
- answer: False
- grading: 1 = False: a reference cycle keeps both counts above zero, so both nodes leak (no UB, but memory is never freed); break cycles with `Weak` [S005, S009]. 0 = True.

### F-Q22
- answer: B
- grading: 1 = B: `Weak::upgrade` checks the strong count and returns `Option<Rc<T>>` (probe-verified in L08: `Some` before, `None` after the drop) [S009, S005].

### F-Q23
- answer: E0184
- grading: 1 = E0184: a type with a destructor can't be `Copy` (probe-verified) [S014]. Keep `Clone` only, or remove the `Drop` impl. 0 = otherwise.

### F-Q24
- answer: C
- grading: 1 = C: both `Display` and `Vec` are foreign; a local type as a *generic argument* (`Vec<Id>`) doesn't make `Vec<Id>` local, so it's E0117 (probe-verified) [S014, S005]. A and D implement for a local type; B implements a local trait.

### F-Q25
- answer: E0038
- grading: 1 = E0038: a method with its own type parameter can't go in a vtable, so `Visitor` isn't dyn compatible (probe-verified) [S010, S014]. Fix: take `&dyn Debug` instead of `T`, or add `where Self: Sized` to that method. 0 = otherwise.

### F-Q26
- answer: True
- grading: 1 = True: argument-position `impl Trait` is an anonymous generic parameter [S005]. 0 = False.

### F-Q27
- answer: E0308
- grading: 1 = E0308: the `else` block of `let … else` must diverge (`return`, `break`, `panic!`…) (probe-verified) [S005, S014]. 0 = otherwise.

### F-Q28
- answer: B
- grading: 1 = B: `Option<&User>` makes absence explicit and is pointer-sized thanks to the null-pointer optimization [S005, S009]. A panics on an expected case; C is unsafe to use; D works but carries no information over `Option`.

### F-Q29
- answer: E0277
- grading: 1 = E0277: `?` on an `Option` can't convert `None` into the function's `Result` (probe-verified) [S014]. Fix: `.ok_or_else(|| String::from("no even number"))?`. 0 = otherwise.

### F-Q30
- answer: B
- grading: 1 = B: `?` calls `From::from` on the error, and any `E: Error` converts into `Box<dyn Error>` [S005]. A and C are false; D: `main` may return `Result<(), E>` where `E: Debug`.

### F-Q31
- solution:
  ```rust
  use std::collections::HashMap;

  fn top_words(text: &str, n: usize) -> Vec<(String, usize)> {
      let mut counts: HashMap<&str, usize> = HashMap::new();
      for w in text.split_whitespace() {
          *counts.entry(w).or_insert(0) += 1;
      }
      let mut v: Vec<(String, usize)> = counts.into_iter().map(|(w, c)| (w.to_string(), c)).collect();
      v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
      v.truncate(n);
      v
  }

  fn main() {
      for (w, c) in top_words("the cat and the hat and the bat", 3) {
          println!("{w} {c}");
      }
      println!("{:?}", top_words("", 2));
  }
  ```
- answer: `entry(w).or_insert(0)` does lookup-or-insert in one step [S027]. `HashMap` iteration order is arbitrary, so sort by count, then break ties by word, before printing [S027, S005]. `then` chains the two orderings.
- grading: 1 = exact output with the entry API and a deterministic sort. 0.5 = exact output with a `BTreeMap` or a manual `if contains_key` instead of `entry`. 0 = wrong output or output that depends on map order.

### F-Q32
- answer: 50
- grading: 1 = 50: the values are 10, 20, 30; the filter keeps 20 and 30 (probe-verified) [S005]. 0 = otherwise.

### F-Q33
- answer: E0451
- grading: 1 = E0451: field `x` is private, so code outside `a` can't build `S` with a literal (probe-verified) [S014]. 0 = otherwise.

### F-Q34
- answer: B
- grading: 1 = B: `#[cfg]` removes items or statements; `cfg!` is a boolean expression, so both branches must compile [S004, S008]. C is false (it's decided at compile time). D describes `#ifdef`, which Rust doesn't have.

### F-Q35
- answer: True
- grading: 1 = True: unit tests, then integration tests, then doc tests, as the three output sections of Lab T show [S005]. 0 = False.

### F-Q36
- answer: B
- grading: 1 = B: a `Result`-returning test can use `?`, and `Err` is reported as a failure [S005]. A, C and D are false.

### F-Q37
- answer: B
- grading: 1 = B: the `release` profile has `overflow-checks = false` by default, and you can override it per profile [S021]. A is false; C and D are invented.

### F-Q38
- answer: True
- grading: 1 = True: `#[expect]` (Rust 1.81) warns "this lint expectation is unfulfilled" when the lint doesn't fire (probe-verified), so stale suppressions surface [S012]. 0 = False.

### F-Q39
- answer: B
- grading: 1 = B: the scope guarantees the joins, which is what makes the non-`'static` borrows sound [S009]. A, C and D are false.

### F-Q40
- answer: False
- grading: 1 = False: Rust prevents data races, not deadlocks; taking two locks in opposite orders, or re-locking a guard you still hold, can still hang [S002, S005]. 0 = True.

### F-Q41
- answer: D
- grading: 1 = D: `unsafe` adds five capabilities but never turns off borrow checking of references [S005, S001]. A, B and C are among the five.

### F-Q42
- answer: False
- grading: 1 = False: creating raw pointers is safe; only dereferencing them needs `unsafe` [S005, S012]. 0 = True.

### F-Q43
- answer: 24
- grading: 1 = 24: `repr(C)` keeps field order with C alignment: `a` at 0 (2 bytes), 6 bytes of padding, `b` at 8, `c` at 16, then tail padding to a multiple of 8 (probe-verified; the layout is defined by the Reference) [S010]. 0 = otherwise (16 would be a reordered `repr(Rust)` layout, which isn't guaranteed).

### F-Q44
- answer: B
- grading: 1 = B: the `CString` must outlive the call; in A the temporary is dropped at the end of the `let` statement, so `p` dangles [S016]. C is a type error (E0308) and isn't NUL-terminated; D compiles but passes a string without a terminating NUL.

### F-Q45
- solution:
  ```rust
  struct RingBuffer<T> {
      slots: Vec<Option<T>>,
      head: usize,
      len: usize,
  }

  impl<T> RingBuffer<T> {
      fn with_capacity(cap: usize) -> Self {
          let mut slots = Vec::with_capacity(cap);
          slots.resize_with(cap, || None);
          RingBuffer { slots, head: 0, len: 0 }
      }

      fn is_full(&self) -> bool {
          self.len == self.slots.len()
      }

      /// Rejects the value when full and gives it back to the caller.
      fn try_push(&mut self, value: T) -> Result<(), T> {
          if self.is_full() {
              return Err(value);
          }
          let tail = (self.head + self.len) % self.slots.len();
          self.slots[tail] = Some(value);
          self.len += 1;
          Ok(())
      }

      fn pop(&mut self) -> Option<T> {
          if self.len == 0 {
              return None;
          }
          let v = self.slots[self.head].take();
          self.head = (self.head + 1) % self.slots.len();
          self.len -= 1;
          v
      }
  }

  fn main() {
      let mut rb = RingBuffer::with_capacity(2);
      for s in ["a", "b", "c"] {
          match rb.try_push(String::from(s)) {
              Ok(()) => println!("stored {s}"),
              Err(back) => println!("full, got back {back}"),
          }
      }
      println!("{:?}", rb.pop());
      println!("{:?} {}", rb.try_push(String::from("d")), rb.is_full());
      println!("{:?} {:?} {:?}", rb.pop(), rb.pop(), rb.pop());
  }
  ```
- answer: Returning `Err(value)` hands ownership back, so nothing is lost or silently dropped, and the policy is visible in the signature [S023, S005]. The wrap-around after `pop` puts `d` into slot 0 while `b` is still the oldest.
- grading: 1 = exact output, `Result<(), T>` returning the value. 0.5 = exact output but `Err(())` with the value cloned first. 0 = wrong output or doesn't compile.

### F-Q46
- answer: (a) `Vec<Option<T>>` (or `Box<[Option<T>]>`); `None` marks empty slots. (b) No destructor: the `Vec` drops its live `Some` values. (c) Nothing to write: Rust types move by default and copy only via `Clone`/`Copy`. (d) `pop(&mut self) -> Option<T>`. (e) `get(&self, i) -> Option<&T>` (checked), optionally an `Index` impl that panics. (f) `iter(&self) -> impl Iterator<Item = &T> + '_`, borrow-checked against mutation [S003, S004, S023, S024].
- grading: 1 = all six. 0.5 = four or five. 0 = three or fewer.
