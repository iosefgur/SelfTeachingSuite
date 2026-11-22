---
id: S048
title: "GoogleTest Primer"
authors: "Google (GoogleTest project)"
type: docs
location: "https://google.github.io/googletest/primer.html"
published: "unknown (current docs)"
accessed: 2026-11-21
reliability: A
subtopics: ["Testing", "C/C++ interview questions"]
---
## Overview
The official introduction to GoogleTest, the most widely used C++ unit-test framework. It gives subtopic 15 a C++ testing source beyond CTCI ch. 11 (S022, which is framework-agnostic and Java-flavoured) and lets the student write tests for their interview solutions.

## Key concepts
- **Vocabulary** — *assertion* (a check: success, nonfatal failure or fatal failure); *test* (a function using assertions; fails on a failed assertion or a crash); *test suite* (a group of related tests — formerly "test case"); *test program* (one or more suites). Tests should be independent and repeatable, and the framework keeps going after failures so one run reports many bugs.
- **`ASSERT_*` vs `EXPECT_*`** — `ASSERT_` is fatal (returns from the current function); `EXPECT_` is nonfatal (continues). Prefer `EXPECT_`; use `ASSERT_` when continuing makes no sense (e.g. before dereferencing a pointer that might be null). A failed `ASSERT_` skips the cleanup that follows it in the same function.
- **Common assertions** — `EXPECT_EQ/NE`, `ASSERT_EQ/NE`, plus Boolean, relational, string and floating-point families (listed in the Assertions Reference).
- **Custom messages** — stream extra context into any assertion: `EXPECT_EQ(x[i], y[i]) << "differ at index " << i;`.
- **`TEST(SuiteName, TestName)`** — both names must be valid identifiers and should not contain underscores. Example: suite `FactorialTest` with tests `HandlesZeroInput` and `HandlesPositiveInput`.
- **Fixtures (`TEST_F`)** — derive from `testing::Test`, put shared objects in `protected:`, set up in the constructor/`SetUp()`, clean up in `TearDown()`/the destructor. Each test gets a **fresh fixture object**; fixtures are never reused between tests.
- **Running** — tests register themselves. `RUN_ALL_TESTS()` returns 0 when everything passed; call it once and don't ignore its result. Link `gtest_main`, or write `main` that calls `testing::InitGoogleTest(&argc, argv)` and then returns `RUN_ALL_TESTS()`.
- **Threads** — assertions are thread-safe where pthreads is available; using them concurrently from two threads on other systems (e.g. Windows) is unsafe.

## Definitions
| Term | Definition |
|---|---|
| Fatal failure | A failed `ASSERT_*`; aborts the current function |
| Nonfatal failure | A failed `EXPECT_*`; the test continues |
| Test fixture | A class that gives several tests the same fresh starting state |

## Worked examples
- Factorial tests (paraphrased): one test checks factorial(0) == 1; another checks several positive inputs with `EXPECT_EQ`.
- Fixture example: a queue fixture builds a few queues in `SetUp()`; each test checks dequeue behaviour on its own fresh copy.

## Common misconceptions / pitfalls
- Using `ASSERT_` everywhere (hides later failures) or `EXPECT_` before a null dereference (crashes).
- Assuming state carries over between `TEST_F` tests.
- Underscores in test names.

## Notable quotes (≤ 2, attributed, with page/section)
- "GoogleTest does not reuse the same test fixture for multiple tests." — Primer, § Test Fixtures.

## Conflicts with other sources
None. Complements S022 (what to test) with how to write the tests in C++.

## Usefulness for teaching
Subtopic 15: the student writes GoogleTest cases (normal, edge, boundary — see S049 — and error inputs) for one solved problem per day. Note for the analyst: the Study App's Run button may not have GoogleTest installed, so plain `assert`-based tests may be needed in-app; GoogleTest exercises are for the student's own CMake setup (FetchContent). Difficulty 1–2.
