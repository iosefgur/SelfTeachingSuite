# Lesson specs: C++ concurrency (cpp-concurrency)

Writer briefs for every lesson and exam file, plus the question totals per subtopic. Binding rules for every file
(from `teaching_plan.md` and `index.md` → *Analyst decisions*, conflicts 1–16):

- C++ only, MSVC `/std:c++20` (Study App Run: `/std:c++20 /W4 /EHsc /permissive-`, 5 s limit). C++23/26 features
  (`generator`, `print`, `fetch_max`, `move_only_function`, hazard pointers, RCU, senders) appear only as `text`
  blocks or `// Fragment` code without `main`.
- Every `cpp` block with `main` must compile and finish; every graded program has exactly one possible output.
  Never print or grade thread ids, timing, speedup, interleavings, the element order of parallel algorithms,
  `thread_local` inside `async`, which thread ran a barrier completion, or implementation-defined values.
  Racy behaviour is taught through "which outputs are possible?" and spot-the-bug questions only.
- Cite every tested fact as [S###]; S028/S029 (slides) are never the sole source and their wrong claims appear only as
  distractors. Disputed numbers (TSan overhead, Table 3.1 latencies) are never tested.
- Question IDs: `L##-Q#` (checks), `Q-L##-n` (quizzes), `W1-Qn`, `W2-Qn`, `F-Qn`. At most 40 % mcq per file.

## Lessons

| Lesson | Title | Min | Subtopics | Examples (all deterministic unless noted) | Checks | Quiz |
|---|---|---|---|---|---|---|
| L01 | Why concurrency: tasks, threads and the hardware underneath | 60 | ST01 | task split with joined sum; false-sharing timing demo (**Try-it, output varies by design**) | 3 (ST01 3) | Q-L01: 5 (ST01 5) |
| L02 | Owning threads: std::thread lifecycle, jthread and cooperative cancellation | 60 | ST02, ST03 | join on every path, `std::ref`, jthread + stop_token/stop_callback | 4 (ST02 2, ST03 2) | Q-L02: 5 (ST02 3, ST03 2) |
| L03 | Data races, race conditions and RAII locking | 60 | ST04, ST05 | locked counter, invariant under one mutex, CP.44 unnamed lock (warning C4858 noted) | 4 (ST04 2, ST05 2) | Q-L03: 5 (ST04 2, ST05 2, ST23 1) |
| L04 | Deadlock: conditions, lock ordering and safe multi-locking | 60 | ST06 | `scoped_lock` transfers, lock hierarchy, `std::try_lock` back-off | 3 (ST06 3) | Q-L04: 5 (ST06 4, ST23 1) |
| L05 | Condition variables in depth and a bounded blocking queue | 45 | ST07, ST08 | BoundedQueue with close/drain, semaphore variant, `wait_for` | 5 (ST07 3, ST08 2) | Q-L05: 5 (ST07 2, ST08 3) |
| L06 | Reader/writer locks and one-time initialization | 60 | ST09, ST10 | shared_mutex cache, `call_once`, function-local static | 4 (ST09 2, ST10 2) | Q-L06: 5 (ST09 2, ST10 3) |
| L07 | C++20 coordination: latch, barrier, semaphores and atomic wait | 60 | ST11 | latch start gate, barrier completion per phase, ping-pong semaphores, counting_semaphore limit | 3 (ST11 3) | Q-L07: 5 (ST11 5) |
| L08 | Tasks and futures: async, promise, packaged_task and exceptions across threads | 60 | ST12, ST13 | async sum, promise/set_exception, packaged_task, promise<void> signal | 4 (ST12 2, ST13 2) | Q-L08: 5 (ST12 3, ST13 2) |
| L09 | Designing thread-safe data structures: interfaces and lock granularity | 60 | ST14 | try_pop/wait_and_pop queue (S030), word count with fine-grained map | 3 (ST14 3) | Q-L09: 5 (ST14 5) |
| L10 | Thread pools: a jthread pool with futures and clean shutdown | 45 | ST15 | ThreadPool: jthread workers, `condition_variable_any` stop wait, `shared_ptr<packaged_task>` | 4 (ST15 2, ST03 1, ST22 1) | Q-L10: 5 (ST15 3, ST13 1, ST22 1) |
| L11 | The C++ memory model: happens-before, synchronizes-with, volatile | 60 | ST16 | release/acquire message passing, transitive happens-before; litmus as text | 3 (ST16 3) | Q-L11: 5 (ST16 5) |
| L12 | Atomics and memory orders | 60 | ST17, ST18, ST10 | relaxed counters + `atomic<double>`, fence–fence, `atomic_ref` histogram, `atomic<shared_ptr>` snapshots | 6 (ST17 3, ST18 2, ST10 1) | Q-L12: 7 (ST17 3, ST18 4) |
| L13 | Lock-free programming: CAS loops, stack, progress, ABA, reclamation | 55 | ST19, ST20 | generic `fetch_update` (min), Treiber stack with deferred deletion, ABA simulated in one thread with/without tag | 6 (ST19 3, ST20 3) | Q-L13: 6 (ST19 3, ST20 3) |
| L14 | Parallel algorithms, performance, testing, coroutines vs threads | 60 | ST21–ST24 | `reduce`/`transform_reduce` with `par` (integer `+`), Amdahl table + stress-test formula, per-thread accumulation in a stress loop; coroutine code as fragment | 7 (ST21 3, ST22 1, ST23 2, ST24 1) | Q-L14: 8 (ST21 3, ST22 2, ST23 2, ST24 1) |
| L15 | Best practices (CP), senders/receivers (C++26), capstone | 22 | ST24, ST25 | capstone pipeline (bounded queue → 3 workers, stop_source cancellation; prints invariants only); senders as text | 5 (ST24 2, ST25 3) | Q-L15: 6 (ST24 2, ST25 3, ST22 1) |

### Briefs for the week-3 lessons (L11–L15)
- **L11**: teach happens-before and synchronizes-with from S006/S011/S015; `volatile` per conflict 2 (standard first,
  MSVC `/volatile:ms` as the trap). Litmus outcomes only as text or "which outputs are possible?".
- **L12**: every memory order with S006/S011; seq_cst = acquire/release + single total order (conflict 3); consume
  discouraged/deprecated (4); only a seq_cst fence orders StoreLoad (5); relaxed orders nothing else (6). Lock-free
  status only as "on this course's MSVC" (15). Ends with the C++11 DCLP (CP.111) and the advice to use statics.
- **L13**: CAS semantics (S007), CAS loop (S016, S023), progress classes (S017 14.2), CP.100–102 (S010), ABA (S017),
  hazard pointers and RCU as C++26 text (S020) with the P2545 comparison table. No runnable C++26; no retry counts printed.
- **L14**: policies and vectorization-unsafe calls (S008), MSVC notes (S013 fn. G, conflict 14), only integer `+`
  reductions graded; Amdahl (S026) and S017 6.2; contention (S017 3.1.3, conflict 8: no Table 3.1 numbers);
  TSan concept / ASan on MSVC (S014, S013; conflict 12: no overhead numbers); stress statistics (S017 11.6: 44 runs);
  coroutines and CP.51–53 (S009, S010) without graded code.
- **L15**: CP checklist (S010); senders/receivers vocabulary as text (S009, S019); capstone from S003, S030, S031,
  S001/S018 (cooperative cancellation) and S025; output limited to invariants that hold on every run.

## Exams

| File | Day | Questions | Coverage | Code items | Notes |
|---|---|---|---|---|---|
| Q-L01 … Q-L11 | 1–11 | 5 each (55) | the day's lesson (+ ST23/ST13/ST22 spreads, see table above) | 1–2 each | no output hints before submission |
| Q-L12 | 12 | 7 | ST17 3, ST18 4 | 2 | |
| Q-L13 | 13 | 6 | ST19 3, ST20 3 | 1 (`pop_all` via `exchange`) | starter times out until implemented |
| Q-L14 | 14 | 8 | ST21 3, ST22 2, ST23 2, ST24 1 | 1 (`transform_reduce` dot product) | |
| Q-L15 | 15 | 6 | ST24 2, ST25 3, ST22 1 | 1 (pipeline) | |
| W1-review | 5 | 12 | ST02–ST08 | 2 | |
| W2-review | 10 | 12 | ST09–ST15 | 2 | |
| final | 15 | 50 | Section A F-Q1…F-Q20 = W3 (ST16–ST25 × 2); Section B F-Q21…F-Q50 (ST01–ST15 × 2) | 3 (F-Q7 CAS loop, F-Q29 named lock, F-Q45 `set_exception`) | 15 d1 / 25 d2 / 10 d3; 19 mcq (38 %) |

There is no W3-review file: see `teaching_plan.md` → *Day 15*.

## Question totals

Counted from the files (checks = `## Check questions` in lessons; quizzes = Q-L01…Q-L15). Every subtopic has at
least 8 questions.

| Subtopic | Checks | Quizzes | W1 | W2 | Final | Total |
|---|---|---|---|---|---|---|
| ST01 | 3 | 5 | 0 | 0 | 2 | 10 |
| ST02 | 2 | 3 | 2 | 0 | 2 | 9 |
| ST03 | 3 | 2 | 1 | 0 | 2 | 8 |
| ST04 | 2 | 2 | 2 | 0 | 2 | 8 |
| ST05 | 2 | 2 | 2 | 0 | 2 | 8 |
| ST06 | 3 | 4 | 2 | 0 | 2 | 11 |
| ST07 | 3 | 2 | 1 | 0 | 2 | 8 |
| ST08 | 2 | 3 | 2 | 0 | 2 | 9 |
| ST09 | 2 | 2 | 0 | 2 | 2 | 8 |
| ST10 | 3 | 3 | 0 | 1 | 2 | 9 |
| ST11 | 3 | 5 | 0 | 2 | 2 | 12 |
| ST12 | 2 | 3 | 0 | 2 | 2 | 9 |
| ST13 | 2 | 3 | 0 | 1 | 2 | 8 |
| ST14 | 3 | 5 | 0 | 2 | 2 | 12 |
| ST15 | 2 | 3 | 0 | 2 | 2 | 9 |
| ST16 | 3 | 5 | 0 | 0 | 2 | 10 |
| ST17 | 3 | 3 | 0 | 0 | 2 | 8 |
| ST18 | 2 | 4 | 0 | 0 | 2 | 8 |
| ST19 | 3 | 3 | 0 | 0 | 2 | 8 |
| ST20 | 3 | 3 | 0 | 0 | 2 | 8 |
| ST21 | 3 | 3 | 0 | 0 | 2 | 8 |
| ST22 | 2 | 4 | 0 | 0 | 2 | 8 |
| ST23 | 2 | 4 | 0 | 0 | 2 | 8 |
| ST24 | 3 | 3 | 0 | 0 | 2 | 8 |
| ST25 | 3 | 3 | 0 | 0 | 2 | 8 |
| **Total** | 64 | 82 | 12 | 12 | 50 | 220 |
