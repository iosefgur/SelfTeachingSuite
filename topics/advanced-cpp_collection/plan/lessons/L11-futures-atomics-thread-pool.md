---
id: L11
title: "Futures, atomics and a small thread pool (condensed)"
subtopics: [ST21, ST22, ST23]
minutes: 45
prerequisites: [L10]
---
# Futures, atomics and a small thread pool (condensed)

L10 gave us threads that join and cancel cleanly, deadlock-free locking, and a blocking queue. This lesson adds three pieces. Futures carry a result or an exception from one thread to another. Atomics, with the memory model behind them, explain when one thread's writes become visible to another. A small thread pool then combines everything: a `jthread` worker set, a condition-variable queue and `packaged_task` futures. As in L10, every printed value is a total, a fixed message or a result printed in submission order.

## Objectives
By the end you can:
- **choose** between `std::async` (with an explicit launch policy), `std::promise` and `std::packaged_task`, and **explain** how a future carries an exception;
- **define** a data race in terms of memory locations, and **apply** `std::atomic` to fix a racy counter;
- **explain** the release/acquire flag pattern and why `relaxed` or `volatile` cannot publish data;
- **build** a small thread pool whose `submit()` returns a `std::future`, and **explain** why the task is wrapped in a `shared_ptr`;
- **identify** pool starvation caused by tasks that wait for other tasks.

## Theory

### 1. `std::async` and launch policies (≈ 5 min)
`std::async(f, args...)` returns a `std::future` for the result of `f`. With the **default** policy, the implementation may run `f` on a new thread *or* defer it until someone calls `get()`/`wait()`, on the thread that calls it. If nobody ever calls those, a deferred task may never run [S001]. If you need real concurrency, say so: `std::async(std::launch::async, f)` forces a new thread. `std::launch::deferred` forces lazy evaluation [S001][S016].

Two details matter for correctness. First, the destructor of a future returned by `std::async` **blocks** until the task has finished [S016]. Writing `std::async(std::launch::async, f);` and discarding the result therefore runs `f` synchronously in effect. Second, arguments are copied or moved into the task as for `std::thread`, so pass references explicitly (`std::ref`) or capture them in a lambda, and keep the referenced object alive [S001].

▶ Check: L11-Q1

### 2. The future family: `future`, `shared_future`, `promise`, `packaged_task` (≈ 5 min)
A future and its producer share a heap-allocated **shared state** [S016].
- `std::future<T>` is **move-only**. `get()` waits, then returns the value, or rethrows the stored exception. It can be called **once**; afterwards the future is no longer `valid()` [S016][S001].
- `std::shared_future<T>` (from `fut.share()`) is copyable, and several threads may each call `get()` on their own copy [S016][S001].
- `std::promise<T>` is the producer end you drive by hand: `set_value(v)` or `set_exception(std::current_exception())` [S016].
- `std::packaged_task<R(Args...)>` wraps a callable. Calling the task stores the result, or the thrown exception, in its future. It decouples "what to run" from "who runs it and when", which makes it the building block of thread pools [S001][S003].

A `std::future` object itself is not synchronised. Do not let two threads use the *same* future object; give each thread its own `shared_future` copy [S001].

▶ Check: L11-Q2

### 3. Memory locations and data races (≈ 5 min)
Every object occupies at least one **memory location**. A scalar occupies exactly one, whatever its size, and adjacent bit-fields share one [S002]. Two threads touching *different* locations never conflict, even when the locations are neighbouring members of the same struct. A **data race** is two accesses to the same location from different threads, at least one of them a write and at least one non-atomic, with nothing ordering them. A data race is undefined behaviour [S002]. There are two ways to order the accesses: lock the same mutex around both, or use atomic operations [S002].

`std::atomic<T>` works for trivially copyable `T`. Its operations are `load`, `store`, `exchange`, `compare_exchange_weak/strong`, and for integers `fetch_add` and friends (`++` is `fetch_add(1)`) [S016]. If every access to a location is atomic, the program no longer has a data race. The *order* in which threads' increments happen still varies, but the total does not [S002]. Whether a given `atomic<T>` is lock-free is a platform property (`is_lock_free()`), so never rely on its value for program logic [S016].

