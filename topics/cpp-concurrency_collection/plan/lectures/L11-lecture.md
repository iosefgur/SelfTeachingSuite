---
id: L11
title: "The C++ memory model: happens-before, synchronizes-with, and why volatile is not for threads"
minutes: 19
sources: [S006, S010, S011, S013, S015, S024]
---
## Why we need a memory model

Welcome to day eleven, the start of the third and hardest week of the course. On day one you saw that compilers and processors reorder memory operations. On day three you met the definition of a data race, and that definition used two words we never made precise: happens before. Today we make them precise. Once you can reason with them, you can prove that a program is free of data races, and you can say exactly which values a read is allowed to see. That is a much stronger position than "I ran it a thousand times and it looked fine".

Let us start with a question. Why does a language need a memory model at all? In a single-threaded program the compiler is free to transform your code in any way that the program itself cannot notice. This is called the as-if rule. The compiler may keep a variable in a register instead of memory, it may reorder two stores to different variables, and it may merge two loads of the same variable into one. Nobody inside a single thread can tell the difference. But as soon as there is a second thread, that second thread can observe the difference. It might look at memory between the two stores and see them in the opposite order. So the language has to say which reorderings are allowed and what another thread may see. C++11 gave C++ that model for the first time. Before C++11, thread safety simply could not be expressed in the language, and that is why the famous double-checked locking pattern had no portable fix in the old days, as Meyers and Alexandrescu showed [S024].

The model makes one central promise, and I want you to remember it as a single sentence. If your program has no data races, and it uses only mutexes and atomics with the default sequentially consistent ordering, then it behaves as if the operations of all threads were interleaved in some single order [S011]. That is sequential consistency: the intuitive picture of threads taking turns. Everything else today explains what "no data races" actually requires. Tomorrow, on day twelve, we look at what you get when you step outside the promise with weaker memory orders.

## The relations, one by one

The working draft of the standard and cppreference define a small chain of relations [S011][S006]. There are five of them, and I will introduce them slowly, because the rest of the week builds on them.

The first is sequenced-before. This is the order within one thread, taken from the program text. If statement A comes before statement B in the same thread, A is sequenced-before B. Nothing surprising here.

The second is the modification order. Every atomic object has one single total order of all modifications made to it, and all threads agree on that order [S011][S006]. This property is called coherence. Note that it is per object: each atomic variable has its own order, and nothing yet says how the orders of two different variables relate.

The third is synchronizes-with. This is the bridge between threads. A release operation in one thread synchronizes-with an acquire operation in another thread when the acquire reads the value that the release wrote, or a value later in what is called its release sequence [S006][S011].

The fourth is happens-before. Happens-before is sequenced-before or synchronizes-with, chained together transitively, across as many threads as you like [S006]. So if A is sequenced-before B in one thread, B synchronizes-with C in another thread, and C is sequenced-before D, then A happens-before D.

The fifth is the visible side effect. This is the write that a read must see. It is a write that happens-before the read, with no other write to the same object between them in happens-before order [S011][S006]. This is what turns the abstract relations into a concrete answer to the question "what value will I read?".

Now, synchronizes-with does not come only from atomics. Many library operations create it, and you have been relying on them for ten days [S006][S015]. When a thread unlocks a mutex, that unlock synchronizes-with the next lock of the same mutex. The end of a `std::thread` constructor synchronizes-with the start of the thread function. A thread's completion synchronizes-with the return of `join`. And setting a value on a promise synchronizes-with the `get` on the matching future. That is the reason every program you wrote so far was correct: each read of shared data from another thread was ordered by one of these edges.

## Two warnings about happens-before

Jeff Preshing, whose blog posts are one of our sources this week, gives two warnings that save a lot of confusion [S015].

The first warning: happens-before is not wall-clock time. It is a formal ordering, not a statement about which instruction executed first. A can happen-before B, and yet B's effect can become visible to other threads first. Preshing's example is two assignments in one thread: first `A` gets the value of `B` plus one, then `B` is set to one. The compiler may emit the second store before the first, because no race-free program could tell the difference [S015]. And the converse is just as important. Suppose one thread sets a plain `int` flag and another thread reads it and sees it set. That observation does not create a happens-before relation at all. The reader may still see stale values of everything the writer wrote before setting the flag [S015].

