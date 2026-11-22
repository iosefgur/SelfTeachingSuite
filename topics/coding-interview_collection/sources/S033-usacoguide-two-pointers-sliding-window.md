---
id: S033
title: "USACO Guide — Two Pointers (Silver); Sliding Window (Gold)"
authors: "USACO Guide contributors (authors not named on the fetched pages)"
type: web
location: "https://usaco.guide/silver/two-pointers ; https://usaco.guide/gold/sliding-window"
published: "unknown"
accessed: 2026-11-21
reliability: B
subtopics: ["Arrays & strings & hash tables", "Stacks & queues", "Sorting & searching", "Big O / complexity", "Moderate/hard mixed practice"]
---
## Overview
Two modules from the USACO Guide (a widely used, community-maintained curriculum for the USA Computing Olympiad) that explain the two-pointer technique and sliding windows, with linked practice problems. They cite the Competitive Programmer's Handbook (CPH) and cp-algorithms (S032). Fills the sliding-window / two-pointers gap.

## Key concepts
- **Two pointers** — two indices moved through an array to track a pair or a range that satisfies a condition. Two forms: starting at opposite ends and moving toward each other, or both moving in the same direction (sliding window). (Two Pointers module)
- **Why it is linear** — a monotonic property lets each move discard candidates safely, and each pointer moves at most N times, so the scan is O(N) (plus O(N log N) if the array must be sorted first).
- **Fixed-size window** — the minimum/maximum of each window costs O(N log N) in total with a sorted multiset, or O(N) with a monotonic deque or two stacks.
- **Variable-size window** — both ends only move right. Extend the right end while the window is valid; shrink from the left to restore validity (e.g. the longest subarray of distinct values, tracked with a set).

## Definitions
| Term | Definition |
|---|---|
| Two pointers | A technique that keeps two indices moving monotonically under an invariant |
| Sliding window | Two pointers marking the start and end of a contiguous range |
| Monotonic queue | A deque kept decreasing (for max) or increasing (for min) |

## Worked examples
- **Sum of two values (CSES)** — sort; put left at the start and right at the end; if the sum is too small, left++; if too big, right--. O(N log N) for the sort, O(N) for the scan. (The CTCI-style "pair with a given sum", without a hash table.)
- **Books (Codeforces 279B)** — the longest contiguous run with total time ≤ t: advance right; while the sum > t, advance left. O(N).
- **Playlist / distinct values (CSES)** — a variable window with a set of the current elements.
- **Sliding window maximum** — a monotonic deque of indices: pop the front when it leaves the window; pop the back while it is smaller than the new element.

## Common misconceptions / pitfalls
- Applying two pointers when the condition is not monotonic (e.g. "sum ≤ t" windows when the array has negative numbers) — the invariant fails. (Our note, derived from the monotonicity argument above.)
- Forgetting that the opposite-ends form usually needs sorted input.

## Notable quotes (≤ 2, attributed, with page/section)
- "A sliding window is a constant-size subarray that moves from left to right through the array." — CPH, quoted in the USACO Guide, Sliding Window module.

## Conflicts with other sources
None. CTCI (S005, S010) mentions a sliding-window permutation search only as an example theme.

## Usefulness for teaching
Main source for the two-pointers/sliding-window lesson in subtopic 3. The linked problem lists supply graded practice. Pair with S032 for the deque mechanics. Difficulty 1–2.
