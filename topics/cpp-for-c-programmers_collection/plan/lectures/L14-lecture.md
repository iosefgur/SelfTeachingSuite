---
id: L14
title: "Concurrency basics: from pthreads to std::thread"
minutes: 17
sources: [S001, S006, S007, S008, S015, S024, S025, S026]
---
## From pthreads to the standard library

Welcome to lesson fourteen, on concurrency. If you have written threaded C code, you have probably used POSIX threads: `pthread_create`, mutexes, condition variables, and a lot of casting through `void` pointers. C++ has had its own portable thread library since C++11, and C++20 improved it further. The good news is that almost everything you know still applies. The ideas are the same; the packaging is safer, mostly because of RAII.

We will go through six parts. First, a mapping from pthreads to the standard library. Second, joining, detaching and the C++20 `jthread`. Third, mutexes with RAII lock objects. Fourth, condition variables. Fifth, atomics, `volatile` and data races. And sixth, ThreadSanitizer, the tool that finds races for you.

## The mapping

In C you write `pthread_create` with a pointer to a thread handle, an attribute pointer, a function that takes and returns a `void` pointer, and an argument that you cast through `void` pointer. C++ offers a portable and type-safe library for the same jobs [S015]. On POSIX-style platforms it is often a thin layer over pthreads. GCC's standard library, libstdc++, implements `std::thread`, `std::mutex` and `std::condition_variable` on top of pthreads, so pthread restrictions on that platform still apply [S026]. Microsoft's library on Windows, by contrast, does not use pthreads [S026].

Here is the mapping in spoken form; it comes from putting together cppreference and the ESP-IDF pthread documentation [S024, S015, S026]. `pthread_create` becomes constructing a `std::thread`, or a `std::jthread`, with a callable and its arguments. `pthread_join` becomes the member function `join`; if you need a result back, you use `std::future` and `std::async`, or shared state. `pthread_detach` becomes `detach`, which is discouraged. A pthread mutex with lock and unlock calls becomes a `std::mutex` together with a `lock_guard` or a `scoped_lock`. Waiting on a pthread condition inside a while loop becomes calling `wait` on a condition variable with a predicate. Signal and broadcast become `notify_one` and `notify_all`. `pthread_once` becomes `std::call_once` with a `std::once_flag`. A pthread read-write lock becomes a `std::shared_mutex` with `std::shared_lock`. Thread-specific keys become the `thread_local` keyword. And `pthread_cancel` has no direct equivalent: the closest thing is cooperative cancellation with a stop token and a `jthread`.

Two differences matter immediately. A `std::thread` starts running as soon as it is constructed; there is no `start` function [S024]. And it accepts any callable with typed arguments, so there are no `void` pointer casts. What it does not offer is thread attributes. There is no way to set the stack size, the priority or the core affinity through the standard interface. For those you need `native_handle` or the platform's own APIs [S024, S026].

The first worked example is the classic shared counter. In C it would use `pthread_create`, a mutex lock and unlock pair, and `pthread_join`. In C++, `main` declares an int counter set to zero and a `std::mutex`. A lambda called `work` captures both by reference, and loops a hundred thousand times; in each iteration it creates a `lock_guard` on the mutex and increments the counter. The guard unlocks at the end of each iteration. Two threads are created from the same lambda, and they start running immediately. Both are joined, and only then does the program print "counter = 200000". Every increment was protected, so the result is exact [S024, S001].

## Joining, detaching and jthread

In C, if you forget to join a thread that is not detached, its resources leak, quietly. C++ is much louder. The `std::thread` object owns the thread, and destroying a `std::thread` that is still joinable calls `std::terminate`. The program dies [S024, S015]. That means every `std::thread` must be joined, or detached, on every path out of the scope, including the path where an exception is thrown halfway through.

The Core Guidelines say: prefer joining threads, which is rule CP.25, and don't detach, which is rule CP.26. The reason is that a detached thread may outlive the objects it is using [S001].

C++20's `std::jthread` fixes the forgetting problem with RAII. Its destructor requests a stop and then joins [S015, S006]. It also supports cooperative cancellation. If the thread's function takes a `std::stop_token` as its first parameter, the owner can call `request_stop`, and the thread checks `stop_requested` at points where it is safe to stop [S015]. There is no forced cancellation like `pthread_cancel` [S026, S024].

