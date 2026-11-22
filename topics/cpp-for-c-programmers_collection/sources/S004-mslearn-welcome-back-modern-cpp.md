---
id: S004
title: "Welcome back to C++ - Modern C++"
authors: "Microsoft (Microsoft Learn, C++ docs team; author field TylerMSFT)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/cpp/welcome-back-to-cpp-modern-cpp"
published: "2026-05-28 (ms.date)"
accessed: 2026-11-20
reliability: A
subtopics: ["C vs C++ differences & compatibility pitfalls", "Classes, constructors/destructors & RAII", "Dynamic memory: new/delete vs malloc/free & smart pointers", "Strings: std::string & string_view vs char*", "STL containers & span", "Iterators, algorithms & lambdas", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Copy/move semantics & rule of 0/3/5", "Error handling: exceptions, error codes, optional/expected", "Concurrency basics"]
---
## Overview
A one-page tour, written explicitly for people returning to C++ with C-style habits, of the modern features that replace those habits (C++11 onward, plus C++17 `string_view`/`variant`). Each section pairs a "C-style" snippet with its "modern C++" replacement — ideal structure for a C-programmer course.

## Key concepts
- **C compatibility as a double-edged sword** — C++ still permits raw pointers, arrays and NUL-terminated strings; they can be fast but breed bugs. Modern C++ makes them needed "less and less".
- **RAII + smart pointers** — resources (heap memory, file handles, sockets) are owned by an object that acquires in the constructor and releases in the destructor. Three standard smart pointers: `unique_ptr`, `shared_ptr`, `weak_ptr`. Prefer smart pointers; if you must `new`/`delete`, wrap them RAII-style.
- **`std::string` / `std::string_view`** — eliminate most C-string bugs; `string_view` (C++17) for read-only parameters.
- **`std::vector` instead of raw arrays**; `std::map` as the default associative container, `unordered_map` or a sorted vector when performance demands; for C APIs pass `vec.data(), vec.size()`.
- **Algorithms** — `for_each`, `transform`, `find_if`, `sort`, `lower_bound`; parallel versions since C++17; comparators should use strict `<`, ideally as named lambdas.
- **`auto`** — deduces types, especially long iterator types.
- **Range-based `for`** — replaces index loops prone to off-by-one errors.
- **`constexpr` instead of `#define`** for constants.
- **Uniform (brace) initialisation** — works for any type, convenient for containers.
- **Move semantics** — transfer ownership of resources without copying; containers use move constructors when available.
- **Lambdas instead of function pointers** — function pointers are hard to follow and not type-safe; lambdas create function objects inline and can capture context (`[=]` by value).
- **Exceptions** preferred over error codes (details in S005).
- **`std::atomic`** for inter-thread communication.
- **`std::variant` (C++17)** as a type-safe replacement for unions, accessed with `std::visit`.

## Definitions
| Term | Definition |
|---|---|
| Smart pointer | Class that owns heap memory and frees it automatically in its destructor. |
| Function object | Object of a class with `operator()`, callable like a function; lambdas create them. |
| Capture | How a lambda accesses variables of the enclosing scope (`[=]` copy, `[&]` reference). |

## Worked examples
1. **RAII member:** `class widget { std::unique_ptr<int[]> data; public: widget(int size) { data = std::make_unique<int[]>(size); } };` — the array is freed automatically when `widget` leaves scope.
2. **Index loop → range-for:** `for (int i = 0; i < v.size(); ++i) cout << v[i];` becomes `for (auto& num : v) cout << num;`.
3. **Macro → constexpr:** `#define SIZE 10` becomes `constexpr int size = 10;`.
4. **Iterator type → auto:** `map<int,list<string>>::iterator i = m.begin();` becomes `auto i = m.begin();`.
5. **Lambda predicate:** `find_if(begin(v), end(v), [=](int i){ return i > x && i < y; });`.
6. **Brace-init container:** `std::vector<S> v3{ {"Norah", 2.7}, {"Frank", 3.5} };`.

## Common misconceptions / pitfalls
- "Raw arrays are faster than vector" — the doc says to stop using C-style arrays; use `data()` for legacy APIs.
- "`unordered_map` should be the default map" — doc recommends `map` by default and unordered/sorted-vector as optimisations.
- "Function pointers are the natural way to pass behaviour" — lambdas/function objects are type-safe and local.
- "Unions are fine for variant data" — not type-safe; use `std::variant`.

## Notable quotes (≤ 2, attributed, with page/section)
- "Modern C++ code is simpler, safer, more elegant, and still as fast as ever." — Microsoft Learn, intro.

## Conflicts with other sources
- Default associative container: this source says `map` by default; S008 (cppreference) gives unordered containers O(1) average lookup — not a contradiction, but a judgement call worth presenting as such.
- Error handling: strongly pro-exceptions (see S001 E.25–E.28, S014 `std::expected` for alternatives).

## Usefulness for teaching
Excellent overview/roadmap lesson (day 1–2) and "C-style vs modern" paired examples. Shallow on each topic; use deeper sources for details. Easy–intermediate.
