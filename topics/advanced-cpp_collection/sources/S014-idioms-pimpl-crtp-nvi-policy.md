---
id: S014
title: "Idiom references: Herb Sutter GotW #100 Compilation Firewalls (pimpl); Wikipedia on CRTP, Non-virtual interface pattern and Modern C++ Design (policy-based design)"
authors: "Herb Sutter; Wikipedia contributors"
type: web
location: "https://herbsutter.com/gotw/_100/ ; https://en.wikipedia.org/wiki/Curiously_recurring_template_pattern ; https://en.wikipedia.org/wiki/Non-virtual_interface_pattern ; https://en.wikipedia.org/wiki/Modern_C%2B%2B_Design"
published: "GotW #100 (C++11 update of GotW #24); Wikipedia living pages"
accessed: 2026-12-06
reliability: B
subtopics: ["D10 Polymorphism alternatives: CRTP and variant + visit", "D13 API design", "D15 Structural patterns: adapter, decorator, pimpl/bridge, proxy", "D17 C++ idioms: RAII, NVI, policy-based design"]
---
## Overview
Four short sources on four named idioms. GotW #100 is by a standards-committee leader and is the authoritative treatment of the pimpl idiom (A for that part); the Wikipedia pages are encyclopaedic overviews (B/C: corroborate with S005, S006 and S013 before teaching details; code samples there are mostly C# or other languages for NVI).

## Key concepts
- **Pimpl (compilation firewall)** - a public class holds an opaque pointer to a forward-declared implementation class; changing private members then does not force dependants to recompile, and header includes shrink. C++ requires callers to see size, layout and all member functions (including private ones for overload resolution), which is the cost pimpl removes. Sutter reports build times halved in one project by pimpl-ing a few widely included classes. (GotW #100)
- **Pimpl in C++11 form** - hold the impl through std::unique_ptr; the destructor and move operations must be defined where the impl type is complete (in the .cpp); decide which members go into the impl (private data only, all private members, everything with the public class as pure forwarding handle/body). Does the impl need a back pointer? Discussed in the article. (GotW #100)
- **CRTP** - a class derives from a class template instantiated with itself; the base calls derived members via a static cast, giving static polymorphism and mixin-style code reuse without virtual calls. It is a form of F-bounded polymorphism; the name was coined by Coplien in 1995 and ATL used it independently. (Wikipedia)
- **NVI (non-virtual interface)** - public methods are non-virtual and call private or protected virtual hooks; this lets the base add pre/post conditions, logging or locking around customisation points and mitigates the fragile-base-class problem; closely related to Template Method. (Wikipedia)
- **Policy-based design** - a host class template takes policy classes as template parameters, each implementing one orthogonal aspect (storage, threading, checking); a compile-time Strategy popularised by Alexandrescu's Modern C++ Design; allocators are the standard example. (Wikipedia)

## Definitions
| Term | Definition |
|---|---|
| Pimpl | Pointer to implementation hiding private details behind an incomplete type |
| CRTP | Derived class passes itself as template argument to its base |
| NVI | Public non-virtual function wrapping private virtual customisation points |
| Policy | Small class (or concept-constrained type) injected as template argument to define one behaviour |

## Worked examples (paraphrased)
- Widget class with pimpl via unique_ptr: show the link error when the destructor is defaulted in the header.
- CRTP mixin that adds comparison operators or an instance counter to any class.
- NVI: base class save() that validates, calls virtual do_save(), then logs.
- Policy host: a small container parameterised by a checking policy (checked vs unchecked access).

## Common misconceptions / pitfalls
- Pimpl with unique_ptr and an incomplete type in an inline destructor.
- CRTP derived class passing the wrong type (copy-paste), and accessing derived members when the type is still incomplete.
- Making virtual functions public "just in case" (breaks NVI).
- Too many policies: combinatorial explosion, hard-to-read type names; concepts can express policy requirements.

## Notable quotes
- none (paraphrased).

## Conflicts with other sources
S005 (Deducing This) presents C++23 explicit object parameters as a cleaner alternative to CRTP; Wikipedia does not. S006 treats policy-based design as a full chapter, Wikipedia in a paragraph.

## Usefulness for teaching
D13/D15/D17 and the CRTP half of D10. Medium reliability for the Wikipedia parts: cross-check with S006 (Chapters 8, 15, 16 file list) and S013.
