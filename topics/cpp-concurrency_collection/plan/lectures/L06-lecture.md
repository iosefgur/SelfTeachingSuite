---
id: L06
title: "Reader/writer locks and one-time initialization"
minutes: 18
sources: [S002, S003, S010, S011, S013, S016, S020, S024]
---
## Two specialised tools

Welcome to day six. Until now every piece of shared data in this course was guarded by an ordinary mutex: one thread inside, everybody else waiting. Today we look at two tools for situations where that plain picture is either too strict or not quite the problem.

The first tool is the reader/writer lock. It lets many readers in at the same time, and still gives a writer the whole thing to itself. The second tool is one-time initialization: creating something exactly once, no matter how many threads ask for it at the same moment. That second topic brings us to the most famous broken pattern in the history of concurrent C++, double-checked locking. We will see why it broke, what C++11 changed, and why you should still not write it yourself.

The plan has four parts. First, `std::shared_mutex` and how to use it. Second, when a reader/writer lock is worth it, and the trap of upgrading. Third, `std::call_once` and thread-safe function-local statics. And fourth, singletons and the story of double-checked locking.

## shared_mutex: many readers or one writer

Think of a library reading room. Any number of people may sit and read the same reference book at once, because reading does not change it. But when the librarian wants to replace a page, everybody has to leave the room first, and nobody may come in until the librarian is done.

That is exactly what `std::shared_mutex` gives you. It arrived in C++17, in the header `shared_mutex`, and it has two modes [S002]. The exclusive mode, with `lock` and `unlock`, works like an ordinary mutex: one owner and nobody else. The shared mode, with `lock_shared` and `unlock_shared`, allows any number of owners at the same time, but none of them while an exclusive owner exists [S002].

As always in this course, you do not call those member functions by hand. You use RAII wrappers. A reader takes a `std::shared_lock` on the shared mutex; that wrapper has existed since C++14. A writer takes a `std::unique_lock` or a plain `std::lock_guard`, which lock in exclusive mode [S002]. The canonical shape, which cppreference shows as a thread-safe counter, is a class with a `mutable` shared mutex member. The getter is a const member function that takes a shared lock. The increment and reset functions take a unique lock [S002]. The word `mutable` matters: a const getter still has to lock, and locking changes the mutex, so the mutex must be allowed to change inside a const function. For completeness, there is also an older sibling, `std::shared_timed_mutex` from C++14, which adds timed locking [S002].

Let me walk you through the lesson's first worked example in words. We have a price table: a class that wraps a map from product names to prices, guarded by a mutable shared mutex. Its `set` and `bump` functions are writers, so they take a unique lock. Its `find` function is a reader: it takes a shared lock, looks up the key, and if it finds it, copies the price into an output parameter and returns true. In `main`, three products are put into the table, each at a price of one hundred. Then four reader threads each look up every product a thousand times and count how many lookups found the key. At the same time one writer thread bumps the price of milk fifty times. When all threads are joined, the program prints the total number of successful lookups, which is twelve thousand, four readers times a thousand rounds times three products, and the final price of milk, which is one hundred and fifty.

Notice what the program carefully does not print. The price a reader sees during the run depends on timing: sometimes the writer got there first, sometimes not. So the example only counts lookups, which is deterministic because the set of keys never changes, and prints the price once everything has finished.

One more detail. Sometimes a reader must also wait for a condition while it holds a shared lock. The ordinary `std::condition_variable` from day five will not do that: it accepts only a `std::unique_lock` on a plain `std::mutex`. For that case you use `std::condition_variable_any`, which works with any lockable object, including a shared lock [S003].

## When it pays off, and the upgrade trap

Is a reader/writer lock always better than a mutex? No, and this is a place where you should measure rather than guess. What we can say with sources is what it does not fix. Readers still block writers, and writers still block readers. The proposal P2530 contrasts exactly this behaviour with hazard pointers, where readers never block a writer; we will meet that idea on day thirteen [S020]. So if your problem is that writers are starved or slowed by a crowd of readers, a reader/writer lock is not the cure.

