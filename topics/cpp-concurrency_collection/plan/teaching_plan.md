# Concurrency in Modern C++: 15-day plan (intermediate, 75 min/day)

Audience: programmers who finished `cpp-for-c-programmers` (RAII, lambdas, move semantics, smart pointers, and
its L14 one-day introduction to `std::thread`, `mutex`, `condition_variable`, `atomic` and TSan). This course
starts where that lesson stopped and goes deep: ownership and cancellation of threads, the locking and waiting
protocols, C++20 coordination primitives, tasks and futures, thread-safe data structures and thread pools, the
memory model and atomics, lock-free programming, parallel algorithms, performance and testing, and a capstone
pipeline. **C++ only** (no POSIX, no C).

Toolchain: every runnable program is checked with the Study App's Run button on **MSVC 19.51** (toolset
14.51.36231, Visual Studio 18), flags `/std:c++20 /EHsc /permissive- /W4`. Features of C++23/26 (`std::generator`,
`<print>`, `fetch_max`, hazard pointers, RCU, senders/receivers) and ThreadSanitizer are not available there and
are taught as overview text only, never in runnable code. Sources: open documentation and papers (S001–S027,
S030–S031); the SELA slides (S028–S029) are a coverage check only.

Modules: **W1** threads, locks and waiting (L01–L05) · **W2** higher-level synchronization, tasks and design
(L06–L10) · **W3** memory model, lock-free, performance and practice (L11–L15).

## Learning goals
By day 15 the student can:
1. Explain why and when to use concurrency, think in tasks rather than threads, and relate cache lines, store buffers and false sharing to C++ code (ST01).
2. Own threads correctly: launch, join on every path, move-only ownership, argument copies and `std::ref`, exceptions that end in `terminate`; use `jthread`, `stop_token`, `stop_callback` and interruptible waits (ST02, ST03).
3. Tell a data race (UB) from a race condition, protect invariants with RAII locks, and keep a mutex beside its data (ST04, ST05).
4. Diagnose and prevent deadlock with the Coffman conditions, lock ordering, `scoped_lock`, `try_lock` back-off, and the "no unknown code under a lock" rule (ST06).
5. Write correct condition-variable code (predicate waits, lost and spurious wakeups) and a bounded blocking queue with close/drain (ST07, ST08).
6. Choose `shared_mutex`, `call_once`, a function-local static, `latch`, `barrier`, semaphores or `atomic::wait` for a given coordination problem (ST09–ST11).
7. Return values and exceptions from tasks with `async`, `future`, `promise` and `packaged_task`, knowing launch policies and the blocking destructor (ST12, ST13).
8. Design thread-safe interfaces without interface races, choose coarse or fine-grained locking, and build a `jthread` thread pool with futures and clean shutdown (ST14, ST15).
9. Reason with happens-before, synchronizes-with and the memory orders; predict litmus outcomes; use fences, `atomic_ref` and `atomic<shared_ptr>`; explain why `volatile` is not synchronization (ST16–ST18).
10. Write a CAS loop, explain lock-free vs wait-free, the ABA problem and safe reclamation (hazard pointers, RCU) (ST19, ST20).
11. Use the parallel algorithms safely, estimate speedup with Amdahl's law, reason about contention and false sharing, and test concurrent code without TSan on MSVC (ST21–ST23).
12. Place coroutines and C++26 senders/receivers relative to threads, apply the Core Guidelines CP rules, and assemble a cancellable producer → pool → consumer pipeline (ST24, ST25).

## Schedule
15 new-material days, one lesson per day. Each day reserves about 15 min for repetitions picked from
`progress.py due` (before new material), about 50 min for the lesson and its checks, and about 10 min for the
lesson quiz `Q-L##`. There are no separate review or buffer days (user decision); the daily repetition slot
replaces them. Days 5 and 10 carry a lighter lesson (≈ 35 min) because the weekly review follows the quiz.

| Day | Type | Lessons | Subtopics | Exam |
|---|---|---|---|---|
| 1 | new | L01 | ST01 | Q-L01 |
| 2 | new | L02 | ST02, ST03 | Q-L02 |
| 3 | new | L03 | ST04, ST05 | Q-L03 |
| 4 | new | L04 | ST06 | Q-L04 |
| 5 | new | L05 | ST07, ST08 | Q-L05, W1-review |
| 6 | new | L06 | ST09, ST10 | Q-L06 |
| 7 | new | L07 | ST11 | Q-L07 |
| 8 | new | L08 | ST12, ST13 | Q-L08 |
| 9 | new | L09 | ST14 | Q-L09 |
| 10 | new | L10 | ST15 | Q-L10, W2-review |
| 11 | new | L11 | ST16 | Q-L11 |
| 12 | new | L12 | ST17, ST18 | Q-L12 |
| 13 | new | L13 | ST19, ST20 | Q-L13 |
| 14 | new | L14 | ST21, ST22, ST23, ST24 | Q-L14 |
| 15 | new | L15 | ST24, ST25 | Q-L15, final |

### How day 15 fits in 75 minutes (decision)
Day 15 would otherwise hold L15, Q-L15, a W3 review and the final. **There is no separate W3 file: W3 is folded
into the final as its Section A** (F-Q1 … F-Q20, ST16–ST25, two items each), followed by Section B
(F-Q21 … F-Q50, ST01–ST15, two items each). Day 15 runs without a repetition block:

