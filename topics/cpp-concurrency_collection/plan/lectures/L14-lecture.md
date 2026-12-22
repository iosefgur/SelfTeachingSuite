---
id: L14
title: "Parallel algorithms, performance and scalability, testing concurrent code, and coroutines vs threads"
minutes: 18
sources: [S001, S008, S009, S010, S013, S014, S017, S025, S026]
---
## Using concurrency well

Welcome to day fourteen. After three days deep inside the memory model, today is about using concurrency well. There are four short topics. First, letting the standard library parallelize for you with execution policies. Second, predicting how much faster that can possibly get, with Amdahl's law, and what limits scaling in practice. Third, finding concurrency bugs when your compiler, like ours, has no race detector. And fourth, where coroutines fit compared with threads. Tomorrow, the last day, ties everything together.

## Execution policies

The C++17 parallel algorithms are the ordinary standard algorithms, such as `for_each`, `sort` or `reduce`, with one extra first argument: an execution policy from the header `<execution>` [S008]. There are four policies, and the key to each is what it allows the library to do and what it therefore forbids in your callback.

The `seq` policy runs everything on the calling thread. Your callbacks must not race, as always.

The `par` policy allows the library to run element functions on several threads. Your callbacks must not race, but they may take locks [S008].

The `par_unseq` policy allows threads and vectorization, and it allows the library to interleave several calls on one thread and to migrate a call between threads. That is why your callback must not lock a mutex, must not allocate or free memory, and must not use atomics that are not lock-free or any other synchronization. The standard calls such operations vectorization-unsafe [S008].

And the `unseq` policy, added in C++20, vectorizes on the calling thread only, with the same restrictions as `par_unseq` [S008].

Three facts about policies surprise people. First, a policy permits parallelism; it does not require it. Any policy may fall back to sequential execution, and MSVC in fact parallelizes only some algorithms, while the others accept the policy and run serially [S008][S013]. Second, no execution order is guaranteed, and you must still avoid data races. A `for_each` with `par` whose callback pushes elements into one shared vector is a data race [S008]. Third, if an element function exits with an exception, `std::terminate` is called. The exception does not reach your `catch` block, as it would from an ordinary `for_each` without a policy [S008][S013].

## reduce and transform_reduce

The classic `std::accumulate` folds strictly from left to right. `std::reduce`, from C++17, may group and reorder the elements, and that freedom is what lets it run in parallel. `std::transform_reduce` first maps each element, or each pair of elements from two ranges, and then reduces the results out of order [S008].

Because the order is unspecified, the result is well defined only when the operation is associative and commutative. Integer addition and multiplication qualify, and so do minimum and maximum. Subtraction does not. Floating-point addition does not either, because rounding depends on how terms are grouped, so the result may differ from `accumulate` and between runs. That last conclusion is our inference from the "out of order" rule in the source [S008]. This is why the course grades parallel results only for integer addition.

The lesson's first example shows both algorithms. It fills a vector of one million `long long` values with one to one million. It calls `reduce` with the `par` policy and an initial value of zero written as a `long long`, and gets the sum of the whole range. Then it calls `transform_reduce` with `par` on the first thousand elements, mapping each to its square and combining with plus. Finally it checks that the parallel sum equals the result of `accumulate`, and prints true. Run it to see the numbers.

Two details deserve attention. The initial value matters: `reduce` uses the type of that initial value for its accumulator, so a plain `int` zero would overflow. And the program never prints how many threads were used. On the probe machine `for_each` with `par` used two threads, but that is a fact about one machine and is never graded. Only the integer result is fixed.

## Amdahl's law

How much faster can parallel code become? Amdahl's law gives the ceiling [S026]. Let p be the fraction of the run time that can be parallelized, and let that part run s times faster, where s is the number of cores. The serial part still takes its time, one minus p. The parallel part now takes p divided by s. So the overall speedup is one divided by the sum of one minus p and p over s. And as the number of cores grows without limit, p over s goes to zero, so the speedup approaches one divided by one minus p [S026].

One number to remember. With p equal to point eight on four cores, the speedup is one divided by point two plus point two, which is two and a half, not four. The serial fifth of the run time is the problem, and with p equal to point eight no number of cores gives more than a fivefold speedup [S026].