▶ Check: L11-Q7

### 4. Ordering: `seq_cst`, release/acquire, relaxed (≈ 5 min)
Atomicity and ordering are **separate** properties [S002]. Every atomic operation takes a `std::memory_order`, and the default is `memory_order_seq_cst`: all seq_cst operations appear in one global order that every thread agrees on [S016][S002]. The weaker orders [S002]:
- **release/acquire.** A release store, read by an acquire load that sees the stored value, *synchronizes-with* that load. Everything the writer did before the release store *happens-before* everything the reader does after the acquire load, so earlier plain writes become visible.
- **relaxed.** The operation is atomic and nothing more. It is fine for a statistics counter that is read after `join()`. It is wrong for a flag that guards other data: the reader may see `ready == true` and still read stale data.

The **flag pattern**: the writer fills plain data, then does `ready.store(true, std::memory_order_release)`. The reader loops on `ready.load(std::memory_order_acquire)` until it is true, then reads the data [S002]. The load must be in a loop. A single check that happens to see `false` publishes nothing.

Three guidelines keep you out of trouble [S013]. `volatile` is **not** synchronisation (CP.8): it neither makes accesses atomic nor orders them. Do not write lock-free code unless you absolutely must (CP.100). Do not hand-write double-checked locking (CP.111); use a function-local static or `std::call_once`.

▶ Check: L11-Q4, L11-Q5, L11-Q6

### 5. A small thread pool (≈ 5 min)
Creating one thread per task wastes time and oversubscribes the CPU. A **thread pool** keeps a fixed set of workers, usually about `std::thread::hardware_concurrency()`, that take tasks from a thread-safe queue [S003]. The simplest pool queues `std::function<void()>`, so callers cannot get results back [S003]. To return results, `submit(f)` creates a `packaged_task<R()>`, keeps its future and queues a `void()` wrapper that runs the task [S003]. There is one obstacle: `std::function` requires a **copyable** callable, and `packaged_task` is move-only. The usual C++20 workaround is to put the task in a `std::shared_ptr` and queue a lambda that copies the pointer [S003][S011]. C++23's `std::move_only_function` removes the need (preview only, not used here) [S011].

On shutdown the pool must tell the workers to stop and join them, on every path including exceptions [S003]. With `std::vector<std::jthread>`, a `condition_variable_any` and the stop token, the destructor does this automatically. Declare the workers as the **last** member so they are joined before the queue they read from is destroyed [S016][S003].

Two design limits [S003]:
- **Granularity.** Each task must be big enough to pay for submit, queue and future. Split work into chunks, not millions of tiny tasks.
- **Tasks waiting for tasks.** If every worker blocks on the future of a sub-task that is still in the queue, nobody is left to run it, and the pool deadlocks. Avoid blocking waits inside tasks, or let a waiting worker run queued tasks while it waits.

▶ Check: L11-Q8, L11-Q9

## Worked examples

### Example 1: `std::async` with explicit policies
The `async` half runs on another thread. The `deferred` task runs inside `get()` on the main thread, so its line always appears after `before get` [S001][S016].

```cpp
#include <cstddef>
#include <future>
#include <iostream>
#include <numeric>
#include <vector>

long long sumRange(const std::vector<int>& v, std::size_t first, std::size_t last) {
    long long s = 0;
    for (std::size_t i = first; i < last; ++i) s += v[i];
    return s;
}

int main() {
    std::vector<int> v(100);
    std::iota(v.begin(), v.end(), 1);                    // 1..100
    const std::size_t mid = v.size() / 2;

    auto upper = std::async(std::launch::async,          // forced: a real thread
                            [&v, mid] { return sumRange(v, mid, v.size()); });
    const long long lower = sumRange(v, 0, mid);         // this thread does the other half
    std::cout << "sum=" << lower + upper.get() << '\n';

    auto lazy = std::async(std::launch::deferred, [] {
        std::cout << "deferred task runs\n";            // runs inside get(), on this thread
        return 7;
    });
    std::cout << "before get\n";
    std::cout << "result=" << lazy.get() << '\n';
}
```
Output: `sum=5050`, `before get`, `deferred task runs`, `result=7`.

