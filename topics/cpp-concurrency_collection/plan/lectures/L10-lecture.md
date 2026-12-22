---
id: L10
title: "Thread pools: a jthread pool with futures and clean shutdown"
minutes: 18
sources: [S001, S003, S005, S010, S012, S017, S018, S025, S031]
---
## Everything comes together

Welcome to day ten, the last lesson of week two. Today almost everything you have learned so far comes together in one small program. From day five we take the queue guarded by a mutex and a condition variable. From day two, `jthread` and stop tokens. From day eight, `packaged_task` and futures. And from day nine, the discipline of designing a good interface. The result is a small but correct thread pool.

We will go in four steps. Why a pool at all. The design, part by part. Shutdown, including a detail about the order of class members that is easy to get wrong. And finally the pitfalls, above all a deadlock that only pools can produce.

## Why a pool

Imagine a restaurant that hires a new cook for every order and fires the cook when the dish is served. Every order pays for recruiting and training, and on a busy evening the kitchen fills with more cooks than there are stoves, so they get in each other's way. A sensible restaurant hires a fixed team of cooks once and lets them take the next order slip from a rail.

That is the argument for a thread pool. Creating a `std::thread` for each task has significant overhead, and running more threads than the hardware can execute at once, which is called oversubscription, slows the program down [S025]. The Core Guidelines say the same in rule CP.41: minimize thread creation and destruction. Their suggested design is a fixed set of worker threads that pull messages from a synchronized queue [S010]. A pool creates N threads once and reuses them for every task. In Barak Shoshany's widely used pool, the default N is the value of `std::thread::hardware_concurrency` [S025]. Submitted tasks wait in a first-in, first-out queue, and each free worker takes the next one [S025].

You may ask: does `std::async` not already do this? The standard says nothing about pools for `std::async`. Its model is "as if on a new thread" [S005]. Microsoft's library happens to run `async` tasks on the Windows thread pool [S012], but you cannot rely on that portably, and you cannot control the pool's size or its shutdown. Hence our own pool.

## The design

The pool has four parts, and each choice has a reason.

First, the tasks. They wait in a `std::deque` of `std::function` objects taking no arguments and returning nothing, guarded by a single `std::mutex`. There is one invariant, the contents of the queue, so there is one lock, kept together with the data it guards, as CP.50 asks [S010].

Second, results. The pool's `submit` function takes a callable, wraps it in a `std::packaged_task` whose result type is the callable's result type, and returns that task's future to the caller [S005, S025]. This is exactly the separation we discussed on day eight. Values and exceptions both reach the submitter through the future, and the worker that runs the task needs to know nothing about its type.

Third, a small technical puzzle. A `packaged_task` is move-only, but `std::function` requires a copyable callable. The C++23 type `std::move_only_function` would solve this directly, but it is not available on our compiler. So we hold the packaged task in a `std::shared_ptr`, and put into the queue a small lambda that copies the shared pointer and calls the task through it. Shared pointers are copyable, so `std::function` is satisfied.

Fourth, the workers. They are a vector of `std::jthread`s whose function takes a `std::stop_token`. A `jthread`'s destructor requests a stop and then joins [S001, S018]. Let me remind you how the token gets there. The proposal that introduced `jthread`, P0660, specifies that if the callable accepts a stop token as its first parameter, the `jthread` passes one in, and otherwise it calls the callable with the given arguments only [S018]. So our worker lambda just declares a stop token parameter and receives the token belonging to its own `jthread`. Idle workers wait on a `std::condition_variable_any`, using the overload of `wait` that takes the lock, the stop token and a predicate. That overload wakes the waiting thread when a stop is requested, so idle workers do not sleep through shutdown [S018, S001]. Recall from day six that `condition_variable_any` works with any lock type; here we need it because the stop-token overload belongs to it [S003]. The proposal's authors chose `condition_variable_any` rather than the plain `condition_variable` for these overloads on purpose, to avoid races and deadlocks, and they kept only the forms that take a predicate [S018].

