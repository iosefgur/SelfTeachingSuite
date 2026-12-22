---
id: L15
title: "Best practices (Core Guidelines CP), senders/receivers in C++26, and the capstone pipeline"
minutes: 19
sources: [S001, S003, S009, S010, S018, S019, S025, S030, S031]
---
## The last day

Welcome to day fifteen, the last day of the course. The lesson itself is short, because the final exam follows it, so this lecture is a chance to step back and listen to the whole course as one story. There are three parts. First, we collect the rules you have used for two weeks into a single checklist, the concurrency section of the C++ Core Guidelines, the rules whose names start with CP [S010]. Second, we look ahead at C++26 senders and receivers, a new model for asynchronous work. And third, we walk through a pipeline that combines most of the course: a producer, a bounded queue, a pool of workers and cooperative cancellation.

## The checklist, part one: sharing and locks

Every rule in this checklist has appeared somewhere in the course. Together they make a code-review checklist: when you review concurrent code, walk through them and ask which one a suspicious line breaks [S010].

Start with the foundations from day three. CP.1 says assume that your code will run as part of a multithreaded program. CP.2 says avoid data races. CP.3 says minimize the explicit sharing of writable data. The cheapest data race to fix is the one that cannot happen, because nothing writable is shared [S010]. The guideline's illustration of CP.2 is worth remembering: a `switch` statement on a value that another thread may change at the same time. The compiler may build a jump table from that value, and if the value changes between the range check and the jump, the program can jump anywhere [S010]. A data race is not a slightly wrong number; it is undefined behaviour.

CP.4, from days one and eight, says think in terms of tasks rather than threads. The guideline puts it this way: a thread is an implementation concept, a task is an application concept [S010]. You describe a piece of work and its result, and something else decides which thread runs it.

CP.8 and CP.200, from day eleven, say that `volatile` is not synchronization, and that it is meant only for memory that is not managed by C++, such as hardware registers [S010].

CP.9, from day fourteen, says validate concurrent code with tools whenever feasible: a race detector where you have one, AddressSanitizer and stress tests where you do not [S010].

Then the locking rules. CP.20 says use RAII, never plain `lock` and `unlock` calls, so that an exception or an early return cannot leave a mutex locked. CP.44 says remember to name your lock guards and unique locks. The guideline's example is nasty: a line that looks like it constructs a `unique_lock` on the mutex `m`, but without a variable name, actually declares a new variable called `m` that shadows the mutex, and it locks nothing at all [S010]. CP.50, also from day three, says define a mutex together with the data it guards, ideally as members of the same class, so that a reader of the code can see which lock protects what [S010].

From day four, on deadlock: CP.21 says when you need several mutexes, acquire them together with `std::scoped_lock` or `std::lock`, which avoid lock-order deadlock. And CP.22 says never call unknown code, such as a callback supplied by someone else, while holding a lock. The guideline's example calls a virtual function through a pointer while holding a mutex; if that unknown code calls back into the same object and tries to take the same mutex, the program deadlocks [S010]. The CP.21 example is the other classic: two threads lock two mutexes in opposite orders, and each waits for the other forever [S010].

## The checklist, part two: threads, tasks and the dangerous corners

From day two, on thread ownership: CP.23 to CP.26 say think of a joining thread as a scoped container, and don't `detach`. In C++20 the answer is `jthread`, which joins in its destructor [S010]. The reasoning behind CP.23 and CP.24 is about lifetimes: a thread that is joined before its scope ends may safely use pointers to objects in that scope, while a detached thread may only use static or free-store objects, and detached threads are also hard to monitor [S010]. CP.31 and CP.32 say pass small amounts of data between threads by value, because copying a little data is cheaper than locking, and when unrelated threads really share an object on the heap, use a `shared_ptr` [S010].

From days ten and fourteen, on performance: CP.41 says minimize thread creation and destruction: one thread per message is costly, and the guideline's alternative is a fixed pool of workers pulling from a synchronized queue, which is exactly the capstone design [S010]. CP.43 says minimize the time spent in a critical section, because, as Amdahl's law showed, that time is serial [S010].

CP.42, from day five, says don't wait without a condition. Every condition-variable wait must check a predicate, because of spurious wake-ups and lost notifications [S010].

