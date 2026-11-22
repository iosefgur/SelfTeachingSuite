---
id: S046
title: "cppreference.com — std::next_permutation; std::countr_zero; std::popcount; std::has_single_bit (verification of R2 C++ claims)"
authors: "cppreference.com contributors"
type: docs
location: "https://en.cppreference.com/w/cpp/algorithm/next_permutation ; https://en.cppreference.com/w/cpp/numeric/countr_zero ; https://en.cppreference.com/w/cpp/numeric/popcount ; https://en.cppreference.com/w/cpp/numeric/has_single_bit"
published: "unknown (wiki)"
accessed: 2026-11-21
reliability: A
subtopics: ["C/C++ interview questions", "Recursion & dynamic programming", "Bit manipulation", "Sorting & searching"]
---
## Overview
Fetched to verify C++ claims that R2 (S010, S014, S017, S018) made from general knowledge. Results are in the **Verification results** section; the remaining claim (recursive `unique_ptr` destruction) is in S047.

## Key concepts
- **`std::next_permutation(first, last[, comp])`** (`<algorithm>`, `constexpr` since C++20, `std::ranges::next_permutation` in C++20) — rearranges the range into the lexicographically next greater permutation and returns `true`. If none exists (the range is in descending order), it rearranges into the *first* (ascending) permutation and returns `false`. Requires bidirectional iterators and ValueSwappable elements. At most N/2 swaps per call; averaged over a full enumeration, about 3 comparisons and 1.5 swaps per call. Related: `prev_permutation`, `is_permutation`.
- **Enumerating all permutations** — sort first, then `do { … } while (next_permutation(...))`. Starting from an unsorted range only visits the permutations after it. With duplicates, each *distinct* arrangement appears once ("ABBA" sorted → 6 results, not 24).
- **`<bit>` counting/power-of-two functions** (C++20, `constexpr noexcept`) — `countr_zero`, `popcount` and `has_single_bit` take part in overload resolution **only for unsigned integer types** (`unsigned char` … `unsigned long long`, extended unsigned types). The has_single_bit page's sample implementation also excludes `bool` and the character types. So a signed `int` argument doesn't compile.
- **Edge values** — `countr_zero(0)` = the bit width of T (8 for `uint8_t`); `has_single_bit(0)` = false; `popcount` returns `int`.

## Definitions
| Term | Definition |
|---|---|
| Lexicographic order | Dictionary order, comparing element by element |
| Participates in overload resolution only if | SFINAE/constraint-style restriction: other types give a compile error, not a conversion |

## Worked examples
- `std::string s = "ABBA"; sort(s) → do print while next_permutation` prints AABB, ABAB, ABBA, BAAB, BABA, BBAA, and leaves `s` sorted again.
- `std::countr_zero(std::uint8_t{0b00011100})` = 2.

## Verification results (claims from `_index_R2.md`)
| Claim (where) | Result |
|---|---|
| `std::next_permutation` generates permutations in lexicographic order and handles duplicates (S017) | **Confirmed**, with a precondition: start from a sorted range to get all of them; duplicates yield each distinct permutation once (shown by the page's example; not stated as a rule in prose). |
| `<bit>` counting/power-of-two functions require unsigned types (S014, S018, S010) | **Confirmed** for `countr_zero`, `popcount`, `has_single_bit` (the same constraint wording on each page). Signed arguments don't compile — S018's "ill-formed" wording is right in effect (the overload is removed). The other functions (`countl_*`, `countr_one`, `bit_width`, `bit_ceil/floor`, `rotl/rotr`) were not individually fetched; they're listed in the same family and are assumed to share the constraint — check one before writing an exam item about it. |
| Recursive destruction depth of long `unique_ptr` lists (S011) | See **S047** (confirmed by a C-rated mailing-list source; no A-rated page found). |

## Common misconceptions / pitfalls
- Calling `next_permutation` on unsorted input and expecting all n! permutations.
- `std::popcount(x)` with `int x` — a compile error; cast to `unsigned`/`uint32_t`.
- `countr_zero(0)` is not undefined (unlike GCC's `__builtin_ctz(0)` — general knowledge, not from these pages).

## Notable quotes (≤ 2, attributed, with page/section)
None recorded.

## Conflicts with other sources
None.

## Usefulness for teaching
Supports C++20 mappings in subtopics 7, 8 and 13 with verified facts. Quiz items: "what does `next_permutation` return on 3 2 1, and what is the range afterwards?"; "will `std::popcount(-1)` compile?". Difficulty 1–2.
