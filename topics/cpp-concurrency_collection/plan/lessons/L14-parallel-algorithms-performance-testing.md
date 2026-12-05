---
id: L14
title: "Parallel algorithms, performance and scalability, testing concurrent code, and coroutines vs threads"
subtopics: [ST21, ST22, ST23, ST24]
minutes: 60
prerequisites: [L13]
---
# Parallel algorithms, performance and scalability, testing concurrent code, and coroutines vs threads

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · probed: `<execution>` policies `seq`, `par`, `par_unseq`, `unseq` compile; `for_each(par)` used 2 threads on the probe machine (never graded) · MSVC has no ThreadSanitizer [S013] · sources read 2026-12-04 [S001, S008, S009, S010, S012, S013, S014, S017, S025, S026]

Four short topics today, all about using concurrency **well**: letting the library parallelize for you, predicting
how much faster that can be, finding concurrency bugs when your compiler has no race detector, and where
coroutines fit. Tomorrow ties everything together.

## Objectives
By the end you can:
1. **Choose** an execution policy (`seq`, `par`, `par_unseq`, `unseq`) and say which callbacks each one forbids.
2. **Use** `std::reduce` and `std::transform_reduce` correctly, including why the operation must be associative and commutative.
3. **Calculate** the Amdahl speedup limit and relate it to critical sections, contention, false sharing and thread counts.
4. **Plan** a test strategy for concurrent code on MSVC: what TSan would find, what ASan finds, and how many stress runs give a stated confidence.
5. **Explain** how coroutines differ from threads and the three CP.coro rules.

## Theory

### Execution policies
The C++17 parallel algorithms are the ordinary algorithms with an extra first argument, an execution policy from
`<execution>` [S008]:

| Policy | May the library… | Callbacks must not… |
|---|---|---|
| `std::execution::seq` | run on the calling thread only | race (as always) |
| `std::execution::par` | run element functions on several threads | race; locks are allowed |
| `std::execution::par_unseq` | use threads **and** vectorize, interleave calls on one thread, migrate between threads | lock a mutex, allocate or free memory, use non-lock-free atomics or any other synchronization ("vectorization-unsafe") |
| `std::execution::unseq` (C++20) | vectorize on the calling thread | same as `par_unseq` |

Three facts that surprise people [S008]:
- A policy **permits** parallelism; it does not require it. Any policy may fall back to sequential execution, and
  MSVC parallelizes only some algorithms (the others accept the policy and run serially) [S008, S013 fn. G].
- No execution order is guaranteed, and the programmer must still avoid data races: `for_each(par, …)` that does
  `v.push_back(x)` on a shared vector is a race.
- If an element function exits with an exception, `std::terminate` is called: the exception does **not**
  propagate to the caller as it would from `std::for_each` without a policy [S008, S013].

▶ Check: see L14-Q1, L14-Q2

### reduce and transform_reduce
`std::accumulate` folds strictly left to right. `std::reduce` (C++17) may group and reorder the elements, which is
what lets it run in parallel; `std::transform_reduce` maps each element (or pair of elements) and then reduces out
of order [S008]. The result is therefore only well defined when the operation is **associative and commutative**:
`+` and `*` on integers, `min`, `max`. With `-`, or with floating-point `+` (rounding depends on grouping), the
result may differ from `accumulate` and between runs [S008, our inference from "out of order"]. This course grades
parallel results only for integer `+`.

▶ Check: see L14-Q3

### Amdahl's law
If a fraction *p* of the run time can be parallelized and that part runs *s* times faster (s = number of cores),
the overall speedup is [S026]

  S = 1 / ((1 − p) + p / s),   and as s → ∞,  S → 1 / (1 − p).

- p = 0.9 on 8 cores: 1 / (0.1 + 0.1125) = **4.7x**, not 8x.
- p = 0.95 on any number of cores: at most **20x** [S026].
- S017 applies the same law to locks: time spent in the most restrictive critical section is serial time, so a
  program will not scale to 10 CPUs unless it spends much less than a tenth of its time in that section [S017 6.2].

### What limits scaling in practice
- **Contention.** Every lock acquisition and every atomic RMW needs exclusive ownership of a cache line; the line
  moves between cores, and communication, not computation, dominates (an off-socket CAS costs far more than a
  local one) [S017 3.1.3, 3.2.2]. Remedies: keep critical sections short (CP.43), partition data so different
  threads use different locks ("data locking", e.g. a lock per hash bucket) [S017 6.3], and accumulate per thread,
  combining once at the end (Example 3).
- **False sharing** (Day 1): different variables updated by different cores in the same cache line; align or pad
  hot per-thread data apart [S017 3.2.3].
