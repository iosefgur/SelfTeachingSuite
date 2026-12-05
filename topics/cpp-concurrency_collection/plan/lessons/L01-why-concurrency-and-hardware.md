---
id: L01
title: "Why concurrency: tasks, threads and the hardware underneath"
subtopics: [ST01]
minutes: 60
prerequisites: []
---
# Why concurrency: tasks, threads and the hardware underneath

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · features probed 2026-12-04 · sources read 2026-12-04 [S001, S010, S015, S017, S025]

You already know from `cpp-for-c-programmers` L14 how to start a `std::thread`, lock a `std::mutex` and use a
`std::atomic` counter. This course goes underneath and beyond that. Today is about *why* and *at what cost*:
the reasons to use concurrency, the habit of thinking in tasks, and the hardware facts (cores, caches, store
buffers, cache lines) that explain later rules.

## Objectives
By the end you can:
1. **Explain** the two reasons to use concurrency (responsiveness/structure and throughput) and why "assume your code runs multi-threaded" is the safe default.
2. **Distinguish** a task from a thread and explain why creating a thread per small job is costly.
3. **Describe** how caches, cache lines and coherence make shared writes expensive.
4. **Explain** store buffers and StoreLoad reordering, and why the compiler and CPU together force us to use language-level synchronization.
5. **Recognise** false sharing and fix it with padding/alignment to `hardware_destructive_interference_size`.

## Theory

### Why concurrency at all
There are two different reasons to run code concurrently. The first is **structure and responsiveness**: a
program that waits for the network, the disk and the user at the same time is easier to write as several
independent activities than as one loop that polls everything. The second is **throughput**: splitting
CPU-bound work across cores to finish sooner. The second reason is where the trouble starts, because the work
must share data, and sharing costs time and correctness [S017].

The Core Guidelines open the concurrency section with a defensive rule: CP.1 *assume your code will run as part
of a multi-threaded program* [S010]. A library function that keeps a hidden `static` cache, or that modifies a
global, becomes a bug the day someone calls it from two threads. Even if *your* program is single-threaded
today, write code that is safe to share or documents that it is not.

