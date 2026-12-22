---
id: L09
title: "Designing thread-safe data structures: interfaces and lock granularity"
minutes: 18
sources: [S002, S006, S010, S017, S020, S023, S030, S031]
---
## Safe calls are not a safe class

Welcome to day nine. Here is a tempting idea. Take an ordinary container, put a mutex inside the class, and lock it in every member function. Now each call is safe: no two threads are ever inside the container at the same time. Is the class thread-safe?

The answer of today's lesson is: each call is safe, but the class is not necessarily safe to use. We will look at two design questions. The first is the interface: which operations should a concurrent type offer? The second is granularity: how many locks should guard it, one for everything, or one per part?

## Interface races

Anthony Williams opens his well-known article on a thread-safe queue with exactly the tempting design: a `std::queue` with a mutex locked in every member function. And he observes that it is subject to race conditions between calls to `empty`, `front` and `pop` [S030].

Let us act it out with two consumers and a queue holding one last item. Consumer one asks whether the queue is empty. The answer is no, there is one item. Consumer two asks the same question and also hears no. Consumer one reads the front item. Consumer two reads the front item too, and it is the same item, so the same piece of work is now done twice. Consumer one pops. Consumer two pops, but the queue is already empty, so it pops an empty queue, or, if new items arrived in between, it throws away an item that nobody ever processed.

Every single call was locked. The sequence was not. This is called an interface race: the interface splits one logical operation into several calls, and other threads can run in the gaps between them [S023, S030]. With a single consumer the separate calls happen to be harmless [S030]. With several consumers they form a race condition, and in this case even undefined behaviour, because calling `pop` on an empty `std::queue` is not allowed. Williams calls the result of `empty` "transitory": it is only a snapshot, true at the moment it was computed and possibly false a moment later [S030].

An everyday picture: you look at the departure board, it says your train is on platform three, and by the time you have walked there, the platform has changed. Looking was fine. Acting on an old look was the problem.

Once you know the shape, you see it everywhere [S023]. "If the room has a free seat, book it": two threads can both see the last seat free, and both book it. "If the list has fewer than ten entries, append one": two threads can both see nine, and the list ends with eleven. "Read the counter, then set it to that value plus one": two threads read the same value and one increment is lost. The general rules behind this are two Core Guidelines: CP.3, minimize explicit sharing of writable data, and CP.50, keep the mutex together with the data it guards [S010]. Applied to design, they mean that the class, not its clients, must own every sequence of steps that depends on its invariants.

## Combined, value-based operations

The fix is to offer operations that check, read and modify under one lock [S030, S023]. For a queue or stack, instead of `empty` plus `front` plus `pop`, offer a `try_pop` that returns an optional value: nothing if the container was empty, otherwise the removed front element, all in one critical section. Williams' original `try_pop` reports emptiness with a boolean and an output parameter, which is the same idea in older style [S030]. Second, offer a `wait_and_pop` that waits on a condition variable until an element exists and then removes it [S030]. Day five's `pop` with support for closing the queue is exactly this operation. For maps and accounts, the same idea gives operations like insert-if-absent, get-or-insert, and try-withdraw, each of which reports whether it succeeded.

The WG21 proposal for a standard concurrent queue, P0260, makes the same move at the level of the standard library. Its stated principle is to shift to value-based operations rather than reference-based operations, because a reference into the container cannot be kept consistent while other threads operate on it [S031]. That gives a firm rule: never return a reference, a pointer or an iterator to protected data from a locked member function. The lock is released when the function returns, and the caller then uses the reference with no protection at all [S031, S010]. It is like a bank teller who lets you into the vault, then locks the counter and goes to lunch while you are still inside.

There is one more subtlety, about exceptions. Suppose `pop` returns the element by value, and the implementation first removes the element from the container and then copies it out to the caller. If that copy throws, the element has already been removed, and it is lost forever. Williams' `wait_and_pop` therefore copies the front element into a reference supplied by the caller before popping it. If the copy throws, the element is still safely in the queue [S030]. Grimm points out the same risk of losing an element in a combined top-and-pop on a stack [S023]. The reference interface has a cost of its own, which Williams also names: the element type must be default-constructible, because the caller has to create an empty object first so that there is something to copy into. An optional-style return is the alternative he suggests [S030]. In practice, if you return a `std::optional` and the element type has a move that cannot throw, which is the usual case for integers, strings and unique pointers, the problem disappears.

The lesson's first example is a stack built this way. Its `push` locks and appends to a vector. Its `try_pop` locks, returns an empty optional if the vector is empty, and otherwise moves the last element into an optional, removes it, and returns the optional. The program runs in two phases. In the first phase, four producer threads push a thousand values each, and they are joined. In the second phase, four consumers pop in a loop until `try_pop` returns nothing, each adding up its own count and sum. Because no producer runs any more in the second phase, "empty" really means "done" here. The program prints that four thousand values were popped with a sum of eight million, two thousand. The two-phase structure is what makes "empty" meaningful; with producers still running, an empty result would only mean "empty right now".

## Lessons from the blocking pop

Williams' article contains a few more design decisions that are worth hearing, because they show how much care even a short queue needs. First, `wait_and_pop` waits in a loop that keeps going while the queue is empty, because a condition variable may wake up spuriously; that is the same rule as day five's predicate wait [S030]. Second, the article has an update in which the author corrects himself. His first version notified a waiting consumer only when the queue went from empty to non-empty. With several consumers waiting, that can leave items sitting in the queue with nobody woken to take them, so the corrected version notifies on every push [S030]. Third, `push` releases the mutex before it calls `notify_one`, so that the consumer it wakes does not immediately block on a mutex that is still held. That is an efficiency choice; notifying while holding the lock is also allowed [S030]. And fourth, a detail of exception safety on the producer side: because the notification comes after the push, a push that throws wakes nobody [S030].

