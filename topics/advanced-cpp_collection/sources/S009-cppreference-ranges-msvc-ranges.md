---
id: S009
title: "cppreference: Ranges library (views, range adaptors); Microsoft Learn: Range adaptors and views (MSVC)"
authors: "cppreference.com contributors; Microsoft"
type: docs
location: "https://en.cppreference.com/w/cpp/ranges ; https://en.cppreference.com/w/cpp/ranges/view ; https://learn.microsoft.com/en-us/cpp/standard-library/ranges?view=msvc-170"
published: "living documents"
accessed: 2026-12-06
reliability: A
subtopics: ["D07 Ranges and views"]
---
## Overview
Two reference-level descriptions of the C++20 Ranges library. cppreference is complete and lists adapters by standard version; the Microsoft Learn page is a short tutorial-style introduction showing the pipe syntax in MSVC.

## Key concepts
- **Range** - anything with begin and end (concept std::ranges::range); algorithms in std::ranges take a whole range and support projections and return richer results than the iterator-pair algorithms.
- **View** - a lightweight, cheaply copyable and movable range (O(1) construct, copy, move, begin/end in the formal definition); it does not own elements and evaluates lazily when iterated. (Microsoft Learn; ranges/view)
- **Range adaptors and pipelines** - views::filter, transform, take, drop, take_while, reverse, join, split, keys/values, iota; composed with | read left to right and avoid intermediate containers. Adapter objects can be stored and reused. (ranges, Microsoft Learn)
- **Laziness and cost** - elements are computed on iteration, possibly more than once if the pipeline is traversed twice; filter caches begin(), so a filtered view is not const-iterable in general.
- **Dangling** - ranges algorithms returning iterators into a temporary range return std::ranges::dangling to block use-after-free.
- **Materialising** - std::ranges::to (C++23) collects a view into a container; in C++20 you copy via algorithm or iterator constructor.
- **Version map** - C++20 gives the core adapters; C++23 adds to, zip, enumerate, join_with, chunk, slide, etc. MSVC /std:c++20 implements only the C++20 set plus some later additions (check the compiler version).

## Definitions
| Term | Definition |
|---|---|
| Range adaptor | Callable object that turns a range into a view (views::name) |
| Projection | Function applied to elements before comparison or predicate in a ranges algorithm |
| Borrowed range | Range whose iterators remain valid after the range object is destroyed |

## Worked examples (paraphrased)
- Squares of the multiples of three in a vector, as a filter then transform pipeline, with no temporary vector.
- Sort by member using a projection instead of a comparator lambda.
- A view over a temporary container and why it dangles.

## Common misconceptions / pitfalls
- Treating views as containers (they do not own data or cache results, except where documented).
- Modifying the underlying container while a view exists.
- Assuming a view can be iterated concurrently from several threads.
- Expecting zero cost: lambdas in a long pipeline can inflate compile time and error messages.

## Notable quotes
- none.

## Conflicts with other sources
none.

## Usefulness for teaching
D07. Thin coverage in the library: only reference material; a worked tutorial or talk would improve it (see Gaps in index.md). C++20 vs C++23 availability matters for the MSVC /std:c++20 target.
