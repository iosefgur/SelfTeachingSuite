---
id: S024
title: "cppreference — std::bitset"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/utility/bitset"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T05 bitset"]
---
## Overview
Reference for fixed-size bit sets. New research.

## Key concepts
- **Fixed size** — template<size_t N>; N is a compile-time constant. For runtime sizes use vector<bool> (or a library dynamic bitset).
- **Operations** — set, reset, flip, test, operator[], all/any/none, count (computed on each call: no stored counter), to_string, to_ulong/to_ullong, bitwise operators and shifts on whole bitsets.
- **Bit order** — bit 0 is the rightmost when printed.
- **Presence only** — a bit stores yes/no, not a count (plan section 3, rule 8).
- **Bounds (standard knowledge, not on the page)** — operator[] is unchecked; test/set(pos)/reset(pos)/flip(pos) throw std::out_of_range.
- **Use (ours)** — presence for a small universe, row/column/box flags in Sudoku, sieve of Eratosthenes, 64x speed-up of bulk AND/OR over big boolean sets.

## Definitions
| Term | Definition |
|---|---|
| bitset | Fixed-length sequence of bits with bulk operations |

## Worked examples
- Valid Sudoku row check: bitset<9> seen; if seen.test(d) fail, else seen.set(d) (ours).

## Common misconceptions / pitfalls
- Using bitset when counts are needed (use a frequency vector).
- Passing a runtime N to the template.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 2. Short; difficulty 1.
