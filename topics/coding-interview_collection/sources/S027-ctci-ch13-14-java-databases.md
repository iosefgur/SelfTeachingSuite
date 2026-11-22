---
id: S027
title: "Cracking the Coding Interview, 6th ed. — Chapters 13 (Java) and 14 (Databases)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 13 and Chapter 14"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["C/C++ interview questions", "Object-oriented design", "System design & scalability", "Arrays & strings & hash tables"]
---
## Overview
Two short knowledge chapters, mostly out of scope for a C++ course. Ch. 13 covers how to reason about language-trivia questions, overloading vs overriding, the Java collections, and 8 Java questions. Ch. 14 covers SQL joins, normalisation vs denormalisation, two worked queries with common GROUP BY mistakes, a 4-step small-database design method, and 7 SQL/design questions. This file records only the ideas that transfer. Extract lines ~8363–8560 and 24256–24761 (Java); 8571–8886 and 24762–25071 (Databases).

## Key concepts
- **Approach for knowledge questions you don't remember** (Ch. 13) — build a small example, ask how other languages handle it, and reason as the language designer; say openly that you are deriving the answer rather than bluffing. Transfers directly to C++ trivia questions.
- **Overloading vs overriding** — compile-time selection by parameter list vs run-time selection of a subclass re-implementation with the same signature (see S023 for C++).
- **Collections ↔ STL** (our mapping) — `ArrayList` ≈ `std::vector`; `Vector` (synchronized) has no STL analogue — STL containers are not thread-safe; `LinkedList` ≈ `std::list`; `HashMap` ≈ `std::unordered_map`; `TreeMap` ≈ `std::map` (ordered, O(log n)); `LinkedHashMap` (insertion order) ≈ `std::list` + `std::unordered_map` (the LRU structure of S025 16.25).
- **13.4 Generics vs templates** — Java generics use type erasure: one runtime class, no primitive type arguments, no `new T`, statics shared across instantiations, bounded type parameters. C++ templates generate a separate instantiation per type argument: primitives allowed, `T` can be constructed, each instantiation has its own statics and is a distinct type. Our addition: C++20 *concepts* give C++ the equivalent of Java's bounded type parameters.
- **Other Java items (out of scope)** — private constructors and inheritance, `finally` runs even after `return`, final/finally/finalize, reflection, lambdas/streams, random subset with lambdas. C++ analogues worth one line each: private constructor → factory/singleton or `= delete`; `finally` → RAII destructors; `final` class/method → C++11 `final`.
- **Joins** (Ch. 14) — INNER (only matching rows), LEFT/RIGHT OUTER (all rows of one side, NULLs for no match), FULL OUTER (all rows of both), plus cross join; choose by whether unmatched rows must appear.
- **Normalised vs denormalised** — normalised minimises redundancy (store teacher data once, join by foreign key); denormalised duplicates data to speed reads and is common in scalable systems (links to S020).
- **GROUP BY pitfalls** — inner join drops entities with zero related rows (use LEFT JOIN); `count(*)` counts the NULL row, count a column instead; selected non-aggregated columns must be in GROUP BY or wrapped in an aggregate.
- **Small database design in 4 steps** — handle ambiguity, define core objects (→ tables), analyse relationships (one-to-many via foreign key; many-to-many via a junction table), investigate actions (lease, payments) adding tables/columns as needed. Large scale: denormalise.

## Definitions
| Term | Definition |
|---|---|
| Type erasure | Compiler removes generic type parameters, leaving one runtime type (Java). |
| Template instantiation | Compiler generates code per set of template arguments (C++). |
| Foreign key | Column referencing another table's primary key. |
| Junction table | Table of (idA, idB) pairs implementing a many-to-many relationship. |
| Denormalisation | Redundant storage to avoid joins. |

## Worked examples
1. **Student enrolment count** — LEFT JOIN students to enrolments, count enrolment IDs, group by student ID and include the name in GROUP BY (or use an aggregate/subquery).
2. **Generics vs templates statics** — a static counter in `MyClass<Foo>` and `MyClass<Bar>`: shared in Java, separate in C++.

## Problem catalogue
| # | Short name | Technique(s) | Complexity | Difficulty (1–3) |
|---|---|---|---|---|
| 13.1 | Private constructor effect | Access rules, inner classes | n/a | 1 |
| 13.2 | finally after return | Control flow guarantees | n/a | 1 |
| 13.3 | final / finally / finalize | Keyword semantics | n/a | 1 |
| 13.4 | Generics vs templates | Erasure vs instantiation | n/a | 2 |
| 13.5 | TreeMap / HashMap / LinkedHashMap | Ordering guarantees, use cases | O(log n) vs O(1) | 1 |
| 13.6 | Reflection | Runtime introspection | n/a | 1 |
| 13.7 | Population by continent | Streams filter/map/reduce | O(n) | 1 |
| 13.8 | Random subset with lambdas | Each element kept with p = 1/2 | O(n) | 2 |
| 14.1 | Tenants with >1 apartment | GROUP BY + HAVING | n/a | 1 |
| 14.2 | Open requests per building | LEFT JOIN + aggregated subquery | n/a | 2 |
| 14.3 | Close requests in a building | UPDATE with subquery | n/a | 1 |
| 14.4 | Join types | INNER/OUTER/FULL semantics | n/a | 1 |
| 14.5 | Denormalisation pros/cons | Read speed vs redundancy/consistency | n/a | 1 |
| 14.6 | ER diagram | Entities, relationships, specialisation | n/a | 2 |
| 14.7 | Grades DB + honour roll | Schema design, top-10% query | n/a | 2 |

## Common misconceptions / pitfalls
- "Templates and generics are the same thing" — the book's central warning.
- Using INNER JOIN where entities with no matches must still appear.
- `count(*)` with LEFT JOIN counts 1 for "no rows".
- Assuming STL containers are synchronised like Java's `Vector`.

## Notable quotes (≤ 2, attributed, with page/section)
- "Although Java generics and C++ templates look the same in many ways, they are very different." — McDowell, solution 13.4.

## Conflicts with other sources
None found.

## Usefulness for teaching
Low priority for this course. Use 13.4 (templates vs generics) and the Java→STL container mapping inside the C/C++ lesson (subtopic 13), the "derive it, don't bluff" approach in the interview-process lesson (16), and the join/denormalisation basics as a 10-minute sidebar in system design (12). Everything else can be skipped.
