---
id: S029
title: "Multithreading Programming with C/C++ - Part 4 (course slides)"
authors: "unknown (SELA course material; author not named in the extracted text)"
type: book
location: "library/Multithreading Programming in C/Multithreading Programming in C Part 4.pdf - PDF pages 2-68"
published: "unknown"
accessed: 2026-12-04
reliability: B
license: "Copyrighted, all rights reserved (per course proposal). SECONDARY source: coverage check only; cite PDF pages; never copy slide text or code; quotes ≤ 2 sentences."
subtopics: ["D01 To thread or not", "D04 Lock hierarchies", "D09 Read-mostly structures", "D10 Thread pool (mention)", "D13 Lock-free, ABA, hazard pointers, wait-free", "D14 Debugging", "D15 Best practices"]
---
## Overview
Slide deck (68 PDF pages): refactoring single-threaded code to multithreaded, lock-free data
structures, ABA, debugging and best practices. Coverage check and source of design-exercise ideas.

## Key concepts (topic map with PDF pages)
- pp. 2-19 from single- to multithreaded: assess, design the concurrency model (matrix multiply, sorting, message
  queue), thread pool suggested for message processing (p. 14), refactor, test, review, refine.
- pp. 20-29 lock-free programming: price of atomicity (p. 21), advantages - interrupt handlers, scalability, no
  priority inversion (p. 24), CAS and FAA (p. 26), lock-free vs wait-free definitions (p. 29: lock-free = at least
  one thread progresses; wait-free = every thread progresses, in a finite number of steps).
- pp. 30-37 lock-free stack push/pop and the retry-loop pattern (may starve; wait-free removes retry loops).
- pp. 38-42 read-mostly map with "duplicate and swap": memory leak if the old map is never freed; deleting it while
  readers still use it is unsafe.
- pp. 43-44 hazard pointers (concept). pp. 45-48 wait-free structures (implies lock-free; often limited thread count).
- pp. 51-57 the ABA problem (pointer reuse makes CAS succeed wrongly; mutex-based fix).
- pp. 58-60 to thread or not to thread. pp. 61-63 debugging: per-thread call stacks in Visual Studio, asserting
  invariants on entering critical sections, sleeps to reproduce races, logging.
- pp. 64-68 best practices: don't multithread without need; short lock holding; document a lock order; don't go
  lock-free unless needed; avoid external calls under a lock; consolidate shared data; lock levels (hold level N ->
  acquire only lower levels; same-level locks acquired together in a global order).

## Definitions
- None beyond the open sources.

## Worked examples
- (Not reproduced - copyrighted.) Lock-free stack, ABA pop sequence, read-map duplicate-and-swap.

## Common misconceptions / pitfalls
- See conflicts.

## Notable quotes (≤ 2, attributed, with page/section)
- None.

## Conflicts with other sources
- p. 21: atomic operations described as flushing caches and locking the memory bus; S017 (3.1.3) explains the cost
  as acquiring exclusive ownership of cache lines (pipeline stalls). Teach S017's model.
- p. 60: "Thread creation is very cheap" - S010 CP.41 and S025 stress that creation cost is significant enough to
  use pools. Context-dependent; teach "not free, amortize with pools".
- p. 65 ("Locks are expensive, but rarely the bottleneck") vs S017 Table 3.1 contention costs - not a contradiction,
  a heuristic; do not test.

## Usefulness for teaching
Coverage check for D04 (lock levels), D09 (read-mostly), D13 (stack/ABA/hazard pointers), D14 (debugging),
D15 (best practices). The refactoring steps (pp. 2-19) can inspire the D15 capstone narrative.
