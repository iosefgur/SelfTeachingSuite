---
id: S036
title: "cppreference — Fundamental types (integer widths and ranges)"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/types"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T22 Signed overflow and integer promotion", "T01 Complexity limits by N"]
---
## Overview
Reference for the guaranteed minimum widths of the integer types and the width of each type under the common data models. Resolves RR-001 (widths).

## Key concepts
- **Guaranteed minimums** — int at least 16 bits, long at least 32, long long at least 64 (C++11). The standard guarantees only these minimums.
- **Data models** — ILP32 (32-bit Win32 and Unix): int, long 32 bits. LLP64 (64-bit Windows, MSVC): int and long 32, long long 64. LP64 (64-bit Linux/macOS): int 32, long 64, long long 64. Only 16-bit LP32 has a 16-bit int.
- **Ranges** — signed 32-bit: -2147483648 to 2147483647; unsigned 32-bit: 0 to 4294967295; signed 64-bit: -9223372036854775808 to 9223372036854775807.
- **long is the unportable one** — 32 bits on 64-bit Windows, 64 bits on 64-bit Linux; use long long when 64 bits are needed.

## Definitions
| Term | Definition |
|---|---|
| LLP64 | int/long 32 bits, long long and pointers 64 bits (64-bit Windows) |
| LP64 | int 32, long and pointers 64 (64-bit Unix-like) |

## Worked examples
Sum of two values near 2*10^9 overflows int (max 2147483647) but fits in long long; so widen before adding: static_cast<long long>(a) + b.

## Common misconceptions / pitfalls
- "long is 64 bits": false on MSVC. "int is always 32 bits": the standard only guarantees 16; it is 32 on all mainstream desktop and judge targets.

## Notable quotes
none

## Conflicts with other sources
None. Complements S031/S032, which give overflow and conversion rules but not widths.

## Usefulness for teaching
Step 5 (pre-submit check), lessons on overflow. Easy level.
