---
id: L18
title: "Capstone: porting a C++ ring buffer to idiomatic Rust"
subtopics: [ST23, ST11]
minutes: 30
prerequisites: [L17]
---
# Capstone: porting a C++ ring buffer to idiomatic Rust

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **port** a C++ class template with manual memory management to a generic Rust type with no `unsafe`;
- **apply** the C++ → Rust idiom map: constructors, destructors, `operator[]`, iterators, exceptions, `const` members;
- **review** the result against the Rust API guidelines;
- **decide** when to use your own type and when to use `std::collections::VecDeque`;
- **design** (stretch) an LRU cache with a `HashMap` and an index-linked arena instead of `Rc<RefCell>`.

## The C++ component
A fixed-capacity ring buffer that overwrites the oldest element when full. This is our own code, a
typical embedded or logging helper:

```text
template <class T>
class RingBuffer {
public:
    explicit RingBuffer(std::size_t cap)
        : data_(static_cast<T*>(::operator new(cap * sizeof(T)))), cap_(cap) {}
    ~RingBuffer() { while (size_) pop(); ::operator delete(data_); }
    RingBuffer(const RingBuffer&) = delete;             // rule of three, done badly
    RingBuffer& operator=(const RingBuffer&) = delete;

    void push(const T& v) {
        if (size_ == cap_) { data_[head_].~T(); new (&data_[head_]) T(v); head_ = (head_ + 1) % cap_; }
        else { new (&data_[(head_ + size_) % cap_]) T(v); ++size_; }
    }
    T pop() {                                            // throws on empty
        if (size_ == 0) throw std::out_of_range("empty");
        T v = std::move(data_[head_]); data_[head_].~T();
        head_ = (head_ + 1) % cap_; --size_; return v;
    }
    T& operator[](std::size_t i) { return data_[(head_ + i) % cap_]; }   // unchecked
    std::size_t size() const { return size_; }
    bool full() const { return size_ == cap_; }
private:
    T* data_; std::size_t cap_, head_ = 0, size_ = 0;
};
```

Things to notice:
- `push` evicts the oldest element **silently**.
- `operator[]` doesn't check its index.
- The destructor has to know which slots are alive.
- Placement-new and explicit destructor calls are easy to get wrong when `T`'s copy constructor throws.

## Idiom map for this port
| C++ | Rust | Why |
|---|---|---|
| `template <class T> class` | `struct RingBuffer<T>` + `impl<T>` | generics (L10) [S004] |
| raw `operator new` storage + placement new | `Vec<Option<T>>` (or `Box<[Option<T>]>`) | `None` marks an empty slot: no uninitialized memory, no `unsafe` [S003, S024] |
| destructor that pops live elements | **nothing**: dropping the `Vec` drops each `Some(T)` | ownership does it (L04) [S004] |
| deleted copy operations | no `Clone` impl (or `#[derive(Clone)]` when `T: Clone`) | moves are the default (L03) [S007] |
| `T pop()` throwing on empty | `fn pop(&mut self) -> Option<T>` | absence is a value (L11) [S005] |
| silent eviction in `push` | `fn push(&mut self, v: T) -> Option<T>` returning the evicted element | the caller decides what happens to the evicted value; nothing is lost silently [S023] |
| unchecked `operator[]` | `fn get(&self, i) -> Option<&T>` (and, if wanted, `Index` that panics) | checked by default (L03) [S005] |
| `size() const`, `full() const` | `fn len(&self)`, `fn is_full(&self)`; `is_empty` too | `&self` = const member; naming per C-CONV/Clippy `len_without_is_empty` [S023, S022] |
| begin/end iterators | `fn iter(&self) -> impl Iterator<Item = &T> + '_` | one iterator type, borrow-checked (L12) [S005] |
| `head_`, `size_` index arithmetic | the same, `(head + i) % cap` | indices aren't pointers; nothing dangles [S015] |

`VecDeque<T>` is the standard library's **growable ring buffer**. It grows instead of overwriting,
its `with_capacity` is a hint rather than a limit, and its storage isn't necessarily contiguous
[S027]. For "overwrite the oldest", wrap a `VecDeque` (`pop_front` before `push_back` when full) or
keep your own type. Don't reimplement a general-purpose deque.

## Worked examples

### 1. `VecDeque`: growable, so the bound is yours to enforce
```rust
use std::collections::VecDeque;

fn main() {
    // VecDeque grows instead of overwriting: the capacity is a hint, not a limit.
    let mut q: VecDeque<i32> = VecDeque::with_capacity(3);
    for x in 1..=5 {
        q.push_back(x);
    }
    println!("{:?} len={}", q, q.len());

    // Overwrite-oldest on top of VecDeque: pop_front before push_back when full.
    let cap = 3;
    let mut last: VecDeque<i32> = VecDeque::with_capacity(cap);
    for x in 1..=5 {
        if last.len() == cap {
            last.pop_front();
        }
        last.push_back(x);
    }
    println!("{:?} front={:?} back={:?}", last, last.front(), last.back());
}
```

