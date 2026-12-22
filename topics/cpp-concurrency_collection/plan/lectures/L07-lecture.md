---
id: L07
title: "C++20 coordination: latch, barrier, semaphores and atomic wait"
minutes: 18
sources: [S003, S004, S013, S021, S022]
---
## Ready-made shapes of waiting

Welcome to day seven. On day five you built waiting protocols with condition variables, and you saw how many details they need: a mutex, a predicate, a loop or a predicate overload, notifying at the right moment, and the danger of lost and spurious wakeups. A condition variable can express any waiting protocol. But most real programs need only a few common shapes of waiting, and C++20 added ready-made primitives for exactly those shapes.

Here they are in one breath. "Wait until N things have happened" is a latch. "Everyone meets at the end of each round" is a barrier. "There are N permits" is a semaphore. And "wait until this value changes" is atomic wait. All of them are available on the Microsoft compiler this course uses [S013]. We will take them one by one, and then finish with a guide to choosing the simplest correct tool.

## std::latch: a single-use countdown

Think of a rocket launch countdown, or better, a door with N padlocks. Each worker opens one padlock when it is done, and when the last one is open, the door swings open for whoever is waiting. Nobody can close the padlocks again.

A `std::latch`, from the header `latch`, holds a counter that you set when you construct it [S004]. Three operations matter. `count_down` decrements the counter, by one or by a number you give, and it never blocks. `wait` blocks until the counter reaches zero, and `try_wait` checks without blocking. Finally `arrive_and_wait` does both: it counts down and then waits [S004].

The counter can never be increased or reset. A latch is single-use [S004, S021]. Concurrent calls to its member functions do not race with each other, so many threads can count down the same latch at once [S004].

There are two classic uses. The first is a completion counter. You create a latch with a count of N, each of N workers counts it down when it has finished, and a coordinating thread waits on it. Rainer Grimm's boss-and-workers example and cppreference's jobs example both work this way: once the waiting thread is released, it uses what the workers produced [S021, S004]. The second use is a start gate. You create a latch with a count of one. All workers wait on it. The coordinator counts it down once, and that releases them all together, so they really start at the same time.

The lesson's first example combines both. Five workers first wait at a start gate, a latch of one. Each worker then sums its own block of a thousand numbers, worker zero the numbers one to a thousand, worker one the next thousand, and so on, and stores the sum in its own slot of a vector. Then it counts down a second latch called `done`, which started at five. `main` opens the gate with one count down, waits on `done`, and then adds up the five slots, printing that the total of one to five thousand is twelve million, five hundred and two thousand, five hundred. Why is `main` allowed to read the slots without a lock? Because the latch orders the workers' writes before `main`'s reads, exactly as in cppreference's jobs example [S004]. The threads are `jthread`s, so they are joined automatically at the end of `main`.

Grimm's boss-and-workers example is worth retelling, because it uses two latches in a row. Six workers do their work and count down a latch called "work done". The boss waits on it, and when it opens, the boss counts down a second latch called "go home". The workers, meanwhile, wait on "go home", and only when the boss releases it do they leave [S021]. He also shows a variant without a boss: every worker calls `arrive_and_wait` on one shared latch, so nobody leaves until everybody has arrived [S021]. A small caution from the same article: counting a latch down by a negative number, or by more than what is left on the counter, is undefined behaviour [S021].

Grimm makes two more remarks worth remembering. Latches and barriers add no capability beyond what C++11 already had with threads, futures, condition variables and locks. They are simply easier to use correctly, and often faster [S021]. And a latch does not make unsynchronized shared updates safe. In one of his examples, a hundred threads update a shared account and wait on a latch, and the program still has a data race on the account [S021]. A latch orders events; it does not protect data.

## std::barrier: reusable phases

Now imagine a group of hikers who agree to wait for each other at every hilltop. When the last one arrives, one of them checks the map for the next stage, and then they all walk on together. They do this at every hill, again and again. That is a barrier.

