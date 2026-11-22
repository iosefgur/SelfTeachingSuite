---
id: S022
title: "Cracking the Coding Interview, 6th ed. — Chapter 11: Testing"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Chapter 11"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Testing", "C/C++ interview questions", "Problem-solving method", "Threads & locks"]
---
## Overview
Explains what interviewers look for in testing questions and gives a structured approach for the four question types: test a real-world object, test a piece of software, write tests for a function, troubleshoot an existing issue. Six short questions follow, two of which are C-specific (an unsigned loop bug and random crashes in a C program). Relevant to every engineer, not only test roles. Extract lines ~7644–7925 (concepts), 23372–23571 (solutions).

## Key concepts
- **Four testing question types** — (1) real-world object (a pen), (2) a piece of software, (3) test code for a function, (4) troubleshooting. For all of them, assume users and inputs will misbehave. (Ch. 11 intro)
- **What is being assessed** — big-picture priorities (payments must never double-charge before images look nice), how pieces fit into a wider ecosystem (integration), organisation (categorise test cases instead of listing randomly), practicality (feasible plans, not "reinstall it").
- **Real-world object recipe** — who uses it and why; use cases; bounds of use (load, temperature…); stress/failure conditions and what an *acceptable* failure looks like (a washer overloaded should fail by not starting, never by flooding); how you would actually perform the test (automate "five years of sitting" with a machine).
- **Software recipe** — first settle black-box vs white-box; then users, use cases, bounds, failure behaviour, and finally concrete test cases split into manual vs automated. Manual testing remains necessary for qualitative judgements and for finding issues nobody thought to automate.
- **Testing a function** — define cases in four groups: normal inputs (including odd/even sizes for partition-based code), extremes (empty, one element, very large), null/illegal inputs (negative n for Fibonacci), strange inputs (already sorted, reverse sorted). Then define expected results — including side effects such as "original array untouched" — then write the test code.
- **Troubleshooting recipe** — understand the scenario (how long, which version/OS, how often, error report?); break the flow into steps (launch → load settings → HTTP request → parse → render) and find where it fails; create specific, manageable tests the user can really perform.

## Definitions
| Term | Definition |
|---|---|
| Black-box testing | Testing through the external interface only, without code access. |
| White-box testing | Testing with programmatic access to internals (individual functions). |
| Manual vs automated | Human exploration/judgement vs scripted repeatable checks. |
| Load testing | Measuring response time, throughput, resource use and maximum load under simulated users. |
| Extreme-case validation | Checking graceful handling of bad/edge input (book's term in 11.3). |

## Worked examples
1. **11.1 Unsigned countdown (C)** — an `unsigned` counter compared with `>= 0` is always true, so the loop never ends; also the printf format should be `%u` not `%d`. Fix the condition (or handle 0 separately). Very relevant for a C developer; in C++ compile with `-Wall -Wextra` (`-Wtype-limits` flags this — our note).
2. **11.2 Random crashes, single-threaded C program** — candidate causes: dependence on random input/time; uninitialised variables; memory exhaustion or heap/stack corruption; external dependencies. Approach by elimination (close other apps, disable features, try another machine) and by tools that detect specific errors. C++ mapping (ours): AddressSanitizer, UBSan, MemorySanitizer/Valgrind for uninitialised reads.
3. **11.3 Chess `canMoveTo(x, y)`** — two layers: extreme-case validation (negative or out-of-board coordinates, full/empty boards, unbalanced piece counts; ask whether to return false or throw) and general testing by iterating piece type × other piece/empty × direction, since exhaustive boards are impossible.
4. **11.4 Load test without tools** — pick critical scenarios and metrics (response time, throughput, resource utilisation, max load), write your own multi-threaded client that simulates many virtual users and records timings, compare to targets.
5. **11.5 Test a pen** — the clarifying dialogue turns "a pen" into "washable felt-tip for children drawing on clothing"; then test by category: fact check, intended uses (drawing, washing at various temperatures), safety (non-toxic), unintended uses (other surfaces, stepping on it).
6. **11.6 ATM in distributed banking** — (from the hint/solution heading) apply the same recipe: users, use cases, failure modes across a network, consistency of balances, concurrency and security.

## Problem catalogue
| # | Short name | Technique(s) | Complexity | Difficulty (1–3) |
|---|---|---|---|---|
| 11.1 | Unsigned loop bug | Type reasoning, format specifiers, compiler warnings | n/a | 1 |
| 11.2 | Non-deterministic crashes | Hypothesis list + elimination, memory tools | n/a | 2 |
| 11.3 | Test chess move check | Edge/illegal input, combinatorial coverage | n/a | 2 |
| 11.4 | Load test without tools | Metrics, self-written multi-threaded load generator | n/a | 2 |
| 11.5 | Test a pen | Clarifying questions, categorised test plan | n/a | 1 |
| 11.6 | Test an ATM | Use cases, distributed failure/consistency, security | n/a | 2 |

## Common misconceptions / pitfalls
- "Testing is just a long list of cases" — organisation and prioritisation are what is graded.
- Jumping to test cases before asking who uses the product and how.
- Forgetting to specify what acceptable failure looks like.
- Only testing intended use; children (users) do unexpected things.
- In function tests, forgetting to check side effects and illegal inputs.

## Notable quotes (≤ 2, attributed, with page/section)
- "Expect abuse and plan for it." — McDowell, Ch. 11 intro.

## Conflicts with other sources
None found.

## Usefulness for teaching
Best for subtopic 15 (Testing); the four-group test-case checklist (normal / extremes / illegal / strange) is directly usable as a rubric for every coding exercise in the course. 11.1 and 11.2 also support subtopic 13 (C/C++). **Gaps:** no unit-test framework or test-driven development, no property-based/fuzz testing, no mocking; for C++ exercises supplement with a GoogleTest/Catch2 or plain `assert`/`static_assert` source, plus sanitizers.
