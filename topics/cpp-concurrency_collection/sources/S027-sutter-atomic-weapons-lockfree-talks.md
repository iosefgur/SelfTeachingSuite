---
id: S027
title: "Herb Sutter - atomic<> Weapons: The C++ Memory Model and Modern Hardware (C++ and Beyond 2012, 2 parts); Lock-Free Programming (or, Juggling Razor Blades), Part II (CppCon 2014)"
authors: "Herb Sutter"
type: video
location: "Talk page: https://herbsutter.com/2013/02/11/atomic-weapons-the-c-memory-model-and-modern-hardware/ ; Part 1 https://www.youtube.com/watch?v=A8eCGOqgvH4 ; Part 2 https://www.youtube.com/watch?v=KeLBd2EJLOU ; slides (OneDrive link on the talk page) ; CppCon 2014: https://isocpp.org/blog/2015/05/cppcon-2014-lock-free-programming-or-juggling-razor-blades-part-ii-herb-sut -> https://www.youtube.com/watch?v=CmxkPChOcvw"
published: "talk 2012, post 2013-02-11 (updated 2022-09-07); CppCon 2014 (isocpp post 2015-05)"
accessed: 2026-12-04
reliability: C
license: "Link only (videos not watched; summary from the official talk/announcement pages)."
subtopics: ["D11 Memory model (optional video)", "D12 Atomics and memory order (optional video)", "D13 Lock-free (optional video)"]
---
## Overview
**Link-only optional extras.** The videos were not watched; only the official description pages were
read. Nothing in lessons may be tested on the basis of this source alone.

## Key concepts (from the talk pages only)
- atomic<> Weapons covers: the C++11 memory model and what code must do to be correct; races; acquire/release
  ordering; trade-offs between mutexes, atomics and fences (the speaker argues standalone fences are problematic
  and ordering should be tied to a specific load/store); relaxed atomics, which he advises avoiding if you can;
  how locks/atomics compile on x86/x64, ARM, POWER, Itanium; `volatile`. It does not teach lock-free algorithms.
- CppCon 2014 Part II: example-driven design of lock-free algorithms and data structures with C++ atomics.

## Definitions
- None (link-only).

## Worked examples
- None recorded (videos not watched).

## Common misconceptions / pitfalls
- None recorded.

## Notable quotes (≤ 2, attributed, with page/section)
- None.

## Conflicts with other sources
- Possible tension (UNVERIFIED, from the description only): the talk's advice against standalone fences vs S007's
  fence patterns and S015's fence examples. Both are valid C++; it is a style recommendation.

## Usefulness for teaching
Optional "watch next" links at the end of D11-D13. Reliability C because content was not reviewed.
