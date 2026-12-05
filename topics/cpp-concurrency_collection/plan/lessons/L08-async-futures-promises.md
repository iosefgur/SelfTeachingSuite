---
id: L08
title: "Tasks and futures: async, promise, packaged_task and exceptions across threads"
subtopics: [ST12, ST13]
minutes: 60
prerequisites: [L02, L07]
---
# Tasks and futures: async, promise, packaged_task and exceptions across threads

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `std::async` on MSVC uses the Windows thread pool (probed: recycled threads, stale `thread_local`) · sources read 2026-12-04 [S001, S005, S010, S012, S022]

So far threads communicated through shared variables plus locks. A **future** is a different channel: a
one-shot slot that one side fills (with a value or an exception) and the other side waits for. CP.60: *use a
`future` to return a value from a concurrent task*; CP.61: *use `async()` to spawn concurrent tasks* [S010].

## Objectives
By the end you can:
1. **Predict** where and when a task runs under each `std::async` launch policy.
2. **Use** `get`, `wait`, `wait_for` and `future_status` correctly, including for deferred tasks, and explain what `valid()` means.
3. **Avoid** the blocking destructor of `async` futures and share a result with `shared_future`.
4. **Return** values and exceptions from your own threads with `std::promise`, and recognise `broken_promise`.
5. **Wrap** callables in `std::packaged_task`, the building block of thread pools.

## Theory

### The shared-state model
`std::async`, `std::packaged_task` and `std::promise` each create a **shared state** linked to a `std::future`
[S005]. The provider stores either a value or an exception there; the future reads it. Storing the result
synchronizes-with the return of the waiting call, so no extra lock is needed for the data passed through it
[S005]. CP.60 points out that futures carry values *and exceptions* with no explicit locking [S010].

A `std::future<T>` is move-only and gives **unique** access [S005]:
- `get()` waits and returns the value (or rethrows the stored exception); it may be called **once**; after it,
  `valid()` is false [S005].
- `wait()` waits without retrieving; `wait_for(d)`/`wait_until(t)` return `future_status::ready`, `timeout` or
  `deferred` [S005].
- `valid()` only says whether the future **has a shared state**, not whether the result is ready [S005]. To ask
  "is it done?" without blocking, use `f.wait_for(std::chrono::seconds(0)) == std::future_status::ready`.

(Some slides suggest `valid()` as a completion test; that is wrong: `valid()` is true for a task that is still
running [S005].)

▶ Check: see L08-Q2

### std::async and launch policies
`std::async(policy, f, args...)` returns a `std::future` of `f`'s result [S005]:
- `std::launch::async`: run `f` **as if on a new `std::thread`**;
- `std::launch::deferred`: store `f` and its arguments; run it **lazily, in the thread that first calls a
  non-timed wait** (`get()` or `wait()`) on the future. Timed waits do not start it, they return
  `future_status::deferred` [S005];
- default (no policy, i.e. `async | deferred`): the implementation chooses. You **cannot assume** concurrency
  [S005].

Exceptions thrown by `f` are stored and rethrown by `get()` [S005].

**MSVC note (not the standard):** Microsoft's library runs `launch::async` tasks on the Windows thread pool, which
can give a task a **recycled** thread; thread-local variables are then not guaranteed to be fresh per task, and the
documentation advises against `thread_local` with `async` [S012]. The standard's model is "as if a new thread"
[S005], and CP.61's remark that `async` "doesn't use a thread pool" describes that model [S010]. This course never
grades thread ids, thread counts or `thread_local` values inside `std::async`.

▶ Check: see L08-Q1

### The blocking destructor, and sharing a result
If the future returned by `std::async` is not moved from or bound to a reference, its destructor blocks at the end
of the full expression until the task completes [S005]:

> "If the std::future obtained from std::async is not moved from or bound to a reference, the destructor of the
> std::future will block at the end of the full expression until the asynchronous operation completes" (async
> page, Notes) [S005]

So `std::async(std::launch::async, f); std::async(std::launch::async, g);` runs `f` and `g` **one after the
other**: the discarded temporary future waits at each semicolon. Keep the futures in variables (or a vector) and
`get()` them later. Futures from `promise` or `packaged_task` never block in their destructor [S005].

