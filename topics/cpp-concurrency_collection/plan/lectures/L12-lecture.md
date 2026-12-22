---
id: L12
title: "Atomics and memory orders: relaxed, acquire/release, seq_cst, fences, atomic_ref and atomic<shared_ptr>"
minutes: 18
sources: [S006, S007, S010, S011, S012, S015, S016, S027]
---
## From one pattern to all the orders

Welcome to day twelve. Yesterday we used exactly two memory orders, release and acquire, for one pattern: message passing through a guard flag. Today we meet all of the memory orders, learn how to choose between them, look at the small litmus tests that tell them apart, and then study fences. After that come three tools that C++20 added: `atomic_ref`, atomic shared pointers and atomic doubles. We finish with double-checked locking written correctly, the version that Core Guideline CP.111 describes, and with the reason you should still not write it yourself.

Every atomic operation in C++ takes an argument of type `std::memory_order`. Since C++20 this is a scoped enumeration, so you can write `std::memory_order::relaxed`, and the older names such as `memory_order_relaxed` are kept for compatibility [S006]. If you do not pass an order, the operation uses `seq_cst`, sequential consistency [S012]. That default matters, and we come back to it.

## The five orders

Let me go through the orders one at a time, from weakest to strongest.

Relaxed can be used on any atomic operation. It guarantees atomicity, meaning no torn values, and it guarantees the per-object modification order we discussed yesterday. It does not order any other memory [S006].

Acquire applies to loads, and to read-modify-write operations. No later read or write in the same thread may move before the acquire. And when an acquire reads the value written by a release, the two synchronize [S006][S015].

Release applies to stores, and again to read-modify-write operations. It is the mirror image: no earlier read or write in the thread may move after the release [S006][S015].

Acq-rel is for read-modify-write operations, and it gives both the acquire and the release guarantee at once [S006].

And seq_cst can be used everywhere. It gives acquire and release behaviour, plus one single total order of all `seq_cst` operations in the program, on which every thread agrees [S006][S011].

Now three precisions, because each corrects a common belief.

First, `seq_cst` is not "nothing moves". It is acquire and release plus that single total order of the `seq_cst` operations. Accesses that are not `seq_cst` may still move around them. And since C++20, that total order does not have to agree with happens-before, so mixing `seq_cst` with weaker orders can produce surprises [S006][S011]. You may find slides that describe `seq_cst` as "no instruction reordering on each core". That description is wrong.

Second, relaxed atomics are still atomic. Every atomic operation is indivisible, every atomic object has one modification order, and a read-modify-write always reads the latest value in that order [S007][S011]. So a relaxed `fetch_add` never loses an increment. What relaxed lacks is ordering of other variables. A relaxed store does not "flush" anything and does not make any other data visible [S006].

Third, consume. This order was meant for ordering through data dependencies, for example reading a pointer and then the object it points to. It has been "temporarily discouraged" since C++17, because no compiler tracks dependencies, so compilers simply promote it to acquire, and C++26 deprecates it with the meaning of acquire [S006][S011]. It still compiles on this course's MSVC. Treat it as acquire and do not use it.

A word about cost. On x86, acquire and release cost only a compiler barrier, while a `seq_cst` store needs a full fence or a locked instruction. ARM and POWER need special instructions for acquire and release too [S006][S015]. But even on x86 you must name the right order in your code, because the order also restricts what the compiler may do, not just the processor [S015].

## Choosing an order

How do you choose? The lesson gives four rules of thumb.

Default to `seq_cst`. Core Guideline CP.100 warns against lock-free programming in general, but makes an exception for default `seq_cst` atomics, which it calls safe and simple [S010]. And as we said yesterday, a race-free program that uses only `seq_cst` atomics and mutexes is sequentially consistent [S011].

Use relaxed for values whose order relative to other data does not matter: event counters, statistics, identifiers that are read only after a `join` [S006]. Cppreference has an example in which ten threads each perform a thousand relaxed `fetch_add` operations on one counter, and the final value is exactly ten thousand [S006].

Use release and acquire for publishing data through a flag or a pointer, as we did yesterday [S015].

And use `seq_cst` when correctness depends on a store followed by a load of a different variable being ordered. That is the store-buffering pattern, which release and acquire do not handle [S015].

## Litmus tests

Litmus tests are tiny programs that tell the orders apart. In all of them, assume `x` and `y` are atomic integers starting at zero. Because they are atomic, there is no data race; only the memory orders change.