### Example 2: a promise carries an exception across threads
```cpp
#include <exception>
#include <future>
#include <iostream>
#include <stdexcept>
#include <thread>

int main() {
    std::promise<int> p;
    std::future<int> f = p.get_future();

    std::jthread producer([pr = std::move(p)]() mutable {
        try {
            throw std::invalid_argument("bad input");     // the work failed
        } catch (...) {
            pr.set_exception(std::current_exception());   // store it in the shared state
        }
    });

    try {
        std::cout << "value: " << f.get() << '\n';        // rethrows here
    } catch (const std::invalid_argument& e) {
        std::cout << "caught: " << e.what() << '\n';
    }
}
```
Output: `caught: bad input` [S016][S001].

### Example 3: an atomic counter
```cpp
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    std::atomic<int> counter{0};
    {
        std::vector<std::jthread> threads;
        for (int t = 0; t < 4; ++t)
            threads.emplace_back([&counter] {
                for (int i = 0; i < 10000; ++i) ++counter;   // atomic fetch_add(1), seq_cst
            });
    }   // all joined
    std::cout << counter.load() << '\n';
}
```
Output: `40000`. With `int counter` instead (fragment below), the increments race. That is UB, and in practice the program usually prints less than 40000 [S002][S016].
```cpp
int counter = 0;
// ... ++counter;   // read-modify-write on one memory location from 4 threads: data race
```

### Example 4: release/acquire publication
The reader can only print `42 pool`. The acquire load that sees `true` synchronizes-with the release store, so the plain writes before it are visible [S002][S016].

```cpp
#include <atomic>
#include <iostream>
#include <string>
#include <thread>

struct Config {
    int answer = 0;
    std::string name;
};

int main() {
    Config cfg;                       // plain, non-atomic data
    std::atomic<bool> ready{false};
    {
        std::jthread reader([&] {
            while (!ready.load(std::memory_order_acquire))   // loop until published
                std::this_thread::yield();
            std::cout << cfg.answer << ' ' << cfg.name << '\n';
        });
        std::jthread writer([&] {
            cfg.answer = 42;                                 // 1. write the data
            cfg.name = "pool";
            ready.store(true, std::memory_order_release);    // 2. then publish
        });
    }
}
```
Output: `42 pool`. If either `release` or `acquire` is replaced by `relaxed`, nothing orders the reads of `cfg`. That is a data race on `cfg` [S002].

### Example 5: a thread pool whose `submit` returns futures
```cpp
#include <condition_variable>
#include <functional>
#include <future>
#include <iostream>
#include <memory>
#include <mutex>
#include <queue>
#include <thread>
#include <type_traits>
#include <vector>

class ThreadPool {
public:
    explicit ThreadPool(unsigned n) {
        for (unsigned i = 0; i < n; ++i)
            workers_.emplace_back([this](std::stop_token st) { run(st); });
    }
    template <class F>
    std::future<std::invoke_result_t<F>> submit(F f) {
        using R = std::invoke_result_t<F>;
        auto task = std::make_shared<std::packaged_task<R()>>(std::move(f));
        std::future<R> fut = task->get_future();
        {
            std::scoped_lock lock(m_);
            tasks_.push([task] { (*task)(); });   // copyable wrapper for std::function
        }
        cv_.notify_one();
        return fut;
    }
private:
    void run(std::stop_token st) {
        for (;;) {
            std::function<void()> job;
            {
                std::unique_lock lock(m_);
                // true: a job is waiting; false: stop requested and the queue is empty
                if (!cv_.wait(lock, st, [this] { return !tasks_.empty(); })) return;
                job = std::move(tasks_.front());
                tasks_.pop();
            }
            job();                                 // run outside the lock (CP.22)
        }
    }
    std::mutex m_;
    std::condition_variable_any cv_;
    std::queue<std::function<void()>> tasks_;
    std::vector<std::jthread> workers_;            // last: stopped and joined first
};

int main() {
    ThreadPool pool(4);
    std::vector<std::future<int>> results;
    for (int i = 1; i <= 10; ++i)
        results.push_back(pool.submit([i] { return i * i; }));
    for (std::size_t k = 0; k < results.size(); ++k)
        std::cout << (k ? " " : "") << results[k].get();   // submission order
    std::cout << '\n';
}
```
Output: `1 4 9 16 25 36 49 64 81 100`. The tasks may *run* in any order, but the futures are read in submission order, so the output is fixed [S003][S016]. When `pool` is destroyed, each `jthread` requests stop and joins. A worker whose wait sees the stop finishes any queued jobs first, because `wait` returns `pred()`, and then returns.

