---
id: S010
title: "cppreference: Coroutines (C++20) and std::generator; Lewis Baker, C++ Coroutines: Understanding the promise type"
authors: "cppreference.com contributors; Lewis Baker"
type: docs
location: "https://en.cppreference.com/w/cpp/language/coroutines ; https://en.cppreference.com/w/cpp/coroutine/generator ; https://lewissbaker.github.io/2018/09/05/understanding-the-promise-type"
published: "cppreference living; Baker post 2018-09-05 (based on the Coroutines TS)"
accessed: 2026-12-06
reliability: A
subtopics: ["D08 Coroutines: concepts and a generator", "D07 Ranges and views"]
---
## Overview
cppreference gives the exact C++20 rules: what makes a function a coroutine, the coroutine state, promise object, handle, and the transformation of co_await, co_yield and co_return. Baker's article explains step by step what the compiler does with a promise type and how to customise it; it is the standard practical explanation (reliability B+ for the blog, A for the reference). The standard library only supplies std::generator from C++23, so in C++20 a generator must be hand-written.

## Key concepts
- **What makes a coroutine** - the use of co_await, co_yield or co_return in the body; restrictions: no plain return, not constexpr, not main, not a constructor/destructor. (coroutines)
- **Three pieces of state** - the heap-allocated coroutine frame (parameters copies, locals across suspension points, promise), the promise object (customisation point written by the library author), and the std::coroutine_handle (non-owning handle used to resume or destroy). Allocation of the frame can be elided by the compiler or customised via the promise. (coroutines; Baker "Allocating a coroutine frame")
- **Promise interface** - get_return_object (what the caller gets), initial_suspend / final_suspend (start lazily or eagerly, suspend at the end), return_void / return_value, unhandled_exception, yield_value (for co_yield), plus optional await_transform and custom operator new. (Baker; coroutines)
- **Awaitables** - co_await calls await_ready, await_suspend, await_resume on an awaiter; suspend_always and suspend_never are the trivial awaiters. The awaiter decides whether and where the coroutine continues.
- **Generator** - a coroutine whose promise stores the yielded value and suspends at each co_yield; the caller wraps the handle in a move-only type with begin()/end() iterators. std::generator<T> (C++23, <generator>) is a ready input range; it integrates with ranges pipelines (S009).
- **Lifetime hazards** - the frame owns copies of by-value parameters, but reference parameters and lambda captures may dangle once the caller returns; a coroutine handle must be destroyed exactly once; resuming a finished coroutine is undefined.
- **Not about threads** - coroutines are suspendable functions, not concurrency by themselves; where they resume is decided by the awaiter/scheduler.

## Definitions
| Term | Definition |
|---|---|
| Coroutine frame | Dynamically allocated state holding locals, parameters and the promise across suspensions |
| Promise type | Customisation class looked up from the coroutine's return type |
| Awaiter | Object with await_ready/await_suspend/await_resume that governs one co_await |
| Symmetric transfer | await_suspend returning a handle to resume next without stack growth |

## Worked examples (paraphrased)
- Lazy generator of Fibonacci numbers: hand-written promise with yield_value, final_suspend returning suspend_always, iterator holding the handle; then the same with std::generator.
- A task type that starts lazily and returns a value on co_await (outline of the promise methods only).
- Dangling-reference demonstration: coroutine parameter taken by const reference to a temporary.

## Common misconceptions / pitfalls
- Thinking co_await creates a thread.
- Forgetting final_suspend suspension, which destroys the frame before the caller reads the result.
- Capturing locals by reference in a coroutine lambda that outlives them.
- Copying the generator object (it must be move-only).

## Notable quotes
- none.

## Conflicts with other sources
Baker's post is written against the Coroutines TS; names and behaviour match C++20 for the parts used, but minor details (e.g. allocation functions) should be checked against cppreference.

## Usefulness for teaching
D08 (concept, promise, generator) and as a bridge to D07. Difficulty: advanced; one day is enough for "what it is" plus a working generator, not async frameworks. Library support (cppcoro, libunifex, std::execution) is out of scope. Thin: only two sources; add an MSVC-specific note if a compiler issue appears.
