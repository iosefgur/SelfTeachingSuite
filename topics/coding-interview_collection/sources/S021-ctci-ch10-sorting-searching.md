---
id: S021
title: "Cracking the Coding Interview, 6th ed. — Chapter 10: Sorting and Searching"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 10"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Sorting & searching", "Big O / complexity", "Bit manipulation", "Trees, heaps, tries & graphs", "Arrays & strings & hash tables", "System design & scalability"]
---
## Overview
Short concept section reviewing five sorting algorithms (bubble, selection, merge, quick, radix) with complexities, binary search (iterative and recursive) with a warning about off-by-one errors, and the advice to "think beyond binary search". Then 11 problems that are mostly tweaks of the standard algorithms: merging in place, grouping, modified binary searches, external sorting, bit vectors under tight memory, a sorted matrix, rank in a stream, and a peaks/valleys rearrangement. Extract lines ~7276–7640 (concepts), 22247–23371 (solutions).

## Key concepts
- **Scan the algorithm list against the data** — many questions become easy once you notice a property; e.g. sorting people by age: ages lie in a small range, so a bucket/counting sort with one bucket per year gives O(n). (Ch. 10 intro)
- **Bubble sort** — repeatedly swap adjacent out-of-order pairs; O(n²) time, O(1) space.
- **Selection sort** — repeatedly find the minimum of the unsorted part and swap it to the front; O(n²), O(1).
- **Merge sort** — split in halves, sort each recursively, merge with a helper array; O(n log n) always; O(n) extra space. Detail worth teaching: after the merge loop only the leftover *left* half needs copying back — the leftover right half is already in place.
- **Quick sort** — choose a pivot, partition into < pivot and > pivot by swapping from both ends, recurse; O(n log n) average, O(n²) worst (bad pivots), O(log n) stack space.
- **Radix sort** — sort integers digit by digit; O(k·n) for k digit passes; escapes the O(n log n) lower bound because it is not comparison-based.
- **Binary search** — compare with the midpoint, discard half, repeat until found or the range is empty; simple idea, error-prone boundaries (`low <= high`, `mid ± 1`).
- **Search beyond binary search** — a BST or a hash table may be the right search structure.

## Definitions
| Term | Definition |
|---|---|
| Comparison sort | Sort that only compares pairs; lower bound Ω(n log n) on average. |
| Stable sort | Keeps equal elements in their original order (not discussed explicitly in the book; see pitfalls). |
| Bucket / counting sort | Distribute items into buckets by key range, then concatenate. |
| External sort | Sort memory-sized chunks to disk, then k-way merge them. |
| Bit vector | Array of words used as a compact array of booleans, one bit per possible value. |
| Rank (10.10) | Number of tracked values ≤ x, excluding x itself. |
| Exponential (galloping) search | Probe indices 1, 2, 4, 8… to find a bound, then binary search. |

## Worked examples
1. **10.1 Sorted merge into A's buffer** — fill from the *back*: compare the last real elements of A and B, write the larger at the end of the buffer, move left. No shifting, O(A+B). Leftover A elements are already in place.
2. **10.3 Rotated sorted array** — in any split, at least one half is in normal order; check whether x lies within that ordered half's range to decide where to recurse. O(log n) with distinct values; with many duplicates (e.g. left == mid) you may need to search both halves → O(n).
3. **10.4 Sorted list with no size** — double an index until you pass the end (sentinel −1) or exceed x, then binary search, treating −1 as "too large". O(log n) overall.
4. **10.7 Missing int among 4 billion with 1 GB** — 2³² bits = 512 MB, so a bit vector over all values fits; set bits, then find a zero. With 10 MB: first pass counts values per block (array of block counters), find a block with fewer than block-size entries, second pass builds a bit vector for just that block. Choose block size so both passes fit (the book derives a range of about 2¹⁰…2²⁶).
5. **10.9 Row- and column-sorted matrix** — naive: binary search each row, O(M log N). Better (common in practice; our note): start at the top-right corner and move left if the element is too big, down if too small, O(M+N). The book's second solution binary-searches the diagonal and recurses into the two remaining quadrants.
6. **10.10 Rank from stream** — a BST where each node stores the size of its left subtree; insert O(log n) on a balanced tree; rank walks down, adding left-size+1 whenever it moves right. C++ note (ours): `std::multiset` cannot give rank in O(log n); GNU `__gnu_pbds` order-statistics trees or a Fenwick tree over a bounded value range can.
7. **10.11 Peaks and valleys** — sort then swap adjacent pairs (O(n log n)); or one O(n) pass that, for every other index, swaps the largest of the three neighbours into the peak position.

