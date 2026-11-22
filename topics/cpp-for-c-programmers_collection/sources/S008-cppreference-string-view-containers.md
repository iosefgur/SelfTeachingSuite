---
id: S008
title: "cppreference.com — std::basic_string_view; Containers library"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/string/basic_string_view ; https://en.cppreference.com/w/cpp/container"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Strings: std::string & string_view vs char*", "STL containers & span", "Iterators, algorithms & lambdas", "Undefined behaviour, aliasing & object lifetime", "Concurrency basics"]
---
## Overview
The `string_view` reference page and the containers library overview (catalogue of containers by category with versions, iterator-invalidation table, thread-safety rules). For a C programmer these replace hand-rolled `char*`+length handling, dynamic arrays and linked lists.

## Key concepts
### string_view (C++17, `<string_view>`)
- Non-owning view of a contiguous character sequence: conceptually a `const char*` plus a size. Never allocates or copies.
- Defined by pointer + length → **not guaranteed NUL-terminated**; do not pass `data()` to a C function expecting a C string.
- Trivially copyable (pass by value). `"hello"sv` literal via `std::literals::string_view_literals`.
- **Lifetime** — the programmer must make sure the view does not outlive the characters it refers to.
### Containers library
- **Sequence**: `array` (C++11, fixed size, in place), `vector` (dynamic contiguous), `deque`, `forward_list` (C++11), `list`; `inplace_vector` and `hive` (C++26).
- **Associative (sorted, O(log n))**: `set`, `multiset`, `map`, `multimap`.
- **Unordered (C++11, hashed, O(1) average / O(n) worst)**: `unordered_set/map` (+ multi).
- **Adaptors**: `stack`, `queue`, `priority_queue`; `flat_set/flat_map` (+multi) in C++23.
- **Views (non-owning)**: `span` (C++20) over contiguous data — the type-safe replacement for `(T* p, size_t n)` parameters; `mdspan` (C++23) multi-dimensional.
- **Iterator invalidation (key rows)**: `vector` insertion invalidates everything if capacity changes, otherwise iterators/references at/after the insertion point; erase invalidates at/after the erased point; `end()` always invalidated after vector modification. `list`/`map`/`set`: insert never invalidates, erase only the erased element. `unordered_*`: insertion invalidates iterators only on rehash, references stay valid. `clear()` invalidates all. `unordered_map::operator[]` counts as an insertion.
- **Thread safety (C++11)**: different containers concurrently OK; concurrent `const` calls on one container OK; different elements of one container may be modified concurrently (except `vector<bool>`); invalidating operations must not run concurrently with any use of iterators.

## Definitions
| Term | Definition |
|---|---|
| View | Non-owning object referring to data owned elsewhere (`string_view`, `span`). |
| Iterator invalidation | An operation makes existing iterators/pointers/references unusable (dangling). |
| Contiguous container | Elements stored adjacently in memory (`array`, `vector`, `string`) — interoperable with C via `data()`. |

## Worked examples
1. **Dangling view:** `std::string_view good{"a string literal"};` is fine (static storage), `std::string_view bad{"a temporary string"s};` dangles because the temporary `std::string` dies at the end of the statement.
2. **Vector invalidation (our illustration, based on the table):** `int* first = &v[0]; v.push_back(x);` — if `push_back` reallocated, `first` dangles (the C analogue: keeping a pointer into a buffer across `realloc`).
3. **Container choice:** need key→value with ordered iteration → `map`; fast lookup without order → `unordered_map`; fixed compile-time size → `array`; pass to C → `vector` + `data()/size()`.

## Common misconceptions / pitfalls
- "`string_view::data()` is a C string" — may not be NUL-terminated.
- "A `string_view` keeps its string alive" — it does not (like a `char*` into a freed buffer).
- "Pointers into a vector stay valid after `push_back`" — not if capacity changes (same as `realloc`).
- "`unordered_map` is always O(1)" — average only; O(n) worst case; iterators invalidated on rehash.
- "STL containers are thread-safe" — only the limited guarantees above.

## Notable quotes (≤ 2, attributed, with page/section)
none recorded (content paraphrased).

## Conflicts with other sources
- S004 recommends `map` as the default associative container; this page is neutral (just complexity). Present as a trade-off.

## Usefulness for teaching
Core for strings/containers and the C-familiar dangling-pointer theme (realloc ↔ vector reallocation). The invalidation table is excellent quiz material. Intermediate. `std::string` itself not summarised separately (S004 covers its role).
