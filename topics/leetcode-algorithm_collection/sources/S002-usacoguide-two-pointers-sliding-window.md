---
id: S002
title: "USACO Guide — Two Pointers (Silver); Sliding Window (Gold)"
authors: "USACO Guide contributors"
type: web
location: "https://usaco.guide/silver/two-pointers ; https://usaco.guide/gold/sliding-window"
published: "unknown (living pages)"
accessed: 2026-11-21
reliability: B
subtopics: ["T03 Two pointers", "T11 Sliding window and its monotone precondition"]
---
## Overview
Reused (rewritten, self-contained) from coding-interview collection S033 (accessed 2026-11-21). Two pointers in opposite-end and same-direction forms, and fixed/variable sliding windows.

## Key concepts
- **Two pointers** — two indices walk an array to track a pair or range meeting a condition: either from both ends inward (sorted input) or both moving right (window).
- **Why linear** — a monotone property lets each move discard candidates for good; each pointer moves at most N times, so O(N) (plus O(N log N) if sorting is needed first).
- **Fixed window** — min/max of every window: O(N log N) with a sorted multiset, O(N) with a monotonic deque or two stacks (see S005).
- **Variable window** — both ends only move right; extend the right end while valid, shrink the left to restore validity (e.g. longest run of distinct values tracked with a set).
- **Precondition (ours, from the monotonicity argument)** — shrinking must keep a valid window valid / extending must keep an invalid one invalid. Windows with 'sum ≤ t' work only for non-negative values.

## Definitions
| Term | Definition |
|---|---|
| Window | A contiguous subarray bounded by two indices that only move forward |

## Worked examples
- Longest subarray of distinct values: grow right; on a repeat, advance left until the duplicate is gone (paraphrased).
- Pair with target sum in a sorted array: compare sum of the two ends, move the end that fixes the difference (ours).

## Common misconceptions / pitfalls
- Using a window when the condition is not monotone (negative numbers with a sum condition).
- Opposite-end form normally needs sorted input.

## Notable quotes (≤ 2, attributed, with page/section)
- "A sliding window is a constant-size subarray that moves from left to right through the array." — CPH, quoted in USACO Guide Sliding Window module.

## Conflicts with other sources
None found.

## Usefulness for teaching
Days 2 and 8. Best for the template; the trap case (negative numbers) is our extension and needs S007 plus a hash map. Difficulty 1-2.
