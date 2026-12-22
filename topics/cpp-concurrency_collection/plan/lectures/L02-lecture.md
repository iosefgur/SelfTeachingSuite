---
id: L02
title: "Owning threads: std::thread lifecycle, jthread and cooperative cancellation"
minutes: 17
sources: [S001, S010, S011, S018]
---
## A thread is a resource

Welcome to the second lecture. Last time we talked about why we use concurrency and what the hardware does underneath. Today we take a single thread and treat it the way a C++ programmer treats any resource, like a file handle or a block of memory. A resource has an owner. So we ask the owner's questions. Who joins this thread, and on which paths through the code? What may the thread refer to, and for how long? How do its arguments travel from one thread to the other? And how do we ask it to stop?

There are five parts. First, the lifetime contract of `std::thread`. Second, joining on every path, including when an exception is thrown. Third, threads as move-only handles. Fourth, how arguments are passed. And fifth, C++20's `std::jthread` with its tools for cooperative cancellation.

## Launch and the lifetime contract

A `std::thread` starts running its function as soon as its constructor returns, subject of course to when the operating system actually schedules it. Two facts about that function surprise people. Its return value is simply ignored. And if the function exits with an exception, the exception does not travel anywhere: the program calls `std::terminate` [S001]. There is no mechanism by which an exception thrown inside the thread pops out of `join` in the thread that waits for it. If you need a result, or an exception, to come back, you use a promise and a future, or `std::async`, which we study on day eight [S001].

Now an important point about visibility. The end of the thread constructor synchronizes with the start of the thread function [S001]. In plain words: everything the creating thread wrote before it constructed the thread is visible to the new thread, with no extra locking. The mirror image holds at the other end. When a thread finishes, its completion synchronizes with the return of `join`. That is why, in yesterday's summing example, the main thread could read the partial sums after joining without any lock.

And here is the owner's obligation. Before a `std::thread` object is destroyed, it must no longer be joinable. That means you must have called either `join` or `detach`. If a joinable `std::thread` is destroyed, the destructor calls `std::terminate`, and your program ends [S001]. There is no silent waiting and no silent abandoning; the library refuses to guess.

## Joining on every path

So the rule sounds easy: call `join` at the end. But "at the end" is not enough when the code between creating the thread and joining it can throw. If an exception leaves the function early, the line with `join` is never reached, the thread object is destroyed while still joinable, and the program terminates.

The paper that introduced `jthread` shows the boilerplate you need to make a plain `std::thread` safe against this. You wrap the work in a try block. You add a catch-all handler that joins the thread and then rethrows the exception. And after the try block you join again for the normal path [S018]. Three pieces of code, just to say "join whatever happens". That is exactly the kind of chore RAII exists to automate.

The Core Guidelines give you a useful way to think about which owner to choose [S010]. Rule CP.23 says: think of a joining thread as a scoped container. Because it ends before the enclosing scope ends, it may safely use pointers and references to objects of that scope. Rule CP.24 says: think of a detached thread as a global container. It may outlive everything, so it may only use static objects or objects on the free store. And rules CP.25 and CP.26 draw the conclusion: prefer a joining thread, which in C++20 means `std::jthread`, and don't `detach` [S010]. A detached thread is hard to monitor, and the references it holds can easily dangle once the function that started it returns.

Let us make that concrete with a small thought experiment. A function creates a local vector of results and starts a thread that writes into it through a reference. If the function joins the thread before it returns, everything is fine: the thread is a scoped container, and the vector outlives it. Now imagine the same function detaches the thread instead and returns. The vector is destroyed at the closing brace, and the thread, which may still be running, now writes into memory that belongs to nobody. Nothing in the code looks wrong at the call site; the bug lives entirely in the choice of owner. That is the reasoning behind CP.24's rule that a detached thread may touch only static or free-store objects [S010].

## Move-only handles

