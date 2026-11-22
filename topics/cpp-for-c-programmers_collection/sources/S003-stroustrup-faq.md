---
id: S003
title: "Bjarne Stroustrup's FAQ"
authors: "Bjarne Stroustrup"
type: web
location: "https://www.stroustrup.com/bs_faq.html (sections on C/C++ compatibility, learning C first, C with Classes, malloc vs new, performance) — first ~100k characters read"
published: "unknown (continuously updated personal FAQ)"
accessed: 2026-11-20
reliability: B
subtopics: ["C vs C++ differences & compatibility pitfalls", "Dynamic memory: new/delete vs malloc/free & smart pointers"]
---
## Overview
The personal FAQ of C++'s designer. Answers high-level questions about the language's relationship to C, whether to learn C first, the history ("C with Classes"), and efficiency. Useful for the "mindset" opening lesson and for concrete C-valid/C++-invalid snippets. Rated B (known expert, personal site) rather than A (not a standard/official doc).

## Key concepts
- **C is not a strict subset of C++** — but C++ supports every technique C does with the same time/space efficiency; well-written C is usually also C++ (the common subset).
- **Concrete incompatibilities** listed:
  - Calling an undeclared function: poor style in C, illegal in C++ (`double sq2 = sqrt(2);` without `<math.h>`).
  - `sizeof('a')` is `sizeof(int)` in C but `1` in C++ (character literals are `char` in C++) — a *silent* difference.
  - `void f();` means "unspecified arguments" in (pre-C23) C but "no arguments" in C++, so `f(2)` is invalid C++.
  - Implicit `void*` → `T*` conversion (`int* pi = pv;`) is valid C but not C++.
  - C++ keywords used as identifiers (`int class = 2; int virtual = 3;`) are valid C, errors in C++.
- **Learning C first is not necessary** — the common subset is easier than "all of C".
- **History** — "C with Classes" (1979) was a C dialect and the direct ancestor of C++; its preprocessor (Cpre/Cfront lineage) translated to C.
- **Allocation** — `malloc(size_t)` cannot check that "enough" memory was requested for the type; C++ allocation should use `new` (which knows the type and runs constructors).
- **Performance** — C++ programs can be written with the same run-time/space efficiency as C; differences in "Hello world" binary size come from library choices, not the language.

## Definitions
| Term | Definition |
|---|---|
| Common subset | Code that is valid and means the same in both C and C++. |
| C with Classes | Stroustrup's 1979 C dialect that evolved into C++. |

## Worked examples
1. `int s = sizeof('a');` — compile as C and as C++ and print: 4 (typical) vs 1.
2. `void* pv = malloc(10*sizeof(int)); int* pi = pv;` — compiles as C, error in C++; C++ fix is `static_cast<int*>(pv)` or better `std::vector<int>`/`new int[10]`.
3. `void f(); … f(2);` — C accepts (pre-C23), C++ rejects.

## Common misconceptions / pitfalls
- "C++ is a superset of C, so any C compiles as C++" — false (examples above).
- "You must learn C before C++" — Stroustrup says no.
- "C++ is inherently slower/bigger than C" — not inherent; depends on library/feature use.

## Notable quotes (≤ 2, attributed, with page/section)
- "The common subset of C and C++ is easier to learn than C." — Stroustrup, FAQ (Should I learn C before C++?).
- "Calling an undeclared function is poor style in C and illegal in C++." — Stroustrup, FAQ (Is C a subset of C++?).

## Conflicts with other sources
- None found. Note: C23 changed `void f();` to mean "no parameters" in C too (S020 mentions "before C23"); teach the pre-C23 difference as the common legacy case.

## Usefulness for teaching
Opening lesson on C vs C++ differences; ideal source of "does this compile in C++?" questions. Easy. Does not cover realloc specifically (see S002).