The lesson's second example prints a small table of this formula for several values of p and several core counts. Look at the pattern in the table when you run it: the speedup creeps toward its limit slowly, and the more serial the program, the sooner the extra cores stop helping.

McKenney applies the same law to locks. Time spent in the most restrictive critical section is serial time. So a program will not scale to ten CPUs unless it spends much less than a tenth of its time inside that section [S017].

## What limits scaling in practice

The lesson names three practical limits.

The first is contention. Every lock acquisition and every atomic read-modify-write needs exclusive ownership of a cache line. The line moves between cores, and communication, not computation, dominates. A compare-and-swap on a line held by a core on another socket costs far more than a local one [S017]. The remedies are: keep critical sections short, which is CP.43; partition the data so that different threads use different locks, which McKenney calls data locking, for example one lock per hash bucket [S017]; and accumulate per thread, combining once at the end.

The lesson's third example shows that last remedy. Instead of four threads each incrementing one shared counter two hundred fifty thousand times, each thread counts the multiples of three in its quarter of the numbers below one million into a local variable, with no sharing inside the loop, and then adds its local count to an atomic total with a single relaxed `fetch_add`. One read-modify-write per thread instead of a quarter of a million. The example wraps this in a tiny stress harness, which we will meet again in a moment.

The second limit is false sharing, from day one: different variables, updated by different cores, that happen to sit in the same cache line. The cure is to align or pad hot per-thread data so it lives in separate lines [S017].

The third limit is the number of threads. Creating a thread is not free, as CP.41 reminds us, and running more CPU-bound threads than there are hardware threads only adds context switches. That is called oversubscription. Use a fixed pool sized near `hardware_concurrency` [S010][S025]. And remember that `hardware_concurrency` may return zero when the value is unknown, and that it is machine-specific, so it never belongs in expected output [S001].

## Testing concurrent code

Now the question every concurrent programmer faces: how do I find bugs that show up once in a thousand runs?

The best tool is ThreadSanitizer, or TSan. It instruments the program and, at run time, reports data races, showing both accesses with their stacks, as well as lock-order inversions and leaked threads. It finds races only on paths that actually ran. It costs a large amount of CPU time and memory, so it is a testing tool, not something for production. It ships with Clang and GCC on Linux, macOS and BSD. And MSVC has no ThreadSanitizer [S014][S013][S010]. Our sources disagree on the exact overhead figures, so don't memorize them. To use it on Clang, you compile and link with the option `-fsanitize=thread`, ideally with optimization level one or higher for speed and with debug information so that the report shows file names and line numbers [S014]. A report then shows the two conflicting accesses, with their size, address and thread, the stack traces of both, and where each of the two threads was created [S014]. Lock-order inversion detection, the tool's way of finding potential deadlocks like those of day four, is switched on by default [S014].

What MSVC does have is AddressSanitizer, turned on with the option `/fsanitize=address` on x86 and x64. It finds memory errors: use-after-free, buffer overflows, double free [S013]. In concurrent code that catches, for example, a lock-free pop that deleted a node too early, as in yesterday's lesson, or a coroutine reference parameter that dangles, as we will see shortly [S009]. But AddressSanitizer does not detect data races.

Beside the run-time tools there are static checks: Clang's thread-safety annotations, and rules such as CP.9, validate with tools, and CP.44, name your locks [S010].

And then there are stress tests. You run the code many times, with more threads, larger workloads and added delays, to make rare interleavings less rare, and you check invariants such as totals or assertions after joining [S017]. McKenney's advice for hunting such bugs adds two more ideas: isolate the subsystem you suspect, and count near misses, events that almost triggered the bug, not only the failures themselves [S017]. The same section gives a sobering number: a bug that fails in only one percent of runs needs four hundred and fifty-eight clean runs for ninety-nine percent confidence [S017]. A passing stress test gives only probabilistic confidence. McKenney gives the arithmetic. If a bug makes a run fail with probability f, the number of clean runs you need for confidence c is the logarithm of one minus c, divided by the logarithm of one minus f. For example, a bug that fails two percent of the time, with a target of ninety percent confidence, needs about one hundred and fourteen clean runs [S017]. The lesson's second example also prints the other side, the chance of seeing a bug at all in a small number of runs; work it out yourself with the same idea. And one more warning: logging and tracing change the timing, and can hide the very bug you are looking for [S017].

