---
id: S030
title: "cp-algorithms — Primality tests; Sieve of Eratosthenes"
authors: "cp-algorithms contributors"
type: web
location: "https://cp-algorithms.com/algebra/primality_tests.html ; https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html"
published: "unknown (wiki)"
accessed: 2026-12-10
reliability: B
subtopics: ["T21 Fast power, gcd, primality", "T04 Frequency vector", "T05 bitset"]
---
## Overview
Trial division in O(sqrt n), the sieve for all primes up to n, and a pointer to probabilistic tests. New research.

## Key concepts
- **Trial division** — test divisors from 2 to sqrt(n): O(sqrt n). The page suggests odd divisors only (it does not mention 6k±1, so that is ours).
- **Probabilistic tests (brief)** — Fermat can be fooled by Carmichael numbers; Miller-Rabin with fixed bases is deterministic for 64-bit integers. Out of scope for the course.
- **Sieve** — scan 2..n; every unmarked number is prime; mark its multiples. O(n log log n).
- **Start at i·i** — smaller multiples already have a smaller prime factor; **only sieve with i ≤ sqrt(n)**.
- **Memory** — O(n) flags; one bit each (vector<bool> or bitset) is about n/8 bytes.
- **Overflow** — compute i·i in long long; in int it can overflow for large i.

## Definitions
| Term | Definition |
|---|---|
| Sieve | Array of flags where multiples of each prime are crossed out |

## Worked examples
- Primes up to 30: cross out 4,6,8,... then 9,15,21,27, then 25 (ours).

## Common misconceptions / pitfalls
- Testing every number by trial division in a count-primes problem (O(n sqrt n)).
- int i*i overflow.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 1 / 2 (O(sqrt N) and bitset/frequency vector use). Difficulty 1-2.