- **Thread count.** Thread creation is not free (CP.41) and more CPU-bound threads than hardware threads only add
  context switches (oversubscription); use a fixed pool sized near `hardware_concurrency()` [S010, S025]. That value
  may be 0 when unknown, and it is machine-specific, never part of expected output [S001].

▶ Check: see L14-Q4

### Testing concurrent code
- **ThreadSanitizer** (TSan) instruments the program and reports data races (both accesses, with stacks), lock-order
  inversions and leaked threads at run time. It finds races only on paths that actually ran, costs a large CPU and
  memory overhead, and is not for production. It ships with Clang and GCC on Linux, macOS and BSD; **MSVC has no
  ThreadSanitizer** [S014, S013, S010 CP.9]. (The exact overhead figures differ between sources; don't memorize them.)
- **AddressSanitizer** is available on MSVC (`/fsanitize=address`, x86/x64) and finds memory errors:
  use-after-free, overflows, double free [S013]. In concurrent code that catches, e.g., a lock-free `pop` that
  deleted a node too early, or a coroutine reference parameter that dangles [S009]. It does not detect data races.
- **Static checks and rules**: Clang thread-safety annotations; CP rules such as "name your locks" [S010 CP.9, CP.44].
- **Stress tests**: run the code many times, with more threads, larger workloads and added delays, to make rare
  interleavings less rare; check invariants (totals, `assert`) after joining [S017 11.6]. A passing stress test
  gives only **probabilistic** confidence. If a bug makes a run fail with probability *f*, the number of clean runs
  needed for confidence *c* is n = log(1 − c) / log(1 − f): a 10 % failure needs **44** clean runs for 99 %
  confidence [S017 11.6]. Logging and tracing can change the timing and hide the bug [S017 11.6].

▶ Check: see L14-Q5, L14-Q6

### Coroutines and threads
A C++20 coroutine is a function that contains `co_await`, `co_yield` or `co_return`. It is **stackless**: when it
suspends it returns to its caller, and its state lives in a heap-allocated coroutine frame; a `coroutine_handle`
resumes it later [S009]. A coroutine is not a thread: it runs on whichever thread resumes it, and that may be a
different thread from the one that started it, e.g. an awaiter whose `await_suspend` hands the handle to a
`jthread` [S009]. Handing the handle to another thread needs release/acquire synchronization like any other
publication [S009].

The Core Guidelines name three coroutine hazards [S010 CP.51–53, S009]:
- **CP.51** Do not use capturing lambdas that are coroutines: the captures live in the lambda object, which may be
  gone after the first suspension.
- **CP.52** Do not hold locks (or other synchronization) across a suspension point: the coroutine may resume on
  another thread, which must not unlock a mutex it does not own, and a suspended lock holder blocks everybody.
- **CP.53** Do not pass parameters to coroutines by reference: the referenced object may be destroyed before the
  coroutine resumes.

```cpp
// Fragment (C++20; illustrates CP.52 and CP.53, not compiled)
task<void> bad(std::mutex& m, const std::string& name) {   // CP.53: reference may dangle
    std::lock_guard lock(m);                                // CP.52: lock held across co_await
    co_await network_read(name);
}
task<void> good(std::mutex& m, std::string name) {         // by value: copied into the frame
    auto data = co_await network_read(name);
    std::lock_guard lock(m);                                // lock only around the shared update
    update_shared(data);
}
```

C++20 has no standard task type; `std::generator` arrives in C++23 and `std::execution::task` in C++26 [S009].

▶ Check: see L14-Q7

## Worked examples

### Example 1: reduce and transform_reduce with `par`
```cpp
#include <execution>
#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::vector<long long> v(1'000'000);
    std::iota(v.begin(), v.end(), 1LL);                     // 1 .. 1,000,000

    long long sum = std::reduce(std::execution::par, v.begin(), v.end(), 0LL);
    long long squares = std::transform_reduce(
        std::execution::par, v.begin(), v.begin() + 1000, 0LL,
        std::plus<>{}, [](long long x) { return x * x; });   // 1^2 + ... + 1000^2

    std::cout << "sum = " << sum << '\n';
    std::cout << "sum of squares (1..1000) = " << squares << '\n';
    std::cout << "same as accumulate: " << std::boolalpha
              << (sum == std::accumulate(v.begin(), v.end(), 0LL)) << '\n';
}
```

Output:
```
sum = 500000500000
sum of squares (1..1000) = 333833500
same as accumulate: true
```

Note the `0LL` initial value: `reduce` uses the type of `init` for the accumulator, and `0` would overflow `int`.
Whether this machine used 1 or 8 threads is never printed; only the integer `+` result is fixed.

### Example 2: Amdahl's law and the stress-test formula
```cpp
#include <cmath>
#include <cstdio>

double amdahl(double p, double s) { return 1.0 / ((1.0 - p) + p / s); }

int main() {
    const double ps[] = {0.5, 0.9, 0.95};
    const double cores[] = {2.0, 4.0, 8.0, 16.0};
    std::printf("p      2      4      8     16    limit\n");
    for (double p : ps) {
        std::printf("%.2f", p);
        for (double s : cores) std::printf(" %6.2f", amdahl(p, s));
        std::printf(" %6.1f\n", 1.0 / (1.0 - p));
    }
    // S017 11.6: runs needed so that a bug failing with probability f is seen with confidence c
    double f = 0.10, c = 0.99;
    std::printf("runs for f=10%%, c=99%%: %.0f\n", std::ceil(std::log(1 - c) / std::log(1 - f)));
    std::printf("chance to see a 10%% bug in 5 runs: %.0f%%\n", 100 * (1 - std::pow(1 - f, 5)));
}
```

Output:
```
p      2      4      8     16    limit
0.50   1.33   1.60   1.78   1.88    2.0
0.90   1.82   3.08   4.71   6.40   10.0
0.95   1.90   3.48   5.93   9.14   20.0
runs for f=10%, c=99%: 44
chance to see a 10% bug in 5 runs: 41%
```

### Example 3: less contention with per-thread accumulation, checked by a stress loop
Instead of four threads incrementing one shared counter 250,000 times each (every increment fights for one cache
line), each thread counts locally and adds once. The outer loop is a tiny stress harness: it repeats the whole test
and checks the invariant every time.

```cpp
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

long long run_once() {
    std::atomic<long long> total{0};
    {
        std::vector<std::jthread> ts;
        for (int t = 0; t < 4; ++t) {
            ts.emplace_back([&total, t] {
                long long local = 0;                       // no sharing inside the loop
                for (int i = t * 250'000; i < (t + 1) * 250'000; ++i)
                    if (i % 3 == 0) ++local;
                total.fetch_add(local, std::memory_order_relaxed);   // one RMW per thread
            });
        }
    }
    return total.load();
}

int main() {
    const int runs = 20;
    int passed = 0;
    for (int r = 0; r < runs; ++r)
        if (run_once() == 333'334) ++passed;               // invariant: multiples of 3 below 1,000,000
    std::cout << passed << '/' << runs << " runs passed\n";
}
```

Output:
```
20/20 runs passed
```

For a **correct** program the harness always prints 20/20. For a racy one it prints some smaller number on some
runs, and 20/20 would still not prove it correct (see the formula above).

## Common misconceptions
- "`par` makes it run on all cores." It permits parallelism; the library may run serially [S008, S013].
- "An exception in a `par` callback reaches my `catch`." It calls `std::terminate` [S008].
- "`par_unseq` is just a faster `par`." It forbids locks and allocation in the callback [S008].
- "`reduce` equals `accumulate` for every operation." Only for associative and commutative operations.
- "Twice the cores, twice the speed." Bounded by the serial fraction: p = 0.95 never exceeds 20x [S026].
- "Many clean stress runs prove the fix." Only probabilistically; TSan, too, sees only executed paths [S017, S014].
- "ASan finds data races." It finds memory errors; race detection is TSan, which MSVC lacks [S013].
- "A coroutine is a lightweight thread." It is a suspendable function that runs on whatever thread resumes it [S009].

## Summary
- Policies permit parallelism: `par` allows locks, `par_unseq`/`unseq` forbid them; exceptions call `terminate`.
- `reduce`/`transform_reduce` reorder: use associative, commutative operations with a wide enough `init`.
- Amdahl: S = 1/((1−p) + p/s), limit 1/(1−p); critical sections are serial time.
- Test with TSan where available, ASan on MSVC, invariants and stress loops; 44 clean runs for a 10 % bug at 99 %.
- Coroutines are stackless suspendable functions; follow CP.51–53 (no capturing coroutine lambdas, no locks across `co_await`, no reference parameters).

## Check questions

### L14-Q1
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: Which callback is allowed under `std::execution::par` but **not** under `std::execution::par_unseq`?
- options: A) A lambda that reads its element and writes the result into the same element B) A lambda that locks a `std::mutex` around an update of a shared counter C) A lambda that computes `x * x` D) A lambda that increments a lock-free `std::atomic<int>`
- answer: B
- grading: 1 = B: acquiring a mutex is vectorization-unsafe, forbidden under `par_unseq`/`unseq`, allowed under `par` [S008]. A, C and D are allowed under both. 0 = any other option.

