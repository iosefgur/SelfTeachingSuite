---
id: S027
title: "Wikipedia — Cycle detection (Floyd's tortoise and hare; Brent)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Cycle_detection"
published: "living page"
accessed: 2026-12-08
reliability: B
subtopics: ["T06 Array as its own hash table", "T14 Topological sort and DFS colours"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S055 (accessed 2026-12-08). Floyd's algorithm: relevant as the O(1)-space answer when the array may NOT be modified (LeetCode 287).

## Key concepts
- **Setting** — sequence x0, f(x0), ...; mu = index where the cycle starts, lambda = its length. An array read as a pointer map i -> a[i] fits.
- **Phase 1** — tortoise 1 step, hare 2 steps until equal (guaranteed meeting inside the cycle).
- **Phase 2** — restart the tortoise at the start; step both one at a time; the first equality is the cycle start mu.
- **Cost** — O(lambda+mu) steps, O(1) memory; hash-table alternative uses O(lambda+mu) memory.
- **Recognition (ours)** — n+1 values in 1..n with one repeated value and no modification allowed: the repeated value is the cycle entrance.

## Definitions
| Term | Definition |
|---|---|
| Cycle entrance | First element of the sequence that is visited twice |

## Worked examples
- none

## Common misconceptions / pitfalls
- Using sign marking where the statement forbids modifying the input.

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 3, trap for sign marking. Difficulty 2-3.
