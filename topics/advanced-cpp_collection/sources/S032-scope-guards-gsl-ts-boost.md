---
id: S032
title: "Modern scope guards: GSL final_action/finally, std::experimental::scope_exit, Boost.Scope"
authors: "Microsoft GSL (GitHub); cppreference.com; Boost.Scope documentation"
type: docs
location: "https://github.com/microsoft/GSL/blob/main/include/gsl/util ; https://en.cppreference.com/w/cpp/experimental/scope_exit ; https://www.boost.org/doc/libs/latest/libs/scope/doc/html/scope/scope_guards.html"
published: unknown
accessed: 2026-12-06
reliability: A
subtopics: ["D17 Idioms (RAII/ScopeGuard)", "D12 Exception safety"]
---
## Overview
Three maintained implementations of the ScopeGuard idea, for choosing what to use in practice. Core Guidelines E.19 recommends `final_action` (see S013).

## Key concepts
- **gsl::final_action / finally** - stores a callable; destructor (noexcept) runs it if the internal invoke flag is true. Constructors noexcept; move constructor transfers the flag and disarms the source; copy and all assignment are deleted. `finally(f)` helper is `[[nodiscard]]`-style so a discarded temporary (guard destroyed immediately) triggers a warning. There is no dismiss.
- **std::experimental::scope_exit** (Library Fundamentals TS v3, `<experimental/scope>`; not in the standard library) - active/inactive; `release()` makes it permanently inactive; move releases the source; not copyable or move-assignable. `scope_fail` / `scope_success` run only on exceptional / normal exit. Caution: a lambda capturing a returned local by reference may see it already moved/returned.
- **Boost.Scope** - `scope_exit`, `scope_success`, `scope_fail`, `defer_guard`; `set_active(bool)` replaces release; success/fail decided by uncaught-exception count (not valid with coroutines/fibers) or error-code checker; macro-free.
- **Commit pattern** - with `scope_exit`, call `release()`/`set_active(false)` on success (the old Dismiss); with `scope_fail` no dismiss is needed.

## Definitions
| Term | Definition |
|---|---|
| final_action | GSL's scope guard type, returned by `gsl::finally` |
| scope_fail | Guard that runs its action only when the scope is left by an exception |

## Worked examples
cppreference example: a bool set in a scope_exit lambda becomes true on both normal and exceptional exit, compared against hand-written try/catch (summarized, not copied). Lesson idea: write a 10-line `ScopeGuard` with a `dismiss()` and compare to `finally`.

## Common misconceptions / pitfalls
- Throwing from a guard action during unwinding terminates.
- Heap-allocating a guard, or guard temporaries destroyed immediately.
- Capturing by reference something moved from or destroyed before the guard runs.

## Notable quotes
None.

## Conflicts with other sources
S031 uses Dismiss; GSL has none; TS/Boost use release()/set_active. Naming differs, semantics equivalent.

## Usefulness for teaching
L09 second source for ScopeGuard (RR-004), plus availability note: scope_exit is TS-only; GSL needs a library install.