A `std::thread` object is a handle, and it is move-only. Copying is forbidden, because no two objects may represent the same thread of execution [S001]. After you move from a thread object, or call `join` on it, or call `detach`, that object no longer represents any thread, and `joinable` returns false. A default-constructed thread object is not joinable either [S001].

Three practical consequences follow. You can keep threads in a `std::vector`, adding them with `emplace_back` or by pushing a moved thread. You can return a thread from a function, and then the caller becomes the owner. And one trap: if you assign a new thread to a thread object that is still joinable, the old thread would be lost without a join, so this terminates the program just as destroying it would.

## How arguments travel

When you pass extra arguments to the thread constructor, the constructor makes copies of them, called decay-copies, and stores them in memory that belongs to the new thread. Then the new thread calls your function with those copies [S001]. This one fact has three consequences, and each of them is a classic bug.

The first concerns reference parameters. Suppose your function takes an `int` by non-const reference, and you pass a variable `x` to the thread constructor. That does not compile, because a reference to non-const cannot bind to the internal temporary copy. If you really want the thread to work on your variable, you wrap it in `std::ref`, or `std::cref` for a const reference. And then the responsibility is yours: the variable must outlive the thread [S001].

The second concerns pointers. A pointer is copied as a pointer, nothing more. Imagine a function that takes a `std::string`, and you pass a `char` pointer to a local buffer. Before C++23, the conversion from pointer to string happened in the new thread, possibly after the buffer had already gone away. C++23 moved those copies into the calling thread [S001]. This course compiles as C++20, so the safe habit is to convert explicitly, by writing a `std::string` around the buffer at the call site.

The third concerns move-only arguments, such as a `std::unique_ptr`. Those must be moved into the constructor with `std::move`.

Two guidelines simplify all of this. CP.31 says: pass small amounts of data between threads by value rather than by reference or pointer. Copying a little data is often cheaper than locking, and it removes all lifetime questions. CP.32 says: when threads that do not know each other's lifetimes need to share ownership of an object, use `std::shared_ptr` [S010].

The lesson's first example puts these rules together. A function called `fill` appends a sequence of numbers to a vector that it receives by reference. The main program starts two threads: one fills vector `a` with five numbers starting at one, the other fills vector `b` with three numbers starting at a hundred, and both calls wrap the vector in `std::ref`. Without that wrapper, the program would not compile. Then the first thread object is moved into a new variable called `moved`, and the program prints the joinable state: the old object says false, the new one says true. Both threads are moved into a vector of owners and joined, after which joinable is false again. Finally the program prints the sums: fifteen for `a` and three hundred and three for `b`. Each thread writes only its own vector, and main reads them only after the joins, so no lock is needed.

## jthread: a thread that joins itself

C++20 added `std::jthread`. It is a `std::thread` with two additions [S001][S018][S011].

The first addition is in the destructor. If the jthread is still joinable when it is destroyed, the destructor first requests a stop and then joins. So instead of terminating, it waits. Even if you never use the stop feature, this automatic join replaces the whole try, catch and rethrow boilerplate [S018]. The paper describes the goal in a single phrase: a cooperatively interruptible joining thread. It also stresses that the whole design can be built on top of the existing library, without any special support from the operating system, and a reference implementation was published alongside it [S018].

The second addition is that a jthread owns a stop source. If the first parameter of your function is a `std::stop_token`, the jthread passes its own token in automatically. If your function has no such parameter, it is simply called with the arguments you gave [S001][S018].

The lesson's second example shows why the first addition matters. A function called `process` declares a variable `result`, starts a jthread that adds the numbers from one to a thousand into it, and then, if asked to fail, throws an exception before reaching the join. With a jthread, the destructor joins the worker during stack unwinding, the exception reaches main, and main prints "caught: validation failed", followed by a note that the worker was joined and nothing terminated. Called again without failing, the function returns five hundred thousand five hundred, written 500500. Replace the jthread with a plain `std::thread`, and the first call ends in `std::terminate`, so the program aborts [S001].

