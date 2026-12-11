---
id: S033
title: "C/C++ interop: standard-layout and trivially copyable types, layout rules, exceptions at C boundaries (cppreference Classes / Data members / noexcept; isocpp FAQ; Microsoft Learn exception boundaries)"
authors: "cppreference.com contributors; isocpp.org FAQ; Microsoft Learn"
type: docs
location: "https://en.cppreference.com/w/cpp/language/classes ; https://en.cppreference.com/w/cpp/language/data_members ; https://en.cppreference.com/w/cpp/named_req/StandardLayoutType ; https://en.cppreference.com/w/cpp/named_req/TriviallyCopyable ; https://en.cppreference.com/w/cpp/language/noexcept_spec ; https://isocpp.org/wiki/faq/mixing-c-and-cpp ; https://learn.microsoft.com/en-us/cpp/cpp/how-to-interface-between-exceptional-and-non-exceptional-code"
published: "unknown (wikis); Microsoft page updated 2025-06"
accessed: 2026-12-11
reliability: A
subtopics: ["Interoperating with C (extern \"C\", headers, ABI)", "Compilation model: headers, ODR, modules", "Error handling: exceptions, error codes, optional/expected", "Undefined behaviour, aliasing & object lifetime"]
---
## Overview
Answers RR-001. Combines the language-level definitions (standard-layout, trivially copyable, POD) with practical guidance on which C++ types may cross into C and what must happen with exceptions at an `extern "C"` boundary. A keyword search of *A Tour of C++* in `library/` found nothing on standard-layout types.

## Key concepts
- **Standard-layout class** (cppreference, Classes) — no virtual functions or virtual bases; no reference members; all non-static data members have the same access control; no non-standard-layout members or bases; only one class in the hierarchy has non-static data members; no base has the same type as the first data member. Scalars, arrays of them, and cv-versions are standard-layout types too.
- **Trivially copyable class** — has at least one eligible copy/move constructor or assignment, every eligible one is trivial, and the destructor is trivial and not deleted. Bytes of such an object may be copied with `memcpy`/`memmove` to another object of the same type or into a `char`/`unsigned char`/`std::byte` array and back (TriviallyCopyable page).
- **Trivial class / POD** — trivial = trivially copyable + trivial default constructor; POD (since C++11) = trivial + standard-layout (+ members POD). The POD term is deprecated from C++20; prefer the two separate traits (`std::is_standard_layout`, `std::is_trivially_copyable`).
- **First-member rule** (Data members page) — a pointer to a standard-layout object can be `reinterpret_cast` to a pointer to its first non-static data member (or first base subobject) and back; so no padding precedes the first member. Strict aliasing still applies to the result. The page uses "layout-compatible" for two standard-layout types whose common initial sequence covers all members.
- **What the cppreference pages do NOT say**: they have no statement that a standard-layout C++ struct matches the C struct ABI. That link is made by the isocpp FAQ (below) and by common practice; the exact C layout is also platform-ABI dependent.
- **Sharing objects with C (isocpp FAQ)** — safest: C sees only an opaque `struct Fred;` handle via pointer, and C++ `extern "C"` wrapper functions do the work (pattern: `#ifdef __cplusplus` in a shared header). C may touch data members directly only if the class has no virtual functions, all data is in one access section and no subobject has virtual functions. Bases make layout technically non-portable; virtual functions add a hidden pointer (usually first); virtual bases are worse. Convert `Derived*`→`Base*` in C++ before passing as `void*`.
- **`noexcept`** (cppreference) — if an exception reaches the outermost block of a `noexcept` function, `std::terminate` is called; whether the stack is unwound first is implementation-defined, so do not rely on destructors running. The page does not mention `extern "C"`.
- **Exceptions must not cross into C** (Microsoft Learn) — an `extern "C"` C++ function called by non-exceptional code must not let exceptions propagate: the caller cannot handle them, and the program may terminate, leak or hit undefined behaviour. Recommended: catch every known exception, convert to an error code, and end with `catch(...)` reporting a fatal error. Throwing through C frames is "possible, not recommended" and only works under strict build conditions (e.g. MSVC `/EHs`, no resources owned by the C frames, no catch-all structured handlers).

## Definitions
| Term | Definition |
|---|---|
| Standard-layout | Class/scalar type with the restrictions above; predictable member ordering and no padding before first member |
| Trivially copyable | Copying = copying bytes; safe for `memcpy` |
| Exception boundary | Interface between exception-using C++ and code that reports errors another way |
| Layout-compatible | Same type, or standard-layout classes whose common initial sequence is all members |

## Worked examples
1. **Check at compile time** (paraphrased from cppreference): `struct Point{int x,y;}; static_assert(std::is_standard_layout_v<Point> && std::is_trivially_copyable_v<Point>);` then `memcpy` one `Point` into another. Adding a `virtual` method or a `std::string` member breaks the traits (not trivially copyable / not standard-layout respectively).
2. **Opaque handle** (isocpp FAQ pattern): C header declares `typedef struct Fred Fred; Fred* fred_new(void); int fred_get(Fred*);` ; C++ defines `class Fred` and `extern "C"` wrappers.
3. **Boundary wrapper** (Microsoft Learn pattern): `extern "C" int api_call(...) noexcept { try { ...; return 0; } catch (const std::exception&) { return ERR_GENERAL; } catch (...) { return ERR_FATAL; } }` (our adaptation: the page uses `BOOL` and `SetLastError`).

## Common misconceptions / pitfalls
- "`extern "C"` makes any C++ type C-compatible" — it changes linkage of function names only; class types in an `extern "C"` block keep C++ linkage for members (S012).
- "A `noexcept` function is a safe barrier" — it turns an escaping exception into `std::terminate`; it does not convert it to an error code.
- "POD" is the old shorthand; use the precise traits.
- `memcpy` on a non-trivially-copyable type (e.g. `std::string`) is undefined behaviour.

## Notable quotes
- "the C++ function must not allow any exceptions to propagate back to the caller." — Microsoft Learn, Interface between exceptional and non-exceptional code.

## Conflicts with other sources
none found. Note: the cppreference StandardLayoutType page itself only defers to the Classes page; the "same layout as the equivalent C struct" claim is not explicit in any fetched page, so keep it hedged ("typically, platform ABI permitting"). The ISO wording for "exception escaping into C = UB" was not read; a web search found only secondary discussion (forum/compiler lists), so treat the UB characterisation as Microsoft's practical guidance, not a quoted standard clause.

## Usefulness for teaching
ST16/ST15 (L13). Intermediate. Good for static_assert-based exercises (traits) and the catch-all boundary pattern; no measured ABI data.
