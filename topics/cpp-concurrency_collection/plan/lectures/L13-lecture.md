---
id: L13
title: "Lock-free programming: CAS loops, a lock-free stack, progress guarantees, ABA and safe reclamation"
minutes: 18
sources: [S007, S010, S012, S016, S017, S020, S023]
---
## An honest start

Welcome to day thirteen. Yesterday gave you every memory order. Today we use the most powerful atomic operation, compare-and-swap, to build a data structure without any mutex. And we meet the two problems that make this hard: the ABA problem, and the question of when a node that was removed may safely be freed.

Let me give you the honest conclusion first, before any code. Core Guideline CP.100 says: don't use lock-free programming unless you absolutely have to [S010]. So why learn it? Because you will read such code in libraries and in reviews, you need to be able to judge it, and you need to know what the new C++26 reclamation tools are for. Think of today as learning to read a dangerous map, not as an invitation to walk through the minefield.

## compare-and-swap in C++

In C++ compare-and-swap is spelled `compare_exchange_strong` or `compare_exchange_weak`. Take `compare_exchange_strong` first. You call it on an atomic `a`, passing an `expected` value by reference and a `desired` value. It atomically compares the value in `a` with `expected`. If they are equal, it stores `desired`, which makes it a read-modify-write, and returns true. If they are not equal, it loads the current value of `a` into `expected` and returns false [S007]. That second half is very convenient: after a failure you already hold a fresh snapshot. The comparison is bitwise, like `memcmp` [S007].

The function takes two memory orders: one for success, which applies to the read-modify-write, and one for failure, which applies to what is then just a plain load. The failure order may not be stronger than the success order [S007].

The weak version may fail spuriously. It may return false even though the values were equal. The reason is hardware: some processors implement compare-and-swap with a pair of instructions called load-linked and store-conditional, and the store can fail for reasons unrelated to your value [S007]. So the rule is simple. Inside a loop, use weak: a spurious failure only costs one more iteration, and on such hardware weak can be cheaper. When you do not loop, when you just try once, use strong [S007].

## The CAS loop

With compare-and-swap you can make any update atomic. Say you want `x` to become `f` of `x`, for any function `f`. There are four steps: take a snapshot, compute the new value from the snapshot, try to publish it with compare-and-swap, and retry if another thread changed the value in between [S016][S023].

The lesson writes this as a small generic function called `fetch_update`. It takes an atomic and a function. It loads the current value into a local variable called `old`. Then it loops: while `compare_exchange_weak` of `old` and `f` of `old` fails, do nothing, because a failed exchange has already refreshed `old` with the current value, and the next iteration simply applies `f` again. When the exchange succeeds, the function returns the old value.

Two rules make this loop correct. First, `f` must be a pure function of its argument, because it may run several times. If `f` printed something or incremented another counter, those side effects would happen once per attempt. Second, the loop must work from a fresh `old` on every failure, and `compare_exchange` does that for you [S007]. For common cases the library already has `fetch_add` and its friends. C++26 adds `fetch_max` and `fetch_min` [S007]. On C++20 you write those as a CAS loop.

That is exactly the lesson's first example. A vector of four thousand integers is filled with a formula that produces values from minus seventeen upwards. An atomic `int` called `lowest` starts at one million. Four threads each scan a quarter of the data and fold every value into `lowest` by calling `fetch_update` with a lambda that returns the minimum of the current value and the element. The program prints lowest equals minus seventeen. The result does not depend on the interleaving, because minimum is associative and commutative. Notice what the program does not print: how many retries happened. That number depends on timing, so it can never be part of a deterministic answer.

## A lock-free stack

Now a real data structure. A lock-free stack is a singly linked list whose `head` is an atomic pointer to a node [S023].

Push works like this. Create a new node holding the value. Set its `next` to the current head. Then compare-and-swap the head from that `next` value to the new node. If another thread pushed in between, the exchange fails, the node's `next` is updated with the new head automatically, and we retry. Nobody else can see the new node before the successful exchange, so writing its fields needs no synchronization. But the successful exchange must be a release, so that a popping thread that acquires the head also sees the node's value [S007][S023].

