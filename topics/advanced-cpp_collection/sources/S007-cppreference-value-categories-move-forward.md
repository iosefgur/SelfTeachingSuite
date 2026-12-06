---
id: S007
title: "cppreference: Value categories; std::forward / std::move; move constructor and rule of three/five; plus Scott Meyers, Universal References in C++11"
authors: "cppreference.com contributors; Scott Meyers (isocpp.org blog, 2012)"
type: docs
location: "https://en.cppreference.com/w/cpp/language/value_category ; https://en.cppreference.com/w/cpp/utility/forward ; https://en.cppreference.com/w/cpp/language/rule_of_three ; https://en.cppreference.com/w/cpp/language/move_constructor ; https://isocpp.org/blog/2012/11/universal-references-in-c11-scott-meyers"
published: "living reference; Meyers article Nov 2012"
accessed: 2026-12-06
reliability: A
subtopics: ["D01 Value categories and move semantics", "D02 Perfect forwarding and universal references", "D03 Special member functions, rule of 0/3/5"]
---
## Overview
The reference pages define the language rules (value categories, forwarding, special members); the Meyers article gives the classic readable explanation of "T&& is not always an rvalue reference". Reliability A for the cppreference pages; the Meyers text is a long-standing expert article (terminology later standardised as "forwarding reference").

## Key concepts
- **Two independent properties** - every expression has a type and a value category: prvalue, xvalue or lvalue (glvalue = lvalue or xvalue; rvalue = prvalue or xvalue). A glvalue determines the identity of an object; a prvalue computes a value or initialises an object; an xvalue is an "expiring" glvalue whose resources may be reused. (value_category)
- **Named things are lvalues** - an rvalue-reference variable is itself an lvalue when used by name, which is why std::move and std::forward exist.
- **std::move vs std::forward** - move is an unconditional cast to an xvalue; forward casts conditionally: it yields an rvalue only if the argument was originally passed as an rvalue (T deduced as a non-reference), otherwise an lvalue. It is meaningful only with a forwarding reference parameter. (forward)
- **Forwarding (universal) reference** - T&& where T is deduced (function template parameter or auto&&) binds to anything; a T&& with T fixed (e.g. vector<T>&&, or a class's own template parameter) is a plain rvalue reference; const T&& is not forwarding. Reference collapsing decides the result. (Meyers; reference rules)
- **Special members** - the implicit move operations are not generated if the user declares copy operations or a destructor (and vice versa in part); the rule of three (copy ctor, copy assign, destructor) extends to five with the move pair; the rule of zero says: write none, let members (smart pointers, containers) own resources. (rule_of_three, move_constructor)
- **noexcept moves** - containers prefer moving only when it cannot throw (move_if_noexcept), so moves should be noexcept.

## Definitions
| Term | Definition |
|---|---|
| prvalue / xvalue / lvalue | Expression categories: pure temporary value / expiring object / has identity and not expiring |
| Forwarding reference | Parameter T&& (T deduced) that preserves the argument's value category when passed through std::forward |
| Reference collapsing | & with && collapses to &; only && with && stays &&|
| Rule of zero | Classes that own nothing directly define no special members |

## Worked examples (paraphrased)
- Wrapper like make_unique / emplace_back: forward arguments to a constructor, showing which constructor overload (copy or move) is chosen for an lvalue and an rvalue argument.
- Move-only argument: passing a unique_ptr through a forwarding wrapper works only with forward/move.
- Show that a function taking Widget&& parameter and returning it by name needs std::move, but returning a local by name does not (and std::move there inhibits copy elision).

## Common misconceptions / pitfalls
- "&& always means rvalue reference".
- Using std::move on a forwarding reference (steals from lvalues) or std::forward on a non-forwarding parameter.
- Using an object after std::move: valid but unspecified state, only assign/destroy is safe.
- Returning std::move(local) (disables RVO).
- A greedy forwarding constructor hijacking copy construction of non-const lvalues.

## Notable quotes
- Meyers: "If a variable or parameter is declared to have type T&& for some deduced type T, that variable or parameter is a universal reference." (Universal References in C++11)

## Conflicts with other sources
Terminology: Meyers says "universal reference", the standard and cppreference say "forwarding reference"; identical rule. S013 F.18/F.19 give the pass-by guidelines.

## Usefulness for teaching
Core for D01-D03. Prerequisite: S-level knowledge of basic move semantics from the earlier course; this source supplies the precise vocabulary and edge cases.