## Common misconceptions
- **"`std::async` always creates a thread."** With the default policy it may defer. Use `std::launch::async` when you need concurrency [S001].
- **"A future's destructor never blocks."** The future from `std::async` waits for its task in its destructor [S016].
- **"Atomic means ordered."** Atomicity prevents torn or lost updates. Ordering of *other* data comes from the memory order you use [S002].
- **"Relaxed is fine for a ready flag."** A relaxed flag publishes nothing. Use release/acquire, or the seq_cst default [S002][S016].
- **"`std::function` can hold a `packaged_task`."** It cannot, because `std::function` needs a copyable callable. Wrap the task in a `shared_ptr` (C++20), or use C++23 `move_only_function` (preview) [S003][S011].
- **"One thread per task is simplest and cheap."** Thread creation costs more than small tasks. Use a pool and choose a sensible granularity [S003].

## Summary
- `std::async` with an explicit policy; `future::get` once, which rethrows stored exceptions; `shared_future` for several readers; `promise` and `packaged_task` as producer ends [S001][S016].
- A data race is unordered conflicting access to one memory location, and it is UB. `std::atomic` makes the accesses defined, and the default order is seq_cst [S002][S016].
- Release store plus acquire load in a loop publishes plain data. Relaxed and `volatile` do not (CP.8). Avoid hand-made lock-free code and double-checked locking (CP.100, CP.111) [S002][S013].
- A pool is fixed workers plus a thread-safe queue. `submit` wraps a `packaged_task` in a `shared_ptr` and returns its future, and the jthread workers are declared last [S003][S016].
- Watch granularity, and never let all workers block on futures of queued sub-tasks [S003].

**Further depth:** `cpp-concurrency` lessons L08–L12 cover the memory model, lock-free basics and pools with work stealing.

## Check questions

### L11-Q1
- subtopic: ST21
- type: mcq
- difficulty: 1
- question: You write `auto f = std::async(compute);` with no launch policy. What does the standard allow?
- options: A) `compute` always starts immediately on a new thread B) The implementation may run `compute` on a new thread or defer it until `get()`/`wait()` is called on `f`, on the calling thread C) `compute` always runs synchronously inside the `std::async` call D) `compute` runs on a global thread pool shared by all `async` calls
- answer: B
- grading: 1 = B: the default policy is `launch::async | launch::deferred`, so the implementation chooses, and a deferred task may never run if nobody waits [S001][S016]. A is the "async always creates a thread" misconception. C and D are not guaranteed by the standard.

### L11-Q2
- subtopic: ST21
- type: true-false
- difficulty: 1
- question: `std::future<int>::get()` may be called several times on the same future object; each call returns the same stored value.
- answer: False
- grading: 1 = False: `get()` can be called once, after which the future is no longer `valid()`. For several reads use `shared_future` [S016][S001]. 0 = True.

