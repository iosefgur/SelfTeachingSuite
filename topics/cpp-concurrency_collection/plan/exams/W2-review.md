# W2 review (day 10): higher-level synchronization, tasks and design

> Checked against: MSVC 19.51, Study App Run `/std:c++20` · sources read 2026-12-04 [S002–S005, S010–S013, S016, S017, S021, S022, S024, S025, S030, S031]. Covers L06–L10 (ST09–ST15), weighted towards the weight-3 subtopics ST11, ST12, ST14 and ST15. Closed book; code questions are run on submission.

## Questions

### W2-Q1
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: While one thread holds a `std::shared_mutex` in exclusive mode, other threads can still acquire it in shared mode to read.

### W2-Q2
- subtopic: ST09
- type: explain
- difficulty: 2
- question: A cache reads an entry under a `std::shared_lock`; on a miss it wants to "upgrade" and insert. Explain why there is no upgrade, what would happen if two readers could upgrade in place, and write the correct sequence of steps.

### W2-Q3
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: What is the recommended way since C++11 to create a lazily initialized singleton safely?
- options: A) Double-checked locking with a `volatile` pointer B) A function-local `static` object (or `std::call_once`) C) A global pointer checked without a lock, then a `std::mutex` around `new` D) A `thread_local` instance, so no thread ever shares it

### W2-Q4
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: Four workers run two phases with a `std::barrier`. In phase 1 each worker writes `id + 1` into its slot; in phase 2 each writes `(id + 1) * 10`. The barrier's completion function (a `noexcept` lambda) adds the slots and appends the phase total to a `std::vector<int> totals`. After the workers finish, `main` prints the totals as shown. Nobody else prints.
- starter:
  ```cpp
  #include <barrier>
  #include <iostream>
  #include <thread>
  #include <vector>

  int main() {
      std::vector<int> slot(4, 0);
      std::vector<int> totals;
      // TODO: barrier with completion function; 4 jthreads, 2 phases
      for (int t : totals) std::cout << "phase total " << t << '\n';
  }
  ```
- expected:
  ```
  phase total 10
  phase total 100
  ```
- solution:
  ```cpp
  #include <barrier>
  #include <iostream>
  #include <thread>
  #include <vector>

  int main() {
      std::vector<int> slot(4, 0);
      std::vector<int> totals;
      auto done = [&]() noexcept {
          int sum = 0;
          for (int s : slot) sum += s;
          totals.push_back(sum);
      };
      std::barrier sync(4, done);
      {
          std::vector<std::jthread> workers;
          for (int id = 0; id < 4; ++id) {
              workers.emplace_back([&, id] {
                  slot[id] = id + 1;
                  sync.arrive_and_wait();
                  slot[id] = (id + 1) * 10;
                  sync.arrive_and_wait();
              });
          }
      }
      for (int t : totals) std::cout << "phase total " << t << '\n';
  }
  ```

### W2-Q5
- subtopic: ST11
- type: true-false
- difficulty: 2
- question: A `std::counting_semaphore` initialized to 0 can be used to signal "data ready" even if the producer calls `release()` before the consumer has started to `acquire()`.

### W2-Q6
- subtopic: ST12
- type: mcq
- difficulty: 2
- question: Which call tells you, without blocking, whether the result of `std::future<int> f` (from `std::async` with `std::launch::async`) is ready?
- options: A) `f.valid()` B) `f.wait_for(std::chrono::seconds(0)) == std::future_status::ready` C) `f.get() != 0` D) `f.share().valid()`

### W2-Q7
- subtopic: ST12
- type: explain
- difficulty: 2
- question: On this course's MSVC, a test runs 50 sequential `std::async(std::launch::async, ...)` tasks; each increments a `thread_local int calls` and returns it. The values returned are 1, 2, 3, …, not all 1. Is MSVC violating the standard's description of `launch::async`, and why must portable code (and this course's graded programs) never depend on either behaviour?

### W2-Q8
- subtopic: ST13
- type: short
- difficulty: 1
- question: A worker thread catches an exception and must deliver it to whoever waits on the associated `std::future`. Which member function of `std::promise` does it call (with `std::current_exception()`)?
- accept: set_exception | std::promise::set_exception | set_exception() | promise.set_exception

### W2-Q9
- subtopic: ST14
- type: explain
- difficulty: 3
- question: A team "made `std::queue` thread-safe" by wrapping `empty()`, `front()`, `push()` and `pop()` in a class whose methods each lock one mutex. With one producer and one consumer it works; with three consumers it crashes occasionally. Explain why, and specify the replacement interface (names, return types, blocking behaviour, shutdown).

### W2-Q10
- subtopic: ST14
- type: mcq
- difficulty: 2
- question: In a striped hash map with one mutex per bucket, `move_entry(k1, k2)` moves an entry between the buckets of `k1` and `k2`. How should it lock?
- options: A) Lock the bucket of `k1`, then the bucket of `k2`, in argument order B) Use `std::scoped_lock` on both bucket mutexes, and lock only once if both keys map to the same bucket C) Lock all buckets, because two buckets can never be locked safely D) Lock neither; buckets are independent

