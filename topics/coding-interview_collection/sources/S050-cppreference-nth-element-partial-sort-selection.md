---
id: S050
title: "cppreference — std::nth_element; std::partial_sort; Wikipedia — Selection algorithm (top-K / K-th element)"
authors: "cppreference.com contributors; Wikipedia contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/nth_element ; https://en.cppreference.com/w/cpp/algorithm/partial_sort ; https://en.wikipedia.org/wiki/Selection_algorithm"
published: "unknown (living pages)"
accessed: 2026-12-08
reliability: A
subtopics: ["Trees, heaps, tries & graphs", "Sorting & searching", "Arrays & strings & hash tables", "Decision principle 1: heap for top/min/max/closest K"]
---
## Overview
Two cppreference algorithm pages plus the Wikipedia survey of selection algorithms. Together they give the options for "K-th element" and "top K" problems: sort, quickselect (`nth_element`), bounded heap (`partial_sort`, `priority_queue`). Complements S018 (priority_queue page) and S021/S037 (sorting). Pages were read through a summarising fetch tool, not in full; the Wikipedia text was read via summary only.

## Key concepts
- **`std::nth_element(first, nth, last[, comp])`** — rearranges so the element at `nth` is the one a full sort would put there; everything before it is not greater, everything after it is not smaller, with no order inside either side. Expected O(N) comparisons. Needs random-access iterators. (cppreference nth_element)
- **`std::partial_sort(first, middle, last[, comp])`** — puts the smallest `middle-first` elements in sorted order at the front; the rest is unspecified. About N·log(M) comparisons for M = middle-first. cppreference describes the usual implementation as a heap of the M smallest, then `sort_heap`. (cppreference partial_sort)
- **Top-K with a comparator** — for the K largest, pass `std::greater{}` (the page shows `nth_element(..., begin()+1, end(), greater{})` placing the 2nd largest at index 1).
- **Heap of size K** — keep K items; compare each new item with the heap top and replace the top if the new one is better. Time O(n log k), memory O(k), works on streams. For "K largest" the heap is a *min*-heap (its top is the weakest of the current winners). (Wikipedia Selection algorithm; heap orientation is ours.)
- **Comparison of options** (Wikipedia): sort then index = Θ(n log n), simplest, reusable for other K; quickselect = expected O(n), worst case O(n²) with bad pivots; heap select = O(n + k log n) or O(n log k) with a size-k heap, best for small k or limited memory; median of medians = guaranteed O(n) but slow constants; introselect = quickselect with a fallback.
- **std::priority_queue** — see S018: max-heap by default; use `greater<>` for a min-heap.

## Definitions
| Term | Definition |
|---|---|
| Selection | Finding the k-th smallest (or the k smallest) without necessarily sorting everything |
| Quickselect | Partition around a pivot and recurse into one side only |
| Bounded heap | A heap capped at K elements used to track the K best seen so far |

## Worked examples
- Median in place (cppreference): `auto m = v.begin()+v.size()/2; std::nth_element(v.begin(), m, v.end());` then `*m` is the median.
- 3 largest of an array (ours): min-heap of size 3; for each x push x; if size > 3 pop. Final heap holds the answer; O(n log 3) = O(n).
- Choosing the tool (ours, from the comparison above): one-off K-th value, memory fine → `nth_element`; stream or K small → size-K heap; K close to n → sort.

## Common misconceptions / pitfalls
- `nth_element` does **not** sort either side, and mutates the input; the first K elements after the call are the K best only as a set.
- Wrong heap orientation: for K largest use a min-heap, not a max-heap of everything (that is O(n log n) and O(n) memory).
- `nth_element` is average O(N); the standard does not promise a worst-case linear bound on the cppreference page read.
- In `priority_queue` the comparator is "less means output later" (S018), so `greater` gives a min-heap; custom struct comparators are a frequent bug source.
- Heap is not needed when the data is already sorted (see S051 and `[S059]` problem 658).

## Notable quotes (≤ 2, attributed, with page/section)
- none (paraphrased).

## Conflicts with other sources
None found. S021 (CTCI) mentions selection ranks; this source adds the C++ library calls.

## Usefulness for teaching
Best for principle 1. Difficulty 2–3. Gap: the page on `std::make_heap`/`push_heap` (manual heap) was not fetched.
