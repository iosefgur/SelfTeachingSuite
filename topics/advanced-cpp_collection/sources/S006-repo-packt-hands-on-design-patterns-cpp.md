---
id: S006
title: "Hands-On-Design-Patterns-with-CPP (companion code, Packt)"
authors: "Fedor G. Pikus (book author); Packt (publisher)"
type: web
location: "https://github.com/PacktPublishing/Hands-On-Design-Patterns-with-CPP (branch master; README and file tree read, sources not read)"
published: "book 2019 (code repo last push 2023-01-18); MIT licence"
accessed: 2026-12-06
reliability: B
subtopics: ["D03 Special member functions, rule of 0/3/5", "D04 Variadic templates, fold expressions, CTAD", "D05 SFINAE, concepts and type traits", "D09 Type erasure", "D10 Polymorphism alternatives: CRTP and variant + visit", "D11 Allocators and PMR basics", "D12 Exception safety guarantees", "D13 API design", "D14 Creational patterns: factory, builder, singleton pitfalls", "D15 Structural patterns: adapter, decorator, pimpl/bridge, proxy", "D16 Behavioural patterns: observer, strategy, command, state, visitor", "D17 C++ idioms: RAII, NVI, policy-based design"]
---
## Overview
Code companion of an expert-written book that treats patterns mainly as C++ idioms built with generic programming (RAII, type erasure, CRTP, policy-based design, ScopeGuard, Visitor), not as the 23 GoF classes. The README lists the book's goals and tooling but no chapter titles; chapter themes below are inferred from folder and file names, not from the book's table of contents. The book text itself is not in the repo or in library/.

## Structure
- Folders Chapter04 to Chapter18 (Chapters 1-3 and 14 have no code in the repo). .C source files named by variant (e.g. numbered steps 01_, 02_, 02a_ that evolve one design).
- README: software list (Google Benchmark for chapters 5, 6, 8-11, 15; Google Test for 5; GSL for 3-4; Folly for 11), errata, author bio.

## Chapter themes (inferred from file names)
| Folder | Theme |
|---|---|
| 04 | swap: member vs non-member, std::swap, ADL, rollback (strong guarantee) |
| 05 | RAII: memory and mutex handles, scoped pointer, benchmarks |
| 06 | smart pointer with type-erased deleter |
| 07 | SFINAE, overload sets, is_class / is_valid detection, incomplete types |
| 08 | CRTP: function-call and comparison operators, registry, visitor |
| 09 | named arguments, method chaining, builder, polymorphic chaining |
| 10 | local buffer optimisation: custom malloc, string, vector |
| 11 | ScopeGuard: from try/catch to RAII to lambda guards, on-exit / on-fail variants, type-erased guard |
| 12 | friend factory: generating operators via friends and CRTP |
| 13 | virtual construction: polymorphic copy, unique_ptr clone, type registry, calling virtuals in ctor/dtor |
| 15 | Singleton: eager, lazy-leaky, Meyers, with pimpl, "no access" variants |
| 16 | Policy-based design: scoped_ptr / shared_ptr built from policies, pack |
| 17 | Decorator and Adapter: locking queue decorator, curry/bind/lambda adapters, template-template adapters, value decorators |
| 18 | Visitor: basic, with arguments/return values, over containers/composites, serialization, acyclic, static |

## Worth teaching
- swap and copy-and-swap style strong guarantee (D03, D12).
- ScopeGuard progression: a compact tour of RAII, lambdas, type erasure and exceptions (D12, D17).
- SFINAE concepts for understanding legacy code before moving to concepts (D05).
- Policy-based design as compile-time Strategy (D17).
- Singleton variants in one place (D14) and visitor variants (D16).
- Local buffer / small-object optimisation as the practical side of allocation (D11).

## Limitations
- C++11/14/17-era code; no concepts, ranges or coroutines; uses third-party libraries (Folly, GSL, Benchmark).
- Only the README and file list were read here; reading specific chapters from the book itself is needed for details. Tooling and chapter themes are therefore stated with moderate confidence.
- .C extension is non-standard for MSVC (needs /TP or renaming).

## Common misconceptions / pitfalls highlighted (from file naming only)
- File names such as 02a_scoped_ptr_bug (Chapter16), the movable-pointer step (04_) and the enable_if steps (08_) suggest pitfalls around copy/move and constructors enabled by accident; confirm in the book text before teaching.

## Notable quotes
- none.

## Conflicts with other sources
S004 treats Singleton as a classic hierarchy; this repo treats it as an idiom with seven implementation strategies. S013 I.3 advises avoiding singletons altogether.

## Usefulness for teaching
Idiom depth for D05, D09, D12, D17; reading list for advanced students. Reliability B (credible author, but only code and README were examined).
