---
id: S031
title: "Generic<Programming>: Change the Way You Write Exception-Safe Code - Forever"
authors: "Andrei Alexandrescu, Petru Marginean"
type: web
location: "https://jacobfilipp.com/DrDobbs/articles/CUJ/2000/cexp1812/alexandr/alexandr.htm (mirror of the Dr. Dobb's / C++ Experts Forum article; drdobbs.com host did not resolve)"
published: "2000-12"
accessed: 2026-12-06
reliability: B
subtopics: ["D17 Idioms (RAII/ScopeGuard)", "D12 Exception safety"]
---
## Overview
The original ScopeGuard article. It motivates an all-or-nothing operation (database update plus in-memory update, either may throw) and offers a generic RAII undo helper.

## Key concepts
- **Alternatives rejected** - try/catch brute force and a hand-written RAII class per undo action are clumsy; ignoring the risk is dangerous.
- **ScopeGuard** - after each step, create a guard that undoes it if the scope exits early.
- **Dismiss / commit** - when all steps succeed, call `Dismiss()` on every guard so nothing is rolled back.
- **MakeGuard / MakeObjGuard** - factory functions deduce types for function or member-function undo actions; `ByRef` wraps arguments the guard must reference rather than copy.
- **ON_BLOCK_EXIT** - macro creating an unnamed guard that runs at block end (e.g. fclose).
- **Safety rules** - guard destructors swallow exceptions with catch(...) since throwing destructors can terminate; guard only operations you trust to be undoable; use guards as automatic variables only (not members, container elements or heap objects).

## Definitions
| Term | Definition |
|---|---|
| ScopeGuard | Object whose destructor runs a stored undo action unless dismissed |

## Worked examples
Instant-messaging "add friend": step 1 write DB, guard that removes it; step 2 push to vector; dismiss guards on success.

## Common misconceptions / pitfalls
- Forgetting to dismiss runs the undo on the success path.
- Capturing by value instead of by reference (hence ByRef) in 2000-era code; modern lambdas replace MakeGuard/ByRef.

## Notable quotes
None.

## Conflicts with other sources
Later designs (S032: scope_exit/scope_fail/scope_success, release/set_active) remove most need to call Dismiss; a 2014 WG21 paper N4152 (seen in search results only, not read) argues the same. Article code is pre-C++11.

## Usefulness for teaching
L09: history, commit/dismiss pattern, exception-safety rationale. Use modern syntax in code.
