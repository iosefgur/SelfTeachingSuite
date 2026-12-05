---
id: L05
title: "Borrowing: aliasing XOR mutation"
subtopics: [ST06]
minutes: 60
prerequisites: [L04]
---
# Borrowing: aliasing XOR mutation

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **map** `&T` and `&mut T` to `const T&` and `T&`, and say what Rust adds (non-null, never dangling, exclusive mutation);
- **apply** the rule "many shared borrows XOR one mutable borrow" to predict E0499 and E0502;
- **explain** non-lexical lifetimes: a borrow ends at its last use;
- **diagnose** E0505, E0506, E0507 and E0596 and pick the right fix;
- **rewrite** a C++ loop that invalidates iterators so that it compiles in Rust.

## Theory

### References: `const T&` and an exclusive `T&`
A function that only needs to look at a value **borrows** it instead of taking ownership [S005]:
- `&T`, a **shared reference**, reads only. It's the closest thing to `const T&`, and you can have
  as many as you like at once.
- `&mut T`, a **mutable (exclusive) reference**, may modify. It's like `T&`, but while it exists no
  other reference to the same value may be used. Comprehensive Rust calls it an *exclusive* reference
  to stress that uniqueness, not mutability, is the point [S001].

Differences from C++ references and pointers [S001, S018]:
- A reference is **always valid and non-null**; the compiler proves it doesn't outlive its referent
  (L06). Nullable or "maybe dangling" pointers exist only as raw pointers in `unsafe` (L16).
- Borrowing is **explicit at the call site**: `len(&s)`, `push_one(&mut v)`. A reader of the call can
  see that `v` may change.
- The `.` operator auto-dereferences, so there is no `->`. Use `*r` to read or write the referent
  explicitly (`*count += 1`).
- Assigning to a reference *variable* rebinds it to another referent. A C++ reference can't be
  reseated, and assignment through it changes the referent [S001].
- `&mut` requires the owner to be declared `mut`: borrowing an immutable binding mutably is **E0596**
  [S014].

▶ Check: L05-Q1

### Aliasing XOR mutation
The core rule: **at any point, a value has either any number of shared borrows or exactly one mutable
borrow, never both** [S005, S001]. Brown's interactive Book calls this the *Pointer Safety Principle*:
"data should never be aliased and mutated at the same time" [S006].

Why it matters to a C++ programmer: the classic iterator-invalidation bug. Holding a pointer or iterator
into a `std::vector` and then calling `push_back` may reallocate the buffer and leave the pointer
dangling: UB at run time [C++: cpp-for-c-programmers/S008]. In Rust the same program doesn't compile:

```text
let mut v = vec![1, 2, 3];
let first = &v[0];       // shared borrow of v
v.push(4);               // needs &mut v while `first` is still live
println!("{first}");     // error[E0502]: cannot borrow `v` as mutable
                         //               because it is also borrowed as immutable
```

`push` might reallocate, so a live `&v[0]` and a `&mut v` can't coexist [S006, S014]. The same rule
gives **E0499** for two live `&mut` borrows of one value and rejects `for x in &v { v.push(*x); }`,
since the loop holds a shared borrow of `v` for its whole duration (E0502, probe-verified). Across
threads the same rule rules out data races (L15).

▶ Check: L05-Q2

### Borrows end at their last use (NLL)
A borrow doesn't last to the end of the enclosing block. It lasts until the reference's **last use**.
These *non-lexical lifetimes* (NLL) came with edition 2018 [S012, S006]. So this compiles:

```text
let mut v = vec![1, 2, 3];
let first = &v[0];
println!("{first}");     // last use of `first`: the borrow ends here
v.push(4);               // fine
```

Brown's model makes this concrete with **permissions** on each *place* (variable, field, `*r`) [S006]:
- a `let mut` binding starts with **R**ead, **W**rite and **O**wn (move or drop);
- creating `&v` removes W and O from `v` while the reference is live (`v` stays readable);
- creating `&mut v` removes **all** of `v`'s permissions while it's live, and the reference gets them;
- permissions come back when the reference is no longer used.

