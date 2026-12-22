---
id: L08
title: "Tasks and futures: async, promise, packaged_task and exceptions across threads"
minutes: 18
sources: [S001, S005, S010, S012, S022]
---
## A different channel between threads

Welcome to day eight. So far our threads have talked to each other through shared variables protected by locks. Today we meet a different channel. A future is a one-shot slot. One side fills it, either with a value or with an exception, and the other side waits for it. The C++ Core Guidelines put this in two short rules: CP.60 says use a `future` to return a value from a concurrent task, and CP.61 says use `async` to spawn concurrent tasks [S010].

A good picture is a cloakroom ticket. You hand in your coat and receive a ticket. Later you present the ticket, and if your coat is ready you get it back at once; if not, you wait at the counter. And you can only collect it once. Today we cover where that ticket comes from in each of three ways: `std::async`, `std::promise` and `std::packaged_task`. On the way we will meet two traps that catch almost everybody: the blocking destructor and the misleading `valid` function.

## The shared-state model

All three providers, `std::async`, `std::packaged_task` and `std::promise`, create what the standard calls a shared state, linked to a `std::future` [S005]. The provider stores either a value or an exception in that shared state, and the future reads it. Storing the result synchronizes-with the return of the waiting call [S005]. That means you need no extra lock for the data you pass through a future: whatever the producer wrote before storing the result is visible to the consumer after the wait returns. CP.60 points out that futures carry both values and exceptions with no explicit locking [S010].

A `std::future` is move-only, and it gives unique access to the result [S005]. Let us go through its member functions. `get` waits and then returns the value, or rethrows the stored exception. You may call it only once; after it, `valid` returns false [S005]. `wait` waits without retrieving anything. `wait_for` and `wait_until` wait with a time limit and return a status: ready, timeout, or deferred [S005].

Now the first trap. `valid` only tells you whether the future has a shared state at all. It does not tell you whether the result is ready [S005]. A future for a task that is still running is perfectly valid. Some slides on the internet use `valid` as a completion test, and that is simply wrong [S005]. To ask "is it done?" without blocking, call `wait_for` with a duration of zero seconds and compare the result with `future_status::ready`.

## std::async and launch policies

`std::async` takes a launch policy, a function and its arguments, and returns a future of the function's result [S005]. There are two policies, and the default is a combination of both, so in effect there are three cases.

With `std::launch::async`, the function runs as if on a new `std::thread` [S005].

With `std::launch::deferred`, nothing runs yet. The library stores the function and its arguments and runs it lazily, in the thread that first calls a non-timed wait, meaning `get` or `wait`, on the future. Timed waits do not start it; they return the status `deferred` [S005]. That is a second trap. If you write a loop that calls `wait_for` until the status becomes ready, and the task is deferred, the loop never ends, because the status stays deferred forever.

With no policy at all, which means async or deferred, the implementation chooses. You cannot assume concurrency [S005]. If you need the task to really run in parallel, say so explicitly.

In every case, an exception thrown by the function is stored and rethrown by `get` [S005].

A note about our compiler, which is not part of the standard. Microsoft's library runs `launch::async` tasks on the Windows thread pool, so a task may get a recycled thread. Thread-local variables are then not guaranteed to be fresh for each task, and Microsoft's documentation advises against using `thread_local` with `async` [S012]. The standard's model is "as if on a new thread" [S005], and when CP.61 remarks that `async` does not use a thread pool, it is describing that model [S010]. For that reason this course never grades thread IDs, thread counts or thread-local values inside `std::async`.

Let me describe the lesson's first example. A vector holds the numbers one to ten thousand. `main` starts an async task that sums the upper half, from five thousand to ten thousand, and sums the lower half itself in the meantime. Then it adds its own result to the result of `get` on the future and prints fifty million, five thousand. The second half of the example shows the deferred case. `main` creates a deferred task whose body prints "deferred task runs now" and returns seven. A zero-second `wait_for` on that future returns `deferred`, and the program prints that. Then `main` prints "before get", calls `get`, and only now does the task run, in `main`'s own thread, so its message appears exactly between "before get" and the final line. That final line shows the value seven, and shows that `valid` is false after `get`.