### L11-Q3
- subtopic: ST21
- type: exercise
- difficulty: 2
- language: cpp
- question: Compute the two partial results concurrently with `std::async` and the `std::launch::async` policy, then print their sum as `total=<n>`. `sumSquares(10)` is 1² + … + 10², and `sumTo(100)` is 1 + … + 100.
- starter:
  ```cpp
  #include <future>
  #include <iostream>

  long long sumSquares(int n) { long long s = 0; for (int i = 1; i <= n; ++i) s += 1LL * i * i; return s; }
  long long sumTo(int n) { long long s = 0; for (int i = 1; i <= n; ++i) s += i; return s; }

  int main() {
      // TODO: launch both with std::async(std::launch::async, ...), then combine with get()
      std::cout << "total=" << 0 << '\n';
  }
  ```
- expected:
  ```
  total=5435
  ```
- solution:
  ```cpp
  #include <future>
  #include <iostream>

  long long sumSquares(int n) { long long s = 0; for (int i = 1; i <= n; ++i) s += 1LL * i * i; return s; }
  long long sumTo(int n) { long long s = 0; for (int i = 1; i <= n; ++i) s += i; return s; }

  int main() {
      std::future<long long> a = std::async(std::launch::async, sumSquares, 10);
      std::future<long long> b = std::async(std::launch::async, sumTo, 100);
      std::cout << "total=" << a.get() + b.get() << '\n';   // 385 + 5050
  }
  ```
- answer: Launch both calls with `std::async(std::launch::async, fn, arg)`, keep the two futures, and print `a.get() + b.get()` (385 + 5050 = 5435) [S001][S016].
- grading: 1 = two async calls with explicit `launch::async`, results via `get()`, prints `total=5435`; 0.5 = correct output but default policy, or one call done synchronously without saying so; 0 = calls `get()` twice on one future, or discards the futures.

### L11-Q4
- subtopic: ST22
- type: mcq
- difficulty: 2
- question: Thread W writes plain data and then stores to `std::atomic<bool> ready`. Thread R loads `ready`, sees `true`, and then reads the data. Which pair of operations makes W's earlier writes visible to R (establishes synchronizes-with)?
- options: A) `ready.store(true, std::memory_order_relaxed)` in W and `ready.load(std::memory_order_acquire)` in R B) `ready.store(true, std::memory_order_release)` in W and `ready.load(std::memory_order_acquire)` in R that reads `true` C) `ready.store(true, std::memory_order_release)` in W and `ready.load(std::memory_order_relaxed)` in R D) Any two atomic operations, because atomics are always ordered
- answer: B
- grading: 1 = B: a release store read by an acquire load synchronizes-with it, and that gives happens-before for the earlier writes [S002][S016]. A and C are the "one side relaxed is enough" error: if either side is relaxed there is no ordering. D is the "atomic means ordered" misconception.

### L11-Q5
- subtopic: ST22
- type: true-false
- difficulty: 1
- question: Declaring the ready flag as `volatile bool ready;` is enough to publish data safely from one thread to another in standard C++.
- answer: False
- grading: 1 = False: `volatile` is not synchronisation (CP.8). Accesses stay non-atomic and unordered, so there is a data race [S013][S002]. Use `std::atomic<bool>` with release/acquire. 0 = True.

### L11-Q6
- subtopic: ST22
- type: explain
- difficulty: 3
- question: A colleague "optimises" Example 4 by changing both the store and the load of `ready` to `std::memory_order_relaxed`, arguing that "`ready` is atomic, so the reader can never see a half-written flag". Explain what can go wrong for the reader, and why atomicity of the flag does not prevent it.
- answer: Relaxed gives atomicity only: the flag itself is never torn, but there is no ordering between the flag and *other* memory. No synchronizes-with/happens-before relation exists, so the reader can observe `ready == true` and still see old values of `cfg.answer`/`cfg.name`. Formally the plain accesses to `cfg` are then a data race, which is UB [S002]. Atomicity and ordering are separate properties. Publication needs a release store paired with an acquire load in a loop, or the seq_cst default [S002][S016].
- grading: 1 = stale/unordered data (or data race UB) AND "atomic ≠ ordered / no synchronizes-with"; 0.5 = only one of the two; 0 = says relaxed is fine or blames tearing of the flag.

