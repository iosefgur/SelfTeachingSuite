---
id: L08
title: "Interior mutability, cycles and arenas"
subtopics: [ST10, ST11]
minutes: 45
prerequisites: [L07]
---
# Interior mutability, cycles and arenas

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

Day 8 is also the **W1 review** day: this lesson is shorter (about 30 minutes) so the review fits.

## Objectives
By the end you can:
- **explain** interior mutability and why Rust has no `const_cast`;
- **choose** between `Cell`, `RefCell`, `OnceCell`/`LazyCell` and their thread-safe counterparts;
- **predict** when a `RefCell` borrow fails at run time, and avoid it with `try_borrow*` or shorter borrows;
- **build** a tree with `Rc` children and `Weak` parent pointers, and explain why `Rc` cycles leak;
- **model** graph-shaped data with an arena and indices, and explain why a doubly linked list is a bad first exercise.

## Theory

### Mutation through `&T`: interior mutability
Shared ownership (`Rc`, L07) and shared borrows (`&T`) only allow reading. Sometimes a value behind
`&self` must still change: a cache, a counter, a lazily computed field. C++ uses `mutable` members, or
casts `const` away. In safe Rust you cannot turn a `&` into a `&mut`; Microsoft's mapping lists no
equivalent for `const_cast` [S004] [C++: cpp-for-c-programmers/S031]. Instead, a few types allow
**interior mutability**: mutation through a shared reference, with the safety check moved to run time
or designed so it can't be misused [S009]. All of them are built on the primitive `UnsafeCell` [S009, S017].

| Type | How it stays safe | Cost / failure | Use for |
|---|---|---|---|
| `Cell<T>` | values are copied in and out (`get`, `set`, `replace`); it never hands out a reference to the inside | none | counters, flags, small `Copy` fields |
| `RefCell<T>` | `borrow()` / `borrow_mut()` track borrows at **run time** | a conflicting borrow **panics** ("already borrowed"); `try_borrow*` return `Err` instead | mutating structures inside `Rc`, caches behind `&self` |
| `OnceCell<T>` | written once (`get_or_init`) | none after the first write | lazily computed fields |
| `LazyCell<T, F>` | runs its initializer on first access | — | lazy values with a known initializer |

None of these is `Sync`: they're single-threaded. The thread-safe ladder is `Mutex`/`RwLock` (a
`RefCell` that blocks instead of panicking), `OnceLock`, `LazyLock` and the atomics (thread-safe
`Cell`s) [S009, S017]. L15 climbs it.

▶ Check: L08-Q1

### `RefCell` moves the borrow rules to run time
`RefCell` enforces exactly the rules of L05 (many readers or one writer), but on each call [S009]:
- `borrow()` returns a `Ref<T>` guard and `borrow_mut()` a `RefMut<T>` guard; a guard ends the borrow
  when it's dropped;
- a `borrow_mut()` while any guard is alive **panics**. It's never UB, but it is a crash, so it's a
  *logic error moved to run time*;
- keep guards short: borrow, use, drop. Don't hold a guard across a call that might borrow again
  (a recursive call, a callback).

Comprehensive Rust and Microsoft's training both warn against using `RefCell` to "turn off" the borrow
checker by reflex: first look for a design that the compiler can check [S001, S003].

▶ Check: L08-Q2

### Back-pointers, cycles and why no doubly linked list first
In C++ a tree with parent pointers or a doubly linked list is a few raw pointers. In Rust each pointer
must say who owns what:
- `Rc<RefCell<Node>>` everywhere gives shared, mutable nodes, but **two `Rc`s pointing at each other
  form a cycle**, and neither count ever reaches zero: a leak. Leaks are safe, but they are still
  bugs [S009, S016].
- The standard fix: **owning pointers go down, `Weak` pointers go up**. A parent holds
  `Rc<Node>` children, and a child holds `Weak<Node>` back to its parent. `upgrade()` returns `None`
  once the parent is gone [S005, S009].