Now the trap. Imagine a reader that looks something up, finds it missing, and decides to add it. It holds a shared lock. Can it simply promote that lock to exclusive? There is no such operation. A thread holds either the shared mode or the exclusive mode, and it never promotes in place [S002]. Think about why that has to be so. If two readers both held the shared lock and both tried to upgrade, each would wait for the other to release its shared hold before it could become exclusive. Neither would ever release, so they would both wait forever: an instant deadlock.

The correct recipe has three steps. Release the shared lock. Take the exclusive lock. And then re-check the condition you read before, because between releasing and re-locking, another writer may have run and changed things. In our library picture: you leave the reading room, queue for the librarian's desk, and when it is your turn you look again, because somebody else may already have added the page you wanted to add.

## call_once and once_flag

Now the second tool. Many programs have something that must be created exactly once: a connection, a configuration table, a logger. If several threads might ask for it first, who creates it?

The standard library answer is `std::call_once`. You give it a `std::once_flag`, a function and its arguments, and it runs the function exactly once per flag, however many threads call it [S002]. The rules are worth hearing slowly. Exactly one call is active at a time; it is the one that actually runs the function. All other concurrent callers are passive: they wait for the active call to finish [S002]. When the active call returns normally, it synchronizes-with all the passive callers, so they see everything it wrote [S002]. That is the important part: you can safely read whatever the initialization produced, without an extra lock.

And what if the active call throws? Then the exception propagates to that caller, the flag stays unset, and a later caller, or one of the waiting ones, becomes the new active call. In other words, initialization is retried [S002].

The lesson's second example shows exactly that. Four threads need a connection. The function `connect` counts its attempts with an atomic counter. On the very first attempt it throws a runtime error saying the server is busy; on any later attempt it sets the connection ID to forty-two. Each thread calls `call_once` with the shared flag. If it catches the exception, it counts it in a second atomic, and then calls `call_once` again, which either retries or finds the flag already set by someone else. After joining, `main` prints that there were two attempts and one exception seen, and that all four threads saw the ID forty-two. Only `main` prints, so the output is fixed. The lesson is that a failed initialization does not poison the flag: it simply did not count.

## Function-local statics

There is an even simpler tool, and you have probably used it without thinking about threads. Since C++11, a `static` variable declared inside a function is initialized the first time control passes through its declaration. And if several threads get there at the same time, the standard says that the concurrent execution shall wait for completion of the initialization [S011]. People call these magic statics. If the initializer throws, initialization is retried the next time control passes the declaration. And one exotic case is undefined behaviour: re-entering the same declaration recursively while it is still being initialized [S011].

cppreference notes that a function-local static is often more efficient than `call_once` [S002]. The C++ Core Guidelines, in rule CP.110, recommend it, or `call_once`, instead of writing your own double-checked locking [S010].

On our compiler this guarantee is the switch `/Zc:threadSafeInit`, which has been on by default since Visual Studio 2015 [S013]. Microsoft's documentation also stresses a limit that is easy to forget. The guarantee covers only the initialization. Once the object exists, using it from several threads still needs its own synchronization [S013]. A magic static gives you one safely constructed logger; it does not make the logger's member functions safe to call concurrently.

## Singletons, eagerly or lazily

A lazily created singleton is the classic one-time-initialization problem, and the modern answer is the function-local static. Picture a function called `logger` that contains one line declaring a static `Logger` called `instance`, and then returns a reference to it. The object is constructed once, on first use, and the construction is thread-safe since C++11 [S011].

The lesson's third example tests this with eight threads. A class called `Registry` has a private constructor that increments an atomic construction counter, and a static `instance` function containing a static `Registry`. Eight threads all call `instance` at the same moment and store the address they received. After joining, `main` checks that all eight addresses are equal, and prints that there was exactly one construction and that all threads got the same object.

Before C++11, Scott Meyers and Andrei Alexandrescu recommended alternatives that are still good design today [S024]. One is eager initialization: create the object during the single-threaded start-up of the program, before any other thread exists, so there is nothing to race with. Another is to ask for the instance once and cache the pointer, instead of asking again and again [S024]. And often the best singleton is none at all: create the object in `main` and pass a reference to whoever needs it.

