---
id: S024
title: "C++ and the Perils of Double-Checked Locking"
authors: "Scott Meyers and Andrei Alexandrescu"
type: paper
location: "https://www.aristeia.com/Papers/DDJ_Jul_Aug_2004_revised.pdf (17 pp.; sections 1-7 read)"
published: "September 2004 (revised version of the Dr. Dobb's Journal July/August 2004 article)"
accessed: 2026-12-04
reliability: B
license: "Freely downloadable from the author's site; copyrighted - summarize, no code copying, quotes ≤ 2 sentences."
subtopics: ["D06 Thread-safe singleton and why DCLP broke", "D11 Memory model motivation (pre-C++11)", "D11 volatile is not enough"]
---
## Overview
The classic pre-C++11 analysis of why the double-checked locking pattern (DCLP) is unreliable in
C/C++ without a memory model. Historical but still the clearest explanation of the failure; the
C++11 fixes are in S016, S010 (CP.110-111) and S011 ([stmt.dcl]).

## Key concepts
- **Singleton is not thread-safe** in its classic lazy form; a lock in `instance()` fixes it but costs a lock per call.
- **DCLP**: test the pointer, lock, test again, create. Fails because `pInstance = new Singleton;` is three steps
  - (1) allocate, (2) construct, (3) assign the pointer - and compilers may perform step 3 before step 2; another
  thread then sees a non-null pointer to an unconstructed object (§4).
- **volatile does not help** (§5): making the pointer volatile is insufficient; even making the object and
  everything volatile does not order non-volatile accesses or give multiprocessor guarantees.
- **Multiprocessors** (§6): per-CPU caches may make writes visible to other processors in a different order
  ("cache coherency problem" in the paper's wording); the fix is memory barriers. Arch Robison's remark: only an
  acquire barrier on the read side and a release barrier on the write side are needed, not full barriers.
- **Conclusions / alternatives** (§7): avoid DCLP for singletons; cache the pointer returned by `instance()` (e.g.
  per thread); prefer **eager initialization** during single-threaded start-up; or per-thread singletons; measure
  before optimizing lock cost. Lesson: thread safety cannot be bolted on in libraries alone when the language has
  no notion of threads - which C++11 then fixed.

## Definitions
| Term | Definition |
|---|---|
| DCLP | Double-Checked Locking Pattern |
| eager initialization | Creating the singleton before threads start |

## Worked examples
- Thread A executes steps 1 and 3, is suspended before step 2; thread B sees non-null and uses garbage (§4 scenario).

## Common misconceptions / pitfalls
- "Adding volatile fixes DCLP."
- "If it works on a uniprocessor it works on a multiprocessor."

## Notable quotes (≤ 2, attributed, with page/section)
- "DCLP is designed to add efficient thread-safety to initialization of a shared resource (such as a Singleton), but it has a problem: it's not reliable." (§1)

## Conflicts with other sources
- Historical: the paper says there is "virtually no portable way" to make DCLP reliable; since C++11 there is
  (atomics with acquire/release, S016; or simply a function-local static, S011/S010). Teach as history, not current fact.
- The "flush to main memory in address order" explanation (§6) is a simplified hardware model; S017 explains
  reordering via store buffers and cache-line ownership. Use for motivation only.

## Usefulness for teaching
D06 motivation ("why DCLP broke"); pair with C++11 solutions. Intermediate.