When the compiler rejects a line, ask: "which permission does this line need, and which live borrow took
it away?" It's a teaching model, not rustc's actual algorithm, but it predicts the errors well [S006].

▶ Check: L05-Q3

### The other borrow errors and their fixes
All verified with the course toolchain [S014]:

| Code | What you did | Typical fix |
|---|---|---|
| E0499 | two live `&mut` to the same value | finish using one before creating the other; split the data (`split_at_mut`, separate fields) |
| E0502 | `&mut` while a `&` is live (or vice versa) | reorder so the shared borrow's last use comes first; copy the value out (`let first = v[0];`) |
| E0505 | moved a value while it was borrowed | finish using the borrow before the move, or borrow instead of moving |
| E0506 | assigned to a value while it was borrowed | same: end the borrow first |
| E0507 | moved out of a reference (`let s = v[0];` for `Vec<String>`) | borrow (`&v[0]`), `clone()`, or `mem::take`/`swap_remove`/`Option::take` |
| E0596 | `&mut` of a non-`mut` binding | declare it `let mut` |

Borrow-checker problems are often design problems. Before reaching for `.clone()` to silence the error
(a listed anti-pattern [S024]), check whether the borrow can end sooner, or whether you can compute
first and mutate after.

▶ Check: L05-Q4

## Worked examples

### 1. Shared and exclusive borrows in function signatures
```rust
fn total_len(words: &[String]) -> usize {
    let mut n = 0;
    for w in words {
        n += w.len(); // read through a shared borrow
    }
    n
}

fn shout_all(words: &mut Vec<String>) {
    for w in words.iter_mut() {
        *w = w.to_uppercase(); // write through an exclusive borrow
    }
    words.push(String::from("!"));
}

fn main() {
    let mut words = vec![String::from("borrow"), String::from("check")];
    println!("before: {} bytes", total_len(&words));
    shout_all(&mut words);
    println!("after: {:?} ({} bytes)", words, total_len(&words));
}
```

### 2. Non-lexical lifetimes, and iterator invalidation done right
```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    println!("first = {first}"); // last use of the borrow
    v.push(4); // allowed: the shared borrow already ended

    // C++: for (int x : v) if (x % 2 == 0) v.push_back(x * 10);  -- UB if push_back reallocates
    // Rust: compute first, then mutate
    let mut extra = Vec::new();
    for x in &v {
        if x % 2 == 0 {
            extra.push(x * 10);
        }
    }
    v.extend(extra);
    println!("{v:?}");

    let n = v[0]; // i32 is Copy: copying out ends the borrow at once
    v.push(n);
    println!("{v:?}");
}
```

## Common misconceptions
- "`&mut T` is just `T&`." It's `T&` plus a promise that no other reference is used meanwhile [S001].
- "A borrow lasts until the end of the block." It ends at its last use (NLL) [S006].
- "The borrow checker only stops dangling pointers." It also stops aliased mutation such as iterator
  invalidation and data races [S006, S005].
- "Clone until it compiles." Cloning to satisfy the borrow checker is an anti-pattern; reorder or
  restructure first [S024].
- "References can be null." Only raw pointers can; use `Option<&T>` for "maybe a reference" (L07) [S009].

## Summary
- `&T` ≈ `const T&` (many at once); `&mut T` ≈ exclusive `T&` (one at a time); both are non-null and never dangle.
- Aliasing XOR mutation: E0499 (two `&mut`), E0502 (`&` + `&mut`).
- Borrows end at their last use (NLL); reorder code to end them early.
- E0505/E0506: don't move or assign while borrowed; E0507: don't move out of a borrow; E0596: missing `mut`.
- Iterator invalidation is a compile error: compute first, mutate after.

## Check questions

