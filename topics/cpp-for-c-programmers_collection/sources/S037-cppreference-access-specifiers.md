---
id: S037
title: "cppreference: Access specifiers; Derived classes (default base access)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/access ; https://en.cppreference.com/w/cpp/language/derived_class"
published: "unknown (wiki)"
accessed: 2026-12-11
reliability: A
subtopics: ["Classes, constructors/destructors & RAII", "Inheritance, virtual functions & vtables (vs C function-pointer tables)"]
---
## Overview
Answers RR-005. The default access rules for `class`, `struct` and `union` members and for base classes.

## Key concepts
- **Default member access** — `class`: private; `struct`: public; `union`: public.
- **Default base access** — `class D : B` inherits `B` privately; `struct D : B` inherits publicly (the omitted-specifier rule on the Derived classes page). Private base => `D` not convertible to `B&` outside D.
- The only language difference between `struct` and `class` is these defaults (consistent with S002/S017 usage). Convention (not on these pages): `struct` for plain data, `class` for types with invariants.
- Access is a compile-time check on names, not on memory; it does not change layout rules except that mixed access among data members breaks standard-layout (S033).

## Definitions
| Term | Definition |
|---|---|
| Access specifier | `public`, `protected`, `private` label controlling who may name a member |
| Class-key | `class`, `struct` or `union` used in the definition |

## Worked examples
1. `class A : X { class B{}; public: typedef B BB; };` — `A::B y;` error (private), `A::BB x;` OK (cppreference). `X` is a private base because `A` is a `class`.
2. `struct S : Base {}; class C : Base {}; void f(Base&); f(S{});` OK, `f(C{})` error: inaccessible base (illustration from the derived-class page, tool-condensed).

## Common misconceptions / pitfalls
- "`struct` can't have member functions" — it can; a C struct has none, a C++ struct can have everything a class has.
- Forgetting that `class D : B` is private inheritance.

## Notable quotes
- "A class defined with the keyword `class` has private access for its members and its base classes by default." — cppreference, Access specifiers.

## Conflicts with other sources
none found.

## Usefulness for teaching
ST05 (L04), also ST12. Beginner. Fully sufficient to un-flag the [unsourced] statement in L04.
