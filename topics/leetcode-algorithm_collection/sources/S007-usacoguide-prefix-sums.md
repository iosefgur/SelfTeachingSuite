---
id: S007
title: "USACO Guide — Prefix Sums (and range queries)"
authors: "USACO Guide contributors"
type: web
location: "https://usaco.guide/silver/prefix-sums"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["T10 Prefix sums and XOR"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S058 (prefix-sum part; accessed 2026-12-08). Prefix sums for repeated range queries.

## Key concepts
- **Definition** — prefix[0]=0, prefix[k]=prefix[k-1]+a[k]; sum a[L..R] = prefix[R] - prefix[L-1] (shift indices to taste). O(N) preprocess, O(1) query; O(N+Q) instead of O(NQ).
- **Any invertible operation** — XOR works the same way because x ^ x = 0, so range XOR = prefix[R] ^ prefix[L-1].
- **Subarray with sum K (ours)** — count earlier prefixes equal to current - K in a hash map; works with negative numbers, unlike a sliding window.
- **Not on the page** — 2-D prefix sums, difference arrays, overflow advice and the hash-map trick were not present; use 64-bit sums (ours).
- **Limits (ours, plan section 3)** — assumes no updates between queries; not valid for range min/max (min is not invertible).

## Definitions
| Term | Definition |
|---|---|
| Prefix sum | Running total of the first k elements |

## Worked examples
- Count subarrays with sum K: seed map {0:1}; for each prefix p add map[p-K], then map[p]++ (ours).

## Common misconceptions / pitfalls
- Off-by-one when mixing 0- and 1-based prefix arrays.
- Using prefix sums when the array changes between queries (needs a Fenwick tree, out of scope).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
None found.

## Usefulness for teaching
Day 6. No LeetCode problems on the page; use S034. Difficulty 1-2.
