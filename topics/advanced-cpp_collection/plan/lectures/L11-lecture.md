---
id: L11
title: "Futures, atomics and a small thread pool (condensed)"
minutes: 16
sources: [S001, S002, S003, S011, S013, S016]
---
## Three more pieces

Welcome to lecture eleven, the last new-material lecture of this course. Lesson ten gave us threads that join and cancel cleanly, locking without deadlock, and a blocking queue. Today we add three pieces. Futures carry a result, or an exception, from one thread to another. Atomics, together with the memory model behind them, explain when one thread's writes become visible to another. And finally a small thread pool combines everything we have seen: a set of `jthread` workers, a queue guarded by a condition variable, and futures for the results. As in the previous lecture, every printed value in the examples is a total, a fixed message, or a result printed in submission order, so the output never depends on scheduling.

## std::async and launch policies

The function `std::async` takes a callable and its arguments, and returns a `std::future` for the callable's result. Here is the first surprise. With the default policy, the implementation may run the function on a new thread, or it may defer it until somebody calls `get` or `wait` on the future, and then run it on the thread that calls. If nobody ever calls those, a deferred task may never run at all [S001]. So if you need real concurrency, say so, by passing the policy `launch::async`, which forces a new thread. The opposite policy, `launch::deferred`, forces lazy evaluation [S001][S016].

Two more details matter for correctness. First, the destructor of a future returned by `std::async` blocks until the task has finished [S016]. So if you call `async` with the async policy and throw the returned future away, the temporary future is destroyed at the end of the statement, it waits, and in effect your function ran synchronously. Second, arguments are copied or moved into the task, just as with `std::thread`. To pass a reference, wrap it with `std::ref` or capture it in a lambda, and keep the referenced object alive [S001].

The lesson's first example adds the numbers one to a hundred. It fills a vector with those numbers, splits it at the middle, and starts the upper half with `async` and the async policy, in a lambda that captures the vector by reference. Meanwhile the main thread sums the lower half itself. Then it adds the two halves, calling `get` on the future, and prints "sum equals 5050". The second half of the example creates a deferred task that prints "deferred task runs" and returns seven. Main prints "before get" and then calls `get`. Only now does the deferred task run, on the main thread, inside `get`. So the order is always the same: "before get", then "deferred task runs", then "result equals 7".

## The future family

A future and its producer share a heap-allocated shared state [S016]. Four types revolve around it.

A `std::future` is move-only. Its `get` waits, and then either returns the value or rethrows the stored exception. You can call `get` only once; after that the future is no longer valid [S016][S001].

A `shared_future`, which you obtain by calling `share` on a future, is copyable, and several threads may each call `get` on their own copy [S016][S001]. Note the words "their own copy". A future object itself is not synchronised, so two threads must never use the same future object; give each thread its own shared future copy instead [S001].

A `std::promise` is the producer end you drive by hand. You call `set_value` with a value, or `set_exception` with the current exception [S016].

And a `packaged_task` wraps a callable. When you call the task, it stores the result, or the exception the callable threw, in its future. It separates "what to run" from "who runs it, and when", and that is exactly why it is the building block of thread pools [S001][S003].

The second example shows an exception travelling between threads. Main creates a promise and takes its future. It moves the promise into a `jthread` producer. The producer's work fails by throwing an `invalid_argument` with the message "bad input". The producer catches it and stores it in the promise with `set_exception` and `current_exception`. Back in main, the call to `get` on the future does not return a value; it rethrows the exception, and main's catch block prints "caught: bad input" [S016][S001].

## Memory locations and data races

To talk precisely about threads sharing data, the standard uses the idea of a memory location. Every object occupies at least one memory location. A scalar, such as an integer or a pointer, occupies exactly one, whatever its size, and adjacent bit-fields share one [S002]. Two threads that touch different locations never conflict, even if those locations are neighbouring members of the same struct.

Now the definition. A data race is two accesses to the same memory location from different threads, where at least one is a write, at least one is not atomic, and nothing orders them. A data race is undefined behaviour [S002]. There are two ways to order the accesses: lock the same mutex around both, or use atomic operations [S002].

`std::atomic` works for trivially copyable types. Its operations are load, store, exchange, the two compare-exchange forms, weak and strong, and for integers `fetch_add` and its relatives; the plus-plus operator is simply `fetch_add` of one [S016]. If every access to a location is atomic, the program no longer has a data race. The order in which the threads' increments happen still varies, but the total does not [S002]. Whether a particular atomic type is lock-free is a property of the platform, which you can ask with `is_lock_free`; never base program logic on its answer [S016].

The third example starts four `jthread`s, each of which increments a shared atomic integer ten thousand times. When the inner block ends, all four are joined, and the program prints forty thousand, every time. If you replace the atomic with a plain `int`, the increments become read-modify-write operations on one memory location from four threads at once. That is a data race and therefore undefined behaviour, and in practice such a program usually prints less than forty thousand [S002][S016].

## Ordering: sequential consistency, release and acquire, relaxed

Here is the idea people most often miss: atomicity and ordering are separate properties [S002]. Atomicity prevents torn or lost updates of the atomic variable itself. Ordering decides what a thread may assume about other data.

Every atomic operation takes a memory order argument, and the default is sequential consistency, written `seq_cst`. All sequentially consistent operations appear in one global order that every thread agrees on [S016][S002]. There are weaker orders [S002]. With release and acquire, a store marked release, read by a load marked acquire that sees the stored value, synchronizes with that load. Everything the writer did before its release store then happens before everything the reader does after its acquire load, so the writer's earlier ordinary writes become visible to the reader. With relaxed, the operation is atomic and nothing more. That is fine for a statistics counter that you read after joining the threads. It is wrong for a flag that guards other data, because the reader may see the flag set and still read stale data.

