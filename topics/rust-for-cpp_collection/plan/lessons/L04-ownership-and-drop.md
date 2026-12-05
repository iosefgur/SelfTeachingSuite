---
id: L04
title: "Ownership and Drop: RAII without the rule of five"
subtopics: [ST05]
minutes: 60
prerequisites: [L02]
---
# Ownership and Drop: RAII without the rule of five

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **state** the three ownership rules and relate them to C++ RAII;
- **implement** `Drop` as a destructor and end a value's life early with `drop(x)`;
- **predict** drop order for locals, struct fields, overwritten values and moved values;
- **explain** why Rust needs no rule of five, and use `mem::take`/`mem::replace` to move out of a `&mut`;
- **explain** why leaking is not unsafe in Rust and what that means for code that relies on destructors.

## Theory

### Ownership is RAII made mandatory
The Book states the rules [S005]:
1. Each value has an **owner** (a variable, a field, a collection slot).
2. There is exactly **one owner at a time**; a move transfers it (L02).
3. When the owner goes out of scope, the value is **dropped**: its destructor runs and its resources
   (heap memory, file handles, locks) are released.

The Book itself notes that this is the pattern C++ calls RAII [S005], and Rust By Example demonstrates it
by running a program under valgrind and finding no leaks [S008]. The difference: in C++, RAII is a
convention. You can still write `new` without `delete`, keep a raw owning pointer, or copy a handle by
accident. In safe Rust every heap allocation has an owner and is freed by a drop. There is no `delete`
and no `free` [S001, S018]. "Use after free" and "double free" are impossible in safe Rust [S018].

▶ Check: L04-Q1

### `Drop` is the destructor
Implement the `Drop` trait to run code when a value dies [S005, S007]:

```text
impl Drop for TempFile {
    fn drop(&mut self) {
        // like ~TempFile(): delete the file, close the handle, …
    }
}
```

- After your `drop` returns, the compiler-generated **drop glue** drops every field automatically,
  as a C++ destructor destroys members after its body [S007, S010].
- You can't call `x.drop()` yourself: that's **E0040** ("explicit use of destructor method",
  probe-verified). To end a value's life early, call the free function `drop(x)`, which simply takes
  ownership and lets the value go out of scope [S007].
- `drop` takes `&mut self` and returns nothing. A destructor can't report failure; the API guidelines
  say destructors never fail (C-DTOR-FAIL), so offer an explicit `close(self) -> Result<…>` if errors
  matter [S023].

▶ Check: L04-Q2

### Drop order
The Reference fixes the order [S010]:
- **Variables** in a scope drop in **reverse declaration order**, as C++ locals do [S007, S010].
- **Struct and tuple fields** drop in **declaration order**: first field first. Arrays drop from the
  first element to the last.
- **Assigning** to an initialized place drops the old value immediately, before the assignment
  completes.
- **Moved-out** values are not dropped at the old place. Their new owner drops them, so nothing is dropped
  twice and no destructor runs on a moved-from shell (C++ runs destructors on moved-from objects) [S007].
- A value bound to `_` (as in `let _ = make();`) is not bound at all, so it drops at the end of that
  statement. `let _guard = make();` keeps it alive until the end of the scope.

(C++ destroys non-static members in **reverse** declaration order. That C++ fact isn't sourced in this
collection yet (RR-001 a), so treat it as background, not as an exam fact.)

▶ Check: L04-Q3

### No rule of five; moving out of a borrow; leaks
**Rule of three/five/zero, Rust edition** [S007, S016]:
- There are no copy or move constructors and no assignment operators to write. A move is always a bit
  copy, so the C++ rule of *five* has nothing to apply to [S016, S007].
- The rule of *three* survives in spirit: a type that needs a custom `Drop` usually manages a resource
  and therefore needs a custom `Clone` too (or no `Clone`) [S007].
- The rule of *zero* is the default: fields that own their resources (`String`, `Vec`, `Box`)
  need no `Drop` and get `#[derive(Clone)]` [S007] [C++: cpp-for-c-programmers/S006].

