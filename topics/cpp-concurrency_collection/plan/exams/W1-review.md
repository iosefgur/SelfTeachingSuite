# W1 review (day 5): threads, locks and waiting

> Checked against: MSVC 19.51, Study App Run `/std:c++20` · sources read 2026-12-04 [S001–S003, S006, S010, S011, S017, S018, S026, S030, S031]. Covers L01–L05 (ST01–ST08), weighted towards the weight-3 subtopics ST02–ST08. Closed book; code questions are run on submission.

## Questions

### W1-Q1
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: `std::thread t(load_config); /* ... */ t = std::thread(load_cache);` runs while `t` still represents the first, unjoined thread. What happens at the assignment?
- options: A) The first thread is detached automatically and keeps running B) The first thread is joined automatically, then `t` takes the new one C) `std::terminate` is called, as when destroying a joinable thread D) It does not compile because `std::thread` is not assignable

### W1-Q2
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: Write `std::thread make_worker(int id, std::vector<long>& out)` that **returns** a running thread which stores `id * id * id` into `out[id]` (pass `out` correctly). In `main`, create workers for ids 0..9 by calling `make_worker`, keep the returned threads in a `std::vector<std::thread>`, join them all, and print the sum of `out` as shown.
- starter:
  ```cpp
  #include <iostream>
  #include <thread>
  #include <vector>

  std::thread make_worker(int id, std::vector<long>& out) {
      // TODO: return a thread that writes id*id*id into out[id]
      return std::thread();
  }

  int main() {
      std::vector<long> out(10, 0);
      // TODO: start workers 0..9 via make_worker, join all
      long sum = 0;
      for (long v : out) sum += v;
      std::cout << "sum of cubes 0..9 = " << sum << '\n';
  }
  ```
- expected:
  ```
  sum of cubes 0..9 = 2025
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <thread>
  #include <vector>

  std::thread make_worker(int id, std::vector<long>& out) {
      return std::thread([id, &out] { out[id] = static_cast<long>(id) * id * id; });
  }

  int main() {
      std::vector<long> out(10, 0);
      std::vector<std::thread> workers;
      for (int id = 0; id < 10; ++id) {
          workers.push_back(make_worker(id, out));   // ownership moves to the vector
      }
      for (auto& w : workers) {
          w.join();
      }
      long sum = 0;
      for (long v : out) sum += v;
      std::cout << "sum of cubes 0..9 = " << sum << '\n';
  }
  ```

### W1-Q3
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: When a `std::jthread` is destroyed, its destructor forcibly ends the thread if the thread function ignores its `stop_token`.

### W1-Q4
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: Two `std::thread`s each run `for (int i = 0; i < 1000; ++i) ++hits;` on a shared plain `int hits = 0;`, then both are joined and `hits` is printed. What does the C++ standard guarantee about the output?
- options: A) Exactly 2000 B) Some value between 1000 and 2000 C) Some value between 2 and 2000 D) Nothing: the program has a data race, so its behaviour is undefined

### W1-Q5
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: Four threads that only **read** the same `const std::string` (initialized before the threads were started) concurrently have no data race and need no lock.

### W1-Q6
- subtopic: ST05
- type: short
- difficulty: 1
- question: Which C++17 RAII class locks two or more mutexes in one statement, with deadlock avoidance, and unlocks them at the end of the scope?
- accept: std::scoped_lock | scoped_lock

### W1-Q7
- subtopic: ST05
- type: explain
- difficulty: 3
- question: Review this class and list at least three problems with concrete fixes, naming the relevant Core Guidelines where you can.
  ```cpp
  // Fragment
  struct Stats {
      std::mutex mtx;                                  // public: callers lock it "when needed"
      std::map<std::string, int> counts;
      void add(const std::string& line) {
          mtx.lock();
          auto key = expensive_normalize(line);        // 2 ms of pure computation
          counts[key]++;
          if (counts[key] > 1000) throw std::overflow_error("too many");
          mtx.unlock();
      }
  };
  ```

### W1-Q8
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: "Try to lock the second mutex; if that fails, release the first one and start over." Which Coffman condition does this back-off strategy break?
- options: A) Mutual exclusion B) Hold and wait C) No preemption D) It breaks none; it only makes deadlock less likely

### W1-Q9
- subtopic: ST06
- type: explain
- difficulty: 3
- question: `place_order()` holds `orders_m` and calls `reserve()`, which does `std::scoped_lock lk(stock_m, ledger_m);`. Elsewhere, `nightly_audit()` holds `ledger_m` and calls `count_orders()`, which locks `orders_m`. Every function uses RAII locks and `reserve()` uses `scoped_lock` "for deadlock avoidance". Can the program deadlock? Explain with the wait-for cycle, and propose a fix.