A `std::barrier`, from the header `barrier`, is reusable: it synchronizes a fixed group of threads round after round [S004]. Each round is called a phase. A phase ends when the expected number of arrivals has been reached, and then three things happen in order [S004]. First, the completion function runs once, on one of the participating threads. Which thread is unspecified; that is a relaxation adopted through the paper P2588, and our compiler reports the corresponding feature macro value. Second, the waiting threads are released. Third, the count resets for the next phase, minus any threads that called `arrive_and_drop` to leave the group for good.

The completion function must be callable without throwing, so you mark it `noexcept` [S004]. And there is a strong ordering guarantee: the end of the completion step strongly happens-before the return of the calls it unblocks [S004]. In plain words, data that the completion function writes is visible to every thread in the next phase, and data the threads wrote before arriving is visible to the completion function.

The member functions are `arrive_and_wait`, which is what you will use most; `arrive`, which returns an arrival token so you can do something else and later call `wait` with that token; and `arrive_and_drop` [S004].

How do you choose between a latch and a barrier? Grimm's rule is short: a latch coordinates one task across threads, once; a barrier is for repeated tasks, and it can run a completion function between them [S021]. If you catch yourself wishing you could reset a latch for the next round, you wanted a barrier.

The lesson's second example has three workers going through three phases. In each phase, a worker writes its contribution into its own slot: the phase number times the worker's weight, where the weights are one, two and three. Then it calls `arrive_and_wait`. When all three have arrived, the completion function adds the three slots, increments a phase counter and prints the phase number and the total. The output is phase one total six, phase two total twelve, phase three total eighteen. Printing from the completion function is safe, because it runs alone between phases while the others wait. What you must never print is which thread ran it, since that is unspecified. A small detail about lifetimes: the vector of `jthread`s is declared after the barrier and the contribution vector, so it is destroyed first, and the threads are joined before the data they use goes away.

## Semaphores: permits without owners

Next, semaphores. Picture a car park with a counter at the entrance showing the number of free spaces. A car may enter only if the counter is above zero, and entering takes one space. Any car leaving gives one back, and it does not matter which car took which space.

C++20 offers `std::counting_semaphore`, with a template parameter called `LeastMaxValue`, and `std::binary_semaphore`, which is simply a counting semaphore with a maximum of one. Both live in the header `semaphore` and hold a counter [S004, S021]. `release` adds permits, one by default, and wakes waiters. `acquire` takes one permit, blocking while there are none. There are also `try_acquire`, which may fail spuriously, and timed versions, `try_acquire_for` and `try_acquire_until`. One subtle point: `LeastMaxValue` is a minimum guarantee for the maximum count, not the actual maximum [S004].

Two properties set semaphores apart from mutexes and condition variables. The first is that a semaphore has no ownership. Any thread may call `release`, even a thread that never acquired [S004, S021]. A semaphore is a signalling device, not a lock with an owner. The second property is memory. A `release` is remembered even if nobody is waiting yet [S004]. So there is no lost wakeup, the problem that forced us to use predicates with condition variables. cppreference adds that semaphores can offer better performance than a condition variable for signalling [S004].

The idea is old: Grimm traces semaphores back to Edsger Dijkstra in 1965 [S021]. What is new in C++20 is having them in the standard library.

So there are two typical uses. Start the count at zero and you have a signal: one thread waits with `acquire`, another signals with `release`, in any order. Grimm's prepare-work example has exactly this shape. A sender prepares some data and then releases a semaphore that started at zero. A receiver acquires that semaphore and only then uses the data [S021]. If the sender happens to finish first, the release is remembered, and the receiver passes straight through; if the receiver comes first, it simply waits. Start the count at N and you limit concurrency: at most N threads inside a section at once, for example at most N open connections.

The lesson shows both. In the ping-pong example, there are two binary semaphores. The one for ping starts at one, the one for pong at zero. The ping thread, three times, acquires its own semaphore, prints "ping" and a number, and releases pong's semaphore. The pong thread does the mirror image. Because each thread hands the turn to the other, the output strictly alternates: ping zero, pong zero, ping one, pong one, ping two, pong two. Notice that each thread releases a semaphore it never acquired. With a mutex that would be an error; with a semaphore it is the whole point. Printing from two threads is normally risky, because output from several threads can interleave, even within a line, and Grimm's own examples route printing through a helper protected by a mutex for that reason [S021]. Here it is safe because the semaphores allow only one thread to print at any moment.

