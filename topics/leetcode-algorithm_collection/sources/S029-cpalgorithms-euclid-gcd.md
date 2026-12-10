---
id: S029
title: "cp-algorithms — Euclidean algorithm for computing the greatest common divisor"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/algebra/euclid-algorithm.html"
published: "unknown (wiki)"
accessed: 2026-12-10
reliability: B
subtopics: ["T21 Fast power, gcd, primality"]
---
## Overview
Euclid's gcd, its logarithmic bound, lcm and the overflow-safe lcm. New research.

## Key concepts
- **Euclid** — gcd(a,b) = gcd(b, a mod b) until b = 0.
- **Cost** — O(log min(a,b)); by Lame's theorem the worst case is consecutive Fibonacci numbers.
- **lcm** — a·b / gcd; safer as (a / gcd) · b to keep the intermediate smaller.
- **std::gcd** — in <numeric> since C++17 (also std::lcm); hand-written versions are optional.
- **Binary gcd** — avoids division using parity facts and countr_zero.

## Definitions
| Term | Definition |
|---|---|
| gcd | Greatest common divisor |
| lcm | Least common multiple |

## Worked examples
- gcd(48, 18): (48,18) -> (18,12) -> (12,6) -> (6,0) = 6 (ours).

## Common misconceptions / pitfalls
- a·b/gcd overflowing int before the division.
- Forgetting that gcd(0,b) = b.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 1 / 12. Difficulty 1.
