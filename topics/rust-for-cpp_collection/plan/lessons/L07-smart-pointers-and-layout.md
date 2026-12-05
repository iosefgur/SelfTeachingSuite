---
id: L07
title: "Smart pointers and zero-cost layout"
subtopics: [ST08, ST09]
minutes: 60
prerequisites: [L04, L06]
---
# Smart pointers and zero-cost layout

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **map** `unique_ptr`, `shared_ptr` and `weak_ptr` to `Box`, `Rc`/`Arc` and `Weak`, including the differences (never null, atomic vs non-atomic counts);
- **use** `Box` for recursive types (E0072) and `Option<Box<T>>` where C++ uses a nullable `unique_ptr`;
- **predict** `Rc::strong_count` and `Weak::upgrade` results;
- **prove** zero overhead with layout facts Rust *guarantees* (`Option<&T>`, `Option<Box<T>>`, `NonZero` niches), and tell them apart from facts that merely happen to hold on this compiler.

## Theory

### `Box<T>`: a `unique_ptr` that can't be null
`Box::new(value)` moves a value to the heap and returns its single owner; dropping the box frees it
[S005]. Comprehensive Rust's mapping: **like `std::unique_ptr`, except it can never be null** [S001].
Where C++ uses a possibly-null `unique_ptr` member, Rust writes `Option<Box<T>>`, and "take ownership,
leave null" becomes `opt.take()` [S007].

Moves of a `Box` copy one pointer, so "transfer ownership" costs the same as with `std::move` on a
`unique_ptr`, minus the null check in the moved-from destructor (there is none) [S001, S016].
`*b` dereferences, and method calls auto-deref (`b.len()`). The `Deref` trait is what makes a type act
like a pointer [S005].

Main uses [S005, S001]:
- **recursive types**. A struct can't contain itself by value (infinite size, **E0072**,
  probe-verified), so the recursive field goes behind a pointer: `Option<Box<Node>>`;
- **large values** you want to move cheaply;
- **owned trait objects**, `Box<dyn Trait>` (L10).

▶ Check: L07-Q1

### `Rc`, `Arc` and `Weak`: `shared_ptr` split in two
`Rc<T>` (reference counted) gives shared ownership: `Rc::clone(&a)` adds an owner, and the value is
dropped when the last `Rc` goes. The docs prefer `Rc::clone(&a)` over `a.clone()` to show that only a
pointer is copied, not the data [S009, S005].

The big difference from C++: **`Rc`'s count is not atomic**. `std::shared_ptr` updates its control-block
counts atomically, so it can be copied across threads [C++: cpp-for-c-programmers/S007]. Rust splits the
two cases [S009, S005]:
- `Rc<T>`: non-atomic counts, cheap, **not `Send`**. Moving one to another thread is a compile error
  (E0277, L15);
- `Arc<T>`: atomic counts, the true analogue of `shared_ptr`.

Shared ownership only ever gives you `&T`: with several owners, nobody may mutate. Mutation through an
`Rc` needs interior mutability, `Rc<RefCell<T>>` (L08) [S017].

`Weak<T>` is `weak_ptr`: `Rc::downgrade(&rc)` creates one, it doesn't keep the value alive, and
`weak.upgrade()` returns `Option<Rc<T>>`, which is `None` once the value is gone [S009]. Use it for
back-pointers (child → parent) so the counts don't form a cycle (L08).

▶ Check: L07-Q2

### Zero overhead you can prove: the niche optimization
The outline's tip: C/C++ programmers trust a feature once they see it costs nothing. The std docs
**guarantee** that `Option<T>` has the same size, alignment and call ABI as `T` when `T` is
`&U`, `&mut U`, `Box<U>`, a `fn`/`extern "C" fn` pointer, `NonNull<U>` or a `NonZero*` integer [S009].
Those types can never be all-zero, so `None` *is* the all-zero bit pattern (null), the
**null-pointer / niche optimization** [S009, S001]:
- `Option<&T>` is exactly a nullable `const T*`, without the possibility of forgetting the check;
- `Option<Box<T>>` is exactly a nullable `unique_ptr`;
- `Option<NonZeroU32>` is exactly a `u32` where 0 means "none".

A `Box<T>` of a sized `T` is a thin pointer, the size of `usize` [S010]. A `match` on an
`Option<&u64>` compiles to a null test, like the C you'd write by hand. The course's probe of
`rustc --emit asm -C opt-level=2` showed `testq %rcx,%rcx; je …; movq (%rcx),%rax`. L14's Lab E lets you
reproduce it [S026].

What is **not** guaranteed [S009, S010]: `Option<u32>` must be bigger than `u32` (every `u32` bit pattern
is a valid number, so there is no niche), but *how much* bigger is unspecified. It's 8 bytes on this
course's x86_64 rustc 1.100.1.

