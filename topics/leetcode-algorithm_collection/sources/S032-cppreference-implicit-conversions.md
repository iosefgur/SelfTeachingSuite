---
id: S032
title: "cppreference — Implicit conversions (integral promotion and conversions)"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/implicit_conversion"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T22 Signed overflow and integer promotion"]
---
## Overview
Promotion and conversion rules including the signed/unsigned comparison trap. New research. The usual arithmetic conversions are on a separate page that was not fetched; the signed-vs-unsigned conclusion below follows the common rule and the page's own example.

## Key concepts
- **Integral promotion** — bool, char, short and unscoped enums become int (or unsigned int if int cannot hold all values); value preserved.
- **Conversion to unsigned** — value modulo 2^n; negatives wrap (unsigned w = -1 is UINT_MAX).
- **Conversion to signed** — value kept if it fits; otherwise modulo 2^n (defined since C++20, implementation-defined before).
- **Signed vs unsigned comparison** — the signed side converts to unsigned: -1 < 1u is false.
- **char arithmetic** — c + 1 is an int, so printing it shows a number.
- **Containers (ours)** — v.size() is unsigned: v.size() - 1 on an empty vector is huge; for (int i = 0; i < v.size() - 1; ++i) misbehaves; cast with int(v.size()).

## Definitions
| Term | Definition |
|---|---|
| Usual arithmetic conversions | Rules that bring two arithmetic operands to a common type before a binary operation |

## Worked examples
- int i = -1; unsigned u = 1; (i < u) prints 0 (page example).

## Common misconceptions / pitfalls
- Looping with an unsigned counter downwards: i >= 0 is always true.
- Mixing size_t and int in comparisons.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 12 (Step 5 checklist). Difficulty 1-2.
