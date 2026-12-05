---
id: L04
title: "Deadlock: conditions, lock ordering and safe multi-locking"
subtopics: [ST06]
minutes: 60
prerequisites: [L03]
---
# Deadlock: conditions, lock ordering and safe multi-locking

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · a deadlocking program hits the Run limit (status `timeout` after 5 s; probed) · sources read 2026-12-04 [S002, S010, S014, S017, S026]

Locks remove data races and introduce a new failure: threads that wait for each other forever. Today you learn
to recognise the four ingredients of a deadlock and to remove one of them by design.

## Objectives
By the end you can:
1. **State** the four Coffman conditions and explain which design rule breaks which condition.
2. **Design** a lock order or lock hierarchy and enforce it at run time.
3. **Use** `std::scoped_lock` / `std::lock` when one operation needs several mutexes, including the self-transfer case.
4. **Apply** `try_lock` back-off and explain the livelock risk it brings.
5. **Spot** deadlocks caused by calling unknown code under a lock, and judge `recursive_mutex`.

## Theory

### Anatomy of a deadlock
McKenney's definition: a deadlock occurs when each member of a group of threads holds at least one lock while
waiting for a lock held by a member of the same group [S017]. Draw threads and locks as a graph ("thread waits
for lock", "lock held by thread"): every deadlock contains a **cycle** [S017]. The group can have **one**
member: a thread that tries to acquire a non-recursive lock it already holds deadlocks with itself [S017] (for
`std::mutex` that is also undefined behaviour [S002]).

Coffman, Elphick and Shoshani (1971) listed four conditions that must **all** hold [S026]:

| Condition | Meaning | Broken by |
|---|---|---|
| Mutual exclusion | a resource is held by one thread at a time | lock-free designs, read-only sharing |
| Hold and wait | a thread holds one resource while requesting another | acquire everything at once (`scoped_lock`), or back off with `try_lock` |
| No preemption | resources are released only voluntarily | (not available for mutexes) |
| Circular wait | a cycle of threads, each waiting for the next | a global lock order / hierarchy |

Preventing deadlock means designing so that at least one condition can never hold [S026]. In practice C++ code
breaks **circular wait** (ordering) or **hold and wait** (all-at-once or back-off).

The minimal deadlock, for reference only (do not run it: it hangs until the Run limit kills it):

```text
// Thread 1                          // Thread 2
std::lock_guard<std::mutex> a(m1);   std::lock_guard<std::mutex> b(m2);
std::lock_guard<std::mutex> b(m2);   std::lock_guard<std::mutex> a(m1);   // each waits for the other
```

This is CP.21's example: two threads locking two mutexes in opposite order [S010].

▶ Check: see L04-Q1, L04-Q2

### Lock ordering and hierarchies
The most important design rule: **define an order on all locks and never acquire them out of order** [S017].
Any consistent total order works:
- by **layer** (a lock in a higher layer may be held while taking a lower one, never the reverse);
- for many locks of the same type (accounts, table rows, tree nodes) by **address** or by a stable id [S017];
- locally per module, as long as modules never call each other while holding their locks the wrong way round
  (layered hierarchies) [S017].

An order is only as good as its enforcement. A cheap technique is a **hierarchical mutex** that records the
level of the lock each thread holds and throws when a thread tries to lock "upwards" (Example 2). The deadlock
then becomes a reproducible exception on the first wrong attempt, even in runs where the timing would not have
hung.

▶ Check: see L04-Q2

### Locking several mutexes in one operation
When one operation needs several mutexes at once (a transfer between two accounts), CP.21 says: use
`std::lock()` or `std::scoped_lock` [S010]. `std::scoped_lock lk(a.m, b.m);` locks all its mutexes with the same
deadlock-avoidance algorithm as `std::lock`, whatever order the callers pass them in [S002]. The algorithm is
**unspecified** ("an unspecified series of calls to lock, try_lock, and unlock") and does not use address order
[S002, S017]; you only rely on its promise, not on its method. If an exception is thrown while locking, the
already-locked mutexes are released [S002].

Two practical rules:
- `scoped_lock` solves the **single call site** that needs several locks. Across call sites (function A takes
  `m1` and later calls B which takes `m2`), you still need a documented order [S017, S010].
- Passing the **same** mutex twice (a transfer from an account to itself) locks it twice: undefined behaviour.
  Check `&from == &to` first [S002].

▶ Check: see L04-Q2

### try_lock and back-off; livelock
If an operation must take locks against the order (it learns which second lock it needs only after taking the
first), McKenney's **conditional locking** helps: take the out-of-order lock with `try_lock`; if it fails,
release what you hold, and retry from scratch [S017]. This breaks **hold and wait** [S026]. `std::try_lock(a, b,
...)` tries each lock in turn and returns the 0-based index of the first one it could not get, releasing the
ones it got; it returns −1 on success [S002].

The price: threads that keep backing off in lockstep can retry forever without progress, a **livelock** (busy, but
nobody advances) [S026, S017]. Randomised or exponential back-off makes livelock unlikely [S017]. Use back-off
only where an order is impossible; ordering is simpler and cheaper.

▶ Check: see L04-Q3

### Deadlocks you don't see in the code: unknown code and recursive locks
**CP.22: never call unknown code while holding a lock** (a callback, a virtual function, a user-supplied
lambda) [S010]. The callee may try to take the same lock (self-deadlock), take another lock in the wrong order,
or block for a long time. The usual fix: copy what you need under the lock, release it, then call out.

`std::recursive_mutex` lets the owning thread lock again; ownership ends after a matching number of unlocks
[S002]. Its typical use is member functions that call each other under the same lock [S002]. It removes the
self-deadlock but not lock-order deadlocks with *other* mutexes, its maximum depth is unspecified (`lock()`
throws `std::system_error` beyond it) [S002], and it hides the question "which invariant holds when I re-enter?".
A common alternative is to split each public function into a locking wrapper and a private helper that assumes
the lock is held **[unsourced design advice; not tested]**.

Dynamic tools can help: Clang's ThreadSanitizer also reports **lock-order inversions** (potential deadlocks)
on executed paths, not only data races [S014]. It is not available with MSVC [S013].

▶ Check: see L04-Q3

## Worked examples

### Example 1: transfers in both directions with `std::scoped_lock`
Two threads make 10,000 transfers of 1 in opposite directions. With `scoped_lock` there is no deadlock whatever
order the arguments arrive in, and the total is preserved. The self-transfer guard avoids locking one mutex
twice [S002].

```cpp
#include <iostream>
#include <mutex>
#include <thread>

struct Account {
    explicit Account(int b) : balance(b) {}
    std::mutex m;
    int balance;
};

bool transfer(Account& from, Account& to, int amount) {
    if (&from == &to) {
        return false;                          // the same mutex twice would be UB
    }
    std::scoped_lock lk(from.m, to.m);         // deadlock-free whatever the argument order
    from.balance -= amount;                    // no overdraft check: see the note below
    to.balance += amount;
    return true;
}

int main() {
    Account a(500), b(500);
    std::thread t1([&] { for (int i = 0; i < 10000; ++i) transfer(a, b, 1); });
    std::thread t2([&] { for (int i = 0; i < 10000; ++i) transfer(b, a, 1); });
    t1.join();
    t2.join();
    std::cout << "a=" << a.balance << " b=" << b.balance << " total=" << a.balance + b.balance << '\n';
    std::cout << "self transfer allowed: " << std::boolalpha << transfer(a, a, 5) << '\n';
}
```
Output:
```text
a=500 b=500 total=1000
self transfer allowed: false
```
Why no "refuse if the balance is too low" branch? With such a branch, whether a given transfer happens would
depend on how the two threads interleave, so the final balances would no longer be unique. Every transfer
happening exactly once is what makes this output fixed. Keep that rule for your own graded programs: **check
every branch that depends on timing**.

### Example 2: a hierarchical mutex that turns a wrong order into an exception
Each `HierarchicalMutex` has a level. A thread may only lock a mutex whose level is **lower** than the lowest level
it currently holds. Locking "upwards" throws at once, deterministically, instead of deadlocking only on unlucky
runs. (The per-thread bookkeeping uses `thread_local`, which is safe with plain threads.)

```cpp
#include <climits>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>

class HierarchicalMutex {
public:
    explicit HierarchicalMutex(int level) : level_(level) {}
    void lock() {
        if (level_ >= current_level) {
            throw std::logic_error("lock order violation: level " + std::to_string(level_) +
                                   " while holding level " + std::to_string(current_level));
        }
        m_.lock();
        previous_ = current_level;
        current_level = level_;
    }
    void unlock() {
        current_level = previous_;
        m_.unlock();
    }
private:
    std::mutex m_;
    const int level_;
    int previous_ = INT_MAX;
    static thread_local int current_level;
};
thread_local int HierarchicalMutex::current_level = INT_MAX;

HierarchicalMutex accounts_lock(200);          // higher layer
HierarchicalMutex audit_lock(100);             // lower layer

int main() {
    {
        std::lock_guard<HierarchicalMutex> hi(accounts_lock);
        std::lock_guard<HierarchicalMutex> lo(audit_lock);      // 200 -> 100: allowed
        std::cout << "accounts then audit: ok\n";
    }
    try {
        std::lock_guard<HierarchicalMutex> lo(audit_lock);
        std::lock_guard<HierarchicalMutex> hi(accounts_lock);   // 100 -> 200: violation
        std::cout << "never printed\n";
    } catch (const std::logic_error& e) {
        std::cout << "caught: " << e.what() << '\n';
    }
}
```
Output:
```text
accounts then audit: ok
caught: lock order violation: level 200 while holding level 100
```
`lock_guard` works with any type that has `lock()`/`unlock()`, so the hierarchy check costs one comparison per
lock. When the second `lock_guard` throws, the first is still destroyed, so `audit_lock` is released.

### Example 3: `std::try_lock` reports which lock it could not get
`main` holds `b`. The worker's first `std::try_lock(a, b)` must fail on index 1 (and release `a` again); only
after the worker has reported that does `main` release `b`, and the worker retries until it gets both. The
handshake uses `std::atomic<bool>::wait/notify` (day 7) so that the first attempt is guaranteed to see `b` held.

```cpp
#include <atomic>
#include <iostream>
#include <mutex>
#include <thread>

int main() {
    std::mutex a, b;
    std::atomic<bool> first_attempt_done{false};
    int first_result = 0;
    int retries = 0;

    b.lock();                                  // main holds b (released below, by main)
    std::thread worker([&] {
        first_result = std::try_lock(a, b);    // index of the lock that failed, -1 = got both
        first_attempt_done = true;
        first_attempt_done.notify_one();
        while (std::try_lock(a, b) != -1) {    // back off and retry
            ++retries;
            std::this_thread::yield();
        }
        std::lock_guard<std::mutex> la(a, std::adopt_lock);
        std::lock_guard<std::mutex> lb(b, std::adopt_lock);
        // ... work with both ...
    });
    first_attempt_done.wait(false);            // wait until the worker made its first attempt
    b.unlock();
    worker.join();
    std::cout << "first attempt failed on index " << first_result << '\n';
    std::cout << "worker eventually got both locks\n";
}
```
Output:
```text
first attempt failed on index 1
worker eventually got both locks
```
The number of `retries` depends on timing, so it is not printed. Note `std::adopt_lock`: the `lock_guard`s take
over mutexes that are already locked [S002].

## Common misconceptions
- **"A deadlock needs at least two threads."** One thread re-locking a non-recursive lock it holds is enough [S017].
- **"Any cycle-free code is deadlock-free, so I'll just be careful."** Without a documented, enforced order, a new call path creates the cycle [S017].
- **"`scoped_lock` makes the whole program deadlock-free."** It makes *its own* multi-lock safe; nested locks across functions still need an order [S002, S017].
- **"`std::lock` locks in address order."** Its algorithm is unspecified; rely only on "no deadlock among these mutexes" [S002, S017].
- **"`try_lock` back-off is always better than blocking."** It can livelock; prefer ordering [S017, S026].
- **"`recursive_mutex` fixes deadlocks."** Only same-thread re-locking; not lock-order cycles [S002].
- **"Calling a callback under my lock is fine, it's quick."** CP.22: unknown code may lock, block or re-enter [S010].

## Summary
- Deadlock = a cycle of threads each holding a lock and waiting for the next; one thread can deadlock alone [S017].
- All four Coffman conditions must hold; prevention breaks one, usually circular wait (ordering) or hold-and-wait [S026].
- One site, several mutexes → `std::scoped_lock`/`std::lock` (CP.21); never lock the same mutex twice (self-transfer) [S010, S002].
- Across sites → a global lock order or hierarchy, ideally enforced at run time [S017].
- `try_lock` back-off works but risks livelock; never call unknown code under a lock (CP.22); `recursive_mutex` only hides same-thread re-entry [S017, S010, S002].

## Check questions

### L04-Q1
- subtopic: ST06
- type: short
- difficulty: 1
- question: Making every thread acquire locks in one global order removes which of the four Coffman conditions?
- answer: Circular wait [S026, S017].
- accept: circular wait | the circular wait condition | circular-wait
- grading: 1 = circular wait; 0 = mutual exclusion, hold and wait, no preemption.

### L04-Q2
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: `void move_item(Shelf& from, Shelf& to)` locks `from.m` with one `lock_guard`, then `to.m` with a second one. Two threads call `move_item(s1, s2)` and `move_item(s2, s1)` at about the same time, many times. What can happen?
- options: A) It always deadlocks on the first call B) It may deadlock, depending on timing: each thread can hold its first mutex while waiting for the other's C) It never deadlocks because `lock_guard` releases on exceptions D) It never deadlocks because the threads lock different shelves first
- answer: B
- grading: 1 = B: opposite acquisition orders allow a cycle (CP.21), which forms only when both threads hold their first lock at the same time, so it hangs only on some runs [S010, S017]. Fix: `std::scoped_lock lk(from.m, to.m);` (and a self-transfer check) [S002]. A overstates it; C and D are irrelevant. 0 = any other option.

