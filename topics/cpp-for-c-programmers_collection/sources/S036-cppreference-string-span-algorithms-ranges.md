---
id: S036
title: "cppreference: std::basic_string (incl. c_str), std::span, Algorithms library, Ranges library"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/string/basic_string ; https://en.cppreference.com/w/cpp/string/basic_string/c_str ; https://en.cppreference.com/w/cpp/container/span ; https://en.cppreference.com/w/cpp/algorithm ; https://en.cppreference.com/w/cpp/ranges"
published: "unknown (wiki)"
accessed: 2026-12-11
reliability: A
subtopics: ["Strings: std::string & string_view vs char*", "STL containers & span", "Iterators, algorithms & lambdas", "Interoperating with C (extern \"C\", headers, ABI)"]
---
## Overview
Answers RR-004 and RR-006(a). Core API of `std::string`, the exact validity rules for `c_str()`/`data()`, `std::span`, and the structure of the algorithms and ranges libraries. Summaries were produced from page fetches that were themselves condensed by a tool, so exact function lists should be rechecked before being printed in an exam.

## Key concepts
- **std::string** is `basic_string<char>`; elements are contiguous and null-terminated, so `data()`/`c_str()` can go to C APIs. API groups: access (`at`, `[]`, `front`, `back`, `data`, `c_str`, conversion to `string_view`), capacity (`empty`, `size`/`length`, `reserve`, `capacity`, `shrink_to_fit`), modifiers (`clear`, `insert`, `erase`, `push_back`, `append`, `+=`, `replace`, `resize`, `swap`), search (`find`, `rfind`, `find_first_of`, `find_last_of`, ...; all return `npos` = `size_type(-1)` when not found), operations (`compare`, `substr`, `starts_with`/`ends_with` C++20, `contains` C++23).
- **c_str() / data() validity** — `[c_str(), c_str()+size()]` is valid and ends in `'\0'` (`c_str()+i == &s[i]` for `i` in `[0,size()]`). The pointer may be invalidated by passing a non-const reference to the string to any standard library function, and by calling non-const member functions (exceptions: `operator[]`, `at`, `front`, `back`, `begin`/`end`/`rbegin`/`rend`; `data` is also excepted on the basic_string page). Writing through the `c_str()` pointer is undefined behaviour. Embedded `'\0'` means `strlen(c_str()) != size()`. Same iterator/pointer invalidation rule applies to references and iterators.
- **std::span** (C++20, `<span>`) — non-owning view of contiguous elements: `span<T, Extent>`, with `Extent` a compile-time count (static extent, size not stored) or `std::dynamic_extent` (size stored at run time). Subviews: `first(N)`, `last(N)`, `subspan(offset, count)`. `as_bytes` / `as_writable_bytes` give byte views. Trivially copyable; borrowed range and view. The page does not itself list the constructors; commonly it is built from an array/`std::array`, pointer+count, or contiguous container (general knowledge, not on the page). Lifetime rule (non-owning, referenced storage must outlive it) is likewise general knowledge, not stated there.
- **Algorithms library** — categories: non-modifying (`for_each`, `find`, `find_if`, `count`, `all_of`/`any_of`/`none_of`, `equal`, `search`), modifying (`copy`, `transform`, `replace`, `fill`, `generate`, `remove`/`remove_if`, `unique`, `reverse`, `rotate`, `shuffle`), sorting-related (`sort`, `stable_sort`, `partial_sort`, `nth_element`, binary search `lower_bound`/`upper_bound`/`equal_range`, set operations, merge, heap, `min`/`max`/`clamp`), numeric in `<numeric>` (`iota`, `accumulate`, `reduce`, `partial_sum`, `transform_reduce`). Sorting/binary-search algorithms need sorted or partitioned input or behaviour is undefined. C++17 execution policies (`seq`, `par`, `par_unseq`); C++20 constrained versions in `std::ranges` (iterator-sentinel pair or whole range, projections). The page does not explain the erase-remove idiom (`remove` returns a new logical end; the container's `erase` actually shrinks it — general knowledge; C++20 `std::erase`/`erase_if` simplify it).
- **Ranges library** (C++20, `<ranges>`) — range = anything iterable (begin/end pairs, counted, predicate-terminated, unbounded e.g. `views::iota`); *views* are lightweight; *range algorithms* run eagerly, *range adaptors* are lazy and compose with `|`.

## Definitions
| Term | Definition |
|---|---|
| npos | Static `size_type(-1)`; "not found" / "until end" |
| Static / dynamic extent | Size fixed in the type vs stored at run time |
| View | Cheap, non-owning, (usually) lazy range object |
| Range adaptor | Function/object that turns a range into a view, composable with `|` |

## Worked examples
1. **find + substr** (cppreference): `auto pos = s.find(" "); first = s.substr(0,pos); second = s.substr(pos+1);` on `"hello world"` swaps the words.
2. **c_str dangling** (our illustration of the cppreference rule): `const char* p = s.c_str(); s += "x"; puts(p);` — `+=` is a non-const member, so `p` may now be invalid. Fix: take `c_str()` after the modification, or copy.
3. **Passing to C**: `extern "C" void c_func(const char*); c_func(s.c_str());` is fine while `s` is alive and unmodified.
4. **span window** (cppreference): `s.subspan(offset, width)` slides a width-6 window over `{0..8}`; prefix/suffix tests with `std::equal`.
5. **Ranges pipeline**: `ints | std::views::filter(even) | std::views::transform(square)` prints `0 4 16`.

## Common misconceptions / pitfalls
- "`c_str()` is a copy" — it points into the string's own storage (constant time).
- `s[i] = '\0'` leaves size unchanged: embedded nul.
- Sorting algorithms on unsorted data used with `lower_bound` => UB.
- Range views are lazy; they do not own data.

## Notable quotes
- "Writing to the character array accessed through `c_str()` is undefined behavior." — cppreference, basic_string::c_str.

## Conflicts with other sources
S008 summarizes `string_view`/containers; consistent. Slight wording difference: the `c_str` page lists `operator[]`, `at`, `front`, `back`, iterators as non-invalidating; the basic_string page additionally lists `data`. Treat both as non-invalidating for reading; avoid testing the edge.

## Usefulness for teaching
ST08 strings, ST09 span, ST10 algorithms/ranges. Beginner–intermediate. The search condensation omitted constructor lists and full complexities for span/string.
