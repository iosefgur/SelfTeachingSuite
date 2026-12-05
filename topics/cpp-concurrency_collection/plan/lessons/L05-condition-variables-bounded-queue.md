---
id: L05
title: "Condition variables in depth and a bounded blocking queue"
subtopics: [ST07, ST08]
minutes: 45
prerequisites: [L02, L03]
---
# Condition variables in depth and a bounded blocking queue

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · `counting_semaphore` probed OK · sources read 2026-12-04 [S001, S003, S004, S010, S021, S022, S030, S031]

The prerequisite lesson gave the two-flag hand-off with a predicate wait. Today you learn *why* each rule of the
protocol exists, then use it to build the workhorse of concurrent programs: a **bounded blocking queue** with a
clean shutdown. Week 1's review follows the quiz today, so the lesson is shorter.

## Objectives
By the end you can:
1. **Explain** spurious and lost wakeups and how the predicate and the mutex prevent each.
2. **Decide** whether to notify under or after the lock, and between `notify_one` and `notify_all`.
3. **Use** timed and stop-token waits and interpret their return value.
4. **Build** a bounded queue with two condition variables, combined push/pop operations and `close()` with drain.
5. **Compare** the condition-variable queue with a semaphore-based one.

## Theory

### Why each rule of the protocol exists
The protocol [S003]: the modifying thread locks the mutex, changes the shared state, and notifies (the
notification may come after the unlock). The waiting thread holds a `std::unique_lock` on the **same** mutex and
waits with a predicate: `cv.wait(lk, pred)` is exactly `while (!pred()) cv.wait(lk);`. `wait` atomically releases
the mutex and suspends; when it returns, the mutex is held again [S003].

Each piece closes a specific hole:
- **The predicate** handles **spurious wakeups**: `wait` may return without any notification, so the condition
  must be re-checked [S003]. It also handles "someone else got there first": with several consumers, the item
  that woke you may already be gone.
- **Checking the predicate under the mutex, and waiting atomically**, handles **lost wakeups**: a notification
  sent while nobody is waiting is not stored. If the state change and the notification could slip in between the
  waiter's check and its going to sleep, the waiter would sleep forever although the condition holds [S022,
  S010]. Because the modifier must hold the same mutex to change the state, that window does not exist.
- That is why the state must be changed **under the mutex even if it is an atomic**: "Even if the shared
  variable is atomic, it must be modified while owning the mutex to correctly publish the modification to the
  waiting thread." [S003]
- CP.42 sums it up: *don't `wait` without a condition* [S010].

▶ Check: see L05-Q1

### Notify: under or after the lock, one or all
Both placements are correct; the cppreference protocol allows notifying after releasing the lock [S003].
Notifying **after** unlocking avoids waking a thread that immediately blocks again on the still-held mutex;
Williams' queue does exactly this [S030]. Notifying under the lock is also correct and sometimes simpler to get
right (for example when the condition variable itself might be destroyed right after the state change).

`notify_one` wakes one waiter; `notify_all` wakes all of them [S003]:
- One state change that lets exactly **one** waiter proceed (one item pushed) → `notify_one`.
- A change that may let **many** proceed, or waiters waiting for **different** conditions on the same condition
  variable (shutdown, "queue closed") → `notify_all`.

A real-world bug: Williams' first queue notified only when the queue went from empty to non-empty. With several
consumers waiting, a burst of pushes then woke only one of them and items sat unconsumed while consumers slept;
his corrected version **notifies on every push** [S030].

▶ Check: see L05-Q2, L05-Q3

### Timed and interruptible waits
`wait_for(lk, duration, pred)` and `wait_until(lk, time_point, pred)` return the **value of the predicate** at
the end: `true` means the condition holds, `false` means it timed out with the condition still false [S003].
Never infer "it was notified" from the return value; infer only the condition.

`std::condition_variable` works only with `std::unique_lock<std::mutex>`; `std::condition_variable_any` works with
any lockable (e.g. a `shared_lock`) and has the `stop_token` overloads you used on day 2 [S003, S001]. Prefer
the plain one unless you need those features.

▶ Check: see L05-Q3

### A bounded blocking queue
A **bounded** queue gives producers back-pressure: when it is full, `push` waits. P0260, the WG21 concurrent-queue
proposal, calls such a queue a `buffer_queue` with a fixed capacity [S031]. Our design (original code, built
from S003, S010 CP.42, S030 and S031):