### L05-Q1
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: Which statement about `fn bump(counter: &mut u32)` is correct?
- options: A) It's exactly C++ `void bump(uint32_t& counter)`; the caller writes `bump(c)` B) It's like `uint32_t&`, but while `counter` is in use no other reference to the same `u32` may be used, and the caller writes `bump(&mut c)` C) It's like `uint32_t*`: it may be null, so `bump` must check it D) It copies the `u32` in and back out on return
- answer: B
- grading: 1 = B: a `&mut` is an exclusive, non-null, never-dangling reference, and borrowing is explicit at the call site [S001, S005]. A misses exclusivity and the explicit `&mut`; C describes raw pointers (references are never null) [S018]; D describes nothing in Rust.

### L05-Q2
- subtopic: ST06
- type: explain
- difficulty: 2
- question: Edition 2024. Does this compile? If not, give the error code, name the C++ bug it corresponds to, and give a fix that keeps the program's intent (print the original first element, then the vector).
  ```text
  fn main() {
      let mut scores = vec![70, 85, 90];
      let best = &scores[2];
      scores.push(100);
      println!("{best} {scores:?}");
  }
  ```
- answer: It doesn't compile: **E0502**, `scores` can't be borrowed mutably (for `push`) while the shared borrow `best` is still used later (probe-verified pattern) [S014]. It's the C++ iterator/pointer-invalidation bug: `push_back` may reallocate and leave `best` dangling [S006] [C++: cpp-for-c-programmers/S008]. Fixes: copy the value out (`let best = scores[2];`, an `i32` is `Copy`), or print `best` before the `push` so the borrow ends first (NLL) [S006].
- grading: 1 = E0502, invalidation/reallocation reason, a working fix. 0.5 = two of the three. 0 = says it compiles, or "fixes" with `unsafe`.

### L05-Q3
- subtopic: ST06
- type: true-false
- difficulty: 2
- question: Edition 2024. This program compiles, because the shared borrow `first` ends at its last use, before `push` needs a mutable borrow:
  ```text
  fn main() {
      let mut v = vec![String::from("a")];
      let first = &v[0];
      println!("{first}");
      v.push(String::from("b"));
      println!("{}", v.len());
  }
  ```
- answer: True
- grading: 1 = True: with non-lexical lifetimes a borrow lasts until its last use, so the permissions on `v` are restored before `push` (probe-verified pattern) [S006, S012]. 0 = False (assumes borrows last until the end of the block).

### L05-Q4
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: rust
- question: This C++ loop has undefined behaviour because `push_back` may reallocate while the range-for iterates:
  ```text
  for (const auto& name : names)
      if (name.size() > 4) names.push_back(name + "!");
  ```
  Write `fn add_loud(names: &mut Vec<String>)` that has the intended effect without cloning the whole vector: append `<name>!` for every name longer than 4 bytes that was in the vector before the call.
- starter:
  ```rust
  fn add_loud(names: &mut Vec<String>) {
      // your code
  }

  fn main() {
      let mut names = vec![String::from("Ada"), String::from("Bjarne"), String::from("Graydon")];
      add_loud(&mut names);
      println!("{names:?}");
  }
  ```
- expected:
  ```
  ["Ada", "Bjarne", "Graydon", "Bjarne!", "Graydon!"]
  ```
- solution:
  ```rust
  fn add_loud(names: &mut Vec<String>) {
      let mut extra = Vec::new();
      for name in names.iter() {
          if name.len() > 4 {
              extra.push(format!("{name}!"));
          }
      }
      names.extend(extra);
  }

  fn main() {
      let mut names = vec![String::from("Ada"), String::from("Bjarne"), String::from("Graydon")];
      add_loud(&mut names);
      println!("{names:?}");
  }
  ```
- answer: Collect the new strings while only reading (`&` borrow), then mutate once the shared borrow has ended (`extend`). An index loop over `0..names.len()` (fixed length taken before the loop) is also correct [S006, S005].
- grading: 1 = exact output; read phase then write phase (or a fixed-length index loop); no cloning of the whole vector. 0.5 = correct output but `let copy = names.clone();` and iterating the copy. 0 = doesn't compile (E0502) or loops forever.
