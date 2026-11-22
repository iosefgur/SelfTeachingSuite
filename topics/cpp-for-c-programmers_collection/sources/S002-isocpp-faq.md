---
id: S002
title: "Standard C++ FAQ — sections: How to mix C and C++; References; Freestore management; Inheritance — virtual functions"
authors: "Standard C++ Foundation (isocpp.org); FAQ content derived from Marshall Cline's C++ FAQ Lite and Stroustrup's FAQ"
type: docs
location: "https://isocpp.org/wiki/faq/mixing-c-and-cpp ; https://isocpp.org/wiki/faq/references ; https://isocpp.org/wiki/faq/freestore-mgmt ; https://isocpp.org/wiki/faq/virtual-functions"
published: "unknown (living wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Interoperating with C", "References & const-correctness", "Dynamic memory: new/delete vs malloc/free & smart pointers", "Inheritance, virtual functions & vtables", "Operator overloading", "C vs C++ differences & compatibility pitfalls"]
---
## Overview
The official FAQ of the Standard C++ Foundation. Four sections were read, each directly addressing a C programmer's concerns: linking C and C++ code, what a reference really is, why `new`/`delete` differ from `malloc`/`free`, and how virtual functions work and what they cost. Question-and-answer format, practical, with many short examples.

## Key concepts
### Mixing C and C++ (mixing-c-and-cpp)
- **Prerequisites** — compile `main()` with the C++ compiler; let the C++ compiler drive the link (it needs its runtime libraries); use C and C++ compilers from the same vendor/compatible versions so calling conventions match.
- **Calling C from C++** — declare the C function `extern "C"` (singly or in a block); C++ type rules then apply (e.g. wrong argument count is a compile error).
- **Calling C++ from C** — mark free functions `extern "C"`; member functions (incl. virtual) and overloaded functions need named `extern "C"` wrapper functions taking an object pointer, because C has no overloading or member functions.
- **Headers** — in C++ prefer `<cstdio>` + `std::printf`; wrap unmodifiable C headers in `extern "C" { #include ... }`; for headers you own, add `#ifdef __cplusplus extern "C" { #endif` … guards.
- **Link errors** — a missing/wrong `extern "C"` typically shows up only at link time, because C++ mangles names.
- **Passing objects to C** — C can hold an opaque `Fred*`; but C cannot perform base/derived pointer adjustments, so convert `Derived*` to `Base*` in C++ before handing to C, and never compare pointers after converting both to `void*`.
- **Accessing C++ object data from C** is only safe if the class has no virtual functions (incl. inherited), all data in one access section, and no subobjects with virtual functions.

### References (references)
- A reference is an alias — it *is* the object under another name, not a separate object; taking its address gives the referent's address.
- Cannot be reseated; behaves like `T* const`, not like pointer-to-const.
- A function returning a reference can be on the left of `=` (e.g. `operator[]`); enables method chaining like `cout << x << y`.
- Use references in interfaces when no reseating/null is needed; use pointers when "no object" (`nullptr`) must be representable.
- Parameter guidance: non-const ref/pointer to modify, const ref for large read-only objects, value otherwise.
- References exist mainly to support operator overloading; pointers kept for C compatibility. `this` is a pointer because it predates references.

### Freestore management (freestore-mgmt)
- `delete p` destroys the pointed-to object, not the pointer.
- Never `free()` memory from `new`, nor `delete` memory from `malloc()` (different heaps; only `new`/`delete` run ctors/dtors).
- `new` advantages: runs constructors/destructors, type-safe (no cast), overridable per class.
- No `realloc()` on `new`'d memory (bitwise copying breaks objects) — use `std::vector`.
- `new` throws `std::bad_alloc` on failure; checking for null after plain `new` is pointless.
- `delete` on a null pointer is safe (no-op), so `if (p) delete p;` is redundant.
- `new T[n]` must be freed with `delete[]`; mismatch is UB even for built-in types. Double delete is UB.

### Virtual functions (virtual-functions)
- Virtual functions let derived classes override base behaviour; calls through base pointer/reference dispatch on the object's dynamic type.
- Typical implementation: one v-table per class (array of function pointers), a hidden v-pointer per object set by the constructor; a call follows vptr → slot → function. Deep hierarchies add no extra steps.
- Cost as described: one pointer per object plus one table entry per virtual function per class; about two extra memory fetches per call — "almost as fast" as a normal call.
- Members are non-virtual by default partly because the per-object pointer would break layout compatibility with C/Fortran.
- Pure virtual (`= 0`) → abstract class; class with only pure virtuals ≈ interface. Make the destructor virtual if the class has any virtual function.
- Recommends replacing type-tested `if/else if` chains with virtual functions.

## Definitions
| Term | Definition |
|---|---|
| `extern "C"` | Linkage specification telling C++ to use C naming/calling conventions for a declaration. |
| Name mangling | Encoding of function signature into the linker symbol so overloads get distinct names. |
| v-table / v-pointer | Per-class table of virtual function pointers / hidden per-object pointer to it. |
| Abstract class | Class with at least one pure virtual function; cannot be instantiated. |

## Worked examples
(Patterns are from the FAQ; examples 2–3 are our own minimal illustrations of the wrapper pattern it describes, not verbatim FAQ code.)
1. **Dual-use header:** `#ifdef __cplusplus` / `extern "C" {` / `#endif` at top and the matching close at bottom → one header usable from both C and C++.
2. **Wrapping a member function for C:** C++ defines `extern "C" double call_C_f(C* p, int i) { return p->f(i); }`; C code declares and calls it.
3. **Overloads for C:** `extern "C" void print_i(int i) { print(i); }` and `print_d(double)` wrappers give C distinct names.
4. **Redundant null check:** `if (p != nullptr) delete p;` → just `delete p;`.
5. **Null reference UB:** `T& r = *p;` with `p == nullptr` is UB; the compiler may delete a later `if (&r == nullptr)` check.

## Common misconceptions / pitfalls
- "A reference is just a pointer with nicer syntax" — semantically it is the object; cannot be null or reseated.
- "References can be null" — creating one from a null pointer is UB already.
- "I must check `new`'s result for NULL like `malloc`" — plain `new` throws.
- "`realloc` works on arrays from `new[]`" — never.
- "`delete` vs `delete[]` doesn't matter for `int`" — still UB.
- "Converting `Derived*` to `void*` and then to `Base*` in C is fine" — base subobject may be at a different address.
- "Missing `extern "C"` would be a compile error" — usually it is a link error.

## Notable quotes (≤ 2, attributed, with page/section)
- "Note that C++ type rules, not C rules, are used" — isocpp FAQ, mixing C and C++ (calling C functions from C++).
- A reference "is the object, just with another name." — isocpp FAQ, References.

## Conflicts with other sources
- Virtual-call cost: this FAQ says "two extra fetches"; S017 (learncpp) counts "three operations vs two for a normal indirect call". Both describe the same mechanism with different counting conventions — teach the mechanism, not a number.

## Usefulness for teaching
Core source for C interop, references, new/delete and virtual dispatch lessons; beginner–intermediate for a C programmer. Doesn't explicitly compare vtables with hand-written C function-pointer tables (gap).
