---
id: S030
title: "weak ptr and event cleanup (Nercury) + Wikipedia: Lapsed listener problem"
authors: "Nercury (blog); Wikipedia contributors"
type: web
location: "https://nercury.github.io/c++/interesting/2016/02/22/weak_ptr-and-event-cleanup.html ; https://en.wikipedia.org/wiki/Lapsed_listener_problem"
published: "2016-02-22 (blog, from URL); Wikipedia unknown"
accessed: 2026-12-06
reliability: C
subtopics: ["D16 Behavioural patterns (observer lifetime)"]
---
## Overview
A blog showing a weak_ptr-based event dispatcher in C++, plus an encyclopedia entry naming the general leak. Use only for illustration and vocabulary; corroborate with S028/S029.

## Key concepts
- **Subject holds weak_ptr** - dispatcher stores `weak_ptr` callbacks; `add()` returns a `shared_ptr` that the subscriber keeps for as long as it wants events; dropping it ends the subscription (shared_ptr acts as the token). Avoids the subscriber needing a reference to the dispatcher list.
- **Lazy cleanup** - on dispatch, call live callbacks and erase expired entries.
- **Pitfalls** - re-entrancy (callbacks that subscribe/emit invalidate iterators; defer removal while a dispatch counter is non-zero); exceptions must restore the counter; single-thread only.
- **Lapsed listener problem** - subject's strong references keep observers alive forever when they never unsubscribe (leak plus wasted work). Remedies: explicit unsubscription (dispose pattern) or weak references.
- Erasing from a vector of weak_ptrs needs inspection of each entry (expired ones removed via remove_if on `expired()`).

## Definitions
| Term | Definition |
|---|---|
| Lapsed listener | Observer that stays registered (and alive) after it stopped caring |

## Worked examples
Dispatcher with weak_ptr list and counter-guarded cleanup (described, not copied).

## Common misconceptions / pitfalls
- Lapsed listener is a leak in GC languages; in C++ with raw pointers the mirror failure is a dangling pointer.
- weak_ptr protects against a destroyed observer only if the observer is shared_ptr-owned and `lock()` is used during the call.

## Notable quotes
None.

## Conflicts with other sources
See S028: weak_ptr viewed as not simplifying multithreaded designs.

## Usefulness for teaching
L08 optional reading; simple weak_ptr observer sketch. Reliability C: not for tested claims beyond the Wikipedia definition.