### L11-Q7
- subtopic: ST22
- type: exercise
- difficulty: 1
- language: cpp
- question: Two threads each increment `hits` 10000 times. The starter has a data race and prints an unpredictable number. Make it correct with `std::atomic` (no mutex), so that it always prints `20000`.
- starter:
  ```cpp
  #include <iostream>
  #include <thread>

  int main() {
      int hits = 0;   // racy
      {
          std::jthread a([&] { for (int i = 0; i < 10000; ++i) ++hits; });
          std::jthread b([&] { for (int i = 0; i < 10000; ++i) ++hits; });
      }
      std::cout << hits << '\n';
  }
  ```
- expected:
  ```
  20000
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>

  int main() {
      std::atomic<int> hits{0};   // every access is atomic: no data race
      {
          std::jthread a([&] { for (int i = 0; i < 10000; ++i) hits.fetch_add(1); });
          std::jthread b([&] { for (int i = 0; i < 10000; ++i) hits.fetch_add(1); });
      }
      std::cout << hits.load() << '\n';
  }
  ```
- answer: Declare `std::atomic<int> hits{0};` and increment with `++hits` or `fetch_add(1)`. Each read-modify-write is now indivisible, so no increment is lost [S016][S002]. (A `memory_order_relaxed` increment would also be correct here, because the value is read only after the joins.)
- grading: 1 = `std::atomic<int>` with atomic increments, prints `20000`; 0.5 = uses a mutex instead (correct, but not what was asked) or `volatile` plus atomic; 0 = `volatile int`, or the output is still racy.

### L11-Q8
- subtopic: ST23
- type: explain
- difficulty: 2
- question: In the pool's `submit()`, the `std::packaged_task<R()>` is created with `std::make_shared`, and the queue receives `[task] { (*task)(); }`. Why not push the `packaged_task` itself (or a lambda that owns it by value) into `std::queue<std::function<void()>>`?
- answer: `std::function` requires its target to be copy-constructible, and `packaged_task` is move-only. So are lambdas that capture it by value, so it does not compile [S003][S011]. A `shared_ptr` is copyable, so the lambda capturing it can be stored, and the task object lives until the worker has run it. Alternatives are a hand-written move-only wrapper, or C++23 `std::move_only_function` (preview) [S003][S011].
- grading: 1 = names "std::function needs copyable callables / packaged_task is move-only" AND how `shared_ptr` solves it; 0.5 = only the copyability point; 0 = "for performance" or "to share the result".

### L11-Q9
- subtopic: ST23
- type: mcq
- difficulty: 3
- question: A pool has 2 workers. A recursive task splits its range, submits the left half as a sub-task, sorts the right half itself, then calls `get()` on the sub-task's future. When two such tasks run at the same time, the program sometimes hangs forever. Why?
- options: A) `packaged_task` cannot be submitted from inside a worker thread B) Both workers block in `get()` on futures whose sub-tasks are still in the queue, so no worker is free to run them: the pool starves itself C) `std::future::get` busy-spins and uses 100 % CPU, which stops the queue D) The condition variable lost a notification because `notify_one` was used instead of `notify_all`
- answer: B
- grading: 1 = B: tasks waiting on tasks can occupy every worker. The fix is to avoid blocking inside tasks, or to let a waiting worker run queued tasks while it waits [S003]. A is false, since submitting from a worker is legal. C misdescribes `get` (it blocks). D: with a predicate wait, `notify_one` per pushed task loses nothing.