The first test is store buffering. Thread one stores one into `x` and then loads `y` into r1. Thread two stores one into `y` and then loads `x` into r2. With `seq_cst`, the outcome where both r1 and r2 are zero is impossible, because one of the two stores comes first in the single total order, and the other thread's later load must see it. What the weaker orders allow in this test is a check question of the lesson. The hint is the store-then-load reordering that Preshing observed on real x86 hardware [S015].

The second test is message passing. Thread one stores eleven into `data` with relaxed order and then stores one into `flag` with release. Thread two loads `flag` with acquire, and if it sees one, loads `data` with relaxed order. If thread two sees the flag, it is guaranteed to read eleven. Make the flag relaxed, and reading zero becomes allowed [S006][S015].

The third test is called IRIW, independent reads of independent writes. There are four threads: two writers, one writing `x` and one writing `y`, and two readers that read the two variables in opposite orders. Only `seq_cst` guarantees that the two readers agree on the order in which the two independent writes happened. Cppreference's four-thread example shows a counter `z` that can only be guaranteed non-zero under `seq_cst` [S006].

The fourth idea concerns which values may appear at all. Cppreference has a relaxed example in which thread one loads `y` and stores what it read into `x`, while thread two loads `x` into r2 and then stores forty-two into `y`. With relaxed operations, the result where both r1 and r2 are forty-two is allowed: thread two's load may see a value whose store comes later in its own program order [S006]. What is forbidden, since C++14, are out-of-thin-air values: values that justify themselves in a circle without anyone ever writing them [S006][S011]. Both ideas are about which values are allowed, not about timing.

## Fences

A fence, written `std::atomic_thread_fence` with an order argument, orders memory accesses without being tied to one particular atomic object [S007]. But a fence alone synchronizes nothing. It synchronizes only through some atomic variable that is written and read between the fences. There are three patterns: fence to atomic, atomic to fence, and fence to fence [S007].

Here is the fence-to-fence form of message passing, from the lesson's second example. The writer thread fills a small array of three integers with ten, twenty and thirty. Then it executes a release fence, and then it stores one into an atomic flag with relaxed order. The reader spins on relaxed loads of the flag until it reads one. Then it executes an acquire fence, and then it reads the array and prints the sum, which is always sixty. The release fence before the relaxed store and the acquire fence after the relaxed load together act like a release store and an acquire load.

In one sense, a release fence is stronger than a release store: it keeps all earlier accesses before all later stores, not just before one particular store [S007]. But be careful with the opposite claim. An `acq_rel` fence is only acquire plus release. It does not order an earlier store before a later load. Only a `seq_cst` fence does that, and on x86-64 the `seq_cst` fence is the only fence that emits an actual instruction [S007][S015]. Calling an `acq_rel` fence a "full fence" is a common slide error. Herb Sutter, in his atomic weapons talk, advises tying ordering to specific loads and stores rather than using standalone fences. That is style advice; fence patterns remain correct C++ [S027][S007].

## Counters and atomic double

The lesson's first example puts relaxed ordering to its proper use. Eight threads each increment a shared atomic `long` called `events` ten thousand times with relaxed `fetch_add`. Each thread also adds two point zero to an atomic `double` called `weight`, using `fetch_add`, which atomic doubles have had since C++20 [S007]. The threads are `jthread`s inside a block, so they are all joined at the end of the block, and only then does the main thread read the totals. The join provides the ordering, so relaxed is enough. The program prints events eighty thousand and weight sixteen. The floating-point sum is exact in any order, because the values are small whole numbers.

## atomic_ref

`std::atomic_ref`, new in C++20, performs atomic operations on an ordinary object, for example on an element of an existing array that you cannot change into atomics [S007]. It has three rules. While any `atomic_ref` to an object exists, access that object only through `atomic_ref`s. The object must outlive all of them. And it must be aligned to `required_alignment`, a constant of the `atomic_ref` type that may be larger than the plain alignment of the type [S007]. After all threads are joined, plain access is fine again.

The lesson's third example builds a histogram this way. A plain array of ten integers is declared with the required alignment. Four threads each walk through two hundred and fifty values, and for each value they create an `atomic_ref` to the matching cell and increment it with relaxed `fetch_add`. After the threads are joined, the main thread reads the array with plain reads and prints one hundred ten times. The lesson notes that aligning the whole array is enough here because, for `int` on this platform, every element is then aligned as well [S007].