None of these is visible in the interface. They are the reason the advice is to keep such logic inside one well-tested class, rather than spreading it across all the places that use a container.

## Coarse and fine-grained locking

Now the second question: how many locks? Paul McKenney gives names to the two ends of the scale [S017].

The first end is code locking, also called coarse-grained locking. There is one lock for the whole structure. It is easy to get right and easy to add to existing code. But every operation is serialized, so when many threads compete, contention limits how far the program can scale [S017].

The other end is data locking, or fine-grained locking. You partition the data and give each partition its own lock, for example one lock per bucket of a hash table, so operations on different partitions run in parallel. McKenney describes it as partitioning the data so that critical sections can run concurrently [S017]. The price is complexity.

Why does the difference matter so much? McKenney gives a design criterion that follows from Amdahl's law: the less time a program spends inside exclusive critical sections, the greater the speedup it can reach. His example is blunt. A program will not scale to ten CPUs unless it spends much less than one tenth of its time in its most restrictive critical section [S017]. With code locking, the whole structure is one big critical section, so every thread that touches it queues at the same door. Data locking splits that door into many.

Think of a supermarket. Code locking is a single checkout: simple, but the queue grows with the crowd. Data locking is many checkouts: faster for the customers, but now the manager who wants to count all the cash has to deal with every till.

The standard example of data locking is a striped hash map. You have N buckets. Each bucket has its own `std::mutex` and its own small list or map. A key's bucket is its hash modulo N [S017]. An operation on one key locks only that key's bucket. This works only because each such operation touches exactly one partition.

Operations that need several partitions, or all of them, bring back the problems of day four, deadlock. A `size` function, or a snapshot of everything, has to lock every bucket. It must lock them in a fixed order, bucket zero, then one, then two and so on. That is a lock hierarchy, and it guarantees that two such calls cannot deadlock each other [S017]. McKenney describes the deadlock of day four like this: every thread in a group holds at least one lock while waiting for a lock held by another member of the group, so a deadlock always contains a cycle. A fixed order makes a cycle impossible. For many locks of the same kind that have no natural order, he suggests ordering them by address [S017]; our buckets have a natural order already, their index. A move of an entry from one bucket to another must lock both buckets, which `std::scoped_lock` does safely [S002], and it must handle the case where both keys fall in the same bucket, so that it does not try to lock the same bucket twice. And resizing, or rehashing, needs all the locks at once, which is one reason why fixed-size striping is so common.

There is a nice fact from the standard library that makes the fixed-size design simple. Different elements of a standard container may be modified concurrently, with the one exception of `vector` of `bool` [S006]. So a fixed-size vector or array of buckets, created before the threads start, can be indexed without any global lock. Only the contents of each bucket need that bucket's mutex.

The lesson's second example is a striped word counter. It has an array of eight buckets, each holding a mutex and a map from words to counts. The `add` function hashes the word, picks the bucket, locks only that bucket's mutex and increments the count. The `count` function does the same and reads. The `total` function needs every bucket, so it creates a unique lock for each bucket in index order, keeping them all in a vector, then adds up all counts, and the locks are released when the function returns. In `main`, four threads each count the words of one short sentence: "the cat sat on the mat", "the dog sat", "a cat and a dog", and "the end". After they are joined, the program prints that "the" appears four times, "cat", "sat" and "dog" twice each, and that there are sixteen words in total.

## Beyond locks: a preview

Read-mostly structures have yet another design. You copy the structure, modify the copy, and then swap a pointer so that new readers see the new version, while old readers keep using the old copy undisturbed. The hard part is deciding when the old copy may be freed while some readers might still be using it. That is the safe-reclamation problem which hazard pointers and RCU solve, and we will meet them on day thirteen [S020]. Lock-free stacks, also on day thirteen, face the same question for single nodes [S023].

## Reading client code for interface races

Let us practise the skill this lesson is really about: reading code and spotting the race. Here is a method. Whenever you see a call on a shared object whose result is used to decide what to do next, ask two questions. First, is the decision and the action made under one lock, inside the class? Second, if not, what could another thread do in the gap?

Take the shapes from earlier [S023]. A thread asks whether a room has a free seat and, if so, books it. In the gap, another thread can book the last seat, so both believe they got it. The fix is one member function, `try_book`, which checks and books under one lock and tells the caller whether it succeeded. A thread checks that a list has fewer than ten entries and then appends. In the gap, another append can fill the list. The fix is an `append_if_room` operation that checks and appends in one critical section. A thread reads a counter and then sets it to the value plus one. In the gap, another thread does the same, and one increment disappears. The fix is an increment operation inside the class.

In every case the pattern of the fix is the same: move the whole sequence into the class, under one lock, and return a value that tells the caller what happened [S030, S031]. The class owns its invariants; the client only asks for complete operations [S010].

## Recap

Locking every member function makes each call safe, but individually locked calls that form one logical operation still race; that is an interface race, and the answer of `empty` is only a snapshot [S030, S023]. Offer combined, value-based operations like `try_pop`, `wait_and_pop` and insert-if-absent, and never hand out references to protected data [S030, S031]. Copy out before removing, or rely on moves that cannot throw, so that a failing copy does not lose an element [S030]. Coarse locking is simple; fine-grained locking per partition scales better but makes multi-partition operations harder [S017]. When an operation needs every partition, lock them all in a fixed order [S017, S002].
