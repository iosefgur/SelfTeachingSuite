---
id: L09
title: "Designing thread-safe data structures: interfaces and lock granularity"
subtopics: [ST14]
minutes: 60
prerequisites: [L04, L05, L06]
---
# Designing thread-safe data structures: interfaces and lock granularity

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · sources read 2026-12-04 [S002, S006, S010, S017, S020, S023, S030, S031]

Putting a mutex inside a class and locking it in every member function makes each **call** safe. It does not
make the class safe to **use**. Today's two design questions: what operations should a concurrent type offer
(interface), and how many locks should guard it (granularity)?

## Objectives
By the end you can:
1. **Identify** interface races (check-then-act across separately locked calls) in client code.
2. **Design** combined operations (`try_pop`, `wait_and_pop`, insert-if-absent) that return values, not references.
3. **Explain** the exception-safety reason for "copy out before removing".
4. **Compare** coarse-grained (one lock) and fine-grained (per-bucket) locking and implement a striped map.
5. **Handle** whole-structure operations on a fine-grained structure without deadlock.

## Theory

### Interface races
Williams' thread-safe queue article starts from a `std::queue` with a mutex in every member and observes that the
design "is subject to race conditions between calls to empty, front and pop" [S030]. With two consumers:

| Consumer 1 | Consumer 2 |
|---|---|
| `if (!q.empty())` → true (1 item left) | |
| | `if (!q.empty())` → true |
| `v = q.front();` | `v = q.front();` (same item!) |
| `q.pop();` | `q.pop();` (pops an empty queue, or the wrong item) |

Every call was locked; the **sequence** was not. This is an **interface race**: the API splits one logical
operation into several calls, and other threads can run between them [S023, S030]. With a single consumer the
separate calls happen to be harmless [S030]; with several they are a race condition (and here even undefined
behaviour: `pop` on an empty `std::queue`). The result of `empty()` is only a snapshot: Williams calls it
"transitory" [S030].

The same shape appears everywhere: `if (!map.contains(k)) map.insert(k, v);`, `if (acc.balance() >= x)
acc.withdraw(x);`, `x = counter.get(); counter.set(x + 1);` [S023]. The general rule behind it is CP.3 (*minimize
explicit sharing of writable data*) and CP.50 (*keep the mutex with the data*): the class, not its clients, must
own every invariant-sensitive sequence [S010].

▶ Check: see L09-Q1

