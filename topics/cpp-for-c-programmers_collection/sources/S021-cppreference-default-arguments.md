---
id: S021
title: "cppreference.com — Default arguments"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/default_arguments"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Function overloading, default arguments & namespaces", "Inheritance, virtual functions & vtables", "Compilation model: headers, ODR, modules"]
---
## Overview
The full language rules for default arguments: which parameters may have them, how they accumulate over redeclarations, ODR requirements across translation units, what expressions they may use, and surprising interactions with virtual functions, function pointers and out-of-class member definitions. Precise enough for tricky exam questions.

## Key concepts
- **Trailing only** — once a parameter has a default, every later parameter must have one too (or be a parameter pack). `int x(int = 1, int);` is an error.
- **Evaluated at each call** — the default expression is evaluated every time the argument is omitted; names in it are looked up at the declaration.
- **Redeclarations (same scope)** — a later declaration may *add* defaults for earlier parameters; it may never *redefine* one, even with the same value. At a call, the visible defaults are the union of all declarations seen so far. An inner-scope redeclaration does not inherit outer defaults.
- **ODR / translation units** — for inline functions, the accumulated defaults must be the same at the end of every TU; for non-inline namespace-scope functions, defaults must match where present, though some TUs may omit them (C++20 wording).
- **Forbidden in defaults** — other parameters (`int f(int a, int b = a);` error; `sizeof a` OK since unevaluated), local variables (unless unevaluated), `this`, non-static members (with narrow exceptions).
- **Virtual functions** — an overrider does *not* inherit the base's defaults; the default used is chosen by the **static type** of the object expression, while the function body is chosen dynamically.
- **Not part of the function type** — `int f(int = 0);` has type `int(int)`; `int (*p)() = &f;` is an error; defaults are not allowed on function pointer declarations, references-to-function, or typedefs.
- **Out-of-class member definitions** — for non-template classes, the definition may add defaults (not repeat in-class ones); if that turns a constructor into a default/copy/move constructor, ill-formed. Class templates: all defaults in the initial declaration.
- **Operators** — only `operator()` and (C++23) `operator[]` may have default arguments.
- **Lexing trap** — `void f(int*=0);` fails because `*=` is one token; write `int* = 0`.

## Definitions
| Term | Definition |
|---|---|
| Default argument | Expression used for an omitted trailing argument at a call. |
| Static type | Declared type of an expression (e.g. `Base&`), known at compile time. |

## Worked examples
1. **Adding a default later:** `void f(int, int); void f(int, int = 7); f(3);` → calls `f(3, 7)`.
2. **Virtual + defaults:** `struct Base { virtual void f(int a = 7); }; struct Derived : Base { void f(int a) override; }; Derived d; Base& b = d; b.f();` → calls `Derived::f(7)`; `d.f();` → error, no default in `Derived`.
3. **Function pointer:** `int f(int = 0); int (*p1)(int) = &f; /* OK */ int (*p2)() = &f; /* error */`.
4. **Out-of-class default makes a default ctor:** `class C { C(int arg); }; C::C(int arg = 1) {}` → ill-formed.

## Common misconceptions / pitfalls
- "A default can refer to an earlier parameter (`b = a`)" — no.
- "Repeating the same default in the header and the .cpp definition is fine" — redefinition error.
- "Overriders use their own default when called via base reference" — static type's default is used.
- "Defaults are part of the signature, so I can overload on them" — they're not part of the type.
- "C-style function pointers keep the defaults" — they don't.

## Notable quotes (≤ 2, attributed, with page/section)
- "A default argument is evaluated each time the function is called with no argument for the corresponding parameter." — cppreference, Default arguments.

## Conflicts with other sources
- S022 (LearnCpp) says a default "can't be redeclared in the same translation unit"; this page says a later declaration may *add* a default for a parameter that didn't have one, but not redefine an existing one — consistent, but S022's phrasing is simpler. Teach the precise rule.

## Usefulness for teaching
Authoritative rules for the default-arguments part of subtopic 3; the virtual/static-type rule links to subtopic 11. Intermediate–advanced.