### 2. Stretch: an LRU cache without `Rc<RefCell>`
A C++ LRU cache is typically `std::list<Node>` + `std::unordered_map<Key, list::iterator>`. In
Rust, a doubly linked list of `Rc<RefCell<Node>>` with `Weak` back-links works, but it's noisy and
does run-time borrow checking (L08). The idiomatic alternative is an **arena**: nodes in a `Vec`,
links as indices, and a `HashMap` from key to index [S003, S015, S027].
```rust
use std::collections::HashMap;

const NIL: usize = usize::MAX;

struct Node {
    key: u32,
    val: String,
    prev: usize,
    next: usize,
}

struct Lru {
    map: HashMap<u32, usize>, // key -> index into `nodes`
    nodes: Vec<Node>,         // the arena; indices stay valid
    head: usize,              // most recently used
    tail: usize,              // least recently used
    cap: usize,
}

impl Lru {
    fn new(cap: usize) -> Lru {
        Lru { map: HashMap::new(), nodes: Vec::new(), head: NIL, tail: NIL, cap }
    }

    fn unlink(&mut self, i: usize) {
        let (p, n) = (self.nodes[i].prev, self.nodes[i].next);
        if p != NIL { self.nodes[p].next = n; } else { self.head = n; }
        if n != NIL { self.nodes[n].prev = p; } else { self.tail = p; }
    }

    fn push_front(&mut self, i: usize) {
        self.nodes[i].prev = NIL;
        self.nodes[i].next = self.head;
        if self.head != NIL { self.nodes[self.head].prev = i; }
        self.head = i;
        if self.tail == NIL { self.tail = i; }
    }

    fn get(&mut self, key: u32) -> Option<&str> {
        let i = *self.map.get(&key)?;
        self.unlink(i);
        self.push_front(i);
        Some(&self.nodes[i].val)
    }

    fn put(&mut self, key: u32, val: &str) -> Option<u32> {
        if let Some(&i) = self.map.get(&key) {
            self.nodes[i].val = val.to_string();
            self.unlink(i);
            self.push_front(i);
            return None;
        }
        let mut evicted = None;
        let i = if self.nodes.len() < self.cap {
            self.nodes.push(Node { key, val: val.to_string(), prev: NIL, next: NIL });
            self.nodes.len() - 1
        } else {
            let t = self.tail; // reuse the least recently used slot
            self.unlink(t);
            self.map.remove(&self.nodes[t].key);
            evicted = Some(self.nodes[t].key);
            self.nodes[t].key = key;
            self.nodes[t].val = val.to_string();
            t
        };
        self.map.insert(key, i);
        self.push_front(i);
        evicted
    }

    fn order(&self) -> Vec<u32> {
        let mut out = Vec::new();
        let mut i = self.head;
        while i != NIL {
            out.push(self.nodes[i].key);
            i = self.nodes[i].next;
        }
        out
    }
}

fn main() {
    let mut c = Lru::new(2);
    c.put(1, "one");
    c.put(2, "two");
    println!("{:?}", c.get(1));
    println!("evicted {:?}", c.put(3, "three"));
    println!("{:?}", c.get(2)); // 2 was evicted
    println!("{:?}", c.get(3));
    println!("order {:?}", c.order());
}
```
The `HashMap` is only used for lookups, never iterated, because its iteration order is arbitrary
[S027]. The printed order comes from the linked indices.

## Review checklist (Rust API guidelines)
Before you call the port done, check it against the guidelines [S023, S024]:
- names: `len`/`is_empty`/`is_full`/`iter`/`get`;
- `Option` instead of panics for expected absence;
- no `unsafe`;
- `Debug` derived or implemented where `T: Debug`;
- a `with_capacity` constructor that rejects capacity 0 with a documented panic (C-CTOR);
- doc comments on public items;
- the eviction policy visible in the signature.

## Common misconceptions
- "The port needs `MaybeUninit` and `unsafe` to match C++ performance." `Option<T>` slots are safe and usually cheap. Reach for `unsafe` only after measuring (L14, L16) [S024].
- "I must write a `Drop` impl to destroy the remaining elements." The `Vec` drops its `Some` values automatically [S004].
- "`VecDeque::with_capacity(3)` holds at most 3 elements." It grows [S027].
- "An LRU needs `Rc<RefCell>` links." Indices into an arena are simpler and checked by the borrow checker [S015, S003].