The second warning: synchronizes-with is a run-time relation, not a property of the source code. It exists only in a run where the acquire actually reads the value that the release wrote [S015]. The fact that your code contains a release store and an acquire load on the same variable is not enough. If, in a particular run, the acquire load reads the old value, then in that run nothing synchronizes, and nothing is ordered by that pair. The first check question of the lesson is built around exactly this trap.

## The message-passing pattern

Let us put the relations to work on the most important pattern of the week. Preshing's vocabulary is helpful: a guard and a payload [S015]. The payload is ordinary data, for example a plain `int` or a vector of strings. The guard is an atomic flag, say an atomic `bool` called `ready`, initially false.

The writer thread does two things. First it writes the payload, for example it sets the integer to seven. Then it stores true into the guard with release ordering. The reader thread loops, loading the guard with acquire ordering, until it reads true. After the loop, it reads the payload, with no lock at all, and it is guaranteed to see seven.

Here is the proof, and I want you to be able to say it out loud. The write of seven is sequenced-before the release store, because both are in the writer thread, in that order. The release store synchronizes-with the acquire load that reads true, because the acquire read the value the release wrote. The acquire load is sequenced-before the read of the payload, because both are in the reader thread. Happens-before is transitive, so the write of seven happens-before the read of the payload. There is no other write to the payload in between, so the write is the visible side effect, and the reader sees seven. There is no data race on the payload, because the two accesses are ordered [S006][S015].

Now remove the release and the acquire, and make the flag a plain `bool`. Every step of that proof fails. There is no synchronizes-with, so nothing orders the write of the payload before its read. The accesses to the payload conflict and are unordered, which is a data race, and a data race is undefined behaviour [S011].

The lesson's first worked example is a complete program built on this pattern. The writer thread fills a vector of strings, sets an integer version, and then publishes with a release store on the flag. The reader thread spins on an acquire load of the flag. Once it reads true, it prints the version, the number of items and the first item. Only the reader prints, and only after it has synchronized, so the output is always the same; working out why, step by step, is a check question of the lesson. The point is that the vector, which is a complicated object with heap memory behind it, needs no lock at all. One release store and one acquire load are enough to publish all of it.

There is one more detail you should know about, the release sequence. A release store's reach can be extended. If, after the release store, other threads perform read-modify-write operations on the same atomic, for example a `fetch_add` by a third thread, then an acquire load that reads the result of those later operations still synchronizes with the original release [S006]. The chain of read-modify-writes keeps the release alive. Since C++20, only those later read-modify-write operations extend a release sequence [S006].

## Happens-before through several mechanisms

The lesson's second example shows that happens-before is one relation, no matter which mechanism creates each edge. There are three threads, A, B and C, sharing a string called `log`, a mutex, a condition variable and an atomic flag called `done`.

Thread A locks the mutex, appends "A;" to the log, unlocks, and notifies the condition variable. Thread B takes the same mutex and waits on the condition variable until the log is not empty. Then it appends "B;", unlocks the mutex, and stores true into `done` with release ordering. Thread C spins on an acquire load of `done`, and when it sees true, it reads the log and prints it, without taking the mutex.

Is C's unlocked read safe? Follow the chain. A's write is sequenced-before A's unlock. A's unlock synchronizes-with B's lock. B's own write is sequenced-before B's release store. The release store synchronizes-with C's acquire load that reads true. And that load is sequenced-before C's read of the log. So both writes happen-before C's read. Nobody writes the log after B's release, so the read is not racing with anything, and C prints "A;B;" every time. Notice that the chain passes through a mutex and an atomic, and the reasoning is exactly the same for both.

## The store-buffering litmus test

Memory-model experts love small programs called litmus tests. Here is the one the lesson uses. Two variables, `x` and `y`, both start at zero, and both are plain `int`. Thread one stores one into `x`, then reads `y` into a register called r1. Thread two stores one into `y`, then reads `x` into r2. Which results are possible?

The honest answer for plain `int` is: no result is guaranteed, because the accesses conflict and are unordered. It is a data race, and the whole program is undefined [S011]. This is why the lesson says the test is racy by design and not runnable.

