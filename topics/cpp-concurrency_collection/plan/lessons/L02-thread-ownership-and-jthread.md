---
id: L02
title: "Owning threads: std::thread lifecycle, jthread and cooperative cancellation"
subtopics: [ST02, ST03]
minutes: 60
prerequisites: [L01]
---
# Owning threads: std::thread lifecycle, jthread and cooperative cancellation

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `jthread`/`stop_token` probed OK (`__cpp_lib_jthread` 201911) · sources read 2026-12-04 [S001, S010, S011, S018]

The prerequisite lesson showed that a `std::thread` starts on construction and must be joined. Today we treat a
thread as a **resource with an owner**: who joins it, on which paths, what it may refer to, how its arguments
travel, and how to ask it to stop.

## Objectives
By the end you can:
1. **Trace** a `std::thread` through its states (joinable or not) across construction, move, `join()` and `detach()`.
2. **Guarantee** a join on every path, including exceptions, and explain why a joinable destructor terminates.
3. **Predict** how arguments are passed (decay-copy), and use `std::ref` or by-value data correctly.
4. **Use** `std::jthread`, `stop_token`, `stop_source` and `stop_callback` for cooperative cancellation.
5. **Interrupt** a condition-variable wait with a stop request using `condition_variable_any`.

## Theory

### Launch and the lifetime contract
A `std::thread` starts running its callable when the constructor returns (subject to OS scheduling). The
callable's return value is ignored, and if the callable exits with an exception, `std::terminate` is called:
exceptions do not travel to the joining thread [S001]. To get a result or an exception back you use
`std::promise`/`std::future` or `std::async` (day 8) [S001].

The end of the constructor **synchronizes-with** the start of the thread function [S001]: everything the
creating thread wrote before constructing the thread is visible to the new thread without further locking. The
mirror image holds for `join()`: the thread's completion synchronizes with the return of `join()`, which is why
Example 1 on day 1 could read `partial` after joining without a lock.

The owner's obligation: before a `std::thread` object is destroyed it must not be **joinable**, i.e. you must
have called `join()` or `detach()`. Destroying a joinable `std::thread` calls `std::terminate()` [S001].

▶ Check: see L02-Q2

### Joining on every path
"Call `join()` at the end" is not enough when code between construction and `join()` can throw. The jthread
paper shows the boilerplate a plain `std::thread` needs to be exception-safe: a `try` block, a `catch (...)`
that joins and rethrows, and a join after the block [S018]. That is exactly what an RAII owner automates.

The Core Guidelines frame the choice of owner [S010]:
- CP.23: think of a **joining** thread as a scoped container: it may safely use pointers to objects of the
  enclosing scope, because it ends before the scope does.
- CP.24: think of a (detached) thread as a **global** container: it may outlive everything, so it may only use
  static or free-store objects.
- CP.25/CP.26: prefer a joining thread (`gsl::joining_thread`, or in C++20 `std::jthread`) and **don't
  `detach()`**, because a detached thread is hard to monitor and its references easily dangle.

▶ Check: see L02-Q2

### Ownership: move-only handles
A `std::thread` is **move-only**: no two objects represent the same thread of execution. After a move, a
`join()` or a `detach()`, the object is no longer joinable; a default-constructed thread is not joinable either
[S001]. Consequences:
- you can store threads in a `std::vector<std::thread>` with `emplace_back` or `push_back(std::move(t))`;
- you can return a thread from a function (moved out) and the caller becomes the owner;
- assigning to a still-joinable `std::thread` (`t = std::thread(g);`) terminates, like destroying it.

▶ Check: see L02-Q1

### How arguments travel
The thread constructor **decay-copies** its arguments into storage owned by the new thread, then calls the
function with those copies [S001]. Three consequences:
1. A parameter of type `T&` cannot bind to the internal copy: `std::thread t(f, x);` with `void f(int&)` does
   not compile. Wrap the argument in `std::ref(x)` (or `std::cref`) when you really want a reference, and make
   sure `x` outlives the thread [S001].