### L14-Q2
- subtopic: ST21
- type: true-false
- difficulty: 1
- question: If the function passed to `std::for_each(std::execution::par, …)` throws an exception, the exception propagates out of `for_each` and can be caught by the caller.
- answer: False
- grading: 1 = False: with a standard execution policy an element function that exits by exception causes `std::terminate` [S008, S013]. 0 = True.

### L14-Q3
- subtopic: ST21
- type: exercise
- difficulty: 2
- language: cpp
- question: `v` holds 1 … 100,000. With **one** call to `std::transform_reduce` using `std::execution::par`, compute the sum of all elements divisible by 7 (map each element to itself or 0, reduce with `+`). Print it.
- starter:
  ```cpp
  #include <execution>
  #include <iostream>
  #include <numeric>
  #include <vector>

  int main() {
      std::vector<long long> v(100'000);
      std::iota(v.begin(), v.end(), 1LL);
      long long sum7 = 0;
      // TODO: one std::transform_reduce(std::execution::par, ...)
      std::cout << "sum of multiples of 7: " << sum7 << '\n';
  }
  ```
- expected:
  ```
  sum of multiples of 7: 714264285
  ```
- solution:
  ```cpp
  #include <execution>
  #include <iostream>
  #include <numeric>
  #include <vector>

  int main() {
      std::vector<long long> v(100'000);
      std::iota(v.begin(), v.end(), 1LL);
      long long sum7 = std::transform_reduce(
          std::execution::par, v.begin(), v.end(), 0LL, std::plus<>{},
          [](long long x) { return x % 7 == 0 ? x : 0LL; });
      std::cout << "sum of multiples of 7: " << sum7 << '\n';
  }
  ```