`std::shared_future<T>` (from `f.share()`) is copyable: many threads can wait for the same result, safely as long
as **each thread uses its own copy** of the `shared_future` object [S005]. A `shared_future<void>` makes a neat
"start" signal for several tasks [S005].

▶ Check: see L08-Q1

### std::promise: the push end of a future
A `std::promise<T>` lets *your* thread fulfil a future [S005]:
- `set_value(v)` or `set_exception(std::current_exception())` (once; a second call throws);
- `set_value_at_thread_exit` variants delay readiness until thread-local destructors have run;
- destroying a promise that was never satisfied **abandons** the shared state: the future then throws
  `std::future_error` with code `std::future_errc::broken_promise` [S005].

Because a `std::thread`'s function cannot return a value or let an exception escape (that calls `terminate`)
[S001], the promise is how a plain thread reports back. `std::promise<void>` is a one-shot signal; unlike a
condition variable it cannot suffer spurious or lost wakeups, but it works only **once** [S022].

▶ Check: see L08-Q3

### std::packaged_task: a callable with a future attached
`std::packaged_task<R(Args...)>` wraps a callable [S005]. `get_future()` gives the future; **calling** the task
runs the callable and stores the result or the exception in the shared state. It is move-only, and `reset()` lets
you run it again with a fresh state [S005]. The point: the code that *runs* the task (a worker thread, a pool)
does not need to know its result type or catch its exceptions; the submitter keeps the future. Day 10's thread
pool is a queue of such tasks.

## Worked examples

### Example 1: launch policies and the deferred case
The `async` task runs concurrently; the `deferred` one runs only when `get()` is called, in `main`'s thread, so
its message appears exactly between `main`'s two lines. A timed wait on a deferred future reports `deferred`
and does not start it.

```cpp
#include <chrono>
#include <future>
#include <iostream>
#include <numeric>
#include <vector>

long long sum_range(const std::vector<int>& v, std::size_t from, std::size_t to) {
    return std::accumulate(v.begin() + from, v.begin() + to, 0LL);
}

int main() {
    std::vector<int> data(10000);
    std::iota(data.begin(), data.end(), 1);    // 1..10000

    auto upper = std::async(std::launch::async, sum_range, std::cref(data), 5000, 10000);
    long long lower = sum_range(data, 0, 5000);
    std::cout << "sum = " << lower + upper.get() << '\n';

    auto lazy = std::async(std::launch::deferred, [] {
        std::cout << "deferred task runs now\n";
        return 7;
    });
    bool deferred = lazy.wait_for(std::chrono::seconds(0)) == std::future_status::deferred;
    std::cout << "status is deferred: " << std::boolalpha << deferred << '\n';
    std::cout << "before get\n";
    int v = lazy.get();                        // runs the task here, in this thread
    std::cout << "value " << v << ", valid after get: " << lazy.valid() << '\n';
}
```
Output:
```text
sum = 50005000
status is deferred: true
before get
deferred task runs now
value 7, valid after get: false
```

### Example 2: the blocking destructor serializes discarded asyncs
Both tasks print, which is normally a bad idea for graded output. Here it is safe *because* of the trap: each
discarded future blocks at its semicolon, so task 2 cannot start before task 1 has finished.

```cpp
#include <future>
#include <iostream>

void step(int id) {
    std::cout << "task " << id << " start\n";
    std::cout << "task " << id << " end\n";
}

int main() {
    std::async(std::launch::async, step, 1);   // temporary future: blocks here until done
    std::async(std::launch::async, step, 2);   // so this runs strictly afterwards
    std::cout << "both done, one after the other\n";
}
```
Output:
```text
task 1 start
task 1 end
task 2 start
task 2 end
both done, one after the other
```
MSVC also warns (C4858: "The result of 'std::async' should be stored in a variable") for each line: another hint that a discarded
`std::async` future is almost always a bug.

### Example 3: promises carry values, exceptions and broken promises
A plain `std::thread` reports through a promise. The second worker fails and stores its exception; the third
promise is destroyed without being satisfied.

