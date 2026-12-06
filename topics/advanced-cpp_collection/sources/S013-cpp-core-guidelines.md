---
id: S013
title: "C++ Core Guidelines (selected rules: F, C, I, R, T, E, CP)"
authors: "Bjarne Stroustrup and Herb Sutter (editors); contributors"
type: docs
location: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines (sections F.18-F.19, C.20-C.22, C.30-C.35, C.67, C.80-C.82, C.120-C.128, I.1-I.11, I.25, R.1-R.37, T.1-T.48, E.2-E.19, CP.3-CP.111)"
published: "living document (editors' draft)"
accessed: 2026-12-06
reliability: A
subtopics: ["D01 Value categories and move semantics", "D02 Perfect forwarding and universal references", "D03 Special member functions, rule of 0/3/5", "D04 Variadic templates, fold expressions, CTAD", "D05 SFINAE, concepts and type traits", "D08 Coroutines: concepts and a generator", "D12 Exception safety guarantees", "D13 API design", "D14 Creational patterns: factory, builder, singleton pitfalls", "D17 C++ idioms: RAII, NVI, policy-based design", "D18 Threads, jthread and stop_token", "D19 Mutexes and deadlock avoidance", "D20 Condition variables", "D22 Atomics and the memory model"]
---
## Overview
The official, community-maintained rule set for modern C++. Each rule has a short statement, reason, examples and enforcement ideas. The rule titles below were checked against the document; details are paraphrased. This is the A-rated anchor for most Block 1 and Block 3 topics.

## Key concepts (rule IDs and what they teach)
- **Parameter passing for moves (F.18, F.19)** - take "will-move-from" parameters as X&& and std::move them; take forwarding parameters as TP&& and only std::forward them.
- **Special members (C.20, C.21, C.22, C.80)** - if you can, define none (rule of zero); if you define or delete any copy, move or destructor function, define or delete all; keep default operations consistent; use =default to be explicit.
- **Destruction and polymorphism (C.30, C.31, C.35, C.67, C.82)** - a class that needs an action at destruction defines a destructor releasing all acquired resources; a base destructor is public virtual or protected non-virtual; polymorphic classes should suppress public copy/move; no virtual calls in constructors/destructors. Related NVI idea: keep public interface non-virtual and virtual parts private/protected (see S014).
- **Interfaces (I.1, I.2, I.3, I.4, I.11, I.25)** - make interfaces explicit and strongly typed, avoid non-const globals and singletons, never transfer ownership by raw pointer or reference, prefer empty abstract classes as interfaces.
- **Resources (R.1, R.3, R.12, R.20, R.30, R.37)** - manage resources with RAII handles, raw pointers are non-owning, give the result of allocation to a manager at once, use unique_ptr/shared_ptr for ownership, take smart pointers as parameters only to express lifetime semantics.
- **Templates (T.1, T.10, T.20, T.41, T.48, T.60, T.67, T.143)** - templates raise abstraction; specify concepts for all template arguments; avoid concepts without meaningful semantics; require only essential properties; fall back to enable_if only if concepts are unavailable; minimise context dependencies; avoid unintentionally non-generic code.
- **Errors (E.2, E.6, E.12, E.19, E.30)** - throw to signal that a function cannot do its task; RAII to prevent leaks; noexcept when throwing is impossible or unacceptable; final_action for cleanup without a handle; no dynamic exception specifications.
- **Concurrency (CP.3, CP.8, CP.20, CP.21, CP.22, CP.24-26, CP.31, CP.42, CP.44, CP.50, CP.52, CP.100-111)** - minimise sharing of writable data; volatile is not synchronisation; RAII locks, never bare lock()/unlock(); acquire several mutexes with std::lock / scoped_lock; no unknown callbacks under a lock; do not detach a thread; pass small data by value between threads; never wait without a condition; name your guards; put a mutex with the data it protects; no locks held across co_await/suspension; do not write lock-free code unless you must; do not hand-write double-checked locking.

## Definitions
| Term | Definition |
|---|---|
| Rule of zero | Prefer designs where the compiler-generated special members are correct |
| Enforcement | Static-analysis hint attached to each rule (useful for clang-tidy / MSVC code analysis) |

## Worked examples (paraphrased)
Each rule ships with a "bad" and "good" snippet; the course can use them as spot-the-defect questions (e.g. C.21 class with only a destructor, CP.22 callback under lock, CP.42 wait without predicate).

## Common misconceptions / pitfalls
- Reading guidelines as laws: some rules are marked as defaults with justified exceptions.
- Applying the rule of five mechanically when the rule of zero suffices.
- Treating I.3 ("avoid singletons") as "never": it asks for explicit alternatives (dependency injection, constants).

## Notable quotes
- C.20: "If you can avoid defining any default operations, do." (C.20 title)
- CP.100: "Don't use lock-free programming unless you absolutely have to." (CP.100 title)

## Conflicts with other sources
S004 shows raw owning pointers and a singleton; S013 (R.3, I.11, I.3) rejects both. S005 uses the same guidance (smart pointers, explicit lifetimes) but still offers singleton variants.

## Usefulness for teaching
Every day: a "Core Guidelines check" box per lesson. Difficulty varies; use rule IDs in quiz explanations. Full text is long: never read whole; use the rule-ID index.
