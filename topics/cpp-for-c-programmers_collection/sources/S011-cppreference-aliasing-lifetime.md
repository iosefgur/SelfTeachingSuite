---
id: S011
title: "cppreference.com — reinterpret_cast conversion (incl. type aliasing); Object lifetime"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/language/reinterpret_cast ; https://en.cppreference.com/w/cpp/language/lifetime"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Undefined behaviour, aliasing & object lifetime", "Casts: named casts vs C casts", "Strings: std::string & string_view vs char*"]
---
## Overview
Two pages covering where C intuitions about memory most often break in C++: what `reinterpret_cast` may do, the strict aliasing rule, union type-punning, and the C++ notion of object *lifetime* (objects are not just bytes). Advanced but essential for systems programmers coming from C.

## Key concepts
### reinterpret_cast & type aliasing
- `reinterpret_cast` reinterprets bits; usually no instructions. Allowed: pointer ↔ large-enough integer (`std::uintptr_t`), object pointer ↔ object pointer, lvalue → reference of another type, function pointer ↔ function pointer (calling through the wrong type is UB; casting back is fine), null pointer value → any pointer type. Cannot remove `const` (use `const_cast`).
- **Strict aliasing (type aliasing rule)** — an object may be accessed only through a glvalue of: its own (or a similar) type, its signed/unsigned variant, or `char`, `unsigned char`, `std::byte`. Anything else is UB. Enables type-based alias analysis in optimisers.
- **Union punning** — in C++ reading a union member other than the last-written (active) one is UB by the standard; many compilers allow it as an extension. Contrast: in C it is not UB.
- **Safe punning** — `std::memcpy(&n, &d, sizeof d);` or C++20 `n = std::bit_cast<std::int64_t>(d);`.
### Object lifetime
- Lifetime begins when storage is suitably sized/aligned **and** initialisation is complete; ends when the destructor call starts (class types), the object is destroyed, or its storage is released/reused.
- Implicit-lifetime types can be created implicitly by certain operations (C++20 "implicit object creation"); details of which operations (e.g. `malloc`, `memcpy`) are not on this page — corroborate.
- Placement `new` constructs an object in existing storage; storage reuse rules: if you end a variable's lifetime manually, a new object of the right type must exist before the implicit destructor call, else UB; reusing storage of `const` objects is UB.
- `std::launder` (C++17) obtains a valid pointer to a new object in reused storage when old pointers can't be used.
- Objects may be created in `unsigned char`/`std::byte` arrays.
- Outside lifetime, a pointer to the storage may only be used in limited ways (e.g. as `void*`); accessing members is UB.
- **Temporaries** die at the end of the full-expression, unless bound directly to a `const&`/`&&` (lifetime extension). No extension through a member call or a `string_view`.

## Definitions
| Term | Definition |
|---|---|
| Strict aliasing | Rule restricting which glvalue types may access an object; violations are UB. |
| Type punning | Reading an object's representation as another type. |
| `std::bit_cast` | C++20 function that copies the object representation into a value of another trivially copyable type of the same size. |
| Lifetime | Period during which an object exists and may be accessed as that type. |
| Lifetime extension | Binding a temporary to a reference keeps it alive as long as the reference. |

## Worked examples
1. **Float bits:** `double d = 0.1; std::int64_t n; // n = *reinterpret_cast<std::int64_t*>(&d); // UB` → `std::memcpy(&n, &d, sizeof d);` or `std::bit_cast`.
2. **Endianness check via `char*`** — allowed because `char` may alias anything.
3. **Allowed alias:** `reinterpret_cast<unsigned int&>(i) = 42;` for `int i` (unsigned variant).
4. **Lifetime extension vs dangling:** `const std::string& s = std::string("abc") + "def";` OK; `std::string_view v = std::string("abc");` dangles; `auto& f = std::vector<int>{1,2}.front();` dangles.
5. **Wrong-type storage reuse:** `B b; b.~B(); new (&b) T;` → UB when `~B()` runs implicitly at scope end.

## Common misconceptions / pitfalls
- "Union punning works the same as in C" — UB in standard C++ (often tolerated as an extension; don't rely on it).
- "Casting `float*` to `int*` to read the bits is fine" — strict aliasing violation; use `memcpy`/`bit_cast`.
- "`reinterpret_cast` can strip const" — no.
- "Memory from `malloc` 'is' an object of my struct type" — C++ requires an object to exist (lifetime rules; C++20 implicit creation helps for implicit-lifetime types only).
- "A reference always keeps a temporary alive" — only direct binding; not through member access or views.

## Notable quotes (≤ 2, attributed, with page/section)
- "Using ptr as if it were of type void* is well-defined." — cppreference, Object lifetime (access outside lifetime).

## Conflicts with other sources
- None. C/C++ difference on union punning is stated here and consistent with S020 (Wikipedia compatibility) in spirit. `std::start_lifetime_as` (C++23) not covered by the page read.

## Usefulness for teaching
Advanced lesson on UB/aliasing/lifetime; pair with S018 (UBSan) and S019 (`-Wstrict-aliasing`). Many high-quality distractors.