### Combined, value-based operations
The fix is to offer operations that **check, read and modify under one lock** [S030, S023]:
- `std::optional<T> try_pop()`: returns nothing if empty, otherwise removes and returns the front, all at once
  (Williams' `try_pop` reports emptiness with a `bool` and an out-parameter) [S030];
- `T wait_and_pop()`: waits on a condition variable until an element exists, then removes it [S030] (day 5's
  `pop()` with close support is this operation);
- `bool insert_if_absent(k, v)`, `V get_or_insert(k, v)`, `bool try_withdraw(x)`.

P0260, the WG21 concurrent-queue proposal, makes the same move at the standard-API level: its stated principle is
to "shift to value-based operations, rather than reference-based operations", because a reference into the
container cannot be kept consistent with concurrent operations [S031]. So never return a reference, pointer or
iterator to protected data from a locked member function: the caller would use it after the lock is released
[S031, S010].

**Exception safety.** Returning the popped element by value has a trap: if the element is removed first and the
copy to the caller then throws, the element is lost. Williams' `wait_and_pop` therefore copies the front into a
caller-supplied reference **before** popping, so a throwing copy leaves it in the queue [S030]; Grimm notes the
same loss risk for a combined top-and-pop [S023]. With `std::optional<T>` and a nothrow move (the usual case for
`int`, `std::string`, `std::unique_ptr`) the issue disappears in practice.

▶ Check: see L09-Q2

### Coarse vs fine-grained locking
McKenney names the two ends [S017]:
- **Code locking** (coarse): one global lock for the whole structure. Easy to get right and to retrofit, but every
  operation serializes, so contention limits scaling.
- **Data locking** (fine): a lock per **partition** of the data, e.g. one per hash bucket, so operations on
  different partitions run in parallel; McKenney describes it as partitioning the data so critical sections
  can run concurrently [S017]. The cost is complexity.

A **striped (per-bucket) hash map** is the standard example: `N` buckets, each with its own `std::mutex` and its
own small list or map; a key's bucket is `hash(key) % N` [S017]. Operations on one key lock one bucket. This only
works because each operation touches exactly one partition.

Operations that need **several or all** partitions bring back the problems of day 4:
- `size()` or "snapshot everything" must lock every bucket. Lock them **in a fixed order** (bucket 0, 1, 2…), a
  lock hierarchy, so two such calls cannot deadlock [S017];
- a move between two buckets locks both with `std::scoped_lock` (and must handle "same bucket") [S002];
- resizing (rehashing) needs all locks, which is why fixed-size striping is common.

Different elements of a standard container may be modified concurrently (except `vector<bool>`) [S006]: so a
fixed-size `std::vector` of buckets, created before the threads start, can be indexed without a global lock; only
the bucket contents need the bucket's mutex.

▶ Check: see L09-Q3

### Beyond locks (preview)
Read-mostly structures have other designs: copy the structure, modify the copy, swap a pointer, and let readers
keep using the old copy. The hard part is **when to free the old copy** while readers may still use it; that is
the safe-reclamation problem that hazard pointers and RCU solve (day 13) [S020]. Lock-free stacks (day 13) face
the same question for single nodes [S023].

## Worked examples

### Example 1: a stack with a combined pop
`try_pop()` checks and removes under one lock and returns `std::optional<T>`. Phase 1: four producers push 1,000
values each. Phase 2: four consumers pop until the stack is empty; no producer runs any more, so "empty" now means
"done". The total is fixed.

```cpp
#include <iostream>
#include <mutex>
#include <optional>
#include <thread>
#include <vector>

template <class T>
class ThreadSafeStack {
public:
    void push(T v) {
        std::lock_guard lk(m_);
        data_.push_back(std::move(v));
    }
    std::optional<T> try_pop() {               // check + read + remove: one critical section
        std::lock_guard lk(m_);
        if (data_.empty()) {
            return std::nullopt;
        }
        std::optional<T> top(std::move(data_.back()));
        data_.pop_back();
        return top;
    }
private:
    std::mutex m_;
    std::vector<T> data_;
};

int main() {
    ThreadSafeStack<int> s;
    {
        std::vector<std::jthread> producers;
        for (int p = 0; p < 4; ++p) {
            producers.emplace_back([&s, p] {
                for (int i = 1; i <= 1000; ++i) s.push(p * 1000 + i);
            });
        }
    }                                          // producers joined
    std::vector<long long> sums(4, 0);
    std::vector<int> counts(4, 0);
    {
        std::vector<std::jthread> consumers;
        for (int c = 0; c < 4; ++c) {
            consumers.emplace_back([&, c] {
                while (auto v = s.try_pop()) {
                    sums[c] += *v;
                    ++counts[c];
                }
            });
        }
    }                                          // consumers joined
    std::cout << "popped " << counts[0] + counts[1] + counts[2] + counts[3]
              << " values, sum " << sums[0] + sums[1] + sums[2] + sums[3] << '\n';
}
```
Output:
```text
popped 4000 values, sum 8002000
```

### Example 2: a striped word counter (fine-grained locking)
Eight buckets, each with its own mutex. Four threads count words concurrently; a word locks only its bucket.
`total()` locks **all** buckets in index order (a fixed hierarchy, so concurrent totals cannot deadlock) and is
called here after the threads finish.

```cpp
#include <array>
#include <functional>
#include <iostream>
#include <map>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

class StripedCounter {
public:
    void add(const std::string& word) {
        Bucket& b = buckets_[std::hash<std::string>{}(word) % buckets_.size()];
        std::lock_guard lk(b.m);               // one bucket only
        ++b.counts[word];
    }
    int count(const std::string& word) {
        Bucket& b = buckets_[std::hash<std::string>{}(word) % buckets_.size()];
        std::lock_guard lk(b.m);
        auto it = b.counts.find(word);
        return it == b.counts.end() ? 0 : it->second;
    }
    int total() {                              // needs every bucket: lock in index order
        std::vector<std::unique_lock<std::mutex>> locks;
        for (auto& b : buckets_) {
            locks.emplace_back(b.m);
        }
        int sum = 0;
        for (auto& b : buckets_) {
            for (const auto& kv : b.counts) {
                sum += kv.second;
            }
        }
        return sum;
    }                                          // locks released in reverse order
private:
    struct Bucket {
        std::mutex m;
        std::map<std::string, int> counts;
    };
    std::array<Bucket, 8> buckets_;
};

int main() {
    const std::vector<std::string> texts = {
        "the cat sat on the mat", "the dog sat", "a cat and a dog", "the end"};
    StripedCounter counter;
    {
        std::vector<std::jthread> workers;
        for (const auto& t : texts) {
            workers.emplace_back([&counter, &t] {
                std::istringstream in(t);
                std::string w;
                while (in >> w) counter.add(w);
            });
        }
    }
    std::cout << "the=" << counter.count("the") << " cat=" << counter.count("cat")
              << " sat=" << counter.count("sat") << " dog=" << counter.count("dog") << '\n';
    std::cout << "total words: " << counter.total() << '\n';
}
```
Output:
```text
the=4 cat=2 sat=2 dog=2
total words: 16
```

## Common misconceptions
- **"Every member function locks, so the class is thread-safe."** Not if clients must combine calls; interface races remain [S030, S023].
- **"`empty()` returned false, so my `pop()` will succeed."** Only with a single consumer; the answer is transitory [S030].
- **"Returning `T&` from a locked getter is fine, the getter locked."** The caller uses the reference after the lock is gone [S031, S010].
- **"Pop by value is always exception-safe."** Removing first and copying afterwards can lose the element if the copy throws [S030, S023].
- **"Fine-grained locking is always better."** It costs complexity, and whole-structure operations must lock many partitions in order [S017].
- **"Per-bucket locks can be taken in any order for `size()`."** Two such calls can deadlock; use a fixed order [S017].

## Summary
- Interface races: individually locked calls that form one logical operation still race (check-then-act) [S030, S023].
- Offer combined, value-based operations (`try_pop`, `wait_and_pop`, insert-if-absent) and never hand out references to protected data [S030, S031].
- Copy out before removing (or rely on nothrow moves) so a failing copy does not lose the element [S030].
- Coarse (code) locking is simple; fine (data) locking per partition scales but complicates multi-partition operations [S017].
- Whole-structure operations on a striped structure lock all partitions in a fixed order (a lock hierarchy) [S017, S002].

## Check questions

### L09-Q1
- subtopic: ST14
- type: mcq
- difficulty: 2
- question: `SafeMap` locks its internal mutex in every member function. Several threads run `if (!m.contains(user)) m.insert(user, new_session());`. What is true?
- options: A) The code is correct because each call is protected by the mutex B) Two threads can both see `contains() == false` and both insert: an interface race; `SafeMap` needs a combined operation such as `insert_if_absent` C) It is a data race on the map, because `contains` does not modify anything D) It deadlocks because `insert` is called while `contains` holds the lock
- answer: B
- grading: 1 = B: each call is locked, but the check and the insert are separate calls, so other threads can run between them (interface race, check-then-act); provide one locked operation [S030, S023]. C is wrong: the accesses are synchronized by the lock, the bug is logical; D is wrong: `contains` has already released its lock. 0 = any other option.

