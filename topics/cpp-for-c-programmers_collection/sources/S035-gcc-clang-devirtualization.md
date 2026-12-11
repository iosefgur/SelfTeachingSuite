---
id: S035
title: "GCC Optimize Options (-fdevirtualize, -fwhole-program, -flto) and Clang LTO Visibility (whole-program vtables)"
authors: "GNU Project; LLVM project"
type: docs
location: "https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html ; https://clang.llvm.org/docs/LTOVisibility.html ; https://clang.llvm.org/docs/UsersManual.html (searched first 100k chars; no relevant text)"
published: "unknown (current manuals)"
accessed: 2026-12-11
reliability: A
subtopics: ["Inheritance, virtual functions & vtables (vs C function-pointer tables)", "Tooling: warnings, sanitizers, Core Guidelines", "Compilation model: headers, ODR, modules"]
---
## Overview
Answers RR-003 (A-rated corroboration for S030). Official compiler documentation for devirtualization switches and the visibility rules that enable whole-program devirtualization in Clang. Only the first 100k characters of the very long GCC page were read (the sections for the options below are within that range).

## Key concepts
- **-fdevirtualize (GCC)** — turns virtual calls into direct calls when the compiler can determine the target, within a function and interprocedurally; enabled at `-O2`, `-O3`, `-Os`.
- **-fdevirtualize-speculatively (GCC)** — converts a virtual call into a conditional direct call (guard on the actual target; falls back to the virtual call) and may later revert if it seems useless. No `-O` level listed on the page we read.
- **-fdevirtualize-at-ltrans (GCC)** — more devirtualization when the link-time optimizer runs in local-transformation mode; significantly increases streamed data; off by default.
- **-fwhole-program (GCC)** — assumes the unit is the whole program: public symbols other than `main` and those marked `externally_visible` become static, enabling more inter-procedural optimization.
- **-flto (GCC)** — link-time optimization merges GIMPLE from many object files so interprocedural optimization (including devirtualization) crosses translation-unit boundaries; options must be given at both compile and link time.
- **Clang LTO visibility** — `-fwhole-program-vtables` (and CFI `-fsanitize=cfi-vcall`) need the full class hierarchy, so they apply only to classes with *hidden* LTO visibility. Classes with internal linkage are hidden; on non-Windows, classes with default/other-than-hidden symbol visibility (e.g. `-fvisibility=default` or the visibility attribute) are public; classes defined in non-LTO translation units are always public. The linker option `--lto-whole-program-visibility` (lld) refines public classes to hidden unless marked `[[clang::lto_visibility_public]]`. Defining a hidden class in several linkage units is effectively an ODR violation.
- **Summary for teaching** — devirtualization needs knowledge of all possible dynamic types. Sources of that knowledge: the object's exact type is known locally (S030), `final` (S029), internal linkage / anonymous namespaces (hidden visibility), and whole-program or LTO builds.

## Definitions
| Term | Definition |
|---|---|
| Devirtualization | Replacing an indirect virtual call by a direct (inlinable) call |
| Speculative devirtualization | Guarded direct call with a virtual fallback |
| LTO visibility | Whether a class can be referenced/derived outside the LTO unit |

## Worked examples
No code in the pages read. Reusable sketch (our own): `struct Base{virtual int f();}; struct D final : Base{int f() override;}; int g(D& d){return d.f();}` — direct call because `D` is `final`; with a non-final `D` it stays indirect unless LTO/whole-program shows no further subclass.

## Common misconceptions / pitfalls
- `-fwhole-program` is for executables built from one unit; it hides symbols, so not for libraries.
- Not verified from the pages read: the flag text for Clang's `-fwhole-program-vtables` itself (found only as a requirement in the LTO Visibility page; the Users Manual first 100k chars had no entry) and `-fvirtual-function-elimination`. Do not cite exact Clang flag semantics beyond the LTO Visibility page.
- Speculative devirtualization is the default? — not stated; do not claim.

## Notable quotes
- "Assume that the current compilation unit represents the whole program being compiled." — GCC manual, `-fwhole-program`.

## Conflicts with other sources
none found; consistent with S030 (blog) and S029 (`final`). S030 stays C but its qualitative claims are now corroborated by A-rated docs (not its exact examples).

## Usefulness for teaching
ST12 qualitative statements; intermediate/advanced. Gap: no measurements of virtual vs function-pointer call cost.
