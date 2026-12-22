---
id: L10
title: "Threads, locks and condition variables (condensed)"
minutes: 17
sources: [S001, S003, S013, S016]
---
## The next level of threads

Welcome to lecture ten, the first of two condensed lectures on concurrency. The earlier course gave you the basics. A `std::thread` starts running as soon as it is constructed, a mutex must be held while shared data is touched, and a data race is undefined behaviour [S013]. Today we go one level further. We let the library join and cancel threads for us, we take several locks without deadlocking, and we wait for a condition without races. One promise about the examples: every output is a total or a fixed message, so nothing you hear depends on how the operating system happens to schedule the threads. If you want the full depth later, the separate concurrency course covers each of these topics over several lessons.

## jthread: a thread that cleans up after itself

Start with a trap that bites C programmers who move to C++. If a `std::thread` object is destroyed while it is still joinable, its destructor calls `std::terminate`. It does not join the thread, and it does not detach it either [S016]. So any early return, or any exception, between creating the thread and calling `join` crashes the whole program.

C++20 adds `std::jthread`. Its destructor first requests a stop and then joins [S016]. A `jthread` also owns a stop source. If the callable you give it takes a `std::stop_token` as its first parameter, the `jthread` passes in a token connected to that source [S016]. You do not wire anything up yourself.

The Core Guidelines push in the same direction. Rule CP.26 says not to detach a thread, and rules CP.24 and CP.25 say a thread should not outlive the data it uses, which is easiest when a scoped owner joins it [S013]. A `jthread` that lives as a local variable or as a class member is exactly such a scoped owner.

One detail about destruction order. Members of a class are destroyed in the reverse order of their declaration. So if a `jthread` member uses other members, declare it last; then it is joined while those other members still exist. The thread pool in lesson eleven relies on this.

## Cooperative cancellation

Here is the most important sentence of this part: `request_stop` only sets a flag in the shared stop state. It does not kill the thread, pause it or interrupt it [S016]. The worker decides when to stop, by checking `stop_requested` at points of its own choosing, called interruption points [S003][S016]. Anthony Williams built the same mechanism by hand for C++17, with a per-thread flag checked at interruption points, and he found that the hard part was waking a thread that is blocked inside a condition-variable wait [S003]. C++20 solves that part in the library, with two tools.

The first tool is the stop callback. You construct a `stop_callback` object with a token and a function. When a stop is requested, the function runs in the thread that called `request_stop`. And if the stop had already been requested when the callback was constructed, the function runs immediately, in the constructing thread [S016].

The second tool is a special overload of `wait` on `condition_variable_any`. It takes a lock, a stop token and a predicate. It returns when the predicate is true or when a stop is requested, and its result is the value of the predicate [S016]. So a waiter that is blocked waiting for data wakes up when you cancel it.

The lesson's first example puts the first tool on stage. A `jthread` worker loops while no stop has been requested, counting iterations and yielding. The count depends on timing, so it is never printed. When the loop ends, the worker sets a flag saying it exited cleanly. Main registers a stop callback that prints "stop callback ran", sleeps for ten milliseconds, requests the stop and joins. The output is two lines: "stop callback ran", printed in main because main is the thread that called `request_stop`, and then "worker stopped".

The fourth example uses the second tool. A worker locks a mutex and waits on a `condition_variable_any` with its stop token and a predicate that checks a flag called `dataReady`. Nobody ever sets that flag. Without the token, this worker would sleep forever, and the `jthread` destructor would hang while trying to join it. Main sleeps twenty milliseconds and requests a stop. No notify call is needed; the wait observes the token, returns false, and the worker prints "woken by stop". The output is the same even if the stop request comes before the worker reaches the wait, because the wait checks the token first [S016].

With these tools, an old idiom becomes unnecessary. Many programs start a plain `std::thread` whose loop checks a hand-made atomic boolean called something like `quit`, set the flag from main, and then join. With a `jthread`, the callable simply takes a `stop_token` and loops while no stop has been requested. Main calls `request_stop` and joins, or lets the destructor do both. The hand-made flag disappears entirely [S016].

A misconception to avoid: a `jthread` does not stop threads forcibly. A worker that never checks its token is joined only after it finishes on its own [S016][S003].

## Locks, and why a fixed order is not enough

A quick recap of the RAII locks. A `lock_guard` locks one mutex for a scope. A `unique_lock` can also defer locking, unlock early and transfer ownership, and condition variables need it. And `scoped_lock`, added in C++17, locks any number of mutexes at once, using a deadlock-avoidance algorithm; class template argument deduction works out the mutex types for you [S016][S001].

A deadlock is a wait cycle: each thread holds something that the next thread is waiting for [S001]. The usual advice is to always lock in the same order. But there is a subtle trap. If the order depends on the arguments, it is not a global order. Picture a `transfer` function that locks the mutex of the source account and then the mutex of the target account. Every call locks "first argument, then second argument", so it looks consistent. Now thread A transfers from x to y while thread B transfers from y to x. Thread A locks x and waits for y; thread B locks y and waits for x. Each holds one mutex and waits for the other, forever [S001].

The fix is to acquire both mutexes as a single operation, with one `scoped_lock` that takes both mutexes [S001][S016]. Core Guideline CP.21 says the same: use `std::lock` or `std::scoped_lock` to acquire multiple mutexes [S013].

