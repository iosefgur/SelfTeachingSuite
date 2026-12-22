---
id: L05
title: "Condition variables in depth and a bounded blocking queue"
minutes: 18
sources: [S001, S003, S004, S010, S021, S022, S030, S031]
---
## Waiting without wasting

Welcome to the fifth lecture, the last one of the first week. So far our threads either worked independently or fought over locks. Today they wait for each other on purpose. One thread produces work, another consumes it, and when there is nothing to do, the consumer should sleep instead of spinning in a loop and burning a core. The tool for that is the condition variable. You have used it before in its simplest form. Today we look at why each rule of its protocol exists, and then we use it to build the workhorse of concurrent programs: a bounded blocking queue with a clean shutdown.

There are five parts. First, the protocol and the hole that each of its rules closes. Second, where and how to notify. Third, timed and interruptible waits. Fourth, the bounded queue itself. And fifth, a variant built from semaphores.

## Why each rule of the protocol exists

Let me state the protocol first, as cppreference describes it [S003]. The thread that changes something locks the mutex, changes the shared state while holding it, and then notifies the condition variable. The notification may come after the mutex has been released. The waiting thread holds a `std::unique_lock` on the same mutex, and waits with a predicate, that is, a small function that says whether the condition it waits for is now true. A wait with a predicate is exactly equivalent to a loop: while the predicate is false, wait. And `wait` does two things as one atomic step: it releases the mutex and puts the thread to sleep. When `wait` returns, the thread holds the mutex again [S003].

Now let us look at each piece and the hole it closes.

The predicate handles spurious wakeups. A wait is allowed to return even though nobody notified, so the thread must check the condition again before it trusts it [S003]. The predicate also handles a second situation that is not spurious at all: with several consumers, the item that woke you may already have been taken by someone else by the time you hold the mutex. Either way, you re-check.

Checking the predicate under the mutex, and going to sleep atomically, handles lost wakeups. A notification is not stored anywhere. If nobody is waiting at the moment it is sent, it simply vanishes. So picture the danger. The waiter checks the condition, finds it false, and is about to go to sleep. In that tiny window, another thread changes the state and notifies. The notification finds nobody waiting and is lost. Then the waiter goes to sleep, and sleeps forever, although the condition now holds [S022][S010]. The protocol makes that window impossible. The waiter checks while holding the mutex, and releases the mutex only as part of going to sleep. The modifier needs the same mutex to change the state. So the change cannot slip in between the check and the sleep.

That reasoning explains a rule that surprises many people. The shared state must be changed under the mutex even if it is an atomic variable. cppreference says it directly: "Even if the shared variable is atomic, it must be modified while owning the mutex to correctly publish the modification to the waiting thread." [S003] An atomic flag avoids a data race, but it does not close the lost-wakeup window. Only the mutex does.

Grimm also compares the condition variable with other ways to signal between threads. A promise and a future need no lock and no predicate, and they cannot suffer from spurious or lost wakeups, but they are one-shot: a future delivers one value, once. A condition variable can be reused for every item that passes through a queue, which is why it is the tool for today [S022].

The Core Guidelines compress all of this into one rule, CP.42: don't wait without a condition [S010]. Rainer Grimm makes the same point from the waiter's side: without a predicate, a notification sent before the receiver starts waiting is lost, and the program can hang [S022].

## Notify: under or after the lock, one or all

Should you call `notify` while still holding the lock, or after releasing it? Both placements are correct; the protocol explicitly allows notifying after the unlock [S003]. Notifying after unlocking has a small efficiency advantage. If you notify while holding the mutex, the woken thread may wake up only to block immediately on the mutex you still hold. Anthony Williams' well-known queue therefore releases the mutex first and then notifies [S030]. Notifying under the lock is also correct, and sometimes simpler to get right, for example when the condition variable itself might be destroyed right after the state change.

