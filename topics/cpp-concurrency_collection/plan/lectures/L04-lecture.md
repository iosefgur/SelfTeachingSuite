---
id: L04
title: "Deadlock: conditions, lock ordering and safe multi-locking"
minutes: 18
sources: [S002, S010, S013, S014, S017, S026]
---
## Locks bring a new failure

Welcome to the fourth lecture. Yesterday we used locks to get rid of data races. Today we pay the bill. Locks introduce a new way for a program to fail: threads that wait for each other forever, while the processor sits idle and nothing ever happens again. That is a deadlock. The good news is that deadlocks have a precise anatomy, and once you know it, you can design them out instead of hunting them later.

There are five parts. First, what a deadlock is and the four conditions it needs. Second, lock ordering and lock hierarchies. Third, locking several mutexes in one operation. Fourth, try-lock with back-off, and its own failure called livelock. And fifth, deadlocks that hide in code you cannot see, such as callbacks and recursive locks.

## Anatomy of a deadlock

Paul McKenney gives a crisp definition. A deadlock occurs when each member of a group of threads holds at least one lock while waiting for a lock held by a member of the same group [S017]. It helps to draw a picture. Draw threads and locks as dots. Draw an arrow from a thread to the lock it is waiting for, and from a lock to the thread that holds it. Every deadlock shows up in that picture as a cycle [S017].

Notice that the group can have just one member. A thread that tries to acquire a non-recursive lock that it already holds waits for itself, forever [S017]. For `std::mutex` that is, as we saw yesterday, also undefined behaviour [S002].

The textbook minimal deadlock needs two threads and two mutexes, call them m1 and m2. Thread one locks m1 and then tries to lock m2. Thread two locks m2 and then tries to lock m1. If both manage their first lock before either gets its second, each waits for the other, and neither will ever let go. The Core Guidelines use exactly this example in rule CP.21 [S010]. The lesson shows it only as text, and for good reason: if you ran it in the Study App, it would hang until the run time limit stops it.

In 1971, Coffman, Elphick and Shoshani described four conditions that must all hold at the same time for a deadlock to happen [S026]. Let us go through them, together with what breaks each one.

The first is mutual exclusion: a resource can be held by only one thread at a time. You break it with designs that do not need exclusive access, such as read-only sharing or lock-free data structures.

The second is hold and wait: a thread holds one resource while it requests another. You break it by acquiring everything at once, or by backing off: if you cannot get the next lock, give up the ones you hold.

The third is no preemption: resources are released only voluntarily. Nobody can take a mutex away from the thread that holds it, so for mutexes this condition cannot be broken.

The fourth is circular wait: a cycle of threads, each waiting for a resource that the next one holds. You break it with a global lock order, also called a lock hierarchy [S026].

Preventing deadlock means designing your program so that at least one of the four can never hold [S026]. In practice, C++ code breaks circular wait, by ordering, or hold and wait, by locking everything at once or by backing off. There are other strategies in the literature, for example detecting deadlocks and recovering from them, or simply ignoring the problem, which is half-jokingly called the ostrich algorithm [S026], but prevention is what this course uses. There is also avoidance, where a scheduler such as the classic Banker's algorithm refuses requests that could lead to a deadlock, but it needs advance knowledge of what every thread will request, which ordinary programs do not have [S026].

## Lock ordering and hierarchies

The single most important design rule against deadlock is this: define an order on all your locks, and never acquire them out of order [S017]. If every thread takes locks in the same order, no cycle can form, because a cycle would need some thread to go backwards.

Any consistent order works, and McKenney lists the common choices [S017]. You can order by layer: a lock in a higher layer of your program may be held while taking a lock in a lower layer, never the reverse. When you have many locks of the same type, such as one per bank account, one per table row or one per tree node, you can order them by address or by a stable identifier. And you can keep orders local to each module, as long as modules never call each other while holding their locks the wrong way round, which is called a layered hierarchy [S017].

