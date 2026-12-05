---
id: L06
title: "Lifetimes and temporaries (Lab 2: the C++ bug zoo)"
subtopics: [ST07, ST06, ST03]
minutes: 60
prerequisites: [L05]
---
# Lifetimes and temporaries (Lab 2: the C++ bug zoo)

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **diagnose** dangling references (E0597, E0515) and references to temporaries (E0716);
- **write** lifetime annotations for functions and structs that hold references, and read what they promise;
- **apply** the three elision rules to decide whether a signature needs annotations (E0106);
- **predict** where temporaries die in edition 2024 (tail expressions, `if let` vs `match`);
- **fix** the five classic C++ bugs as Rust compile errors (Lab 2).

## Theory

### "Don't return a reference to a local", enforced
Every C++ programmer has learned not to return `const std::string&` to a local, or keep a pointer
into an object that has been destroyed. That's UB the compiler may not even warn about
[C++: cpp-for-c-programmers/S011]. Rust turns that mental rule into a type-checked one: every reference
has a **lifetime**, the region of code where it is valid, and the borrow checker proves each reference
doesn't outlive the value it points to [S005, S003].

```text
let r;
{
    let x = 5;
    r = &x;          // error[E0597]: `x` does not live long enough
}
println!("{r}");     // r would dangle here

fn make() -> &'static String {     // (or any explicit lifetime)
    let s = String::from("x");
    &s               // error[E0515]: cannot return reference to local variable `s`
}
```

The fix is never "make the compiler stop complaining". Change who owns the data: return the owned
`String`, store the value in a longer-lived place, or borrow from a parameter [S005, S014].

▶ Check: L06-Q1

### Lifetime annotations describe, they don't extend
When a function returns a reference, the compiler must know *which input* it borrows from:

```text
fn longest(a: &str, b: &str) -> &str { … }   // error[E0106]: missing lifetime specifier
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str { … }   // OK
```

`'a` is a generic lifetime parameter. The signature says: "the result is valid for as long as *both*
arguments are", so at the call site the result can't outlive the shorter-lived argument [S005].
Annotations never make anything live longer. They state a relationship that the body is checked
against and that callers can rely on without reading the body [S005, S003].

A **struct that holds a reference** needs a lifetime parameter too: `struct Parser<'a> { input: &'a str }`.
A `Parser` can't outlive the string it parses. Without the parameter it's also E0106 (probe-verified)
[S005, S014].

`'static` means "valid for the whole program": string literals are `&'static str`. As a *bound*
(`T: 'static`) it means "contains no borrowed data with a shorter lifetime". An owned `String`
satisfies it. That's why `thread::spawn` asks for it (L15) [S005].

▶ Check: L06-Q2

### The three elision rules
Most signatures need no annotations because the compiler applies three rules [S010, S003]:
1. Each elided lifetime in the **parameters** becomes its own lifetime parameter.
2. If there is **exactly one** input lifetime, it is given to all elided output lifetimes.
3. If there is a `&self` or `&mut self` receiver, **its** lifetime is given to all elided outputs.

If an output lifetime is still undetermined after that, the signature is an error (E0106). So
`fn first_word(s: &str) -> &str` is fine (rule 2), `fn name(&self) -> &str` is fine (rule 3), and
`fn longest(a: &str, b: &str) -> &str` needs an annotation. Microsoft's training frames these rules as
the C programmer's mental model made explicit: "the returned pointer points into that argument" [S003].
`'_` asks for an inferred lifetime explicitly [S010].

