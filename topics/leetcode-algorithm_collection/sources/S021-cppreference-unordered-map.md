---
id: S021
title: "cppreference — std::unordered_map"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/container/unordered_map"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T07 Hash and ordered containers"]
---
## Overview
Reference for hash containers: average vs worst-case, operator[] semantics, find vs contains, rehash and invalidation. New research; partly answers the earlier open request RR-002 of coding-interview (bucket interface only briefly).

## Key concepts
- **Complexity** — search, insert, erase are average constant time (the page does not give the worst case; linear in the size is standard knowledge when many keys share a bucket).
- **operator[]** — inserts a default-constructed value for a missing key and returns a reference, so reading a missing key grows the map; use find, at or contains to avoid it.
- **find vs contains** — contains (C++20) returns bool; find returns an iterator.
- **reserve / max_load_factor** — reserve(n) pre-sizes the table; exceeding the maximum load factor triggers a rehash.
- **Invalidation** — rehash, reserve, clear invalidate iterators; insert/emplace/operator[] only when they rehash; references and pointers to elements stay valid unless erased.
- **Ordering (ours)** — iteration order is unspecified; use std::map when ordered keys or lower_bound are needed.

## Definitions
| Term | Definition |
|---|---|
| Load factor | Average number of elements per bucket |

## Worked examples
- Two Sum: for each x look for target-x in the map, then insert x (ours).

## Common misconceptions / pitfalls
- Treating O(1) as worst-case.
- Counting with m[k]++ is fine (default 0) but m[k] in a condition inserts the key.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 4. Difficulty 1-2.