Then the choice between `notify_one` and `notify_all`. `notify_one` wakes one waiting thread; `notify_all` wakes all of them [S003]. The rule of thumb is this. If one state change lets exactly one waiter proceed, such as one item pushed into a queue, use `notify_one`. If a change may let many waiters proceed, or if waiters on the same condition variable wait for different conditions, as with a shutdown or "the queue is closed", use `notify_all`.

Here is a real bug from the history of Williams' queue that shows why these details matter. His first version notified only when the queue went from empty to non-empty. That sounds clever: why notify when someone is surely already awake? But with several consumers waiting, a burst of pushes woke only one of them, and items sat in the queue while the other consumers slept. His corrected version notifies on every push [S030].

## Timed and interruptible waits

Sometimes you do not want to wait forever. The functions `wait_for`, which takes a duration, and `wait_until`, which takes a point in time, both have predicate forms. And here is the key fact: they return the value of the predicate at the end. True means the condition holds. False means the time ran out and the condition is still false [S003]. Never read the return value as "I was notified" or "I was not notified". It tells you only about the condition.

The lesson's third example demonstrates this in a few lines. A thread locks a mutex and waits fifty milliseconds for a flag called `ready` that nobody will ever set. The wait returns false, and the program prints that the condition is false after `wait_for`.

There are two kinds of condition variable [S003][S001]. The plain `std::condition_variable` works only with a `std::unique_lock` on a `std::mutex`. The more general `std::condition_variable_any` works with any lockable type, for example a shared lock, and it has the overloads that take a stop token, which you used on day two. Prefer the plain one unless you need one of those features.

## A bounded blocking queue

Now we build the queue. Why bounded? Because a bounded queue gives producers back-pressure. When the queue is full, `push` waits, so a fast producer cannot flood memory while the consumers fall behind. P0260, the proposal for concurrent queues in the C++ standards committee, calls such a fixed-capacity queue a `buffer_queue` [S031]. The lesson's design is original code, built from the condition-variable protocol, from CP.42, from Williams' queue and from P0260 [S003][S010][S030][S031].

The class has five data members. A single mutex, which guards everything, in the spirit of keeping the mutex beside the data. A `std::deque` holding the items. The capacity. A flag called `closed`. And two condition variables, one called `not_full` and one called `not_empty`. Producers wait on the first, consumers on the second.

The `push` function locks the mutex and waits on `not_full` until there is room or the queue is closed. If it is closed, it returns false. Otherwise it appends the value, leaves the locked block, and calls `notify_one` on `not_empty`, because one new item can feed one consumer.

The `pop` function returns an optional value. It waits on `not_empty` under the lock, and it hands back an empty optional only in one situation, which the second design decision below names. Otherwise it takes the front item out, and afterwards calls `notify_one` on `not_full`, because one free slot can let one producer continue. Writing its waiting condition is the exercise of the lesson.

The `close` function sets the flag and wakes the waiters. Which wake-up call it uses, and why, is a question for you to answer after this lecture.

Three design decisions in this class deserve a name.

The first is combined operations. There is no trio of `empty`, `front` and `pop`, as in `std::queue`. With several consumers, such a trio has a gap between the calls in which another consumer can take the element, even if each call locks the mutex. Williams calls this kind of bug an interface race, and the cure is to check, read and remove in one operation under one lock [S030]. P0260 takes the same value-based approach for its proposed queues [S031]. Day nine returns to interface races in general.

Williams also points out an exception-safety detail hidden in the pop operation. His version copies the front element out to the caller before removing it from the queue. If that copy throws, the element is still in the queue instead of being lost. His interface paid for this with a reference parameter, which forces the element type to be default-constructible, and he suggests an optional-style return as the alternative [S030]. That is exactly the shape of our `pop`, which returns an optional. And because `push` notifies only after the item is safely in the queue, a push that throws wakes nobody for nothing [S030].

The second is close, then drain. After `close`, pushes fail, but items already in the queue are still delivered. `pop` reports "closed" only when the queue is closed and empty. These are exactly P0260's semantics [S031], and they make shutdown lossless. P0260 also offers non-waiting variants, a `try_push` that reports that the queue is full and a `try_pop` that reports that it is empty, so a caller can decide for itself what to do instead of blocking. Its bounded queue allocates memory only in its constructor, which makes its behaviour under load predictable [S031]. The producers finish, someone calls `close`, the consumers empty the queue and then exit.