*Learning Rust With Entirely Too Many Linked Lists* builds a safe doubly linked deque from
`Rc<RefCell<…>>` + `Weak` and calls the result a demonstration that it's "a very bad idea": verbose,
slow and still easy to get wrong. Real doubly linked structures in std use raw pointers inside `unsafe`
[S015]. The std docs advise a `LinkedList` only if you are "absolutely certain" you want one, and
`Vec` or `VecDeque` almost always do better [S027]. That's why this course never asks you to write
one.

▶ Check: L08-Q3

### Arenas and indices
For graph-shaped data the idiomatic answer is usually an **arena**: store all nodes in one `Vec<Node>`
and link them by **index** (`usize`, or a small `Copy` newtype) instead of by pointer. Microsoft's case
study ports a C++ `shared_ptr` tree with `enable_shared_from_this` parent links to exactly this
[S003, S004]. Why it fits Rust:
- one owner (the `Vec`), so no `Rc`, no `RefCell`, no cycles and no leaks;
- indices are `Copy`, so you can hold many of them while mutating the arena through `&mut`;
- nodes sit contiguously: cache-friendly, one allocation pattern.

The cost: an index can become **stale** if you remove a node and reuse its slot. That's a logic bug
(wrong node), never memory corruption, because indexing stays bounds-checked. Deletion needs a free list
or generation counters [S003, S024].

▶ Check: L08-Q4

## Worked examples

### 1. `Cell`, `RefCell` and a `try_borrow_mut` that doesn't panic
```rust
use std::cell::{Cell, OnceCell, RefCell};

struct Service {
    calls: Cell<u32>, // a counter behind &self
    log: RefCell<Vec<String>>, // a growable log behind &self
    name: OnceCell<String>, // computed once, on first use
}

impl Service {
    fn handle(&self, req: &str) {
        self.calls.set(self.calls.get() + 1);
        self.log.borrow_mut().push(format!("handled {req}")); // guard dropped at the ;
    }
    fn name(&self) -> &str {
        self.name.get_or_init(|| String::from("svc-1"))
    }
}

fn main() {
    let s = Service { calls: Cell::new(0), log: RefCell::new(Vec::new()), name: OnceCell::new() };
    s.handle("a");
    s.handle("b");
    println!("{} calls: {:?} by {}", s.calls.get(), s.log.borrow(), s.name());

    let reader = s.log.borrow(); // a live shared guard
    println!("writer refused: {}", s.log.try_borrow_mut().is_err()); // Err, no panic
    drop(reader);
    s.log.borrow_mut().clear(); // fine now
    println!("log len = {}", s.log.borrow().len());
}
```

### 2. A tree with `Weak` parent pointers
```rust
use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    name: String,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn node(name: &str) -> Rc<Node> {
    Rc::new(Node {
        name: name.to_string(),
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(Vec::new()),
    })
}

fn path(n: &Rc<Node>) -> String {
    match n.parent.borrow().upgrade() {
        Some(p) => format!("{}/{}", path(&p), n.name),
        None => n.name.clone(),
    }
}

fn main() {
    let root = node("root");
    let src = node("src");
    let main_rs = node("main.rs");
    *src.parent.borrow_mut() = Rc::downgrade(&root);
    root.children.borrow_mut().push(Rc::clone(&src));
    *main_rs.parent.borrow_mut() = Rc::downgrade(&src);
    src.children.borrow_mut().push(Rc::clone(&main_rs));

    println!("{}", path(&main_rs));
    println!("root: strong={} weak={}", Rc::strong_count(&root), Rc::weak_count(&root));
    println!("root has {} child(ren)", root.children.borrow().len());
    drop(root); // no cycle: the parent link is Weak, so root is freed here
    println!("src's parent alive: {}", src.parent.borrow().upgrade().is_some());
}
```

