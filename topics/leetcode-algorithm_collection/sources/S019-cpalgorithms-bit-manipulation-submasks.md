---
id: S019
title: "cp-algorithms — Bit manipulation; Enumerating submasks of a bitmask"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/algebra/bit-manipulation.html ; https://cp-algorithms.com/algebra/all-submasks.html"
published: "unknown (wiki)"
accessed: 2026-12-10
reliability: B
subtopics: ["T19 Bitmask enumeration", "T05 bitset"]
---
## Overview
Bit tricks and submask enumeration; supports 'subsets as integers' in backtracking/bitmask lessons. New research. The USACO Guide page https://usaco.guide/silver/intro-bitwise was also read (bit operations, shifts, two's complement) and does NOT cover subset loops, popcount or 1 vs 1LL; the plain https://usaco.guide/bronze/complete-gen URL returned 404 and was skipped.

## Key concepts
- **Bit operations** — set bit x: |= 1<<x; clear: &= ~(1<<x); flip: ^= 1<<x; test: (n>>x)&1.
- **Tricks** — n & (n-1) clears the lowest set bit and is zero only for powers of two (and 0); n & -n isolates the lowest set bit; Kernighan's loop counts set bits.
- **C++20** — std::popcount etc. in <bit> (S018); GCC also has __builtin_popcount, __builtin_ctz, __builtin_clz.
- **Submask loop** — for (s = m; s; s = (s-1) & m) visits every non-empty submask once, descending; handle 0 separately. A mask with k bits has 2^k submasks; over all masks the total is 3^n (each bit is outside the mask, in the mask only, or in both).
- **All subsets (ours, standard)** — for mask in [0, 2^n): element i is in the subset iff (mask>>i)&1; cost 2^n·n.
- **Not covered by the pages (ours)** — write 1LL << i when i may reach 31 or more: shifting an int by its width or more is undefined (S031 says so for shifts).

## Definitions
| Term | Definition |
|---|---|
| Bitmask | An integer whose bits mark membership of elements in a set |
| Submask | A mask whose set bits are a subset of another mask's set bits |

## Worked examples
- Subsets of {a,b,c}: masks 0..7; mask 5 = binary 101 = {a,c} (ours).

## Common misconceptions / pitfalls
- 1 << 31 on int; 1 << 32 undefined.
- Writing the submask loop as for (s = m; s >= 0; ...) with a signed int never ends because s becomes -1 and wraps back into valid submasks (ours).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 10 (bitmask enumeration). Difficulty 2.