The lesson's fragment shows this. A function creates a `jthread` whose lambda takes a stop token. The lambda loops while no stop has been requested, doing a slice of work in each pass, which in the example is just a call to yield. When the loop ends, it prints "stopped". Right after creating the thread, the function calls `request_stop`, and when the function returns, the `jthread`'s destructor joins the thread. No explicit join anywhere, and no way to forget it.

Let us make the "every path" point concrete with a small scenario. Suppose a function creates a `std::thread`, then calls some helper that may throw, and only after that calls `join`. In the normal case everything works. But if the helper throws, the exception leaves the function, the stack is unwound, and the thread object is destroyed while it is still joinable. The program does not report the original exception at all; it calls `std::terminate` and dies [S024]. In C the equivalent mistake would merely leak the thread. In C++ you have three ways out. You can join in every path by hand, which is tedious and fragile. You can wrap the thread in your own RAII class whose destructor joins. Or, in C++20, you can simply use a `jthread`, whose destructor does that for you [S015, S006]. This is the same RAII idea you met for memory in lesson four and for error handling in lesson eleven: give the cleanup to a destructor, and it happens on every exit, normal or exceptional.

One more rule that surprises people: exceptions do not cross threads by themselves. If a thread's function exits by throwing, `std::terminate` is called. The exception does not appear at `join` [S024]. If you need to carry a result or an exception back to another thread, use `std::async` and `std::future` [S024].

## Mutexes with RAII

The C pattern is lock the mutex, do the work, unlock the mutex. And every early return or goto in the middle has to remember to unlock. You can write the same bug with `std::mutex` by calling its `lock` and `unlock` members directly, and in C++ there is the added risk of an exception skipping the unlock [S006]. So Core Guideline CP.20 says: never call plain lock and unlock; use RAII lock objects [S001].

There are four of them to know. `std::lock_guard` locks in its constructor and unlocks in its destructor; it is strictly scoped [S015, S006]. `std::unique_lock` is movable, can unlock early or defer locking, and is the one a condition variable requires [S015, S024]. `std::scoped_lock`, from C++17, locks several mutexes at once with deadlock avoidance [S015]. The Guidelines' example for rule CP.21 shows two threads that lock two mutexes in opposite orders; that can deadlock, and `scoped_lock` avoids it [S001]. Finally, `std::shared_mutex` works with `std::shared_lock` for readers and with `unique_lock` or `lock_guard` for writers. That is the equivalent of a pthread read-write lock [S015, S024].

For one-time initialisation, `std::call_once` with a `std::once_flag` replaces `pthread_once`, and a variable declared `thread_local` replaces creating a pthread key and calling get-specific and set-specific [S024].

## Condition variables

The C rule says: always call `pthread_cond_wait` inside a while loop that re-tests the condition. That rule survives unchanged; C++ just packages it. A `std::condition_variable` works together with a `std::unique_lock` on a `std::mutex` [S024].

On the waiting side, you lock the mutex with a `unique_lock` and call `wait` with the lock and a predicate. `wait` atomically releases the mutex and goes to sleep, and when it wakes up it re-acquires the mutex. Because spurious wakeups happen, the condition has to be re-checked after every wakeup. And `wait` with a predicate is exactly the same as writing "while the predicate is false, wait" [S024]. A wait without a predicate is a bug waiting to happen, even if your notifications are perfectly correct [S024].

On the notifying side, you acquire the mutex, modify the shared state while holding it, and then call `notify_one` or `notify_all`. Notifying after you have released the mutex is fine [S024].

There is a subtle rule here that is worth hearing twice. Even if the shared flag is a `std::atomic`, it must be modified while holding the mutex. Otherwise the waiting thread can miss the update in the small window between checking the predicate and going to sleep [S024].

For timeouts, use `wait_for` and `wait_until`, the equivalents of `pthread_cond_timedwait` [S024]. And C++20 adds three more synchronisation tools: `std::counting_semaphore`, `std::latch` and `std::barrier` [S015].

The second worked example, which follows the cppreference example, is a two-way hand-off [S024]. There is one mutex, one condition variable, and two booleans, `ready` and `processed`, both starting false. The worker function locks the mutex with a `unique_lock` and waits with the predicate "ready is true". When it wakes, it prints "worker processing", sets `processed` to true while still holding the mutex, unlocks, and notifies. Meanwhile `main` starts the worker thread, then in a small block takes a `lock_guard`, sets `ready` to true, and leaves the block, releasing the lock. It notifies one waiter. Then it takes a `unique_lock` and waits with the predicate "processed is true". Finally it joins the worker and prints "main: processed". The output is always "worker processing" followed by "main: processed", because each side waits for the other's flag, and every flag is changed under the mutex.