| Member | Rule |
|---|---|
| `std::mutex m; std::deque<T> q; std::size_t cap; bool closed` | one mutex guards everything (CP.50) |
| `std::condition_variable not_full, not_empty` | two conditions, two condition variables: producers wait on one, consumers on the other |
| `bool push(T v)` | wait until `q.size() < cap || closed`; if closed return `false`; else push, unlock, `not_empty.notify_one()` |
| `std::optional<T> pop()` | wait until `!q.empty() || closed`; if empty (so closed and drained) return `std::nullopt`; else take the front, pop it, unlock, `not_full.notify_one()` |
| `void close()` | set `closed` under the lock, then `notify_all` on **both** condition variables |

Three design decisions deserve a name:
1. **Combined operations.** There is no `empty()`/`front()`/`pop()` trio: between such calls another consumer can
   take the element. `pop` checks, reads and removes under one lock [S030], the value-based style P0260 adopts
   [S031]. Day 9 generalizes this as *interface races*.
2. **Close, then drain.** After `close()` pushes fail but queued items are still delivered; `pop` reports
   "closed" only when the queue is closed **and** empty. These are P0260's semantics [S031], and they make
   shutdown lossless: producers finish, someone calls `close()`, consumers empty the queue and exit.
3. **Why two condition variables.** With one, a `notify_one` after a push could wake a *producer* (waiting for
   space) instead of a consumer, and the wakeup would be wasted while a consumer sleeps. Separate conditions let
   `notify_one` target the right side; `close()` uses `notify_all` because every waiter must re-check.

▶ Check: see L05-Q4, L05-Q5

### The semaphore variant
C++20 semaphores give a compact alternative [S004, S021]: a `counting_semaphore` `slots` initialised to the
capacity and one `items` initialised to 0. A producer does `slots.acquire()`, pushes under a mutex, then
`items.release()`; a consumer does `items.acquire()`, pops under the mutex, `slots.release()`. A semaphore
remembers a `release()` even if nobody waits yet, so there is no lost wakeup, and any thread may release it (no
ownership) [S004]. The mutex is still needed for the `deque` itself. Closing is harder (a blocked `acquire` has
no "closed" predicate to re-check), which is why the condition-variable version is the course's default queue.

## Worked examples

### Example 1: the bounded queue with close and drain
Two producers push 1..50 and 51..100 into a queue of capacity 4; three consumers sum what they pop. When both
producers have finished, `main` closes the queue; the consumers drain it and exit. Which consumer gets which item
depends on scheduling, so only the totals are printed (they are fixed).

```cpp
#include <condition_variable>
#include <cstddef>
#include <deque>
#include <iostream>
#include <mutex>
#include <optional>
#include <thread>
#include <vector>

template <class T>
class BoundedQueue {
public:
    explicit BoundedQueue(std::size_t capacity) : cap_(capacity) {}

    bool push(T value) {
        {
            std::unique_lock lk(m_);
            not_full_.wait(lk, [this] { return q_.size() < cap_ || closed_; });
            if (closed_) {
                return false;                  // no pushes after close
            }
            q_.push_back(std::move(value));
        }
        not_empty_.notify_one();               // one new item: wake one consumer
        return true;
    }

    std::optional<T> pop() {
        std::optional<T> out;
        {
            std::unique_lock lk(m_);
            not_empty_.wait(lk, [this] { return !q_.empty() || closed_; });
            if (q_.empty()) {
                return std::nullopt;           // closed and drained
            }
            out.emplace(std::move(q_.front()));
            q_.pop_front();
        }
        not_full_.notify_one();                // one free slot: wake one producer
        return out;
    }

    void close() {
        {
            std::lock_guard lk(m_);
            closed_ = true;
        }
        not_full_.notify_all();                // everybody must re-check
        not_empty_.notify_all();
    }

private:
    std::mutex m_;
    std::condition_variable not_full_, not_empty_;
    std::deque<T> q_;
    std::size_t cap_;
    bool closed_ = false;
};

int main() {
    BoundedQueue<int> q(4);
    std::vector<long> sums(3, 0);
    std::vector<int> counts(3, 0);

    std::vector<std::thread> consumers;
    for (int c = 0; c < 3; ++c) {
        consumers.emplace_back([&q, &sums, &counts, c] {
            while (auto v = q.pop()) {         // nullopt => closed and drained
                sums[c] += *v;
                ++counts[c];
            }
        });
    }
    std::thread p1([&q] { for (int i = 1; i <= 50; ++i) q.push(i); });
    std::thread p2([&q] { for (int i = 51; i <= 100; ++i) q.push(i); });
    p1.join();
    p2.join();
    q.close();                                 // producers are done: close, consumers drain
    for (auto& t : consumers) {
        t.join();
    }
    std::cout << "items consumed: " << counts[0] + counts[1] + counts[2] << '\n';
    std::cout << "sum: " << sums[0] + sums[1] + sums[2] << '\n';
    std::cout << "push after close: " << std::boolalpha << q.push(7) << '\n';
}
```
Output:
```text
items consumed: 100
sum: 5050
push after close: false
```