2. A pointer is copied **as a pointer**. If you pass a `char*` to a local buffer for a `std::string` parameter,
   the conversion to `std::string` happened in the *new* thread before C++23, possibly after the buffer is
   gone; C++23 makes the copies in the calling thread [S001]. Our compiler runs C++20, so convert explicitly
   (`std::string(buf)`) when you pass it.
3. Move-only arguments (`std::unique_ptr`) must be moved in: `std::thread t(f, std::move(p));`.

CP.31: pass **small** amounts of data between threads **by value** rather than by reference or pointer; it is
often cheaper than locking and removes lifetime questions. CP.32: to share ownership between threads that do
not know each other's lifetimes, use `std::shared_ptr` [S010].

▶ Check: see L02-Q1

### std::jthread and cooperative cancellation
C++20's `std::jthread` is a `std::thread` with two additions [S001, S018, S011]:
1. Its **destructor**, if the thread is still joinable, first requests a stop and then joins.
2. It owns a **stop source**. If the callable's first parameter is a `std::stop_token`, the jthread passes its
   token automatically; otherwise it calls the callable with the given arguments only.

Cancellation is **cooperative**: `request_stop()` only sets a flag in the shared stop state; the thread must check
`token.stop_requested()` at safe points and return by itself [S001, S018]. There is no way to kill a thread at an
arbitrary point; the paper rejected the name "cancel" precisely to avoid confusion with `pthread_cancel`, and
"interrupt" because a stop request is **permanent**, not resettable [S018].

The three types split the roles [S001, S018]:

| Type | Role |
|---|---|
| `std::stop_source` | issues `request_stop()` (returns `true` only for the call that changed the state) |
| `std::stop_token` | read-only view: `stop_requested()`, `stop_possible()` |
| `std::stop_callback` | RAII registration of a callable that runs when stop is requested; if a stop was already requested, it runs **immediately in the registering thread** |

A thread blocked in a wait does not poll its token. For that, `std::condition_variable_any` has `wait`
overloads that take a `stop_token` together with a predicate: a stop request wakes the wait, which then returns
the value of the predicate [S001, S018]. The plain `std::condition_variable` has no such overload. The paper chose
`condition_variable_any` for these waits to avoid races and deadlocks in the implementation [S018].

▶ Check: see L02-Q3, L02-Q4

## Worked examples

### Example 1: ownership and argument passing
`fill` takes its vector by reference, so the call site must say `std::ref`. The threads are moved into a vector,
and the joinable state is printed at each step. All printing happens in `main`.

```cpp
#include <iostream>
#include <numeric>
#include <thread>
#include <utility>
#include <vector>

void fill(std::vector<int>& out, int first, int count) {
    for (int i = 0; i < count; ++i) {
        out.push_back(first + i);
    }
}

int main() {
    std::vector<int> a, b;
    std::thread t1(fill, std::ref(a), 1, 5);       // without std::ref: compile error (cannot bind int& copy)
    std::thread t2(fill, std::ref(b), 100, 3);

    std::thread moved = std::move(t1);              // ownership moves; t1 no longer represents a thread
    std::cout << std::boolalpha;
    std::cout << "t1 joinable after move: " << t1.joinable() << '\n';
    std::cout << "moved joinable: " << moved.joinable() << '\n';

    std::vector<std::thread> owners;
    owners.push_back(std::move(moved));
    owners.push_back(std::move(t2));
    for (auto& t : owners) {
        t.join();
    }
    std::cout << "after join: " << owners[0].joinable() << '\n';
    std::cout << "sum a = " << std::accumulate(a.begin(), a.end(), 0)
              << ", sum b = " << std::accumulate(b.begin(), b.end(), 0) << '\n';
}
```
Output:
```text
t1 joinable after move: false
moved joinable: true
after join: false
sum a = 15, sum b = 303
```
Each thread writes only its own vector, and `main` reads them only after `join()`, so no lock is needed.

