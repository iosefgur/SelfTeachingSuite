---
id: S039
title: "Hash table"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Hash_table"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Arrays & strings & hash tables", "Big O / complexity", "C/C++ interview questions"]
---
## Overview
An encyclopedia overview of hash tables, used here for collision-resolution strategies and resizing — the "hash collision resolution" gap from CTCI's advanced topics (S013/R2 gaps) and the open-addressing part missing from S038. Only the first ~100k of ~115k characters were read.

## Key concepts
- **Load factor α = n/m** (items / buckets). Lower α means faster operations. Open addressing cannot exceed α = 1 (suggested maximum about 0.6–0.75); separate chaining degrades gradually (typical maximum 1–3).
- **Separate chaining** — each bucket holds a list of entries. Linked lists hurt cache locality; dynamic arrays per bucket are more cache-friendly.
- **Open addressing** — every entry lives in the bucket array itself. On a collision, follow a probe sequence; an unsuccessful search stops at an empty slot. **Linear probing** (step 1, cache-friendly, prone to runs of occupied slots, i.e. primary clustering), **quadratic probing** (the step grows quadratically), **double hashing** (a second hash gives the step).
- **Resizing** — when α crosses a threshold, rehash into a table about twice the size. This gives amortized O(1) insert. A table may shrink below αmax/4. Incremental rehashing or linear hashing spreads the cost for real-time needs.
- **Complexity** — average Θ(1) search/insert/delete; worst case O(n).

## Definitions
| Term | Definition |
|---|---|
| Collision | Two keys mapping to the same bucket |
| Separate chaining | Resolving collisions with a per-bucket list |
| Open addressing | Resolving collisions by probing for another slot in the same array |
| Primary clustering | Long runs of consecutive occupied slots under linear probing |

## Worked examples
None reused (the article's diagrams describe chaining and probing visually).

## Common misconceptions / pitfalls
- Claiming O(1) worst case.
- Ignoring clustering when choosing linear probing with a weak hash function.
- Deletion under open addressing: the fetched part did not describe tombstones. The rule that a deleted slot must be marked (not emptied) so that later probes keep going is general knowledge — **[unsourced here]**, since the ODS §5.2 page could not be fetched (404).

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None. Agrees with S038 (chaining, doubling, expected O(1)) and S010/S023 (CTCI hash table internals, chaining with linked lists). C++ note (our general knowledge, **[unsourced]** — not on any page fetched for this collection): `std::unordered_map` exposes a bucket interface (`bucket_count`, `load_factor`, `max_load_factor`), which in practice leads implementations to use chaining. S018 confirms only its average O(1) / worst-case O(n) and its rehash invalidation rules.

## Usefulness for teaching
Second source for hash-table internals (subtopic 3) and a C++-relevant comparison (chaining in `std::unordered_map` vs open-addressing tables in other libraries). Difficulty 1–2.