McKenney's perfbook frames the performance side bluntly: on modern machines **communication, not computation,
dominates** the cost of parallel code. Moving a cache line between cores or sockets costs far more than the
arithmetic done on it [S017]. Parallel speed-ups come from *not* sharing, not from clever sharing. (How much
speed-up is possible at all is Amdahl's law, day 14.)

▶ Check: see L01-Q1

### Think in tasks, not threads
CP.4: *think in terms of tasks, rather than threads* [S010]. A **task** is an application concept: "resize this
image", "parse this file", "sum this block". A **thread** is an implementation concept: an OS-scheduled
execution context with its own stack. You decide *what* can run concurrently (tasks); a runtime or a pool
decides *where* it runs (threads).

Threads are **not free**. Creating and destroying one costs a system call, a stack and scheduler work; CP.41
says *minimize thread creation and destruction* and recommends a fixed set of workers pulling from a queue
[S010]. Shoshany's thread-pool paper makes the same point: a new `std::thread` per task has significant
overhead, and running more threads than the hardware can execute (**oversubscription**) slows the program
down [S025]. So the default design is: a small, fixed number of threads (often near
`std::thread::hardware_concurrency()`, whose value depends on the machine [S025]) executing many tasks. We build
exactly that pool on day 10.

Some slides claim threads are "very cheap" to create; that is not the position of the open sources [S010,
S025], and this course never relies on it.

▶ Check: see L01-Q2

### Caches, cache lines and coherence
Each core reads and writes memory through its own caches. Memory moves between cache and RAM, and between
caches, in fixed-size blocks called **cache lines** [S017]. When two cores write the same line, the coherence
protocol must hand exclusive ownership of the line back and forth; each hand-over is a slow, cross-core
communication.

An **atomic** read-modify-write (for example `fetch_add`) is made indivisible by the CPU getting **exclusive
ownership of the cache line** before it proceeds, which can stall the pipeline; an ordinary store can sit in
the store buffer without waiting [S017]. The cost grows with distance: an atomic on a line the core already
owns is cheap; one whose line lives on another core, and worse another socket, costs far more [S017]. You do
not need the exact numbers (they vary per machine); you need the shape: **local is cheap, shared-and-written is
expensive, cross-socket is the most expensive**.

(Some slides describe the cost of an atomic as "a cache flush and a bus lock". That is an outdated picture; the
open source explains it as cache-line ownership [S017].)

▶ Check: see L01-Q3

### Store buffers and reordering
A core does not wait for each store to reach the cache. Stores go into a **store buffer** and drain later, and a
later *load* from a different address may complete before an earlier store becomes visible to other cores. This
is **StoreLoad reordering**, and it happens even on x86, the "strong" architecture [S015]. Preshing caught it in
a tiny experiment: thread 1 does `X = 1; r1 = Y;`, thread 2 does `Y = 1; r2 = X;`, and occasionally both `r1`
and `r2` are 0, an outcome impossible in any interleaving of the four statements [S015]. Weaker CPUs (ARM,
POWER) reorder even more, and the **compiler** reorders too [S015].

The consequence for C++ code: you cannot reason about shared memory by imagining the statements interleaved in
source order. You must use the language's synchronization (mutexes, atomics with memory orders), which tells
both the compiler and the CPU what may not move. Days 11–12 make this precise.

▶ Check: see L01-Q3

### False sharing
Two threads that write **different** variables can still fight over **one cache line** if the variables happen
to sit in it. This is **false sharing**: no data is logically shared, but the hardware ping-pongs the line
between cores [S017, S001]. Typical victims: an array of per-thread counters, or two hot members of one struct
written by different threads.

The fix is to give each hot, independently written variable its own line. C++17 provides
`std::hardware_destructive_interference_size` in `<new>`: the minimum offset between two objects to avoid
false sharing [S001]. Its value is implementation-defined (64 on this course's MSVC, typical on x86-64), so use
the constant, not a literal, when you can [S001]. cppreference's benchmark showed two threads updating atomics
on one line running several times slower than the padded version [S001]; the exact ratio depends on the
machine, which is why this course never grades timings.

```cpp
// Fragment: one counter per cache line
#include <atomic>
#include <new>
struct alignas(std::hardware_destructive_interference_size) PaddedCounter {
    std::atomic<long long> value{0};
};
```

▶ Check: see L01-Q2

## Worked examples

### Example 1: split the work, share nothing, combine at the end
Each thread sums its own block into its **own** slot of `partial`; nobody reads another thread's slot until
after `join()`. There is no shared written variable, so no lock and no atomic are needed: the joins are the
synchronization (the end of a thread synchronizes with the return of its `join()`) [S001, S017].

```cpp
#include <iostream>
#include <thread>
#include <vector>

int main() {
    const long long n = 1'000'000;
    const int workers = 4;
    std::vector<long long> partial(workers, 0);
    std::vector<std::thread> threads;

    for (int w = 0; w < workers; ++w) {
        threads.emplace_back([w, n, workers, &partial] {
            long long first = w * (n / workers) + 1;
            long long last = (w + 1) * (n / workers);
            long long sum = 0;                 // local accumulator: no sharing in the loop
            for (long long i = first; i <= last; ++i) {
                sum += i;
            }
            partial[w] = sum;                  // one write per thread, to its own element
        });
    }
    for (auto& t : threads) {
        t.join();
    }
    long long total = 0;
    for (long long p : partial) {
        total += p;
    }
    std::cout << "sum 1.." << n << " = " << total << '\n';
}
```
Output:
```text
sum 1..1000000 = 500000500000
```
Note the local `sum`: writing `partial[w] += i` inside the loop would be correct too (different elements are
not a data race), but all four elements sit in one or two cache lines, so every iteration would bounce lines
between cores: false sharing [S017, S006].

### Example 2 (Try it, timing varies by design): false sharing made visible
Two threads each increment their own atomic counter. In version A both counters are adjacent (one cache line);
in version B each has its own line. The totals are always the same; the **times** depend on your machine and
are not part of any answer. Run it a few times and compare A and B.

```cpp
#include <atomic>
#include <chrono>
#include <iostream>
#include <new>
#include <thread>

struct Adjacent {
    std::atomic<long> a{0};
    std::atomic<long> b{0};                    // very likely on the same cache line as a
};

struct Padded {
    alignas(std::hardware_destructive_interference_size) std::atomic<long> a{0};
    char gap[std::hardware_destructive_interference_size - sizeof(std::atomic<long>)];
    std::atomic<long> b{0};                    // starts one interference size after a
};

template <class Counters>
long long run(Counters& c) {
    const long iterations = 5'000'000;
    auto start = std::chrono::steady_clock::now();
    std::thread t1([&c] { for (long i = 0; i < iterations; ++i) c.a.fetch_add(1, std::memory_order_relaxed); });
    std::thread t2([&c] { for (long i = 0; i < iterations; ++i) c.b.fetch_add(1, std::memory_order_relaxed); });
    t1.join();
    t2.join();
    auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - start);
    std::cout << "  totals " << c.a.load() << " + " << c.b.load() << '\n';
    return ms.count();
}

int main() {
    Adjacent adjacent;
    Padded padded;
    std::cout << "A adjacent:\n";
    long long ta = run(adjacent);
    std::cout << "B padded:\n";
    long long tb = run(padded);
    std::cout << "time A = " << ta << " ms, time B = " << tb << " ms (machine-dependent)\n";
}
```
Typical observation: B is noticeably faster than A on a multi-core machine, while both print totals of 5000000.
(`memory_order_relaxed` is enough for pure counters; day 12 explains why.)

## Common misconceptions
- **"More threads = faster."** Beyond the hardware's parallelism, extra threads only add switching and contention (oversubscription) [S025].
- **"Threads are very cheap to create."** Creation and destruction cost real time; reuse threads through a pool (CP.41) [S010, S025].
- **"My function is never called from two threads, so it needn't be thread-safe."** CP.1: assume it will be [S010].
- **"An atomic increment is as cheap as a normal one."** It needs exclusive ownership of the cache line; under contention it is far slower [S017].
- **"x86 never reorders memory operations."** It allows StoreLoad reordering, and the compiler reorders too [S015].
- **"Different variables cannot interfere."** If they share a cache line and are written by different cores, they do (false sharing) [S017, S001].

## Summary
- Concurrency buys structure/responsiveness or throughput; the cost is communication, which dominates parallel performance [S017].
- Think in tasks (what may run concurrently) and let a fixed set of threads run them; creating threads per small job is costly [S010, S025].
- Shared written cache lines are expensive: atomics need exclusive line ownership, worse across cores and sockets [S017].
- Store buffers and compilers reorder, even on x86 (StoreLoad), so correctness must come from C++ synchronization, not from imagined interleavings [S015].
- False sharing: independent hot variables on one cache line; separate them with `hardware_destructive_interference_size` [S001, S017].

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: According to McKenney's perfbook, what usually dominates the cost of a parallel program on a modern multi-core machine?
- options: A) The arithmetic each thread performs B) Communication: moving cache lines and synchronizing between cores C) The time needed to compile the threading library D) The size of each thread's stack
- answer: B
- grading: 1 = B: communication, not computation, dominates [S017]. A is the intuition the source corrects; C and D are irrelevant to run-time cost.