Now make `x` and `y` atomic integers with the default sequentially consistent ordering. Then the outcome where both r1 and r2 are zero is impossible [S015][S006]. One of the two stores must come first in the single total order, and the other thread's load comes after it. With weaker orders, that outcome becomes allowed, and tomorrow we see why and what to do about it.

## volatile is not for threads

Now an old myth. Many programmers coming from C, or from embedded work, believe that `volatile` makes a flag safe to share between threads. It does not. `volatile` tells the compiler that every access to the object is observable, which is what you need for memory-mapped hardware, so the compiler must not remove or merge those accesses. But `volatile` does not make an access atomic, it does not order other memory accesses around it, and it does not synchronize anything [S006][S011]. Two threads using a volatile variable without other synchronization still have a data race, and that is undefined behaviour [S006].

The C++ Core Guidelines say it in two rules. CP.8 says do not try to use `volatile` for synchronization. CP.200 says use `volatile` only to talk to non-C++ memory, such as a hardware register [S010]. And this is not new knowledge: Meyers and Alexandrescu showed already in 2004 that `volatile` cannot repair double-checked locking [S024].

Here is the trap for this course in particular, because we compile with Microsoft's compiler. By default on x86 and x64, MSVC compiles with an option called `/volatile:ms`. Under that option, volatile reads get acquire semantics and volatile writes get release semantics, and the compiler may emit barriers [S013]. The option `/volatile:iso` restores the standard meaning, and it is the default on ARM [S013][S006]. So a program that synchronizes through a volatile flag can appear to work on the compiler in front of you. That proves nothing. The same source code is undefined on other compilers, on ARM, or with `/volatile:iso`, and Microsoft itself recommends `/volatile:iso` together with explicit synchronization [S013]. For that reason the course never runs or grades code that synchronizes through `volatile`. If you want a flag, use `std::atomic<bool>`.

## Forward progress and the frozen spin loop

The last topic explains a classic bug. The standard lets an implementation assume that every thread eventually does one of a few things: terminates, performs input or output, accesses a volatile object, or performs an atomic or synchronization operation [S006][S011]. Trivial infinite loops, such as a `for` loop with an empty body and no condition, are well defined since a proposal called P2809 [S006].

Combine that assumption with the data-race rule and look at a loop that waits while a plain `bool` called `done` is false, with an empty body. Another thread will set `done` to true later. But from the compiler's point of view, no race-free program could ever see `done` change inside this loop, because any concurrent write would be a data race. So the compiler may read `done` once, before the loop, and then spin forever [S006]. The program hangs, even though the other thread did set the flag. The fix is the same as before: make `done` a `std::atomic<bool>`, or wait on a condition variable, or use the atomic `wait` operation from day seven.

## Common misconceptions

Let me close the main part with the misconceptions the lesson lists, because each one is a trap that real programmers fall into.

"Happens-before means it happened earlier." No: it is a formal ordering, and visibility order and wall-clock order can differ [S015].

"The release store and the acquire load are both in the code, so they synchronize." Only in a run where the acquire reads the released value [S015].

"A plain flag works if I check it in a loop." That is a data race, and the compiler may hoist the load out of the loop and spin forever [S006][S011].

"`volatile` makes a flag thread-safe." It is neither atomic nor ordering, and CP.8 forbids using it for synchronization [S010][S006].

"It works on MSVC x64, so it is correct." The `/volatile:ms` behaviour is a non-standard default, and other targets differ [S013].

"Sequential consistency holds as long as I use some atomics." It holds only for race-free programs that use only mutexes and sequentially consistent atomics [S011].

## Recap

The memory model defines which reorderings are allowed, and a race-free program that uses only mutexes and default sequentially consistent atomics behaves as if all threads were interleaved in one order [S011]. Happens-before is sequenced-before plus synchronizes-with, chained transitively, and a read sees the write that happens-before it [S006]. Synchronizes-with comes from a release that an acquire actually reads, from unlock to lock, from thread start and join, and from promise to future [S006][S015]. The message-passing pattern is: write the payload, release the guard; acquire the guard, then read the payload. And `volatile` gives no atomicity and no ordering, even though Microsoft's default makes it look fine on x64 [S010][S013].
