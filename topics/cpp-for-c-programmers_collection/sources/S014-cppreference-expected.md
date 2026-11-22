---
id: S014
title: "cppreference.com — std::expected (since C++23)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/utility/expected"
published: "unknown (wiki)"
accessed: 2026-11-20
reliability: A
subtopics: ["Error handling: exceptions, error codes, optional/expected"]
---
## Overview
Reference for C++23's `std::expected<T, E>`, a vocabulary type holding either a value or an error — the type-safe, non-ignorable evolution of the C "return status + out-parameter" pattern. Includes a complete parsing example built on C's `strtod`.

## Key concepts
- `std::expected<T,E>` (header `<expected>`) holds either an expected value `T` or an unexpected value `E`; it is never valueless; storage is inline (no heap).
- `expected<void, E>` represents success-without-value or error.
- **Construct an error** with `std::unexpected(e)` (or the `std::unexpect` tag).
- **Access**: `has_value()` / `operator bool`; `*e` / `e->` (UB if no value); `value()` (throws `std::bad_expected_access` if no value); `error()`; `value_or(v)`; `error_or(e)`.
- **Monadic chaining (C++23, `__cpp_lib_expected` 202211L)**: `and_then(f)` (continue on success), `transform(f)` (map the value), `or_else(f)` (handle/recover error), `transform_error(f)` (map the error).
- `T` cannot be a reference, array or function type.
- **Relation to `std::optional` (C++17)** — the page only links to it; general knowledge (corroborate): `optional<T>` represents "value or nothing" without a reason; `expected` carries a reason.

## Definitions
| Term | Definition |
|---|---|
| Vocabulary type | Standard type used across APIs to express a common concept (here: result-or-error). |
| `std::unexpected<E>` | Wrapper marking a value as the error alternative. |
| Monadic operations | Member functions that apply a function only on the success (or error) path, enabling chaining without `if` checks. |

## Worked examples
1. **parse_number:** `auto parse_number(std::string_view& str) -> std::expected<double, parse_error>` calls `std::strtod`; if no characters consumed returns `std::unexpected(parse_error::invalid_input)`, if `isinf` returns `std::unexpected(parse_error::overflow)`, else advances the view and returns the double. Inputs "42", "42abc", "meow", "inf" give 42, 42, invalid input, overflow.
2. **Contrast with C (our framing):** C version `int parse_number(const char** s, double* out)` returns 0/-1 and the caller can ignore it; the C++23 version makes the value inaccessible without acknowledging the error path (or `value()` throws).

## Common misconceptions / pitfalls
- "`*e` on an error is checked" — it is UB; only `value()` checks (throws).
- "`expected` allocates like exceptions" — stored inline.
- "`expected` replaces exceptions everywhere" — it is a choice for expected/local failures; see S005 and S001 for policy.
- "`optional` can tell me why it failed" — no; that's `expected`.

## Notable quotes (≤ 2, attributed, with page/section)
- "expected is never valueless." — cppreference, std::expected.

## Conflicts with other sources
- S005 recommends exceptions as the default error mechanism; this type supports a value-based style. Present as complementary strategies (exceptions for errors propagating far; `expected` for local, frequent, or no-exception code).

## Usefulness for teaching
Error-handling lesson, C++23 note. Intermediate. Gap: no dedicated `std::optional` page summarised (only indirect) — candidate research request; also `std::error_code` not covered.
