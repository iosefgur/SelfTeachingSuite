---
id: S006
title: "cppreference.com — RAII; The rule of three/five/zero"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/raii ; https://en.cppreference.com/w/cpp/language/rule_of_three"
published: "unknown (wiki, continuously updated)"
accessed: 2026-11-20
reliability: A
subtopics: ["Classes, constructors/destructors & RAII", "Copy/move semantics & rule of 0/3/5", "Concurrency basics"]
---
## Overview
Two short reference pages from cppreference (community-maintained, tracks the ISO standard closely; de facto reference). The RAII page defines the idiom and shows a mutex example; the rule-of-three page shows the same `char*`-owning class written three ways (rule of three, five, zero). Together they form the core of the "destructors replace cleanup labels" lesson.

## Key concepts
- **RAII definition** — bind the lifetime of a resource that must be acquired before use (heap memory, threads, sockets, files, locked mutexes, DB connections) to the lifetime of an object.
- **Guarantees** — the resource is available whenever the object is (class invariant); resources released at end of lifetime in reverse order of acquisition; if a constructor throws, already-constructed members/bases are destroyed in reverse order — no leaks, exception safety.
- **Recipe** — constructor acquires (or throws), destructor releases and never throws; use the resource only via RAII objects with automatic/temporary lifetime (or bounded by one).
- **Standard RAII types** — `std::string`, `std::vector`, `std::jthread`; `unique_ptr`/`shared_ptr`; `lock_guard`, `unique_lock`, `shared_lock`.
- **Limitation** — does not apply to resources not acquired before use (CPU time, cache, bandwidth, stack space).
- **Rule of three** — a class needing a user-defined destructor, copy constructor or copy assignment almost always needs all three. Implicit copy of a raw-pointer/file-descriptor handle is a *shallow* copy → double free.
- **Rule of five** — declaring a destructor or copy operation (even `=default`/`=delete`) suppresses the implicit move operations, so a movable resource class declares all five. Omitting moves is "usually not an error, but a missed optimization".
- **Rule of zero** — classes that don't exclusively manage ownership should declare no special members at all; hold `std::string`/`std::vector`/`unique_ptr` members instead (Core Guidelines C.20).
- **Polymorphic bases** — need a virtual destructor, which blocks implicit moves; defaulting all five makes the class prone to slicing, so polymorphic bases often delete copy instead (C.21).
- **Non-copyable resources** — delete both copy operations; deleting one and leaving the other implicit is typically wrong.

## Definitions
| Term | Definition |
|---|---|
| RAII / SBRM | Resource Acquisition Is Initialization, a.k.a. Scope-Bound Resource Management. |
| Special member functions | Default ctor, copy ctor, copy assignment, move ctor, move assignment, destructor. |
| Copy-and-swap | Assignment implemented by copying the argument into a temporary and swapping members with it. |
| `std::exchange` | Replaces a value and returns the old one; idiomatic in move constructors. |

## Worked examples
1. **Mutex, bad vs good:** `m.lock(); f(); if (!ok()) return; m.unlock();` leaks the lock on exception or early return; `std::lock_guard<std::mutex> lk(m);` releases on every path. (C analogue: the `goto cleanup;` pattern.)
2. **Rule of three class:** holds `char* cstring`; ctor `new char[strlen(s)+1]` + `strcpy`; dtor `delete[]`; copy ctor delegates to the `const char*` ctor; copy assignment via copy-and-swap.
3. **Rule of five additions:** move ctor `: cstring(std::exchange(other.cstring, nullptr))` marked `noexcept`; move assignment swaps.
4. **Rule of zero:** `class rule_of_zero { std::string cppstring; ... };` — no special members needed at all.

## Common misconceptions / pitfalls
- "The compiler-generated copy is fine for a struct holding a `malloc`'d pointer" — shallow copy → double free (the classic C-struct-copy bug, now with destructors).
- "Declaring just a destructor is harmless" — it silently disables implicit moves (performance) and deprecates implicit copies.
- "Destructors may report errors by throwing" — they must not throw.
- "RAII is only about memory" — applies to locks, files, sockets, threads.
- "Defaulting everything on a polymorphic base is safest" — invites slicing.

## Notable quotes (≤ 2, attributed, with page/section)
- "Another name for this technique is Scope-Bound Resource Management (SBRM)" — cppreference, RAII.
- Omitting move operations "is usually not an error, but a missed optimization opportunity." — cppreference, Rule of five.

## Conflicts with other sources
None found; consistent with S001 C.20/C.21/R.1.

## Usefulness for teaching
Primary source for RAII and special-member lessons; the three-version class is a ready-made progressive example and exercise base. Intermediate.
