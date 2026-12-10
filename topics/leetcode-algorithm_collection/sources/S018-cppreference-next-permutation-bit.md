---
id: S018
title: "cppreference — std::next_permutation; <bit> counting functions"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/next_permutation ; https://en.cppreference.com/w/cpp/numeric/countr_zero ; https://en.cppreference.com/w/cpp/numeric/popcount ; https://en.cppreference.com/w/cpp/numeric/has_single_bit"
published: "living pages"
accessed: 2026-11-21
reliability: A
subtopics: ["T18 Backtracking", "T19 Bitmask enumeration"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S046 (accessed 2026-11-21). Library permutation enumeration and C++20 bit functions.

## Key concepts
- **next_permutation(first,last)** — rearranges to the lexicographically next permutation and returns true; at the last one it rearranges to the first and returns false. Needs bidirectional iterators. constexpr since C++20.
- **Enumerate all** — sort, then do { ... } while (next_permutation(...)). Unsorted start visits only later permutations. Duplicates: each distinct arrangement once.
- **<bit> (C++20)** — countr_zero, popcount, has_single_bit are constrained to unsigned integer types; a signed int argument does not compile.
- **Edge values** — countr_zero(0) = bit width; has_single_bit(0) = false; popcount returns int.

## Definitions
| Term | Definition |
|---|---|
| Lexicographic order | Dictionary order of sequences by first differing element |

## Worked examples
- Permutations of a sorted copy via next_permutation yields n! results (ours).

## Common misconceptions / pitfalls
- Calling popcount on int (compile error).
- Forgetting to sort first.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Days 10 and 12. Gives the library alternative to hand-written permutation backtracking.
