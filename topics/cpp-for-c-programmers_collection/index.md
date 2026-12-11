# C++ for C programmers — Source Index
Updated: 2026-12-11 (round 3: RR-001..RR-006, S033–S038 added)

Audience: experienced C developers (pointers, manual memory, preprocessor, build tools) moving to modern C++ (C++17/20, notes on C++23).
`library/` was empty during rounds 1–2 — those sources are web/official docs. No books were summarized from full text (A Tour of C++, 3rd ed., was only identified via the publisher/author page; see Gaps).

## Sources
| ID | Title | Type | Reliability | Subtopics |
|---|---|---|---|---|
| S001 | C++ Core Guidelines (Stroustrup & Sutter, eds.) | docs | A | 1, 2, 4, 5, 6, 8, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20 |
| S002 | Standard C++ FAQ (isocpp.org): mixing C and C++; references; freestore; virtual functions | docs | A | 1, 2, 6, 11, 12, 17 |
| S003 | Bjarne Stroustrup's FAQ | web | B | 1, 6 |
| S004 | Microsoft Learn: Welcome back to C++ – Modern C++ | docs | A | 1, 4, 5, 6, 7, 8, 9, 13, 14, 19 |
| S005 | Microsoft Learn: Modern C++ best practices for exceptions and error handling | docs | A | 4, 13 |
| S006 | cppreference: RAII; rule of three/five/zero | docs | A | 4, 5, 19 |
| S007 | cppreference: std::unique_ptr; std::shared_ptr | docs | A | 5, 6, 17, 19 |
| S008 | cppreference: std::basic_string_view; Containers library | docs | A | 7, 8, 9, 16, 19 |
| S009 | cppreference: Lambda expressions; Operator overloading | docs | A | 5, 9, 12, 17 |
| S010 | cppreference: Constraints and concepts | docs | A | 10 |
| S011 | cppreference: reinterpret_cast (type aliasing); Object lifetime | docs | A | 7, 15, 16 |
| S012 | cppreference: Language linkage | docs | A | 3, 17, 18 |
| S013 | cppreference: Definitions and ODR; Modules | docs | A | 10, 18 |
| S014 | cppreference: std::expected | docs | A | 13 |
| S015 | cppreference: Concurrency support library | docs | A | 19 |
| S016 | cppreference: Namespaces; Structured binding declaration | docs | A | 3, 8, 14, 18 |
| S017 | LearnCpp.com: TOC + lessons 11.1, 22.1, 25.6 | web | B | 2, 3, 5, 6, 7, 9, 10, 11, 12, 14 |
| S018 | Clang docs: AddressSanitizer; UndefinedBehaviorSanitizer | docs | A | 16, 20 |
| S019 | GCC Manual: Warning Options (now fully read) | docs | A | 15, 16, 20 |
| S020 | Wikipedia: Compatibility of C and C++ | web | B | 1, 14, 16, 18 |
| S021 | cppreference: Default arguments | docs | A | 3, 11, 18 |
| S022 | LearnCpp.com: 11.5 Default arguments; 11.6 Function templates | web | B | 3, 10 |
| S023 | cppreference: Function template; Class template | docs | A | 10, 18 |
| S024 | cppreference: std::thread; std::condition_variable (+ pthreads→std mapping table) | docs | A | 17, 19 |
| S025 | Clang docs: ThreadSanitizer | docs | A | 19, 20 |
| S026 | ESP-IDF Programming Guide: POSIX Threads Support (std threading on pthreads) | docs | A | 17, 19 |
| S027 | cppreference: std::optional; std::variant | docs | A | 13, 14, 16 |
| S028 | UAF CS 301 notes (Lawlor): Function pointers, and Methods in C and Assembly | web | B | 11, 17 |
| S029 | Microsoft C++ Team Blog (Sy Brand): The Performance Benefits of Final Classes | web | B | 11, 20 |
| S030 | Arthur O'Dwyer blog: When can the C++ compiler devirtualize a call? | web | C | 11 |
| S031 | cppreference: static_cast; dynamic_cast; Explicit type conversion (C-style casts, const_cast) | docs | A | 5, 11, 15, 16 |
| S032 | GCC Manual: Options Controlling C++ Dialect | docs | A | 11, 14, 15, 20 |
| S033 | C/C++ interop: standard-layout, trivially copyable, exceptions at C boundaries (cppreference; isocpp FAQ; MS Learn) | docs | A | 4, 16, 17, 18 |
| S034 | MSVC /W4, /permissive-, /fsanitize=address, /analyze; clang-tidy check families | docs | A | 15, 16, 20 |
| S035 | GCC -fdevirtualize/-fwhole-program/-flto; Clang LTO Visibility | docs | A | 11, 20 |
| S036 | cppreference: basic_string (+c_str), span, algorithms, ranges | docs | A | 7, 8, 9, 17 |
| S037 | cppreference: Access specifiers; Derived classes | docs | A | 4, 11 |
| S038 | Core Guidelines T.40 + cppreference Lambda (function objects vs function pointers) | docs | A | 9, 10, 11 |