### Example 2: an exception between start and join
`process` starts a worker and then throws before it reaches any `join()`. With `std::thread` this would
terminate the program; with `std::jthread` the destructor joins during stack unwinding. Note the declaration
order: `result` is declared **before** the jthread, so the jthread (destroyed first) is joined before `result`
dies [S001, S018].

```cpp
#include <iostream>
#include <stdexcept>
#include <thread>

long long process(bool fail) {
    long long result = 0;                      // declared first => destroyed last
    std::jthread worker([&result] {
        for (int i = 1; i <= 1000; ++i) {
            result += i;
        }
    });
    if (fail) {
        throw std::runtime_error("validation failed");   // ~jthread joins during unwinding
    }
    worker.join();                             // normal path: join, then read the result
    return result;
}

int main() {
    try {
        process(true);
    } catch (const std::exception& e) {
        std::cout << "caught: " << e.what() << " (worker was joined, no terminate)\n";
    }
    std::cout << "result = " << process(false) << '\n';
}
```
Output:
```text
caught: validation failed (worker was joined, no terminate)
result = 500500
```
Replace `std::jthread` by `std::thread` and the first call ends in `std::terminate` (the program aborts) [S001].

### Example 3: stopping a thread that is blocked in a wait
The worker waits for a job that never comes. `request_stop()` runs the registered callback **in the requesting
thread** (so its line is printed by `main`, before the join) and wakes the `condition_variable_any` wait, which
returns `false` because the predicate is still false. The worker only stores what happened; `main` prints it
after the join, so the output order is fixed [S001, S018].

```cpp
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <stop_token>
#include <thread>

int main() {
    std::mutex m;
    std::condition_variable_any cv;
    bool job_ready = false;                    // never set in this example
    bool woke_by_stop = false;

    std::jthread worker([&](std::stop_token st) {
        std::unique_lock lk(m);
        bool got_job = cv.wait(lk, st, [&] { return job_ready; });
        woke_by_stop = !got_job && st.stop_requested();
    });

    std::stop_callback on_stop(worker.get_stop_token(), [] {
        std::cout << "callback: stop requested\n";   // runs inside request_stop(), in main
    });

    std::cout << "main: requesting stop\n";
    bool changed = worker.request_stop();
    worker.join();
    std::cout << std::boolalpha << "request changed state: " << changed << '\n';
    std::cout << "worker woke because of stop: " << woke_by_stop << '\n';
    std::cout << "second request changes state: " << worker.request_stop() << '\n';
}
```
Output:
```text
main: requesting stop
callback: stop requested
request changed state: true
worker woke because of stop: true
second request changes state: false
```
The last line shows that a stop request is permanent: asking again changes nothing [S018].

## Common misconceptions
- **"An exception in the thread reaches `join()`."** It calls `std::terminate`; use futures to carry exceptions [S001].
- **"If my function takes `int&`, the thread gets a reference."** Arguments are decay-copied; you need `std::ref`, and the referent must outlive the thread [S001].
- **"Detach is fine for background work."** CP.26: don't detach; a detached thread can outlive the objects it uses and cannot be joined [S010].
- **"`request_stop()` interrupts a blocked call."** Only code that polls the token, or waits designed for it (`condition_variable_any` with a token) [S018].
- **"`jthread` kills the thread in its destructor."** It requests a stop and then **waits** (joins); a thread that never checks its token keeps the destructor waiting [S001].
- **"A stop can be reset for the next job."** Stop requests are permanent for that stop state [S018].

## Summary
- A `std::thread` runs on construction; a joinable thread must be joined or detached before destruction, or `std::terminate` is called [S001].
- Join on every path; RAII owners (`std::jthread`) remove the try/catch boilerplate; don't detach (CP.23–26) [S010, S018].
- Threads are move-only handles; `joinable()` is false after move, join or detach [S001].
- Arguments are decay-copied: use `std::ref` for references, convert pointers to owning values, pass small data by value (CP.31) [S001, S010].
- `jthread` = auto stop + join; cancellation is cooperative via `stop_token`, `stop_source`, `stop_callback`, and `condition_variable_any` waits with a token [S001, S018].

