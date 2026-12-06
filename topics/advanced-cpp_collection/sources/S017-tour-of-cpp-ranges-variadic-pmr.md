---
id: S017
title: "A Tour of C++, 3rd ed. (ranges ch. 14, variadic templates/folds 8.4, allocators 12.7)"
authors: "Bjarne Stroustrup"
type: book
location: "library/Bjarne Stroustrup/A Tour of C++-Addison-Wesley Professional 3d edition.pdf; PDF pp. 127-129 (8.4), 180-181 (12.7), 198-204 (ch. 14); printed page = PDF page - 13"
published: "2022"
accessed: 2026-12-06
reliability: A
subtopics: ["D04 Variadic, fold, CTAD","D07 Ranges and views","D11 Allocators, PMR"]
---
## Overview
Short, authoritative overview by the language's creator. Three excerpts matter here: variadic templates and fold expressions, the pmr pool-resource motivation, and the Ranges chapter (views, generators/factories, pipelines). Concise, little exercise material.

## Key concepts
- **Range** - a sequence defined by begin/end, begin/count, or begin/predicate (the last allows infinite and on-the-fly ranges). Constrained `ranges::` algorithms take a whole range, which removes mismatched-iterator errors. (PDF 198-199)
- **View** - a lightweight way of looking at a range; `filter_view`, `take_view`, `transform_view`, `drop_view` etc. are lazy: elements are produced as the loop reads them. (PDF 199-200)
- **Range factories** - `iota_view`, `single_view`, `empty_view`, `istream_view` generate sequences; iota with one argument is infinite, so pair it with `take`. (PDF 201)
- **Pipelines** - `r | views::filter(p) | views::take(3)` reads left to right and is the readable form of nested view constructors. The author warns that the implementation is template-heavy, so measure performance; a hand-written loop is the fallback. (PDF 202)
- **Variadic template, head/tail recursion** - split first argument from the rest and recurse; the empty-pack base case can be replaced by `if constexpr(sizeof...(tail) > 0)`. Weaknesses listed: tricky recursion, ad hoc type checking, compile-time cost. (PDF 127-128)
- **Fold expressions** - `(v + ... + 0)` is a right fold, `(0 + ... + v)` a left fold; a fold need not be numeric, e.g. `(std::cout << ... << args)`. Variadic forwarding with `std::forward<Args>(args)...` passes constructor arguments unchanged. (PDF 128-129)
- **Pool allocation via pmr** - a long-running event queue of `shared_ptr<Event>` fragmented memory (over 6 GB after 100,000 events); passing a `pmr::synchronized_pool_resource` to the containers and using `allocate_shared` with a polymorphic_allocator brought it under 3 MB. Other resources: unsynchronized pool, monotonic (single-threaded, frees only at destruction). A custom resource derives from `memory_resource` and defines allocate/deallocate/is_equal. (PDF 180-181)

## Definitions
| Term | Definition |
|---|---|
| view | non-owning, cheap-to-copy lazy range adaptor |
| range factory | view that generates elements (iota, istream_view) |
| parameter pack | `T...` / `args...` sequence of template or function parameters |
| left/right fold | reduction starting from the left or right operand of the pack |
| memory_resource | abstract base for pmr allocators |

## Worked examples
1. Odd numbers, first three, via pipeline: input 1..8 gives 1 3 5 (filter then take).
2. `sum(T... v)` with `(v + ... + 0)`; `sum('a', 2.4, x)` shows narrowing surprises with mixed types.
3. Event-queue fragmentation fixed with one pool resource shared by list and vectors (real-world case study).

## Common misconceptions / pitfalls
- Views are not containers: nothing is computed until iteration.
- Naive pipelines can be slower than a loop; measure.
- Mixed-type `sum` silently truncates (2.4 -> 2).
- pool/monotonic resources are not thread safe except `synchronized_pool_resource`.
- Note: the book text names the resources loosely (e.g. "monotonic_polymorphic_resource"); the standard names are `pmr::monotonic_buffer_resource` and `pmr::unsynchronized_pool_resource` (see S012, S024).

## Notable quotes
None used.

## Conflicts with other sources
Resource names in 12.7 differ from the standard names in S012; use S012 names.

## Usefulness for teaching
D07 (pipeline intro), D04 (folds, forwarding), D11 (motivation case). Intermediate level. Does not cover view pitfalls (see S018) or propagation details (see S024).