### W2-Q11
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: Using the given (complete) pool, submit one task per number 1..30 that returns `true` if the number is prime. Collect the futures in submission order and print the count of primes and the largest prime found, as shown.
- starter:
  ```cpp
  #include <condition_variable>
  #include <deque>
  #include <functional>
  #include <future>
  #include <iostream>
  #include <memory>
  #include <mutex>
  #include <thread>
  #include <type_traits>
  #include <vector>

  class ThreadPool {
  public:
      explicit ThreadPool(unsigned n) {
          for (unsigned i = 0; i < n; ++i) workers_.emplace_back([this](std::stop_token st) { run(st); });
      }
      template <class F>
      auto submit(F f) -> std::future<std::invoke_result_t<F>> {
          using R = std::invoke_result_t<F>;
          auto task = std::make_shared<std::packaged_task<R()>>(std::move(f));
          auto fut = task->get_future();
          { std::lock_guard lk(m_); tasks_.emplace_back([task] { (*task)(); }); }
          cv_.notify_one();
          return fut;
      }
  private:
      void run(std::stop_token st) {
          while (true) {
              std::function<void()> task;
              { std::unique_lock lk(m_);
                if (!cv_.wait(lk, st, [this] { return !tasks_.empty(); })) return;
                task = std::move(tasks_.front()); tasks_.pop_front(); }
              task();
          }
      }
      std::mutex m_;
      std::condition_variable_any cv_;
      std::deque<std::function<void()>> tasks_;
      std::vector<std::jthread> workers_;
  };

  bool is_prime(int n) {
      if (n < 2) return false;
      for (int d = 2; d * d <= n; ++d) if (n % d == 0) return false;
      return true;
  }

  int main() {
      ThreadPool pool(3);
      // TODO: 30 tasks, futures in order; count primes and find the largest
      std::cout << "primes: " << 0 << ", largest: " << 0 << '\n';
  }
  ```
- expected:
  ```
  primes: 10, largest: 29
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <deque>
  #include <functional>
  #include <future>
  #include <iostream>
  #include <memory>
  #include <mutex>
  #include <thread>
  #include <type_traits>
  #include <vector>

  class ThreadPool {
  public:
      explicit ThreadPool(unsigned n) {
          for (unsigned i = 0; i < n; ++i) workers_.emplace_back([this](std::stop_token st) { run(st); });
      }
      template <class F>
      auto submit(F f) -> std::future<std::invoke_result_t<F>> {
          using R = std::invoke_result_t<F>;
          auto task = std::make_shared<std::packaged_task<R()>>(std::move(f));
          auto fut = task->get_future();
          { std::lock_guard lk(m_); tasks_.emplace_back([task] { (*task)(); }); }
          cv_.notify_one();
          return fut;
      }
  private:
      void run(std::stop_token st) {
          while (true) {
              std::function<void()> task;
              { std::unique_lock lk(m_);
                if (!cv_.wait(lk, st, [this] { return !tasks_.empty(); })) return;
                task = std::move(tasks_.front()); tasks_.pop_front(); }
              task();
          }
      }
      std::mutex m_;
      std::condition_variable_any cv_;
      std::deque<std::function<void()>> tasks_;
      std::vector<std::jthread> workers_;
  };

  bool is_prime(int n) {
      if (n < 2) return false;
      for (int d = 2; d * d <= n; ++d) if (n % d == 0) return false;
      return true;
  }

  int main() {
      ThreadPool pool(3);
      std::vector<std::future<bool>> results;
      for (int n = 1; n <= 30; ++n) {
          results.push_back(pool.submit([n] { return is_prime(n); }));
      }
      int count = 0, largest = 0;
      for (int n = 1; n <= 30; ++n) {
          if (results[n - 1].get()) {
              ++count;
              largest = n;
          }
      }
      std::cout << "primes: " << count << ", largest: " << largest << '\n';
  }
  ```

### W2-Q12
- subtopic: ST15
- type: true-false
- difficulty: 2
- question: In the course's `jthread` pool, destroying the pool while tasks are still queued discards those tasks, because the stop request makes every idle worker return immediately.

## Answer Key

### W2-Q1
- answer: False
- grading: 1 = False: shared owners are allowed only while no exclusive owner exists [S002]. 0 = True.