It is worth being precise about what a stop request can and cannot do. It is cooperative. It does not interrupt an arbitrary blocking call; it only ends waits that were designed for it, like this condition variable wait with a token, or code that checks the token itself [S018]. And a stop request is permanent: once requested, it cannot be reset for that stop state [S018]. That is why the proposal's authors rejected the word "interrupt", which suggests something that can be reset, and "cancel", which could be confused with POSIX thread cancellation at arbitrary points [S018]. For our pool this is exactly right: once shutdown has started, it stays started.

Now let me describe the worker loop in words. The worker repeats forever. It declares an empty `std::function` for the next task. Then, in an inner block, it takes a unique lock on the queue's mutex and calls the condition variable's `wait` with the lock, its stop token and the predicate "the queue is not empty". If that wait returns false, the worker returns, ending the thread. Otherwise it moves the front task out of the queue and pops it. The inner block ends, which releases the lock. Only then does the worker run the task.

Two details deserve attention. The first is what the stop-token wait returns: the value of the predicate [S003, S001]. It returns false only when a stop was requested and the queue is empty. If a stop is requested while tasks remain, the predicate is true, and the worker keeps taking tasks. So the queue is drained before the workers exit. This is the same close-then-drain policy as our day-five queue, and as the WG21 concurrent-queue proposal P0260 [S031]. Shoshany's pool, likewise, waits for the remaining tasks in its destructor [S025]. Draining is a choice, by the way; a pool could also discard the queue on shutdown, and Shoshany's pool offers a separate `purge` function that discards queued tasks [S025]. Whatever you choose, choose it explicitly.

The second detail is that the task runs outside the lock. That is essential. A task is unknown code, and CP.22 tells us never to call unknown code while holding a lock. It may also take a long time, and CP.43 tells us to minimize time spent in a critical section [S010]. If the worker ran the task while holding the queue lock, no other worker could even take a task, and the pool would run one task at a time. Recall McKenney's criterion from yesterday: the less time spent in the most restrictive critical section, the greater the possible speedup [S017]. The queue lock is the one lock every worker needs, so the time spent under it must be just a pop, nothing more.

## Shutdown and member order

With `jthread` workers, the pool's destructor does the shutdown work for us: each `jthread` requests a stop and joins [S001]. P0660 points out that even without using the token at all, the automatic join replaces the try, catch and rethrow boilerplate that a plain `std::thread` needs to be joined safely when an exception passes through [S018]. In a pool that holds many threads, that saving is real. But there is a trap in the order of members. C++ destroys the members of a class in the reverse order of their declaration. So the vector of workers must be declared last. Then it is destroyed first, and the workers are stopped and joined while the mutex, the condition variable and the queue still exist. If you declared the workers first, they would be destroyed last, and the queue and the mutex would disappear while worker threads were still using them.

What about exceptions? If a task throws, the exception is stored in its packaged task's shared state, and it is rethrown by the submitter's call to `get`, not by `wait` [S025, S005]. The worker thread itself is unaffected and simply takes the next task.

## The worked example

The lesson's example puts this pool to work twice. In the first block, `main` creates a pool with three workers and submits ten tasks, each returning the square of a number from one to ten, keeping their futures in a vector. It also submits one task that throws a runtime error with the message "task failed". Then it calls `get` on the ten futures in submission order and adds the results, and prints that the sum of the squares from one to ten is three hundred and eighty-five. The tasks ran concurrently and may have finished in any order, but reading the futures in submission order makes the output fixed. Then `main` calls `get` on the failing future inside a try block, catches the exception and prints "exception from task: task failed". The exception was thrown on a worker thread and arrived in `main`.