### Example 2: the semaphore variant, one producer and one consumer
With a single producer and a single consumer the FIFO order is preserved, so the consumer's sequence is fixed.

```cpp
#include <deque>
#include <iostream>
#include <mutex>
#include <semaphore>
#include <thread>
#include <vector>

int main() {
    constexpr int capacity = 3;
    std::counting_semaphore<capacity> slots(capacity);   // free places
    std::counting_semaphore<capacity> items(0);          // filled places
    std::mutex m;
    std::deque<int> q;
    std::vector<int> received;

    std::thread producer([&] {
        for (int i = 1; i <= 12; ++i) {
            slots.acquire();                   // wait for space
            {
                std::lock_guard lk(m);
                q.push_back(i * i);
            }
            items.release();                   // remembered even if nobody waits yet
        }
    });
    std::thread consumer([&] {
        for (int n = 0; n < 12; ++n) {
            items.acquire();                   // wait for an item
            int v;
            {
                std::lock_guard lk(m);
                v = q.front();
                q.pop_front();
            }
            slots.release();
            received.push_back(v);             // only the consumer touches 'received'
        }
    });
    producer.join();
    consumer.join();
    for (int v : received) {
        std::cout << v << ' ';
    }
    std::cout << '\n';
}
```
Output:
```text
1 4 9 16 25 36 49 64 81 100 121 144 
```

### Example 3: a timed wait reports the condition, not the reason
```cpp
#include <chrono>
#include <condition_variable>
#include <iostream>
#include <mutex>

int main() {
    std::mutex m;
    std::condition_variable cv;
    bool ready = false;                        // nobody will set it
    std::unique_lock lk(m);
    bool ok = cv.wait_for(lk, std::chrono::milliseconds(50), [&] { return ready; });
    std::cout << "condition true after wait_for: " << std::boolalpha << ok << '\n';
}
```
Output:
```text
condition true after wait_for: false
```

## Common misconceptions
- **"`wait` without a predicate is fine if I notify correctly."** Spurious and lost wakeups break it (CP.42) [S003, S010, S022].
- **"The flag is atomic, so I can set it without the mutex."** It must be modified while owning the mutex [S003].
- **"`notify` must be called while holding the lock."** Either placement is correct [S003].
- **"Notify only when the queue becomes non-empty."** With several consumers this strands items; notify on every push [S030].
- **"`wait_for` returned `false`, so nobody notified."** It returns the predicate's value [S003].
- **"`close()` should throw away queued items."** Close-then-drain delivers them; pop reports closed only when empty [S031].

## Summary
- Predicate waits handle spurious wakeups and competing consumers; changing state under the same mutex prevents lost wakeups [S003, S022].
- Notify under or after the lock; `notify_one` for one enabled waiter, `notify_all` for shutdown or mixed conditions; notify on every push [S003, S030].
- Timed and stop-token waits return the predicate's value [S003, S001].
- Bounded queue: one mutex, two condition variables, combined `push`/`pop` (no empty/front/pop trio), `close()` with drain [S030, S031, S010].
- Semaphores (`slots`, `items`) give a compact variant without lost wakeups, but closing it is harder [S004, S021].

## Check questions

### L05-Q1
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: A consumer does `std::unique_lock lk(m); if (!ready) cv.wait(lk);` and a producer does `ready = true; cv.notify_one();` **without** locking `m` (`ready` is a `std::atomic<bool>`). Which failure is possible?
- options: A) None: the atomic flag makes the hand-off safe B) A lost wakeup: the producer sets the flag and notifies after the consumer checked `ready` but before it started waiting, so the consumer sleeps forever C) A data race on `ready` that is undefined behaviour D) A deadlock between the producer and the consumer on `m`
- answer: B
- grading: 1 = B: the check and the wait are atomic only with respect to threads that change the state under the same mutex; here the update and the notification can fall into the window, and a notification with no waiter is lost [S003, S022]. Also the `if` (instead of a predicate loop) breaks on spurious wakeups [S003]. C is wrong because `ready` is atomic; D is wrong because the producer never locks. 0 = any other option.

### L05-Q2
- subtopic: ST07
- type: true-false
- difficulty: 1
- question: `notify_one()` must be called while the notifying thread still holds the mutex; notifying after `unlock()` is a bug.
- answer: False
- grading: 1 = False: the protocol allows notifying after releasing the lock; it is common to unlock first so the woken thread does not block on the mutex [S003, S030]. What must happen under the mutex is the **state change**. 0 = True.

