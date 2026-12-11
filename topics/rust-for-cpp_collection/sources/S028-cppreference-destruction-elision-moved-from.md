---
id: S028
title: "cppreference - Destructors (destruction sequence), Copy elision, std::move (moved-from state)"
authors: "cppreference.com contributors"
type: web
location: "https://en.cppreference.com/w/cpp/language/destructor ; https://en.cppreference.com/w/cpp/language/copy_elision ; https://en.cppreference.com/w/cpp/utility/move"
published: "wiki, continuously updated"
accessed: 2026-12-11
reliability: B
license: "CC-BY-SA 3.0 / GFDL (cppreference); summarized in our own words, no text copied."
subtopics: ["D04 Drop order (C++ member destruction)", "D03 moves (guaranteed elision, moved-from state)"]
---
## Overview
Three cppreference pages that back the C++-side facts the Rust lessons compare against (RR-001 parts a, d, e).
cppreference is a community-maintained reference that tracks the ISO standard (rated B, not the standard itself).
The page contents below were read through a page-summarizing fetch, not verbatim, so cite them for the gist, not for exact wording.

## Key concepts
- **(a) Destruction sequence** (destructor page, section "Destruction sequence"): after a destructor body finishes
  (and its local automatic objects are gone), the non-static data members are destroyed in **reverse order of
  declaration** (variant members excluded), then direct non-virtual bases in reverse order of construction, then
  virtual bases (only for the most derived object). The same section says a `return` inside a destructor does not
  skip member/base destruction. Contrast with Rust [S010]: fields drop in **declaration** order.
- **(d) Guaranteed copy elision vs NRVO** (copy elision page): since C++17, initializing an object from a
  prvalue of the same class type (including `return T();` and `T x = T(f());`) constructs directly in the
  destination. The page stresses this is not an optimization: no temporary exists, so no copy/move constructor is
  needed (the destructor must still be accessible). **NRVO** (returning a named local, `return v;`) stays
  optional; if it is not applied, the compiler falls back to the move constructor (so one must be available).
  Programs relying on the side effects of copy/move constructors are not portable. No elision is guaranteed in
  constant evaluation. Feature macro `__cpp_guaranteed_copy_elision` = 201606L.
- **(e) Moved-from state** (std::move page, Notes): unless a type says otherwise, a moved-from standard library
  object is in a **valid but unspecified** state: its class invariants hold and operations without preconditions
  (assignment, `clear()`, `empty()`) are safe, but operations with preconditions (e.g. `back()` on an empty
  container) are not. The specific value (an empty string is typical) is unspecified. Self-move-assignment leaves
  the object valid but usually unspecified. Contrast with Rust [S005]: a moved-from binding cannot be used at all (E0382).

## Definitions
| Term | Definition |
|---|---|
| prvalue | Pure rvalue expression such as `T()` or a function call returning by value; since C++17 it initializes its destination directly. |
| NRVO | Named return value optimization: optional elision when returning a local variable by name. |
| valid but unspecified | Invariants hold, concrete value not specified; only precondition-free operations are safe. |

## Worked examples
- Destruction order: a class with members `m1` then `m2`, a base `B`: output order is destructor body, `m2`, `m1`, `B` (illustrative example produced by the fetch tool, not copied from the page; verify by compiling before using it in a lesson).
- Moved-from: after `v.push_back(std::move(str))`, `str.clear()` is fine and `if(!str.empty()) str.back()` is fine; unguarded `str.back()` may be UB.

## Common misconceptions / pitfalls
- "Elision is an optimization the compiler may skip" is true for NRVO but **false for prvalue returns in C++17**.
- "Moved-from means empty": only unspecified; empty is a common outcome, not a guarantee.
- Members are destroyed in the reverse of the *declaration* order, not the order in the constructor's initializer list.

## Notable quotes
none (paraphrased).

## Conflicts with other sources
S007 says Rust drops variables in reverse order "like C++": true for locals. For struct fields, C++ is reverse and Rust is
declaration order [S010] (index conflict 4 is now confirmed on the C++ side).

## Usefulness for teaching
Settles RR-001 (a), (d), (e) for D04/D03/ST03/ST05 comparison prose. Not read from the ISO standard itself; if an
exam item hinges on exact wording, compile a tiny MSVC test. Cited as [S028].