### Temporaries in edition 2024
A temporary (the result of a function call that isn't bound to a name) normally dies at the end of the
statement:

```text
let s: &str = String::from("hi").as_str();   // error[E0716]: temporary value dropped while borrowed
println!("{s}");
```

The `String` is dropped at the `;`, so `s` would dangle; bind the owner first:
`let owned = String::from("hi"); let s = owned.as_str();` (probe-verified) [S014].

Edition 2024 changed two temporary scopes; old blog posts show the 2021 behaviour [S011]:
- **Tail expressions:** temporaries in a block's final expression now drop *before* the block's
  locals. `{ let c = RefCell::new(..); c.borrow().len() }` was E0597 in 2021 and compiles in 2024
  (probe-verified).
- **`if let`:** temporaries created in the scrutinee drop **before the `else` branch**, but still live
  through the `then` block. A `match` keeps them to the end of the whole statement. This matters for lock
  guards (L15), and the habit "bind a guard to its own `let`" stays the clearest code [S011, S017].

▶ Check: L06-Q3

## Worked examples

### 1. Elision, explicit lifetimes and a struct holding a reference
```rust
fn first_word(s: &str) -> &str {
    // elision rule 2: one input lifetime, given to the output
    s.split_whitespace().next().unwrap_or("")
}

fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

struct Parser<'a> {
    input: &'a str,
    pos: usize,
}

impl<'a> Parser<'a> {
    fn rest(&self) -> &'a str {
        &self.input[self.pos..] // borrows the input, not the Parser
    }
}

fn main() {
    let text = String::from("lifetimes are relationships");
    println!("{}", first_word(&text));

    let winner;
    {
        let short = String::from("tiny");
        winner = longest(&text, &short).len(); // copy the usize out while both live
    }
    println!("longest has {winner} bytes");

    let mut p = Parser { input: &text, pos: 0 };
    p.pos = 10;
    println!("rest = {}", p.rest());
}
```

### 2. Where temporaries die in edition 2024 (probe-verified)
```rust
struct Guard(&'static str);

impl Drop for Guard {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

impl Guard {
    fn get(&self, ok: bool) -> Option<u8> {
        if ok { Some(1) } else { None }
    }
}

fn main() {
    if let Some(v) = Guard("A").get(true) {
        println!("then {v}"); // the temporary guard is still alive here
    } else {
        println!("else A");
    }
    if let Some(v) = Guard("B").get(false) {
        println!("then {v}");
    } else {
        println!("else B"); // 2024: the guard was dropped before this branch
    }
    match Guard("C").get(false) {
        Some(v) => println!("some {v}"),
        None => println!("none C"), // match: the guard lives to the end of the statement
    }
    println!("end");
}
```
Output: `then 1`, `drop A`, `drop B`, `else B`, `none C`, `drop C`, `end`. In edition 2021 `drop B` would
come *after* `else B` [S011].

## Common misconceptions
- "Lifetime annotations make a value live longer." They only describe relationships the compiler checks [S005].
- "Every function returning a reference needs `'a`." Not when an elision rule applies [S010].
- "`'static` means allocated in static memory." As a bound it means "no short-lived borrows"; an owned `String` qualifies [S005].
- "`if let` and `match` keep temporaries alive equally long." Not in edition 2024 [S011].
- "A borrow error means the borrow checker is too strict; add `.clone()`." Usually the ownership design needs to change [S024].

## Summary
- Dangling references are compile errors: E0597 (borrowed value dies first), E0515 (reference to a local returned), E0716 (temporary dies first).
- `<'a>` annotations relate input and output lifetimes; they never extend a lifetime.
- Elision: one input lifetime, or `&self`, fills the outputs; otherwise E0106.
- Structs holding references carry a lifetime parameter.
- Edition 2024: tail-expression temporaries die before locals; `if let` scrutinee temporaries die before `else`, `match` ones at the end of the statement.

## Lab 2: The C++ bug zoo (~20 min)
Five classic C++ bugs, written in Rust. In C++ each compiles and fails (or silently corrupts memory)
at run time. In Rust each is a compile error. For each bug: paste the snippet into a Try it editor (any
`rust` block above, or the L06-Q4 editor) wrapped in `fn main() { … }`, run it, note the error code, then
fix it. L06-Q4 contains all five together; its fixed version is auto-graded.

| # | C++ bug | Rust snippet | Code to find |
|---|---|---|---|
| 1 | use after move | `let title = String::from("zoo"); let owner = title; println!("{title}");` | ? |
| 2 | iterator invalidation | `let mut nums = vec![1, 2, 3]; for n in &nums { if *n == 2 { nums.push(20); } }` | ? |
| 3 | dangling reference to a dead local | `let r: &i32; { let local = 42; r = &local; } println!("{r}");` | ? |
| 4 | two mutable aliases | `let mut count = 0; let a = &mut count; let b = &mut count; *a += 1; *b += 1;` | ? |
| 5 | reference to a temporary | `let upper: &str = String::from("temp").to_uppercase().as_str(); println!("{upper}");` | ? |

Write the five codes into your notes; L06-Q3 asks about bug 1. The expected codes are in the answer to
L06-Q4.

## Check questions

### L06-Q1
- subtopic: ST07
- type: short
- difficulty: 2
- question: Edition 2024. Which error code does this give?
  ```text
  struct Holder<'a> { s: &'a str }

  fn make<'a>() -> Holder<'a> {
      let owned = String::from("hi");
      Holder { s: &owned }
  }

  fn main() {
      println!("{}", make().s);
  }
  ```
- accept: E0515 | e0515
- answer: **E0515**: the function returns a value that references the local `owned`, which is dropped when `make` returns (probe-verified) [S014]. Fix: make `Holder` own a `String`, or take the string as a parameter and borrow from it.
- grading: 1 = E0515. 0.5 = E0597 (right idea, wrong code). 0 = otherwise.

### L06-Q2
- subtopic: ST07
- type: explain
- difficulty: 2
- question: For each signature, say whether it compiles without explicit lifetimes, and name the elision rule that applies (or E0106 if none does): (a) `fn trim_prefix(s: &str) -> &str` (b) `fn pick(a: &str, b: &str) -> &str` (c) `impl Config { fn name(&self, key: &str) -> &str }` (d) `fn count(a: &str, b: &str) -> usize`
- answer: (a) Compiles: one input lifetime is given to the output (rule 2). (b) E0106: two input lifetimes, no `self`, so the output is ambiguous; write `fn pick<'a>(a: &'a str, b: &'a str) -> &'a str` or tie it to the one actually returned (probe-verified). (c) Compiles: rule 3 gives `&self`'s lifetime to the output, so the result borrows from the `Config`, not from `key`. (d) Compiles: no output reference, so nothing needs elision (rule 1 just gives each input its own lifetime) [S010, S003].
- grading: 1 = all four with rules. 0.5 = three right. 0 = two or fewer.

### L06-Q3
- subtopic: ST03
- type: explain
- difficulty: 2
- question: Lab 2, bug 1. (a) Which error code does `let title = String::from("zoo"); let owner = title; println!("{title}");` give? (b) What does the equivalent C++ (`std::string owner = std::move(title); std::cout << title;`) do instead? (c) Give two fixes, one that keeps a single owner and one that keeps two independent strings.
- answer: (a) **E0382**, borrow of a moved value (probe-verified) [S014]. (b) It compiles and prints a moved-from string whose state is "valid but unspecified" (in practice often empty), a silent logic bug [S001]. (c) Single owner: print through the new owner (`println!("{owner}")`) or borrow instead of moving (`let owner = &title;`). Two strings: `let owner = title.clone();` [S001, S005].
- grading: 1 = E0382, the C++ moved-from behaviour, both fixes. 0.5 = two of the three. 0 = otherwise.

### L06-Q4
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: rust
- question: **Lab 2.** The starter contains the five zoo bugs. Fix each one with the smallest idiomatic change so that the program compiles and prints the expected output. Keep each bug's intent: bug 2 appends 20 once because the vector contains a 2; bug 4 increments `count` through two mutable references, one after the other. No `clone()` for bugs 2–5, no `unsafe`.
- starter:
  ```rust
  fn main() {
      // BUG 1: use after move
      let title = String::from("bug zoo");
      let owner = title;
      println!("title: {title}");

      // BUG 2: iterator invalidation
      let mut nums = vec![1, 2, 3];
      for n in &nums {
          if *n == 2 {
              nums.push(20);
          }
      }
      println!("nums: {nums:?}");

      // BUG 3: dangling reference
      let r: &i32;
      {
          let local = 42;
          r = &local;
      }
      println!("r: {r}");

      // BUG 4: two mutable aliases
      let mut count = 0;
      let a = &mut count;
      let b = &mut count;
      *a += 1;
      *b += 1;
      println!("count: {count}");

      // BUG 5: reference to a temporary
      let upper: &str = String::from("temp").to_uppercase().as_str();
      println!("upper: {upper}");
      let _ = owner;
  }
  ```
- expected:
  ```
  title: bug zoo
  nums: [1, 2, 3, 20]
  r: 42
  count: 2
  upper: TEMP
  ```
- solution:
  ```rust
  fn main() {
      // BUG 1 (E0382): print through the new owner
      let title = String::from("bug zoo");
      let owner = title;
      println!("title: {owner}");

      // BUG 2 (E0502): decide while reading, mutate after the borrow ends
      let mut nums = vec![1, 2, 3];
      let has_two = nums.contains(&2);
      if has_two {
          nums.push(20);
      }
      println!("nums: {nums:?}");

      // BUG 3 (E0597): the referent must live at least as long as the reference
      let local = 42;
      let r: &i32 = &local;
      println!("r: {r}");

      // BUG 4 (E0499): finish with one &mut before creating the next
      let mut count = 0;
      let a = &mut count;
      *a += 1;
      let b = &mut count;
      *b += 1;
      println!("count: {count}");

      // BUG 5 (E0716): bind the owner, then borrow from it
      let owned = String::from("temp").to_uppercase();
      let upper: &str = owned.as_str();
      println!("upper: {upper}");
  }
  ```
- answer: Codes (probe-verified): 1 = E0382, 2 = E0502, 3 = E0597, 4 = E0499, 5 = E0716 [S014]. Fixes: use the new owner; read first, then mutate; move the local to the outer scope; use the first `&mut` completely before the second (NLL); bind the temporary to a named owner [S006, S005].
- grading: 1 = exact output and each fix keeps the intent without clone/unsafe. 0.5 = exact output but one fix sidesteps a bug's point (e.g. deletes bug 4's second reference, or clones in bug 5). 0 = doesn't compile or wrong output.
