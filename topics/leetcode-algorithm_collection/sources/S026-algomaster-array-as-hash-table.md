---
id: S026
title: "AlgoMaster — First Missing Positive; Find All Numbers Disappeared in an Array (explanations)"
authors: "AlgoMaster.io"
type: web
location: "https://algomaster.io/learn/dsa/first-missing-positive ; https://algomaster.io/learn/dsa/find-all-numbers-disappeared-in-an-array"
published: "unknown (living pages)"
accessed: 2026-12-10
reliability: C
subtopics: ["T06 Array as its own hash table"]
---
## Overview
Two tutorial pages on the same idea: values 1..n point to indices, so the array tracks its own state. Rated C (commercial tutorial); used with S025 for the precondition and the abs() rule. They link to LeetCode problems 41 and 448 but are explanations, not the problem statements.

## Key concepts
- **Key precondition** — every value falls in 1..n (or can be filtered into it), so value v maps to index v-1.
- **Why the first missing positive lies in 1..n+1** — n slots hold at most n distinct positives; if they are exactly 1..n, the answer is n+1.
- **Negation marking** — for each value read abs(x), flip the sign at index abs(x)-1 only if still positive (so duplicates do nothing); afterwards positive slots mark missing numbers (index i -> i+1).
- **Cyclic placement** — swap each value into slot v-1; a swap loop stops when the target slot already holds the same value (this avoids an infinite loop on duplicates). Final scan finds the first slot with a[i] != i+1. Each swap permanently places one value, so O(n).
- **Complexity** — O(n) time, O(1) extra space (output excluded) vs a hash set O(n) space.
- **Non-positive / too big values** — cannot be the answer; skip or neutralise them before marking.

## Definitions
| Term | Definition |
|---|---|
| Cyclic placement | Swapping each element toward its home index until the position holds a value that belongs there or a duplicate |

## Worked examples
- Disappeared numbers [4,3,2,7,8,2,3,1]: marking leaves positive slots at indices 4 and 5, so 5 and 6 are missing (ours, standard).

## Common misconceptions / pitfalls
- Forgetting abs() after earlier flips.
- Infinite swap loop on duplicates.
- Breaking the 1..n precondition (e.g. values up to 10^9).

## Notable quotes (≤ 2, attributed, with page/section)
- none

## Conflicts with other sources
S025 lists the same methods; consistent.

## Usefulness for teaching
Day 3. Difficulty 2. The page does not discuss the 'find the duplicate' variant where modification is forbidden (see S027).
