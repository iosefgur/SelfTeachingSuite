---
id: S015
title: "Microsoft Learn: How to design for exception safety; Wikipedia: Exception safety"
authors: "Microsoft; Wikipedia contributors"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/cpp/how-to-design-for-exception-safety?view=msvc-170 ; https://en.wikipedia.org/wiki/Exception_safety"
published: "living documents"
accessed: 2026-12-06
reliability: A
subtopics: ["D12 Exception safety guarantees", "D13 API design"]
---
## Overview
Two complementary views on exception safety. The Microsoft article states the three guarantees and design rules; Wikipedia names the same hierarchy (no-throw, strong, basic, none). The isocpp FAQ on exceptions was fetched but not read, so it is not used; it is a candidate for a later round.

## Key concepts
- **Three guarantees** - no-fail/no-throw (the function never lets an exception escape), strong (commit-or-rollback: failure leaves the program state unchanged, no leaks), basic (invariants hold, no leaks, but state may have changed). Anything weaker is "no guarantee". Both strong and basic assume that destructors do not throw; the standard library requires user types to have non-throwing destructors. (Microsoft Learn; Wikipedia)
- **Design techniques** - keep resource classes simple, ideally one resource per class; use smart pointers or containers instead of owning raw pointers; use RAII for every resource (files, locks, handles); a constructor that throws does not run its own destructor, so members must clean up themselves. (Microsoft Learn)
- **Catch where you can act** - catch and swallow only if you can fully recover; middle layers may catch and rethrow with more context; at the top level terminating can be appropriate if correctness cannot be guaranteed. (Microsoft Learn)
- **Strong guarantee via copy-and-swap** - build the new state aside, then commit with a non-throwing swap or move (cross-reference S006 Chapter 4).
- **noexcept** - mark non-throwing operations (especially moves and swap); containers use move only if it cannot throw, so a throwing move loses performance (cross-reference S007).

## Definitions
| Term | Definition |
|---|---|
| Strong guarantee | Operation either succeeds or has no observable effect |
| Basic guarantee | Invariants kept, no leaks, state unspecified |
| No-throw guarantee | Operation cannot throw (declared noexcept or caught inside) |

## Worked examples (paraphrased)
- Resource class holding two raw owning pointers: constructor leaks if the second allocation throws; fixed with unique_ptr members.
- Vector-like insert: show what each guarantee means for a failed insert in the middle.
- Assignment operator with copy-and-swap and its exception guarantee.

## Common misconceptions / pitfalls
- "Catch everything": swallowing exceptions hides invariant violations.
- Releasing resources in catch blocks instead of destructors.
- noexcept on a function that can still call throwing code (terminates).
- Throwing from a destructor.

## Notable quotes
- none (paraphrased from Microsoft's three-guarantee section).

## Conflicts with other sources
Wikipedia adds a fourth "no exception safety" level and uses slightly different naming; Microsoft lists three. Same hierarchy. S013 E.* rules agree with both.

## Usefulness for teaching
D12 (core), D13 (error contract as part of an API). Difficulty: intermediate-advanced. Alternative to exceptions (std::expected, result types, see S005 Error Handling) is a contrast topic.