### 3. The same idea with an arena
```rust
struct Dir {
    name: &'static str,
    parent: Option<usize>, // index into the arena, not a pointer
}

struct Tree {
    nodes: Vec<Dir>,
}

impl Tree {
    fn add(&mut self, name: &'static str, parent: Option<usize>) -> usize {
        self.nodes.push(Dir { name, parent });
        self.nodes.len() - 1
    }
    fn path(&self, mut id: usize) -> String {
        let mut parts = vec![self.nodes[id].name];
        while let Some(p) = self.nodes[id].parent {
            parts.push(self.nodes[p].name);
            id = p;
        }
        parts.reverse();
        parts.join("/")
    }
}

fn main() {
    let mut t = Tree { nodes: Vec::new() };
    let root = t.add("root", None);
    let src = t.add("src", Some(root));
    let file = t.add("main.rs", Some(src));
    let docs = t.add("docs", Some(root));
    println!("{}", t.path(file));
    println!("{}", t.path(docs));
    println!("{} nodes, one owner", t.nodes.len());
}
```
No `Rc`, no `RefCell`, no `Weak`: the `Vec` owns everything, and links are plain numbers [S003].

## Common misconceptions
- "`RefCell` turns off the borrow checker." It applies the same rules at run time and panics on violation [S009].
- "`RefCell` is a lock." It's single-threaded and panics instead of blocking; `Mutex` is the thread-safe one [S009, S017].
- "`Rc` cycles are freed when the last outside owner goes." They leak; use `Weak` for back-links [S009].
- "Rust can't do linked lists." It can (safely with `Rc`/`Weak`, or with `unsafe`), but it's clumsy, and usually the wrong structure anyway [S015, S027].
- "Indices are just unsafe pointers." A stale index picks the wrong node, but indexing stays bounds-checked: a logic bug, not UB [S003].

## Summary
- Interior mutability = mutation through `&T`; no `const_cast` in safe Rust.
- `Cell` (copy in/out), `RefCell` (run-time borrow checks, panics), `OnceCell`/`LazyCell` (init once); none are `Sync`.
- Thread-safe ladder: `Mutex`/`RwLock`, `OnceLock`/`LazyLock`, atomics (L15).
- Owning `Rc` pointers down, `Weak` pointers up; `Rc` cycles leak.
- Prefer arenas with indices for graphs; don't start with a doubly linked list.

## Check questions

### L08-Q1
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: A `struct Parser` is shared through `&Parser` and must count how many tokens it has produced (a `u64`) from methods taking `&self`. Which field type is the simplest correct choice?
- options: A) `count: u64`, mutated through `&self` with a cast B) `count: Cell<u64>` C) `count: RefCell<u64>` D) `count: Rc<u64>`
- answer: B
- grading: 1 = B: `Cell` copies values in and out, has no run-time borrow tracking and can't fail; it's made for small `Copy` values behind `&self` [S009]. C works but adds run-time checks a `u64` doesn't need; A isn't possible in safe Rust (no `const_cast`) [S004]; D gives shared ownership but no mutation.

### L08-Q2
- subtopic: ST10
- type: true-false
- difficulty: 2
- question: Edition 2024. This program fails to compile, because the compiler sees two overlapping mutable borrows of the same `RefCell`:
  ```text
  use std::cell::RefCell;
  fn main() {
      let c = RefCell::new(vec![1]);
      let a = c.borrow_mut();
      let b = c.borrow_mut();
      println!("{} {}", a.len(), b.len());
  }
  ```
- answer: False
- grading: 1 = False: it compiles, because `borrow_mut` takes `&self`, so the borrow checker sees only shared borrows. The conflict is detected at **run time**: the second `borrow_mut` panics with "already borrowed" (probe-verified) [S009]. 0 = True.

