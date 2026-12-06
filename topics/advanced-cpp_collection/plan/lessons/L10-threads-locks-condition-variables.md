---
id: L10
title: "Threads, locks and condition variables (condensed)"
subtopics: [ST18, ST19, ST20]
minutes: 45
prerequisites: [L01, L06]
---
# Threads, locks and condition variables (condensed)

The prior course covered the basics. `std::thread` starts running when it is constructed, a `std::mutex` must be held while shared data is touched, and a data race is undefined behaviour [S013]. This lesson covers the next level. We let the library join and cancel threads, we take several locks without deadlocking, and we wait for a condition without races. All example outputs are totals or fixed messages, so they never depend on how the threads are scheduled.

## Objectives
By the end you can:
- **replace** a `std::thread` plus a hand-made stop flag with `std::jthread` and `std::stop_token`, and **explain** what cooperative cancellation does and does not do;
- **apply** `std::scoped_lock` to take several mutexes without deadlock, and **explain** why a fixed lock order in the source code can still deadlock;
- **state** the lock guidelines (no second lock while holding one, no user code under a lock, global order, lock hierarchy, named guards);
- **write** a condition-variable wait with a predicate and **explain** why it needs one;
- **redesign** a racy `empty()`/`front()`/`pop()` interface into `try_pop` / `wait_and_pop`.

## Theory

### 1. `std::jthread`: a thread that cleans up after itself (≈ 5 min)
If a `std::thread` is still *joinable* when it is destroyed, its destructor calls `std::terminate`. It does not join the thread and it does not detach it [S016]. So every early return or exception between creating the thread and calling `join()` crashes the program. C++20 adds `std::jthread`, whose destructor **requests stop and then joins** [S016]. It also owns a `std::stop_source`. If the callable's first parameter is a `std::stop_token`, the `jthread` passes in a token connected to that source [S016].

The Core Guidelines push in the same direction. CP.26 says not to `detach()` a thread, and CP.24–CP.25 say a thread should not outlive the data it uses, which is easiest when a scoped owner joins it [S013]. A `jthread` created as a local or a member is exactly that kind of scoped owner.

Destruction order still matters. Members are destroyed in reverse order of declaration. A `jthread` member that uses other members should therefore be declared **last**, so it is joined while those members still exist. The pool in L11 relies on this.

▶ Check: L10-Q1

### 2. Cooperative cancellation: `stop_source`, `stop_token`, `stop_callback` (≈ 5 min)
`request_stop()` only sets a flag in the shared stop state. It does **not** kill, pause or interrupt the thread [S016]. The worker decides when to stop by checking `stop_requested()` at its own *interruption points* [S003][S016]. Williams built the same mechanism by hand for C++17 (a per-thread flag checked at interruption points). The hard part was waking a thread that is blocked in a condition-variable wait [S003]. C++20 solves that part in the library:
- `std::stop_callback cb(token, f)` registers `f`. When a stop is requested, `f` runs in the thread that called `request_stop()`. If the stop was already requested when `cb` is constructed, `f` runs immediately in the constructing thread [S016].
- `std::condition_variable_any::wait(lock, token, pred)` returns when `pred()` is true **or** a stop is requested, and its result is `pred()` [S016]. A blocked waiter therefore wakes up when you cancel it.

▶ Check: L10-Q2, L10-Q3

### 3. Locks, and why a fixed order is not enough (≈ 5 min)
Quick recap of the RAII locks. `lock_guard` locks one mutex for a scope. `unique_lock` can also defer, unlock early and move ownership, and condition variables need it. `scoped_lock` (C++17) locks **any number** of mutexes at once with a deadlock-avoidance algorithm, and class template argument deduction (CTAD) deduces their types [S016][S001].

A deadlock is a **wait cycle**: each thread holds something the next one is waiting for [S001]. The obvious fix is "always lock in the same order". But if the order depends on the **arguments**, it is not a global order. Take a `swap(a, b)` that locks `a.m` then `b.m`. If one thread calls `swap(x, y)` while another calls `swap(y, x)`, each thread holds one mutex and waits for the other [S001]. Here is the broken version (fragment):

```cpp
void transfer(Account& from, Account& to, int amount) {
    std::lock_guard<std::mutex> l1(from.m);   // thread A locks x.m, thread B locks y.m ...
    std::lock_guard<std::mutex> l2(to.m);     // ... then each waits for the other: deadlock
    from.balance -= amount;
    to.balance += amount;
}
```

