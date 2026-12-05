---
id: L15
title: "Best practices (Core Guidelines CP), senders/receivers in C++26, and the capstone pipeline"
subtopics: [ST24, ST25]
minutes: 22
prerequisites: [L14]
---
# Best practices (Core Guidelines CP), senders/receivers in C++26, and the capstone pipeline

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · C++26 `std::execution` (senders/receivers) is **not** available on this toolchain; it appears only as text [S013, S009] · sources read 2026-12-04 [S001, S003, S009, S010, S018, S019, S025, S030, S031]

The last day is short, because the final exam follows. We collect the rules you have used for two weeks into one
checklist, look ahead at C++26 senders/receivers, and walk through a pipeline that combines most of the course:
a producer, a bounded queue, a pool of workers and cooperative cancellation.

## Objectives
By the end you can:
1. **Apply** the Core Guidelines CP rules as a review checklist and name the rule a bug breaks.
2. **Explain** the senders/receivers vocabulary (sender, receiver, scheduler, operation state, completion channels) and that senders are lazy.
3. **Assemble** a producer → bounded queue → worker pool pipeline that shuts down cleanly and can be cancelled with a `stop_token`.

## Theory

### The checklist (Core Guidelines CP)
Every rule below has appeared in the course; together they are a code-review checklist [S010].

| Rule | In one line | Day |
|---|---|---|
| CP.1, CP.2, CP.3 | assume multithreading; avoid data races; minimize shared writable data | 3 |
| CP.4 | think in **tasks**, not threads | 1, 8 |
| CP.8, CP.200 | `volatile` is not synchronization; only for non-C++ memory | 11 |
| CP.9 | validate with tools whenever feasible | 14 |
| CP.20, CP.44 | RAII locks, never plain `lock()`/`unlock()`; **name** your locks | 3 |
| CP.21 | several mutexes: `std::scoped_lock` / `std::lock` | 4 |
| CP.22 | never call unknown code (a callback) while holding a lock | 4 |
| CP.23–26 | a joining thread is a scoped container; don't `detach()` (use `jthread`) | 2 |
| CP.31, CP.32 | pass small data by value; share ownership with `shared_ptr` | 2 |
| CP.41, CP.43 | minimize thread creation (use a pool) and time in critical sections | 10, 14 |
| CP.42 | don't `wait` without a condition | 5 |
| CP.50 | define a mutex together with the data it guards | 3 |
| CP.51–53 | coroutines: no capturing lambdas, no locks across suspension, no reference parameters | 14 |
| CP.60, CP.61 | futures return values; `async` spawns tasks | 8 |
| CP.100–102, CP.110, CP.111 | avoid lock-free and hand-written DCLP; use `static` locals or `call_once` | 6, 12, 13 |

▶ Check: see L15-Q3, L15-Q4

### Senders and receivers (C++26, overview)
C++26 adds an execution-control library, `std::execution`, designed in P2300 to give one model for asynchronous
and parallel work and to overcome the limits of `std::async`/`future` [S019, S009]. Its vocabulary:
- A **sender** describes work; it completes on exactly one of three channels: **value**, **error** or **stopped**.
- A **receiver** handles those three signals.
- `connect(sender, receiver)` produces an **operation state**; nothing runs until `start` is called on it:
  senders are **lazy** [S009, S019].
- A **scheduler** is a lightweight handle to an execution resource (a thread pool, a `run_loop`); `schedule(sch)`
  is a sender that completes on it.
- Algorithms chain with `|`: factories (`just`, `schedule`), adaptors (`then`, `let_value`, `when_all`, `bulk`,
  `continues_on`), consumers (`this_thread::sync_wait`) [S009].
- Cancellation uses stop tokens and is the **stopped** channel, separate from errors: "Support cancellation, which
  is not an error." [S019] Lifetimes nest inside the scope that started the work (structured concurrency) [S019].

```text
// C++26 sketch, not available on MSVC /std:c++20 (text only)
auto work = std::execution::schedule(pool.get_scheduler())
          | std::execution::then([] { return 6 * 7; })
          | std::execution::then([](int x) { return x + 1; });
auto [r] = std::this_thread::sync_wait(std::move(work)).value();   // r == 43
```

Don't confuse it with the C++17 policies `std::execution::par` etc. (Day 14): same namespace, different feature [S009].

▶ Check: see L15-Q1, L15-Q2

### The capstone pipeline
The design, built from pieces you already wrote [S003, S010 CP.42, S030, S031, S001, S018, S025]:
- **Bounded queue** (Day 5): `push` blocks while full, `pop` blocks while empty, both with predicate waits.
  `close()` makes later pushes fail and lets `pop` drain the remaining items before it reports "closed" (the P0260
  semantics) [S031]. `pop` returns the item and removes it in one call, so there is no interface race [S030].
- **Workers** (Day 10): a fixed set of `jthread`s, each looping `while (auto item = q.pop()) process(*item);`.
  They end when the queue is closed and empty, so the jthreads' destructors join them.
