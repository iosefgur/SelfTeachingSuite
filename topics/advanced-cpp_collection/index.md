# Advanced C++ - Source Index
Updated: 2026-12-06 (gap round 1: S017-S024; research requests RR-001..006: S025-S034)

Course context: 14 days, about 45 min/day, intermediate to advanced, MSVC /std:c++20 plus GCC/Clang. Follows `cpp-for-c-programmers` (RAII, move basics, smart pointers, templates/concepts basics, lambdas, exceptions, std::thread basics). Concurrency is a condensed block of 2-3 days; the in-depth course is `cpp-concurrency`.

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | C++ Concurrency in Action 2nd ed.: locks, deadlock, condition variables, futures (PDF pp. 74-112) | book | A | D19, D20, D21, D23 |
| S002 | C++ Concurrency in Action 2nd ed.: memory model and atomics (PDF pp. 148-183) | book | A | D22 |
| S003 | C++ Concurrency in Action 2nd ed.: thread pools and interruption (PDF pp. 324-343) | book | A | D23, D18, D21 |
| S004 | JakubVojvoda/design-patterns-cpp (GitHub, MIT) | web/repo | B | D14, D15, D16 |
| S005 | MarioGalindoQ/Modern-CPP-Design-Patterns (GitHub, licence unclear) | web/repo | B | D01, D03, D06, D09, D10, D14-D17, D23 |
| S006 | PacktPublishing/Hands-On-Design-Patterns-with-CPP (GitHub, MIT) | web/repo | B | D03-D05, D09-D17 |
| S007 | cppreference value categories, forward/move, rule of 3/5 + Meyers "Universal References" | docs | A | D01, D02, D03 |
| S008 | cppreference parameter packs/fold, CTAD, constraints, SFINAE, constexpr/consteval/if constexpr, type traits | docs | A | D04, D05, D06 |
| S009 | cppreference Ranges + Microsoft Learn Ranges | docs | A | D07 |
| S010 | cppreference Coroutines and std::generator + Lewis Baker "Understanding the promise type" | docs | A | D08, D07 |
| S011 | cppreference function / move_only_function / any / variant / visit | docs | A | D09, D10, D16 |
| S012 | cppreference std::pmr + Microsoft Learn memory_resource | docs | A | D11 |
| S013 | C++ Core Guidelines (selected rules) | docs | A | D01-D05, D08, D12-D14, D17-D20, D22 |
| S014 | Idioms: Sutter GotW #100 (pimpl), Wikipedia CRTP / NVI / Modern C++ Design (policy-based) | web | B | D10, D13, D15, D17 |
| S015 | Microsoft Learn exception-safety design + Wikipedia Exception safety | docs | A | D12, D13 |
| S016 | cppreference jthread, stop_token, scoped_lock, condition_variable, future, atomic, memory_order | docs | A | D18-D23 |
| S017 | A Tour of C++ 3rd ed.: ranges (ch. 14), variadic/fold (8.4), allocators (12.7) (PDF pp. 127-129, 180-181, 198-204) | book | A | D04, D07, D11 |
| S018 | O'Dwyer: Some C++20 ranges aren't const-iterable | web | B | D07 |
| S019 | MSVC: /std switch docs, std::generator blog, STL <generator> guard | docs | A | D08 |
| S020 | Mazieres: My tutorial and take on C++20 coroutines | web | B | D08 |
| S021 | Grimm: Fold Expressions | web | B | D04 |
| S022 | learncpp F.3: constexpr functions (part 3) and consteval | web | B | D06 |
| S023 | Filipek: constexpr dynamic allocation in C++20 | web | B | D06 |
| S024 | Filipek: Polymorphic Allocators, std::vector Growth and Hacking | web | B | D11 |
| S025 | cppreference static block variables + MSVC /Zc:threadSafeInit | docs | A | D14 |
| S026 | cppreference PImpl idiom | docs | A | D13, D15, D03 |
| S027 | Boccara: Strong types for strong interfaces | web | B | D13 |
| S028 | Griffiths: Designing Observers in C++11 (ACCU Overload 124) | web | B | D16 |
| S029 | Boost.Signals2 tutorial: connection management, scoped_connection, slot tracking | docs | A | D16, D17 |
| S030 | Nercury weak_ptr event cleanup + Wikipedia Lapsed listener | web | C | D16 |
| S031 | Alexandrescu/Marginean: ScopeGuard (2000) | web | B | D17, D12 |
| S032 | GSL final_action, std::experimental::scope_exit, Boost.Scope | docs | A | D17, D12 |
| S033 | cppreference aggregate initialization (designated initializers) | docs | A | D14 |
| S034 | cppreference return (automatic move) + P1825R0 | docs | A | D01 |

Repo-source note: S004-S006 are code repositories. Summaries describe structure, idioms and teaching value in our own words; no code was copied. S005 has no recognised licence. Book page numbers are PDF pages (printed page = PDF page - 23).

## Draft subtopics
Block 1 - Modern C++ in depth
- D01 Value categories and move semantics (lvalue/xvalue/prvalue, std::move, noexcept moves)
- D02 Perfect forwarding and universal (forwarding) references (std::forward, move-only types)
- D03 Special member functions at depth: rule of 0/3/5, swap, =default/=delete
- D04 Variadic templates, fold expressions and CTAD
- D05 SFINAE vs concepts; type traits
- D06 constexpr, consteval, if constexpr and compile-time computation
- D07 Ranges and views (adaptors, pipelines, laziness, dangling)
- D08 Coroutines: concepts (promise, handle, awaiter) and a hand-written generator
- D09 Type erasure: std::function, std::any, hand-written erasure
- D10 Polymorphism alternatives: CRTP, std::variant + std::visit (and C++23 deducing this as a preview)
- D11 Allocators and PMR basics
- D12 Exception safety guarantees (no-throw, strong, basic)
- D13 API design: ownership in interfaces, strong types, error contracts, pimpl/ABI