The fix is to acquire both mutexes as one operation: `std::scoped_lock lock(from.m, to.m);` [S001][S016]. CP.21 says the same thing: use `std::lock()` or `std::scoped_lock` to acquire multiple mutexes [S013].

▶ Check: L10-Q5

### 4. Lock guidelines (≈ 5 min)
Williams condenses deadlock avoidance into four practical rules [S001]:
1. Do not take a second lock while you hold one. If you need two, take them together.
2. Do not call **user-supplied code** while you hold a lock, such as callbacks, virtual functions or operations of a template parameter `T`. You do not know what that code locks, so it can close a cycle or re-enter your own mutex. The Core Guidelines say the same in CP.22 [S013].
3. If you cannot take the locks together, take them in the same **global** order everywhere.
4. Consider a **lock hierarchy**. Give each mutex a level, and let a thread lock only mutexes with a lower level than any it already holds. A wrapper checks this at run time, so a wrong order fails every time instead of deadlocking once in a million runs [S001].

The guidelines also cover the mechanics [S013]. Never call bare `lock()`/`unlock()`; use RAII (CP.20). **Name** your guards (CP.44): `std::scoped_lock{m};` without a name creates a temporary that unlocks at the end of the statement. Put the mutex next to the data it protects (CP.50). The same cycle rule applies to waits that are not locks. Two threads that each `join()` the other never finish, and you should never wait for a thread while holding a lock it needs [S001].

▶ Check: L10-Q7

### 5. Condition variables: wait for a *condition*, not for a notification (≈ 5 min)
A `std::condition_variable` works with `std::unique_lock<std::mutex>`. `wait(lock, pred)` behaves like `while (!pred()) wait(lock);`. It re-checks the predicate after every wake-up, because `wait` can return **spuriously**, without any notification [S016][S001]. CP.42 says it directly: do not wait without a condition [S013]. The predicate also fixes the *lost wake-up* problem. If the notification came before the waiter started waiting, the predicate is already true and the waiter never blocks.

Use this protocol for the notifying side [S016][S001]:
1. lock the mutex, **change the shared state**, unlock;
2. call `notify_one()` (one waiter can make progress) or `notify_all()` (all waiters must re-check, e.g. on shutdown or "closed").

Notifying without changing state under the mutex is a bug. The waiter can check the predicate, miss the change and sleep forever [S016].

▶ Check: L10-Q8

### 6. Interface races: `empty()` then `pop()` (≈ 5 min)
Suppose every member function of a queue locks the mutex internally. The interface can still be racy. With two consumers, `if (!q.empty()) { v = q.front(); q.pop(); }` can fail because the other consumer may take the last element between the calls. The answer `empty()` gave stopped being true when the call returned [S001]. Locking each call does not help, because the race is in the **sequence** of calls. The fix is to change the interface so that the check and the action happen under one lock [S001]:
- `bool try_pop(T& out)` or `std::optional<T> try_pop()`: returns immediately, empty or not;
- `T wait_and_pop()`: blocks on the condition variable until an element is present.

The mutex and the condition variable live inside the queue, next to the data (CP.50) [S013][S001].

▶ Check: L10-Q10

## Worked examples

### Example 1: `jthread` with cooperative stop and a stop callback
The worker loops until a stop is requested. The iteration count depends on timing, so it is never printed. The callback prints once, in `main`, which is the thread calling `request_stop()` [S016].

```cpp
#include <chrono>
#include <iostream>
#include <stop_token>
#include <thread>

int main() {
    bool cleanExit = false;      // written by the worker, read by main after join
    long long iterations = 0;    // never printed: depends on timing

    std::jthread worker([&](std::stop_token st) {
        while (!st.stop_requested()) {   // interruption point
            ++iterations;                // "work"
            std::this_thread::yield();
        }
        cleanExit = true;                // the worker cleans up and leaves on its own
    });

    std::stop_callback onStop(worker.get_stop_token(), [] {
        std::cout << "stop callback ran\n";  // runs in the thread that calls request_stop
    });

    std::this_thread::sleep_for(std::chrono::milliseconds(10));
    worker.request_stop();   // sets the flag and runs the callbacks; kills nothing
    worker.join();           // the destructor would also join
    std::cout << (cleanExit ? "worker stopped\n" : "still running?\n");
}
```
Output:
```text
stop callback ran
worker stopped
```