| Block | Minutes |
|---|---|
| L15 (short lesson: best practices + capstone walk-through) and its 5 checks | 22 |
| Q-L15 (6 quick items) | 7 |
| Final, Section A (= W3, 20 items) | 18 |
| Final, Section B (cumulative, 30 items) | 28 |
| **Total** | **75** |

The final stays within its 46 minutes because 42 of its 50 items are quick (mcq, true-false, short) and its
three code items only ask for a few changed lines in a given program. Repetitions that are due on day 15 are
taken in the next session after the final (the app inserts them automatically).

## Assessment policy
- **Check questions** (3–7 per lesson, 64 in total): formative, hints allowed (score capped at 0.5).
- **Lesson quizzes** `Q-L01` … `Q-L15` (5–8 questions, 82 in total), taken at the end of the lesson day. A quiz with a code question says nothing about the output before submission.
- **Weekly reviews**: W1 (day 5, 12 q, ST01–ST08) and W2 (day 10, 12 q, ST09–ST15), weighted towards weight-3 subtopics, each with 2 code questions. W3 = final Section A (see above).
- **Final** (day 15, 50 q): every subtopic exactly 2 questions, 3 code items, ≈ 30 % d1 / 50 % d2 / 20 % d3. 50 exceeds the skill's 20–40 range because "≥ 2 per subtopic" with 25 subtopics needs it.
- **Pass mark 70 %** on every quiz and exam. Mastery and repetitions follow the `progress-tracking` skill (`repetitions_required = ceil(5 × (1 − recent_accuracy))`; due repetitions before new material).
- **Code questions** (`language: cpp`, MSVC `/std:c++20`, < 5 s): the `expected` output is unique because the result is fixed by joins, latches, semaphores, condition variables or futures (totals, counts, values from `get()`, order forced by a protocol). Graded output never depends on scheduling, thread ids, thread counts, timing, `thread_local` inside `std::async`, `is_lock_free` values or interference sizes. Every solution was run repeatedly with `validate --run-code`.
- **Racy behaviour** (data races, litmus outcomes, deadlocks) is taught with "which outputs are possible?" and find-the-bug questions; such code is never a runnable block. Deadlocking examples are shown as `text` blocks.
- Question bank: **220 questions** (64 checks + 82 quiz + 12 W1 + 12 W2 + 50 final), every subtopic ≥ 8 (see `lesson_specs.md` → *Question totals*). The proposal's "≈ 190" is not reachable: 25 subtopics × 8 = 200 is the floor, and the final adds 2 per subtopic.

## Weak areas / flagged subtopics
Binding on every writer (from `index.md` → *Analyst decisions*, conflicts 1–16).

| Area | Subtopic | Status | How the course handles it |
|---|---|---|---|
| `std::async` and pools: standard "as if a new thread" vs MSVC Windows thread pool (conflict 1) | ST12 | resolved | Test the standard [S005]; MSVC as a note [S012]. Never grade thread ids/counts or `thread_local` in tasks; never ask "does async use a pool?" without saying standard or MSVC. |
| `volatile` (conflict 2) | ST16 | resolved | Standard: no atomicity, no ordering, a volatile flag is a data race [S006, S011, S010]. MSVC `/volatile:ms` is the trap note [S013]; never gradable code. |
| seq_cst, consume, acq_rel fence, "flushed and visible" (conflicts 3–6) | ST17, ST18 | resolved | Teach S006/S011/S007/S015. Slide claims (S028) only as wrong options / false statements. No question relies on dependency ordering. |
| `future::valid()` (conflict 7) | ST12 | resolved | `valid()` = has a shared state; completion = `wait_for(0s) == ready` [S005]. |
| Atomic cost; thread creation cost (conflicts 8, 9) | ST01, ST22 | resolved | S017 3.1.3 cache-line ownership; "not free, use a pool" [S010, S025]. No numbers tested. |
| DCLP (conflict 10) | ST10 | history | Pre-C++11 broken [S024]; C++11 atomic forms correct [S016, S010]; default = static local or `call_once`. |
| Lock ordering vs `std::lock` (conflict 11) | ST06 | resolved | Both valid; `std::lock` internals never tested. |
| TSan numbers (conflict 12), standalone fences style (13) | ST23, ST18 | resolved | Never tested. |
| Parallel algorithms on MSVC (14), implementation-defined values (15), barrier completion thread (16) | ST21, ST01, ST18, ST11 | resolved | Only integer `reduce`/`transform_reduce` with `+` graded; values like 64 / lock-free status only as "on this course's MSVC" notes; completion functions may print, never who ran them. |
| ST08 bounded queue, ST15 pool, ST25 capstone | ST08, ST15, ST25 | synthesis | Original code built from S003 + S010 CP.42 + S030 + S031 (+ S018, S005, S025), validated in repeated runs. |
| ST14 interface races | ST14 | **resolved (RR-002 done)** | S030 (Williams, B) and S031 (P0260R7, A) added on 2026-12-04; the combined-operation fix is testable. |
| ST23 MSVC stress harness | ST23 | synthesis | Harness pattern is a Try-it only; tested facts come from S014, S013, S017 11.6, S010 CP.9. |
| ST24 coroutines / senders | ST24 | overview | Concept and mcq questions only; no runnable coroutine or sender code is graded. |
