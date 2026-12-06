---
id: S002
title: "C++ Concurrency in Action, 2nd ed. - the C++ memory model and atomic operations (selected sections)"
authors: "Anthony Williams"
type: book
location: "library/AdvancedC++/C++ Concurrency in Action by Anthony Williams.pdf, PDF pp. 148-151 (5.1), 169-172 (5.3.3 ordering overview), 179-183 (acquire-release); printed page = PDF page - 23"
published: "2019 (Manning, 2nd ed.)"
accessed: 2026-12-06
reliability: A
subtopics: ["D22 Atomics and the memory model"]
---
## Overview
Chapter 5 explains the C++ memory model from first principles: objects and memory locations, what makes an access a data race, the happens-before family of relations, and the six memory_order tags. The reading below stays at concept level (no lock-free algorithm internals), which is what the condensed course needs.

## Key concepts
- **Memory location** - every object, including members, occupies at least one memory location; scalars take exactly one regardless of size; adjacent bit-fields share one. Threads touching different locations never conflict. (5.1, PDF pp. 149-150)
- **Data race = undefined behaviour** - two accesses to the same location from different threads, at least one a write, at least one non-atomic, with no enforced ordering. Using atomics for the accesses brings the program back to defined behaviour (the order of the accesses may still vary). (5.1.2)
- **Ways to get an ordering** - lock the same mutex before both accesses, or use the ordering effect of atomic operations. (5.1.2)
- **Synchronizes-with and happens-before** - a release store that is read by an acquire load synchronizes-with it; sequenced-before inside a thread plus synchronizes-with across threads yields inter-thread happens-before, and the relation is transitive, so one release/acquire pair makes all earlier writes of the releasing thread visible. (5.3, PDF p. 169)
- **Six tags, three models** - seq_cst (default, one global order), acquire-release (acquire, release, acq_rel; consume is discouraged), relaxed (atomicity only, no ordering). Costs differ by CPU: x86 gives acquire-release almost for free, weaker architectures need extra instructions for seq_cst. (5.3.3)
- **Why pairing matters** - acquire-release only orders operations on the thread pair that actually communicates; two independent readers can disagree on the order of two independent writers. If either the store or the load is relaxed there is no ordering and a dependent assertion can fire. (acq-rel discussion, PDF pp. 179-183)
- **Flag pattern** - writer sets plain data, then release-stores a flag; reader spins with an acquire-load on the flag, then reads the data safely. The load must be in a loop until it sees the flag.

## Definitions
| Term | Definition |
|---|---|
| Data race | Unordered conflicting accesses to one memory location, at least one a non-atomic write |
| Synchronizes-with | Relation between a release operation and an acquire operation that reads its value |
| Happens-before | Transitive ordering built from sequenced-before and synchronizes-with |
| Sequential consistency | All seq_cst operations appear in one global order agreed by all threads |

## Worked examples (paraphrased)
- Two threads write x and y (each by one atomic store) while two readers read them in opposite order: with seq_cst the readers cannot disagree; with acquire-release or relaxed they can.
- Publish data via flag: show the buggy relaxed version and the release/acquire fix.

## Common misconceptions / pitfalls
- "volatile makes it thread safe" (not covered by this chapter; see S013 CP.8 and S016).
- "Atomic means ordered": atomicity and ordering are separate properties.
- Using relaxed ordering for flags that guard other data.
- Reading the acquire flag once, outside a loop.

## Notable quotes
- none (own-words summary only).

## Conflicts with other sources
none found; S016 (cppreference memory_order) states the formal rules, S002 supplies the intuition.

## Usefulness for teaching
Core source for D22. Difficulty: advanced; teach seq_cst default first, then one acquire/release publication example, and defer lock-free structures to the cpp-concurrency course.