The second example proves it. Two accounts start with a thousand units each. One `jthread` moves one unit from a to b, a thousand times. Another moves one unit from b to a, a thousand times. With the two separate lock guards this program can hang. With `scoped_lock` it always finishes, and it prints "total equals 2000" and then "no deadlock". The total is fixed no matter how the threads interleave, because every transfer is complete under both locks. Notice also that the threads are created inside an inner block; when the block ends, both `jthread` destructors join, so the totals are read only after all the work is done.

## Lock guidelines

Williams condenses deadlock avoidance into four practical rules [S001]. One: do not take a second lock while you hold one; if you need two, take them together. Two: do not call user-supplied code while you hold a lock. That means callbacks, virtual functions, or operations of a template parameter. You do not know what that code locks, so it can close a cycle, or try to lock your own mutex again. The Core Guidelines say the same in CP.22 [S013]. Three: if you cannot take the locks together, take them in the same global order everywhere. Four: consider a lock hierarchy. Give each mutex a level, and let a thread lock only mutexes with a lower level than any it already holds. A wrapper checks this at run time, so a wrong order fails every single time, instead of deadlocking once in a million runs [S001].

The guidelines also cover the mechanics [S013]. Never call bare `lock` and `unlock`; use RAII guards, which is rule CP.20. Name your guards, rule CP.44. This one is sneaky: if you write a `scoped_lock` with braces around the mutex but give it no variable name, you create a temporary object that unlocks at the end of that very statement, so nothing after it is protected. And put the mutex next to the data it protects, rule CP.50. The cycle rule also applies to waits that are not locks. Two threads that each join the other never finish, and you should never wait for a thread while holding a lock that thread needs [S001].

## Condition variables: wait for a condition

A `condition_variable` works together with a `unique_lock` on a mutex. The form of `wait` that takes a predicate behaves like a loop: while the predicate is false, wait. It re-checks the predicate after every wake-up, because `wait` can return spuriously, without any notification at all [S016][S001]. Core Guideline CP.42 says it plainly: do not wait without a condition [S013]. The predicate also fixes the lost wake-up problem. If the notification arrived before the waiter started waiting, the predicate is already true, and the waiter never blocks.

The notifying side follows a two-step protocol [S016][S001]. Step one: lock the mutex, change the shared state, unlock. Step two: call `notify_one` if one waiter can make progress, or `notify_all` if every waiter must re-check, for example on shutdown or when a queue is closed. Notifying without changing the state under the mutex is a bug. The waiter can check the predicate, miss the change, and sleep forever [S016].

## Interface races

Now a race that no amount of internal locking can fix. Suppose every member function of a queue locks the mutex internally. With two consumers, the sequence "if the queue is not empty, read the front and pop it" can still fail, because the other consumer may take the last element between the calls. The answer `empty` gave stopped being true the moment the call returned [S001]. Each call is safe on its own; the race is in the sequence. So the fix is to change the interface, so that the check and the action happen under one lock [S001]. Offer a `try_pop`, which returns immediately and reports whether it got an element, either through a boolean and an output parameter or through an `optional`. And offer a `wait_and_pop`, which blocks on the condition variable until an element is present. The mutex and the condition variable live inside the queue, next to the data [S013][S001].

The third example is such a queue, with one extra feature: it can be closed. `push` locks, adds the value, unlocks, and then notifies one waiter. `close` locks, sets a closed flag, unlocks, and notifies all waiters, because every one of them must learn that the queue is closed. `wait_and_pop` waits with a predicate that is true when the queue is not empty or is closed. If it wakes and the queue is empty, the queue must be closed and drained, so it returns an empty `optional`; otherwise it moves the front element out and returns it. In main, a consumer thread loops on `wait_and_pop` and adds every value to a sum until it gets the empty result. A producer thread pushes the numbers one to a hundred and then closes the queue. When both threads have been joined, the program prints "sum equals 5050". That result is the same on every run, whatever the interleaving.

## Thinking it through

Let us test these ideas on three short scenarios of our own.

First scenario. A cache holds its mutex while it calls a user-supplied loader function to fill a missing entry. The loader is code you did not write, and you do not know what it locks or whether it calls back into the cache. That is exactly what the second lock guideline warns about. Ask yourself what can happen if the loader touches the same cache, and what can happen if it takes another lock that some other thread holds while it calls the cache [S013][S001].

Second scenario. A thread-safe set offers `contains` and `insert`, each locked internally, and a caller writes "if not contains, then insert". Every call is locked, yet the caller's decision can be stale by the time it acts. Think about which single operation of the set would make the check and the action one step [S001].

Third scenario. A worker waits on a condition variable for a "ready" flag, and the main thread wants to shut it down. Think about which tools from this lecture let the worker leave the wait without anyone setting the flag [S016].

Notice the common thread. Each scenario looked safe when you read a single line, and each fails only when you think about two threads moving through the code at the same time. For every lock, ask what else this thread holds, what code runs while it is held, and whether the decision you just made can still be true when you act on it.

## Recap

A `std::thread` destroyed while joinable terminates the program, while a `jthread` requests a stop and joins, and you should never detach. Cancellation is cooperative: `request_stop` sets a flag, the worker checks its token, a stop callback runs once in the requesting thread, and a `condition_variable_any` wait can be interrupted by the token. Take several mutexes with one `scoped_lock`, because a lock order that comes from the arguments is not a global order. Under a lock, do not take a second lock and do not call user code, always use named RAII guards, and keep the mutex beside its data. Finally, always wait with a predicate, change the state under the mutex before notifying, and merge check-and-act into `try_pop` and `wait_and_pop`.
