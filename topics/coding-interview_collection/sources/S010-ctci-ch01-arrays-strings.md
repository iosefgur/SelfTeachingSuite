---
id: S010
title: "Cracking the Coding Interview, 6th ed. — Chapter 1: Arrays and Strings (+ solutions)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 1"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Arrays & strings & hash tables", "Big O / complexity", "Bit manipulation", "Problem-solving method", "C/C++ interview questions"]
---
## Overview
Chapter 1 is short on theory: it presents three supporting structures — the chained hash table, the dynamic (amortized-doubling) array, and the string builder — then nine practice problems whose solutions (extract `ctci.txt` lines ~4384–4554 for the chapter, ~9833–10806 for solutions) teach a handful of reusable array/string patterns. The book notes that array and string questions are interchangeable. Code is Java; C++ mappings below are ours.

## Key concepts
- **Hash table (chaining)** — key → hash code → bucket index (`hash % capacity`) → linked list of (key, value) pairs. Collisions are unavoidable (infinitely many keys, finitely many codes/buckets), so each bucket holds a list. Lookup is O(1) assuming few collisions, O(N) worst case. Alternative: a balanced BST gives O(log N) lookup, less memory up front and **ordered iteration**. (ch. 1 intro)
  - C++: chained table ≈ `std::unordered_map/unordered_set` (O(1) avg, O(n) worst — see S018); BST variant ≈ `std::map/std::set` (O(log n), ordered).
- **Resizable array and amortized O(1) append** — when full, allocate double the capacity and copy. Working back from the final resize, copies total n/2 + n/4 + … + 1 < n, so n appends cost O(n) total, O(1) amortized, even though a single append can be O(n). C++: `std::vector::push_back` (and `reserve()` to pre-size). C analogy: `realloc` growth strategy.
- **Repeated string concatenation is quadratic** — joining n strings of length x by repeated `s = s + w` copies x + 2x + … + nx = O(x·n²) characters. Fix: accumulate in a growable buffer (Java `StringBuilder`; C++ `std::string::append`/`+=` on one string with `reserve()`, or `std::ostringstream`). Note: in C++ `s = s + w` also creates a temporary; `s += w` does not.
- **Clarify the character set** — ASCII (128) vs extended (256) vs Unicode changes the size of a counting table and the complexity statement (O(c) space, where c = alphabet size). Asking shows attention to detail.
- **Recommended self-exercise**: implement your own string builder, hash table, and dynamic array.

## Definitions
| Term | Definition |
|---|---|
| Hash code | Integer derived from a key; different keys may share one. |
| Collision | Two keys landing in the same bucket (same code, or different codes mod capacity). |
| Chaining | Collision resolution where each bucket stores a list of entries. |
| Amortized cost | Average cost per operation over a worst-case sequence of operations. |
| Bit vector | Integer (or array of words) used as a compact set of booleans, one bit per element. |
| Permutation (of a string) | Rearrangement of its characters — same multiset of characters. |
| Palindrome | Reads the same forwards and backwards. |

## Problem catalogue
Names and gists are our own wording. Complexity = best given in the book (or our analysis where marked *).

