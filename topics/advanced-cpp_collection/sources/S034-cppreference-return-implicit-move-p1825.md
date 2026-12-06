---
id: S034
title: "cppreference: return statement (automatic move) + WG21 P1825R0 'Merged wording for P0527R1 and P1155R3'"
authors: "cppreference.com contributors; WG21 paper P1825R0 (merges P0527R1 by David Stone and P1155R3 by Arthur O'Dwyer)"
type: docs
location: "https://en.cppreference.com/w/cpp/language/return ('Automatic move from local variables and parameters'); https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p1825r0.html"
published: "P1825R0: 2019; cppreference unknown"
accessed: 2026-12-06
reliability: A
subtopics: ["D01 Value categories and move semantics"]
---
## Overview
Confirms the C++20 widening of implicit move to rvalue-reference parameters (RR-006) and the further C++23 change.

## Key concepts
- **Move-eligible expression** - a (parenthesized) identifier naming an automatic-storage variable declared in the body or parameter list of the innermost function/lambda, of a non-volatile object type or, since C++20, a non-volatile rvalue reference to object type.
- **C++20 effect** - `T f(T&& arg){ return arg; }` moves `arg` implicitly (two-stage overload resolution: try as rvalue first, fall back to lvalue). `return std::move(arg);` remains correct but is redundant here.
- **Before C++20** - only by-value parameters and locals were eligible, so an `X&&` parameter needed `std::move` (consistent with S007).
- **C++23** - move-eligible expressions are treated as xvalues (single resolution), which also permits returning `T&&` that refers to a parameter: `T&& f(T&& arg){ return arg; }`. Feature macro `__cpp_implicit_move` = 202207L.
- **P1825R0** - wording merge that adds rvalue-reference variables to "implicitly movable entities" for return and throw; Annex note says it can break C++17 code (e.g. a private move constructor in a base class now selected and inaccessible).

## Definitions
| Term | Definition |
|---|---|
| Move-eligible expression | Identifier expression the compiler may treat as an rvalue in return/throw/co_return |

## Worked examples
cppreference example: `MoveOnly move_11(MoveOnly&& arg){ return arg; }` OK since C++20; `MoveOnly&& move_23(MoveOnly&& arg){ return arg; }` OK since C++23 (paraphrased).

## Common misconceptions / pitfalls
- Implicit move applies to the plain identifier only, not `return arg.member;` or `return cond ? a : b;`.
- Returning `T&&` to a parameter is a different feature (C++23) and does not become safer: it still refers to the caller's object.
- Under /std:c++17 or earlier modes, the C++20 rule does not apply (compiler support in lab setup not checked here).

## Notable quotes
None.

## Conflicts with other sources
S007 states std::move is needed for an X&& parameter: true before C++20; superseded from C++20 (this source). Not a real conflict, a version difference.

## Usefulness for teaching
L01 section 3: removes the [unsourced] mark. Advanced; do not teach `return std::move(local)` as an optimization.