cppreference has a nice example of its own that shows how naturally `async` expresses divide and conquer. A recursive parallel sum takes a range. If the range is small, it simply adds it up. Otherwise it splits the range in half, launches the right half with `launch::async`, sums the left half itself by calling itself recursively, and then adds the future's result. Summing ten thousand ones that way gives ten thousand [S005]. Notice the shape: the calling thread does useful work while the other half runs, and only then waits, just like `main` in the lesson's example below.

## The blocking destructor

Here is the trap that surprises experienced programmers. cppreference states it plainly: if the future obtained from `std::async` is not moved from or bound to a reference, its destructor will block at the end of the full expression until the asynchronous operation completes [S005].

What does that mean in practice? Suppose you write two statements in a row, each calling `std::async` with the async policy, one for a function `f` and one for a function `g`, and you do not keep the returned futures. You might think you have started two tasks in parallel, fire and forget. In fact `f` and `g` run one after the other. The discarded temporary future of the first statement waits at its semicolon until `f` is finished, and only then does the second statement start `g`.

The lesson's second example uses this trap on purpose: a function `step` prints a start line and an end line with its number, and `main` calls `std::async` twice, discarding the futures. Run it and read the order of the output lines; explaining that order is a check question. Our compiler even warns, with warning C4858, that the result of `std::async` should be stored in a variable. Take that warning as a hint that a discarded async future is almost always a bug.

The fix is simple: keep the futures in variables, or in a vector, and call `get` on them later. And note that this blocking behaviour is special to `std::async`. Futures obtained from a promise or a packaged task never block in their destructor [S005].

## Sharing one result: shared_future

A `std::future` gives the result to exactly one reader. Sometimes several threads need the same result. For that you call `share` on the future and get a `std::shared_future`, which is copyable. Many threads can then wait for the same result, and that is safe as long as each thread uses its own copy of the `shared_future` object [S005]. Passing one single object around by reference is the mistake to avoid. A `shared_future` of `void` makes a neat start signal for several tasks [S005]; we will use it in a minute. One more difference from a plain future: `get` on a `shared_future` returns a const reference to the stored value rather than moving it out, which is what allows several readers to call it [S005]. And remember the contrast with the ordinary future, where calling `get` a second time is an error [S005].

## std::promise: the push end of a future

With `std::async`, the library runs the function and fills the future for you. A `std::promise` lets your own thread fill it [S005]. You call `set_value` with a value, or `set_exception` with the current exception, which you capture in a catch block with `std::current_exception`. You may do this only once; a second call throws. There are also "at thread exit" variants that delay readiness until the thread's thread-local destructors have run [S005].

And if a promise is destroyed without ever being satisfied? Then it abandons the shared state, and the future's `get` throws a `std::future_error` whose code is `broken_promise` [S005]. Back to the cloakroom: the attendant went home without returning your coat, and you are handed a note saying so instead of waiting forever.

Why do we need promises at all? Because a function running on a `std::thread` cannot return a value to anyone, and if an exception escapes it, the program calls `terminate` [S001]. The promise is how a plain thread reports back. A promise of `void` is also a one-shot signal. Unlike a condition variable it cannot suffer spurious or lost wakeups, but it works only once [S022]. Grimm's sender and receiver example, which we mentioned yesterday, shows this version: the sender prepares its data and sets the promise's value, the receiver waits on the future, and there is no lock and no predicate anywhere [S022]. The catch is the one-shot nature. Reusing one promise and future pair for repeated signals is a classic mistake; for repeated signalling use a semaphore, an atomic wait or a condition variable [S022]. cppreference's promise page even shows a `promise` of `void` used as a simple barrier between threads [S005].

A typical everyday use of a promise is to hand back the result of a computation done on a plain thread. cppreference's example accumulates a vector on a worker thread and sends the sum through a promise of `int`; the main thread reads it from the future [S005]. That is the whole pattern: move the promise into the thread, keep the future.