### W1-Q10
- subtopic: ST07
- type: true-false
- difficulty: 2
- question: `bool ok = cv.wait_for(lk, 100ms, [&]{ return !q.empty(); });` returning `false` means that the time ran out and the queue was still empty when `wait_for` returned.

### W1-Q11
- subtopic: ST08
- type: exercise
- difficulty: 3
- language: cpp
- question: The bounded queue (with close-then-drain `pop()` returning `std::optional`) is complete. Write `main`: start **two consumers** that pop until the queue reports closed, each summing into its own counters; start **two producers** pushing 1..100 and 101..200; then shut down correctly so that no item is lost and no thread hangs, and print the totals as shown.
- starter:
  ```cpp
  #include <condition_variable>
  #include <cstddef>
  #include <deque>
  #include <iostream>
  #include <mutex>
  #include <optional>
  #include <thread>
  #include <vector>

  class BoundedQueue {
  public:
      explicit BoundedQueue(std::size_t cap) : cap_(cap) {}
      void push(int v) {
          { std::unique_lock lk(m_); not_full_.wait(lk, [this] { return q_.size() < cap_ || closed_; });
            if (closed_) return; q_.push_back(v); }
          not_empty_.notify_one();
      }
      std::optional<int> pop() {
          std::optional<int> out;
          { std::unique_lock lk(m_); not_empty_.wait(lk, [this] { return !q_.empty() || closed_; });
            if (q_.empty()) return std::nullopt; out = q_.front(); q_.pop_front(); }
          not_full_.notify_one();
          return out;
      }
      void close() {
          { std::lock_guard lk(m_); closed_ = true; }
          not_full_.notify_all();
          not_empty_.notify_all();
      }
  private:
      std::mutex m_;
      std::condition_variable not_full_, not_empty_;
      std::deque<int> q_;
      std::size_t cap_;
      bool closed_ = false;
  };

  int main() {
      BoundedQueue q(8);
      std::vector<long> sum(2, 0);
      std::vector<int> count(2, 0);
      // TODO: 2 consumers, 2 producers, correct shutdown order
      std::cout << "consumed " << count[0] + count[1] << ", sum " << sum[0] + sum[1] << '\n';
  }
  ```
- expected:
  ```
  consumed 200, sum 20100
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <cstddef>
  #include <deque>
  #include <iostream>
  #include <mutex>
  #include <optional>
  #include <thread>
  #include <vector>

  class BoundedQueue {
  public:
      explicit BoundedQueue(std::size_t cap) : cap_(cap) {}
      void push(int v) {
          { std::unique_lock lk(m_); not_full_.wait(lk, [this] { return q_.size() < cap_ || closed_; });
            if (closed_) return; q_.push_back(v); }
          not_empty_.notify_one();
      }
      std::optional<int> pop() {
          std::optional<int> out;
          { std::unique_lock lk(m_); not_empty_.wait(lk, [this] { return !q_.empty() || closed_; });
            if (q_.empty()) return std::nullopt; out = q_.front(); q_.pop_front(); }
          not_full_.notify_one();
          return out;
      }
      void close() {
          { std::lock_guard lk(m_); closed_ = true; }
          not_full_.notify_all();
          not_empty_.notify_all();
      }
  private:
      std::mutex m_;
      std::condition_variable not_full_, not_empty_;
      std::deque<int> q_;
      std::size_t cap_;
      bool closed_ = false;
  };

  int main() {
      BoundedQueue q(8);
      std::vector<long> sum(2, 0);
      std::vector<int> count(2, 0);
      std::vector<std::thread> consumers;
      for (int c = 0; c < 2; ++c) {
          consumers.emplace_back([&q, &sum, &count, c] {
              while (auto v = q.pop()) {
                  sum[c] += *v;
                  ++count[c];
              }
          });
      }
      std::thread p1([&q] { for (int i = 1; i <= 100; ++i) q.push(i); });
      std::thread p2([&q] { for (int i = 101; i <= 200; ++i) q.push(i); });
      p1.join();                               // 1. all producers finished
      p2.join();
      q.close();                               // 2. then close
      for (auto& c : consumers) {
          c.join();                            // 3. consumers drain and exit
      }
      std::cout << "consumed " << count[0] + count[1] << ", sum " << sum[0] + sum[1] << '\n';
  }
  ```

### W1-Q12
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: Why does the course's bounded queue use **two** condition variables (`not_full`, `not_empty`) instead of one shared by producers and consumers?
- options: A) A single condition variable cannot be used by more than one thread B) With one, a `notify_one` after a push may wake a waiting producer instead of a consumer, so the wakeup is wasted while a consumer keeps sleeping C) Two condition variables make `pop()` lock-free D) The standard requires one condition variable per predicate

## Answer Key

### W1-Q1
- answer: C
- grading: 1 = C: move-assigning to a `std::thread` that is still joinable calls `std::terminate`, just like destroying it; join or detach first (or use `std::jthread`) [S001]. A is the "out of scope = detach" misconception; B describes no `std::thread` operation; D is false (it is move-assignable). 0 = any other option.

