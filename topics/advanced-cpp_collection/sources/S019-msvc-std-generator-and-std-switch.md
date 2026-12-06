---
id: S019
title: "MSVC support for std::generator: /std switch docs, std::generator blog post, STL <generator> header guard"
authors: "Microsoft (Learn docs; C++ Team Blog; microsoft/STL repository)"
type: docs
location: "https://learn.microsoft.com/en-us/cpp/build/reference/std-specify-language-standard-version ; https://devblogs.microsoft.com/cppblog/std-generator-standard-library-coroutine-support ; https://github.com/microsoft/STL/blob/main/stl/inc/generator"
published: "2025"
accessed: 2026-12-06
reliability: A
subtopics: ["D08 Coroutines, generator"]
---
## Overview
Three official MSVC sources that settle compiler support for `std::generator`. Needed for the lab setup (MSVC with /std:c++20).

## Key concepts
- **Answer: /std:c++20 does NOT provide std::generator.** The `<generator>` header in microsoft/STL is gated on `_HAS_CXX23`; without it the header emits warning STL4038 ("contents of <generator> are available only with C++23 or later") and defines nothing. Under /std:c++20 use a hand-written generator (see S020).
- **Which switch** - `/std:c++latest`, or `/std:c++23preview` (VS 2022 17.13 Preview 4 and later; it enables only features that are part of C++23). Search results also say newer toolsets accept `/std:c++23` (alias of the preview switch); not verified on the docs page fetched, which lists only preview and latest. Check the installed VS version.
- **Version** - the C++ Team Blog says a std::generator implementation ships since Visual Studio 2022 17.13.
- **Limitations (blog)** - generators and their iterators are move-only; they model input ranges only (no forward-range algorithms); `co_await` of asynchronous operations is not allowed inside; reference-like template arguments can dangle, so give a value type explicitly; the post measured roughly 3x slowdown (MSVC) in one hot-loop example.
- **/std:c++20 itself** - enables C++20 features and /permissive- conformance mode. Coroutines (`<coroutine>`) are part of C++20 and available there.

## Definitions
| Term | Definition |
|---|---|
| /std:c++latest | all implemented features of the next draft, incl. experimental/in-progress |
| /std:c++23preview | only features that are in C++23, preview ABI |
| _HAS_CXX23 | internal STL macro true when the C++23 mode is selected |

## Worked examples
Blog example structure: an infinite Fibonacci coroutine returning `std::generator<int>`, piped through `views::drop(6) | views::take(3)` and summed with `ranges::fold_left` (laziness: only requested values computed). Useful as a preview after the hand-written version.

## Common misconceptions / pitfalls
- "std::generator is a C++20 coroutine library feature" - C++20 has only the language machinery and `<coroutine>`; the generator type is C++23.
- Preview/latest switches may change ABI across releases.

## Notable quotes
None used.

## Conflicts with other sources
S010 (cppreference) marks std::generator as C++23, consistent with this. The exact name of the newest switch (/std:c++23) was not confirmed on the fetched docs page.

## Usefulness for teaching
D08: decides that the lab course writes its own generator and treats std::generator as a preview. Facts about compiler version are dated 2025; recheck.
