---
id: S022
title: "Wikipedia — Hash table"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Hash_table"
published: "living page"
accessed: 2026-11-21
reliability: B
subtopics: ["T07 Hash and ordered containers"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S039 (accessed 2026-11-21). Why hash operations are average O(1) and what degrades them.

## Key concepts
- **Load factor** α = items / buckets; lower is faster. Open addressing cannot exceed 1 (keep ~0.6-0.75); chaining degrades gradually.
- **Chaining** — each bucket holds a list; **open addressing** — entries live in the array, probing on collisions (linear, quadratic, double hashing; linear probing suffers clustering).
- **Resizing** — rehash into about twice the size when α crosses a threshold; amortized O(1) insert.
- **Complexity** — average Θ(1) search/insert/delete; worst case O(n) (all keys colliding).

## Definitions
| Term | Definition |
|---|---|
| Collision | Two keys mapped to the same bucket |

## Worked examples
- none

## Common misconceptions / pitfalls
- Believing hash lookups are always O(1); adversarial or poor hashes give O(n).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 4, background to S021.
