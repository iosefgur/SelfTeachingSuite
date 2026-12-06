---
id: S020
title: "My tutorial and take on C++20 coroutines"
authors: "David Mazieres"
type: web
location: "https://www.scs.stanford.edu/~dm/blog/c++-coroutines.html"
published: "2021-02"
accessed: 2026-12-06
reliability: B
subtopics: ["D08 Coroutines, generator"]
---
## Overview
Tutorial by a Stanford professor that builds coroutine understanding step by step and finishes with a generic hand-written generator. Includes a critical editorial. Written for GCC 10 / Clang in early 2021, so flags differ from MSVC.

## Key concepts
- **co_await sequence** - saves locals on the heap, creates a coroutine_handle, calls the awaiter's await_ready / await_suspend / await_resume.
- **Return object + promise_type** - the promise (nested in the return type) provides get_return_object, initial_suspend, final_suspend, yield_value, return_void, unhandled_exception. `co_yield e` means `co_await p.yield_value(e)`.
- **Hand-written generator** - promise stores the current value and an exception_ptr; initial and final suspend are `suspend_always` (lazy start, handle valid after completion for `done()`); Generator owns the handle, destroys it in its destructor, copy deleted; `operator()` resumes and rethrows stored exceptions.
- **Lifetime** - a handle is like a raw pointer; destroy the state exactly once; `final_suspend` = `suspend_never` self-destroys so the handle is then invalid.
- **Flags** - GCC 10 needed `-fcoroutines -std=c++20`. MSVC with /std:c++20 needs no extra flag (see S019); not covered by this source.

## Definitions
| Term | Definition |
|---|---|
| coroutine_handle | non-owning pointer to the suspended coroutine frame |
| promise_type | customization object that defines coroutine behaviour |
| awaiter | object with await_ready/await_suspend/await_resume |

## Worked examples
Step-by-step progression: simple co_await -> handle -> return object -> promise -> co_yield -> co_return -> generic Generator<T>. Reusable as the spine of the generator lesson (rewrite the code ourselves; none copied).

## Common misconceptions / pitfalls
- Falling off the end without return_void / return_value is undefined behaviour.
- Resuming a destroyed coroutine is UB; do not test a handle as a bool, use `done()`.
- Exceptions after the first suspension do not propagate to the caller; store and rethrow.
- `std::promise` is unrelated to a coroutine promise type.
- Leaking the handle if the return object is discarded.

## Notable quotes
None used.

## Conflicts with other sources
S010 (Baker) agrees on the promise model; editorial opinions on API design are the author's own.

## Usefulness for teaching
D08 main tutorial source for the hand-written generator exercise. Intermediate-advanced.