Pop reads the head into `old`, then compare-and-swaps the head from `old` to `old`'s `next`. On success, the node `old` is ours. As on day nine, pop returns the value and removes it in one operation. Separate `top` and `pop` functions would create an interface race, where two threads both look at the same top and then both pop [S023].

## The hard part: freeing the node

So far this looks easy. The hard part is what to do with `old` after a successful pop. Another thread may have read the same `old` pointer a moment earlier, and may be just about to read `old`'s `next` field for its own exchange. If we delete `old` immediately, that read becomes a use-after-free [S023][S017].

The lesson names three simple, safe answers. The first: never free while threads run. Keep removed nodes in a retired list and free them only after all users have joined. That is correct, but memory grows while the structure is in use, and the "complete" stack in one of our sources simply leaks for this reason [S023]. The second: safe memory reclamation, with hazard pointers or RCU, which free a node once no reader can still hold it; we come to those at the end [S020]. The third: take the whole list at once. Exchanging the head with null, which McKenney's book calls `list_pop_all`, gives one thread exclusive ownership of every node it removed. Nobody else can be reading them, so it may delete them immediately [S017].

The lesson's second example uses the first answer. In phase one, four threads push a thousand values each. In phase two, four threads pop until the stack is empty. The pop function does not delete the node; it appends it to the calling thread's own retired list. Only after all poppers have joined does the main thread delete the retired nodes. So no thread can read a freed node, and because no address is reused while the threads run, the ABA problem, which we meet in a minute, cannot happen either. The program prints that it popped four thousand values with sum eight million two thousand. How the values were split between the four poppers changes from run to run, so the program prints only the totals.

## Progress guarantees

What does "lock-free" actually mean? It is a property of the progress a structure guarantees, not merely the absence of a mutex [S016]. McKenney lists the classes from strongest to weakest [S017].

Wait-free: every thread completes its operation in a finite number of its own steps.

Lock-free: at least one thread makes progress; others may retry, and even starve, indefinitely.

Obstruction-free: a thread makes progress if it runs in isolation, without contention.

And blocking, as with a mutex: a lock holder that gets suspended can stop everybody.

Our CAS-loop stack is lock-free but not wait-free. A compare-and-swap fails only because another thread's compare-and-swap succeeded, so the system as a whole always makes progress, but one unlucky thread may retry forever [S016][S017]. The practical value of lock-freedom is that suspending or descheduling one thread cannot stop the others [S016]. And a pop on an empty structure that returns "empty" does not break the guarantee [S016].

## When not to

Now the guidance on when not to do any of this. CP.100 says don't write lock-free code unless you absolutely must: it is hard to get right, the bugs appear rarely, and testing hardly finds them. Its own example is a compare-and-swap list insertion with an ABA bug [S010]. CP.101 and CP.102 add: distrust your combination of hardware and compiler, retest after every change, and study the literature [S010].

Lock-free is also not automatically faster. Every compare-and-swap needs exclusive ownership of the cache line, so a hot `head` pointer is contended just like a lock [S017]. Measure. A mutex with a short critical section often wins. And remember yesterday's point: default `seq_cst` atomics are the safe and simple exception to CP.100 [S010], and weaker orders are an optimization for later [S023].

## The ABA problem

Here is the classic trap. A compare-and-swap checks that the value is the same. It does not check that nothing happened [S017]. Picture a lock-free free list of buffers that are recycled. Its head points to buffer one, and buffer one's next is buffer two.

Thread one starts to take a buffer. It reads the head and the head's next, and is descheduled before it exchanges. Meanwhile other threads take buffers, use them, and put buffer one back as the head, so that the head holds the same address again, but the list behind it has changed completely.

Thread one resumes and executes its exchange: if head is still buffer one, set it to the next it read earlier. The comparison succeeds, because the value is equal, and the stale next value corrupts the list.

The lesson's third example replays an unlucky interleaving of this kind in a single thread, so that it happens every time, first with a plain index as the head and then with a head that packs a tag next to the index. Run it and compare what each half reports. Working out what the ABA problem is, step by step, and two ways to prevent it, is a check question of the lesson.