The lesson's third example shows all three outcomes. `main` creates two promises, takes their futures, and moves both promises into a worker thread. The worker parses the string "42" and sets it as the first promise's value. Then it tries to parse "minus five", which a helper function rejects by throwing an invalid-argument exception because the number is not positive. The worker catches it and stores it into the second promise with `set_exception`. Meanwhile, in an inner block, `main` creates a third promise, takes its future and lets the promise be destroyed unsatisfied. Then `main` reads all three futures. The first prints forty-two. The second rethrows, in `main`, the exception that was thrown in the worker, and `main` prints its message. The third throws a future error, and the program confirms that its code is `broken_promise`. Finally the worker is joined. An exception has crossed from one thread to another, carried by the shared state.

## std::packaged_task: a callable with a future attached

The third provider sits in between. A `std::packaged_task` wraps a callable; its template argument is the function signature [S005]. `get_future` gives you the future. Calling the task runs the callable and stores the result, or the exception, in the shared state. It is move-only, and `reset` lets you run it again with a fresh state [S005].

Why is this useful? Because it separates two jobs. The code that runs the task, a worker thread or a pool, does not need to know the result type and does not need to catch the task's exceptions. The code that submitted the task keeps the future and gets the result or the exception from it. Day ten's thread pool is nothing more than a queue of such tasks.

So now we have three ways to get a future, and it is worth comparing them side by side. With `std::async`, the library decides where the function runs and fills the future for you. With a `packaged_task`, you decide where and when the function runs, by calling the task on whichever thread you like, and the task fills the future. With a `promise`, there is no function at all: your own code decides when the value or the exception is ready and puts it there by hand. cppreference's page on `std::future` shows all three side by side, each producing one number that the main thread then collects [S005]. From `async` to `promise`, you gain control and you write more of the plumbing yourself.

The lesson's last example ties things together. `main` creates a `promise` of `void` called `go` and turns its future into a `shared_future` called `start`. Then, for k equal to one, two and three, it creates a packaged task whose body first waits on its own copy of `start` and then returns the cube of its argument. It stores each task's future in a vector, and moves each task into a new thread, together with the argument k. Remember that a packaged task is move-only, so it has to be moved. At this point three threads are all waiting at the start signal. `main` calls `set_value` on `go`, releasing all three at once, then collects the results in submission order, one, eight and twenty-seven, joins the threads and prints thirty-six. The tasks may finish in any order, but because we read the futures in the order we submitted them, the output is fixed.

## Seven misunderstandings to avoid

Let me close with the mistakes this lesson is meant to prevent, each in one sentence. "`std::async` always runs concurrently": the default policy may defer the task until `get` [S005]. "Calling `std::async` without keeping the future is fire and forget": the discarded future blocks at the end of the statement [S005]. "`valid` tells me the task is finished": it only says there is a shared state; ask `wait_for` with zero seconds instead [S005]. "A `wait_for` loop will eventually see ready": for a deferred task it reports deferred forever [S005]. "One `shared_future` object can be shared between threads": each thread needs its own copy [S005]. "`std::async` tasks get fresh thread-local variables": the standard says as if on a new thread, but on our compiler pool threads may be recycled [S005, S012]. And "a promise can signal repeatedly": it is one-shot [S022, S005].

If you keep only one picture from today, keep the cloakroom ticket: one coat, one ticket, collected once, and if the coat was lost, you are told so instead of waiting forever.

## Recap

A future reads a one-shot shared state filled by `async`, a `promise` or a `packaged_task`; you call `get` once, and stored exceptions are rethrown there [S005, S010]. The async policy runs the task as if on a new thread, deferred runs it lazily in the thread that waits, and the default lets the implementation choose; Microsoft's library uses its thread pool [S005, S012]. A discarded `async` future blocks at the end of its statement, `valid` does not mean finished, and a timed wait on a deferred task never reports ready [S005]. A promise lets any thread hand back a value or an exception, and an abandoned promise produces `broken_promise` [S005]. A packaged task is a callable with a future attached, the unit of work of a thread pool, and `shared_future` copies let many threads wait for one result [S005].
