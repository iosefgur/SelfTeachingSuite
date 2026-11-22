---
id: S020
title: "Compatibility of C and C++"
authors: "Wikipedia contributors"
type: web
location: "https://en.wikipedia.org/wiki/Compatibility_of_C_and_C%2B%2B"
published: "unknown (wiki, continuously edited)"
accessed: 2026-11-20
reliability: B
subtopics: ["C vs C++ differences & compatibility pitfalls", "Compilation model: headers, ODR, modules", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Undefined behaviour, aliasing & object lifetime"]
---
## Overview
An encyclopedia article cataloguing constructs that are valid C but invalid C++, and constructs valid in both with different meaning. The most complete single checklist for the "compatibility pitfalls" lesson. Rated B (reputable encyclopedia; corroborate individual claims with S003/S001/cppreference before teaching).

## Key concepts
### Valid C, invalid C++
- Implicit `void*` → `T*` conversion (`int *p = malloc(...)`) — needs a cast in C++.
- Tentative definitions (`int n; int n = 10;` in one file) — OK in C, an ODR error in C++.
- Separate tag namespace allowing `enum Bool {...}; typedef int Bool;` — conflicts in C++.
- `int f();` = unspecified parameters (C before C23) vs no parameters (C++); use `f(void)` for portability.
- Implicit function declarations — invalid in C++ (and in C since C99).
- VLAs (`char buf[n];`), flexible array members (`char bytes[];`), C designated array initializers (`[0] = 'a'`), `restrict`, `int a[static 5]` parameters, compound literals `(struct X){4,6}` — C-only (C++ uses `X{4,6}`; many compilers accept some as extensions).
- `const` objects need not be initialised in C; must be in C++.
- C++ keywords as identifiers (`struct template { int new; };`).
- `goto`/`switch` jumping past an initialised declaration — rejected in C++.
- `longjmp` over frames with non-trivial destructors — UB in C++.
### Valid in both, different meaning
- `'a'` is `int` in C, `char` in C++ (`sizeof 'a'` differs).
- Namespace-scope `const` has internal linkage in C++, external in C.
- `inline` semantics: C requires an `extern` declaration in one TU to emit the out-of-line definition; C++ handles it automatically.
- Plain `int` bit-field signedness: implementation-defined in C, signed in C++ (since C++14).
- `sizeof(T)` where `T` names both an outer `extern int T` and a local `struct T` — `int` in C, the struct in C++.
- `_Bool` (C99) vs built-in `bool`; enum constants `int` in C (pre-C23) vs enum type in C++.

## Definitions
| Term | Definition |
|---|---|
| Tentative definition | C file-scope declaration without initializer that becomes a definition if no other appears. |
| Flexible array member | Last struct member `T m[];` sized at allocation (C99). |
| Compound literal | Unnamed C99 object `(type){initializers}`. |

## Worked examples
1. `struct template { int new; };` — compiles as C, two errors in C++.
2. `const int N = 10;` in a header included by two `.c` files → duplicate symbol in C (external linkage), fine in C++ (internal linkage).
3. Porting `int *p = malloc(n * sizeof *p);` → `auto p = static_cast<int*>(std::malloc(n * sizeof *p));` or better `std::vector<int> p(n);`.
4. `switch (x) { case 1: int y = 2; ... case 2: ... }` → error in C++ (jump past initialisation); wrap the case body in braces.

## Common misconceptions / pitfalls
- "C code always compiles as C++" — dozens of exceptions.
- "If it compiles as both, it means the same" — `sizeof 'a'`, const linkage, inline differ silently.
- "`longjmp` error-handling is fine in C++" — skips destructors (UB) — use exceptions/RAII.
- "Designated initializers are C-only" — C++20 added them, but members must appear in declaration order and array designators aren't allowed (general knowledge; the article section read didn't cover C++20 rules — corroborate).

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
- Consistent with S003. Note the C23 change (`f()` means no parameters in C23) — some older sources (S003) present the difference without the C23 caveat.

## Usefulness for teaching
Checklist and question bank for the compatibility lesson (day 1). Easy–intermediate.