The third is the reason for two condition variables. With only one, a `notify_one` after a push might wake a producer that is waiting for space, instead of a consumer. That wakeup is wasted, and the consumer who could have used it keeps sleeping. Separate condition variables let each `notify_one` reach the right side.

The lesson's first example puts the queue to work. The queue has a capacity of four. Three consumer threads loop, popping values and adding them to their own sum and their own count, until `pop` returns an empty optional. Two producers push the numbers one to fifty and fifty-one to a hundred. When both producers have been joined, main calls `close`, the consumers drain the queue and exit, and main joins them. Which consumer received which item depends on scheduling, so the program prints only the totals: one hundred items consumed, with a sum of five thousand and fifty. And a final push after close returns false.

## The semaphore variant

C++20 offers a compact alternative built from semaphores [S004][S021]. A semaphore is a counter. `acquire` decrements it, blocking while it is zero, and `release` increments it and wakes a waiter. You use two of them. One, called `slots`, starts at the capacity and counts free places. The other, called `items`, starts at zero and counts filled places. A producer acquires a slot, pushes the item under a mutex, and releases an item. A consumer acquires an item, pops under the mutex, and releases a slot.

Two properties make this work neatly. A semaphore remembers a `release` even if nobody is waiting yet, so there is no lost wakeup. And a semaphore has no owner, so any thread may release it, not only the one that acquired it [S004]. Note that the mutex is still needed, because the deque itself is not thread-safe. Grimm's measurements also found semaphores quick: in his ping-pong benchmark they were nearly as fast as atomic flags, and condition variables were the slowest of the mechanisms he compared [S021][S022]. Treat such numbers as one machine's results, not as a rule.

A few smaller details of the semaphore types are worth knowing [S004]. The template parameter of `counting_semaphore` is a least maximum value, a guaranteed minimum for the counter's range rather than its exact limit. A `binary_semaphore` is simply a counting semaphore with a maximum of one. And `try_acquire`, the version that never blocks, is allowed to fail spuriously, so a false result does not prove that the counter was zero. Notice the family resemblance with spurious wakeups: concurrent primitives often promise less than their names suggest, and the safe habit is to re-check the state you actually care about.

So why is the condition-variable version the course's default queue? Because closing is harder with semaphores. A thread blocked in `acquire` has no "closed" predicate to re-check; it just waits for the counter.

The lesson's second example runs the semaphore queue with one producer and one consumer and a capacity of three. The producer pushes the squares of one to twelve. With a single producer and a single consumer, first-in, first-out order is preserved, so the consumer receives the squares in order, from one, four, nine, up to one hundred and forty-four, and the output is fixed.

## Misconceptions to drop

Let me collect the beliefs this lesson corrects. A wait without a predicate is not fine even if you notify correctly; spurious and lost wakeups break it [S003][S010][S022]. An atomic flag still has to be modified while holding the mutex [S003]. Notify does not have to be called under the lock; either placement is correct [S003]. Notifying only when the queue becomes non-empty strands items when several consumers wait; notify on every push [S030]. A `wait_for` that returned false does not mean nobody notified; it means the condition was still false [S003]. And `close` should not throw away queued items; close-then-drain delivers them [S031].

## Recap

Predicate waits handle spurious wakeups and competing consumers, and changing the state under the same mutex prevents lost wakeups, even when the state is atomic. You may notify under or after the lock; use `notify_one` when one waiter can proceed, `notify_all` for shutdown or mixed conditions, and notify on every push. Timed waits and stop-token waits return the value of the predicate, not the reason they woke. The bounded queue uses one mutex, two condition variables, combined push and pop operations, and a `close` that lets consumers drain what is left. Semaphores give a compact variant without lost wakeups, but closing such a queue cleanly is harder.
