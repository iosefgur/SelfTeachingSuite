# Research requests — cpp-concurrency

Format: see `.claude/skills/source-research/SKILL.md` §5. Open requests are handled oldest first; never delete,
only change `status`.

## RR-001
status: done
requested_by: topic-researcher
subtopic: D09 Thread-safe data structures (interface races)
need: "A second authoritative open source (docs, paper or university notes) that explains interface races (empty/top/pop) and the combined-operation fix, to back S023 (blog, reliability B). Only needed if the analyst wants to test this point beyond concept level."
resolution: "Closed with RR-002: S030, S031"
<!-- topic-analyst 2026-12-04: yes, needed (ST14 is weight 3 and tested beyond concept level). Folded into RR-002, which names a
     concrete candidate; close RR-001 together with RR-002. -->

## RR-002
status: done
requested_by: topic-analyst
subtopic: ST14 Thread-safe data structures (interface races); also ST08 Bounded blocking queue, ST15 Thread pools
need: "Non-blocking for the plan, but wanted before L05/L09/L10 are written. One open second source for (a) the interface-race argument (separate empty()/front()/pop() calls race; merge them into try_pop / wait_and_pop) and (b) a condition-variable-based concurrent queue. Candidate to verify first: Anthony Williams, 'Implementing a Thread-Safe Queue using Condition Variables' (justsoftwaresolutions.co.uk blog, free; the author of C++ Concurrency in Action). Alternatives: university course notes or a WG21 paper on concurrent queues (e.g. P0260 'C++ Concurrent Queues'), which discusses the combined push/pop interface and close(). Summarize as S030 (+S031); record the reliability. If nothing verifiable is found, set status unresolved: ST14 then tests only the reasoning (spot the check-then-act gap) from S023 + S010 CP.3/CP.50 + S006."
resolution: "S030 (Williams, justsoftwaresolutions.co.uk, 2008, B) for (a) interface races + try_pop/wait_and_pop and (b) the cv-based queue; S031 (WG21 P0260R7, 2023, A) for value-based pop, bounded buffer_queue and close()/drain. Both fetched and verified 2026-12-04 by topic-study-programmer."