That leads to the flag pattern [S002]. The writer fills in ordinary data, and then stores true into an atomic flag with release order. The reader loops, loading the flag with acquire order, until it sees true, and only then reads the data. The load must be in a loop. A single check that happens to see false publishes nothing.

The fourth example is exactly this. A plain struct called `Config` has a number and a name. A reader `jthread` spins on an acquire load of an atomic boolean called `ready`, yielding while it waits, and then prints the config. A writer `jthread` sets the number to forty-two, sets the name to "pool", and only then stores true with release order. The reader can only ever print "42 pool". If you replaced either the release or the acquire with relaxed, nothing would order the reads of the config any more, and you would have a data race on it [S002].

Three Core Guidelines keep you out of trouble here [S013]. First, `volatile` is not synchronisation, rule CP.8: it neither makes accesses atomic nor orders them. C programmers in particular should take note, because `volatile` has other uses in C, but publishing data between threads is not one of them. Second, do not write lock-free code unless you absolutely have to, rule CP.100. Third, do not hand-write double-checked locking, rule CP.111; use a function-local static or `std::call_once` instead.

## A small thread pool

Creating one thread per task wastes time and oversubscribes the processor. A thread pool keeps a fixed set of workers, usually about as many as `hardware_concurrency` reports, and they take tasks from a thread-safe queue [S003]. The simplest pool queues functions that take nothing and return nothing, so callers cannot get results back [S003]. To return results, the pool's `submit` function wraps the callable in a `packaged_task`, keeps the task's future to give to the caller, and queues a small wrapper that runs the task [S003].

There is one obstacle. The queue holds `std::function` objects, and `std::function` requires a copyable callable, while `packaged_task` is move-only. The usual C++20 workaround is to put the task in a `shared_ptr` and queue a lambda that copies the pointer; copying the lambda just copies the pointer, and calling it runs the task [S003][S011]. C++23 adds `move_only_function`, which removes the need for this trick, but in this course that is a preview only [S011].

On shutdown, the pool must tell its workers to stop and then join them, on every path, including exceptions [S003]. With a vector of `jthread`s, a `condition_variable_any` and the stop token, the destructor does all of this automatically. Remember the rule from lesson ten: declare the workers as the last member, so they are stopped and joined before the queue they read from is destroyed [S016][S003].

The fifth example builds such a pool. Its constructor starts four workers, each of which runs a loop with its stop token. Inside the loop, a worker locks the mutex and waits on the condition variable with the stop token and a predicate that says "the queue is not empty". If the wait returns false, a stop was requested and the queue is empty, so the worker returns. Otherwise it takes the front job, releases the lock, and runs the job outside the lock, following the rule against calling user code under a lock. The `submit` function deduces the callable's result type, creates the shared packaged task, takes its future, pushes the copyable wrapper under the lock, notifies one worker, and returns the future. Main submits ten tasks, each returning the square of its number, and keeps the futures in a vector. It then calls `get` on the futures in submission order and prints one, four, nine, and so on, up to a hundred. The tasks may run in any order on any worker, but because the futures are read in submission order, the output is fixed [S003][S016]. When the pool goes out of scope, each `jthread` requests a stop and joins. A worker whose wait sees the stop still finishes any queued jobs first, because the wait returns the value of the predicate, and only then leaves.

Two design limits complete the picture [S003]. The first is granularity. Each task must be big enough to pay for the submit, the queue and the future, so split work into chunks, not into millions of tiny tasks. The second is tasks waiting for tasks. If every worker blocks on the future of a sub-task that is still sitting in the queue, nobody is left to run that sub-task, and the pool deadlocks. Avoid blocking waits inside tasks, or let a waiting worker run queued tasks while it waits.

## Thinking it through

Let us apply all of this to three short scenarios of our own.

First, a worker thread publishes a progress percentage in an atomic integer, and a monitor thread reads it now and then to draw a bar. The value stands alone: nobody uses it as a signal that other data is ready. So no ordering with other memory is needed, and a weak order is enough, while the default order would also be correct and simpler [S002][S016]. Contrast this with a flag that guards other data, where ordering is the whole point.

Second, a producer thread owns a promise, and for some reason it is destroyed without ever setting a value. The consumer's `get` does not hang for ever. The promise's destructor stores an error into the shared state, so the consumer receives an exception instead [S003].

Third, picture a pool class whose members are declared in the order queue, workers, mutex. Think about what happens at destruction, when members are destroyed in reverse order, and which member a still-running worker may touch. That is why the lecture says the workers must be declared last [S003][S011].

## Recap

Use `std::async` with an explicit launch policy, because the default may defer, and remember that its future blocks in the destructor. A future's `get` works once and rethrows a stored exception, a shared future serves several readers, and promise and packaged task are the producer ends. A data race is unordered conflicting access to one memory location and is undefined behaviour, while atomics make the accesses defined, with sequential consistency as the default order. A release store read by an acquire load in a loop publishes ordinary data, while relaxed order and `volatile` do not. Finally, a thread pool is fixed workers plus a thread-safe queue, its `submit` wraps a packaged task in a shared pointer and returns the future, the workers are declared last, and you must watch task size and never let all workers block on queued sub-tasks.
