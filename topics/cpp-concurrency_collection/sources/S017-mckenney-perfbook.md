---
id: S017
title: "Is Parallel Programming Hard, And, If So, What Can You Do About It? (release v2026.06.21a, single-column PDF)"
authors: "Paul E. McKenney (editor)"
type: book
location: "https://mirrors.edge.kernel.org/pub/linux/kernel/people/paulmck/perfbook/perfbook.html -> perfbook-1c.2026.06.21a.pdf. Sections read: 3.1.3, 3.2.2 (Table 3.1), 3.2.3; 6.3 (Code vs Data Locking, design criteria); 7.1.1 (Deadlock, locking hierarchies, conditional locking); 9.3 Hazard Pointers; 9.5 RCU intro; 10.2 (hash table); 11.6 (Probability and Heisenbugs); 14.2 Non-Blocking Synchronization (incl. ABA discussion); Glossary (Amdahl's Law). Page numbers below are printed book pages."
published: "2026-06-21 (v2026.06.21a); second edition was v2021.03.21a"
accessed: 2026-12-04
reliability: A
license: "Creative Commons Attribution-Share Alike 3.0 United States (stated on the book page)."
subtopics: ["D01 Hardware basics: caches, atomic cost, false sharing", "D04 Deadlock and lock hierarchies", "D09 Code vs data locking (fine-grained)", "D13 Hazard pointers, RCU, ABA, progress guarantees", "D14 Performance (Amdahl, contention), testing heisenbugs"]
---
## Overview
Free, actively maintained book by the Linux-kernel RCU maintainer. C-centric (Linux kernel /
pthreads code) but the concepts are language-neutral; used here for hardware costs, lock design,
deferred reclamation and validation. Only relevant sections were read.

## Key concepts
- **Atomic operations vs the pipeline** (3.1.3, p. 31): CPUs make an atomic op look indivisible by getting
  exclusive ownership of the cache lines involved before proceeding, which may stall/flush the pipeline;
  non-atomic stores can go to the store buffer without waiting.
- **Operation costs** (3.2.2, Table 3.1, p. 41; 8-socket Xeon Platinum 8176, 0.5 ns clock): same-CPU CAS ~7 ns,
  lock ~15 ns; off-core CAS ~100 ns; off-socket CAS ~443 ns; cross-interconnect CAS ~945 ns - communication,
  not computation, dominates.
- **Hardware optimizations and their dark side** (3.2.3): large cache lines -> **false sharing** (different
  variables in one line updated by different CPUs -> high miss rate; fix with alignment directives); store
  buffers -> memory misordering (ch. 15).
- **Design criteria** (6.2, p. ~135): the less time in exclusive-lock critical sections, the greater the possible
  speedup - a consequence of Amdahl's Law; a program will not scale to 10 CPUs unless it spends much less than
  1/10 of its time in the most restrictive critical section. Glossary: Amdahl's Law = with a sequential and a
  concurrent portion, performance and scalability are limited by the sequential portion.
- **Code locking vs data locking** (6.3.2-6.3.3, pp. 138-141): code locking = global locks (easy to retrofit,
  contention); data locking = a lock per partition, e.g. per hash bucket, so critical sections on different parts
  run in parallel ("partitions spacetime"); costs some complexity.
- **Deadlock** (7.1.1, p. 169): each thread of a group holds at least one lock while waiting for a lock held by
  a member of the group; possible with one thread re-acquiring a non-recursive lock it holds. A deadlock always
  contains a cycle in the thread/lock graph. Avoidance strategies: locking hierarchies (order locks, never acquire
  out of order; for many same-type locks use address order), local/layered hierarchies, conditional locking with
  trylock (back off and retry when the order must be violated), acquire all needed locks first, single-lock-at-a-time,
  signal-handler rules. Quick Quiz 7.3 notes C++ `std::lock` does not use address ordering. Livelock and
  starvation (7.1.2) can arise from conditional locking; exponential backoff helps.
- **Hazard pointers** (9.3, p. 215): an "inside-out reference count" - instead of incrementing a counter in the
  object, readers store a pointer to the object in per-thread slots; an object may be freed only when no hazard
  pointer refers to it. Cheap for readers, but there is no low-latency way to know when the count reaches zero,
  and acquisition must handle races with deletion (retry).
- **RCU** (9.5, pp. 227-228): updaters are guaranteed to wait for pre-existing (and only pre-existing) readers
  to finish before reclaiming; readers can run the same instructions as single-threaded code. Comparison with
  refcounts (read-side contention), hazard pointers (reader stores + barriers) and sequence locks (no pointer
  traversal protection).
- **Non-blocking synchronization classes** (14.2, p. 474): bounded population-oblivious wait-free; bounded
  wait-free; **wait-free** (every thread progresses in finite time); **lock-free** (at least one thread
  progresses); **obstruction-free** (every thread progresses absent contention); clash-free; starvation-free;
  deadlock-free (the last two apply to locking).
- **ABA** (14.2, pp. 477-478): a pushed node whose memory is freed and reallocated can make a CAS succeed wrongly;
  most data structures need protection against "the ABA problem"; C and C++ compilers may assume pointers from
  different allocations differ ("zombie pointers"), so even ABA-tolerant algorithms are fragile.
- **Heisenbugs and testing** (11.6, pp. 348-354): if a test fails with probability f per run, runs needed for
  confidence c: n = log(1-c)/log(1-f); a 10 % failure needs 44 clean runs for 99 % confidence, 1 % needs 458.
  Hunting: add delay, increase workload, isolate subsystems, make rare events less rare, count near misses;
  adding tracing can hide the bug.

## Definitions
| Term | Definition |
|---|---|
| false sharing | Different CPUs updating different variables in the same cache line |
| data locking | A separate lock per partition of a data structure |
| grace period (RCU) | Interval after which all pre-existing readers have finished |
| zombie pointer | Pointer to a freed object whose memory was reused for a compatible object |

## Worked examples
- Per-bucket locked hash table (Listings 6.5/6.6) - C code; re-express in C++ with `std::mutex` per bucket.
- Statistics: 5 runs with a 10 % failure rate -> 41 % chance of seeing at least one failure.
- ABA sequence with `list_push` / `list_pop_all` (14.2, steps 1-4).

## Common misconceptions / pitfalls
- "A passing stress test proves the fix" - only probabilistically.
- "Atomics are cheap" - an off-socket CAS costs hundreds of clock cycles.
- "Deadlock needs two threads" - one thread re-locking a non-recursive lock suffices.

## Notable quotes (≤ 2, attributed, with page/section)
- "Deadlock can therefore occur even given but one thread and one lock!" (7.1.1, p. 169)

## Conflicts with other sources
- S029 (SELA Part 4 p. 21) says atomic operations need cache flushes and a locked memory bus; this source
  explains the cost as gaining exclusive cache-line ownership (pipeline stalls), not flushing caches. Teach this source.
- Lock-free definition: consistent with S016 and S011 ([intro.progress]); this book adds the finer classes.

## Usefulness for teaching
Authoritative depth for D01, D04, D09, D13, D14; numbers in Table 3.1 are machine-specific - teach ratios, not
exact values. C code, so lessons must translate examples to C++.