### Example 2: two accounts, opposite transfers, no deadlock
Each thread moves 1 unit 1000 times in opposite directions. With the `lock_guard` fragment from section 3 this program can hang. `scoped_lock` makes it safe [S001][S016].

```cpp
#include <iostream>
#include <mutex>
#include <thread>

struct Account {
    std::mutex m;        // CP.50: the mutex sits next to the data it guards
    int balance = 0;
};

void transfer(Account& from, Account& to, int amount) {
    std::scoped_lock lock(from.m, to.m);   // both or neither: no wait cycle
    from.balance -= amount;
    to.balance += amount;
}

int main() {
    Account a, b;
    a.balance = 1000;
    b.balance = 1000;
    {
        std::jthread t1([&] { for (int i = 0; i < 1000; ++i) transfer(a, b, 1); });
        std::jthread t2([&] { for (int i = 0; i < 1000; ++i) transfer(b, a, 1); });
    }   // both threads joined here
    std::cout << "total=" << a.balance + b.balance << '\n';
    std::cout << "no deadlock\n";
}
```
Output: `total=2000` then `no deadlock`.

### Example 3: a blocking queue with `close()`
`push` changes state under the mutex and then notifies one waiter. `close` uses `notify_all`, because every waiter must see the queue is closed. `wait_and_pop` returns `std::nullopt` once the queue is closed and empty [S001][S016].

```cpp
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <thread>

template <class T>
class BlockingQueue {
public:
    void push(T value) {
        {
            std::scoped_lock lock(m_);
            q_.push(std::move(value));    // 1. change state under the mutex
        }
        cv_.notify_one();                 // 2. then notify
    }
    void close() {
        { std::scoped_lock lock(m_); closed_ = true; }
        cv_.notify_all();                 // every waiter must re-check
    }
    std::optional<T> wait_and_pop() {     // check + take under ONE lock
        std::unique_lock lock(m_);
        cv_.wait(lock, [this] { return !q_.empty() || closed_; });
        if (q_.empty()) return std::nullopt;   // closed and drained
        T value = std::move(q_.front());
        q_.pop();
        return value;
    }
private:
    std::mutex m_;
    std::condition_variable cv_;
    std::queue<T> q_;
    bool closed_ = false;
};

int main() {
    BlockingQueue<int> q;
    long long sum = 0;
    {
        std::jthread consumer([&] { while (auto v = q.wait_and_pop()) sum += *v; });
        std::jthread producer([&] {
            for (int i = 1; i <= 100; ++i) q.push(i);
            q.close();
        });
    }   // producer joined, then consumer joined
    std::cout << "sum=" << sum << '\n';
}
```
Output: `sum=5050`.

### Example 4: interrupting a blocked wait with a stop token
Nobody ever sets `dataReady`. Without the stop token, this worker would sleep forever and the `jthread` destructor would hang. With `condition_variable_any::wait(lock, token, pred)`, the stop request wakes the wait and `wait` returns `false` [S016].

```cpp
#include <chrono>
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <stop_token>
#include <thread>

int main() {
    std::mutex m;
    std::condition_variable_any cv;
    bool dataReady = false;            // never set in this demo

    std::jthread worker([&](std::stop_token st) {
        std::unique_lock lock(m);
        const bool gotData = cv.wait(lock, st, [&] { return dataReady; });
        std::cout << (gotData ? "got data\n" : "woken by stop\n");
    });

    std::this_thread::sleep_for(std::chrono::milliseconds(20));
    worker.request_stop();             // no notify needed: the wait observes the token
}
```
Output: `woken by stop`. The output is the same if `request_stop()` comes before the worker reaches `wait`, because `wait` checks the token first.

## Common misconceptions
- **"`jthread` stops threads forcibly."** It only *requests* a stop. A worker that never checks its token is joined only after it finishes on its own [S016][S003].
- **"A fixed lock order in my code is always a global order."** Not when the order comes from arguments. `transfer(a, b)` and `transfer(b, a)` lock in opposite orders [S001].
- **"`if (!q.empty()) q.pop()` is safe because `empty()` locks."** Each call is safe on its own. The *sequence* is the race, so the interface has to be changed [S001].
- **"Notify without changing the state under the mutex is fine."** The waiter can miss the change and sleep forever. Change the state under the lock, then notify [S016].
- **"`wait` without a predicate is OK if I always notify."** Spurious wake-ups and notifications that arrive before the wait both break it (CP.42) [S013][S001].

