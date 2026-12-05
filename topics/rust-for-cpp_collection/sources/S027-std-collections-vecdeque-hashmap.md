---
id: S027
title: "Rust std docs - std::collections (module overview), VecDeque, HashMap"
authors: "The Rust Project"
type: docs
location: "https://doc.rust-lang.org/std/collections/index.html ; https://doc.rust-lang.org/std/collections/struct.VecDeque.html ; https://doc.rust-lang.org/std/collections/struct.HashMap.html"
published: "stable docs, current with Rust 1.100.x"
accessed: 2026-12-04
reliability: A
license: "MIT OR Apache-2.0 (rust-lang/rust)."
subtopics: ["ST04 Vec and friends (container map)", "ST11 arenas and why not linked lists", "ST23 capstone: ring buffer (VecDeque in production) and LRU stretch (HashMap)"]
---
## Overview
API reference for the std containers the capstone compares against. It answers RR-002: what
std's own ring buffer guarantees, and the HashMap API the optional LRU stretch uses. The module
page also gives the official "which collection when" advice, which backs the course's "no linked
list first" rule.

## Key concepts
- **Which collection** (module page): `Vec` for a sequence you append to, a stack, or a resizable
  heap array; `VecDeque` for efficient insertion at both ends (a queue or deque); `LinkedList` only
  if you can't tolerate amortized resizing, need cheap split/append, or are "absolutely certain"
  you want a doubly linked list; `HashMap` for a plain map or a cache; `BTreeMap` for a map sorted
  by key or range queries. Where costs tie, `Vec` is generally faster than `VecDeque`, which is
  faster than `LinkedList`.
- **Costs** (module table): `Vec` get O(1), insert/remove at i O(n-i); `VecDeque` get O(1),
  insert/remove at i O(min(i, n-i)). Additions are amortized because an occasional resize is O(n).
  std collections never shrink automatically.
- **VecDeque** is "a double-ended queue implemented with a growable ring buffer". Index 0 is the
  front; `get(i)`, `front()` and `back()` return `Option<&T>`; `iter()` goes front to back.
  `with_capacity(n)` gives room for **at least** n elements (not exactly n). The elements are
  **not necessarily contiguous**: `as_slices()` returns two slices (the split point is
  implementation-defined), and `make_contiguous()` rotates the storage into one slice without
  allocating. It **grows** when full instead of overwriting, so a fixed-capacity, overwrite-oldest
  buffer (the capstone) has to enforce its own capacity.
- **HashMap**: a SwissTable-style hash map. The default hasher `RandomState` is randomly seeded to
  resist HashDoS. The current algorithm is SipHash 1-3, subject to change. **Iteration order is
  arbitrary**, so sort before printing anything deterministic. Keys need `Eq + Hash`, and equal keys
  must hash equally. Changing a key's hash or equality while it's in the map is a logic error: not
  UB, but the results are unspecified.
- **HashMap API**: `insert(k, v)` returns the old value as `Option<V>`; `get`, `get_mut` and `remove`
  return `Option`; the **entry API** (`entry(k).or_insert(v)`, `.or_insert_with(f)`,
  `.and_modify(f)`) does lookup and insert in one go, like a `try_emplace` without a second lookup.
  `HashMap::new` can't be used in a `const` or `static` because of the random seed; wrap it in
  `LazyLock`.

## Definitions
| Term | Definition |
|---|---|
| ring buffer | A fixed block of slots used circularly through head/tail indices that wrap around |
| entry API | `HashMap::entry` returns a handle to an occupied or vacant slot, which you then fill or modify |

## Worked examples
- Counting with the entry API: `*counts.entry(word).or_insert(0) += 1` (our own example in the
  style of the docs' letter-count example).
- `VecDeque` as a FIFO: `push_back` to enqueue, `pop_front` to dequeue, both returning or taking
  values, with `pop_front` giving `Option<T>`.

## Common misconceptions / pitfalls
- "`with_capacity(n)` gives exactly n": it guarantees at least n.
- "A VecDeque is one contiguous slice": not necessarily; use `make_contiguous` or `as_slices`.
- "HashMap iterates in insertion order": it's arbitrary; use `BTreeMap` or sort.
- "VecDeque overwrites the oldest element when full": it grows.

## Notable quotes (≤ 2, attributed, with page/section)
- "A double-ended queue implemented with a growable ring buffer." (VecDeque, top of page)
- "An iterator visiting all key-value pairs in arbitrary order." (HashMap::iter)

## Conflicts with other sources
- none. It agrees with S004's container map (`deque` -> `VecDeque`, `unordered_map` -> `HashMap`
  with SipHash by default) and S015's advice against linked lists.

## Usefulness for teaching
ST23 (the "in production use VecDeque" note; why the capstone's buffer must track capacity itself;
the LRU stretch), ST04 (container mapping) and ST11 (the official linked-list advice).