```cpp
#include <future>
#include <iostream>
#include <stdexcept>
#include <string>
#include <thread>

int parse_positive(const std::string& s) {
    int v = std::stoi(s);
    if (v <= 0) {
        throw std::invalid_argument("not positive: " + s);
    }
    return v;
}

int main() {
    std::promise<int> ok_p, bad_p;
    std::future<int> ok_f = ok_p.get_future();
    std::future<int> bad_f = bad_p.get_future();

    std::thread worker([](std::promise<int> a, std::promise<int> b) {
        a.set_value(parse_positive("42"));
        try {
            b.set_value(parse_positive("-5"));
        } catch (...) {
            b.set_exception(std::current_exception());   // ship the exception to the future
        }
    }, std::move(ok_p), std::move(bad_p));

    std::future<int> orphan_f;
    {
        std::promise<int> orphan;
        orphan_f = orphan.get_future();
    }                                          // destroyed unsatisfied: broken promise

    std::cout << "ok: " << ok_f.get() << '\n';
    try {
        bad_f.get();
    } catch (const std::invalid_argument& e) {
        std::cout << "rethrown in main: " << e.what() << '\n';
    }
    try {
        orphan_f.get();
    } catch (const std::future_error& e) {
        std::cout << "orphan: broken_promise = " << std::boolalpha
                  << (e.code() == std::future_errc::broken_promise) << '\n';
    }
    worker.join();
}
```
Output:
```text
ok: 42
rethrown in main: not positive: -5
orphan: broken_promise = true
```

### Example 4: packaged_task and a shared start signal
Three packaged tasks run on three threads, each waiting on its **own copy** of a `shared_future<void>` start
signal. `main` releases them all with one `set_value()` and collects the results in submission order.

```cpp
#include <future>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    std::promise<void> go;
    std::shared_future<void> start = go.get_future().share();

    std::vector<std::future<int>> results;
    std::vector<std::thread> threads;
    for (int k = 1; k <= 3; ++k) {
        std::packaged_task<int(int)> task([start](int x) {   // copy of the shared_future per task
            start.wait();
            return x * x * x;
        });
        results.push_back(task.get_future());
        threads.emplace_back(std::move(task), k);            // packaged_task is move-only
    }
    go.set_value();                            // release all three at once
    int sum = 0;
    for (auto& f : results) {
        sum += f.get();                        // submission order: 1, 8, 27
    }
    for (auto& t : threads) {
        t.join();
    }
    std::cout << "1^3 + 2^3 + 3^3 = " << sum << '\n';
}
```
Output:
```text
1^3 + 2^3 + 3^3 = 36
```

## Common misconceptions
- **"`std::async(f)` always runs concurrently."** The default policy may defer `f` until `get()` [S005].
- **"`std::async` without keeping the future is fire-and-forget."** The discarded future blocks at the end of the statement [S005].
- **"`valid()` tells me the task is finished."** It only says there is a shared state; use `wait_for(0s)` [S005].
- **"A `wait_for` loop will eventually see `ready`."** For a deferred task it returns `deferred` forever [S005].
- **"One `shared_future` object can be shared between threads."** Each thread needs its own copy [S005].
- **"`std::async` tasks get fresh `thread_local`s."** Standard: as if a new thread; MSVC: pool threads may be recycled [S005, S012].
- **"A promise can signal repeatedly."** It is one-shot [S022, S005].

## Summary
- A future reads a one-shot shared state filled by `async`, `promise` or `packaged_task`; `get()` once, exceptions rethrown [S005, S010].
- Launch policies: `async` = as if new thread, `deferred` = lazily in the waiting thread, default = implementation's choice; MSVC uses its thread pool [S005, S012].
- Discarded `async` futures block; test completion with `wait_for(0s) == ready`, not `valid()`; handle `deferred` [S005].
- `promise` lets any thread return a value or an exception; an abandoned promise yields `broken_promise` [S005].
- `packaged_task` = callable + future, the unit of work of a thread pool; `shared_future` copies let many threads wait [S005].

## Check questions