## Atomics, volatile and data races

Many C programmers mark shared flags or counters `volatile`. In C++ that is wrong. A data race happens when two threads access the same memory location, at least one of them writes, and there is no synchronisation between them. A data race is undefined behaviour, and `volatile` is not a synchronisation mechanism; that is Core Guideline CP.8 [S001, S015]. The guideline's example is a `volatile` counter of free slots, which still races [S001].

The right tool for a single shared value is `std::atomic`, the C++ counterpart of C11's `_Atomic` qualifier. Operations on one atomic object are free of data races, so incrementing a `std::atomic` of int is a correct read-modify-write [S015].

But atomicity is per object, and this is the point people miss. Imagine the width and the height of a shared rectangle, each an atomic integer. A resize writes one and then the other. Each write is atomic, yet the resize as a whole is not: another thread can look in between and see a width from the new size and a height from the old one. For an invariant that spans several variables, use a mutex, or a `scoped_lock` when several mutexes are involved [S015, S001].

The same thinking applies to library types. The reference count of a `shared_ptr` is updated atomically, but that does not make the pointed-to object thread-safe, and modifying one `shared_ptr` object from two threads at once is still a race [S007]. Standard containers likewise give only limited guarantees, as we discussed in lesson seven [S008].

The third worked example puts this together. First, four threads each increment a shared `std::atomic` of int a thousand times; a commented-out line shows the C habit of a `volatile` int, which would still be a data race. After joining all four threads the program prints "atomic = 4000". Then comes a second example in which one function updates two objects that each carry their own mutex, locking both with a single `scoped_lock`; it prints "a=70 b=30". Read that code and ask yourself what could go wrong if two threads ran such updates in opposite directions, and why one `scoped_lock` call differs from two separate lock calls [S015, S001].

## Finding races with ThreadSanitizer

Races often never show up in tests. "It didn't crash" proves nothing [S025]. Clang's ThreadSanitizer, TSan for short, instruments memory accesses and synchronisation operations and reports races at run time [S025]. You build with clang in C++20 mode, with debug information, optimisation level one, and the flag `-fsanitize=thread`, and run the program. When it finds a race, it prints a warning titled "data race", with the stacks of both accesses and the places where the threads were created.

A few rules for using it [S025]. Compile and link with `-fsanitize=thread`; use at least level one optimisation for speed, and debug information so you get line numbers. Expect roughly a five- to fifteen-fold slowdown and five to ten times the memory; this is a testing tool, not something for production. It finds races only on paths that actually execute, and libraries that were not instrumented can cause missed races or false reports. It runs on 64-bit platforms only, and it works both for pthread-based code and for C++ threads. And making a variable `volatile` does not make TSan's report go away, because the race is still there [S025, S001].

## Common misconceptions

Let me finish with the misconceptions. "A `std::thread` needs a start call": no, it starts on construction [S024]. "Letting a thread object go out of scope is like detaching it": no, destroying a joinable thread calls `std::terminate` [S024]. "Exceptions thrown in a thread propagate to `join`": no, they call `std::terminate`; use `async` and `future` [S024]. "Waiting without a predicate is fine if I notify correctly": no, spurious wakeups happen [S024]. "If the flag is atomic, I can set it without the mutex": not if a condition variable waits on it [S024]. "`volatile` makes it thread-safe": it does not synchronise, and TSan still reports the race [S001, S025]. "Atomics make multi-variable updates atomic": only single-object operations are atomic [S015]. "`std::thread` lets me set the stack size": use the native handle and platform APIs [S026, S024]. And "`pthread_cancel` has a standard equivalent": there is only cooperative cancellation with stop tokens [S026, S015].

## Recap

`std::thread` and `std::jthread` replace `pthread_create` and `pthread_join`; threads start when constructed, take typed arguments, and offer attributes only through the native handle [S024, S026]. Destroying a joinable `std::thread` calls `std::terminate`, so join on every path and don't detach, or use `jthread`, which joins automatically and supports cancellation through a stop token [S024, S001, S015]. Lock with RAII objects, using `lock_guard`, `unique_lock`, or `scoped_lock` for several mutexes at once, and use `call_once` and `thread_local` in place of `pthread_once` and thread keys [S001, S015, S024]. With condition variables, always wait with a predicate and modify the shared state under the mutex, even when it is atomic [S024]. Data races are undefined behaviour, `volatile` does not help, atomics protect one object at a time, and ThreadSanitizer finds races only on the paths your tests run [S001, S015, S025].