McKenney's list of strategies goes further than ordering, and two more of them are worth hearing. One is to acquire all the locks an operation needs at the very beginning, before doing any work, which is the idea behind `scoped_lock`, coming up in a moment. The other is the simplest of all: design so that a thread never holds more than one lock at a time. Such a thread never waits for a lock while holding another, so hold and wait can never happen [S017][S026]. That rule is often achievable with the advice from yesterday: copy what you need under one lock, release it, and only then take the next.

But an order that exists only in a comment is only as good as its enforcement. Someone adds a new call path next year, and the cycle is back. A cheap enforcement technique is the hierarchical mutex, which the lesson's second example builds. Each such mutex is given a numeric level. The class remembers, separately for each thread, the level of the lowest lock that thread currently holds, using a `thread_local` variable. A thread may only lock a mutex whose level is lower than that. If it tries to lock upwards, the `lock` function throws an exception immediately, before it ever touches the real mutex. When the lock is released, the previous level is restored.

In the example, there is an accounts lock at level two hundred, a higher layer, and an audit lock at level one hundred, a lower layer. First the program takes the accounts lock and then the audit lock: two hundred down to one hundred is allowed, and it prints "accounts then audit: ok". Then it tries the other order, audit first and accounts second. The second lock throws, and the program prints that it caught a lock order violation: level two hundred while holding level one hundred. Because the class has `lock` and `unlock` functions, it works with an ordinary `lock_guard`, and when the second guard throws, the first one is still destroyed properly, so the audit lock is released.

The beauty of this technique is that the deadlock becomes a reproducible exception on the very first wrong attempt, even in runs where the timing would never actually have hung. The cost is one comparison per lock.

## Locking several mutexes in one operation

Sometimes one operation genuinely needs several mutexes at once. The standard example is a transfer between two bank accounts, each with its own mutex. For exactly this case, CP.21 says: use `std::lock` or `std::scoped_lock` [S010]. When you construct a `scoped_lock` with two mutexes, it locks both using the same deadlock-avoidance algorithm as `std::lock`, regardless of the order in which callers pass them [S002]. If one thread calls transfer from a to b, and another from b to a, they still cannot deadlock.

How does it do that? The standard deliberately does not say. The algorithm is described only as an unspecified series of calls to lock, try-lock and unlock, and it does not use address order [S002][S017]. You rely on its promise, not on its method. One more guarantee: if an exception is thrown while locking, the mutexes already locked are released again [S002].

Two practical rules come with it. First, `scoped_lock` solves the problem for a single call site that needs several locks. It does nothing across call sites. If function A takes m1 and later calls function B, which takes m2, you are back to needing a documented order [S017][S010]. Second, watch out for passing the same mutex twice. Think of a transfer from an account to itself. Then both arguments name the same mutex, it gets locked twice, and that is undefined behaviour. So check whether the two accounts are the same object first [S002].

The lesson's first example does exactly this. Two accounts start with five hundred each. One thread makes ten thousand transfers of one from a to b; another thread makes ten thousand transfers of one from b to a. The transfer function returns false right away if both arguments are the same account. Otherwise it takes a `scoped_lock` on both mutexes and moves the money. At the end the program prints that a and b both hold five hundred and the total is one thousand, and that a self-transfer is not allowed.

The lesson adds a design remark about that example. The transfer has no "refuse if the balance is too low" branch. Why not? Because with such a branch, whether a given transfer happens would depend on how the two threads interleave, so the final balances would no longer be fixed. Every transfer happening exactly once is what makes the output deterministic. That is a good habit for any program whose output is checked: look for every branch whose outcome depends on timing.

## Try-lock, back-off and livelock

Sometimes you cannot follow the order. Typically, an operation learns which second lock it needs only after it has taken the first one, and that second lock comes earlier in the order. McKenney calls the remedy conditional locking [S017]. Take the out-of-order lock with try-lock, which does not wait. If it succeeds, fine. If it fails, release everything you hold and start again from scratch. This breaks the hold and wait condition, because you never wait while holding [S026].