## Check questions

### L02-Q1
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: Given `void bump(int& x) { ++x; }` and `int a = 0;`, what happens with `std::thread t(bump, a); t.join();`?
- options: A) It compiles and `a` becomes 1 B) It compiles and `a` stays 0, because the thread incremented a copy C) It does not compile, because the decay-copied argument cannot bind to `int&`; `std::ref(a)` is needed D) It compiles but is undefined behaviour because `a` is on the stack
- answer: C
- grading: 1 = C: thread arguments are decay-copied, and the internal copy (an rvalue) cannot bind to a non-const lvalue reference; `std::thread t(bump, std::ref(a));` passes a reference [S001]. B is the intuition from "it's copied" but the code does not get that far. 0 = any other option.

### L02-Q2
- subtopic: ST02
- type: explain
- difficulty: 2
- question: In this function, `parse` may throw. Explain what happens when it throws, and give two different fixes.
  ```cpp
  // Fragment
  void handle(const Request& r) {
      std::thread logger(write_log, r.id);
      auto doc = parse(r.body);        // may throw
      logger.join();
      store(doc);
  }
  ```
- answer: If `parse` throws, the stack unwinds and `logger`, still joinable, is destroyed; a joinable `std::thread` destructor calls `std::terminate`, so the whole program ends [S001]. Fix 1: use `std::jthread logger(write_log, r.id);`, whose destructor joins (after requesting a stop) [S001, S018]. Fix 2: keep `std::thread` but wrap the work in `try { ... } catch (...) { logger.join(); throw; }` plus the normal join, i.e. the boilerplate the jthread paper describes [S018] (or a small RAII guard class that joins in its destructor, CP.25 `joining_thread`) [S010].
- grading: 1 = terminate explained + two valid fixes (jthread; try/catch join or RAII guard); 0.5 = cause right, one fix; 0 = says the thread is detached or the exception reaches `join()`.

### L02-Q3
- subtopic: ST03
- type: short
- difficulty: 1
- question: A `std::jthread` that is still joinable goes out of scope. Name, in order, the two things its destructor does.
- answer: It calls `request_stop()` and then `join()` [S001, S011].
- accept: request_stop then join | request stop then join | request_stop, join | request_stop() then join() | requests stop then joins
- grading: 1 = stop request then join, in that order; 0.5 = only join; 0 = detach, terminate, or "kills the thread".

### L02-Q4
- subtopic: ST03
- type: explain
- difficulty: 3
- question: A worker owned by a `std::jthread` loops `while (!st.stop_requested()) { std::unique_lock lk(m); cv.wait(lk, [&]{ return !jobs.empty(); }); ... }` with `std::condition_variable cv`. At shutdown the queue is empty and the program hangs in the jthread's destructor. Explain why, and rewrite the wait so that shutdown works.
- answer: The destructor requests a stop and then joins. But the worker is blocked inside `cv.wait`, which only returns when notified and the predicate is true; the stop request sets a flag that the loop checks only *after* the wait returns, and nothing notifies `cv`, so the join waits forever [S001, S018]. Fix: use `std::condition_variable_any` and the stop-token overload `cv.wait(lk, st, [&]{ return !jobs.empty(); })`; a stop request wakes the wait, which returns `false` when the predicate is still false, and the worker then exits the loop [S001, S018]. (An alternative is a "closed" flag set under the mutex followed by `notify_all`.)
- grading: 1 = explains that the blocked wait never sees the stop flag + uses cv_any with the token (or a notified shutdown flag set under the mutex); 0.5 = correct diagnosis without a working fix, or a fix with `condition_variable` + token (does not exist); 0 = blames the destructor for not killing the thread or suggests detach.
