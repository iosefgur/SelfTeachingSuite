---
id: S037
title: "cppreference — std::numeric_limits"
authors: "cppreference contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/types/numeric_limits"
published: "living page"
accessed: 2026-12-10
reliability: A
subtopics: ["T22 Signed overflow and integer promotion"]
---
## Overview
Describes the <limits> class template that reports type properties at compile time. Resolves RR-001 (numeric_limits).

## Key concepts
- **max()** — largest finite value; numeric_limits<int>::max() is the portable spelling of INT_MAX.
- **min()** — for integers the smallest value; for floating-point types it is the smallest positive normal number, not the most negative.
- **lowest()** (C++11) — most negative finite value (0 for unsigned; -max() for floating point). Prefer it as an initial "minus infinity".
- **digits / is_signed** — value bits excluding sign (31 for int) and signedness flag.

## Definitions
| Term | Definition |
|---|---|
| lowest() | smallest finite value of the type, in the sense of the most negative |

## Worked examples
Initialising a running maximum of doubles with numeric_limits<double>::min() is a bug (it is about 2.2e-308, positive); use lowest(). For int, int best = numeric_limits<int>::min() is fine.

## Common misconceptions / pitfalls
- min() is not "most negative" for float/double. Using INT_MAX as infinity then adding to it overflows (see S031).

## Notable quotes
none

## Conflicts with other sources
None.

## Usefulness for teaching
Step 5 check; lessons printing numeric_limits<int>::max(). Easy.
