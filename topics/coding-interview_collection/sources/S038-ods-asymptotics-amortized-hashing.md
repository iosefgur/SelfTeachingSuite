---
id: S038
title: "Open Data Structures (C++ edition) — §1.3 Mathematical Background, §1.5 Correctness, Time Complexity, and Space Complexity, §5.1 Hashing with Chaining"
authors: "Pat Morin (the author's name isn't shown on the fetched HTML pages; it's the well-known author of the open textbook, published in print by AU Press)"
type: book
location: "https://opendatastructures.org/ods-cpp/1_3_Mathematical_Background.html ; https://opendatastructures.org/ods-cpp/1_5_Correctness_Time_Comple.html ; https://opendatastructures.org/ods-cpp/5_1_Hashing_with_Chaining.html (chapter page 5_Hash_Tables.html for the outline)"
published: "unknown version (C++ edition labelled 'Beta'); CC BY 2.5 Canada"
accessed: 2026-11-21
reliability: A
subtopics: ["Big O / complexity", "Arrays & strings & hash tables", "Math & logic puzzles"]
---
## Overview
An open-licence textbook. The three sections read give a formal second source for asymptotic notation (subtopic 2), a clean worst-case / amortized / expected distinction, and the analysis of a chained hash table with multiplicative hashing (subtopic 3). The §5.2 (linear probing) page returned HTTP 404 under the URL tried, so open addressing is taken from S039 instead.

## Key concepts
- **Big-O as a set** — O(f(n)) = { g(n) : there exist c > 0 and n₀ with g(n) ≤ c·f(n) for all n ≥ n₀ }. Writing f = O(g) means membership. O-terms inside formulas, e.g. T(n) = 2 log n + O(1), stand for "some function in that set". (§1.3.3)
- **Hierarchy** — O(1) ⊂ O(log n) ⊂ O(n^b) ⊂ O(cⁿ), and O(n^c₁) ⊂ O(n^c₂) for c₁ < c₂. Constants are dropped because exact times depend on the machine. A figure shows 15n vs 2n log n: the linear function is worse for small n and better for large n.
- **Multi-variable O** — the book gives a definition and warns that other texts define it differently (relevant to CTCI's "O(a+b) vs O(ab)", S004).
- **Logs** — log means log₂; ln is natural; log_b k ≈ the number of times k must be divided by b to reach ≤ 1 (binary search: at most ⌈log₂(n+1)⌉ comparisons). Stirling's approximation for n!; binomial coefficients; linearity of expectation and indicator variables (expected heads in k tosses = k/2). (§1.3.1–1.3.4)
- **Worst-case vs amortized vs expected** (§1.5) — worst case: every single operation is ≤ f(n). Amortized: the average over any sequence is ≤ f(n), though individual operations may cost more. Expected: the running time is a random variable (from the structure's own random choices) whose expectation is ≤ f(n). Amortized and expected bounds are often cheaper or simpler to obtain.
- **ChainedHashTable** (§5.1) — an array `t` of lists plus a count n. Invariant n ≤ t.length (average list length ≤ 1). `add` grows the table by doubling and re-inserting all items. Any sequence of m add/remove operations spends O(m) in total on resizing.
- **Multiplicative hashing** — table size 2^d; hash(x) = ((z·x) mod 2^w) div 2^(w−d), with z a random odd w-bit integer — in C/C++ just an unsigned multiply (wrapping) and a right shift. Collision probability for two distinct keys ≤ 2/2^d; the expected length of x's list is ≤ n_x + 2. So add/remove/find take O(1) expected time (excluding resizes).

## Definitions
| Term | Definition |
|---|---|
| Amortized running time | A bound on the average cost per operation over a sequence |
| Expected running time | A bound on the expected cost when the structure makes random choices |
| Load factor | n / t.length (kept ≤ 1 here) |
| Multiplicative hashing | Hash by multiplying by an odd constant mod 2^w and keeping the top d bits |

## Worked examples
- 5n log n + 8n − 200 ∈ O(n log n), using c = 13 and n₀ = 2.
- Mortgage analogy (§1.5): $1,200/month mortgage = worst case; paying cash spread over 120 months = $1,000/month amortized; fire insurance ($15 premium vs $10 expected loss) = expected cost.

## Common misconceptions / pitfalls
- Treating amortized as "average over random inputs" — it is a guarantee over any sequence, and needs no probability.
- Thinking a hash table's O(1) is worst case — it is expected (and amortized, with resizing).
- Using an even multiplier in multiplicative hashing (the analysis needs z odd).

## Notable quotes (≤ 2, attributed, with page/section)
- On amortized bounds: "Some individual operations may take more than f(n) time." — §1.5.

## Conflicts with other sources
- CTCI (S004) uses "Big O" in the industry sense of a tight bound; ODS uses the textbook upper-bound set definition. S004 itself flags this; teach both meanings.

## Usefulness for teaching
The A-rated second source for subtopic 2 (formal definition, hierarchy, worst/amortized/expected) and for hash-table internals in subtopic 3. The C++ edition matches the course language. Difficulty 2.