## Summary
- `std::thread` terminates the program if destroyed while joinable. `std::jthread` requests stop and joins. Never detach (CP.26) [S016][S013].
- Cancellation is cooperative: `request_stop` sets a flag. Workers check `stop_requested`, `stop_callback` reacts once, and `condition_variable_any` waits can be interrupted [S016].
- Take several mutexes with `std::scoped_lock`. An order that depends on arguments is not a global order [S001][S016].
- Under a lock, do not take a second lock or call user code. Use RAII guards and name them, and keep the mutex next to its data (CP.20–CP.22, CP.44, CP.50) [S013][S001].
- Always `wait(lock, pred)`. Change the state under the mutex, then notify. Merge check-and-act into `try_pop`/`wait_and_pop` [S016][S001].

**Further depth:** `cpp-concurrency` lessons L02–L05 treat thread ownership, mutexes, deadlock and condition variables in full.

## Check questions

### L10-Q1
- subtopic: ST18
- type: true-false
- difficulty: 1
- question: If a `std::thread` object is destroyed while it is still joinable, its destructor joins the thread, so the program simply waits for it.
- answer: False
- grading: 1 = False, because destroying a joinable `std::thread` calls `std::terminate` (only `std::jthread` joins in its destructor) [S016]. 0 = True.

### L10-Q2
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: A worker runs in a `std::jthread` and checks its `std::stop_token` in its loop. What does `worker.request_stop()` do?
- options: A) Kills the worker thread immediately B) Sets the shared stop state so `stop_requested()` returns true and runs registered stop callbacks; the worker exits when it next checks C) Pauses the worker until `join()` is called D) Throws an exception inside the worker thread
- answer: B
- grading: 1 = B: cancellation is cooperative. The request sets a flag and invokes callbacks, and the worker decides when to stop [S016][S003]. A and D describe forced or asynchronous interruption, which C++ does not provide. C is invented.

### L10-Q3
- subtopic: ST18
- type: short
- difficulty: 1
- question: A `std::jthread` passes its stop token to the callable automatically if the callable's first parameter has a certain type. Which type?
- answer: `std::stop_token`
- accept: std::stop_token | stop_token
- grading: 1 = `std::stop_token` [S016]; 0.5 = "a stop token" without the type; 0 = `stop_source`, `bool`, `atomic<bool>`.

### L10-Q4
- subtopic: ST18
- type: exercise
- difficulty: 2
- language: cpp
- question: This program uses a `std::thread` and a hand-made `std::atomic<bool>` flag. Rewrite it with `std::jthread` and the `std::stop_token` the thread passes to its callable. Remove the hand-made flag. The program must print `stopped` after the worker has finished.
  ```cpp
  std::atomic<bool> quit{false};
  int ticks = 0;
  std::thread worker([&] { while (!quit) { ++ticks; std::this_thread::yield(); } });
  quit = true;
  worker.join();
  std::cout << "stopped\n";
  ```
- starter:
  ```cpp
  #include <iostream>
  #include <stop_token>
  #include <thread>

  int main() {
      int ticks = 0;
      // TODO: std::jthread whose callable takes a std::stop_token
      // TODO: request the stop, wait for the worker
      (void)ticks;
      std::cout << "stopped\n";
  }
  ```
- expected:
  ```
  stopped
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <stop_token>
  #include <thread>

  int main() {
      int ticks = 0;   // only the worker touches it until join
      std::jthread worker([&ticks](std::stop_token st) {
          while (!st.stop_requested()) {
              ++ticks;
              std::this_thread::yield();
          }
      });
      worker.request_stop();   // cooperative: the loop sees it at its next check
      worker.join();           // (the destructor would also join)
      std::cout << "stopped\n";
  }
  ```
- answer: The callable takes `std::stop_token st` and loops on `!st.stop_requested()`. `main` calls `worker.request_stop()` and joins (or lets the destructor do it). The hand-made atomic flag is gone [S016].
- grading: 1 = jthread + stop_token parameter, no extra flag, stop requested before join, prints `stopped`; 0.5 = uses jthread but keeps the atomic flag, or relies on the destructor without understanding that it requests stop first; 0 = detaches, or the loop never ends.