In the second block, `main` creates a pool with two workers and immediately submits fifty tasks, each of which increments an atomic counter. It throws the returned futures away, which is fine here: unlike the futures of `std::async`, a packaged task's future does not block in its destructor [S005]. Then the block ends and the pool is destroyed at once, probably while many tasks are still queued. Because the workers drain the queue before exiting, all fifty tasks run, and the program prints that fifty tasks ran before shutdown completed.

## How a real pool is used

Our pool's `submit` takes a callable with no arguments. How do you pass arguments then? The same way Shoshany's pool does: capture them in a lambda [S025]. In the example, each task was a lambda that captured its number `i` by value and returned its square.

Shoshany's paper also describes a pattern that suits a pool perfectly, and it is deterministic, so it is a good exercise. To sum a large range in parallel, split it into blocks whose sizes differ by at most one, submit one task per block that returns its partial sum, and then add up the futures' results [S025]. The blocks run in any order, but the final sum is the same every time, because addition does not care which block finished first and the futures are read in a fixed order.

His pool offers a few more controls that show the design space. A pool-wide wait blocks until all submitted tasks are done. A pool can be paused, and if it is destroyed while paused, the queued tasks never run. And a `purge` function discards tasks still in the queue [S025]. Our small pool has none of these, and that is fine; what matters is that each such behaviour is a decision you make on purpose.

## Pitfalls

The most important pitfall is the self-wait deadlock. A task that waits for another task of the same pool, or for "all tasks done", can hang forever. If every worker is busy waiting, nobody is left to run the task they are waiting for. Shoshany's pool documents this, and can optionally throw an exception instead of hanging [S025]. The smallest case needs only one worker. Picture a pool with one worker. You submit an outer task, and inside it, the outer task submits an inner task to the same pool and calls `get` on the inner task's future. The only worker is busy running the outer task, which waits for the inner task, which needs a worker. Back in `main`, `get` on the outer future never returns. In restaurant terms, the only cook stands at the rail waiting for a dish that only he could cook.

The second pitfall is about order. Tasks start in first-in, first-out order, but they finish in any order. Results that you collect through the futures, in submission order, are deterministic. Side effects inside task bodies, like printing, are not [S025]. Shoshany's pool makes the same point about loops split into blocks: the blocks run in any order, so a loop body must not depend on the order [S025].

The third pitfall is oversubscription from inside. Tasks that start their own threads, or create nested pools, defeat the whole purpose of the pool [S025].

And one remark about tasks submitted without a future. Shoshany's pool offers a way to submit a task with no future at all, and then the caller is responsible for synchronizing with it some other way [S025]. In our example the second pool got away with discarding its futures only because the pool's destructor drains and joins before `main` reads the counter.

## Why the pool returns futures

It is worth pausing on one design decision, because it ties together days eight and ten. Why does `submit` return a future, instead of, say, writing results into a shared vector? Because the future solves three problems at once. It carries the result back to exactly the code that asked for it. It carries an exception back the same way, so a failing task neither kills the worker nor disappears silently [S005, S025]. And storing the result synchronizes-with the waiting call, so the submitter can use the result without any extra lock [S005]. The worker thread stays completely generic: it takes a function with no arguments and no result from the queue and calls it, and the packaged task inside does the rest [S005].

The other half of the decision is order. Because each future belongs to one task, the submitter can read them in submission order, and that order is the same on every run, even though the tasks themselves finish in any order [S025]. That is how the example could print a fixed sum and a fixed error message from a pool of concurrently running workers.

## Recap

A pool amortizes the cost of creating threads and avoids oversubscription: a fixed set of workers pulls tasks from one queue, as CP.41 recommends [S010, S025]. Our `submit` wraps the work in a `packaged_task` and returns its future, so results and exceptions reach the submitter [S005, S025]. The workers are `jthread`s that wait on a `condition_variable_any` with their stop token and run each task outside the lock [S018, S001, S010]. Shutdown means a stop request, then draining the queue, then joining, and the workers are declared last so they are destroyed first [S001, S031]. Never let a task wait on its own pool, and collect results through the futures in submission order [S025].
