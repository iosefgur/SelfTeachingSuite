---
id: S023
title: "cppreference — std::multiset::erase"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/container/multiset/erase"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T08 Heap and multiset"]
---
## Overview
Precise semantics of erase on a multiset; the basis for the 'erase by value vs by iterator' trap. New research.

## Key concepts
- **Overloads** — erase(iterator/const_iterator), erase(first,last), erase(const Key&), plus a C++23 heterogeneous template (not for C++20).
- **erase(key) removes every element equivalent to key**, not one. It returns the count removed.
- **To remove one copy** — erase(ms.find(key)) (iterator overload; remove one element). The iterator must be dereferenceable: never pass end().
- **Complexity** — single iterator: amortized constant; range: log(size) + distance; by key: log(size) + count(key).
- **Invalidation** — only iterators/references to the erased elements.
- **Related (standard knowledge, ours)** — multiset keeps sorted order, begin() is the minimum, prev(end()) the maximum, lower_bound is a member function; equal elements are adjacent.

## Definitions
| Term | Definition |
|---|---|
| Equivalent keys | Keys a, b with neither comp(a,b) nor comp(b,a) true |

## Worked examples
- Sliding window with duplicates: ms.erase(ms.find(outgoing)) keeps the other copies (ours).

## Common misconceptions / pitfalls
- ms.erase(value) when duplicates must survive (removes them all).
- Dereferencing find() result without checking against end().

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 4. Short; pairs with S020.
