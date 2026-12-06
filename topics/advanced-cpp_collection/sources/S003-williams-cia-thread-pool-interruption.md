---
id: S003
title: "C++ Concurrency in Action, 2nd ed. - thread pools and interrupting threads (selected sections)"
authors: "Anthony Williams"
type: book
location: "library/AdvancedC++/C++ Concurrency in Action by Anthony Williams.pdf, PDF pp. 324-333 (9.1.1-9.1.3), 341-343 (9.2.1-9.2.3); printed page = PDF page - 23"
published: "2019 (Manning, 2nd ed.)"
accessed: 2026-12-06
reliability: A
subtopics: ["D23 Thread-safe queue and thread pool", "D18 Threads, jthread and stop_token", "D21 Futures, async, promise, packaged_task"]
---
## Overview
Chapter 9 builds task-execution infrastructure on top of the earlier thread-safe queue: first a minimal pool, then a pool whose tasks return futures, then notes on tasks that wait for other tasks. The second half builds a cooperative "interrupt" mechanism by hand, which is the design problem that C++20 std::jthread and std::stop_token solve in the library.

## Key concepts
- **Pool basics** - a fixed set of worker threads (usually hardware_concurrency()) pulling work from a thread-safe queue; submitting work means pushing a callable. Avoids per-task thread creation and caps resource use. (9.1.1, PDF pp. 324-325)
- **Simplest pool** - queue elements are type-erased void() callables (std::function<void()>); no way to wait or return values. (9.1.1)
- **Waiting for tasks** - wrap each task in std::packaged_task, push a move-only wrapper (packaged_task is not copyable, so std::function cannot hold it directly), and return the future from submit(). Exceptions thrown by the task travel through the future. (9.1.2, PDF pp. 326-329)
- **Granularity** - tasks need to be big enough to repay the cost of submit + queue + future; splitting by "number of blocks" rather than "number of threads" lets the pool scale with hardware. (9.1.2)
- **Tasks that wait for tasks** - a task blocking on a sub-task future can use up all workers and deadlock the pool (recursive quicksort example); remedy is to let the waiting thread run other queued tasks while it waits. (9.1.3, PDF pp. 330-332)
- **Destructor behaviour** - the pool must signal "done" and join its workers, also on exception paths (RAII joiner).
- **Interruption by hand** - a per-thread flag checked at explicit interruption points; blocking waits need special handling: a condition-variable wait must be woken when the flag is set, which needs care about lost wake-ups and exception safety in the wait itself. (9.2.1-9.2.3, PDF pp. 341-343)

## Definitions
| Term | Definition |
|---|---|
| Thread pool | Fixed set of reusable worker threads consuming tasks from a shared queue |
| Interruption point | Place in a thread's code where it checks and may honour a stop request |
| Cooperative cancellation | A thread is asked to stop and decides when to do so; it is never killed |

## Worked examples (paraphrased)
1. Parallel accumulate using the pool: split into blocks, submit one task per block, sum the futures.
2. Recursive quicksort on a pool: show the starvation deadlock and the "help while waiting" fix.

## Common misconceptions / pitfalls
- Using std::function for packaged_task (not copyable).
- One thread per task "because threads are cheap".
- Submitting tasks too small to amortise overhead.
- Forgetting that a worker waiting on a future can block the very queue that holds its sub-task.

## Notable quotes
- none.

## Conflicts with other sources
none. S005 (Mario's thread pool) adds a bounded queue with backpressure, which this chapter's simple pool lacks.

## Usefulness for teaching
D23 (pool) and the motivation for D18 (why jthread + stop_token exist). Later chapters (work stealing, 9.1.5) are out of scope for the condensed block.
