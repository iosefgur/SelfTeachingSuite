---
id: S023
title: "cppreference.com — Function template; Class template"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/function_template ; https://en.cppreference.com/w/cpp/language/class_template"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Templates & concepts", "Compilation model: headers, ODR, modules"]
---
## Overview
Reference pages for function and class templates: syntax, implicit and explicit instantiation, `extern template`, argument deduction, explicit template arguments, overloading templates with non-templates, and what must be visible where. Explains (directly for class templates, by implication for function templates) why template definitions normally live in headers.

## Key concepts
- **Syntax** — `template<typename T> void f(T);`, C++20 `requires` clause, abbreviated `void h(auto x);` (= `template<class T> void h(T)`); class templates `template<class T> struct X { ... };`. `export template` was removed in C++11.
- **A template is not code** — "not a type, or a function"; no code is generated until instantiation with concrete arguments.
- **Implicit instantiation** — when a call/address-of needs a function, or a complete type of a class specialization is needed (creating an object; a pointer `Z<char>*` does not instantiate). **Class members are instantiated only when used**, so unused members may even be undefined.
- **Definition visibility** — instantiation needs the definition; a declared-but-undefined class template gives an incomplete type. Hence the usual practice: definitions in headers.
- **Explicit instantiation definition** — `template void f<double>(double);` / `template struct Z<double>;` forces one instantiation; at most once per program (NDR).
- **Explicit instantiation declaration** (C++11) — `extern template void f<int>(int);` / `extern template class Widget<int>;` suppresses implicit instantiation in that TU; one `.cpp` provides the definition → less compile time, and allows keeping a template's definition in a `.cpp` for a fixed set of types. Missing definition → link error.
- **Argument deduction** — from call arguments (or target type when taking an address); runs after name lookup (incl. ADL), before overload resolution. Explicit arguments (`convert<int>(d)`) can be combined with deduction of the rest.
- **Overloading** — templates and non-templates overload; a non-template is preferred on an exact tie (general overload-resolution rule, not stated on the pages read — corroborate); explicit specializations don't participate in overload resolution (only primary templates do) — a common surprise; partial ordering picks the most specialized template (`f(const T*)` over `f(T*)` over `f(T)`).
- **CTAD (C++17)** — class template arguments deduced from constructor arguments (`std::pair p(1, 2.0);`) — page only links to it; corroborate with the CTAD page.

## Definitions
| Term | Definition |
|---|---|
| Specialization | A particular instance of a template for given arguments (e.g. `Z<int>`). |
| Explicit instantiation | Programmer-requested instantiation (`template ...;`) or suppression (`extern template ...;`). |
| Template argument deduction | Compiler inference of template arguments from function arguments. |
| CTAD | Class template argument deduction. |

## Worked examples
1. **Implicit instantiation:** `f<double>(1);` → `f<double>`, `f<>('a');` → `f<char>`, `f(7);` → `f<int>`, `void (*pf)(std::string) = f;` → `f<std::string>`.
2. **Lazy members:** `template<class T> struct Z { void f() {} void g(); };` — `Z<char>* p; p->f();` instantiates `Z<char>` and `f` only; `g` never needs a definition.
3. **`extern template` in a header:** `// widget.h: template<class T> class Widget {...}; extern template class Widget<int>;` and `// widget.cpp: template class Widget<int>;`.
4. **Specialization vs overload surprise:** `template<class T> void f(T); template<> void f(int*); template<class T> void f(T*); f(new int(1));` → calls the `f(T*)` overload, not the `int*` specialization.
5. **Explicit + deduced arguments:** `template<typename To, typename From> To convert(From f); int i = convert<int>(d);`.

## Common misconceptions / pitfalls
- "Put the template declaration in the .h and the definition in the .cpp like a normal function" — causes undefined-reference link errors unless explicitly instantiated for every used type.
- "Every member of a class template must compile for every T" — only members actually used are instantiated.
- "An explicit specialization is an overload" — it isn't considered during overload resolution.
- "Templates bloat code automatically" — one instantiation per distinct argument set; `extern template` controls where.

## Notable quotes (≤ 2, attributed, with page/section)
- "A function template by itself is not a type, or a function." — cppreference, Function template (Instantiation).

## Conflicts with other sources
None.

## Usefulness for teaching
Core reference for template basics (subtopic 10) and the "templates in headers" part of subtopic 18. Intermediate–advanced. Pair with S022 for the gentle introduction and S010 for concepts.