## Summary
- Storage: `Vec<Option<T>>`; empty slots are `None`; no uninitialized memory, no `unsafe`.
- API: `push` returns the evicted value, `pop`/`get` return `Option`, `iter` borrows; no manual destructor.
- Production: `VecDeque` (growable), wrapped if you need a hard bound.
- Graph-like structures (LRU): `HashMap` + arena indices instead of `Rc<RefCell>`.

## Check questions

### L18-Q1
- subtopic: ST23
- type: exercise
- difficulty: 3
- language: rust
- question: **Capstone.** Port the C++ `RingBuffer` to `struct RingBuffer<T> { slots: Vec<Option<T>>, head: usize, len: usize }` with no `unsafe`. Implement `with_capacity(cap)` (panic with a message if `cap == 0`), `capacity`, `len`, `is_full`, `push(&mut self, T) -> Option<T>` (overwrite-oldest, returning the evicted value), `pop(&mut self) -> Option<T>` (oldest first), and `iter(&self) -> impl Iterator<Item = &T> + '_` (oldest to newest). No `Drop` impl for `RingBuffer`. The given `Noisy` type shows when elements are dropped.
- starter:
  ```rust
  struct RingBuffer<T> {
      slots: Vec<Option<T>>,
      head: usize, // index of the oldest element
      len: usize,
  }

  impl<T> RingBuffer<T> {
      // with_capacity, capacity, len, is_full, push, pop, iter
  }

  struct Noisy(&'static str);

  impl Drop for Noisy {
      fn drop(&mut self) {
          println!("drop {}", self.0);
      }
  }

  fn main() {
      let mut rb = RingBuffer::with_capacity(3);
      for x in 1..=5 {
          if let Some(old) = rb.push(x) {
              println!("overwrote {old}");
          }
      }
      let items: Vec<String> = rb.iter().map(|x| x.to_string()).collect();
      println!("[{}] len={} full={}", items.join(","), rb.len(), rb.is_full());
      println!("{:?} {:?}", rb.pop(), rb.pop());
      rb.push(6);
      let items: Vec<&i32> = rb.iter().collect();
      println!("{:?} len={}", items, rb.len());

      let mut nb = RingBuffer::with_capacity(2);
      nb.push(Noisy("a"));
      nb.push(Noisy("b"));
      let evicted = nb.push(Noisy("c"));
      println!("evicted {}", evicted.as_ref().map(|n| n.0).unwrap_or("-"));
      drop(evicted);
      let popped = nb.pop();
      println!("popped {}", popped.as_ref().map(|n| n.0).unwrap_or("-"));
      println!("end of main");
  }
  ```
- expected:
  ```
  overwrote 1
  overwrote 2
  [3,4,5] len=3 full=true
  Some(3) Some(4)
  [5, 6] len=2
  evicted a
  drop a
  popped b
  end of main
  drop b
  drop c
  ```
- solution:
  ```rust
  struct RingBuffer<T> {
      slots: Vec<Option<T>>,
      head: usize, // index of the oldest element
      len: usize,
  }

  impl<T> RingBuffer<T> {
      /// Creates an empty buffer. Panics if `cap` is 0.
      fn with_capacity(cap: usize) -> Self {
          assert!(cap > 0, "capacity must be positive");
          let mut slots = Vec::with_capacity(cap);
          slots.resize_with(cap, || None);
          RingBuffer { slots, head: 0, len: 0 }
      }

      fn capacity(&self) -> usize {
          self.slots.len()
      }

      fn len(&self) -> usize {
          self.len
      }

      fn is_full(&self) -> bool {
          self.len == self.capacity()
      }

      /// Appends `value`; when full, overwrites the oldest element and returns it.
      fn push(&mut self, value: T) -> Option<T> {
          let cap = self.capacity();
          if self.is_full() {
              let old = self.slots[self.head].replace(value);
              self.head = (self.head + 1) % cap;
              old
          } else {
              let tail = (self.head + self.len) % cap;
              self.slots[tail] = Some(value);
              self.len += 1;
              None
          }
      }

      /// Removes and returns the oldest element.
      fn pop(&mut self) -> Option<T> {
          if self.len == 0 {
              return None;
          }
          let v = self.slots[self.head].take();
          self.head = (self.head + 1) % self.capacity();
          self.len -= 1;
          v
      }

      fn iter(&self) -> impl Iterator<Item = &T> + '_ {
          (0..self.len).filter_map(move |i| self.slots[(self.head + i) % self.capacity()].as_ref())
      }
  }

  struct Noisy(&'static str);

  impl Drop for Noisy {
      fn drop(&mut self) {
          println!("drop {}", self.0);
      }
  }

  fn main() {
      let mut rb = RingBuffer::with_capacity(3);
      for x in 1..=5 {
          if let Some(old) = rb.push(x) {
              println!("overwrote {old}");
          }
      }
      let items: Vec<String> = rb.iter().map(|x| x.to_string()).collect();
      println!("[{}] len={} full={}", items.join(","), rb.len(), rb.is_full());
      println!("{:?} {:?}", rb.pop(), rb.pop());
      rb.push(6);
      let items: Vec<&i32> = rb.iter().collect();
      println!("{:?} len={}", items, rb.len());

      let mut nb = RingBuffer::with_capacity(2);
      nb.push(Noisy("a"));
      nb.push(Noisy("b"));
      let evicted = nb.push(Noisy("c"));
      println!("evicted {}", evicted.as_ref().map(|n| n.0).unwrap_or("-"));
      drop(evicted);
      let popped = nb.pop();
      println!("popped {}", popped.as_ref().map(|n| n.0).unwrap_or("-"));
      println!("end of main");
  }
  ```