### L09-Q2
- subtopic: ST14
- type: explain
- difficulty: 2
- question: Give two reasons why a concurrent queue should offer `std::optional<T> try_pop()` instead of the `std::queue`-style pair `T& front()` + `void pop()`, even if every member function locks the mutex.
- answer: (1) Interface race: between `front()` and `pop()` another consumer can pop, so two consumers read the same element or one pops a different/empty queue; the combined operation does the check, read and removal under one lock [S030]. (2) A reference returned by `front()` points into the container after the lock is released; another thread's `pop`/`push` can invalidate it, so using it is a race; P0260 therefore moves to value-based operations [S031]. (A third acceptable reason: exception safety, copying the element out before removal so it is not lost [S030].)
- grading: 1 = two valid reasons (interleaving between calls; dangling/unsynchronized reference; or exception-safe removal); 0.5 = one reason; 0 = "it is shorter to write" or claims per-call locking suffices.

### L09-Q3
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: Implement `bool Registry::insert_if_absent(int key, const std::string& value)` as **one** locked operation that inserts only if `key` is not yet present and returns whether it inserted. Eight threads each try to insert the keys 0..49 (with their thread number as value). Exactly 50 inserts must succeed in total, whatever the scheduling. Print the two lines shown.
- starter:
  ```cpp
  #include <iostream>
  #include <map>
  #include <mutex>
  #include <string>
  #include <thread>
  #include <vector>

  class Registry {
  public:
      bool insert_if_absent(int key, const std::string& value) {
          // TODO: one critical section: check and insert
          (void)key; (void)value;
          return false;
      }
      std::size_t size() {
          std::lock_guard lk(m_);
          return data_.size();
      }
  private:
      std::mutex m_;
      std::map<int, std::string> data_;
  };

  int main() {
      Registry r;
      std::vector<int> wins(8, 0);
      {
          std::vector<std::jthread> threads;
          for (int t = 0; t < 8; ++t) {
              threads.emplace_back([&r, &wins, t] {
                  for (int k = 0; k < 50; ++k)
                      if (r.insert_if_absent(k, "thread" + std::to_string(t))) ++wins[t];
              });
          }
      }
      int total = 0;
      for (int w : wins) total += w;
      std::cout << "successful inserts: " << total << '\n';
      std::cout << "entries: " << r.size() << '\n';
  }
  ```