### L08-Q1
- subtopic: ST12
- type: mcq
- difficulty: 2
- question: `auto f = std::async(compute);` is called with **no** launch policy. What does the standard guarantee?
- options: A) `compute` runs on a new thread immediately B) `compute` runs on a thread-pool thread C) Either: the implementation may run it asynchronously or defer it until `get()`/`wait()` is called D) `compute` runs synchronously inside the `std::async` call
- answer: C
- grading: 1 = C: the default policy is `async | deferred`, the choice is the implementation's [S005]. A is only `launch::async` ("as if" a new thread); B describes MSVC's implementation, not the standard [S012]; D describes no policy. 0 = any other option.

### L08-Q2
- subtopic: ST12
- type: true-false
- difficulty: 1
- question: `if (f.valid()) use(f.get());` is a correct way to check, without blocking, whether an `async` task has finished.
- answer: False
- grading: 1 = False: `valid()` is true as long as the future has a shared state, even while the task runs; `get()` then blocks. Use `f.wait_for(std::chrono::seconds(0)) == std::future_status::ready` (and handle `deferred`) [S005]. 0 = True.

### L08-Q3
- subtopic: ST13
- type: short
- difficulty: 1
- question: A `std::promise<int>` is destroyed without `set_value` or `set_exception` having been called. `get()` on its future throws `std::future_error`. With which `std::future_errc` code?
- answer: `std::future_errc::broken_promise` [S005]
- accept: broken_promise | std::future_errc::broken_promise | future_errc::broken_promise
- grading: 1 = broken_promise; 0 = no_state, promise_already_satisfied, future_already_retrieved.

### L08-Q4
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: A `std::thread` must compute `100 / divisor` for each value of `divisors` and send **each** result back through its own `std::promise<int>`; a zero divisor must deliver a `std::domain_error("division by zero")` to that future instead (throw it inside the thread and ship it with `set_exception`). `main` prints every result or error message in order, as shown.
- starter:
  ```cpp
  #include <future>
  #include <iostream>
  #include <stdexcept>
  #include <thread>
  #include <vector>

  int main() {
      const std::vector<int> divisors = {5, 0, 4};
      std::vector<std::promise<int>> promises(divisors.size());
      std::vector<std::future<int>> futures;
      for (auto& p : promises) futures.push_back(p.get_future());
      // TODO: one std::thread that fulfils every promise (value or exception); join it
      for (auto& f : futures) {
          // TODO: print "result <v>" or "error <message>"
          (void)f;
      }
  }
  ```
- expected:
  ```
  result 20
  error division by zero
  result 25
  ```
- solution:
  ```cpp
  #include <future>
  #include <iostream>
  #include <stdexcept>
  #include <thread>
  #include <vector>

  int main() {
      const std::vector<int> divisors = {5, 0, 4};
      std::vector<std::promise<int>> promises(divisors.size());
      std::vector<std::future<int>> futures;
      for (auto& p : promises) futures.push_back(p.get_future());

      std::thread worker([&divisors, &promises] {
          for (std::size_t i = 0; i < divisors.size(); ++i) {
              try {
                  if (divisors[i] == 0) {
                      throw std::domain_error("division by zero");
                  }
                  promises[i].set_value(100 / divisors[i]);
              } catch (...) {
                  promises[i].set_exception(std::current_exception());
              }
          }
      });
      for (auto& f : futures) {
          try {
              int v = f.get();                 // may rethrow: get the value before printing
              std::cout << "result " << v << '\n';
          } catch (const std::exception& e) {
              std::cout << "error " << e.what() << '\n';
          }
      }
      worker.join();
  }
  ```
- answer: The thread loops over the divisors; for a zero it throws `std::domain_error`, catches it and calls `set_exception(std::current_exception())`; otherwise `set_value(100 / d)`. `main` calls `get()` on each future in order; the stored exception is rethrown there [S005].
- grading: 1 = one promise per result, exceptions shipped with set_exception, get() in order with try/catch, thread joined, output matches; 0.5 = output matches but the thread prints the error itself (no exception transport) or uses a shared error string with a lock instead of the promise; 0 = exception escapes the thread (terminate), or wrong output.