### L10-Q5
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: `void swapBox(Box& a, Box& b) { std::lock_guard<std::mutex> la(a.m); std::lock_guard<std::mutex> lb(b.m); /* swap contents */ }`. Every call locks "first argument, then second argument". Thread 1 repeatedly calls `swapBox(x, y)` while thread 2 repeatedly calls `swapBox(y, x)`. What can happen?
- options: A) Nothing bad: every call locks in the same order, so there is a global order B) A deadlock: thread 1 can hold `x.m` and wait for `y.m` while thread 2 holds `y.m` and waits for `x.m` C) A data race on the box contents, but never a deadlock D) `std::terminate`, because a mutex is locked twice by the same thread
- answer: B
- grading: 1 = B: the order comes from the arguments, so the two threads lock in opposite orders and form a wait cycle. The fix is `std::scoped_lock la(a.m, b.m);` [S001][S016]. A is the "fixed order in code" misconception. C is wrong because both accesses are locked. D is wrong because each thread locks two different mutexes.

### L10-Q6
- subtopic: ST19
- type: exercise
- difficulty: 2
- language: cpp
- question: The starter can deadlock, because `transfer` locks `from` then `to` and the two threads call it with opposite arguments. Fix `transfer` with a single `std::scoped_lock` so the program always finishes and prints the total.
- starter:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>

  struct Account {
      std::mutex m;
      int balance = 100;
  };

  void transfer(Account& from, Account& to, int amount) {
      std::lock_guard<std::mutex> l1(from.m);
      std::lock_guard<std::mutex> l2(to.m);   // possible deadlock
      from.balance -= amount;
      to.balance += amount;
  }

  int main() {
      Account x, y;
      {
          std::jthread t1([&] { for (int i = 0; i < 1000; ++i) transfer(x, y, 2); });
          std::jthread t2([&] { for (int i = 0; i < 1000; ++i) transfer(y, x, 3); });
      }
      std::cout << "total=" << x.balance + y.balance << '\n';
  }
  ```
- expected:
  ```
  total=200
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>

  struct Account {
      std::mutex m;
      int balance = 100;
  };

  void transfer(Account& from, Account& to, int amount) {
      std::scoped_lock lock(from.m, to.m);   // both mutexes as one deadlock-free step
      from.balance -= amount;
      to.balance += amount;
  }

  int main() {
      Account x, y;
      {
          std::jthread t1([&] { for (int i = 0; i < 1000; ++i) transfer(x, y, 2); });
          std::jthread t2([&] { for (int i = 0; i < 1000; ++i) transfer(y, x, 3); });
      }
      std::cout << "total=" << x.balance + y.balance << '\n';
  }
  ```
- answer: Replace the two `lock_guard`s with `std::scoped_lock lock(from.m, to.m);`. It acquires both mutexes with a deadlock-avoidance algorithm, so argument order no longer matters. The total of 200 is invariant [S001][S016].
- grading: 1 = one `scoped_lock` (or `std::lock` + `adopt_lock` guards) over both mutexes, prints `total=200`; 0.5 = avoids the deadlock by ordering on address but still uses manual `lock()/unlock()`; 0 = removes locking or locks only one account.

### L10-Q7
- subtopic: ST19
- type: explain
- difficulty: 3
- question: An event bus holds its mutex while it calls every registered listener (`std::function<void(const Event&)>`), "so that the listener list cannot change during dispatch". Explain two different ways this can go wrong, and propose a safer design.
- answer: (1) A listener that calls back into the bus, e.g. to subscribe or unsubscribe, tries to lock the same non-recursive mutex: self-deadlock or UB. (2) A listener that takes another lock, which some other thread holds while it calls into the bus, closes a wait cycle (deadlock). Slow listeners also hold everyone else up. This is "user-supplied code under a lock" (CP.22, Williams' guideline 2) [S013][S001]. Safer: under the lock, copy the listener list (or swap in a snapshot), release the lock, then call the listeners outside it.
- grading: 1 = names re-entry/self-deadlock and lock-order cycle (or unknown locks) AND proposes copy-then-call outside the lock; 0.5 = one failure mode plus the fix, or both failure modes without a fix; 0 = "it's fine because the mutex protects the list".

### L10-Q8
- subtopic: ST20
- type: mcq
- difficulty: 1
- question: Why should you call `cv.wait(lock, pred)` instead of the plain `cv.wait(lock)`?
- options: A) The predicate overload is faster because it never blocks B) `wait` can return without a notification (spurious wake-up), and the notification may have happened before the wait started; the predicate loop handles both C) The predicate overload does not need the mutex to be locked D) Without a predicate, `notify_one` wakes every waiter
- answer: B
- grading: 1 = B: the predicate overload loops `while (!pred()) wait(lock);`, which covers spurious and lost wake-ups (CP.42) [S016][S001][S013]. A, C and D are false: the overload still blocks, still requires the locked `unique_lock`, and `notify_one` wakes at most one waiter.

### L10-Q9
- subtopic: ST20
- type: exercise
- difficulty: 2
- language: cpp
- question: Complete `wait_and_pop()` so that it blocks until the queue has an element, then removes and returns it. Use the class's mutex and condition variable, and keep `main` as given. The consumer takes exactly 50 values.
- starter:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <queue>
  #include <thread>

  class IntQueue {
  public:
      void push(int v) {
          { std::scoped_lock lock(m_); q_.push(v); }
          cv_.notify_one();
      }
      int wait_and_pop() {
          // TODO: wait until q_ is non-empty, then take the front element
          return 0;
      }
  private:
      std::mutex m_;
      std::condition_variable cv_;
      std::queue<int> q_;
  };

  int main() {
      IntQueue q;
      int sum = 0;
      {
          std::jthread consumer([&] { for (int i = 0; i < 50; ++i) sum += q.wait_and_pop(); });
          std::jthread producer([&] { for (int i = 1; i <= 50; ++i) q.push(i); });
      }
      std::cout << "sum=" << sum << '\n';
  }
  ```
