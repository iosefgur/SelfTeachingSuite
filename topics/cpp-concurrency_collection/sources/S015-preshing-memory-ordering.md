---
id: S015
title: "Preshing on Programming - Memory Reordering Caught in the Act; Weak vs. Strong Memory Models; Acquire and Release Semantics; The Happens-Before Relation; The Synchronizes-With Relation"
authors: "Jeff Preshing"
type: web
location: "https://preshing.com/20120515/memory-reordering-caught-in-the-act/ ; https://preshing.com/20120930/weak-vs-strong-memory-models/ ; https://preshing.com/20120913/acquire-and-release-semantics/ ; https://preshing.com/20130702/the-happens-before-relation/ ; https://preshing.com/20130823/the-synchronizes-with-relation/"
published: "2012-05-15; 2012-09-30; 2012-09-13; 2013-07-02; 2013-08-23"
accessed: 2026-12-04
reliability: B
license: "Personal blog, all rights reserved (assumed); summarize, no code copying."
subtopics: ["D01 Hardware basics (store buffers, reordering)", "D11 Memory model: happens-before, synchronizes-with", "D12 Acquire/release, fences, x86 vs ARM"]
---
## Overview
A widely cited series by a game-engine developer explaining memory ordering with experiments and
diagrams. Clearest intuition for D11-D12; pre-dates C++20 wording changes, so use S006/S011 for
exact definitions.

## Key concepts
- **Reordering caught in the act** (2012-05-15): two threads each store 1 to their own variable and then load
  the other's (`X=1; r1=Y` / `Y=1; r2=X`); on x86 the outcome `r1 == 0 && r2 == 0` was observed (about once per
  6,600 iterations on a Xeon W3520). Cause: x86 lets a store be delayed past a later load to a different address
  (StoreLoad reordering). Fixes: a StoreLoad barrier (`mfence`, or any locked instruction such as `xchg`), or
  pinning both threads to one core. In C++ terms this is the case only `seq_cst` prevents.
- **Weak vs strong models** (2012-09-30): really weak (DEC Alpha) - any reordering; weak with data-dependency
  ordering (ARM, PowerPC, Itanium); usually strong (x86/64, SPARC TSO) - every load is acquire and every store
  release, only StoreLoad reordering remains; sequentially consistent - rare in hardware, offered in software by
  C++11 `seq_cst`. C++11 atomics expose a weak *software* model, so even on x86 you must state the ordering
  because it also constrains the compiler.
- **Acquire and release** (2012-09-13): acquire applies to reads (plain or RMW) and prevents reordering with
  any later read/write in program order; release applies to writes and prevents reordering with any earlier
  read/write. Think of one-way barriers. Neither needs the costly StoreLoad barrier. C++11 form: relaxed flag +
  `atomic_thread_fence(release)` / `atomic_thread_fence(acquire)`, or acquire/release on the operation itself
  (preferred style). Code generation: PowerPC `lwsync`, ARM `dmb`, x86 only a compiler barrier.
- **Happens-before** (2013-07-02): a formal relation, not wall-clock order. A can happen-before B and yet B's
  effect be visible first (compiler reordered `A = B + 1; B = 1;` at -O2 - allowed because nobody can tell);
  conversely, a plain-`int` flag seen as set does **not** create happens-before, so the reader may still see
  stale payload.
- **Synchronizes-with** (2013-08-23): needs a *guard* variable and a *payload*; write-release of the guard
  synchronizes-with a read-acquire that **actually reads** that value - a run-time relationship, not a source
  relationship. Unlocking a mutex synchronizes-with the next lock of it; fences can also synchronize.

## Definitions
| Term | Definition |
|---|---|
| StoreLoad reordering | A later load completes before an earlier store becomes visible |
| guard variable / payload | The atomic flag that publishes data / the data it publishes |
| strongly ordered (x86) | Hardware where only StoreLoad reordering is visible |

## Worked examples
- The X/Y store-load experiment (good "which outputs are possible?" question: `r1=0,r2=0` is possible with
  relaxed or acquire/release, impossible with seq_cst).
- Message passing: fill payload, write-release `ready`; reader read-acquire `ready`, then read payload.

## Common misconceptions / pitfalls
- "x86 never reorders" - StoreLoad does.
- "happens-before = happened earlier".
- "If my code works on x86 it is correct" - weaker CPUs (ARM) and the compiler can reorder more.

## Notable quotes (≤ 2, attributed, with page/section)
- "StoreLoad reordering, however, still remains possible." (Weak vs. Strong Memory Models, x86 section)

## Conflicts with other sources
- None of substance. Posts use C++11 terms; C++20 refined seq_cst and release sequences (S006).

## Usefulness for teaching
Best intuition source for D11-D12 and the hardware part of D01; litmus-test questions.