### W1-Q2
- answer: `make_worker` returns `std::thread([id, &out]{ out[id] = id*id*id; })` (moved out as a prvalue); `main` pushes each returned thread into a vector (ownership transfer), joins all, then sums [S001]. Each thread writes its own element, read only after `join()`, so no lock is needed [S006]. 0³+…+9³ = 2025.
- grading: 1 = thread returned by value and owned by the caller, all joined before summing, output matches; 0.5 = output matches but `make_worker` joins internally (no concurrency) or detaches and sleeps; 0 = dangling reference, no join (terminate), or wrong output.

### W1-Q3
- answer: False
- grading: 1 = False: the destructor requests a stop and then **joins**; stopping is cooperative, so a thread that never checks its token keeps the destructor waiting [S001, S018]. 0 = True.

### W1-Q4
- answer: D
- grading: 1 = D: unsynchronized `++` on a plain `int` from two threads is a data race, and a data race is undefined behaviour; the standard guarantees nothing about the output [S011, S006]. B and C describe what racy programs *often* print, which is not a guarantee. 0 = any other option.

### W1-Q5
- answer: True
- grading: 1 = True: two reads do not conflict; only a modification conflicts with another access [S011, S006]. The string was fully written before the threads started (thread start is ordered after the constructor) [S001]. 0 = False.

### W1-Q6
- answer: `std::scoped_lock` [S002, S010 CP.21]
- grading: 1 = scoped_lock; 0 = lock_guard, unique_lock, std::lock (a function, not an RAII class).

### W1-Q7
- answer: (1) Plain `lock()`/`unlock()`: the `throw` (or any exception from `expensive_normalize` or the map) leaves the mutex locked forever; use an RAII lock (CP.20) [S010, S002]. (2) The 2 ms computation runs inside the critical section; compute `key` before locking and lock only for the map update (CP.43) [S010]. (3) The public mutex invites callers to forget it or to lock it in inconsistent orders; make the mutex and the map private and lock inside the member functions (CP.50) [S010]. (4) Optional: `counts[key]` is evaluated twice; read once under the lock. The fixed `add`: `auto key = expensive_normalize(line); std::lock_guard<std::mutex> lk(mtx); if (++counts[key] > 1000) throw ...;` (the lock is released during unwinding).
- grading: 1 = at least three of: RAII instead of manual lock (exception leaks the lock), work outside the critical section, private mutex beside private data, with fixes; 0.5 = two problems; 0 = one or none.

### W1-Q8
- answer: B
- grading: 1 = B: a thread that cannot get the second lock gives up the first, so it never holds one resource while waiting for another [S026, S017]. The price is possible livelock [S026]. 0 = any other option.

### W1-Q9
- answer: Yes. Thread 1 (`place_order`) holds `orders_m` and waits inside `scoped_lock` for `stock_m` and `ledger_m`; thread 2 (`nightly_audit`) holds `ledger_m` and waits for `orders_m`. Cycle: T1 → `ledger_m` (held by T2) → T2 → `orders_m` (held by T1) [S017]. `scoped_lock` only avoids deadlock among the mutexes passed to **that** call; it cannot see the `orders_m` held by the caller or locks held at other sites [S002]. Fix: a documented global order across all sites (e.g. `orders_m` before `stock_m` before `ledger_m`), so `nightly_audit` must take `orders_m` before `ledger_m` (or take both with one `scoped_lock`), ideally enforced by a hierarchical mutex [S017, S010 CP.21].
- grading: 1 = yes + the cycle + why scoped_lock does not help across sites + global order fix; 0.5 = yes with a fix but no cycle/explanation of scoped_lock's limit; 0 = no deadlock "because scoped_lock is used".

### W1-Q10
- answer: True
- grading: 1 = True: the predicate overloads of `wait_for`/`wait_until` return the predicate's value at return; `false` means the timeout expired with the condition still false [S003]. 0 = False.

### W1-Q11
- answer: Start the consumers, start the producers, **join the producers, then `close()`**, then join the consumers. Closing only after every producer has finished guarantees no push is rejected; close-then-drain guarantees the consumers take every queued item before `pop` reports closed; and the consumers can exit, so their joins return [S031, S003]. Sum 1..200 = 20100.
- grading: 1 = correct order (producers joined → close → consumers joined), per-consumer counters, output matches; 0.5 = output matches but the queue is closed by a producer while the other may still push (lost items possible), or consumers share one plain counter; 0 = never closes (hang/timeout), closes before producers finish, or wrong output.

### W1-Q12
- answer: B
- grading: 1 = B: separate condition variables let `notify_one` target the side whose condition changed; with one shared variable the single wakeup can go to a thread of the wrong kind [S003]. A, C and D are false. 0 = any other option.