**Moving out of a `&mut`.** You can't move a field out through a reference (that's E0507, L05), since it
would leave a hole the owner later drops. Leave something valid behind instead [S007, S024]:
- `std::mem::take(&mut self.buf)` moves the value out and leaves `Default::default()` (an empty `Vec`);
- `std::mem::replace(&mut slot, new_value)` swaps in a given value and returns the old one;
- `opt.take()` on an `Option` leaves `None`, the Rust form of "moved-from `unique_ptr` is null".

**Leaks are safe.** Rust doesn't guarantee that destructors run: `std::mem::forget(x)` is a safe
function, and reference-counted cycles (L07–L08) leak silently [S016]. Leaking is a bug, never UB, and
**unsafe code must not rely on `Drop` running for soundness** [S016, S010]. Scope guards built on
`Drop` (lock guards, "rollback unless committed") are still the normal pattern for correctness, the
*RAII guard* pattern [S024].

▶ Check: L04-Q4

## Worked examples

### 1. Watching the drop order (probe-verified)
```rust
struct Noisy(&'static str);

impl Drop for Noisy {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

struct Pair {
    first: Noisy,
    second: Noisy,
}

fn take(n: Noisy) {
    println!("took {}", n.0);
} // n is dropped here

fn main() {
    let _a = Noisy("a");
    let pair = Pair { first: Noisy("first"), second: Noisy("second") };
    let mut c = Noisy("c-old");
    println!("c is {}", c.0);
    c = Noisy("c-new"); // the old value is dropped right here
    let m = Noisy("moved");
    take(m); // dropped inside take, never again in main
    let _b = Noisy("b");
    println!("end of main: {} {} {}", c.0, pair.first.0, pair.second.0);
}
```
Output:
```text
c is c-old
drop c-old
took moved
drop moved
end of main: c-new first second
drop b
drop c-new
drop first
drop second
drop a
```
Locals go in reverse (`_b`, `c`, `pair`, `_a`), and inside `pair` the fields go in declaration order
(`first`, then `second`) [S010].

### 2. `mem::take` and an RAII guard
```rust
use std::mem;

struct Logger {
    pending: Vec<String>,
}

impl Logger {
    fn flush(&mut self) -> Vec<String> {
        mem::take(&mut self.pending) // move out, leave an empty Vec behind
    }
}

struct Indent(usize);

impl Drop for Indent {
    fn drop(&mut self) {
        println!("{}leave level {}", "  ".repeat(self.0), self.0);
    }
}

fn main() {
    let mut log = Logger { pending: vec![String::from("boot"), String::from("ready")] };
    let batch = log.flush();
    println!("flushed {:?}, left {:?}", batch, log.pending);

    let _outer = Indent(1);
    {
        let _inner = Indent(2);
        println!("    working");
    } // _inner dropped here
    let early = Indent(3);
    drop(early); // ends its life now, not at the end of main
    println!("  back at level 1");
}
```

## Common misconceptions
- "Rust guarantees destructors run, so leaks are impossible." `mem::forget` and `Rc` cycles leak in
  safe code; leaking is safe [S016].
- "Fields drop in reverse order like C++ members." Rust drops fields in declaration order [S010].
- "I can call `x.drop()` to destroy early." That's E0040; use `drop(x)` [S007].
- "A moved-from value is dropped twice / its destructor still runs." Only the new owner drops it [S010, S007].
- "I need a move constructor for types that own memory." Moves are bit copies; nothing to write [S016].

## Summary
- One owner per value; dropping the owner releases the value: RAII, enforced.
- `impl Drop` = destructor; drop glue then drops the fields; `drop(x)` ends a life early.
- Locals drop in reverse declaration order, fields in declaration order; overwriting drops the old value at once; moved values drop only once, at their new owner.
- No rule of five; Clone + Drop go together; `mem::take`/`replace`/`Option::take` move out of `&mut`.
- Leaks are safe: never rely on `Drop` for soundness, but do use it for RAII guards.

## Check questions

### L04-Q1
- subtopic: ST05
- type: mcq
- difficulty: 1
- question: In `fn build() -> usize { let s = String::from("temporary"); s.len() }`, when is the heap buffer of `s` freed?
- options: A) Never: the program must call `free` or `delete` B) When the garbage collector runs C) When `s` goes out of scope at the end of `build`, by its drop D) At program exit, because strings are reference counted
- answer: C
- grading: 1 = C. The owner `s` goes out of scope at the end of the function and the value is dropped, freeing the buffer: RAII enforced by ownership [S005]. Rust has no GC (B) and no manual `free` in safe code (A); D describes nothing in Rust.

