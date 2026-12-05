---
id: S023
title: "Modernes C++ - A Lock-Free Stack: A Simplified Implementation; A Lock-Free Stack: A Complete Implementation"
authors: "Rainer Grimm"
type: web
location: "https://www.modernescpp.com/index.php/a-lock-free-stack-a-simplified-implementation/ ; https://www.modernescpp.com/?p=10619"
published: "2025-02-03; 2025-02-10"
accessed: 2026-12-04
reliability: B
license: "Personal blog (all rights reserved, assumed); summarize, no code copying."
subtopics: ["D09 Thread-safe data structures: interface races, design considerations", "D13 Lock-free stack, memory reclamation problem"]
---
## Overview
Recent blog series building a lock-free stack step by step toward C++26 hazard pointers/RCU.
Useful for the interface-design argument (combine top and pop) and for showing why naive
lock-free code leaks or crashes.

## Key concepts
- **Design considerations for concurrent data structures** (simplified post): locking strategy, interface
  granularity, usage patterns, contention, scalability, invariants, exception handling.
- **Push** with a CAS loop: create node, link to current head, `compare_exchange_strong` head to the new node,
  retry if another thread changed head - "a kind of atomic transaction" (snapshot, try to publish, retry).
- **Interface race / topAndPop** (complete post): reading the top and removing it are combined into one member
  function so callers cannot interleave a separate top and pop; on an empty stack the sample throws
  `std::out_of_range` (alternatives: sentinel or `std::optional`). Copying the value out can throw and lose the element.
- **Default seq_cst** for simplicity; weaker orders as later optimization - little gain on x86, more on ARMv8,
  PowerPC, Itanium, Alpha.
- **Memory leak**: the "complete" version leaks popped nodes on purpose, because another thread may still be
  reading a node; deleting immediately is unsafe. Reclamation (hazard pointers, RCU, atomic smart pointers) is
  deferred to later posts in the series.
- Test driver used `std::async` with the default policy; the author recommends `std::launch::async` for real concurrency.

## Definitions
| Term | Definition |
|---|---|
| interface race | Race created by an API that splits one logical operation into several calls (e.g. `empty`/`top`/`pop`) |

## Worked examples
- Simplified stack with only `push`; complete stack with `push` and `topAndPop`.

## Common misconceptions / pitfalls
- Making each member function thread-safe makes the class safe to use - not if callers must combine calls.
- Deleting a popped node right away in a lock-free stack - use-after-free for concurrent readers (and ABA, S017).

## Notable quotes (≤ 2, attributed, with page/section)
- None recorded.

## Conflicts with other sources
- None. The memory-reclamation problem matches S017 and S020.

## Usefulness for teaching
D09 (interface race argument) and D13 (CAS-loop stack, reclamation problem). The interface-race material is
otherwise thin in open sources (see index Gaps).
