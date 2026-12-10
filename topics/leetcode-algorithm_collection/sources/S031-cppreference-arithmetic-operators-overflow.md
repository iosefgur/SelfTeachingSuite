---
id: S031
title: "cppreference — Arithmetic operators (overflow, promotion, division, shifts)"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/operator_arithmetic"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T22 Signed overflow and integer promotion"]
---
## Overview
Rules that Step 5 (pre-submit check) depends on: signed overflow is undefined, unsigned wraps, promotion and conversion surprises, division and shift rules. New research.

## Key concepts
- **Unsigned overflow** wraps modulo 2^n (UINT_MAX + 1 == 0; 0 - 1 == UINT_MAX).
- **Signed overflow is undefined behaviour** — the compiler may wrap, trap or optimise code away; do not rely on wrapping.
- **Promotion** — integral operands narrower than int are promoted first; if the promoted operands still differ the usual arithmetic conversions apply. Page example: unsigned un = 2, int n = -10: un + n prints 4294967288.
- **Division** — truncates toward zero; division by zero and INT_MIN / -1 are undefined; % takes the sign of the dividend; INT_MIN % -1 is undefined on two's complement.
- **Shifts** — both operands promoted, the result has the left operand's type; a negative count or a count at least the width is undefined. C++20: left shift is modulo 2^N and right shift of a negative value is an arithmetic shift (rounds toward negative infinity).
- **Floating point** — overflow gives infinity on IEEE types.

## Definitions
| Term | Definition |
|---|---|
| Undefined behaviour | Program behaviour the standard does not constrain; compilers may assume it never happens |

## Worked examples
- 1LL * a * b instead of a * b widens before multiplying; (long long)(a * b) is too late (ours).

## Common misconceptions / pitfalls
- Checking overflow after it happened (a + b < a for signed).
- Using abs(INT_MIN).
- Computing mid = (l + r) / 2 with large indices.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Days 1 and 12 (Step 5). Difficulty 1-2.