(Subtopic numbers refer to the Draft subtopics list below.)

## Draft subtopics
1. C vs C++ differences & compatibility pitfalls
2. References & const-correctness
3. Function overloading, default arguments & namespaces
4. Classes, constructors/destructors & RAII
5. Copy/move semantics & rule of 0/3/5
6. Dynamic memory: new/delete vs malloc/free & smart pointers (unique_ptr, shared_ptr, weak_ptr)
7. Strings: std::string & string_view vs char*
8. STL containers & span
9. Iterators, algorithms & lambdas
10. Templates & concepts (generic programming)
11. Inheritance, virtual functions & vtables (vs C function-pointer tables)
12. Operator overloading
13. Error handling: exceptions, error codes, optional/expected
14. Modern language features (enum class, constexpr, auto, structured bindings, range-for, nullptr, brace init)
15. Casts: named casts vs C casts
16. Undefined behaviour, aliasing & object lifetime (type punning, strict aliasing)
17. Interoperating with C (extern "C", headers, ABI)
18. Compilation model: headers, ODR, inline, modules
19. Concurrency basics (std::thread/jthread, mutex, atomic vs pthreads)
20. Tooling: warnings, sanitizers, Core Guidelines

## Coverage matrix
| Subtopic | Sources | Examples? | Status (ok / thin / conflict) |
|---|---|---|---|
| 1 C vs C++ differences | S003, S020, S001 (CPL), S004, S002 | yes (S003, S020) | ok |
| 2 References & const-correctness | S002, S001 (Con, ES.50), S017 (TOC only) | yes (S002) | ok (const-correctness: rules, few worked examples) |
| 3 Overloading, default args, namespaces | S021, S022, S017 (11.1), S016, S012, S001 (SF.7) | yes (S021, S022) | ok |
| 4 Classes, ctors/dtors, RAII | S006, S004, S001, S005 | yes (S006) | ok |
| 5 Copy/move, rule of 0/3/5 | S006, S001, S017 (22.1), S004, S007, S009, S031 | yes (S006, S017) | ok |
| 6 new/delete vs malloc, smart pointers | S007, S002, S001 (R), S004, S017, S003 | yes (S007, S017) | ok |
| 7 std::string / string_view vs char* | S008, S004, S011, S017 (TOC) | yes (S008, S011) | ok (S036 adds string API and c_str invalidation) |
| 8 STL containers & span | S008, S004, S016, S001 | yes | ok (S036: span extent/subspan) |
| 9 Iterators, algorithms & lambdas | S009, S004, S008 | yes (S009, S004) | ok (S036 algorithms/ranges overview; S038 function objects) |
| 10 Templates & concepts | S023, S022, S010, S013, S001 (T names) | yes (S023, S022, S010) | ok |
| 11 Inheritance, virtual functions, vtables | S002, S017 (25.6), S028, S029, S030, S031, S021, S032, S001 | yes (S028, S029) | ok (S035 A-rated devirtualization docs, S037 default access) |
| 12 Operator overloading | S009, S002, S017 (TOC) | yes (S009) | ok |
| 13 Error handling | S005, S014, S027, S001 (E), S004 | yes (S005, S014, S027) | conflict (emphasis: exceptions-first vs value-based/no-exception policies) |
| 14 Modern language features | S004, S001, S016, S020, S027, S032, S017 (TOC) | yes (S004, S016) | ok (enum class/constexpr mostly rule-level) |
| 15 Casts | S031, S001 (ES.48–ES.50), S011, S032, S019 | yes (S031) | ok |
| 16 UB, aliasing, lifetime | S011, S001, S018, S019, S020, S008, S027, S031 | yes (S011) | ok |
| 17 Interop with C | S002, S012, S001 (CPL.3), S007, S009, S024, S026, S028 | yes | ok (S033 added: layout/trivially copyable/exceptions at boundary) |
| 18 Compilation model, ODR, modules | S013, S023, S021, S001 (SF), S020, S016, S012 | yes (S013, S023) | ok |
| 19 Concurrency basics | S015, S024, S025, S026, S001 (CP), S006, S007, S004, S008 | yes (S024) | ok (pthreads mapping table is our synthesis from S024/S015/S026) |
| 20 Tooling | S018, S019, S025, S032, S029, S001 | yes (S018, S025) | ok (S034 adds MSVC + clang-tidy families) |