There is one subtle detail in that example: the order of declarations. The variable `result` is declared before the jthread. Local objects are destroyed in reverse order, so the jthread is destroyed first, and it joins the worker while `result` still exists. If you swapped the two declarations, the worker could still be writing into `result` after it was gone [S001][S018].

## Cooperative cancellation

Now the second addition: stopping a thread. The key word is cooperative. Calling `request_stop` only sets a flag in a shared stop state. The thread itself must check its token, with `stop_requested`, at points where it is safe to stop, and then return on its own [S001][S018]. There is no way in standard C++ to kill a thread at an arbitrary point. In practice this shapes how you write the thread's function. A long computation that processes items in a loop checks the token once per item, or once per batch, and returns when a stop has been requested. That way it stops at a boundary where its data is consistent, rather than in the middle of an update [S001][S018]. The price is that a function which never looks at its token can never be stopped this way.

The names were chosen deliberately, and the reasons are instructive. The committee rejected the word "cancel", to avoid confusion with the POSIX call `pthread_cancel`, which cancels a thread at arbitrary points. And it rejected the word "interrupt", because interrupts can be reset, while a stop request is permanent [S018]. Earlier drafts of the proposal even had an exception type that a thread would throw when interrupted; it was removed during review, leaving a design built purely on flags and callbacks [S018]. Once a stop has been requested for a stop state, it stays requested.

Three types share the work [S001][S018]. The `std::stop_source` is the side that issues the request, with `request_stop`. That function returns true only for the one call that actually changed the state; later calls return false. The `std::stop_token` is a read-only view, with `stop_requested` and `stop_possible`. And the `std::stop_callback` is an RAII object that registers a function to run when a stop is requested. One detail: if a stop has already been requested when you create the callback, the function runs immediately, in the thread that registers it.

What about a thread that is not running a loop, but is blocked in a wait? It cannot poll its token while it sleeps. For this case, `std::condition_variable_any` has `wait` overloads that take a stop token together with a predicate. A stop request wakes such a wait, and the wait then returns the value of the predicate [S001][S018]. The plain `std::condition_variable` has no such overloads. The paper chose the `_any` version for these waits on purpose, to avoid races and deadlocks in the implementation [S018].

The lesson's third example shows the mechanism in action: a stop-aware wait, plus a stop callback registered on the token. Two general facts matter. A stop callback runs in the thread that calls `request_stop`, not in the thread that owns the token. And `request_stop` returns whether it was the call that changed the state, so a second request returns false. Run the example and watch the order of its output; building such a program yourself is a quiz exercise. That last line demonstrates that a stop request is permanent [S018].

## Misconceptions to drop

Let me collect the beliefs this lesson corrects. An exception thrown in a thread does not reach `join`; it terminates the program, so use futures to carry exceptions [S001]. If your function takes an `int` reference, the thread does not automatically get a reference; arguments are decay-copied, so you need `std::ref`, and the variable must outlive the thread [S001]. Detaching is not fine for background work; a detached thread can outlive the objects it uses and can never be joined [S010]. A stop request does not interrupt an arbitrary blocked call; only code that polls the token, or waits designed for it, react [S018]. A jthread's destructor does not kill the thread; it requests a stop and then waits, so a thread that never checks its token keeps the destructor waiting [S001]. And a stop cannot be reset for the next job [S018].

## Recap

A `std::thread` starts running when it is constructed, and before it is destroyed it must be joined or detached, or the program terminates. Join on every path, including exceptional ones, and let an RAII owner such as `std::jthread` do that for you instead of detaching. Thread objects are move-only handles, and `joinable` is false after a move, a join or a detach. Arguments are decay-copied into the new thread, so use `std::ref` for real references, convert pointers into owning values, and prefer passing small data by value. Finally, `jthread` combines an automatic stop request and join with cooperative cancellation through `stop_token`, `stop_source`, `stop_callback`, and waits on `condition_variable_any` that accept a token.