### L11-Q10
- subtopic: ST23
- type: exercise
- difficulty: 3
- language: cpp
- question: Complete `submit()` in this pool. It must wrap `f` in a `std::packaged_task`, keep the task alive in a `std::shared_ptr`, push a `void()` wrapper into the queue under the mutex, notify one worker, and return the future. Keep `main` unchanged. It prints the four results in submission order.
- starter:
  ```cpp
  #include <condition_variable>
  #include <functional>
  #include <future>
  #include <iostream>
  #include <memory>
  #include <mutex>
  #include <queue>
  #include <thread>
  #include <type_traits>
  #include <vector>

  class Pool {
  public:
      explicit Pool(unsigned n) {
          for (unsigned i = 0; i < n; ++i)
              workers_.emplace_back([this](std::stop_token st) {
                  for (;;) {
                      std::function<void()> job;
                      {
                          std::unique_lock lock(m_);
                          if (!cv_.wait(lock, st, [this] { return !q_.empty(); })) return;
                          job = std::move(q_.front());
                          q_.pop();
                      }
                      job();
                  }
              });
      }
      template <class F>
      std::future<std::invoke_result_t<F>> submit(F f) {
          using R = std::invoke_result_t<F>;
          // TODO: packaged_task in a shared_ptr, push a wrapper, notify, return the future
          (void)f;
          return std::future<R>{};
      }
  private:
      std::mutex m_;
      std::condition_variable_any cv_;
      std::queue<std::function<void()>> q_;
      std::vector<std::jthread> workers_;   // last member: joined first
  };

  int main() {
      Pool pool(2);
      std::vector<std::future<int>> fs;
      for (int i = 1; i <= 4; ++i) fs.push_back(pool.submit([i] { return i * i; }));
      for (std::size_t k = 0; k < fs.size(); ++k)
          std::cout << (k ? " " : "") << (fs[k].valid() ? fs[k].get() : -1);
      std::cout << '\n';
  }
  ```
- expected:
  ```
  1 4 9 16
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <functional>
  #include <future>
  #include <iostream>
  #include <memory>
  #include <mutex>
  #include <queue>
  #include <thread>
  #include <type_traits>
  #include <vector>

  class Pool {
  public:
      explicit Pool(unsigned n) {
          for (unsigned i = 0; i < n; ++i)
              workers_.emplace_back([this](std::stop_token st) {
                  for (;;) {
                      std::function<void()> job;
                      {
                          std::unique_lock lock(m_);
                          if (!cv_.wait(lock, st, [this] { return !q_.empty(); })) return;
                          job = std::move(q_.front());
                          q_.pop();
                      }
                      job();
                  }
              });
      }
      template <class F>
      std::future<std::invoke_result_t<F>> submit(F f) {
          using R = std::invoke_result_t<F>;
          auto task = std::make_shared<std::packaged_task<R()>>(std::move(f));
          std::future<R> fut = task->get_future();
          {
              std::scoped_lock lock(m_);
              q_.push([task] { (*task)(); });   // shared_ptr makes the wrapper copyable
          }
          cv_.notify_one();
          return fut;
      }
  private:
      std::mutex m_;
      std::condition_variable_any cv_;
      std::queue<std::function<void()>> q_;
      std::vector<std::jthread> workers_;   // last member: joined first
  };

  int main() {
      Pool pool(2);
      std::vector<std::future<int>> fs;
      for (int i = 1; i <= 4; ++i) fs.push_back(pool.submit([i] { return i * i; }));
      for (std::size_t k = 0; k < fs.size(); ++k)
          std::cout << (k ? " " : "") << (fs[k].valid() ? fs[k].get() : -1);
      std::cout << '\n';
  }
  ```
- answer: `auto task = std::make_shared<std::packaged_task<R()>>(std::move(f)); auto fut = task->get_future();` Then lock `m_`, push `[task]{ (*task)(); }`, unlock, `cv_.notify_one()`, and `return fut;`. The futures are read in submission order, so the output is fixed even though the tasks may run in any order [S003][S016].
- grading: 1 = packaged_task + shared_ptr wrapper, push under the lock, notify, return the future, prints `1 4 9 16`; 0.5 = correct output but notifies before pushing, or pushes without the lock; 0 = runs the task synchronously in `submit`, or does not compile.
