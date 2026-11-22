---
id: S037
title: "Sorting algorithm; Heapsort; Counting sort; Quicksort"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Sorting_algorithm ; https://en.wikipedia.org/wiki/Heapsort ; https://en.wikipedia.org/wiki/Counting_sort ; https://en.wikipedia.org/wiki/Quicksort"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: B
subtopics: ["Sorting & searching", "Big O / complexity", "Trees, heaps, tries & graphs"]
---
## Overview
Four encyclopedia articles that fill the sorting gaps of S021 (CTCI ch. 10): stability, the comparison lower bound, a comparison table, heap sort, counting sort, and quicksort's behaviour on repeated keys (which settles the S004 "best case" question). Only the first ~100k characters of the long "Sorting algorithm" and "Quicksort" articles were read.

## Key concepts
- **Stability** — a stable sort keeps records with equal keys in their input order. This matters when sorting by several keys in turn (sort by name, then stable-sort by section). (Sorting algorithm, § Stability)
- **Comparison lower bound** — no comparison sort can do better than O(n log n) on average (about n log n − 1.44n comparisons are needed).
- **Comparison table (best / average / worst / memory / stable)** — insertion: n / n² / n² / 1 / yes. Merge: n log n everywhere / n / yes. Heapsort: n log n everywhere / 1 / no. Quicksort: n log n / n log n / n² / log n / no. Introsort: n log n everywhere / log n / no.
- **Heapsort** — build a max-heap in place, then repeatedly swap the root to the end and sift down. Floyd's bottom-up (sift-down) heap construction is **O(n)**; Williams' insert-one-by-one construction is O(n log n). O(n log n) worst case, in place, not stable. In practice it is 2–3× slower than a good quicksort (locality), but it has no O(n²) case; introsort falls back to it.
- **Counting sort** — histogram of the keys → prefix sums give the start positions → place the items scanning the input **backwards**, which keeps it stable. O(n + k) time and space for keys in [0, k]. Not a comparison sort, so the lower bound doesn't apply; it's practical only when k isn't much larger than n. It's the stable subroutine for LSD radix sort.
- **Quicksort partition schemes** — Lomuto (last-element pivot, simple, about 3× more swaps) vs Hoare (scans from both ends). On **all-equal input, Lomuto degrades to O(n²)**; Hoare still splits evenly; a **three-way (Dutch national flag) partition finishes in O(n)**. Best case is O(n log n) with a simple partition, or O(n) with three-way partitioning and equal keys.
- **Quicksort space** — recursing into the smaller side first (and looping on the larger one) bounds the stack at O(log n) even in the worst case; naive recursion can use O(n).
- **Pivot choice** — the first or last element is bad on sorted input. Use a random pivot, the middle element or median-of-three (fewer expected comparisons). GNU and LLVM C++ libraries use introsort.

## Definitions
| Term | Definition |
|---|---|
| Stable sort | A sort that preserves the relative order of equal keys |
| In-place | Uses O(1) (or O(log n)) extra memory |
| Introsort | Quicksort that switches to heapsort when recursion gets too deep |
| Three-way partition | Splits into <, =, > pivot groups |

## Worked examples
- Card example: sorting by rank with a stable sort keeps the two 5s in their original suit order.
- Counting sort walk-through: count → prefix sum → backward placement.

## Common misconceptions / pitfalls
- "Building a heap is O(n log n)" — only with sift-up insertion; bottom-up heapify is O(n).
- "Quicksort is fastest on all-equal input" — false for Lomuto (O(n²)); true only for three-way partitioning.
- `std::sort` is not stable — use `std::stable_sort` (cross-check with the cppreference pages in the C++ collection, S008).

## Notable quotes (≤ 2, attributed, with page/section)
- Stable sorts "sort equal elements in the same order that they appear in the input." — Sorting algorithm, § Stability.
- Lomuto "degrades to O(n²) runtime when all elements are equal." — Quicksort, § Repeated elements.

## Conflicts with other sources
- **S004 (CTCI Big O) says quicksort's best case is O(N) when all elements are equal (and notes this depends on the implementation).** This source shows that holds only for a three-way partition; with Lomuto, all-equal input is the *worst* case O(N²), and with Hoare it is O(N log N). Resolved: teach the implementation dependence explicitly.
- **S021 says quicksort uses O(log n) memory.** This source: only when recursing on the smaller side first; naive worst case O(n). S021's own note already flags this.

## Usefulness for teaching
Second source for subtopic 9 (Sorting & searching) and the resolution of the quicksort conflict. Exercises: implement counting sort stably; implement heapsort with bottom-up heapify; show Lomuto's O(n²) on all-equal input with a comparison counter. Difficulty 2.
