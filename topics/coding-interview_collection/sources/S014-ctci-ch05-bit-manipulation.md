---
id: S014
title: "Cracking the Coding Interview, 6th ed. — Chapter 5: Bit Manipulation (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 5"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Bit manipulation", "C/C++ interview questions", "Math & logic puzzles", "Big O / complexity"]
---
## Overview
Chapter 5 (extract lines ~5574–5848; solutions ~15044–15825) teaches doing bit arithmetic by hand, identities for AND/OR/XOR with all-0s/all-1s masks, two's complement, arithmetic vs logical right shift, and the core get/set/clear/update-bit operations built from masks. Eight problems follow. For an experienced C developer most of this is review; the value is in the masking recipes, the n & (n−1) idiom, and the C/C++ caveats that the Java-based book doesn't cover (signed shifts, no `>>>`, `<bit>`).

## Key concepts
- **Hand practice** — add, subtract, multiply, shift 4-bit values; tricks: x + x = x << 1; multiplying by 4 = << 2; a ^ (~a) = all ones; `~0 << 2` clears the low two bits when ANDed.
- **Identities** (each holds per bit, hence for whole words): x^0s = x, x^1s = ~x, x^x = 0; x&0s = 0, x&1s = x, x&x = x; x|0s = x, x|1s = 1s, x|x = x.
- **Two's complement** — negative −K in N bits (1 sign bit + N−1 value bits) is the complement of K w.r.t. 2^(N−1), prefixed by sign bit 1; equivalently invert the bits of K and add 1. In 4 bits, −3 = 1101. All-ones = −1.
- **Right shifts** — arithmetic (fills with the sign bit, ≈ divide by 2, Java `>>`) vs logical (fills with 0, Java `>>>`). Repeatedly shifting a negative number: arithmetic converges to −1, logical to 0.
- **Mask recipes** — get bit: `(num & (1 << i)) != 0`; set: `num | (1 << i)`; clear: `num & ~(1 << i)`; clear bits MSB..i: `num & ((1 << i) − 1)`; clear bits i..0: `num & (−1 << (i + 1))`; update bit i to v: `(num & ~(1 << i)) | (v << i)`.
- **The book's advice:** understand, don't memorize — memorized formulas lead to unrecoverable mistakes; test thoroughly because off-by-one errors are easy.
- **C/C++ mapping (ours; see S018 for `<bit>`)**:
  - C++ has no `>>>`. Do logical shifts on **unsigned** types. For signed negatives, `>>` was implementation-defined before C++20 and is arithmetic since C++20 (two's complement mandated in C++20).
  - Shifting by ≥ the bit width is undefined behaviour in C and C++ (`1 << 32` on a 32-bit int); `1 << 31` on signed `int` overflowed before C++20 — prefer `1u << i` / `uint32_t{1} << i`.
  - C++20 `<bit>`: `std::popcount`, `std::has_single_bit` (power-of-two test), `std::countr_zero/countl_zero`, `std::bit_width`, `std::rotl/rotr`, `std::bit_cast` — unsigned operands. `std::bitset<N>` for fixed-size bit sets with `count()`, `test()`, `set()`.

## Definitions
| Term | Definition |
|---|---|
| Mask | Value whose 1 bits select which bits of another value an operation affects. |
| Two's complement | Signed representation where −x = ~x + 1. |
| Arithmetic / logical right shift | Shift that replicates the sign bit / inserts zeros. |
| Hamming distance | Number of differing bit positions = popcount(a ^ b). |
| Trailing zeros / ones | The run of 0s / 1s at the least-significant end. |

## Problem catalogue
| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 5.1 | Insert bit field | Copy M into N's bit range j..i | Build a mask of 1s with 0s in j..i (left part `~0 << (j+1)`, right part `(1<<i)−1`), clear range, OR in `M << i` | O(1) / O(1) | 2 |
| 5.2 | Fraction to binary string | Binary digits of a double in (0,1), error if > 32 digits | Repeatedly multiply by 2 and peel off the integer bit (or compare against 0.5, 0.25, …) | O(32) / O(32) | 2 |
| 5.3 | Longest 1-run after one flip | Flip a single 0 to 1 to maximize consecutive ones | Track current and previous 1-run lengths while scanning bits; on a 0, previous = current if next bit is 1 else 0 | O(b) / O(1) | 2 |
| 5.4 | Next larger/smaller with same popcount | Neighbouring numbers with equal number of 1 bits | Bit approach: find rightmost non-trailing zero p, flip it, clear bits below, insert (c1−1) ones at the bottom; mirror for smaller; arithmetic shortcut via adding/subtracting 2^c0 − 1 + 1 | O(b) / O(1) | 3 |
| 5.5 | Explain n & (n−1) == 0 | What does this test? | n−1 flips the lowest 1 and the zeros below it; no common bits ⇔ n is a power of two (or zero) | O(1) | 1 |
| 5.6 | Bits to flip A→B | Count differing bits | popcount of A ^ B; loop `c &= c − 1` clears lowest set bit per iteration (Kernighan) | O(set bits) / O(1) | 1 |
| 5.7 | Swap odd/even bits | Exchange each adjacent bit pair | Mask the odd-position bits (0xAA… pattern) and shift them right by one, mask the even-position bits (0x55… pattern) and shift left by one, OR the results — use a logical shift (unsigned in C++); widen masks for 64 bit | O(1) / O(1) | 1 |
| 5.8 | Horizontal line on a packed bitmap | Set pixels x1..x2 on row y, 8 pixels/byte | Fill whole middle bytes with 0xFF, then mask the partial start/end bytes; special case when both ends are in the same byte | O(x2−x1) / O(1) | 3 |

## Worked examples
1. **Mask walkthrough (5.1):** N = 10000000000₂, M = 10011₂, i = 2, j = 6 → clear bits 6..2 of N, then OR `M << 2` → 10001001100₂ (the book's example output).
2. **Power-of-two idiom (5.5):** 01000000 − 1 = 00111111, AND = 0 → power of two; 00101000 − 1 = 00100111, AND = 00100000 ≠ 0. Note the zero edge case. C++20: `std::has_single_bit(x)` excludes zero.
3. **Kernighan count (5.6):** 29 ^ 15 = 11101 ^ 01111 = 10010 → two iterations of `c &= c−1` → answer 2.
4. **Repeated shift demo:** −93242 shifted right 40 times: arithmetic → −1, logical → 0 (book). C++ exercise: reproduce with `int` and `uint32_t` (and note that shifting by 40 in a *single* expression would be UB; the book loops one bit at a time).
5. **Runtime naming (5.3):** the book stresses saying O(b) for number of bits, not "O(n)" where n could be misread as the integer's value.

## Common misconceptions / pitfalls
- Memorizing recipes instead of deriving them from masks.
- Off-by-one in bit ranges (inclusive j..i).
- Using signed types for bit work in C/C++ (sign extension, UB on overflow/shift width); Java's `>>>` has no C++ counterpart.
- 5.5: forgetting n = 0 also passes the test.
- 5.8: many edge cases (same byte, x1 > x2, partial bytes) — the book says only very careful candidates get it bug-free.
- Hard-coding 32-bit masks when the type is 64-bit.

## Notable quotes (≤ 2, attributed, with page/section)
- "Memorizing leads to mistakes that are impossible to recover from." — McDowell, ch. 5, "Common Bit Tasks".

## Conflicts with other sources
- Java semantics (fixed 32-bit `int`, `>>>`) vs C/C++ semantics (implementation-defined widths before fixed-width types, signed-shift rules). Not a factual conflict; lessons must translate. S018 documents the C++20 `<bit>` facilities.

## Usefulness for teaching
Ideal for the target learner: quick theory review, then C++20 exercises emphasising unsigned types and `<bit>`. 5.5, 5.6, 5.7 are good closed-answer quiz items (difficulty 1); 5.4 and 5.8 are stretch problems. Cross-links: 1.1/1.4 bit vectors (S010), 8.4 subsets as bitmasks (S017), 6.10 binary encoding of test strips (S015).
