---
id: S002
title: "CMake command reference: list(), string(), foreach()"
authors: "Kitware / CMake project"
type: docs
location: "https://cmake.org/cmake/help/latest/command/list.html ; .../command/string.html ; .../command/foreach.html"
published: "latest manual (4.5.x)"
accessed: 2026-12-11
reliability: A
subtopics: ["list commands", "string commands", "foreach", "regular expressions", "3.x vs 4.x differences"]
---
Read method: all three pages were read ONLY through the fetch tool's summary, not verbatim.

## Overview
Reference for the everyday data-manipulation commands of the CMake language. Useful for teaching list/string idioms and for flagging which subcommands need newer CMake versions.

## Key concepts
- **list() modifies in the current scope** — APPEND, PREPEND, INSERT, FILTER, POP_*, REMOVE_*, REVERSE, SORT, TRANSFORM write the result to the current scope even when the list came from a parent; to propagate use set(... PARENT_SCOPE) or return(PROPAGATE).
- **Read/search** — LENGTH, GET (negative indices count from end), JOIN (3.12), SUBLIST (3.12), FIND (returns -1 if absent).
- **Modify** — APPEND (undefined variable treated as empty), PREPEND (3.15), INSERT (index 0..N), POP_BACK/POP_FRONT (3.15), REMOVE_ITEM, REMOVE_AT, REMOVE_DUPLICATES (keeps first occurrence), FILTER INCLUDE/EXCLUDE REGEX (3.6).
- **TRANSFORM (3.12)** — applies APPEND, PREPEND, TOLOWER, TOUPPER, STRIP, GENEX_STRIP, REPLACE to all or selected (AT/FOR/REGEX) elements; never changes element count.
- **SORT** — default string, case-sensitive, ascending; COMPARE/CASE/ORDER from 3.13; NATURAL compare 3.18.
- **New in 4.x (not in 3.x)** — list(FILTER ... PREDICATE), list(TRANSFORM APPLY / PREDICATE selector), list(SORT COMPARATOR) all 4.4 (user-supplied functions); string(REGEX QUOTE) 4.2; string(JSON GET_RAW / STRING_ENCODE) 4.3; JSON PARTIAL_EQUAL 4.4; JSON ARRAY_SPLIT 4.5. Installed CMake is 4.4.4, so 4.5 items will not run locally.
- **4.1 behavior change** — `^` anchor in string(REGEX ...) and list(TRANSFORM REPLACE) now matches only at the start of the input / each element (policy CMP0186); zero-length regex matches are allowed.
- **string()** — FIND (byte positions, REVERSE), REPLACE (plain), REGEX MATCH/MATCHALL/REPLACE (replacement groups `\1`..`\9`, write `\\1` in code), APPEND (3.4), PREPEND (3.10), CONCAT, JOIN (3.12; prefer list(JOIN) for lists), TOLOWER/TOUPPER, LENGTH (bytes), SUBSTRING (-1 = to end), STRIP, REPEAT (3.15), COMPARE, HASH, MAKE_C_IDENTIFIER, TIMESTAMP, UUID, CONFIGURE, JSON (3.19).
- **foreach()** — `foreach(x a b c)`; `RANGE stop` is inclusive of stop (0..stop); `RANGE start stop step`; `IN LISTS A B` / `IN ITEMS ...` (LISTS A == ITEMS ${A}); `IN ZIP_LISTS` (3.17) with one variable gives `x_0`, `x_1`..., shorter list yields empty values; break()/continue(); loop variable scope governed by CMP0124.

## Definitions
| Term | Definition |
|---|---|
| ZIP_LISTS | parallel iteration over several lists |
| CMP0186 | 4.1 policy making regex `^` anchor match only at start of each input |
| CMP0124 | loop variable is only visible inside foreach |

## Worked examples
```cmake
foreach(i RANGE 2 10 4)        # 2, 6, 10
  message(STATUS "i=${i}")
endforeach()
list(APPEND En one two)
list(APPEND Fr un)
foreach(en fr IN ZIP_LISTS En Fr)   # second iteration: fr empty
  message(STATUS "${en} ${fr}")
endforeach()
set(C "4 5")
foreach(X IN LISTS C)  # one iteration; element contains a space
```

## Common misconceptions / pitfalls
- `set(var "a b c")` is a single element, not three.
- `foreach(i RANGE 3)` runs 4 times (0..3).
- Elements with unbalanced `[`/`]` or trailing backslash are not safe in lists.
- Empty-element handling in lists was not described on the fetched list() text (verify in the cmake-language page on lists).
- The fetched string() text did not describe CMAKE_MATCH_<n> (it is documented with if(MATCHES), see S001).

## Notable quotes
None.

## Conflicts with other sources
None found.

## Usefulness for teaching
Good for a reference table lesson and exercises with `cmake -P`. Warn learners that 4.4+ function-callback forms are new.