## Problem catalogue
| # | Short name | Technique(s) | Best time / space | Difficulty (1–3) |
|---|---|---|---|---|
| 10.1 | Merge B into A's tail buffer | Merge from the back | O(A+B) / O(1) | 1 |
| 10.2 | Group anagrams | Sort with "sorted-letters" key, or hash map key → list (bucket idea) | O(n·s log s) / O(n·s) | 1 |
| 10.3 | Search rotated array | Modified binary search | O(log n) distinct; O(n) with many dups / O(1) | 2 |
| 10.4 | Search list without size | Exponential search + binary search | O(log n) / O(1) | 2 |
| 10.5 | Sparse string search | Binary search, move mid to nearest non-empty | O(log n) typical, O(n) worst / O(1) | 2 |
| 10.6 | Sort a 20 GB file | External merge sort | O(n log n) / memory-sized chunks | 1 |
| 10.7 | Missing int, 4 B values | Bit vector; two-pass block counting | O(n) / 512 MB or ≤10 MB | 3 |
| 10.8 | Duplicates in 1..32000 with 4 KB | Bit vector (32 000 bits < 32 768) | O(n) / 4 KB | 1 |
| 10.9 | Sorted-matrix search | Staircase walk; diagonal binary search + quadrant recursion | O(M+N) / O(1) | 2 |
| 10.10 | Rank from stream | Augmented BST (left-subtree sizes) | O(log n) per op balanced / O(n) | 3 |
| 10.11 | Peaks and valleys | Sort + swap pairs; greedy local max of three | O(n) / O(1) | 2 |

## Common misconceptions / pitfalls
- `mid = (low + high) / 2` can overflow `int` for huge arrays; prefer `low + (high - low) / 2` or `std::midpoint` (C++20) — the book uses the naive form (our note).
- Thinking quick sort is always O(n log n); worst case is O(n²) and its memory is the recursion stack.
- Assuming modified binary searches stay O(log n) with duplicates (10.3, 10.5 degrade to O(n)).
- "Searching for the empty string" in 10.5 must be defined with the interviewer.
- Not using the size hint: "20 GB" or "4 KB" signals external sorting / bit vectors.
- Stability is never discussed; in C++ `std::sort` is not stable, `std::stable_sort` is (our note, corroborate with cppreference).

## Notable quotes (≤ 2, attributed, with page/section)
- "Think beyond binary search!" — McDowell, Ch. 10, "Searching Algorithms".

## Conflicts with other sources
None found. The book states quick sort uses O(log n) memory; that holds only with recursion on the smaller side or good pivots — worst-case stack depth is O(n) for naive implementations (our note).

## Usefulness for teaching
Core source for subtopic 9 (Sorting & searching) with C++ mapping (ours): `std::sort` (introsort, O(n log n) worst case), `std::stable_sort`, `std::partial_sort`, `std::nth_element` (selection, average O(n) — see 17.14 in S026), `std::lower_bound`/`upper_bound`/`equal_range`/`binary_search` on sorted ranges, `std::merge`/`std::inplace_merge`, `std::partition`, `std::vector<bool>` or `std::bitset<N>` for bit vectors, `std::priority_queue` for k-way merge in external sort. Good exercise set: 10.1, 10.3, 10.4, 10.9, 10.11 in C++20. **Gap:** heap sort, insertion sort, counting sort, and stability are not covered; lower-bound proof not given.