### L04-Q2
- subtopic: ST05
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code and rewrite the second line of `main` so that "closing 1" is printed before "after close".
  ```text
  struct Conn(u8);
  impl Drop for Conn {
      fn drop(&mut self) { println!("closing {}", self.0); }
  }
  fn main() {
      let c = Conn(1);
      c.drop();
      println!("after close");
  }
  ```
- answer: It doesn't compile: **E0040**, explicit use of a destructor method (probe-verified) [S014]. Rust forbids calling `Drop::drop` directly, because the value would still be dropped again at the end of scope. Use the free function: `drop(c);` (`std::mem::drop`), which takes ownership so the value dies right there [S007].
- grading: 1 = E0040, reason (double drop / not allowed), and `drop(c)`. 0.5 = fix without the code or reason. 0 = says it compiles.

### L04-Q3
- subtopic: ST05
- type: short
- difficulty: 2
- question: What does this print? Write the lines in order, separated by spaces (e.g. `drop x drop y …`).
  ```text
  struct Noisy(&'static str);
  impl Drop for Noisy {
      fn drop(&mut self) { println!("drop {}", self.0); }
  }
  fn main() {
      let x = Noisy("x");
      {
          let _y = Noisy("y");
          let _ = Noisy("u");
          println!("inner");
      }
      drop(x);
      let _z = Noisy("z");
      println!("end");
  }
  ```
- accept: drop u inner drop y drop x end drop z
- answer: `drop u`, `inner`, `drop y`, `drop x`, `end`, `drop z` (probe-verified). `let _ = …` doesn't bind, so `u` dies at the end of its statement; `_y` lives to the end of the inner block; `drop(x)` ends `x` early; `_z` drops at the end of `main` [S010, S007].
- grading: 1 = exact order. 0.5 = only the `_` case wrong (`drop u` after `inner`). 0 = otherwise.

### L04-Q4
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: rust
- question: A C++ `Inbox` class has `std::vector<std::string> take_all()` that does `auto out = std::move(items_); items_.clear(); return out;`. Implement `Inbox::take_all(&mut self) -> Vec<String>` in Rust without cloning, using `std::mem::take`. Then implement `Drop` for `Inbox` so that it prints `inbox dropped with N item(s)` with the number of items still inside.
- starter:
  ```rust
  use std::mem;

  struct Inbox {
      items: Vec<String>,
  }

  impl Inbox {
      fn take_all(&mut self) -> Vec<String> {
          // your code
          Vec::new()
      }
  }

  // impl Drop for Inbox { ... }

  fn main() {
      let mut inbox = Inbox { items: vec![String::from("a"), String::from("b")] };
      let got = inbox.take_all();
      println!("got {:?}", got);
      inbox.items.push(String::from("c"));
      println!("end of main");
  }
  ```
- expected:
  ```
  got ["a", "b"]
  end of main
  inbox dropped with 1 item(s)
  ```
- solution:
  ```rust
  use std::mem;

  struct Inbox {
      items: Vec<String>,
  }

  impl Inbox {
      fn take_all(&mut self) -> Vec<String> {
          mem::take(&mut self.items)
      }
  }

  impl Drop for Inbox {
      fn drop(&mut self) {
          println!("inbox dropped with {} item(s)", self.items.len());
      }
  }

  fn main() {
      let mut inbox = Inbox { items: vec![String::from("a"), String::from("b")] };
      let got = inbox.take_all();
      println!("got {:?}", got);
      inbox.items.push(String::from("c"));
      println!("end of main");
  }
  ```
- answer: `mem::take(&mut self.items)` moves the vector out and leaves an empty one, so `self` stays valid [S007, S024]. `Drop` runs when `inbox` goes out of scope after "end of main" (`got` drops too, but prints nothing).
- grading: 1 = `mem::take` (or `mem::replace(&mut self.items, Vec::new())`), a correct `Drop`, exact output. 0.5 = correct output via `self.items.clone()` + `clear()` (an unnecessary copy). 0 = doesn't compile (e.g. tries `self.items` by value: E0507) or wrong output.
