---
id: S031
title: "cppreference.com — static_cast; dynamic_cast; Explicit type conversion (C-style and functional casts, incl. const_cast summary)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/static_cast ; https://en.cppreference.com/w/cpp/language/dynamic_cast ; https://en.cppreference.com/w/cpp/language/explicit_cast"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Casts: named casts vs C casts", "Inheritance, virtual functions & vtables", "Copy/move semantics & rule of 0/3/5", "Undefined behaviour, aliasing & object lifetime"]
---
## Overview
The semantics of each named cast and — most important for C programmers — exactly what a C-style `(T)e` cast does in C++: it silently tries a sequence of named casts and picks the first that fits, which is why it can do dangerous things without warning. `reinterpret_cast` is in S011. (The dedicated `const_cast` page was not fetched; its essentials come from the explicit-cast page.)

## Key concepts
### static_cast — compile-time checked, no run-time check
- Anything `T temp(e);` could do (implicit conversions, explicit constructors): `static_cast<int>(3.14)` → 3; `static_cast<std::vector<int>>(10)` → size-10 vector.
- Reverse/explicit standard conversions: numeric narrowing, `void*` → `T*`, enums ↔ integers (scoped enum → int; int → enum, UB if out of range for an enum without fixed underlying type).
- Base → derived pointer/reference **downcast without a run-time check** — UB if the object isn't really that derived type; not through virtual bases.
- Lvalue → xvalue (`static_cast<T&&>(x)` = what `std::move` does); cast to `void` to discard a value.
- Cannot cast away `const`/`volatile`, cannot convert between unrelated pointer types (needs `reinterpret_cast`).
### dynamic_cast — run-time checked (RTTI)
- Upcast (always OK), **downcast and sidecast** (cross-cast) require a polymorphic source type (≥1 virtual function).
- Failure: pointer form returns `nullptr`; reference form throws `std::bad_cast`. `dynamic_cast<void*>(p)` gives the most-derived object's address.
- Has a run-time cost; needs RTTI (disabled by `-fno-rtti`, see S032); usable in constant expressions since C++20; inside ctors/dtors the object is treated as its current (partially constructed) class.
### C-style and functional casts
- `(T)e` tries in order: `const_cast`, `static_cast` (with extensions), `static_cast`+`const_cast`, `reinterpret_cast`, `reinterpret_cast`+`const_cast` — first viable wins.
- Extension: C-style casts may convert to/from an **inaccessible (private) base** — something no named cast allows.
- Between pointers to incomplete classes, whether it acts as `static_cast` or `reinterpret_cast` is unspecified.
- `T(x)` with one argument ≡ `(T)x`; `T{...}` / `T(a,b)` direct-initialise; C++23 `auto(x)`/`auto{x}` decay-copy.
- Parsing ambiguities ("most vexing parse"): `S w(int(a));` declares a function.
### const_cast (from explicit-cast page; see also S001 ES.50)
- Adds/removes `const`/`volatile` only; modifying an object originally defined `const` through the result is UB.

## Definitions
| Term | Definition |
|---|---|
| Downcast / upcast / sidecast | Base→derived / derived→base / between sibling bases of one object. |
| RTTI | Run-time type information used by `dynamic_cast` and `typeid`. |
| Polymorphic type | Class with at least one virtual function. |
| Most vexing parse | Rule that anything parseable as a declaration is a declaration. |

## Worked examples
1. **static_cast downcast UB:** `struct B {}; struct D : B { B b; }; D d; B& br1 = d; B& br2 = d.b; static_cast<D&>(br1); /* OK */ static_cast<D&>(br2); /* UB */`.
2. **move by cast:** `std::vector<int> v2 = static_cast<std::vector<int>&&>(v0);` → `v0` now empty.
3. **void* from C API:** `int* ni = static_cast<int*>(nv);` (instead of C's implicit conversion).
4. **dynamic_cast pointer:** `Base* b1 = new Base; dynamic_cast<Derived*>(b1)` → `nullptr`; `Base* b2 = new Derived;` → succeeds.
5. **Reference failure:** `Base b; dynamic_cast<Derived&>(b);` throws `std::bad_cast`.
6. **Most vexing parse:** `S w(int(a));` is a function declaration; `S y((int)a);` or `S z{int(a)};` declare objects.

## Common misconceptions / pitfalls
- "A C-style cast in C++ is just a static_cast" — it may silently become `reinterpret_cast` and/or `const_cast`.
- "`static_cast` checks downcasts" — no; only `dynamic_cast` does.
- "`dynamic_cast` works on any class" — needs a polymorphic type for downcasts.
- "Casting away const is OK if I don't write" — removing is allowed; *modifying* an originally-const object is UB.
- "`(void)` cast vs `static_cast<void>`" — both discard; Core Guidelines prefer `std::ignore =` for `[[nodiscard]]` (S001).

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
None; consistent with S001 ES.48–ES.50 and S011.

## Usefulness for teaching
Main source for subtopic 15; dynamic_cast also feeds subtopic 11. Intermediate. Pair with S032 (`-Wold-style-cast`) for a "find and replace your C casts" exercise.
