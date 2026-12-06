---
id: S029
title: "Boost.Signals2 tutorial: Connection Management (disconnect, scoped_connection, slot tracking)"
authors: "Boost.Signals2 documentation"
type: docs
location: "https://www.boost.org/doc/libs/release/doc/html/signals2/tutorial.html"
published: unknown
accessed: 2026-12-06
reliability: A
subtopics: ["D16 Behavioural patterns (observer lifetime)", "D17 Idioms (RAII)"]
---
## Overview
Official docs of a widely used signal/slot library; its connection-management section is a documented, production-grade answer to dangling observers.

## Key concepts
- **connection handle** - `connect()` returns a `connection` with `connected()` and `disconnect()`.
- **scoped_connection** - RAII wrapper: disconnects when it goes out of scope; noncopyable (direct-initialize or assign a `connection`). This is the RAII token idiom.
- **Slot tracking** - `slot::track(shared_ptr)`: the slot disconnects automatically when any tracked object expires. Motivation: a window destroyed while still connected would crash. Docs use `shared_ptr` tracking (the page does not mention `weak_ptr` by name); a raw `.get()` pointer is bound so the slot does not extend lifetime. `track_foreign` supports other smart pointers incl. `std::shared_ptr`.
- **Blocking** - `shared_connection_block` ignores a slot temporarily (e.g. to stop recursion).
- **When disconnection occurs** - explicitly, when a tracked object dies, or when the signal dies; disconnected slots are skipped.
- **Postconstructors** - an object cannot create a `shared_ptr` to itself in its constructor, so a factory (`deconstruct`) or static factory is needed for tracking.

## Definitions
| Term | Definition |
|---|---|
| Slot tracking | Library-managed auto-disconnect tied to the lifetime of an object owned by shared_ptr |

## Worked examples
News-window example (docs): window connected to a news source, destroyed while connected; tracking prevents the dangling call.

## Common misconceptions / pitfalls
- Slot tracking requires `shared_ptr` ownership; stack/member objects need `scoped_connection` instead.
- A signals2 `connection` is not RAII by itself; only `scoped_connection` is.

## Notable quotes
None.

## Conflicts with other sources
None found. Complements S028/S031.

## Usefulness for teaching
L08: authoritative backing for RAII connection token and tracked-lifetime observers.