- answer: `Option::replace` and `Option::take` move values in and out of a slot, leaving it valid either way, which replaces placement-new and explicit destructor calls [S003, S024]. The evicted `a` is handed to the caller and dropped exactly when the caller says (`drop(evicted)`). At the end of `main`, locals are dropped in reverse declaration order: `popped` (holding `b`) first, then `nb`, whose `Vec` drops the remaining `Some(c)`. There's no `Drop` impl for `RingBuffer` (L04) [S004, S010].
- grading: 1 = exact output, no `unsafe`, no `Drop` impl for `RingBuffer`, `Option` return types. 0.5 = exact output but `push` drops the evicted value internally (and the order is fixed by hand), or `iter` returns a cloned `Vec`. 0 = wrong output or doesn't compile.

### L18-Q2
- subtopic: ST23
- type: mcq
- difficulty: 2
- question: Why does the Rust port store `Vec<Option<T>>` instead of an array of uninitialized `T` like the C++ original?
- options: A) Because Rust can't allocate memory without `Option` B) `None` marks an empty slot, so every slot is always a valid value: no uninitialized memory, no `unsafe`, no manual destructor calls, and dropping the `Vec` drops exactly the live elements C) Because `Option<T>` is always the same size as `T`, so it's free D) Because `Vec<T>` can't hold generic types
- answer: B
- grading: 1 = B: this is the safe idiom; `MaybeUninit<T>` with `unsafe` is possible but only worth it after measuring [S024, S016]. C is false in general: `Option<T>` may need a tag (it's free only for types with a niche, such as references and `Box`) [S009]. A and D are false.

### L18-Q3
- subtopic: ST23
- type: explain
- difficulty: 3
- question: Review the ported API against the Rust API guidelines and the C++ original. Give at least four concrete differences between the C++ interface and your Rust one, and say for each which bug or ambiguity of the original it removes.
- answer: (1) `push` returns `Option<T>`: the eviction is visible to the caller, not silent [S023]. (2) `pop` returns `Option<T>` instead of throwing: emptiness is an expected case, so it's handled without exceptions [S005]. (3) `get(i) -> Option<&T>` instead of unchecked `operator[]`: no out-of-range reads [S005]. (4) No destructor or deleted copy operations to write: ownership drops the live elements, and the type is move-only unless `Clone` is implemented, so the rule-of-three bugs disappear [S004, S007]. (5) `iter()` borrows the buffer, so it can't be modified while iterated (no iterator invalidation) [S005]. (6) Naming per the guidelines (`len`, `is_empty`, `is_full`, `with_capacity`), with `&self` playing the role of `const` [S023]. (7) No `unsafe`, so the soundness argument is trivial [S024].
- grading: 1 = four or more differences, each with the bug it removes. 0.5 = two or three. 0 = one or none.

### L18-Q4
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: For the LRU stretch, you need a recency list with O(1) unlink and push-to-front, plus O(1) key lookup. Which design does the course recommend, and why?
- options: A) A doubly linked list of `Box<Node>` with raw `prev` pointers, as in C++ B) `Rc<RefCell<Node>>` with `Weak` back-links, because it's the only way to have two links to a node C) Nodes in a `Vec` arena with `prev`/`next` as indices, plus a `HashMap<K, usize>` from key to index: no reference counting, no run-time borrow checks, and the borrow checker sees a single owner D) A `HashMap` alone, iterated in insertion order
- answer: C
- grading: 1 = C: index-linked arenas are the idiomatic way to express graph-like ownership [S003, S015]. A needs `unsafe` and is the cautionary tale of Too Many Lists [S015]. B works but adds reference counting and run-time borrow checks (L08). D is wrong: `HashMap` iteration order is arbitrary [S027].
