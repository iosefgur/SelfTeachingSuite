---
id: S006
title: "std::memory_order; Multi-threaded executions and data races (cppreference.com)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/atomic/memory_order ; https://en.cppreference.com/w/cpp/language/multithread"
published: "living wiki"
accessed: 2026-12-04
reliability: A
license: "CC-BY-SA 3.0 / GFDL (see S001 note)."
subtopics: ["D03 Data races vs race conditions", "D09 Thread-safe data structures (container guarantees)", "D11 Memory model: happens-before, sequenced-before, synchronizes-with, volatile", "D12 Atomics and memory order", "D13 Progress guarantees"]
---
## Overview
The two cppreference pages that state the C++ memory model in readable form: what a data race
is, the formal relations (sequenced-before ... strongly happens-before), the six memory orders
with litmus examples, the status of `consume`, forward-progress classes, and `volatile`.

## Key concepts
- **Data race** (multithread page): two *conflicting* evaluations (one writes a memory location, the other
  reads or writes it) form a data race unless both are atomic, they are on the same thread/signal handler, or
  one happens-before the other. **A data race is undefined behaviour.** Mutex unlock synchronizes-with the
  next lock of the same mutex, so mutexes prevent races.
- **Container guarantee**: all standard containers except `vector<bool>` allow concurrent modification of
  *different* elements without a race; the same element concurrently is a race; `vector<bool>` elements share bits.
- **Forward progress** (multithread page): obstruction-free and lock-free definitions for lock-free atomics;
  concurrent, parallel and weakly parallel forward progress (parallel algorithms use weakly parallel);
  trivial infinite loops (`for(;;);`) are well defined since P2809 (DR to C++11) - implementations may assume
  other loops eventually do I/O, volatile access, atomic/sync ops, or terminate.
- **Memory orders**: since C++20 `memory_order` is a scoped enum (`memory_order::relaxed` etc.) with the old
  names kept as constants. relaxed = atomicity + modification-order consistency only; acquire (loads),
  release (stores), acq_rel (RMW), seq_cst = acquire/release + a single total order of all seq_cst operations.
- **Formal relations**: sequenced-before (within a thread); modification order (one total order per atomic
  object, with four coherence rules); release sequence (since C++20 only later RMWs extend it); synchronizes-with
  (release store read by acquire load); inter-thread happens-before; happens-before; simply happens-before
  (C++20-C++26); strongly happens-before (C++20 redefinition); visible side effect.
- **consume**: "temporarily discouraged" since C++17; no production compiler tracks dependencies, so consume is
  lifted to acquire; **deprecated in C++26** ("same effect as release-acquire").
- **seq_cst after C++20** (P0668, not cited by number on the page): the single total order S "might not be
  consistent with happens-before", allowing cheaper code on some CPUs; mixing seq_cst with weaker orders can
  give surprising results.
- **Hardware note**: on x86/SPARC-TSO, release-acquire needs no extra instructions (only compiler ordering);
  ARM/POWER need special loads or fences. seq_cst typically needs a full fence on multicore.
- **volatile**: volatile accesses are not atomic, do not synchronize and do not order other accesses -
  **except** that MSVC by default gives volatile reads acquire and writes release semantics; `/volatile:iso`
  restores standard behaviour and is the default on ARM.

## Definitions
| Term | Definition |
|---|---|
| conflicting evaluations | Two accesses to the same memory location, at least one a modification |
| synchronizes-with | A release operation whose value is read by an acquire operation in another thread |
| happens-before | Sequenced-before or inter-thread happens-before (transitively) |
| release sequence | The release store plus following RMWs on the same atomic |

## Worked examples
- Relaxed litmus: T1 `r1=y.load; x.store(r1)`, T2 `r2=x.load; y.store(42)` - `r1==r2==42` allowed.
  Out-of-thin-air values forbidden since C++14.
- Relaxed counter: 10 threads x 1000 `fetch_add(1, relaxed)` -> 10000 (relaxed is fine for counters).
- Release/acquire message passing with `atomic<string*> ptr` and plain `int data`: assertions never fire.
- Three-thread release sequence through a relaxed CAS (`flag` 1 -> 2) still publishes `data`.
- Consume: `*p2 == "Hello"` guaranteed, `data == 42` not (no dependency).
- seq_cst four-thread IRIW-style example (write_x, write_y, read_x_then_y, read_y_then_x): `z != 0` guaranteed
  only with seq_cst.
- `int cnt; cnt++` from three threads = UB; `atomic<int>` = OK. `vector<int>` elements 0 and 1 from two
  threads = OK; same index = UB.

## Common misconceptions / pitfalls
- A data race "just gives a stale value" - it is UB.
- "Happens-before means earlier in time" (see S015).
- Relaxed ordering is safe for flags that publish data - it publishes nothing.
- `volatile` makes code thread-safe - only the non-standard MSVC default gives it acquire/release; portable code must not rely on it.
- Using `memory_order_consume` for speed - compilers promote it to acquire; deprecated in C++26.

## Notable quotes (≤ 2, attributed, with page/section)
- "Note that currently (2/2015) no known production compilers track dependency chains: consume operations are lifted to acquire operations." (memory_order, Release-Consume ordering)

## Conflicts with other sources
- S028 (SELA Part 3 p. 37) says seq_cst "does not allow any instruction reordering on each core"; this source
  defines seq_cst as acquire/release plus a single total order (non-seq_cst accesses may still move). Teach this source.
- S028 (p. 38, 43) lists consume as a normal option; this source says discouraged (C++17) and deprecated (C++26);
  S011 (working draft) moves `consume` to Annex D.

## Usefulness for teaching
Primary for D11-D12 ("which outputs are possible?" litmus questions come straight from here). Advanced;
pair with S015 (Preshing) for intuition.