- **Producer**: a `jthread` that checks its `stop_token` before each item and **always** closes the queue when it
  stops, whether it finished or was cancelled.
- **Cancellation is cooperative** [S001, S018]: `request_stop()` only sets a flag; the producer stops producing,
  and the workers drain what was already accepted. Nothing is lost half-way, so "accepted == processed" holds
  whether or not the run was cancelled.
- **Results** are combined with relaxed atomic counters and read after the joins; only `main` prints.

## Worked examples

### Example 1: the pipeline, complete and cancelled
```cpp
#include <atomic>
#include <condition_variable>
#include <cstddef>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <stop_token>
#include <thread>
#include <vector>

template <class T>
class BoundedQueue {
public:
    explicit BoundedQueue(std::size_t cap) : cap_(cap) {}
    bool push(T v) {                                   // false once closed
        std::unique_lock lock(m_);
        not_full_.wait(lock, [&] { return q_.size() < cap_ || closed_; });
        if (closed_) return false;
        q_.push(std::move(v));
        not_empty_.notify_one();
        return true;
    }
    std::optional<T> pop() {                           // nullopt once closed and drained
        std::unique_lock lock(m_);
        not_empty_.wait(lock, [&] { return !q_.empty() || closed_; });
        if (q_.empty()) return std::nullopt;
        T v = std::move(q_.front());
        q_.pop();
        not_full_.notify_one();
        return v;
    }
    void close() {
        { std::lock_guard lock(m_); closed_ = true; }
        not_full_.notify_all();
        not_empty_.notify_all();
    }
private:
    std::mutex m_;
    std::condition_variable not_full_, not_empty_;
    std::queue<T> q_;
    std::size_t cap_;
    bool closed_ = false;
};

struct Result {
    int accepted = 0;
    int processed = 0;
    long long sum = 0;
    bool each_once = true;
};

// cancel_at = 0: run to completion; otherwise a worker requests stop when it sees that item.
Result run_pipeline(int n, int cancel_at) {
    BoundedQueue<int> q(8);
    std::stop_source cancel;
    std::vector<std::atomic<int>> seen(static_cast<std::size_t>(n) + 1);
    std::atomic<int> processed{0};
    std::atomic<long long> sum{0};
    int accepted = 0;
    {
        std::jthread producer([&q, &accepted, n, tok = cancel.get_token()] {
            for (int i = 1; i <= n; ++i) {
                if (tok.stop_requested() || !q.push(i)) break;
                ++accepted;
            }
            q.close();                                 // on every path: lets the workers finish
        });
        std::vector<std::jthread> workers;
        for (int w = 0; w < 3; ++w) {
            workers.emplace_back([&] {
                while (auto item = q.pop()) {
                    int x = *item;
                    seen[static_cast<std::size_t>(x)].fetch_add(1, std::memory_order_relaxed);
                    sum.fetch_add(static_cast<long long>(x) * x, std::memory_order_relaxed);
                    processed.fetch_add(1, std::memory_order_relaxed);
                    if (x == cancel_at) cancel.request_stop();
                }
            });
        }
    }   // workers join first (declared last), then the producer
    Result r;
    r.accepted = accepted;
    r.processed = processed.load();
    r.sum = sum.load();
    for (int i = 1; i <= n; ++i) {
        int expected = i <= accepted ? 1 : 0;
        if (seen[static_cast<std::size_t>(i)].load() != expected) r.each_once = false;
    }
    return r;
}

int main() {
    std::cout << std::boolalpha;
    Result full = run_pipeline(1000, 0);
    std::cout << "full run: processed " << full.processed
              << ", sum of squares " << full.sum << '\n';

    Result cut = run_pipeline(1000, 300);
    std::cout << "cancelled run: accepted == processed: " << (cut.accepted == cut.processed)
              << ", each accepted item once: " << cut.each_once
              << ", stopped at or after 300: " << (cut.accepted >= 300) << '\n';
}
```

Output:
```
full run: processed 1000, sum of squares 333833500
cancelled run: accepted == processed: true, each accepted item once: true, stopped at or after 300: true
```

How many items the cancelled run accepted depends on timing (300 plus whatever was already in flight), so the
program prints only the invariants. That is how you test a cancellable pipeline: check what must hold on every run.

Things to notice:
- The producer's `close()` runs on every path; without it the workers would block in `pop()` forever.
- `cancel` is a `std::stop_source` shared by the producer (its token) and the workers (who request stop);
  cancellation never interrupts a worker in the middle of an item.
- The `jthread`s are declared after everything they reference, so they are joined before those objects die.

