---
id: S027
title: "cppreference.com — std::optional; std::variant"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/utility/optional ; https://en.cppreference.com/w/cpp/utility/variant"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Error handling: exceptions, error codes, optional/expected", "Modern language features (enum class, constexpr, auto, nullptr, brace init)", "Undefined behaviour, aliasing & object lifetime"]
---
## Overview
The two C++17 vocabulary types that replace common C idioms: `std::optional<T>` replaces "sentinel value / `bool` + out-parameter / nullable pointer" for possibly-absent results; `std::variant<Ts...>` replaces the tagged union (`struct { int tag; union {...}; }`). Together with `std::expected` (S014) they form the value-based error-handling toolkit.

## Key concepts
### std::optional (C++17, `<optional>`)
- Holds a `T` or nothing; the value is nested inside the `optional` object (no heap allocation) — models an object, not a pointer.
- Preferred over `std::pair<T, bool>` (handles expensive-to-construct `T`, expresses intent).
- Empty when default-constructed, assigned `std::nullopt`/empty optional, or after `reset()`.
- Test with contextual `bool` / `has_value()`. Access with `*`/`->`, `value()`, `value_or(default)`. (Per the standard — not in the excerpt read: `value()` throws `std::bad_optional_access` on empty; `*` on empty is UB — corroborate.)
- C++23 monadic ops: `and_then`, `transform`, `or_else`.
- The page read states there are no optional references (`optional<T&>` ill-formed). Note: C++26 is reported to add `optional<T&>` (P2988) — **unverified, corroborate before teaching**.
### std::variant (C++17, `<variant>`)
- Type-safe union: holds exactly one of its alternatives (stored inline), or — rarely — no value (`valueless_by_exception()` after a throwing assignment/emplace).
- Alternatives can't be references, arrays or `void`; duplicates allowed.
- Default-constructs its first alternative; use `std::monostate` first if that type isn't default-constructible.
- `index()`; `std::get<T>`/`get<I>` throws `std::bad_variant_access` on mismatch; `std::get_if` returns a pointer or null (no throw); `std::holds_alternative<T>`; `std::visit(f, v)` calls `f` with the active alternative (member `visit` in C++26).
- Converting construction/assignment follows overload resolution (string literal may pick `const void*` over `std::string`!).

## Definitions
| Term | Definition |
|---|---|
| `std::nullopt` | Value representing an empty optional. |
| Tagged union | C idiom: a union plus a tag field recording which member is active. |
| `std::visit` | Applies a callable to the currently active alternative(s) of variant(s). |
| `std::monostate` | Empty placeholder alternative for variants. |

## Worked examples
1. **optional factory:** `std::optional<std::string> create(bool b) { if (b) return "Godzilla"; return {}; }` → `create(false).value_or("empty")` prints `empty`; `if (auto str = create2(true)) std::cout << *str;` prints `Godzilla`.
2. **variant basics:** `std::variant<int, float> v = 42; std::get<int>(v);` OK; `std::get<float>(w)` on an int-holding variant throws `bad_variant_access`.
3. **Overload-resolution surprise:** `std::variant<std::string, void const*> y("abc");` holds `void const*` (array decays to pointer); `y = "xyz"s;` then holds `std::string`.
4. **C tagged union → variant (our framing):** `struct Shape { enum {CIRCLE, RECT} tag; union { Circle c; Rect r; }; };` → `using Shape = std::variant<Circle, Rect>; std::visit([](auto& s){ draw(s); }, shape);` — reading the wrong member becomes an exception (`get`) or compile-time-checked dispatch (`visit`) instead of silent UB.

## Common misconceptions / pitfalls
- "`optional` allocates like a pointer" — inline storage.
- "`*opt` checks for emptiness" — no (UB if empty); `value()` checks.
- "`variant` can be empty like a null pointer" — only in the valueless-by-exception corner case.
- "A string literal goes into the `std::string` alternative" — may select `const void*`/`bool`-like alternatives via conversions.
- "Use `optional` to report *why* something failed" — use `expected` (S014) or exceptions.

## Notable quotes (≤ 2, attributed, with page/section)
- "A common use case for optional is the return value of a function that may fail." — cppreference, std::optional.
- "An instance of variant at any given time either holds a value of one of its alternative types, or in the case of error - no value" — cppreference, std::variant.

## Conflicts with other sources
- `optional<T&>`: this page (as read) says no optional references; C++26 status unverified (see above).

## Usefulness for teaching
Completes subtopic 13 (value-based errors: optional → expected) and gives the union replacement for subtopics 14/16 (S004 mentions variant only briefly). Intermediate.
