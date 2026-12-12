---
id: S001
title: "CMake Language manual (cmake-language(7)) plus command pages function(), macro(), return(), if()"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/manual/cmake-language.7.html ; https://cmake.org/cmake/help/latest/command/function.html ; .../command/macro.html ; .../command/return.html ; .../command/if.html"
published: "latest manual (page header showed CMake 4.5.1 for if())"
accessed: 2026-12-11
reliability: A
subtopics: ["variables and references", "quoting", "lists", "scope", "functions vs macros", "if()", "return/PROPAGATE"]
---
Read method: all five pages were read ONLY through the fetch tool's summary, not verbatim. Details marked (verify) were not stated on the fetched text.

## Overview
Official reference for the CMake language syntax and the control-flow and procedure commands. Good for an experienced programmer who wants the exact rules for evaluation, quoting and scope.

## Key concepts
- **Variable reference `${VAR}`** — evaluates to empty string if unset; references nest, innermost first. Lookup order: function call stack, then directory scope, then (if unset/not found) the cache, then empty. (cmake-language, Variable References)
- **`$ENV{VAR}` and `$CACHE{VAR}`** — environment read; direct cache read that skips normal variables. Environment changes via set() affect only the running CMake process, never build/test processes, and are never cached.
- **Reserved names** — those starting with `CMAKE_`, `_CMAKE_`, or `_` plus a command name.
- **Scopes** — block() (new binding scope), function scope, directory scope (each CMakeLists.txt gets a copy of parent bindings; add_subdirectory children cannot change the parent's variables without PARENT_SCOPE), persistent cache. `cmake -P` script uses one directory-like scope.
- **Three argument kinds** — bracket `[=[ ... ]=]` (no escapes, no references, always one argument); quoted `"..."` (escapes and references evaluated, always one argument so `;` is kept); unquoted (evaluated and then split on `;`, empty elements dropped). Prefer quoted/bracket in new code.
- **Lists** — just strings with unescaped `;` separators. `set(x a "b;c")` yields `a;b;c`, i.e. nesting flattens. Quote `"${list}"` to pass a list as one argument; leave it unquoted to expand into many.
- **Escapes** — `\;` stops splitting; regex in a quoted argument needs doubled backslashes (`"[/\\]"`), bracket form avoids that.
- **function() vs macro()** — function opens a new scope and ARGC/ARGV/ARGN/ARGV0.. are real variables; macro is textual substitution (like the C preprocessor) in the caller's scope, so its arguments are not variables and `if(ARGV1)`, `if(DEFINED ARGV2)`, `foreach(x IN LISTS ARGN)` misbehave; use `if(${ARGV1})` or copy `set(l "${ARGN}")`. return() inside a macro returns from the caller, so avoid it. `ARGNC` exists only from CMake 4.5 (function page). Calls are case-insensitive. `cmake_language(CALL ...)` can call either (3.18+).
- **return()** — in an included file stops that file; in a CMakeLists.txt returns to the parent directory (deferred calls run first); in a function returns to the caller. **`return(PROPAGATE var...)`** was added in 3.25 and is honored only with policy CMP0140 NEW (cmake_minimum_required 3.25+); it behaves like set/unset(... PARENT_SCOPE) but also passes through enclosing block() scopes.
- **if() evaluation** — precedence: parentheses; unary tests (COMMAND, DEFINED, EXISTS, POLICY, TARGET, TEST, IS_DIRECTORY...); binary tests (comparisons, MATCHES, IN_LIST, VERSION_*); NOT; AND/OR (left to right, no short circuit).
- **Truthiness** — true: 1 ON YES TRUE Y, non-zero numbers; false: 0 OFF NO FALSE N IGNORE NOTFOUND, empty string, `*-NOTFOUND`. `if(var)` is true when defined and not a false constant.
- **Auto-dereference** — if() dereferences bare names on both sides of comparisons, left of MATCHES/IN_LIST, after NOT, around AND/OR. Env and cache variables are not auto-dereferenced. Quoted/bracket names are literal strings (CMP0054 behavior, default since 3.1; page says that before 4.0 a quoted name could still count as true under CMP0054 old behavior).
- **DEFINED** — true for normal, cache (`CACHE{x}`) or env (`ENV{x}`) variables; plain `DEFINED x` cannot tell normal from cache.
- **TARGET** — true only for targets already created in directories processed so far (order dependent).

## Definitions
| Term | Definition |
|---|---|
| list | string with `;` separators |
| bracket argument | literal one-argument form `[[...]]` |
| directory scope | variable bindings of one CMakeLists.txt, copied from parent on entry |
| PARENT_SCOPE | set/unset in the caller's scope, not the current one |

## Worked examples
```cmake
function(get_version result)
  block(SCOPE_FOR VARIABLES)
    set(${result} "1.2.3")
    return(PROPAGATE ${result})   # needs CMake 3.25+ and CMP0140 NEW
  endblock()
endfunction()
```
if() pitfall: `set(var1 OFF)`, `set(var2 "var1")`: `if(${var2})` expands to `if(var1)` which is false; `if(var2)` is true.

## Common misconceptions / pitfalls
- Unquoted `${list}` is split; `"${list}"` is one argument. Empty unquoted expansions vanish as arguments.
- Macro arguments are not variables (see above); macro body pastes into the caller scope.
- `if(ENV{x})` is always false; use `if("$ENV{x}" STREQUAL ...)`.
- AND/OR do not short-circuit.
- ARGV/ARGN cannot distinguish `;` inside a value from list separators; prefer ARGV#/ARGC.

## Notable quotes
None (paraphrased).

## Conflicts with other sources
None found. The fetched if() summary did not mention CMP0012/CMP0057 (verify on the page if lessons need them).

## Usefulness for teaching
Core for the "language" lessons (days 1-2). 3.x vs 4.x: PROPAGATE is 3.25+; ARGNC is 4.5+; DIAGNOSTIC/RULE tests are 4.4/4.5. Note: the "latest" manual (4.5.1) is newer than the installed 4.4.4, so features marked 4.5 will not work locally.
