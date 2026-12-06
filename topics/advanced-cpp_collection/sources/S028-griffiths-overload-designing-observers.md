---
id: S028
title: "Designing Observers in C++11"
authors: "Alan Griffiths"
type: web
location: "https://accu.org/journals/overload/22/124/griffiths_2040/ (ACCU Overload 22(124))"
published: "2014-12"
accessed: 2026-12-06
reliability: B
subtopics: ["D16 Behavioural patterns (observer lifetime)"]
---
## Overview
Peer-reviewed practitioner article (ACCU journal) on observer lifetime and threading in a C++ library without a garbage collector (Mir). Shows why naive designs fail and one lock-based/atomic-list solution.

## Key concepts
- **Notification after destruction** - when a consumer is destroyed it must remove its observer, and no notification may reach it afterwards; this needs ordering between removal and notification.
- **Copy-then-notify is unsafe** - copying the listener list, unlocking and notifying lets a listener removed on another thread still be called from the stale copy.
- **Holding a lock during notification** risks deadlock if a handler triggers another notification.
- **weak_ptr in the subject** - the author found it added bookkeeping to the consumer without simplifying; shared ownership of the consumer keeps it alive too long.
- **Chosen design** - lock-free traversal of a never-shrinking linked list, per-node recursive read/write lock held during the call so removal waits for in-flight notifications; fits many notifications, rare membership change.
- Author notes `compare_exchange_weak` can fail spuriously, so recheck before retrying.

## Definitions
| Term | Definition |
|---|---|
| Observer lifetime problem | Subject calls an observer that no longer exists |

## Worked examples
Conceptual only (monitor handler outliving/unplugged surfaces); code not copied.

## Common misconceptions / pitfalls
- Unsubscribing in the destructor is not enough in multithreaded code: an in-flight notification may still be running.
- Re-entrant removal during notification.

## Notable quotes
None.

## Conflicts with other sources
S031 (single-threaded weak_ptr blog) presents weak_ptr as a clean solution; this article reports it as not simplifying a multithreaded design. Both agree it is single- vs multi-thread dependent.

## Usefulness for teaching
L08 observer: lifetime pitfalls and the threading caveat; advanced, read as a case study (full code not needed).
