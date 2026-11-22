---
id: S009
title: "cppreference.com — Lambda expressions; Operator overloading"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/lambda ; https://en.cppreference.com/w/cpp/language/operators"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Iterators, algorithms & lambdas", "Operator overloading", "Interoperating with C", "Copy/move semantics & rule of 0/3/5"]
---
## Overview
Two pages on function objects and user-defined operators. A lambda is just a compiler-generated class with an overloaded `operator()`, so the two pages teach well together. Both are reference-dense; key points and the C-relevant parts are extracted here.

## Key concepts
### Lambdas (C++11+)
- A lambda expression creates a **closure**: an object of a unique unnamed class whose `operator()` holds the body; by-copy captures become data members.
- Captures: `[=]` copy all used, `[&]` reference all used, `[x]`, `[&x]`, `[this]`, `[*this]` (C++17), init-capture `[x = expr]` (C++14, allows move-only types: `[p = std::move(p)]`).
- `operator()` is `const` by default; `mutable` allows modifying the closure's own copies (not the originals).
- Generic lambdas (`auto` params, C++14); explicit template params `[]<typename T>(T x)` (C++20); `constexpr` implicitly when possible (C++17); `static` lambdas (C++23).
- **Captureless lambdas convert to plain function pointers** — so they can be passed to C APIs like `qsort` or `pthread_create`-style callbacks; a capturing lambda cannot.
- Statics/globals are not captured, used directly. Implicit `this` capture via `[=]` deprecated in C++20.
- **Closures do not extend lifetimes** of objects captured by reference → dangling if the closure outlives them.
### Operator overloading
- `a @ b` resolves to `a.operator@(b)` or `operator@(a, b)`; at least one operand must be a class/enum type.
- Must be members: `=`, `()`, `[]`, `->`. Stream `<<`/`>>` must be non-members. Symmetric binary arithmetic usually non-member (so conversions apply to both sides).
- Cannot overload `::`, `.`, `.*`, `?:`; cannot invent operators; precedence/arity fixed. Overloaded `&&`/`||` lose short-circuiting.
- Canonical forms: assignment returns `T&` (`*this`), handles self-assignment, move-assign `noexcept`; copy-and-swap `T& operator=(T other)`; implement `+=` as member then `+` as `friend X operator+(X lhs, const X& rhs) { lhs += rhs; return lhs; }`; prefix `++` returns `X&`, postfix takes dummy `int` and returns old value by value; `operator[]` const and non-const overloads (C++23: deducing `this`, multi-arg `v[i,j]`); `operator<` with `std::tie` for lexicographic order; C++20 `operator<=>` can be defaulted.
- Overloads should behave like the built-ins.

## Definitions
| Term | Definition |
|---|---|
| Closure | The function object produced by evaluating a lambda expression. |
| Capture-default | `=` or `&` at the start of a capture list. |
| Function object (functor) | Any object with `operator()`. |
| Three-way comparison | `operator<=>` (C++20) returning an ordering; can generate `<, <=, >, >=`. |

## Worked examples
1. **Init-capture:** `int x = 4; auto y = [&r = x, x = x + 1]() -> int { r += 2; return x * x; }();` → `::x` becomes 6, `y` is 25.
2. **mutable semantics:** nested `mutable` lambdas with mixed copy/reference captures print `123` then `234` — good trace-the-output exercise.
3. **Captureless lambda as C callback (our illustration):** `qsort(arr, n, sizeof(int), [](const void* a, const void* b){ return *static_cast<const int*>(a) - *static_cast<const int*>(b); });` — note the subtraction comparator can overflow for extreme values; prefer `(x > y) - (x < y)`.
4. **Dangling capture (our illustration):** `auto bad() { int local = 42; return [&]{ return local; }; }` → UB when called.
5. **Function object:** `struct Linear { double a, b; double operator()(double x) const { return a*x + b; } }; Linear f{2,1}; f(1) == 3.0`.
6. **Fraction class** overloading `*=`, `*`, `==`, `!=`, `<<`.

## Common misconceptions / pitfalls
- "Lambdas are heap-allocated closures like in GC languages" — a lambda is a value of a class type; no allocation unless stored in `std::function` (not covered here — corroborate).
- "Any lambda can be passed as a C function pointer" — only captureless ones.
- "`[=]` copies `this`'s members" — it captured `this` (pointer) implicitly, deprecated C++20.
- "Overloaded `&&` short-circuits" — it doesn't.
- "I can define `operator**`" — no new operators.
- "Postfix and prefix ++ are interchangeable for performance" — postfix returns a copy.

## Notable quotes (≤ 2, attributed, with page/section)
- "The C++ closures do not extend the lifetimes of objects captured by reference." — cppreference, Lambda expressions (Notes / dangling references).
- Overloaded operators "are expected to behave as similar as possible to the built-in operators." — cppreference, operator overloading.

## Conflicts with other sources
None found.

## Usefulness for teaching
Lambdas lesson (algorithms + callbacks into C) and operator overloading lesson. Good trace-output questions. Intermediate–advanced.