Back to the per-thread counting example. Its main function runs the whole four-thread computation twenty times and counts how often the total equals three hundred thirty-three thousand three hundred thirty-four, the count of multiples of three below one million. For this correct program it always prints twenty out of twenty runs passed. For a racy program, the same harness would print a smaller number on some runs, and twenty out of twenty still would not prove it correct.

## Coroutines and threads

The last topic is coroutines. A C++20 coroutine is any function that contains `co_await`, `co_yield` or `co_return`. It is stackless: when it suspends, it returns to its caller, and its state lives in a coroutine frame allocated on the heap. A coroutine handle resumes it later [S009].

A coroutine is not a thread. It runs on whichever thread resumes it, and that may be a different thread from the one that started it. For example, an awaiter's `await_suspend` function can hand the coroutine handle to a `jthread`, which then resumes it [S009]. Handing the handle to another thread is a publication like any other, and it needs release and acquire synchronization [S009].

The Core Guidelines name three coroutine hazards [S010][S009].

CP.51: do not use capturing lambdas that are coroutines. The captures live in the lambda object, and that object may be gone after the first suspension.

CP.52: do not hold locks or other synchronization across a suspension point. The coroutine may resume on another thread, which must not unlock a mutex it does not own, and a suspended coroutine that holds a lock blocks everybody else.

CP.53: do not pass parameters to coroutines by reference. The referenced object may be destroyed before the coroutine resumes.

The lesson illustrates the last two with a bad and a good version of one coroutine. The bad one takes a mutex and a name string by constant reference, takes a lock guard at the top, and then awaits a network read while still holding the lock. That breaks both CP.52 and CP.53. The good one takes the name by value, so it is copied into the coroutine frame, awaits the network read without any lock, and only then takes a lock guard around the short update of shared data.

Finally, C++20 has no standard task type. `std::generator` arrives in C++23, and a task type in `std::execution` in C++26 [S009].

## Common misconceptions

The lesson lists eight misconceptions, and together they make a good review of the day.

"`par` makes it run on all cores." It only permits parallelism, and the library may run serially [S008][S013].

"An exception in a `par` callback reaches my `catch`." It calls `std::terminate` [S008].

"`par_unseq` is just a faster `par`." It forbids locks and memory allocation inside the callback [S008].

"`reduce` equals `accumulate` for every operation." Only for operations that are associative and commutative [S008].

"Twice the cores, twice the speed." Speedup is bounded by the serial fraction; with three quarters of the work parallel you never exceed four times [S026].

"Many clean stress runs prove the fix." They give only probabilistic confidence, and ThreadSanitizer, too, sees only the paths that actually ran [S017][S014].

"AddressSanitizer finds data races." It finds memory errors; race detection is ThreadSanitizer's job, and MSVC does not have it [S013].

"A coroutine is a lightweight thread." It is a suspendable function that runs on whatever thread resumes it [S009].

Notice how many of these share one root: a concurrency feature gives the implementation permission to do something, not an obligation. A policy permits parallel execution, a stress test permits a bug to show itself, and a coroutine permits resumption on another thread. Good concurrent code is written so that it is correct under every outcome that was permitted.

## Recap

Execution policies permit parallelism but do not require it: `par` allows locks in callbacks, `par_unseq` and `unseq` forbid them, and an exception in a callback calls `std::terminate` [S008]. `reduce` and `transform_reduce` reorder the work, so use associative, commutative operations and an initial value of a wide enough type [S008]. Amdahl's law limits speedup to one over one minus p, and critical sections count as serial time [S026][S017]. Test with ThreadSanitizer where it exists, AddressSanitizer on MSVC, invariants and stress loops, remembering that forty-four clean runs are needed to catch a ten percent bug with ninety-nine percent confidence [S014][S013][S017]. Coroutines are stackless suspendable functions, not threads, and CP.51 to CP.53 forbid capturing coroutine lambdas, locks across suspension and reference parameters [S010][S009].