Block 2 - Design patterns in modern C++
- D14 Creational patterns: factory, builder, singleton and its pitfalls
- D15 Structural patterns: adapter, decorator, pimpl/bridge, proxy
- D16 Behavioural patterns: observer, strategy (lambdas/std::function), command, state, visitor via variant
- D17 C++ idioms: RAII/ScopeGuard, NVI, policy-based design (plus CRTP and type erasure from D09/D10)

Block 3 - Concurrency (condensed)
- D18 Threads: std::thread vs std::jthread and stop_token (cooperative cancellation)
- D19 Mutexes and deadlock avoidance (scoped_lock, lock order, guidelines)
- D20 Condition variables (predicate, spurious wake-ups)
- D21 Futures, async, promise, packaged_task
- D22 Atomics and the memory model (seq_cst default, acquire/release at concept level)
- D23 Thread-safe queue and thread pool

## Coverage matrix
| Subtopic | Sources | Examples? | Status |
|---|---|---|---|
| D01 Value categories, move | S007, S013, S005, S034 | yes (S007) | ok |
| D02 Forwarding references | S007, S013 | yes (Meyers) | ok |
| D03 Special members, rule 0/3/5 | S007, S013, S005, S006, S026 | yes | ok |
| D04 Variadic, fold, CTAD | S008, S017, S021, S006, S013 | yes (S017, S021) | ok (CTAD still reference-only) |
| D05 SFINAE vs concepts, traits | S008, S006, S013 | partly | ok |
| D06 constexpr/consteval/if constexpr | S008, S022, S023, S017, S005 | yes | ok (constinit only in S008) |
| D07 Ranges and views | S009, S017, S018, S010 | yes (pipeline, const-iteration) | ok (dangling from temporaries only in S009) |
| D08 Coroutines, generator | S010, S020, S019, S013 | yes (hand-written generator, S020) | ok |
| D09 Type erasure | S011, S005, S006 | yes | ok |
| D10 CRTP, variant + visit | S011, S005, S006, S014 | yes | ok |
| D11 Allocators, PMR | S012, S017, S024, S006 | yes | ok (no benchmark; uses_allocator details only in S012) |
| D12 Exception safety | S015, S013, S006, S031, S032 | yes | ok |
| D13 API design | S013, S014, S015, S006, S026, S027 | partly | ok |
| D14 Creational patterns | S004, S005, S006, S013, S025, S033 | yes | ok |
| D15 Structural patterns | S004, S005, S006, S014, S026 | yes | ok |
| D16 Behavioural patterns | S004, S005, S006, S011, S028, S029, S030 | yes | ok |
| D17 Idioms (RAII, NVI, policy) | S014, S006, S005, S013, S029, S031, S032 | yes | ok |
| D18 thread/jthread/stop_token | S016, S003, S013 | yes | ok |
| D19 Mutexes, deadlock | S001, S016, S013 | yes | ok |
| D20 Condition variables | S001, S016, S013 | yes | ok |
| D21 Futures, async, promise | S001, S016, S003 | yes | ok |
| D22 Atomics, memory model | S002, S016, S013 | yes | ok |
| D23 Queue and thread pool | S001, S003, S005, S016 | yes | ok |

Note: S013 and S014 are not independent of Wikipedia/cppreference claims on a few points; where the matrix lists S013 only for one rule (D08), the status is marked thin.

## Gaps
- RR round (S025-S034): ABI stability beyond pimpl (what else breaks ABI) not covered; Drdobbs original host unreachable (mirror used, S031); S030 is reliability C; S029 documents shared_ptr tracking, not weak_ptr directly; S027 is one article of a series (reference passing, later posts not read); S034 C++20 rule needs /std:c++20 (compiler support in lab not verified); `std::experimental::scope_exit` is TS-only.
- D07: dangling from temporaries / borrowed ranges only in S009; caching begin() in S018 (WG21 papers on filter_view found in search, not read). No talk transcript.
- D08: std::generator needs /std:c++latest or /std:c++23preview (not /std:c++20; STL header gated on _HAS_CXX23, S019). Hand-written generator tutorial S020 is GCC/Clang oriented; MSVC /std:c++20 needs no flag but no MSVC-specific tutorial was found. Whether plain /std:c++23 is accepted by the installed VS was not confirmed on the docs page.
- D04: CTAD still reference-only (S008). S021's four-form table was an image (unreadable).
- D06: constinit and `if consteval` only reference-level (S008, S022).
- D11: no benchmark; uses_allocator propagation mechanism not in a tutorial. S006 Chapter 10 relation to pmr still inferred from file names.
- Conflict: S017 (book) names pmr resources loosely; S012 standard names win.
- Repos (S004-S006): READMEs, a few sources and file lists only; S006 chapter themes inferred from file names. A deeper read of selected source files (without copying) can be requested.
- C++23 items (deducing this, std::expected, move_only_function, std::generator, ranges::to) are outside MSVC /std:c++20; treat as previews until compiler support is verified for the lab setup.
- isocpp.org FAQ pages on exceptions, inheritance and constructors were fetched but not read; not used.
- Conflicts: "universal reference" (Meyers) vs "forwarding reference" (standard); singleton advice differs (S004 shows raw singleton, S013 I.3 says avoid, S006/S005 show many variants); see source summaries.
- Existing cpp-concurrency summaries (topics/cpp-concurrency_collection/sources/S001-S031) were consulted only to avoid duplication; the new block cites its own sources.
