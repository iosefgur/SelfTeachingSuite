---
id: S012
title: "cppreference.com — Language linkage"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/language_linkage"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Interoperating with C", "Compilation model: headers, ODR, modules", "Function overloading, default arguments & namespaces"]
---
## Overview
Precise rules for `extern "C"` / `extern "C++"`: what language linkage controls, syntax, how it interacts with namespaces, overloading and function types, and the `__cplusplus` header pattern. Complements the practical FAQ in S002.

## Key concepts
- **What linkage covers** — calling convention, name-mangling algorithm and other requirements to link with another language. Only `"C++"` (default) and `"C"` are guaranteed.
- **Syntax** — `extern "C" { declarations }` (block) or `extern "C" declaration`. Only at namespace scope; braces do **not** create a scope; innermost specification wins.
- **Implied extern** — a declaration directly in `extern "C" int x;` is a declaration only, but `extern "C" { int x; }` is a definition.
- **Conflicts** — redeclaring with a different linkage is ill-formed; a later redeclaration without a spec inherits the linkage (`extern "C" int g(); int g();` OK). `static` + `extern "C"` conflicts.
- **Namespaces don't separate C names** — `extern "C"` declarations of the same name in different namespaces refer to the same entity (e.g. `extern "C" int f();` globally and in `namespace A` → same function; defining twice is an error).
- **Class members inside `extern "C"`** keep C++ linkage.
- **Function-type linkage** — standard says C and C++ function types differ, but in practice (all major compilers except Oracle Studio) they are the same type; you cannot overload on linkage alone.
- **Shared headers** — `extern "C"` is not valid C, so guard with `#ifdef __cplusplus`.
- Not covered: exceptions crossing `extern "C"` boundaries; actual mangling schemes.

## Definitions
| Term | Definition |
|---|---|
| Language linkage | Property of function types and external-linkage names determining cross-language linking conventions. |
| Name mangling | Compiler encoding of names+types into symbols; disabled (C-style) for `extern "C"` names. |

## Worked examples
1. **Calling a C/POSIX function:** `extern "C" { int open(const char* path_name, int flags); } int fd = open("test.txt", 0);`.
2. **Exporting a C-callable callback written in C++:** `extern "C" void handler(int) { std::cout << "Callback invoked\n"; }` — body can use C++.
3. **Header guard:** `#ifdef __cplusplus extern "C" int foo(int,int); #else int foo(int,int); #endif`.
4. **Namespace collision:** `extern "C" { int g() { return 1; } } namespace A { int g() { return 1; } }` → error: redefinition.

## Common misconceptions / pitfalls
- "`extern "C"` makes code compile as C" — it only changes linkage; the body is still C++.
- "`extern "C"` functions can be overloaded" — no (one C symbol per name).
- "Putting a C function in a namespace gives it a distinct symbol" — not with C linkage.
- "`extern "C" { ... }` introduces a scope" — it doesn't.

## Notable quotes (≤ 2, attributed, with page/section)
none recorded.

## Conflicts with other sources
None; consistent with S002.

## Usefulness for teaching
Main reference for the C-interop lesson, precise enough for tricky exam items. Intermediate. Gap: ABI topics (struct layout, standard-layout types, exceptions across C frames) need another source.
