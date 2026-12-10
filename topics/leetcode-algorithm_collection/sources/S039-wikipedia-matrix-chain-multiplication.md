---
id: S039
title: "Wikipedia — Matrix chain multiplication (interval DP)"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Matrix_chain_multiplication"
published: "living page"
accessed: 2026-12-10
reliability: B
subtopics: ["T16 DP 1-D and 2-D"]
---
## Overview
Article presenting the classic interval DP: m[i][j] is the best cost for the segment i..j, built from shorter segments. Resolves RR-003.

## Key concepts
- **State** — m[i][j] = minimal cost for the matrices i..j; base m[i][i] = 0.
- **Transition** — try every split k in [i, j-1]: m[i][k] + m[k+1][j] + cost of combining the two parts (d[i-1]*d[k]*d[j]); take the minimum.
- **Fill order** — by increasing interval length, so both parts are already computed; store the best k to rebuild the answer.
- **Complexity** — about n^2/2 states times up to n splits: O(n^3) time, O(n^2) memory.
- **Variant used by "burst" style problems** — instead of the first split, choose the last element handled in l..r; the recurrence shape is the same (our remark, not from the article).

## Definitions
| Term | Definition |
|---|---|
| interval DP | a table over contiguous segments [l, r] filled by length |

## Worked examples
Matrices 10x30, 30x5, 5x60: split after the first costs 0+9000+10*30*60 = 27000; split after the second costs 1500+0+10*5*60 = 4500, so (AB)C with 4500 is optimal.

## Common misconceptions / pitfalls
- Iterating i then j in plain loops reads entries not yet computed; loop by length. Forgetting that only O(n^3) is feasible, so N up to about 500.

## Notable quotes
none

## Conflicts with other sources
None; S013, S015, S016 cover only 1-D/prefix tables.

## Usefulness for teaching
ST15 final-exam interval DP question; hard level. Does not itself show the "last element" variant.