- expected:
  ```
  successful inserts: 50
  entries: 50
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <map>
  #include <mutex>
  #include <string>
  #include <thread>
  #include <vector>

  class Registry {
  public:
      bool insert_if_absent(int key, const std::string& value) {
          std::lock_guard lk(m_);
          return data_.try_emplace(key, value).second;   // check and insert under one lock
      }
      std::size_t size() {
          std::lock_guard lk(m_);
          return data_.size();
      }
  private:
      std::mutex m_;
      std::map<int, std::string> data_;
  };

  int main() {
      Registry r;
      std::vector<int> wins(8, 0);
      {
          std::vector<std::jthread> threads;
          for (int t = 0; t < 8; ++t) {
              threads.emplace_back([&r, &wins, t] {
                  for (int k = 0; k < 50; ++k)
                      if (r.insert_if_absent(k, "thread" + std::to_string(t))) ++wins[t];
              });
          }
      }
      int total = 0;
      for (int w : wins) total += w;
      std::cout << "successful inserts: " << total << '\n';
      std::cout << "entries: " << r.size() << '\n';
  }
  ```
- answer: Lock once and do the check and the insert inside the same critical section, e.g. `return data_.try_emplace(key, value).second;` or `find` + `emplace` under one `lock_guard`. Each key can then be won by exactly one thread [S030, S023].
- grading: 1 = check and insert under one lock, output matches; 0.5 = output matches but the check uses a separate locked call (racy, may print more than 50 on other runs); 0 = no lock or wrong output.
