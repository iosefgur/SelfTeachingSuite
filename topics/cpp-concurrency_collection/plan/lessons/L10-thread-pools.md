---
id: L10
title: "Thread pools: a jthread pool with futures and clean shutdown"
subtopics: [ST15]
minutes: 45
prerequisites: [L05, L08, L09]
---
# Thread pools: a jthread pool with futures and clean shutdown

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `std::move_only_function` is C++23 and not available, so the pool stores `std::function` around a `shared_ptr<packaged_task>` · sources read 2026-12-04 [S003, S005, S010, S012, S018, S025]

Everything so far comes together today: a queue (day 5), `jthread` and stop tokens (day 2), `packaged_task` and
futures (day 8), and interface design (day 9). The result is a small, correct thread pool. Week 2's review follows
the quiz, so the lesson is short.

## Objectives
By the end you can:
1. **Justify** a pool: thread creation cost, oversubscription, and CP.41.
2. **Build** a pool from `std::jthread` workers, a mutex-protected task queue and a `condition_variable_any` wait with a stop token.
3. **Return** results and exceptions to the submitter through `packaged_task` futures.
4. **Shut down** cleanly: drain the queue, then join, and get the member order right.
5. **Recognise** the self-wait deadlock and other pool pitfalls.

## Theory

### Why a pool
Creating a `std::thread` per task has significant overhead, and running more threads than the hardware can execute
(**oversubscription**) slows the program down [S025]. CP.41: *minimize thread creation and destruction*; its
suggested design is a fixed set of worker threads pulling messages from a synchronized queue [S010]. A pool
creates `N` threads once (Shoshany's default: `std::thread::hardware_concurrency()`) and reuses them for every task
[S025]. Submitted tasks wait in a FIFO queue; each free worker takes the next one [S025].

(The standard says nothing about pools for `std::async`: its model is "as if a new thread" [S005]. MSVC happens to
run `async` on the Windows thread pool [S012], but you cannot rely on that portably, and you cannot control its size
or shutdown. Hence our own pool.)

▶ Check: see L10-Q4

### The design
| Part | Choice | Why |
|---|---|---|
| tasks | `std::deque<std::function<void()>>` guarded by one `std::mutex` | one invariant, one lock (CP.50) [S010] |
| result | `submit(f)` wraps `f` in a `std::packaged_task<R()>` and returns its `std::future<R>` | values **and** exceptions reach the submitter; the worker needs no type knowledge [S005, S025] |
| move-only task in a copyable `std::function` | hold the task in a `std::shared_ptr` | `std::function` requires a copyable callable; `move_only_function` is C++23 |
| workers | `std::vector<std::jthread>` taking a `std::stop_token` | destructor = request stop + join [S001, S018] |
| waiting | `std::condition_variable_any::wait(lk, st, pred)` | a stop request wakes idle workers [S018, S001] |

The worker loop:

```cpp
// Fragment: worker loop
while (true) {
    std::function<void()> task;
    {
        std::unique_lock lk(m_);
        if (!cv_.wait(lk, st, [this] { return !tasks_.empty(); })) {
            return;                            // stop requested AND queue empty: exit
        }
        task = std::move(tasks_.front());
        tasks_.pop_front();
    }
    task();                                    // run outside the lock (CP.43, CP.22)
}
```

The stop-token wait returns the predicate's value [S003, S001]: `false` only when a stop was requested and the queue
is empty. If a stop is requested while tasks remain, the predicate is `true`, the worker keeps taking tasks: the
queue is **drained** before the workers exit, the same close-then-drain policy as day 5 and P0260 [S031]. Shoshany's
pool also waits for the remaining tasks in its destructor [S025]. Running the task **outside the lock** is essential:
a task is unknown code (CP.22) and may take long (CP.43) [S010].

▶ Check: see L10-Q1

### Shutdown and member order
With `jthread` workers the destructor does the shutdown: each `jthread` requests a stop and joins [S001]. But C++
destroys members in **reverse declaration order**, so the workers must be declared **last**: then they are joined
while the mutex, the condition variable and the queue still exist. Declaring `workers_` first would destroy the queue
under running threads.

Exceptions thrown by a task are stored in its `packaged_task` state and rethrown by the submitter's `get()`, not by
`wait()` [S025, S005]; the worker thread is unaffected.

▶ Check: see L10-Q2

### Pitfalls
- **Self-wait deadlock.** A task that waits for another task of the **same** pool (or for "all tasks done") can hang:
  if every worker is busy waiting, nobody runs the task they wait for. Shoshany's pool documents this and can throw
  instead of hanging [S025]. Minimal case, one worker (not runnable here: it hangs):
  ```text
  ThreadPool pool(1);
  auto outer = pool.submit([&pool] {
      auto inner = pool.submit([] { return 1; });
      return inner.get();          // the only worker waits for a task that needs a worker
  });
  outer.get();                     // never returns
  ```
- **Order.** Tasks start in FIFO order but finish in any order; results collected in submission order through the
  futures are deterministic, side effects in task bodies are not [S025].
- **Oversubscription inside tasks.** Tasks that start their own threads (or nested pools) defeat the purpose [S025].

▶ Check: see L10-Q3

## Worked examples

### Example 1: the pool
Ten tasks return squares, one throws. Results are read in submission order through the futures, so the output is
fixed although the tasks run concurrently. A second pool is destroyed right after receiving 50 tasks: the
destructor drains the queue, so all 50 run.

```cpp
#include <atomic>
#include <condition_variable>
#include <deque>
#include <functional>
#include <future>
#include <iostream>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <thread>
#include <type_traits>
#include <vector>

class ThreadPool {
public:
    explicit ThreadPool(unsigned n) {
        for (unsigned i = 0; i < n; ++i) {
            workers_.emplace_back([this](std::stop_token st) { run(st); });
        }
    }

    template <class F>
    auto submit(F f) -> std::future<std::invoke_result_t<F>> {
        using R = std::invoke_result_t<F>;
        auto task = std::make_shared<std::packaged_task<R()>>(std::move(f));
        std::future<R> result = task->get_future();
        {
            std::lock_guard lk(m_);
            tasks_.emplace_back([task] { (*task)(); });
        }
        cv_.notify_one();
        return result;
    }

private:
    void run(std::stop_token st) {
        while (true) {
            std::function<void()> task;
            {
                std::unique_lock lk(m_);
                if (!cv_.wait(lk, st, [this] { return !tasks_.empty(); })) {
                    return;                    // stopped and drained
                }
                task = std::move(tasks_.front());
                tasks_.pop_front();
            }
            task();                            // outside the lock
        }
    }

    std::mutex m_;
    std::condition_variable_any cv_;
    std::deque<std::function<void()>> tasks_;
    std::vector<std::jthread> workers_;        // declared LAST: destroyed (stopped + joined) FIRST
};

int main() {
    {
        ThreadPool pool(3);
        std::vector<std::future<int>> results;
        for (int i = 1; i <= 10; ++i) {
            results.push_back(pool.submit([i] { return i * i; }));
        }
        auto failing = pool.submit([]() -> int { throw std::runtime_error("task failed"); });
        int sum = 0;
        for (auto& f : results) {
            sum += f.get();                    // submission order
        }
        std::cout << "sum of squares 1..10 = " << sum << '\n';
        try {
            failing.get();
        } catch (const std::exception& e) {
            std::cout << "exception from task: " << e.what() << '\n';
        }
    }
    std::atomic<int> ran{0};
    {
        ThreadPool pool(2);
        for (int i = 0; i < 50; ++i) {
            pool.submit([&ran] { ran.fetch_add(1); });   // futures discarded: they don't block
        }
    }                                          // destructor: drain, then join
    std::cout << "tasks run before shutdown completed: " << ran.load() << '\n';
}
```
Output:
```text
sum of squares 1..10 = 385
exception from task: task failed
tasks run before shutdown completed: 50
```
(Unlike `std::async`'s, a `packaged_task` future does not block in its destructor [S005].)

## Common misconceptions
- **"One thread per task is fine, threads are cheap."** Creation cost and oversubscription; use a pool (CP.41) [S010, S025].
- **"Run the task while holding the queue lock, it's simpler."** The task is unknown code and serializes the pool (CP.22, CP.43) [S010].
- **"`request_stop()` ends the pool immediately."** With the predicate wait the workers drain the queue first; that is a design choice you must make explicitly [S003, S031].
- **"Member order doesn't matter in a pool."** Workers must be destroyed before the queue they use: declare them last.
- **"A task may safely wait for another task in the same pool."** It can deadlock the pool [S025].
- **"`std::async` is a portable thread pool."** The standard specifies "as if a new thread"; MSVC's pool use is an implementation detail [S005, S012].

## Summary
- Pools amortize thread creation and avoid oversubscription: fixed workers, one task queue (CP.41) [S010, S025].
- `submit` wraps work in a `packaged_task` and returns its future: results and exceptions reach the submitter [S005, S025].
- Workers are `jthread`s waiting on `condition_variable_any` with their stop token; tasks run outside the lock [S018, S001, S010].
- Shutdown = stop request, drain, join; declare the workers last so they die first [S001, S031].
- Never let a task wait on its own pool; collect results through futures in submission order [S025].

## Check questions

### L10-Q1
- subtopic: ST15
- type: explain
- difficulty: 2
- question: In the pool's worker loop, `cv_.wait(lk, st, [this]{ return !tasks_.empty(); })` returns a `bool`. What does `false` mean, what does `true` mean after a stop request, and why does this give "drain, then exit" behaviour?
- answer: The stop-token overload returns the predicate's value when it returns [S003, S001]. `false` = it returned because a stop was requested and the queue is still empty → the worker exits. After a stop request with tasks still queued the predicate is `true`, so the worker takes and runs the next task instead of exiting. Workers therefore keep running until the queue is empty, then exit: close-then-drain [S031, S018].
- grading: 1 = both meanings + drain reasoning; 0.5 = one meaning correct; 0 = thinks `false` means timeout or that stop exits immediately.

### L10-Q2
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: In the `ThreadPool` class, a colleague moves `std::vector<std::jthread> workers_;` to be the **first** data member, before the mutex, condition variable and queue. What can go wrong when the pool is destroyed?
- options: A) Nothing: jthreads join automatically wherever they are declared B) Members are destroyed in reverse order, so the queue, condition variable and mutex are destroyed while the workers are still running and using them C) The pool deadlocks because the jthreads are destroyed before the stop request D) The program does not compile
- answer: B
- grading: 1 = B: the last-declared members are destroyed first; with the workers declared first, they are joined last, after the objects they use are gone (use-after-destruction). Declare them last. A ignores destruction order; C is wrong because each jthread requests its own stop [S001]. 0 = any other option.

### L10-Q3
- subtopic: ST03
- type: true-false
- difficulty: 2
- question: An idle pool worker blocked in `std::condition_variable_any::wait(lk, st, pred)` is woken by the `request_stop()` that the `jthread` destructor issues, even if nobody calls `notify_all()`.
- answer: True
- grading: 1 = True: the stop-token wait overloads register for stop requests, so a stop request wakes the wait [S018, S001]. With plain `std::condition_variable` you would need a flag plus `notify_all`. 0 = False.

### L10-Q4
- subtopic: ST22
- type: explain
- difficulty: 2
- question: A batch job submits 10,000 small tasks. Version A starts a `std::thread` per task (at most 1,000 alive at once); version B uses a pool with `hardware_concurrency()` workers. Name the two costs that make A slower, as described by the open sources.
- answer: (1) Thread creation and destruction overhead for every task, which a pool pays only once (CP.41) [S010, S025]. (2) Oversubscription: far more runnable threads than hardware threads, so time goes into switching and contention instead of work [S025] (CP.40: minimize context switching [S010]).
- grading: 1 = creation/destruction cost + oversubscription/context switching; 0.5 = one of them; 0 = claims A is faster because more threads run.