### L04-Q3
- subtopic: ST06
- type: explain
- difficulty: 3
- question: An `EventBus` keeps `std::vector<std::function<void(const Event&)>> handlers` guarded by `std::mutex m`. `publish()` locks `m` and calls every handler in a loop. One handler, on a certain event, calls `bus.subscribe(...)`, which also locks `m`. (a) What happens, and which guideline is violated? (b) Why is replacing `m` by a `std::recursive_mutex` a poor fix? (c) Give a better fix.
- answer: (a) The handler runs on the publishing thread while `m` is held; `subscribe` locks the same non-recursive `std::mutex` again: self-deadlock (UB for `std::mutex`) [S017, S002]. This violates CP.22, never call unknown code while holding a lock [S010]. (b) A recursive mutex makes the re-lock succeed, but `subscribe` then modifies `handlers` while `publish` is iterating over it (iterator invalidation), and it does nothing about handlers that take *other* locks in the wrong order or block for long [S002, S010]. (c) In `publish`, copy the handler list under the lock, release the lock, then call the handlers from the copy (CP.22, CP.43) [S010].
- grading: 1 = self-deadlock + CP.22, the iteration/ordering problem of the recursive fix, and copy-then-call-outside; 0.5 = two of the three; 0 = recommends recursive_mutex as the fix.
