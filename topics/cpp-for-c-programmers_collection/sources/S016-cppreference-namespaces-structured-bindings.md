---
id: S016
title: "cppreference.com — Namespaces; Structured binding declaration (since C++17)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/namespace ; https://en.cppreference.com/w/cpp/language/structured_binding"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Function overloading, default arguments & namespaces", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Compilation model: headers, ODR, modules", "STL containers & span"]
---
## Overview
Two language-reference pages: namespaces (the C++ replacement for C's prefix-naming conventions and file-scope `static`) and structured bindings (C++17 decomposition of structs/pairs/arrays into named variables, used constantly with maps and multi-value returns).

## Key concepts
### Namespaces
- Named namespaces can be reopened in multiple blocks/files; members can be defined outside with qualified names from an enclosing namespace. `::name` refers to the global namespace.
- Nested shorthand `namespace A::B::C {}` (C++17).
- **Inline namespaces** (C++11) — members act as members of the enclosing namespace; used for library versioning (`lib::f` → `lib::v2::f`) and by `std::literals`.
- **Unnamed namespaces** — internal linkage (since C++11); the preferred replacement for file-local `static` functions/variables in C.
- **using-declaration** (`using A::g;`) brings one name; **using-directive** (`using namespace A;`) makes all names visible for unqualified lookup (doesn't prevent conflicts).
- **Namespace alias**: `namespace fs = std::filesystem;`.
- **ADL** (argument-dependent lookup) — function names are also looked up in the namespaces of the arguments' types (why `std::cout << x` finds `std::operator<<`); hidden friends found only via ADL.
- Avoid `using namespace` at global scope in headers (Core Guidelines SF.7).
### Structured bindings
- `auto [a, b] = expr;` introduces names bound to elements of a hidden object `e`. `auto&`/`const auto&` make `e` a reference (no copy).
- Three cases: arrays; tuple-like types (`std::pair`, `std::tuple`, via `tuple_size`/`get`); plain structs (public non-static data members in declaration order).
- C++20: can be captured by lambdas. C++26: attributes, use as a condition, packs (`auto [first, ...rest]`).

## Definitions
| Term | Definition |
|---|---|
| Internal linkage | Name visible only within its translation unit. |
| ADL / Koenig lookup | Lookup of unqualified function names in the namespaces associated with the argument types. |
| Structured binding | Declaration introducing several names for subobjects of one object. |

## Worked examples
1. **C `static` → unnamed namespace:** `static int counter;` becomes `namespace { int counter = 0; void helper() { ++counter; } }`.
2. **C prefix naming → namespaces (our framing):** `mylib_init()` / `mylib_free()` → `namespace mylib { void init(); void free(); }`, called as `mylib::init()`.
3. **Versioning with inline namespace:** `namespace lib { inline namespace v2 { void f(); } namespace v1 { void f(); } }` — `lib::f()` calls v2.
4. **Map iteration:** `for (const auto& [name, age] : ages) std::cout << name << " is " << age;`.
5. **Insert result:** `if (auto [it, inserted] = s.insert("Hello"); inserted) ...` — combines with C++17 if-with-initializer.
6. **Struct decomposition:** `struct C { int x, y; }; auto [p, q] = C{1, 2};`.

## Common misconceptions / pitfalls
- "`using namespace std;` in a header is harmless" — leaks into every includer.
- "`auto [a,b] = s;` makes a/b references to s's members" — it copies `s` into a hidden object first unless you write `auto&`.
- "Unnamed namespaces are the same as a named one only I use" — they give internal linkage like `static`.
- "Namespaces affect the C symbol of `extern "C"` functions" — no (see S012).

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
None.

## Usefulness for teaching
Namespaces part of the "functions & names" lesson and structured bindings part of the "modern syntax" lesson. Easy–intermediate. Default arguments not covered here (gap; see S017 lesson pointer 11.5).
