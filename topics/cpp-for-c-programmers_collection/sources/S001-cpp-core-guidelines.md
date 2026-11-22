---
id: S001
title: "C++ Core Guidelines"
authors: "Bjarne Stroustrup, Herb Sutter (editors); Standard C++ Foundation / contributors"
type: docs
location: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines (sections P, I, F, C, Enum, R, ES, CP, E, Con, T, CPL, SF)"
published: "living document; version read dated 2026-06-14"
accessed: 2026-11-20
reliability: A
subtopics: ["C vs C++ differences & compatibility pitfalls", "References & const-correctness", "Classes, constructors/destructors & RAII", "Copy/move semantics & rule of 0/3/5", "Dynamic memory: new/delete vs malloc/free & smart pointers", "STL containers & span", "Templates & concepts", "Inheritance, virtual functions & vtables", "Error handling: exceptions, error codes, optional/expected", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Casts: named casts vs C casts", "Undefined behaviour, aliasing & object lifetime", "Interoperating with C", "Compilation model: headers, ODR, modules", "Concurrency basics", "Tooling: warnings, sanitizers, guidelines"]
---
## Overview
A large, living set of rules for writing modern C++ (targets C++20; most rules apply to C++17/14/11), edited by the language's creator and the ISO committee chair. Emphasises type safety, resource safety and rules that tools can check. Organised into lettered sections (P philosophy, I interfaces, F functions, C classes, Enum, R resources, ES expressions, Per performance, CP concurrency, E errors, Con constants, T templates, CPL C-style programming, SF source files, SL standard library) plus the GSL support library. The single best "rulebook" for a C programmer to calibrate habits. Only selected sections were read (the page is ~690k characters).

## Key concepts
- **Philosophy (P.1–P.8)** — express ideas in code, not comments; write ISO C++; prefer compile-time to run-time checks; catch errors early; never leak resources (prefer RAII). P.4 names the main holes in static type safety: unions, casts, array decay, range errors, narrowing conversions. P.6 says if you pass a pointer, pass the element count with it. (P section)
- **Ownership (I.11, F.7, R.3)** — raw `T*` / `T&` are *non-owning*; never transfer ownership through a raw pointer. Ordinary functions should take `T*`/`T&`, not smart pointers. Legacy owning pointers can be marked `gsl::owner<T*>`. (I.11, F.7, R.3)
- **Resource management (R.1, R.5, R.10, R.11, R.20–R.24)** — manage resources with RAII; prefer scoped (stack/member) objects to heap; avoid `malloc`/`free` (no ctors/dtors, must not be mixed with new/delete); avoid explicit `new`/`delete` outside resource-managing classes; `unique_ptr` by default, `shared_ptr` only for shared ownership; use `make_unique`/`make_shared`; break `shared_ptr` cycles with `weak_ptr`. (R section)
- **Smart pointer parameters (R.30–R.37)** — pass a smart pointer only to express lifetime semantics: `unique_ptr<T>` by value = "I take ownership"; `unique_ptr<T>&` = "I may reseat it"; `shared_ptr<T>` by value = "I share ownership". R.37 warns about passing references obtained from a global/aliased smart pointer that might be reset mid-call.
- **Classes (C.35, C.46, C.67, C.127, C.128)** — base class destructor must be public+virtual or protected+non-virtual; single-argument constructors `explicit` by default; polymorphic classes should suppress copying (slicing) and use `clone()`; mark overriders with exactly one of `virtual`/`override`/`final`. C.90 says not to rely on `memset`/`memcpy` to initialise/copy class objects. (C section)
- **Rule of zero/five (C.20/C.21)** — avoid defining default operations if you can; if you define or `=delete` any copy, move or destructor, define or delete them all (quoted via S006).
- **Enum.3** — prefer `enum class`: no implicit conversion to `int`, scoped enumerator names.
- **Expressions (ES.23–ES.65)** — prefer `{}` initialisation (it rejects narrowing); `const`/`constexpr` by default; don't use macros for constants or functions (ES.31); don't write C-style variadic functions (ES.34); use `nullptr` not `0`/`NULL` (ES.47); avoid casts (ES.48), use named casts if you must (ES.49), never cast away const (ES.50); `new`/`delete` only inside resource managers (ES.60); `delete[]` for arrays (ES.61); don't slice (ES.63); don't dereference invalid pointers (ES.65); don't mix signed/unsigned (ES.100).
- **Concurrency (CP.2, CP.8, CP.20, CP.21, CP.25/26, CP.100)** — data races are UB; `volatile` is *not* a synchronisation tool in C++; lock via RAII (`lock_guard`/`scoped_lock`), never bare lock/unlock; acquire several mutexes together with `std::scoped_lock`/`std::lock`; prefer joining threads, don't `detach`; avoid lock-free code unless necessary.
- **Error handling (E.1–E.3, E.6, E.14, E.25–E.27)** — design an error strategy early; throw when a function can't do its job; don't use exceptions for normal control flow; RAII makes exception paths leak-free; throw purpose-designed types, not ints/strings. Without exceptions: simulate RAII with `valid()` checks, consider fail-fast `abort()`, use error codes systematically.
- **Constants (Con.1–Con.5)** — immutable by default; `const` member functions unless they change observable state; `const` pointer/reference parameters unless the callee modifies; `constexpr` for compile-time values.
- **C-style programming (CPL.1–CPL.3)** — prefer C++ to C (stronger type checking; e.g. implicit `void*`→`int*` is rejected); if you must use C, write in the common subset and compile it as C++ too; if you must use C interfaces, wrap them in C++ in the calling code (`extern "C"`).
- **Source files (SF.2, SF.7, SF.8, SF.21)** — headers must not contain non-inline function or object definitions (link errors when included twice); no `using namespace` at global scope in headers (except `std::literals`); use include guards (`#pragma once` noted as non-standard); no unnamed namespaces in headers.
- **GSL** — `owner<T>`, `not_null<T>`, `span<T>` (pointer+count replacement), `narrow_cast`/`narrow`.

## Definitions
| Term | Definition |
|---|---|
| RAII | Tie acquisition of a resource to a constructor and release to the destructor so cleanup runs on every exit path. |
| Owner | The one object/pointer responsible for deleting a resource; raw pointers are assumed not to be owners. |
| Slicing | Copying a derived object into a base object by value, losing the derived part (and its overrides). |
| Narrowing | A conversion that can lose information (e.g. `double`→`int`, `int`→`char`). |
| Data race | Two threads access the same location concurrently, at least one writes, without synchronisation — UB. |

## Worked examples
1. **Silent override mismatch (C.128):** derived class declares `f(double)` intending to override base `f(int)`, or forgets `const`; it compiles but creates a new function. Adding `override` turns it into a compile error.
2. **Leak via non-virtual destructor (C.35/C.127):** a `Base` with a virtual function but implicit non-virtual destructor; a `D` with a `std::string` member is deleted through `unique_ptr<Base>` → only `~Base` runs (UB, string leaks). Fix: `virtual ~Base() = default;`.
3. **Implicit conversion surprise (C.46):** `String(int size)` non-explicit lets `String s = 10;` compile, creating a 10-char string. Mark it `explicit`.
4. **C cast hides an error (ES.49):** C-style cast from `B*` to unrelated `D*` compiles; `static_cast` refuses.
5. **Dangling pointer (ES.65):** pointer set to a variable declared inside an `if` block, used after the block; `&v[5]` dangling after `v.push_back` reallocates.
6. **`volatile` is not atomic (CP.8):** a shared free-slot counter made `volatile` still races; use `std::atomic<int>` or a mutex.
7. **Lock-order deadlock (CP.21):** two threads lock m1/m2 in opposite orders; `std::scoped_lock lk(m1, m2);` avoids it.

## Common misconceptions / pitfalls
- "`volatile` makes a variable thread-safe" — false in C++ (CP.8).
- "A raw pointer parameter means the callee owns/frees it" — modern convention is that raw pointers never own (R.3).
- "Pass `shared_ptr` everywhere to be safe" — only when the function participates in lifetime (R.30, F.7); prefer `unique_ptr` (R.21).
- "`(void)` cast is the way to discard a `[[nodiscard]]` result" — guideline suggests `std::ignore =` instead (ES.48).
- "`const_cast` is fine if I'm careful" — modifying an object originally declared const is UB (ES.50).
- "Macros are the way to make constants" — use `constexpr` (ES.31, Con.5).
- "Use exceptions for normal control flow (e.g. returning a found index)" — slower and unclear (E.3).

## Notable quotes (≤ 2, attributed, with page/section)
- "Compilers don't read comments (or design documents) and neither do many programmers (consistently)." — Stroustrup & Sutter, P.1 Reason.
- "Don't leak any resources" — P.8 rule title.

## Conflicts with other sources
- S005 (Microsoft) presents exceptions as *the* preferred error mechanism; this source agrees for most code but devotes E.25–E.28 to environments that cannot use exceptions. Not a contradiction, but a scope difference worth teaching.
- None found for the other rules.

## Usefulness for teaching
Best authoritative backing for almost every "replace the C habit with X" lesson, and an excellent source of exam distractors (each rule's "bad" example is a plausible wrong answer). Intermediate–advanced. Gaps: rules are terse; worked examples elsewhere (S006–S017) are better for first explanations. T (templates) section not read in detail.