The standard library helps with a function also called `std::try_lock`, taking several lockables. It tries each one in turn. On success, it returns minus one and you hold them all. On failure, it releases the ones it already got and returns the zero-based index of the first one it could not get [S002].

The lesson's third example shows that behaviour. The main thread locks mutex b. A worker calls try-lock on a and b together. It gets a, fails on b, releases a, and returns index one. The worker records that number and signals main through an atomic flag with wait and notify, which we study on day seven. Only after that signal does main release b, so the first attempt is guaranteed to see b held. The worker then retries in a loop, yielding between attempts, until it gets both. It hands them to two `lock_guard`s using `adopt_lock`, which means "this mutex is already locked, just take over the unlocking" [S002]. The program prints that the first attempt failed on index one and that the worker eventually got both locks. How many retries it needed depends on timing, so that number is not printed.

Back-off has a price, though. Imagine two threads that back off in perfect lockstep. Each takes its first lock, fails on the second, releases, and tries again, at exactly the same moments, forever. Both are busy, but neither ever makes progress. That is called a livelock [S026][S017]. The term goes back to the nineteen-seventies, and it is usually described as a special case of starvation: the threads keep changing state in response to each other, yet none of them gets anywhere [S026]. Randomized or exponential back-off, where each thread waits a little longer and a little differently after every failure, makes livelock unlikely [S017]. Still, use back-off only where an order is impossible. Ordering is simpler and cheaper.

## Deadlocks you do not see in the code

Some deadlocks hide in code you did not write. Rule CP.22 says: never call unknown code while holding a lock [S010]. Unknown code means a callback, a virtual function, or a lambda handed to you by a user. You have no idea what it does. It may try to take the same lock you hold, and deadlock with you. It may take another lock in the wrong order. Or it may simply block for a long time while everyone else waits for your lock. The usual fix is simple: under the lock, copy whatever you need; then release the lock; then call out.

What about `std::recursive_mutex`? It allows the owning thread to lock it again, and ownership ends only after a matching number of unlocks [S002]. Its typical use is member functions that call each other while holding the same lock [S002]. It does remove self-deadlock. But it does nothing about lock-order cycles with other mutexes. Its maximum nesting depth is unspecified, and beyond that depth `lock` throws a `std::system_error` [S002]. And it hides an important design question: when I re-enter, which invariants actually hold at that moment? So a recursive mutex is not a cure for deadlocks; at most it treats one symptom.

Finally, tools can help. Clang's ThreadSanitizer, which we met yesterday as a race detector, also reports lock-order inversions, that is, potential deadlocks, on the paths that your tests actually execute [S014]. As with races, it is not available with Microsoft's compiler [S013].

## Misconceptions to drop

Let me collect the beliefs this lesson corrects. A deadlock does not need two threads; one thread re-locking a non-recursive lock it holds is enough [S017]. Being careful is not a lock order; without a documented and enforced order, a new call path creates the cycle [S017]. `scoped_lock` does not make the whole program deadlock-free; it makes its own multi-lock safe, while nested locks across functions still need an order [S002][S017]. `std::lock` does not lock in address order; its algorithm is unspecified [S002][S017]. Try-lock with back-off is not always better than blocking, because it can livelock [S017][S026]. A recursive mutex fixes only same-thread re-locking, not lock-order cycles [S002]. And calling a callback under your lock is not fine just because it is quick [S010].

## Recap

A deadlock is a cycle of threads, each holding a lock and waiting for a lock held by the next, and a single thread can deadlock with itself. All four Coffman conditions must hold, and prevention breaks one of them, usually circular wait through ordering, or hold and wait through locking everything at once. When one call site needs several mutexes, use `std::scoped_lock` or `std::lock`, and never pass the same mutex twice, as in a transfer to oneself. Across call sites you need a global lock order or hierarchy, ideally enforced at run time like the hierarchical mutex. Try-lock with back-off works but risks livelock, unknown code must never run under your lock, and a recursive mutex only hides same-thread re-entry.