## atomic shared_ptr and lock-freedom

`std::atomic` of a `shared_ptr`, also new in C++20, makes loading, storing and exchanging the pointer, together with its ownership, atomic. It does not make the object it points to thread-safe [S007]. It replaces the old free functions such as `std::atomic_load` on a shared pointer, which C++20 deprecated [S007].

The typical use is publishing immutable snapshots. The lesson's fourth example has a `Config` structure with a version and a limit, where the limit is always ten times the version. A writer thread publishes one hundred versions, each time building a brand-new constant `Config` and storing a shared pointer to it. A reader thread, at the same time, loads a snapshot twenty thousand times and checks the invariant. Because the pointer swap is atomic and each object never changes after publication, no snapshot is ever torn. The program prints zero inconsistent snapshots and final version one hundred. The snapshot also stays alive as long as the reader holds its shared pointer, even if the writer has already replaced it.

Is all of this lock-free? You can ask. The member `is_lock_free` answers at run time, and the constant `is_always_lock_free`, from C++17, answers at compile time. There are also macros whose values mean never, sometimes or always lock-free [S011][S012]. `atomic_flag` is guaranteed to be lock-free [S012]. Whether an atomic shared pointer or a large structure is lock-free is implementation-specific [S007]. On this course's MSVC, the atomic shared pointer is not lock-free and an atomic `int` is, but such facts are notes about one compiler, never part of a portable answer.

## Double-checked locking, done right

On day six you saw why double-checked locking was broken before C++11. With atomics it can be written correctly, and the lesson shows the version that CP.111 describes [S016][S010].

There is an atomic pointer called `instance`, initially null, and a mutex. The `get` function first loads the pointer. That is the fast path: if it is not null, the object exists and is fully visible, and we return it. Otherwise we lock the mutex and load the pointer again. That is the second check. If it is still null, we create the object with `new` and then store the pointer, publishing it after the constructor has finished. Which memory order each of the three accesses needs is the exercise of the lesson.

Why is this correct? The publishing store happens after the constructor, and the fast-path load must be paired with it so that everything the constructor wrote is visible [S016]. The second check needs less, because the mutex already orders it after the store made by any previous holder of the lock [S010].

And still: CP.110 says do not write your own double-checked locking for initialization. A function-local `static` object does the same thing, correctly, for you [S010][S016].

## Common misconceptions

Before the recap, let us walk through the misconceptions the lesson warns about, because each of them sounds plausible.

"`seq_cst` means no reordering at all." It means acquire and release plus one total order of the `seq_cst` operations; other accesses may still move around them [S006][S011].

"A relaxed store makes my other writes visible." A relaxed store orders nothing else. If you want the reader to see your other writes, the flag needs release on the writer's side and acquire on the reader's side [S006].

"Consume is the fast version of acquire." Compilers promote it to acquire, and C++26 deprecates it [S006][S011].

"An `acq_rel` fence is a full fence." Only a `seq_cst` fence orders an earlier store before a later load [S007][S015].

"An atomic shared pointer makes the object it points to thread-safe." It protects only the pointer. That is why the snapshot example uses constant objects that never change after they are published [S007].

"`atomic_ref` lets me mix atomic and plain access." Not while any `atomic_ref` to the object exists. Plain access is fine only before the first `atomic_ref` is created or after the last one is gone, for example after the threads are joined [S007].

"Every atomic type is lock-free." Ask `is_always_lock_free`; the answer is implementation-specific, and on our compiler the atomic shared pointer is a counterexample [S007][S012].

A good habit for the exam: whenever you see a memory order in a question, ask two things. What does this order forbid the compiler and the processor to move? And does some acquire actually read the value of some release in this run? Those two questions answer most of the problems this week.

## Recap

Relaxed gives atomicity and the per-object order only; acquire and release give one-way ordering and synchronize when the acquire reads the released value; `seq_cst` adds a single total order; consume behaves as acquire [S006][S011]. Default to `seq_cst`, use relaxed for counters, release and acquire to publish, and `seq_cst` when a store must be ordered before a load of another variable [S010][S015]. In store buffering, both zero is impossible only with `seq_cst`, and only a `seq_cst` fence orders a store before a later load [S015][S007]. `atomic_ref` works on plain objects, the atomic shared pointer protects the pointer and not the pointee, lock-freedom is implementation-specific, and correct double-checked locking exists, but a static local is better [S007][S016][S010].