### L08-Q3
- subtopic: ST11
- type: explain
- difficulty: 2
- question: A colleague's first Rust exercise is to port their C++ doubly linked list (`Node* prev; Node* next;`) with `Rc<RefCell<Node>>` in both directions. (a) What goes wrong with the memory if both `prev` and `next` are `Rc`? (b) What would you change if they insist on pointer links? (c) What does the course recommend instead, and why, with one source each?
- answer: (a) Each pair of neighbours forms an `Rc` cycle: neither strong count reaches zero, so the whole list leaks when the head is dropped; safe, but a bug [S009, S016]. (b) Make one direction `Weak` (owning `next`, `Weak` `prev`), and borrow through `RefCell` briefly [S009, S005]. (c) Don't start with a linked list: Too Many Lists shows the `Rc<RefCell>` deque is verbose, slow and fragile, and std's real lists use `unsafe` [S015]. Use a `Vec` or `VecDeque`, or for graphs an arena with indices, which has one owner, no cycles and no run-time borrow panics [S027, S003].
- grading: 1 = cycle leak, Weak for one direction, and the Vec/VecDeque/arena recommendation with reasons. 0.5 = two of the three. 0 = claims Rust frees `Rc` cycles or that Rust can't express a list at all.

### L08-Q4
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: rust
- question: Model a small org chart as an **arena**: `struct Employee { name: &'static str, boss: Option<usize> }` stored in a `Vec`. Write `fn chain(staff: &[Employee], id: usize) -> Vec<&'static str>` returning the names from the employee up to the top boss, and `fn reports(staff: &[Employee], boss: usize) -> usize` counting direct reports. No `Rc`, no `RefCell`.
- starter:
  ```rust
  struct Employee {
      name: &'static str,
      boss: Option<usize>,
  }

  fn chain(staff: &[Employee], id: usize) -> Vec<&'static str> {
      // your code
      Vec::new()
  }

  fn reports(staff: &[Employee], boss: usize) -> usize {
      // your code
      0
  }

  fn main() {
      let staff = vec![
          Employee { name: "ceo", boss: None },
          Employee { name: "cto", boss: Some(0) },
          Employee { name: "cfo", boss: Some(0) },
          Employee { name: "dev", boss: Some(1) },
          Employee { name: "intern", boss: Some(3) },
      ];
      println!("{}", chain(&staff, 4).join(" -> "));
      println!("ceo has {} direct reports", reports(&staff, 0));
      println!("dev has {} direct reports", reports(&staff, 3));
  }
  ```
- expected:
  ```
  intern -> dev -> cto -> ceo
  ceo has 2 direct reports
  dev has 1 direct reports
  ```
- solution:
  ```rust
  struct Employee {
      name: &'static str,
      boss: Option<usize>,
  }

  fn chain(staff: &[Employee], id: usize) -> Vec<&'static str> {
      let mut out = vec![staff[id].name];
      let mut cur = id;
      while let Some(b) = staff[cur].boss {
          out.push(staff[b].name);
          cur = b;
      }
      out
  }

  fn reports(staff: &[Employee], boss: usize) -> usize {
      let mut n = 0;
      for e in staff {
          if e.boss == Some(boss) {
              n += 1;
          }
      }
      n
  }

  fn main() {
      let staff = vec![
          Employee { name: "ceo", boss: None },
          Employee { name: "cto", boss: Some(0) },
          Employee { name: "cfo", boss: Some(0) },
          Employee { name: "dev", boss: Some(1) },
          Employee { name: "intern", boss: Some(3) },
      ];
      println!("{}", chain(&staff, 4).join(" -> "));
      println!("ceo has {} direct reports", reports(&staff, 0));
      println!("dev has {} direct reports", reports(&staff, 3));
  }
  ```
- answer: Links are `Option<usize>` indices into one `Vec` that owns every node; walking up is a loop over indices, with no shared ownership or interior mutability [S003, S004].
- grading: 1 = exact output, arena + indices, no `Rc`/`RefCell`. 0.5 = exact output but extra cloning or a different representation (e.g. a map of names). 0 = wrong output or doesn't compile.
