# W1 review (day 8): Cargo, syntax, moves, strings, ownership, borrowing, lifetimes, smart pointers

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

14 questions, about 25 minutes, closed book. Two code questions run on submission; you aren't told whether
the output matches before you submit. Every "does it compile" item is edition 2024.

## Questions

### W1-Q1
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: Like C++, a Rust crate needs a forward declaration (or a header) for a function that is called in `main` but defined further down the same file or in another module.

### W1-Q2
- subtopic: ST03
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  struct Job { name: String }
  fn main() {
      let job = Job { name: String::from("build") };
      let mut queue = Vec::new();
      queue.push(job);
      println!("{} queued, {} jobs", job.name, queue.len());
  }
  ```
- accept: E0382 | e0382

### W1-Q3
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: After `let b = a;`, in which case can `a` still be used?
- options: A) `a: String` B) `a: Vec<u8>` C) `a: (i32, [u8; 4], char)` D) `a: Box<i32>`

### W1-Q4
- subtopic: ST04
- type: short
- difficulty: 2
- question: What does `"añb".len()` return? (`ñ` is one character, encoded in UTF-8 as two bytes.)
- accept: 4

### W1-Q5
- subtopic: ST05
- type: short
- difficulty: 2
- question: What does this print? Give the lines in order separated by spaces.
  ```text
  struct N(&'static str);
  impl Drop for N { fn drop(&mut self) { println!("{}", self.0); } }
  struct Pair { left: N, right: N }
  fn main() {
      let _p = Pair { left: N("L"), right: N("R") };
      let _a = N("A");
      let _b = N("B");
  }
  ```
- accept: B A L R

### W1-Q6
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: `Handle` prints `closed` in its `Drop`. How many times is `closed` printed?
  ```text
  fn keep(h: Handle) -> Handle { h }
  fn main() {
      let h = Handle;
      let h2 = keep(h);
      let v = vec![h2];
      println!("{}", v.len());
  }
  ```
- options: A) 0 B) 1 C) 3: once for each variable that held it, as C++ would run a destructor on each moved-from object D) 2

### W1-Q7
- subtopic: ST06
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let mut limit = 10;
      let r = &limit;
      limit = 20;
      println!("{r} {limit}");
  }
  ```
- accept: E0506 | e0506

### W1-Q8
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: rust
- question: Write `fn smooth(v: &mut [i32])` that replaces every element except the first by the average (integer division) of its **original** value and the **original** value of the element before it, in place, in one pass, without allocating a copy of the slice. `[10, 20, 30, 40]` becomes `[10, 15, 25, 35]`.
- starter:
  ```rust
  fn smooth(v: &mut [i32]) {
      // your code
  }

  fn main() {
      let mut a = vec![10, 20, 30, 40];
      smooth(&mut a);
      println!("{a:?}");
      let mut b = [7];
      smooth(&mut b);
      println!("{b:?}");
  }
  ```
- expected:
  ```
  [10, 15, 25, 35]
  [7]
  ```

### W1-Q9
- subtopic: ST07
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  fn main() {
      let first: &str = String::from("alpha beta").split(' ').next().unwrap();
      println!("{first}");
  }
  ```
- accept: E0716 | e0716

### W1-Q10
- subtopic: ST07
- type: explain
- difficulty: 3
- question: `impl Store { fn find(&self, key: &str) -> &str { … } }` compiles without annotations. (a) Which input does the returned `&str` borrow from, and by which rule? (b) The implementation wants to return `key` itself when the key is missing (`return key;`). Why does that fail, and how would you change the signature so that it compiles? (c) What does the new signature then promise to callers?

### W1-Q11
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: rust
- question: Implement a singly linked stack the C way, but safely: `struct Stack { head: Option<Box<Node>>, len: usize }` with `struct Node { value: i32, next: Option<Box<Node>> }`. Write `push(&mut self, v: i32)` and `pop(&mut self) -> Option<i32>` using `Option::take` to move the head out of `&mut self`. No `unsafe`, no `Rc`, no `clone`.
- starter:
  ```rust
  struct Node {
      value: i32,
      next: Option<Box<Node>>,
  }

  struct Stack {
      head: Option<Box<Node>>,
      len: usize,
  }

  impl Stack {
      fn push(&mut self, v: i32) {
          // your code
      }
      fn pop(&mut self) -> Option<i32> {
          // your code
          None
      }
  }

  fn main() {
      let mut s = Stack { head: None, len: 0 };
      for v in [1, 2, 3] {
          s.push(v);
      }
      println!("len {}", s.len);
      println!("{:?} {:?}", s.pop(), s.pop());
      s.push(9);
      println!("{:?} {:?} {:?} len {}", s.pop(), s.pop(), s.pop(), s.len);
  }
  ```
- expected:
  ```
  len 3
  Some(3) Some(2)
  Some(9) Some(1) None len 0
  ```

### W1-Q12
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: Which of these comparisons is **guaranteed** to print `true` on every Rust implementation, so you may use it as auto-graded output?
- options: A) `size_of::<&[u8]>() == 16` B) `size_of::<Option<Box<String>>>() == size_of::<Box<String>>()` C) `size_of::<Option<u32>>() == 8` D) `size_of::<(u8, u32, u8)>() == 8`

### W1-Q13
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: Which program compiles but **panics at run time**?
- options: A) `let c = Cell::new(1); c.set(c.get() + 1);` B) `let r = RefCell::new(1); let a = r.borrow(); let b = r.borrow(); println!("{a}{b}");` C) `let r = RefCell::new(1); let a = r.borrow(); let mut b = r.borrow_mut(); *b += 1; println!("{a}");` D) `let r = RefCell::new(1); *r.borrow_mut() += 1; *r.borrow_mut() += 1;`

### W1-Q14
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: In an arena of `Vec<Node>` linked by `usize` indices, using a stale index (a slot that was removed and reused) is undefined behaviour, exactly like a dangling pointer in C++.

## Answer Key

### W1-Q1
- answer: False
- grading: 1 = False: Rust has no headers or forward declarations; a crate is compiled as a whole and items can be used before their definition; modules replace `#include` [S004, S003]. 0 = True.

### W1-Q2
- answer: E0382
- grading: 1 = E0382: `queue.push(job)` moves `job` into the vector, so `job.name` is a use after move [S014]. Fix: read the name before the push, or access it through `queue[0].name`.

### W1-Q3
- answer: C
- grading: 1 = C: a tuple of `Copy` types (`i32`, an array of `u8`, `char`) is `Copy`, so `let b = a;` copies [S001, S005]. `String`, `Vec` and `Box` own heap memory and move.

### W1-Q4
- answer: 4
- grading: 1 = 4: `len()` counts UTF-8 bytes (1 + 2 + 1) [S001]. 0 = 3.

### W1-Q5
- answer: `B A L R`
- grading: 1 = B A L R: locals drop in reverse declaration order (`_b`, `_a`, `_p`), and `_p`'s fields drop in declaration order (`left`, then `right`) [S010]. 0.5 = `B A R L` (C++ member order). 0 = otherwise.

### W1-Q6
- answer: B
- grading: 1 = B: the handle moves into `keep`, back out, then into the vector; moved-from places are never dropped, and the single value is dropped once, when `v` goes out of scope [S010, S007]. C describes C++, where moved-from objects still get destructor calls [S007].

### W1-Q7
- answer: E0506
- grading: 1 = E0506: assigning to `limit` while the shared borrow `r` is still used later [S014]. Fix: use `r` before the assignment, or copy the value (`let r = limit;`).

### W1-Q8
- solution:
  ```rust
  fn smooth(v: &mut [i32]) {
      if v.is_empty() {
          return;
      }
      let mut prev = v[0];
      for x in v.iter_mut().skip(1) {
          let cur = *x;
          *x = (prev + cur) / 2;
          prev = cur;
      }
  }

  fn main() {
      let mut a = vec![10, 20, 30, 40];
      smooth(&mut a);
      println!("{a:?}");
      let mut b = [7];
      smooth(&mut b);
      println!("{b:?}");
  }
  ```
- answer: Keep the previous *original* value in a local (`i32` is `Copy`) while writing through one mutable borrow; an index loop `for i in 1..v.len()` with a saved `prev` is equally correct [S005, S006].
- grading: 1 = exact output, in place, no copy of the slice. 0.5 = exact output but `let orig = v.to_vec();`. 0 = wrong output (e.g. uses already-smoothed values: `[10, 15, 22, 31]`) or doesn't compile.

### W1-Q9
- answer: E0716
- grading: 1 = E0716: the `String` is a temporary dropped at the end of the statement while `first` still borrows from it (same pattern as the probe-verified `as_str()` case) [S014]. Fix: `let text = String::from("alpha beta"); let first = text.split(' ').next().unwrap();`. 0.5 = E0597.

### W1-Q10
- answer: (a) It borrows from `self` (the `Store`), by elision rule 3 (`&self` receiver lifetime goes to the outputs) [S010]. (b) `key` has a different, unrelated lifetime, so returning it would let the result outlive the caller's key: a lifetime error. Give both the same lifetime: `fn find<'a>(&'a self, key: &'a str) -> &'a str` [S005]. (c) The result is valid only while *both* the store and the key are alive, so a caller can't keep it after dropping either one [S005].
- grading: 1 = rule 3, the unrelated-lifetime reason with a correct signature, and the "both" promise. 0.5 = two of the three. 0 = says annotations extend the key's lifetime.

### W1-Q11
- solution:
  ```rust
  struct Node {
      value: i32,
      next: Option<Box<Node>>,
  }

  struct Stack {
      head: Option<Box<Node>>,
      len: usize,
  }

  impl Stack {
      fn push(&mut self, v: i32) {
          let old = self.head.take();
          self.head = Some(Box::new(Node { value: v, next: old }));
          self.len += 1;
      }
      fn pop(&mut self) -> Option<i32> {
          match self.head.take() {
              Some(node) => {
                  self.head = node.next;
                  self.len -= 1;
                  Some(node.value)
              }
              None => None,
          }
      }
  }

  fn main() {
      let mut s = Stack { head: None, len: 0 };
      for v in [1, 2, 3] {
          s.push(v);
      }
      println!("len {}", s.len);
      println!("{:?} {:?}", s.pop(), s.pop());
      s.push(9);
      println!("{:?} {:?} {:?} len {}", s.pop(), s.pop(), s.pop(), s.len);
  }
  ```
- answer: `self.head.take()` moves the old head out of `&mut self` and leaves `None`, so the new node can own it; `pop` takes the head, moves `next` into `head`, and returns the value. `Option<Box<Node>>` is the nullable `unique_ptr` [S015, S007, S001].
- grading: 1 = exact output with `take()` (or `mem::replace`), no `unsafe`/`Rc`/`clone`. 0.5 = exact output but restructured around a `Vec`. 0 = doesn't compile or wrong output.

### W1-Q12
- answer: B
- grading: 1 = B: `Option<Box<T>>` having the size of `Box<T>` is a documented guarantee [S009]. A (fat-pointer size) is observed, not guaranteed [S010]; C is observed only; D depends on `repr(Rust)` layout, which isn't specified [S010].

### W1-Q13
- answer: C
- grading: 1 = C: `borrow_mut` while a shared `Ref` (`a`) is alive panics at run time ("already borrowed") [S009]. A is fine; B takes two shared borrows (allowed); D's guards are temporaries dropped at the end of each statement, so the borrows don't overlap.

### W1-Q14
- answer: False
- grading: 1 = False: indexing a `Vec` stays bounds-checked, so a stale index picks the wrong (or a missing → panic) node. That's a logic bug, never memory unsafety; that is the trade-off arenas make [S003]. 0 = True.