## Gaps
- **ABI & layout (17)** (round 3, S033): remaining caveat — no fetched page explicitly states standard-layout == C struct ABI; exception-into-C being UB rests on Microsoft guidance + noexcept->terminate, ISO wording not read.
- **Concurrency mapping (19)**: no single source maps pthreads → std; the table in S024 combines S024/S015 (C++ side) and S026 (pthread side, platform-specific ESP-IDF doc). Items flagged "corroborate": `std::ref` for thread args, `std::thread` destructor → `std::terminate` (standard behaviour, not on the page excerpt read), ASan/TSan incompatibility.
- **std::optional details (13)**: `value()`/`operator*` error behaviour and C++26 `optional<T&>` status not confirmed from the page excerpt (flagged in S027).
- **Devirtualization (11)**: S035 now gives A-rated GCC/Clang docs (LTO, speculative, whole-program, LTO visibility); Clang `-fwhole-program-vtables` flag text itself not read; no source measures virtual vs C function-pointer call cost.
- **const_cast (15)**: dedicated cppreference page not fetched; covered via S031 summary + S001 ES.50.
- **Tooling (20)**: S034 covers MSVC flags and clang-tidy families; only the first ~25 names per family read; `.clang-tidy` usage not covered.
- **Minor thin spots**: span constructors (not on fetched page), CTAD (only mentioned in S023). Function-object inlining is sourced from the library book (S038).
- **Books** (rounds 1–2; the library now holds A Tour of C++, used in S038 only): A Tour of C++ (3rd ed., Stroustrup, Addison-Wesley 2022) identified from https://www.stroustrup.com/tour3.html but its TOC PDF was not read — no content summarized.
- **Not accessible**: MIT OCW 6.S096 Lecture 4 PDF (text not extractable); UVA CSO1 vtable notes (https://www.cs.virginia.edu/luther/CSO1/S2022/vtable.html) returned HTTP 403.
- **Conflict (13)**: S004/S005 present exceptions as the default; S001 E.25–E.28, S014 and S027 support no-exception / value-based error handling. Teach as a design decision.
- **Minor counting difference (11)**: virtual-call cost "two extra fetches" (S002) vs "three operations vs two for indirect call" (S017).
- **Resolved in round 2**: default arguments (S021, S022); template basics (S022, S023); vtables vs C function-pointer tables and devirtualization (S028–S030, S032); named casts (S031, S032); GCC -Wshadow/-Wconversion (S019 extended); ThreadSanitizer (S025); std::optional/std::variant (S027).

- **Resolved in round 3**: RR-001..RR-006 (S033–S038); caveats above.