CP.51 to CP.53, from day fourteen, are the coroutine rules: no capturing lambdas that are coroutines, no locks held across a suspension point, and no parameters passed by reference [S010].

CP.60 and CP.61, from day eight, say use a future to return a value from a concurrent task, and use `async` to spawn concurrent tasks. Futures carry values and exceptions without any explicit locking. The guideline also notes a caveat: `std::async` does not use a thread pool, so under heavy load it can fail for lack of resources instead of queueing the work [S010].

And finally the rules from days six, twelve and thirteen, which all say "don't be clever". CP.100 says don't use lock-free programming unless you absolutely have to. CP.101 and CP.102 say distrust your hardware and compiler combination, retest after any change of hardware, operating system, compiler or library, and study the literature carefully. CP.110 says don't write your own double-checked locking for initialization, and CP.111 shows the conventional pattern for the rare case when you really need it. For one-time initialization, a function-local `static` or `call_once` is the answer [S010].

If you remember only one thing from this checklist, remember how to use it: when you find a bug, name the rule it breaks. That turns a vague feeling that "this looks racy" into a precise review comment.

## Senders and receivers

Now a look ahead. C++26 adds an execution-control library, `std::execution`. It was designed in the proposal P2300 to give one model for asynchronous and parallel work, and to overcome the limits of `std::async` and `future` that we discussed on day eight [S019][S009]. It is not available on this course's compiler, so we only learn its vocabulary. There are a handful of words to know.

A sender describes work. It does not run it. When the work finishes, a sender completes on exactly one of three channels: value, error, or stopped [S009][S019].

A receiver is the thing that handles those three signals.

You connect a sender to a receiver with `connect`, which produces an operation state. Nothing runs until `start` is called on that operation state. In other words, senders are lazy [S009][S019].

A scheduler is a lightweight handle to an execution resource, such as a thread pool or a run loop. Calling `schedule` on a scheduler gives you a sender that completes on that resource [S009].

Senders are chained with the pipe symbol, like commands in a shell. There are factories that create senders, such as `just` and `schedule`; adaptors that transform them, such as `then`, `let_value`, `when_all`, `bulk` and `continues_on`; and consumers such as `this_thread::sync_wait`, which starts the work and blocks until it finishes [S009].

The lesson shows a small sketch, as text only. It schedules work on a pool's scheduler, pipes it into a `then` step that returns six times seven, pipes that into another `then` step that adds one, and finally calls `sync_wait` on the whole chain, which yields forty-three. Read it from left to right: where to run, what to compute, what to do with the result, and then wait for it.

Two ideas in this design deserve emphasis. First, cancellation uses stop tokens, the same idea as `jthread`'s stop token, and it is reported on the stopped channel, separately from errors. The proposal puts it in one short phrase: "Support cancellation, which is not an error." [S019] Second, the design follows structured concurrency: the lifetime of asynchronous work is nested inside the scope that started it [S019].

One naming trap. The C++26 senders live in the namespace `std::execution`, the same namespace as the C++17 execution policies such as `par` from yesterday. They are completely different features that happen to share a namespace [S009].

## The capstone pipeline: the design

Now the capstone. The design is built entirely from pieces you have already written [S003][S010][S030][S031][S001][S018][S025]. There are five pieces.

The first piece is a bounded queue, from day five. `push` blocks while the queue is full and `pop` blocks while it is empty, and both use waits with a predicate, as CP.42 requires. The queue also has a `close` function. After `close`, every later push fails, but `pop` still delivers the items already in the queue, and only when the queue is both closed and empty does `pop` report "closed". That close-then-drain behaviour is the semantics of P0260, the proposal for standard concurrent queues [S031]. And `pop` returns the item and removes it in one call, so there is no interface race between looking at the front and removing it [S030].

The second piece is the workers, from day ten: a fixed set of `jthread`s. Each worker loops: while `pop` gives it an item, process the item. When the queue is closed and empty, `pop` returns an empty optional, the loop ends, and the thread finishes. The `jthread` destructors then join them.

The third piece is the producer, a `jthread` that checks its stop token before producing each item, and that always closes the queue when it stops, whether it finished all its items or was cancelled.