- answer: `std::transform_reduce(std::execution::par, v.begin(), v.end(), 0LL, std::plus<>{}, [](long long x) { return x % 7 == 0 ? x : 0LL; })`. Integer `+` is associative and commutative, so the parallel result is fixed: 7 × (1 + … + 14,285) = 714,264,285 [S008].
- grading: 1 = one `transform_reduce(par, …, 0LL, plus, map)` call, output matches [S008]; 0.5 = output matches but uses `for_each(par)` with an atomic or a sequential loop; 0 = `for_each(par)` adding to a plain shared variable (data race), `int` overflow, or wrong output.

### L14-Q4
- subtopic: ST22
- type: short
- difficulty: 2
- question: 90 % of a program's run time parallelizes perfectly; the rest is serial. By Amdahl's law, what is the speedup on 8 cores? Give one decimal.
- answer: 1 / (0.1 + 0.9/8) = 1 / 0.2125 ≈ 4.7 [S026]
- accept: 4.7 | 4.7x | ~4.7 | 4.71 | 4.7 times
- grading: 1 = 4.7; 0 = 8, 7.2, 10.

### L14-Q5
- subtopic: ST23
- type: short
- difficulty: 2
- question: A race makes a test fail in about 10 % of runs. How many consecutive clean runs do you need after your fix to be 99 % confident that the fix worked (S017's formula n = log(1 − c) / log(1 − f), rounded up)?
- answer: 44 [S017 11.6]
- accept: 44 | 44 runs
- grading: 1 = 44; 0 = 10, 99, 100, 43.

### L14-Q6
- subtopic: ST23
- type: mcq
- difficulty: 1
- question: You develop with MSVC on Windows. Which statement about sanitizers is correct?
- options: A) `/fsanitize=thread` finds data races, like Clang's TSan B) MSVC offers AddressSanitizer (`/fsanitize=address`), which finds memory errors such as use-after-free but not data races; TSan needs Clang or GCC on a supported platform C) AddressSanitizer reports data races if the program runs with many threads D) TSan proves a program race-free once a test run reports nothing
- answer: B
- grading: 1 = B [S013, S014]. A: MSVC has no ThreadSanitizer; C: ASan does not detect races; D: TSan reports races only on executed paths. 0 = any other option.

### L14-Q7
- subtopic: ST24
- type: true-false
- difficulty: 2
- question: Holding a `std::lock_guard<std::mutex>` across a `co_await` is safe, because the lock lives in the coroutine frame and is released when the coroutine finishes.
- answer: False
- grading: 1 = False: CP.52 forbids holding locks across suspension points: while suspended the coroutine blocks every other user of the mutex, and it may resume on another thread, which must not unlock a mutex it does not own [S010, S009]. 0 = True.