That second half shows the first fix: tagged pointers, also called version counters. You store a counter next to the pointer, increment it on every change, and compare the pair. After thread two's changes the tag differs, and thread one's exchange fails. This needs a compare-and-swap wide enough for both, or spare bits in the pointer. The second fix is not to reuse memory that a thread may still hold, and that is exactly what safe reclamation guarantees: a node cannot come back as "A" while thread one holds a protected pointer to it [S017][S020].

## Hazard pointers and RCU

C++26 adds two reclamation tools. They are not available on this course's compiler, so we discuss them as concepts only. Both make removal safe by deferring deletion: a removed node is retired, handed to the library, instead of being deleted [S020].

With hazard pointers, before a reader dereferences a shared pointer, it publishes that pointer in a hazard pointer that it alone owns, which says "don't reclaim this while I point at it". Then it re-checks that the object is still reachable. A retired object is reclaimed only after no hazard pointer has pointed to it continuously since before it was retired [S017][S020]. McKenney calls this an inside-out reference count [S017]. In the C++26 interface, your class derives from a base called `hazard_pointer_obj_base`, which gives it a `retire` function; a reader gets a hazard pointer from `make_hazard_pointer` and calls `protect` on the shared atomic pointer to get a protected pointer [S020]. A writer exchanges in a new object and calls `retire` on the old one, which is then freed later, when no hazard pointer protects it.

RCU stands for read-copy-update. Readers enter a cheap read-side section. A writer publishes a new version and retires the old one, and the old one is freed only after a grace period, when every reader that existed before the retirement has finished [S017][S020]. The C++26 names include `rcu_obj_base`, `rcu_retire` and `rcu_synchronize` [S020].

The proposal behind RCU compares three ways to protect readers: reference counting, hazard pointers and RCU [S020]. With reference counting, readers are slow and do not scale; with hazard pointers and RCU, readers are fast and scalable. Reference counting and hazard pointers keep the number of unreclaimed objects bounded, while with RCU it is unbounded. A traversal may have to retry with reference counting or hazard pointers if an object was deleted, but with RCU it never retries. And reclamation is fast with reference counting, but slow with the other two [S020].

Finally, the atomic shared pointer from yesterday is reference counting packaged for C++20. It is safe, but it is not lock-free on this course's MSVC, and readers contend on the shared count [S007][S012].

## Common misconceptions

Let me collect the misconceptions from the lesson, because they summarise the whole day.

"Lock-free means faster." Every compare-and-swap takes exclusive ownership of the cache line, and under contention a lock-free structure can be slower than a mutex [S017][S010].

"Lock-free means no thread can starve." Lock-free only promises that some thread makes progress. The promise that every thread progresses is wait-free [S017].

"`compare_exchange_weak` is a buggy version of strong." It may fail spuriously by design, and inside a loop that is harmless [S007].

"A successful compare-and-swap proves that nothing changed." It proves only that the value is equal again, and that is exactly the ABA problem [S017].

"After a successful pop I own the node, so I can delete it." Another thread may still be reading it. Deletion must be deferred, with a retired list, hazard pointers or RCU [S023][S020].

"RCU bounds memory." With RCU the number of unreclaimed objects is unbounded until a grace period ends [S020].

If you take one practical rule from today, take this one: when you review lock-free code, ask first who frees the nodes and when. If the answer is "right after the successful exchange", you have very probably found a use-after-free, and possibly an ABA bug as well [S023][S017].

## Recap

`compare_exchange` stores the new value on equality and otherwise loads the current value into `expected`; use weak inside loops and strong for a single try [S007]. A CAS loop of snapshot, compute, publish and retry makes any pure update atomic, and a lock-free stack is a compare-and-swap on its head, where the hard part is deciding when a popped node may be freed [S023]. Wait-free means everyone progresses, lock-free means someone progresses, and obstruction-free means progress when running alone [S017]. ABA happens because an equal value does not mean an unchanged structure; fix it with tags or with safe reclamation such as hazard pointers and RCU, and above all follow CP.100 [S017][S020][S010].