- expected:
  ```
  sum=1275
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <queue>
  #include <thread>

  class IntQueue {
  public:
      void push(int v) {
          { std::scoped_lock lock(m_); q_.push(v); }
          cv_.notify_one();
      }
      int wait_and_pop() {
          std::unique_lock lock(m_);                       // condition variables need unique_lock
          cv_.wait(lock, [this] { return !q_.empty(); });  // predicate: spurious/lost wake-ups
          int v = q_.front();
          q_.pop();
          return v;
      }
  private:
      std::mutex m_;
      std::condition_variable cv_;
      std::queue<int> q_;
  };

  int main() {
      IntQueue q;
      int sum = 0;
      {
          std::jthread consumer([&] { for (int i = 0; i < 50; ++i) sum += q.wait_and_pop(); });
          std::jthread producer([&] { for (int i = 1; i <= 50; ++i) q.push(i); });
      }
      std::cout << "sum=" << sum << '\n';
  }
  ```
- answer: Lock with `std::unique_lock`, call `cv_.wait(lock, [this]{ return !q_.empty(); })`, then read `front()` and `pop()` under the same lock and return the value [S001][S016].
- grading: 1 = unique_lock + predicate wait + front/pop under the same lock, prints `sum=1275`; 0.5 = correct output but waits without a predicate or busy-spins on `empty()`; 0 = reads the queue without the lock, or the program hangs.

### L10-Q10
- subtopic: ST20
- type: explain
- difficulty: 3
- question: A `SafeQueue` locks its mutex inside each of `empty()`, `front()` and `pop()`. Two consumer threads both run `if (!q.empty()) { auto v = q.front(); q.pop(); use(v); }`. Explain the race, even though every member function locks, and describe the interface change that removes it.
- answer: Each call is atomic on its own, but the *sequence* is not. Both consumers can see `empty() == false` when one element is left. Then one pops it, and the other calls `front()` on an empty queue (UB). Or both read the same `front()` and then pop two different elements, so one element is processed twice and one is lost. The result of `empty()` is stale as soon as the call returns [S001]. Fix: merge check and action into one locked operation. Use `try_pop` (returns `std::optional<T>`, or `bool` with an out-parameter) for non-blocking use, and `wait_and_pop` for blocking use on a condition variable [S001].
- grading: 1 = identifies the race between the calls (stale `empty()`, double processing/UB) AND proposes combined `try_pop`/`wait_and_pop`; 0.5 = one of the two; 0 = "add another mutex around each call" or "it is safe because each call locks".