## Common misconceptions
- "`request_stop()` stops the thread." It only sets the flag; the code must check the token (or wait with it) [S001, S018].
- "Cancelling means dropping queued work." In this design the queue drains; dropping would need an explicit purge (compare S025's `purge()`).
- "Senders start running when you create them." They are lazy until connected and started [S009, S019].
- "Cancellation is just an exception." In senders it is its own `stopped` channel [S019].

## Summary
- Use the CP rules as a review checklist: RAII and named locks, `scoped_lock`, no callbacks under locks, `jthread`, predicate waits, short critical sections, no hand-written lock-free or DCLP.
- C++26 senders: lazy descriptions of work; `connect` + `start`; value/error/stopped channels; schedulers.
- Senders are C++26 and not on this course's MSVC; C++17 `std::execution::par` is unrelated.
- Pipeline: bounded queue with close/drain, fixed `jthread` workers, producer that always closes, cooperative `stop_token` cancellation.
- Test concurrent programs by printing invariants, never timing-dependent counts.

## Check questions

### L15-Q1
- subtopic: ST24
- type: mcq
- difficulty: 2
- question: In C++26 `std::execution`, when does the work described by a sender start running?
- options: A) As soon as the sender object is created B) When the sender is passed to `then` C) Only after it is connected to a receiver and `start` is called on the resulting operation state (for example inside `sync_wait`) D) When its scheduler is destroyed
- answer: C
- grading: 1 = C: senders are lazy; work is not enqueued until `start` is called on an operation state [S009, S019]. 0 = any other option.

### L15-Q2
- subtopic: ST24
- type: true-false
- difficulty: 1
- question: The C++26 senders/receivers library (`std::execution::then`, `sync_wait`, …) can be used with MSVC under `/std:c++20`, because the C++17 parallel algorithms already provide the `std::execution` namespace.
- answer: False
- grading: 1 = False: senders/receivers are C++26 and absent from the course's MSVC `/std:c++20`; the C++17 execution policies share only the namespace name [S009, S013]. 0 = True.

### L15-Q3
- subtopic: ST25
- type: mcq
- difficulty: 2
- question: `void Registry::notify_all(Event e) { std::lock_guard lock(m_); for (auto& cb : callbacks_) cb(e); }` deadlocks when a callback calls `registry.subscribe(...)`, which also locks `m_`. Which Core Guidelines rule does the code break?
- options: A) CP.44 Remember to name your lock_guards B) CP.22 Never call unknown code while holding a lock (e.g., a callback) C) CP.8 Don't try to use volatile for synchronization D) CP.26 Don't detach() a thread
- answer: B
- grading: 1 = B: copy the callback list under the lock, then call the callbacks without it [S010 CP.22]. The lock here is named, so A does not apply. 0 = any other option.

### L15-Q4
- subtopic: ST25
- type: short
- difficulty: 1
- question: Complete Core Guidelines rule CP.4: "Think in terms of ___, rather than threads." (One word.)
- answer: tasks [S010]
- accept: tasks | task
- grading: 1 = tasks; 0 = locks, futures, processes.

### L15-Q5
- subtopic: ST25
- type: exercise
- difficulty: 2
- language: cpp
- question: Find the only n in 1 … 1,000,000 with `n * 7919 % 1000003 == 1`. Four `std::jthread`s each search a quarter of the range. Use **cooperative cancellation**: the threads share one `std::stop_source`; every thread checks its token on each iteration and stops early, and the thread that finds n stores it and calls `request_stop()`. `main` prints n after the joins.
- starter:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <stop_token>
  #include <thread>
  #include <vector>

  int main() {
      std::stop_source done;
      std::atomic<long long> found{0};
      {
          std::vector<std::jthread> ts;
          // TODO: 4 searchers over (t*250000, (t+1)*250000]; check done's token each iteration;
          //       on a hit: found.store(n); done.request_stop();
      }
      std::cout << "inverse of 7919 mod 1000003 = " << found.load() << '\n';
  }
  ```
- expected:
  ```
  inverse of 7919 mod 1000003 = 658671
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <stop_token>
  #include <thread>
  #include <vector>

  int main() {
      std::stop_source done;
      std::atomic<long long> found{0};
      {
          std::vector<std::jthread> ts;
          for (long long t = 0; t < 4; ++t) {
              ts.emplace_back([&found, &done, t, tok = done.get_token()] {
                  for (long long n = t * 250'000 + 1; n <= (t + 1) * 250'000; ++n) {
                      if (tok.stop_requested()) return;      // cooperative: another thread found it
                      if (n * 7919 % 1'000'003 == 1) {
                          found.store(n);
                          done.request_stop();
                          return;
                      }
                  }
              });
          }
      }   // jthreads join here
      std::cout << "inverse of 7919 mod 1000003 = " << found.load() << '\n';
  }
  ```
- answer: Each searcher captures `done.get_token()`, returns when `tok.stop_requested()`, and on a hit does `found.store(n); done.request_stop();`. Cancellation is cooperative: `request_stop()` only sets the flag the others poll [S001, S018]. The only solution is 658,671.
- grading: 1 = one shared `stop_source`, every searcher checks its token in the loop, the finder stores n and requests stop, output matches [S001, S018]; 0.5 = output matches but without cancellation (all threads scan their whole range) or with a plain `bool` flag (data race); 0 = wrong output.
