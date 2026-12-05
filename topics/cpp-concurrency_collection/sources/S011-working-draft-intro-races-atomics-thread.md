---
id: S011
title: "Working Draft, Programming Languages - C++ (eel.is/c++draft): [intro.races], [intro.progress], [atomics.order], [depr.atomics.order], [atomics.lockfree], [thread.jthread.class], [stmt.dcl]"
authors: "ISO/IEC JTC1/SC22/WG21 (rendered by eel.is)"
type: docs
location: "https://eel.is/c++draft/intro.races ; https://eel.is/c++draft/intro.progress ; https://eel.is/c++draft/atomics.order ; https://eel.is/c++draft/depr.atomics.order ; https://eel.is/c++draft/atomics.lockfree ; https://eel.is/c++draft/thread.jthread.class ; https://eel.is/c++draft/stmt.dcl"
published: "current working draft (post-C++26; no N-number shown on the pages; draft repository commit 52a6c452...)"
accessed: 2026-12-04
reliability: A
license: "Publicly available working draft; quote sparingly. Paragraph numbers may shift between drafts."
subtopics: ["D03 Data races (definition)", "D06 static local initialization", "D02 jthread (normative)", "D11 Memory model", "D12 Memory order, consume status", "D13 Progress guarantees, lock-free"]
---
## Overview
The normative wording behind the memory-model lessons. Use it to settle exact definitions; teach
from S006/S015 and cite this for precision.

## Key concepts
- **[intro.races]**: two evaluations *conflict* if one modifies a memory location and the other reads or
  modifies it (¶2); synchronization operations are acquire/release (relaxed atomics are not) (¶3); each atomic
  has its own modification order, no global order (¶4); release sequence = release op followed by RMWs (¶5);
  happens-before / strongly happens-before (¶7-8); visible side effect (¶9); four coherence rules (¶11-14).
  ¶17: a data race = two potentially concurrent conflicting actions, at least one non-atomic, neither happening
  before the other; "Any such data race results in undefined behavior." ¶18 note: race-free programs using only
  mutexes and seq_cst atomics behave sequentially consistently. ¶19-20: compilers must not introduce writes to
  shared memory (so speculative stores are forbidden).
- **[intro.progress]**: ¶1 forward-progress assumption (threads eventually terminate, do I/O, volatile access,
  atomic/sync op, or run a trivial infinite loop); ¶2 lock-free executions - obstruction-freedom required, at least
  one of several concurrent lock-free executions "should" complete; ¶6 concurrent, ¶8 parallel, ¶10 weakly
  parallel forward progress; ¶7 whether `std::thread`/`jthread` threads have concurrent progress is
  implementation-defined (should be for general-purpose implementations); ¶13 blocking with forward progress delegation.
- **[atomics.order]**: `memory_order` lists five enumerators (relaxed, acquire, release, acq_rel, seq_cst);
  release/acquire synchronization via the release sequence (¶2); coherence-ordered-before (¶3); single total
  order S of seq_cst operations and fences (¶4), Note 3: S need not respect happens-before; Note 4: sequential
  consistency only for race-free programs using only seq_cst; out-of-thin-air values "should" not occur (¶8);
  RMW reads the immediately preceding value in modification order (¶11).
- **[depr.atomics.order]** (Annex D): `memory_order` contains an additional enumerator `consume = 1`, allowed
  wherever acquire is and "has the same meaning" as acquire - i.e. consume is deprecated and defanged.
- **[atomics.lockfree]**: `ATOMIC_xxx_LOCK_FREE` = 0 never, 1 sometimes, 2 always lock-free (¶1); on hosted
  implementations the signed/unsigned lock-free integral aliases are always lock-free (¶2); non-lock-free atomic
  operations are potentially blocking (¶4); lock-free operations should be address-free (works across processes) (¶5).
- **[thread.jthread.class]**: constructor invokes the callable with `get_stop_token()` first if that is
  well-formed, else with the arguments only; exception from the callable -> `terminate` (¶6); destructor: if
  joinable, `request_stop()` then `join()` (¶12).
- **[stmt.dcl] ¶3**: block-scope statics are initialized the first time control passes the declaration; if
  control enters concurrently, "the concurrent execution shall wait for completion of the initialization";
  an exception means it is retried next time; recursive re-entry during initialization is UB.

## Definitions
| Term | Definition |
|---|---|
| potentially concurrent | Actions on different threads, or unsequenced with one in a signal handler |
| obstruction-free | An operation completes if it runs alone (no contention) |
| address-free | Lock-free atomics that work through different addresses mapping to the same memory |

## Worked examples
- Out-of-thin-air Note 5 ([atomics.order]/8): an x/y relaxed example in which `r1 == r2 == 42` would require
  values that justify themselves circularly; implementations "should" not produce it. (Exact code of the note not
  copied here - UNVERIFIED detail; S006 gives the cppreference version.)

## Common misconceptions / pitfalls
- "A data race on an int just produces a torn/old value" - UB per ¶17.
- "Sequential consistency for everything if I use seq_cst somewhere" - only for race-free, all-seq_cst programs.
- "Static local init is a race in C++" - it is thread-safe by ¶3 (MSVC: `/Zc:threadSafeInit`, S013).

## Notable quotes (≤ 2, attributed, with page/section)
- "Any such data race results in undefined behavior." ([intro.races]/17)
- "the concurrent execution shall wait for completion of the initialization." ([stmt.dcl]/3)

## Conflicts with other sources
- S028 (SELA Part 3) treats consume as a regular acquire-release option; the draft moves it to Annex D with the
  meaning of acquire (consistent with S006).

## Usefulness for teaching
Precision reference for D11-D13 and the "magic statics" rule in D06. Advanced; not student-facing reading.