The other example limits six threads to at most two at a time, using a counting semaphore with two permits. Inside the guarded section each thread increments an atomic counter of how many are inside and records the highest value ever seen, sleeps briefly, decrements the counter, and releases its permit. The highest value might be one or two depending on timing, so the program prints only whether the limit held, and it prints true.

## Waiting on an atomic value

The last primitive is the smallest. C++20 lets a thread block until an atomic variable's value changes [S004]. You call `wait` on the atomic and pass the old value you know about. It behaves as if it repeatedly compares the current value with that old value, and blocks while they are equal, until some other thread calls `notify_one` or `notify_all`, or until a spurious unblock. It returns only after the value differs. This is usually more efficient than polling in a loop or spinning [S004]. The humble `std::atomic_flag` also gained `test`, `wait` and the notify functions in C++20, so you can now read a flag without modifying it, and wait on it [S022].

Grimm's third version of the sender and receiver uses exactly this. The receiver waits on an atomic flag with the old value false. The sender prepares its data, sets the flag and notifies. The argument to `wait` plays the role of the predicate, the flag is reusable, and no mutex is needed [S022]. Compare that with a condition variable, where the receiver must check a predicate under a lock, because without the predicate a notification sent before the receiver starts waiting is lost and the program can hang [S022].

There are two caveats. First, the comparison is bitwise, and it only sees the value at the moment it looks. If the value changes from A to B and back to A before the waiter looks, the waiter may not unblock. It can miss changes that are undone in between [S004]. Second, `wait` has no predicate beyond "different from the old value". If you need anything richer, such as "the queue is non-empty, or it has been closed", use a condition variable [S003].

## Choosing a signalling mechanism

Grimm implemented the same hand-off between a sender and a receiver three ways: with a condition variable, with a promise and future pair, and with an atomic flag [S022]. Together with cppreference's descriptions, that gives us a simple decision guide. Let me say it as a series of questions.

Is it one signal, sent once, perhaps carrying a value or an exception? Use a promise and future, which you will meet tomorrow. It is one-shot, needs no lock, and cannot suffer lost or spurious wakeups [S022]. Is it "wait until N events have happened", once? Use a latch [S004]. Is it a group of threads repeating rounds, with a step between rounds? Use a barrier [S004]. Is it about permits, at most N inside, or a counted signal? Use a counting semaphore [S004]. Is it "wait until this one atomic value changes"? Use atomic wait and notify [S004, S022]. And only when the condition is an arbitrary predicate over shared state, such as a queue being non-empty or closed, reach for a condition variable with its mutex [S003].

What about speed? In Grimm's ping-pong benchmark, the condition variable was the slowest and the atomic flag the fastest, with semaphores close to the atomic flag [S022, S021]. The exact times depend on the machine and are not part of this course. The order of magnitude tells you something useful, though: the generality of the condition variable has a price.

## Six misunderstandings to avoid

Before the recap, let me name the mistakes this lesson is designed to prevent. "I can reset a latch for the next round": no, a latch is single-use, and a barrier is what you want [S004, S021]. "The completion function runs on the last thread to arrive": it runs on some participating thread, and which one is unspecified [S004]. "A semaphore is just a mutex that counts": it has no owner, and any thread may release it [S004, S021]. "A release before anyone waits is lost": semaphores remember releases [S004]. "Atomic wait sees every change": a change that is undone may be missed [S004]. And finally, "these new primitives make shared data safe": they order threads, but shared updates still need atomics or locks [S021].

## Recap

A latch is a single-use countdown, good as a start gate and as an "all N are done" counter [S004, S021]. A barrier is reusable: each phase ends with a `noexcept` completion function that runs once on some participating thread before everyone moves on [S004]. Semaphores hand out permits, have no owner, and remember releases, so they serve both for signalling and for limiting concurrency [S004, S021]. Atomic wait blocks until a value changes, more cheaply than polling, but it can miss a change that is undone [S004, S022]. None of these tools protects shared data by itself; pick the simplest one that fits the shape of your waiting [S021, S003].