The fourth piece is cancellation, and it is cooperative [S001][S018]. Calling `request_stop` only sets a flag. The producer notices the flag and stops producing, and the workers drain what was already accepted. Nothing is lost half-way. So the invariant "accepted equals processed" holds whether or not the run was cancelled.

The fifth piece is the results. The workers combine them with relaxed atomic counters, which are read only after all the threads are joined, and only the main thread prints.

## The capstone pipeline: the program

The lesson's example implements exactly this design. The bounded queue is a class template with a mutex, two condition variables called `not_full` and `not_empty`, a standard queue, a capacity and a `closed` flag. `push` waits until there is room or the queue is closed; if it is closed, it returns false, otherwise it adds the item and notifies one waiting consumer. `pop` waits until there is an item or the queue is closed; if the queue is empty at that point, it returns an empty optional, otherwise it moves the front item out, notifies one waiting producer and returns the item. `close` sets the flag under the lock and then notifies everybody on both condition variables, so that no thread stays asleep.

A function called `run_pipeline` takes the number of items and a value called `cancel_at`. It creates a queue with capacity eight and a `stop_source`. The producer receives the stop token from that source. For each number from one to n, it stops if a stop was requested or if the push failed, and otherwise counts the item as accepted. After the loop, on every path, it closes the queue. Three workers pop items, record that each value was seen, add the square of the value to an atomic sum and increment an atomic processed counter, all with relaxed order. If a worker sees the item equal to `cancel_at`, it calls `request_stop` on the shared stop source. So the cancellation request comes from a worker, and the producer is the one who notices it.

There is a careful detail about declaration order. The `jthread`s are declared after everything they reference: the queue, the stop source, the counters. Destructors run in reverse order, so the workers are joined first, then the producer, and only after that are the objects they use destroyed.

The main function runs the pipeline twice. The full run with a thousand items prints that it processed one thousand items, together with the sum of their squares. The cancelled run asks a worker to cancel when it sees item three hundred. It prints three facts, all true: accepted equals processed, each accepted item was processed exactly once, and the producer stopped at or after item three hundred.

Notice what the cancelled run does not print: how many items it accepted. That number is three hundred plus whatever was already in flight, and it depends on timing. So the program prints only the invariants. That is how you test a cancellable pipeline, and indeed any concurrent program: check what must hold on every run, never a timing-dependent count.

Three things in this program are worth one more sentence each. The producer's `close` runs on every path; without it, the workers would block in `pop` forever. The stop source is shared by the producer, who holds its token, and the workers, who request the stop, and cancellation never interrupts a worker in the middle of an item. And the thread objects are declared last, so they are joined before anything they reference dies.

## Misconceptions to leave behind

Four misconceptions to leave behind as you go into the exam.

"`request_stop` stops the thread." It only sets the flag. The code must check the token, or wait with it [S001][S018].

"Cancelling means dropping queued work." In this design the queue drains. Dropping queued work would need an explicit purge, like the `purge` function of the thread pool from our sources [S025].

"Senders start running when you create them." They are lazy until they are connected and started [S009][S019].

"Cancellation is just an exception." In senders it has its own stopped channel [S019].

## Where to go from here

The course ends here, but the subject does not. When you meet a new concurrency feature, place it on the map you now have. Ask what it synchronizes with, and so what happens-before what. Ask what it forbids your callbacks to do. Ask who owns each thread, who joins it, and who frees each shared object. And ask how you would test it: which invariant must hold on every run, and how many runs you would need before you trust it. Those four questions carry over from `std::thread` all the way to C++26 senders. And when a question has no clear answer, the Core Guidelines advice from CP.102 still applies: study the literature carefully before you write clever code [S010].

## Recap

Use the Core Guidelines CP rules as a review checklist: RAII and named locks, `scoped_lock` for several mutexes, no callbacks under a lock, `jthread` instead of detach, predicate waits, short critical sections, and no hand-written lock-free code or double-checked locking [S010]. C++26 senders are lazy descriptions of work that run only after `connect` and `start`, complete on a value, error or stopped channel, and run on schedulers [S009][S019]. They are not on this course's compiler, and they are unrelated to the C++17 execution policies. The capstone pipeline combines a bounded queue with close and drain, fixed `jthread` workers, a producer that always closes the queue, and cooperative cancellation through a stop token [S031][S001]. And concurrent programs are tested by printing invariants, never timing-dependent counts.
