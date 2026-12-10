---
id: S028
title: "cp-algorithms — Binary Exponentiation"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/algebra/binary-exp.html"
published: "unknown (wiki)"
accessed: 2026-12-10
reliability: B
subtopics: ["T21 Fast power, gcd, primality"]
---
## Overview
Fast power in O(log n) multiplications, modular version and overflow caveats. New research.

## Key concepts
- **Idea** — write the exponent in binary; multiply the powers a^1, a^2, a^4, ... for the set bits; each is the square of the previous.
- **Recursive** — n=0 -> 1; even n -> square of a^(n/2); odd n -> that times a.
- **Iterative** — loop over bits: if the low bit is set result *= base; base *= base; n >>= 1.
- **Complexity** — O(log n) multiplications vs O(n).
- **Modular** — reduce the base first, apply the modulus after every multiplication.
- **Overflow** — the product of two 64-bit values can overflow even if each fits; the page lists doubling-and-adding, or a floating-point trick. With modulus up to about 10^9+7 a 64-bit product is safe (ours).
- **Works for any associative operation** — matrices, e.g. Fibonacci via a 2x2 matrix.

## Definitions
| Term | Definition |
|---|---|
| Binary exponentiation | Computing a^n by repeated squaring along the bits of n |

## Worked examples
- 3^13: 13 = 1101b -> 3^8 · 3^4 · 3^1 = 6561·81·3 (ours).

## Common misconceptions / pitfalls
- Negative exponent: x^-n = (1/x)^n, and negating INT_MIN overflows (ours; relevant to LeetCode 50).
- Taking the modulus only once at the end.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 1 and 12. Difficulty 1-2.