### W2-Q2
- answer: A thread holds one mode at a time; `shared_mutex` has no upgrade operation [S002]. If two readers could upgrade in place, each would wait for the other to release its shared hold: deadlock. Correct sequence: release the shared lock; take an exclusive (`unique_lock`) lock; **re-check** whether the entry is still missing (another writer may have inserted it meanwhile); insert only if still absent [S002].
- grading: 1 = no upgrade + two-reader deadlock + release / exclusive / re-check / insert; 0.5 = steps without the re-check, or explanation without steps; 0 = claims an upgrade exists.

### W2-Q3
- answer: B
- grading: 1 = B: block-scope statics are initialized once, thread-safely (concurrent callers wait), and CP.110 recommends them or `call_once` over hand-written DCLP [S011, S010, S002]. A and C are the broken DCLP forms [S024, S016]; D creates one instance per thread, not a singleton. 0 = any other option.

### W2-Q4
- answer: The completion function runs once per phase after all four have arrived and before any is released, so it sees all slot writes of that phase, and its push to `totals` happens before the next phase [S004]. Phase 1: 1+2+3+4 = 10; phase 2: 10+20+30+40 = 100. `main` prints after the jthreads are joined.
- grading: 1 = barrier with noexcept completion summing the slots, two arrive_and_wait per worker, printing only from main after joining, output matches; 0.5 = output matches but the completion function prints itself (allowed) while also printing from workers, or uses two latches; 0 = slots summed without synchronization, or wrong output.

### W2-Q5
- answer: True
- grading: 1 = True: a semaphore remembers releases; the later `acquire()` succeeds at once, so there is no lost wakeup [S004]. 0 = False.

### W2-Q6
- answer: B
- grading: 1 = B: a zero-timeout `wait_for` returns `ready`, `timeout` or `deferred` [S005]. A only reports a shared state (true while running) [S005]; C blocks and consumes the result. 0 = any other option.

### W2-Q7
- answer: The standard says `launch::async` runs the task "as if on a new thread" [S005], so a fresh `thread_local` per task would be expected. MSVC runs these tasks on the Windows thread pool and may reuse a thread, so thread-locals survive between tasks; Microsoft documents this deviation and advises against `thread_local` with `async` [S012]. Portable code may not assume either: which thread runs a task, and how many, is not something to build logic or graded output on (conflict 1 of the course) [S005, S012].
- grading: 1 = names the standard's "as if new thread" model, MSVC's pool/recycled thread, and the conclusion not to depend on thread_local/thread identity in tasks; 0.5 = only the MSVC explanation; 0 = claims the standard requires a pool or that thread_local is reliable.

### W2-Q8
- answer: `set_exception` [S005]
- grading: 1 = set_exception; 0 = set_value, throw, rethrow_exception.

### W2-Q9
- answer: The calls are individually locked but the sequence `empty()` → `front()` → `pop()` is not: with several consumers, two can see one remaining element, both read it, and the second `pop()` acts on an empty queue (UB/crash), an interface race [S030]. A reference from `front()` can also be invalidated by another thread's `pop` [S031]. Replacement: `void push(T)`; `std::optional<T> try_pop()` (non-blocking, nullopt if empty); `std::optional<T> pop()` / `wait_and_pop()` that blocks on a condition variable until an item exists or the queue is closed; `void close()` after which pushes fail and pops drain the remaining items and then report closed [S030, S031]. No `empty()`/`front()` in the concurrent interface (or `empty()` documented as a snapshot only).
- grading: 1 = interface race explained + combined value-returning pops + blocking + close/drain; 0.5 = race explained with only try_pop, or interface without explanation; 0 = "use a recursive mutex" or "lock more often".

### W2-Q10
- answer: B
- grading: 1 = B: two locks in one operation → `scoped_lock` (deadlock-free whatever the order) [S002, S010 CP.21]; the same bucket must be locked once, since locking one mutex twice is UB [S002]. A can deadlock with a concurrent `move_entry(k2, k1)`; C is unnecessarily coarse; D races. 0 = any other option.

### W2-Q11
- answer: Submit 30 tasks returning `is_prime(n)`, keep the futures in order, then `get()` each; the primes up to 30 are 2, 3, 5, 7, 11, 13, 17, 19, 23, 29: 10 of them, largest 29. The order of execution does not matter because results are read in submission order [S025, S005].
- grading: 1 = all tasks submitted before collecting, results via futures in order, output matches; 0.5 = output matches but each future is `get()`-ed right after its submit (serializes); 0 = shared counters updated from tasks without synchronization, or wrong output.

### W2-Q12
- answer: False
- grading: 1 = False: the stop-token wait returns `true` while the queue is non-empty, so workers keep taking tasks after the stop request and exit only when the queue is empty: the pool drains before it joins [S003, S001, S025]. 0 = True.
