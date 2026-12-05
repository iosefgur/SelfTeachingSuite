---
id: S020
title: "P2530R3 - Hazard Pointers for C++26; P2545R4 - Read-Copy Update (RCU)"
authors: "P2530R3: Maged M. Michael, Michael Wong, Paul McKenney, Andrew Hunter, Daisy S. Hollman, JF Bastien, Hans Boehm, David Goldblatt, Frank Birbacher, Mathias Stearn. P2545R4: Paul McKenney, Michael Wong, Maged M. Michael, Andrew Hunter, Daisy Hollman, JF Bastien, Hans Boehm, David Goldblatt, Frank Birbacher, Erik Rigtorp, Tomasz Kaminski, Olivier Giroux, David Vernet, Timur Doumler"
type: paper
location: "https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2023/p2530r3.pdf (sections 1-3, pp. 2-7) ; https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2023/p2545r4.pdf (section 1, pp. 1-3)"
published: "P2530R3 2023-03-02; P2545R4 2023-03-08"
accessed: 2026-12-04
reliability: A
license: "WG21 papers, freely available; summarize."
subtopics: ["D13 Lock-free: safe memory reclamation, hazard pointers, RCU (concepts)", "D09 Read-mostly data structures"]
---
## Overview
The two proposals that added "safe reclamation" (hazard pointers and RCU) to C++26. Used for
precise concept definitions and the comparison table; the APIs are C++26 and not available on
the course's MSVC (S013).

## Key concepts
- **Hazard pointer** (P2530 §2): a single-writer, multi-reader pointer owned by at most one thread. A reader sets
  it to an object to tell removers "don't reclaim this while I point at it". Removers **retire** removed objects to
  the library instead of deleting them. Key rule: a retired object can be reclaimed only after no hazard pointer
  has been pointing to it continuously since before its retirement. Reclamation is amortized: scan all hazard
  pointers, free retired objects not found.
- C++26 API subset: `hazard_pointer_obj_base<T>` (base class giving `retire()`), `hazard_pointer`,
  `make_hazard_pointer()`, `protect(src)`, `try_protect(ptr, src)`; feature macro `__cpp_lib_hazard_pointer`.
  Custom domains and synchronous global cleanup were left out. Based on Folly, in production since 2017.
- **Read-mostly example** (P2530 §3.1): with `shared_mutex` the reader blocks writers and the writer deletes
  immediately; with hazard pointers readers do `h.protect(pdata_)`, writers `exchange` the pointer and
  `old->retire()`, and readers never block writers. Construction/destruction of a hazard pointer about 4 ns in Folly.
- **RCU** (P2545): purpose is to give standard libraries known-good RCU because "RCU is easy to get wrong".
  Intrusive style `rcu_obj_base<T>` with `.retire()`, plus `rcu_retire()`, `rcu_synchronize()` (wait for
  pre-existing readers), `rcu_barrier()` (wait for pending deleters), `rcu_default_domain()` (readers lock/unlock
  the domain). Multiple domains, polling and async APIs deferred.
- **Comparison table** (P2545 Table 1): readers - reference counting slow/unscalable, hazard pointers and RCU
  fast/scalable; unreclaimed objects - bounded, bounded, **unbounded** (RCU); traversal retries - if object
  deleted, if object deleted, **never** (RCU); reclamation latency - fast, slow, slow.

## Definitions
| Term | Definition |
|---|---|
| retire | Hand a removed object to the reclamation library instead of deleting it |
| safe memory reclamation | Freeing nodes of a concurrent structure only when no thread can still access them |
| protect | Publish a hazard pointer to an object and re-check it is still reachable |

## Worked examples
- Read-mostly shared `Data*` with hazard pointers vs `shared_mutex` (side-by-side table, P2530 §3.1).
- Hand-over-hand search of a single-writer sorted list with two hazard pointers and `try_protect` (P2530 §3.3).

## Common misconceptions / pitfalls
- "Hazard pointers / RCU prevent ABA by themselves in any CAS" - they prevent reuse of memory still referenced,
  which removes the use-after-free form of ABA for protected pointers (our synthesis with S017; UNVERIFIED as a
  general claim - do not test).
- "RCU bounds memory" - it does not; unreclaimed objects are unbounded until a grace period passes.

## Notable quotes (≤ 2, attributed, with page/section)
- "RCU is easy to get wrong, and one purpose standard libraries is to provide good implementations of things that are easy to get wrong." (P2545R4 §1)

## Conflicts with other sources
- None. Consistent with S017 (9.3, 9.5) and S029 (SELA Part 4 pp. 43-44).

## Usefulness for teaching
Concept source for D13 (hazard pointers/RCU, comparison table). C++26 only; MSVC support UNVERIFIED/absent.
