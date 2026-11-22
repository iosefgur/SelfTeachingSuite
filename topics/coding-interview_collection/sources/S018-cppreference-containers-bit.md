---
id: S018
title: "cppreference.com — Containers library; std::priority_queue; Standard library header <bit>"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/container ; https://en.cppreference.com/w/cpp/container/priority_queue ; https://en.cppreference.com/w/cpp/header/bit"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: A
subtopics: ["Arrays & strings & hash tables", "Linked lists", "Stacks & queues", "Trees, heaps, tries & graphs", "Bit manipulation", "C/C++ interview questions", "Big O / complexity", "Threads & locks"]
---
## Overview
Reference pages used to translate the Java-based CTCI material (S010–S017) into C++20: the container catalogue with complexity and iterator-invalidation rules, the `priority_queue` adaptor (heap semantics), and the `<bit>` header (C++20 bit utilities). Fetched 2026-11-21; the containers page is long and its last ~7% was not read, and the invalidation table came through partly garbled, so table cells below are cross-checked against S008 of the cpp-for-c-programmers collection.

## Key concepts
### Container catalogue (with the C++ version each appeared)
- **Sequence**: `array` (C++11), `vector`, `deque`, `forward_list` (C++11), `list`; `inplace_vector`, `hive` (C++26 — not available in C++20).
- **Associative (ordered, red-black-tree-like)**: `set`, `multiset`, `map`, `multimap` — searched in O(log n).
- **Unordered associative (hash tables)**: `unordered_set/map` (+ multi), C++11 — O(1) average, O(n) worst case.
- **Adaptors**: `stack`, `queue`, `priority_queue`; `flat_set/flat_map` (+ multi) C++23.
- **Views**: `span` (C++20), `mdspan` (C++23).
- **CTCI → C++ map (ours):** ArrayList → `vector`; StringBuilder → `std::string` with `+=`/`reserve`; HashMap/HashSet → `unordered_map/set`; TreeMap → `map`; LinkedList → `list`/`forward_list`; Stack → `stack` (or `vector` back); Queue → `queue`/`deque`; PriorityQueue → `priority_queue`; boolean bit vectors → `std::bitset<N>` / `vector<bool>`.

### Iterator invalidation (key rows)
- `vector`: insertion invalidates everything if capacity changed, otherwise iterators/refs at or after the insertion point; erase invalidates at/after the erased element; `end()` always invalidated by modification.
- `list`, `forward_list`, ordered associative: insertion invalidates nothing; erase only the erased elements.
- unordered: insertion invalidates iterators only on rehash (references stay valid); erase only the erased elements.
- `clear()` invalidates all; read-only member functions never invalidate.
### Thread safety (C++11 rules)
Different containers may be used concurrently; `const` member functions may run concurrently on one container; distinct elements may be modified concurrently (not `vector<bool>`); operations that invalidate iterators must not run concurrently with any use of iterators.
### `std::priority_queue<T, Container = vector<T>, Compare = less<T>>`
- **Max-heap by default**: with `std::less`, `top()` is the largest element.
- `top()` O(1); `push`/`emplace`/`pop` O(log n).
- Min-heap: `std::priority_queue<int, std::vector<int>, std::greater<int>>`, or CTAD from iterators plus `std::greater<int>()`; custom comparators (lambdas with `decltype`) are allowed. The comparator returns true when its first argument should be output *later*.
- Underlying container must be a random-access sequence container with `front`, `push_back`, `pop_back` — `vector` (not `vector<bool>`) or `deque`.
### `<bit>` (C++20 unless noted)
`std::popcount`, `has_single_bit` (power-of-two test), `bit_ceil`, `bit_floor`, `bit_width`, `rotl`, `rotr`, `countl_zero`, `countl_one`, `countr_zero`, `countr_one`, `bit_cast`, `std::endian`; `byteswap` is C++23. The page also lists further functions marked as later standards (shl/shr, bit_reverse, bit_compress/expand…) — not usable in a C++20 course. The counting/power-of-two functions accept only **unsigned** integer types (standard requirement; the header synopsis page itself shows only signatures — confirm on each function's page).

## Definitions
| Term | Definition |
|---|---|
| Container adaptor | Wrapper exposing a restricted interface over another container (`stack`, `queue`, `priority_queue`). |
| Iterator invalidation | An operation makes existing iterators/pointers/references unusable. |
| Strict weak ordering | Requirement on comparators (like `<`) used by ordered containers and heaps. |
| CTAD | Class template argument deduction (C++17) — template arguments inferred from constructor arguments. |

## Worked examples
1. **Example from the page:** `std::popcount(0b0001'0110u)` = 3, `countr_zero` = 1, `bit_width` = 5, `has_single_bit` = false, `bit_ceil` = 32.
2. **Heap direction (our illustration):** pushing 3, 1, 2 into a default `priority_queue<int>` gives `top()` = 3; with `std::greater<int>` it gives 1 — matches CTCI's min-heap (S013).
3. **Invalidation trap (ours):** storing `&v[0]` and then `push_back` — dangles if reallocation happened (the `realloc` analogue).

## Common misconceptions / pitfalls
- `priority_queue` is a min-heap like Java's `PriorityQueue` — no, it's a max-heap by default.
- `unordered_map` is always O(1) — average only; `operator[]` inserts a default value when the key is absent (counts as an insertion → may rehash).
- `std::stack::pop()` returns the value — it returns `void`; use `top()` first.
- Passing a signed `int` to `std::popcount` — ill-formed; cast to unsigned.

## Notable quotes (≤ 2, attributed, with page/section)
- Associative containers "can be quickly searched (O(log n) complexity)." — cppreference, Containers library.

## Conflicts with other sources
- CTCI (S013) describes heaps as min-heaps; C++'s adaptor defaults to max-heap — a translation issue, not a factual conflict.
- CTCI (S010) calls hash lookup O(1) "generally"; cppreference states average O(1), worst O(n) — consistent.

## Usefulness for teaching
Reference companion for every data-structure day; supports C++ code exercises and quiz items about complexity, invalidation and heap direction. Not a teaching narrative on its own. Overlaps S008 in the cpp-for-c-programmers collection (same pages, fetched separately).