| # | Short name | Gist (our words) | Technique(s) | Best time / space | Diff. |
|---|---|---|---|---|---|
| 1.1 | All-distinct chars | Does any character repeat? | Boolean/count table over alphabet; early exit if length > alphabet size; bit vector (one `int` for a–z); no-extra-memory variants: O(n²) pairwise or sort-then-scan | O(n) time, O(1) (=O(c)) space | 1 |
| 1.2 | Anagram check | Are two strings rearrangements of each other? | Length check first; sort both and compare (simple) or compare character-count arrays (faster) | O(n) / O(c) | 1 |
| 1.3 | Spaces → `%20` in place | Expand each space into a 3-char escape inside a buffer with slack at the end | Two passes: count spaces to compute final length, then write **from the end backwards** so nothing unread is overwritten | O(n) / O(1) | 1 |
| 1.4 | Palindrome anagram | Can the letters be rearranged into a palindrome? | Character parity: at most one odd count; count table, running odd-counter, or toggle bits in an int and test "≤ 1 bit set" with `x & (x-1) == 0` | O(n) / O(1) | 1 |
| 1.5 | Within one edit | Are two strings ≤ 1 insert/delete/replace apart? | Length difference selects the case; walk both with two indices, allow one mismatch (replace) or one skip on the longer string (insert); can merge into one routine | O(n) of shorter / O(1) | 2 |
| 1.6 | Run-length compress | Encode runs as char+count, return original if not shorter | Single scan counting runs; build into one buffer (avoid quadratic concat); optional pre-pass computing compressed length to skip work and pre-size | O(n) / O(n) | 1 |
| 1.7 | Rotate square matrix 90° | Rotate an N×N image in place | Layer-by-layer (outer ring inward), four-way element swap per index with one temp | O(N²) / O(1) | 2 |
| 1.8 | Zero rows/cols | Where a cell is 0, zero its whole row and column | Record which rows/cols contain a zero first (don't mutate while scanning); O(1)-space version reuses first row/col as flag storage plus two booleans for row 0/col 0 | O(MN) / O(1) | 2 |
| 1.9 | Rotation via one substring test | Is s2 a rotation of s1? | Equal length, then check s2 is a substring of s1+s1 | O(N)* (with linear substring search) / O(N) | 1 |

## Worked examples
1. **Amortized doubling (lesson-ready):** start capacity 1, append 9 elements → copies at resizes 1, 2, 4, 8 = 15 < 2·9. Generalize: total copies < n, so amortized O(1).
2. **Write-from-the-end (1.3):** buffer `"a b␣␣"` with true length 3: one space → final length 5; walk i from 2 down to 0, writing at j from 4 down: `b`→[4], space→[3..1]=`%20`, `a`→[0]. A C programmer will recognise this as the `memmove`-safe direction.
3. **Parity bit-vector (1.4):** for each letter toggle bit `(c-'a')`; at the end the mask has ≤ 1 bit set iff a palindrome permutation exists. C++20: `std::has_single_bit(mask) || mask == 0`, or `std::popcount(mask) <= 1` (unsigned type).
4. **s1+s1 trick (1.9):** "waterbottle" rotated after "wat" gives "erbottlewat" = yx where s1 = xy; yx always appears inside xyxy. C++: `(s1 + s1).find(s2) != std::string::npos` after a length check.
5. **Zero-matrix pitfall (1.8):** zeroing on the fly cascades until the whole matrix is zero — mark first, mutate second.

## Common misconceptions / pitfalls
- "Hash lookups are O(1)" — only with a good hash and load factor; worst case O(N). Also, hashing a string key is O(k) in its length (stated in ch. 4's trie discussion).
- Forgetting to ask about character set / case sensitivity / whether whitespace counts (1.1, 1.2).
- Editing a buffer front-to-back when the output is longer than the input (1.3) — overwrites unread data.
- Quadratic string building in a loop (1.6).
- The bit-vector trick only works for small alphabets (≤ word size).
- "Generate all permutations then test" (1.4) — factorial time; the book uses this as an example of not needing to enumerate a set to test membership in it.
- Java strings are immutable, hence the book's char arrays; in C++ `std::string` is mutable and in-place algorithms work directly (use `resize()` for the slack in 1.3).
- In-place matrix rotation: off-by-one in layer/offset indices — test 1×1, 2×2, 3×3, 4×4.

## Notable quotes (≤ 2, attributed, with page/section)
- "array questions and string questions are often interchangeable." — McDowell, ch. 1 intro.

## Conflicts with other sources
None found. S018 (cppreference) agrees on unordered O(1) average / O(n) worst and ordered O(log n).

## Usefulness for teaching
Core source for the arrays/strings/hash-tables day; good for introducing amortized analysis and the habit of clarifying assumptions. All nine problems are classic, short and testable in C++20 — ideal first-day coding exercises (difficulty 1–2). Gap: no coverage of sliding-window / two-sum-style hashing patterns or prefix sums beyond what appears in ch. 4 (4.12) — other chapters (16/17, other researchers) may fill this.