### L01-Q2
- subtopic: ST01
- type: explain
- difficulty: 2
- question: A log processor creates a new `std::thread` for each incoming line (about 20,000 lines per second, each needing 5 µs of work) and detaches it. Using the ideas of CP.4 and CP.41, explain what is wrong with this design and describe a better structure in two or three sentences.
- answer: Each line is a tiny **task**, but the design maps every task to a new **thread**; thread creation/destruction costs far more than 5 µs of work and thousands of concurrent threads oversubscribe the cores [S010 CP.41, S025]. Think in tasks (CP.4) [S010]: keep a fixed number of worker threads (about the hardware concurrency) that take lines from a synchronized queue (a pool), and join them at shutdown instead of detaching [S010, S025].
- grading: 1 = names creation cost and/or oversubscription AND proposes a fixed pool of workers with a queue; 0.5 = only one of the two; 0 = suggests "more threads" or keeps one thread per line.

### L01-Q3
- subtopic: ST01
- type: true-false
- difficulty: 2
- question: On x86, a store followed by a load of a *different* variable is always seen by other cores in program order, so the outcome `r1 == 0 && r2 == 0` in the test `T1: X = 1; r1 = Y;` / `T2: Y = 1; r2 = X;` (X and Y start at 0, plain stores and loads) can never be observed.
- answer: False
- grading: 1 = False: x86 allows StoreLoad reordering (the store waits in the store buffer while the later load completes), and Preshing observed `r1 == 0 && r2 == 0` in exactly this experiment [S015]. (In C++ the plain-variable version is also a data race; day 11.) 0.5 = False without the reason. 0 = True.