### L05-Q3
- subtopic: ST07
- type: explain
- difficulty: 2
- question: In the bounded queue, `close()` calls `notify_all()` on both condition variables, while `push` and `pop` use `notify_one()`. Explain why `close()` must not use `notify_one()`.
- answer: `push` and `pop` each enable exactly one waiter (one new item, one free slot), so waking one is enough [S003]. `close()` changes the condition for **every** waiter: all blocked producers must return `false` and all blocked consumers must drain or return "closed". With `notify_one`, only one waiter re-checks; the others stay blocked forever (until something else notifies) and the threads joining them hang [S003, S031].
- grading: 1 = explains that close affects all waiters and notify_one would leave the rest blocked (hang at join); 0.5 = says "notify_all is safer" without the mechanism; 0 = thinks notify_one is enough.

### L05-Q4
- subtopic: ST08
- type: explain
- difficulty: 2
- question: A colleague proposes the queue API `bool empty()`, `T& front()` and `void pop()`, each of which locks the queue's mutex. Two consumer threads use `if (!q.empty()) { auto v = q.front(); q.pop(); use(v); }`. Explain what can go wrong and which API the course queue uses instead.
- answer: Each call is locked, but the three calls form one logical operation, and other consumers can run between them: both see `!empty()` with one element left, both read the same `front()`, and the second `pop()` acts on an empty queue (UB) or removes a different element. Williams: this design "is subject to race conditions between calls to empty, front and pop" [S030]. Also `front()` returns a reference that another thread's `pop()` invalidates [S031]. The fix is a combined, value-returning operation: `std::optional<T> pop()` (or `try_pop`/`wait_and_pop`) that checks, reads and removes under one lock [S030, S031].
- grading: 1 = interleaving between the calls explained + combined value-returning pop; 0.5 = one of the two; 0 = says per-call locking is enough.

### L05-Q5
- subtopic: ST08
- type: exercise
- difficulty: 3
- language: cpp
- question: The queue below has `push` but its `pop()` and `close()` are missing. Implement them with **close-then-drain** semantics: `pop()` waits until an item is available or the queue is closed; it returns `std::nullopt` only when the queue is closed **and** empty. `close()` wakes every waiter. The program must print the two lines shown (the consumer must still receive the three items queued before `close()`).
- starter:
  ```cpp
  #include <condition_variable>
  #include <deque>
  #include <iostream>
  #include <mutex>
  #include <optional>
  #include <thread>

  class Queue {
  public:
      void push(int v) {
          { std::lock_guard lk(m_); q_.push_back(v); }
          cv_.notify_one();
      }
      std::optional<int> pop() {
          // TODO
          return std::nullopt;
      }
      void close() {
          // TODO
      }
  private:
      std::mutex m_;
      std::condition_variable cv_;
      std::deque<int> q_;
      bool closed_ = false;
  };

  int main() {
      Queue q;
      q.push(10); q.push(20); q.push(30);
      q.close();
      int sum = 0, n = 0;
      std::thread consumer([&] { while (auto v = q.pop()) { sum += *v; ++n; } });
      consumer.join();
      std::cout << "received " << n << " items\n";
      std::cout << "sum " << sum << '\n';
  }
  ```
- expected:
  ```
  received 3 items
  sum 60
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <deque>
  #include <iostream>
  #include <mutex>
  #include <optional>
  #include <thread>

  class Queue {
  public:
      void push(int v) {
          { std::lock_guard lk(m_); q_.push_back(v); }
          cv_.notify_one();
      }
      std::optional<int> pop() {
          std::unique_lock lk(m_);
          cv_.wait(lk, [this] { return !q_.empty() || closed_; });
          if (q_.empty()) {
              return std::nullopt;             // closed and drained
          }
          int v = q_.front();
          q_.pop_front();
          return v;
      }
      void close() {
          { std::lock_guard lk(m_); closed_ = true; }
          cv_.notify_all();
      }
  private:
      std::mutex m_;
      std::condition_variable cv_;
      std::deque<int> q_;
      bool closed_ = false;
  };

  int main() {
      Queue q;
      q.push(10); q.push(20); q.push(30);
      q.close();
      int sum = 0, n = 0;
      std::thread consumer([&] { while (auto v = q.pop()) { sum += *v; ++n; } });
      consumer.join();
      std::cout << "received " << n << " items\n";
      std::cout << "sum " << sum << '\n';
  }
  ```
- answer: `pop` waits with the predicate `!q_.empty() || closed_`, returns `nullopt` only if the queue is empty after the wait (closed and drained), otherwise takes the front under the same lock. `close` sets `closed_` under the mutex and calls `notify_all` [S003, S031].
- grading: 1 = predicate wait with both conditions, nullopt only when empty, close under the lock + notify_all, output matches; 0.5 = output matches but `close` sets `closed_` without the mutex or uses `notify_one` (blocked consumers could miss it in other programs); 0 = no predicate, deadlock/timeout, or wrong output.