▶ Check: L07-Q3

### Fat pointers, field order and zero-sized types
- **Fat pointers.** `&[T]` and `&str` carry a pointer plus a length; `&dyn Trait` and `Box<dyn Trait>`
  carry a pointer plus a vtable pointer. That's two words today, but the Reference says not to rely on it
  [S010, S018]. (16 bytes on this course's x86_64 rustc 1.100.1.) A C++ `std::span` carries the same two
  pieces; a C++ polymorphic object stores its vptr *inside the object* instead.
- **Field order.** The default representation `repr(Rust)` lets the compiler **reorder fields** to
  reduce padding. Only alignment is guaranteed, and the layout may change between compilations [S010].
  `#[repr(C)]` keeps declaration order with C padding rules, so `struct { u8, u32, u8 }` is 12 bytes
  in `repr(C)` [S010]. (In `repr(Rust)` it's 8 on this course's compiler, after reordering, but that isn't
  a promise.) Use `repr(C)` only when layout matters: FFI (L17), binary formats.
- **Zero-sized types.** `()` and an empty struct have size 0 [S010]. Even an empty `#[repr(C)]` struct
  is zero-sized, unlike a C++ empty class, which occupies at least one byte [S016].
- Strings and vectors are three words (pointer, capacity, length) on this course's compiler (24 bytes,
  observed only), and `Rc<T>` is one pointer to a heap block holding both counts and the value.

▶ Check: L07-Q4

## Worked examples

### 1. `Box` for a recursive type: a binary search tree
```rust
struct Node {
    key: i32,
    left: Option<Box<Node>>,
    right: Option<Box<Node>>,
}

fn insert(slot: &mut Option<Box<Node>>, key: i32) {
    match slot {
        None => *slot = Some(Box::new(Node { key, left: None, right: None })),
        Some(node) => {
            if key < node.key {
                insert(&mut node.left, key)
            } else {
                insert(&mut node.right, key)
            }
        }
    }
}

fn in_order(slot: &Option<Box<Node>>, out: &mut Vec<i32>) {
    if let Some(node) = slot {
        in_order(&node.left, out);
        out.push(node.key);
        in_order(&node.right, out);
    }
}

fn main() {
    let mut root = None;
    for k in [50, 30, 70, 20, 40, 60] {
        insert(&mut root, k);
    }
    let mut keys = Vec::new();
    in_order(&root, &mut keys);
    println!("{keys:?}");
} // the whole tree is freed here: each Box drops its children
```

### 2. `Rc` counts and `Weak`
```rust
use std::rc::{Rc, Weak};

fn main() {
    let config = Rc::new(String::from("verbose=1"));
    println!("strong = {}", Rc::strong_count(&config));
    let reader_a = Rc::clone(&config); // copies a pointer, not the String
    {
        let reader_b = Rc::clone(&config);
        println!("strong = {} ({})", Rc::strong_count(&config), reader_b);
    }
    println!("strong = {}", Rc::strong_count(&config));

    let observer: Weak<String> = Rc::downgrade(&config);
    println!("weak = {}, upgrade = {:?}", Rc::weak_count(&config), observer.upgrade());
    drop(config);
    drop(reader_a); // last strong owner gone: the String is freed
    println!("after drop: {:?}", observer.upgrade());
}
```
Output: `strong = 1`, `strong = 3 (verbose=1)`, `strong = 2`, `weak = 1, upgrade = Some("verbose=1")`,
`after drop: None`.

### 3. Guaranteed layout facts as comparisons
```rust
use std::mem::size_of;
use std::num::NonZeroU32;

#[allow(dead_code)] // the fields exist only to be measured
#[repr(C)]
struct Header {
    tag: u8,
    len: u32,
    flags: u8,
}

struct Empty;

fn main() {
    println!("Option<&u64>  == &u64:   {}", size_of::<Option<&u64>>() == size_of::<&u64>());
    println!("Option<Box<u8>> == Box:  {}", size_of::<Option<Box<u8>>>() == size_of::<Box<u8>>());
    println!("Option<NonZeroU32> == u32: {}", size_of::<Option<NonZeroU32>>() == size_of::<u32>());
    println!("Option<fn()> == fn():    {}", size_of::<Option<fn()>>() == size_of::<fn()>());
    println!("Box<u64> == usize:       {}", size_of::<Box<u64>>() == size_of::<usize>());
    println!("Option<u32> > u32:       {}", size_of::<Option<u32>>() > size_of::<u32>());
    println!("repr(C) Header:          {} bytes", size_of::<Header>());
    println!("(), Empty:               {} {}", size_of::<()>(), size_of::<Empty>());
}
```
Every line is a guarantee: the niche rules [S009], thin `Box` [S010], `repr(C)` layout [S010] and ZSTs
[S010]. Try adding `size_of::<Option<u32>>()` or `size_of::<&[u8]>()` and you'll see numbers that are
only true for this compiler and target.

