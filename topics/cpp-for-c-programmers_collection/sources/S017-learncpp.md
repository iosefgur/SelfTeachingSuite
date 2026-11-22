---
id: S017
title: "LearnCpp.com — tutorial (table of contents; lessons 11.1 Introduction to function overloading, 22.1 Introduction to smart pointers and move semantics, 25.6 The virtual table)"
authors: "LearnCpp.com (site does not name an author on the pages read)"
type: web
location: "https://www.learncpp.com/ ; https://www.learncpp.com/cpp-tutorial/introduction-to-function-overloading/ ; https://www.learncpp.com/cpp-tutorial/introduction-to-smart-pointers-move-semantics/ ; https://www.learncpp.com/cpp-tutorial/the-virtual-table/"
published: "11.1: 2007-08-03, updated 2023-12-28; 22.1: 2017-02-17, updated 2025-02-04; 25.6: unknown"
accessed: 2026-11-20
reliability: B
subtopics: ["Function overloading, default arguments & namespaces", "Copy/move semantics & rule of 0/3/5", "Dynamic memory: new/delete vs malloc/free & smart pointers", "Inheritance, virtual functions & vtables", "References & const-correctness", "Templates & concepts", "Iterators, algorithms & lambdas", "Operator overloading", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Strings: std::string & string_view vs char*"]
---
## Overview
A free, widely used, regularly updated modern-C++ tutorial with ~30 chapters. Aimed at beginners, so much is too basic for C programmers, but its narrative lessons give the clearest step-by-step *motivations* (e.g. building a smart pointer from scratch). Three lessons were read in full; the TOC is recorded as a map of further lessons the analyst can point to.

## Key concepts
- **TOC map (lesson numbers)** — lvalue refs 12.3; const refs 12.4/12.6; pass by reference 12.5; null pointers 12.8; function overloading 11.1–11.3; default arguments 11.5; function templates 11.6; namespaces 2.9, 7.2, 7.13, 7.14; scoped enums 13.6; constexpr 5.6, F.1–F.4, constexpr-if 8.4; auto 10.8; `std::string_view` 5.8–5.9; vector ch.16; `std::array` ch.17; iterators 18.2; algorithms 18.3; lambdas 20.6–20.7; operator overloading ch.21; move semantics/smart pointers ch.22 (unique_ptr 22.5, shared_ptr 22.6); inheritance ch.24; virtual functions ch.25 (vtable 25.6); class templates 13.13, 26.1; exceptions ch.27. Structured bindings not listed in the TOC.
- **11.1 Function overloading** — several functions may share a name in the same scope if the compiler can differentiate them (by parameter types; details in 11.2); a call is matched by overload resolution; undifferentiable overloads or unmatched/ambiguous calls are compile errors (11.3).
- **22.1 Smart pointers & move semantics** — manual `new`/`delete` leaks on early return or exception; a class template `Auto_ptr1` that deletes in its destructor fixes it (RAII) and overloads `*`/`->`. But the implicit copy does a shallow copy → double delete. Deleting copy prevents return-by-value; deep copy is costly. Solution: transfer ownership (move) and null the source (`Auto_ptr2`). `std::auto_ptr` (C++98) did this via copy operations → surprising behaviour (pass-by-value stole ownership, used non-array delete, broke containers); deprecated C++11, removed C++17; replaced by move-aware `unique_ptr`, `shared_ptr`, `weak_ptr`.
- **25.6 Virtual table** — each class with virtual functions gets a static table with one entry per virtual function pointing to the most-derived override; the base gets a hidden `*__vptr` member (inherited, one pointer per object) set at construction; a virtual call: detect virtual → follow `__vptr` → index table → call. Cost: three operations vs two for an indirect call via function pointer and one for a direct call; usually insignificant.

## Definitions
| Term | Definition |
|---|---|
| Overload resolution | Compiler process of selecting which overload a call refers to. |
| Smart pointer | Composition class managing a dynamically allocated object (deletes it automatically). |
| Move semantics | Transferring ownership of a resource instead of copying it. |
| `__vptr` | Hidden pointer in each polymorphic object pointing to its class's virtual table. |

## Worked examples
1. **Overloads:** `int add(int, int)` and `double add(double, double)`; `add(1, 2)` vs `add(1.2, 3.4)`.
2. **Auto_ptr1 → Auto_ptr2:** progressive build of a smart pointer showing the double-delete bug and the move fix — directly reusable as a guided exercise.
3. **Vtable layout:** `Base{function1, function2}`, `D1` overrides `function1`, `D2` overrides `function2`; draw three tables and trace `Base* p = &d1; p->function1();`. A C programmer can compare this to a hand-written `struct ops { void (*f1)(void*); void (*f2)(void*); }` table (our framing — not in the source).

## Common misconceptions / pitfalls
- "Overloads can differ only by return type" — no (detailed in 11.2; not read).
- "`std::auto_ptr` is fine in old code" — removed in C++17.
- "Copying a smart-pointer-like class is safe with the default copy" — shallow copy → double delete.
- "Virtual calls are expensive" — small cost, usually insignificant (but inhibits some optimisation; inlining not discussed in source).

## Notable quotes (≤ 2, attributed, with page/section)
- "Functions can be overloaded so long as each overloaded function can be differentiated by the compiler." — LearnCpp 11.1.
- "Virtual functions are powerful, but they do have a performance cost." — LearnCpp 25.6.

## Conflicts with other sources
- Virtual call cost counting differs from S002 ("two extra fetches" vs "three operations vs two for indirect call") — same mechanism, different counting.

## Usefulness for teaching
Gentle, motivating narratives (smart pointers, vtables); TOC useful for "further reading" pointers in lessons. Beginner level — skim for C programmers. Rated B (reputable educational, unnamed authorship).
