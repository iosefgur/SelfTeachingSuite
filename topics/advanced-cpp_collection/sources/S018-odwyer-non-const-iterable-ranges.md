---
id: S018
title: "Some C++20 ranges aren't const-iterable"
authors: "Arthur O'Dwyer"
type: web
location: "https://quuxplusone.github.io/blog/2023/08/13/non-const-iterable-ranges"
published: "2023-08-13"
accessed: 2026-12-06
reliability: B
subtopics: ["D07 Ranges and views"]
---
## Overview
Expert blog post explaining why some C++20 views cannot be iterated through a const reference, and what generic code should do about it. Matters for anyone writing range-generic functions.

## Key concepts
- **State lives in the range, not the iterator** - classic iterators carried their state; C++20 views often keep it in the view, with iterators referring back to it, so obtaining an iterator can modify the view and `begin()` is non-const.
- **filter_view caches begin()** - for forward ranges the first matching position is stored so later `begin()` calls are O(1); therefore `begin()` mutates the view. A mutable cache would need synchronization (once_flag), judged unreasonable.
- **istream_view** - holds the current value; incrementing iterators modifies the view.
- **subrange with move-only iterator** - `begin()` moves the iterator out, so a const subrange is not a range.
- **Value category = lifetime, not mutability** - whether a range can be re-read depends on multi-pass iterators.

## Definitions
| Term | Definition |
|---|---|
| const-iterable | range for which `begin()/end()` work on a const object |
| cached begin | result of begin() stored inside the view after first call |

## Worked examples
Why `void f(const R& r)` rejects a `filter_view`; fix: take `R&&` (forwarding reference) and iterate as an lvalue; for concrete containers `const&` remains fine; for `string_view` pass by value.

## Common misconceptions / pitfalls
- Assuming every range works with `const&` parameters.
- Modifying the underlying container after `begin()` was cached makes the cached position stale (see also WG21 discussion of filter_view caching; search results only, not read in full).
- Copying a view copies its cache.

## Notable quotes
None used.

## Conflicts with other sources
none found. Dangling-iterator rules (borrowed ranges) are in S009, not here.

## Usefulness for teaching
D07 pitfalls section; advanced-intermediate. Does not cover dangling from temporaries; combine with S009.