## Common misconceptions
- "`Box<T>` is exactly `unique_ptr`." It can't be null; nullable is `Option<Box<T>>`, at no extra cost [S001, S009].
- "`Rc` is `shared_ptr`." `shared_ptr`'s counts are atomic; `Rc`'s aren't (`Arc`'s are) [S009] [C++: cpp-for-c-programmers/S007].
- "`Rc::clone` deep-copies the value." It copies a pointer and increments the count [S005].
- "`Option<T>` is always the size of `T`." Only for the niche types the docs list [S009].
- "Rust structs are laid out like C structs." Only with `#[repr(C)]` [S010].

## Summary
- `Box` = non-null `unique_ptr`; recursive types need it (E0072); nullable = `Option<Box<T>>`.
- `Rc` = single-threaded `shared_ptr` (non-atomic, `!Send`); `Arc` = atomic; `Weak` = `weak_ptr` (`upgrade` → `Option`).
- Shared ownership gives only `&T`; mutation needs interior mutability (L08).
- Guaranteed: `Option<&T>`, `Option<Box<T>>`, `Option<NonZero*>`, `Option<fn>` are the size of `T`; `repr(C)` layout; ZSTs are 0.
- Not guaranteed: `repr(Rust)` field order, fat-pointer size, `Option<u32>`'s exact size.

## Check questions

### L07-Q1
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: A C++ class has a member `std::unique_ptr<Engine> engine;` that is null until `start()` is called and null again after `stop()`. Which Rust field type matches it?
- options: A) `engine: Box<Engine>` B) `engine: Option<Box<Engine>>` C) `engine: Rc<Engine>` D) `engine: *mut Engine`
- answer: B
- grading: 1 = B: `Box` can never be null, so "maybe there" is `Option<Box<Engine>>`, which costs nothing extra thanks to the niche guarantee; `stop()` becomes `self.engine.take()` [S001, S009, S007]. A can't represent "null"; C is shared ownership; D needs `unsafe`.

### L07-Q2
- subtopic: ST08
- type: short
- difficulty: 2
- question: What do the three `println!` calls print? Answer as three numbers separated by spaces.
  ```text
  use std::rc::Rc;
  fn main() {
      let a = Rc::new(vec![1, 2, 3]);
      let b = Rc::clone(&a);
      {
          let c = Rc::clone(&b);
          println!("{}", Rc::strong_count(&c));
      }
      let w = Rc::downgrade(&a);
      drop(b);
      println!("{}", Rc::strong_count(&a));
      println!("{}", Rc::weak_count(&a) + Rc::strong_count(&a));
      let _ = w;
  }
  ```
- accept: 3 1 2
- answer: `3`, `1`, `2`. Three owners inside the block; `c` is gone after it; a `Weak` doesn't count as an owner; dropping `b` leaves `a` alone (strong 1), and weak count 1 + strong 1 = 2 [S009].
- grading: 1 = 3 1 2. 0.5 = one number wrong because the weak pointer was counted as strong. 0 = otherwise.

### L07-Q3
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: The Rust standard library guarantees that `size_of::<Option<&u64>>() == size_of::<&u64>()`, so an `Option<&T>` costs exactly one pointer, with `None` stored as null.
- answer: True
- grading: 1 = True: the std docs guarantee that `Option<&U>` (and `Option<Box<U>>`, `Option<NonZero*>`, `Option<fn…>`) has the size, alignment and ABI of the inner type, with all-zero bytes meaning `None` [S009]. 0 = False.

### L07-Q4
- subtopic: ST09
- type: explain
- difficulty: 2
- question: A student writes an auto-graded test that prints `size_of::<Packet>()` for `struct Packet { kind: u8, len: u32, crc: u8 }` and expects `8`, because that's what they saw. (a) Why is that a bad expected output, even though the program does print 8 today? (b) What output *is* safe to grade, and what would you change in the type to get a size you can rely on (with its value)? (c) When should real code use that change?
- answer: (a) The default `repr(Rust)` guarantees only alignment; the compiler may reorder fields and the layout may change between compilations, so 8 is an observed value on this compiler (it reordered the fields), not a promise [S010]. (b) Grade guaranteed facts, e.g. comparisons such as `size_of::<Option<&Packet>>() == size_of::<&Packet>()`, or use `#[repr(C)]`, which keeps declaration order with C padding: 1 + 3 padding + 4 + 1 + 3 padding = **12** bytes [S010, S009]. (c) Only when the layout is part of a contract: FFI with C (L17), binary file or wire formats, memory-mapped hardware. Otherwise let the compiler choose [S010].
- grading: 1 = all three parts with 12 and the reason. 0.5 = (a) and (b) without the size, or without (c). 0 = claims Rust always uses declaration order.
