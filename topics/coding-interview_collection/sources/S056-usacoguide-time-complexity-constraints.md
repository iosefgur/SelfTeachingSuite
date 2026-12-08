---
id: S056
title: "USACO Guide — Time Complexity (input size to feasible complexity)"
authors: "USACO Guide contributors"
type: web
location: "https://usaco.guide/bronze/time-comp"
published: "unknown (living page)"
accessed: 2026-12-08
reliability: B
subtopics: ["Big O / complexity", "Problem-solving method", "Decision-principle limits: constraints to target complexity"]
---
## Overview
Practical table that turns input-size constraints into a target complexity, used to decide which method can pass. Fills the gap that S004 teaches Big O but not constraint-driven algorithm choice. Competitive-programming limits (2 s in C++); interviews rarely state limits, so teach the habit of asking for n.

## Key concepts
- **Rule of thumb** — roughly 10^8 simple operations per second conservatively, up to about 5·10^8 with good constants.
- **Table (from the page)**

| n | feasible |
|---|---|
| ≤ 10 | O(n!), O(n^7), O(n^6) |
| ≤ 20 | O(2^n · n), O(n^5) |
| ≤ 80 | O(n^4) |
| ≤ 400 | O(n^3) |
| ≤ 7500 | O(n^2) |
| ≤ 7·10^4 | O(n√n) |
| ≤ 5·10^5 | O(n log n) |
| ≤ 5·10^6 | O(n) |
| ≤ 10^18 | O(log n), O(1) |

- **Mapping to decision principles (ours, derived)**: n ≤ ~20 → backtracking / bitmask (principle 3); n ≤ ~5000 → O(n²) DP is fine (7); n ≈ 10^5 → need O(n log n): sorting, heap, binary search, hash (1, 2, 6); n ≈ 10^6 or "O(1) extra space" → single pass, two pointers, Floyd (2, 10).
- **Constant factors** — O(n³) can still time out; reduce constants (e.g. unordered triplets save about 6×).
- **Hidden factors** — sorted sets/maps and priority queues cost O(log n) per operation; naive primality tests cost O(√n).
- **Small n is not a hint** — a small limit does not prove a slow solution is intended.

## Definitions
| Term | Definition |
|---|---|
| Feasible complexity | One whose operation count stays within about 10^8–5·10^8 |

## Worked examples
- n = 10^5 with a double loop is 10^10 steps: too slow, so look for sort/hash/heap (ours).
- n = 20, "all subsets": 2^20 · 20 ≈ 2·10^7, fine.

## Common misconceptions / pitfalls
- Ignoring hash-table worst case and the log factor of ordered containers. (page)
- Taking the table as a law: it is a heuristic; memory and language also matter.
- Interview problems often omit constraints — ask, or state your assumption (S001/S041).

## Notable quotes (≤ 2, attributed, with page/section)
- none.

## Conflicts with other sources
S004 (CTCI) gives no numeric thresholds; no conflict.

## Usefulness for teaching
Limits section for the decision principles; difficulty 1–2.