## Double-checked locking: why it broke

Now the famous story. It starts with a simpler observation by Meyers and Alexandrescu. The classic lazy singleton, which checks a pointer and creates the object if the pointer is null, is not thread-safe at all: two threads can both see null and both create an object. Putting a lock around the whole body of `instance` fixes that, but now every single call pays for a lock, even the millionth call, long after the object exists [S024]. Programmers wanted to avoid that cost, and so double-checked locking was born.

Double-checked locking, often shortened to DCLP, tries to avoid taking a lock on every call. The idea goes like this. Check whether the pointer is null. If it is not null, return it immediately; that is the fast path, with no lock. If it is null, lock a mutex, check again, because someone may have created the object while you waited, and if it is still null, create the object and store the pointer.

It looks clever. In 2004 Meyers and Alexandrescu showed why it is broken [S024]. The line that creates the object, `p = new Singleton`, is really three steps: allocate memory, construct the object in that memory, and assign the address to the pointer. The compiler, or the processor, may perform the third step before the second [S024]. Now picture a second thread arriving at the fast path. It reads the pointer without any lock, sees that it is not null, and happily uses an object whose constructor has not finished. The paper spells out the scenario. Thread A allocates the memory and assigns the pointer, and then it is suspended before the constructor runs. Thread B now arrives, sees a non-null pointer, skips the lock, and uses what is in effect garbage [S024]. Making the pointer `volatile` does not help; the authors show that even making the object and everything around it volatile does not order the ordinary accesses or give guarantees across processors [S024]. And on a multiprocessor the writes can also become visible to other cores in a different order than they were made [S024].

An analogy may help. A restaurant puts up the sign "table ready" before the waiter has actually laid the table. A guest who trusts the sign and walks straight in, without asking at the desk, sits down at an empty table. The desk is the lock, and the fast path never visits the desk.

Here is the deeper reason in today's vocabulary. The fast path reads the pointer without synchronization, so there is no happens-before relation between the writes made by the constructor and the reader that uses the object [S016]. C++03 had no memory model at all, so there was no way to express that relation portably. The 2004 paper already pointed in the right direction: on a multiprocessor the fix is a memory barrier, and, as Arch Robison remarked to the authors, you do not even need full barriers; an acquire barrier on the reading side and a release barrier on the writing side are enough [S024]. The paper's broader lesson was that thread safety cannot be bolted on by libraries alone when the language itself has no notion of threads [S024]. Its practical advice was modest: avoid the pattern, cache the pointer, initialize eagerly, and measure before you try to optimize away the cost of a lock [S024].

## What C++11 changed

C++11 provides the missing tool. Make the pointer a `std::atomic`. On the fast path, read it with an acquire load; when publishing the new object, write it with a release store; or simply use the default sequentially consistent atomics. Then double-checked locking is correct [S016]. The Core Guidelines' rule CP.111 describes exactly this conventional pattern with atomics [S010]. We will write it out on day twelve, when we study memory orders.

But the advice of CP.110 stands: do not write your own double-checked locking for initialization. Use a function-local static or `call_once`, which implement the fast path for you, correctly [S010, S016].

So remember the history in one sentence. The 2004 verdict that there is no portable fix was true for C++03, which had no memory model [S024]; it has not been true since C++11 [S016]. If you meet someone who says "double-checked locking can never work", they are quoting a correct paper about an older language.

## Recap

A `std::shared_mutex` lets many readers share with a `shared_lock` while writers take it exclusively with a `unique_lock` or `lock_guard`, and a reader that needs to wait must use `condition_variable_any` [S002, S003]. There is no in-place upgrade: release, lock exclusively, and re-check [S002]. `std::call_once` runs one active call, makes the others wait, retries after an exception, and publishes its results to the waiters [S002]. Function-local statics give the same once-only guarantee more simply, but only for the initialization, not for later use [S011, S013]. Old-style double-checked locking broke because the pointer could be published before the object was built; C++11 atomics can fix it, but prefer a static or `call_once` [S024, S016, S010].
