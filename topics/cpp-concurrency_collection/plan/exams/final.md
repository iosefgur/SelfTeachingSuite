# Final exam (day 15): C++ concurrency

> Checked against: MSVC 19.51, Study App Run `/std:c++20` · sources read 2026-12-04 [S001–S026, S030, S031]. Closed book; code questions are run on submission. 50 questions, about 46 minutes.

**Section A (F-Q1 … F-Q20) is the week-3 review** (memory model, atomics, lock-free, performance, testing,
coroutines, best practices: ST16–ST25, two questions each). There is no separate W3 file; see `teaching_plan.md`
→ *Day 15*. **Section B (F-Q21 … F-Q50)** is cumulative over weeks 1 and 2 (ST01–ST15, two questions each). The
three code questions (F-Q7, F-Q29, F-Q45) each need only a few changed lines in the starter.

## Questions

### F-Q1
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: Two threads write and read a plain `int` without synchronization. Even if the CPU reads and writes an aligned `int` in one instruction, the program has a data race and therefore undefined behaviour.

### F-Q2
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: `int data = 0; std::atomic<bool> ready{false};` T1: `data = 42; ready.store(true, std::memory_order_release);` T2: `while (!ready.load(std::memory_order_acquire)) {} std::cout << data;`. What can T2 print?
- options: A) 42 or 0, depending on timing B) Only 42 C) Anything: reading `data` is a data race D) Only 0 on x86, because the store may still sit in the store buffer

### F-Q3
- subtopic: ST17
- type: short
- difficulty: 1
- question: Which memory order does `x.store(1)` use when no order is given?
- accept: seq_cst | memory_order_seq_cst | std::memory_order_seq_cst | std::memory_order::seq_cst | sequentially consistent

### F-Q4
- subtopic: ST17
- type: mcq
- difficulty: 3
- question: `x`, `y` are `std::atomic<int>`, both 0. T1: `x.store(1, relaxed); y.store(1, ORDER_W);` T2: `r1 = y.load(ORDER_R); r2 = x.load(relaxed);`. Which outcome is possible when ORDER_W and ORDER_R are both `relaxed`, but impossible when ORDER_W is `release` and ORDER_R is `acquire`?
- options: A) r1 = 0, r2 = 0 B) r1 = 0, r2 = 1 C) r1 = 1, r2 = 0 D) r1 = 1, r2 = 1

### F-Q5
- subtopic: ST18
- type: true-false
- difficulty: 2
- question: `std::atomic_thread_fence(std::memory_order_acq_rel)` is a full fence: like a `seq_cst` fence, it prevents a store before it from being reordered with a load after it.

### F-Q6
- subtopic: ST18
- type: short
- difficulty: 2
- question: Which C++20 class template specialization replaces the deprecated free functions `std::atomic_load(&sp)` / `std::atomic_store(&sp, …)` for a `std::shared_ptr<T> sp`?
- accept: std::atomic<std::shared_ptr<T>> | atomic<shared_ptr<T>> | std::atomic<std::shared_ptr> | atomic<shared_ptr> | std::atomic<shared_ptr<T>>

### F-Q7
- subtopic: ST19
- type: exercise
- difficulty: 2
- language: cpp
- question: `times3()` must atomically replace `value` with `value * 3 % 1000003`. Four threads call it 1,000 times each; because multiplication commutes, the final value is fixed. The starter's load-then-store loses updates. Change only `times3()` into a CAS loop.
- starter:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  std::atomic<long long> value{1};

  void times3() {
      long long v = value.load();
      value.store(v * 3 % 1000003);        // BUG: another thread may have changed value in between
  }

  int main() {
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 4; ++t)
              ts.emplace_back([] { for (int i = 0; i < 1000; ++i) times3(); });
      }
      std::cout << "value = " << value.load() << '\n';
  }
  ```
- expected:
  ```
  value = 400755
  ```
- solution:
  ```cpp
  #include <atomic>
  #include <iostream>
  #include <thread>
  #include <vector>

  std::atomic<long long> value{1};

  void times3() {
      long long v = value.load();
      while (!value.compare_exchange_weak(v, v * 3 % 1000003)) {
          // v was reloaded with the current value; recompute and retry
      }
  }

  int main() {
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 4; ++t)
              ts.emplace_back([] { for (int i = 0; i < 1000; ++i) times3(); });
      }
      std::cout << "value = " << value.load() << '\n';
  }
  ```

### F-Q8
- subtopic: ST19
- type: mcq
- difficulty: 2
- question: Which progress guarantee does a CAS-loop (Treiber) stack `push` give?
- options: A) Wait-free: every thread finishes after a bounded number of attempts B) Lock-free: some thread always makes progress, but a particular thread may retry indefinitely C) Blocking: a descheduled thread can stop all others D) None, because it uses atomics instead of a mutex

### F-Q9
- subtopic: ST20
- type: true-false
- difficulty: 1
- question: If `head.compare_exchange_strong(old, next)` succeeds, no other thread can have modified the stack since `old` was read.

### F-Q10
- subtopic: ST20
- type: mcq
- difficulty: 3
- question: With hazard pointers, when may the library reclaim (delete) an object that a remover has retired?
- options: A) Immediately, because it is no longer reachable from the data structure B) After a grace period in which every pre-existing reader has finished C) Once no hazard pointer has been pointing to it continuously since before it was retired D) When its reference count drops to zero

### F-Q11
- subtopic: ST21
- type: short
- difficulty: 1
- question: What happens when the function passed to `std::transform(std::execution::par, …)` throws an exception? (Name the function that is called.)
- accept: std::terminate | terminate | std::terminate() | terminate() | std::terminate is called

### F-Q12
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: Which call is correct (no data race, no forbidden operation)?
- options: A) `std::for_each(std::execution::par, v.begin(), v.end(), [&](int x) { out.push_back(x * 2); });` B) `std::for_each(std::execution::par_unseq, v.begin(), v.end(), [&](int x) { std::lock_guard l(m); out.push_back(x * 2); });` C) `std::transform(std::execution::par, v.begin(), v.end(), out.begin(), [](int x) { return x * 2; });` with `out` already sized like `v` D) `std::for_each(std::execution::par, v.begin(), v.end(), [&](int x) { total += x; });` with `int total`

### F-Q13
- subtopic: ST22
- type: short
- difficulty: 2
- question: Half of a program's run time parallelizes perfectly. By Amdahl's law, what speedup does it reach on 4 cores? (One decimal.)
- accept: 1.6 | 1.6x | 1.60 | ~1.6

### F-Q14
- subtopic: ST22
- type: true-false
- difficulty: 1
- question: Creating a thread is so cheap that starting one `std::thread` per small task is the recommended design.

### F-Q15
- subtopic: ST23
- type: mcq
- difficulty: 2
- question: A race shows up about once in 50 runs. You add detailed logging around the suspected code, and now it never fails. What is the most likely explanation?
- options: A) The logging fixed the bug, so it can stay B) The logging changed the timing (and added synchronization inside the stream), making the bad interleaving rarer; the bug is still there C) Logging makes all memory accesses sequentially consistent by the standard D) The bug was in the compiler and disappeared on recompilation

### F-Q16
- subtopic: ST23
- type: short
- difficulty: 2
- question: A bug makes a test fail in 10 % of runs. What is the chance (in percent, rounded) of seeing at least one failure in 5 runs?
- accept: 41 | 41% | ~41% | 41 % | 0.41 | 40.95

### F-Q17
- subtopic: ST24
- type: true-false
- difficulty: 1
- question: A C++20 coroutine always resumes on the thread that first called it.

### F-Q18
- subtopic: ST24
- type: mcq
- difficulty: 2
- question: In C++26 senders/receivers, what is a **scheduler**?
- options: A) The operating system component that assigns threads to cores B) A lightweight handle to an execution resource; `schedule(sch)` returns a sender that completes on that resource C) The receiver's error channel D) A C++17 execution policy such as `par`

### F-Q19
- subtopic: ST25
- type: explain
- difficulty: 3
- question: Review this code and name every Core Guidelines CP rule it breaks, with a fix for each: `void start_logger() { std::thread t([] { for (;;) { std::unique_lock<std::mutex>(log_mutex); std::unique_lock lk(q_mutex); q_cv.wait(lk); write(q.front()); q.pop(); } }); t.detach(); }`

### F-Q20
- subtopic: ST25
- type: mcq
- difficulty: 3
- question: Which shutdown order for a producer → bounded queue → worker pool pipeline loses no accepted item and cannot hang?
- options: A) Destroy the queue, then request stop, then join the workers B) Request stop; the producer stops and closes the queue; workers drain the remaining items and exit when `pop()` reports closed-and-empty; join everything; then destroy the queue C) Detach the workers, then destroy the queue D) Request stop and join the workers immediately, without closing the queue; `request_stop()` wakes them

### F-Q21
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: `std::hardware_destructive_interference_size` is 64 on every platform, so a program may print it as part of its portable expected output.

### F-Q22
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: Two threads each increment their **own** counter, `counters[0]` and `counters[1]` (adjacent `long long`s in one array), and the program scales badly. What is the most likely cause and fix?
- options: A) A data race on the array; protect it with a mutex B) False sharing: both counters share one cache line that bounces between the cores; give each counter its own cache line (align/pad) or count locally C) The array is not `volatile` D) The threads run on the same core; call `std::thread::hardware_concurrency()`

### F-Q23
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: `void f() { std::thread t(work); may_throw(); t.join(); }`. What happens if `may_throw()` throws?
- options: A) The thread is joined automatically during stack unwinding B) The thread is detached automatically C) `t`'s destructor runs while it is still joinable and calls `std::terminate` D) Nothing; `work` keeps running and the exception propagates normally

### F-Q24
- subtopic: ST02
- type: short
- difficulty: 1
- question: `void fill(std::vector<int>& v);` Which standard function do you wrap around the argument so that `std::thread t(fill, ___(data));` passes `data` by reference instead of copying it?
- accept: std::ref | ref | std::ref(data) | ref(data)

### F-Q25
- subtopic: ST03
- type: true-false
- difficulty: 2
- question: `jt.request_stop()` forcibly terminates the thread of a `std::jthread` `jt` at its current instruction.

### F-Q26
- subtopic: ST03
- type: short
- difficulty: 2
- question: Which C++20 class template registers a callback that is invoked when stop is requested on a given `std::stop_token`?
- accept: std::stop_callback | stop_callback | std::stop_callback<F> | stop_callback<F>

### F-Q27
- subtopic: ST04
- type: mcq
- difficulty: 3
- question: `std::atomic<int> balance{100};` Two threads each withdraw 80 with `if (balance.load() >= 80) { balance.fetch_sub(80); pay_out(80); }`. Which statement is correct?
- options: A) It is a data race, so the behaviour is undefined B) It has no data race, but it has a race condition: both threads may pass the check and pay out, leaving `balance` at −60 C) It is correct, because each operation is atomic D) It is correct on x86 but not on ARM

### F-Q28
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: A data race requires two conflicting accesses to the same memory location from different threads, at least one of them a write, not ordered by happens-before, and not both atomic.

### F-Q29
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: Four threads each count 25,000 hits under `hits_mutex`, yet the total is wrong. Find the bug in the locking line and fix it (one line).
- starter:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  std::mutex hits_mutex;
  long hits = 0;

  int main() {
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 4; ++t) {
              ts.emplace_back([] {
                  for (int i = 0; i < 25'000; ++i) {
                      std::unique_lock<std::mutex>(hits_mutex);
                      ++hits;
                  }
              });
          }
      }
      std::cout << "hits = " << hits << '\n';
  }
  ```
- expected:
  ```
  hits = 100000
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>
  #include <vector>

  std::mutex hits_mutex;
  long hits = 0;

  int main() {
      {
          std::vector<std::jthread> ts;
          for (int t = 0; t < 4; ++t) {
              ts.emplace_back([] {
                  for (int i = 0; i < 25'000; ++i) {
                      std::unique_lock<std::mutex> lock(hits_mutex);   // named: really locks
                      ++hits;
                  }
              });
          }
      }
      std::cout << "hits = " << hits << '\n';
  }
  ```

### F-Q30
- subtopic: ST05
- type: short
- difficulty: 1
- question: Name the C++11 RAII class that locks a mutex in its constructor, unlocks it in its destructor, and offers no other operations.
- accept: std::lock_guard | lock_guard | std::lock_guard<std::mutex> | lock_guard<std::mutex>

### F-Q31
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: Acquiring locks in one global order (or with `std::scoped_lock`) prevents deadlock by breaking which Coffman condition?
- options: A) Mutual exclusion B) Hold and wait C) No preemption D) Circular wait

### F-Q32
- subtopic: ST06
- type: explain
- difficulty: 3
- question: "Deadlock needs at least two threads and two mutexes." Refute this with a one-thread example, then show a two-thread, two-mutex deadlock and two different ways to prevent it.

### F-Q33
- subtopic: ST07
- type: true-false
- difficulty: 2
- question: With `cv.wait(lock, [&] { return ready; })`, a `notify_one()` that happens **before** the waiting thread calls `wait` is not lost, because the predicate is checked before blocking.

### F-Q34
- subtopic: ST07
- type: mcq
- difficulty: 2
- question: Why must a condition-variable wait check a predicate in a loop (or use the predicate overload)?
- options: A) Because `notify_one` wakes all waiters B) Because a wait can return without a matching notification (spurious wakeup), and another thread may have consumed the state before this one reacquired the lock C) Because the mutex is not locked after `wait` returns D) Only for `condition_variable_any`

### F-Q35
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: A bounded queue follows the close semantics of the concurrent-queue proposal P0260. After `close()`, which behaviour is correct?
- options: A) Pushes still succeed; pops fail at once B) Pushes fail; pops return the items still in the queue, and only when it is empty do they report "closed" C) Every queued item is discarded and all calls throw D) Pops block forever until a new item arrives

### F-Q36
- subtopic: ST08
- type: short
- difficulty: 1
- question: In a bounded blocking queue, `push` waits while the queue is ___. (One word.)
- accept: full | is full | at capacity

### F-Q37
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: A reader holds `std::shared_lock<std::shared_mutex>` and decides it must write. What is correct?
- options: A) Call `lock()` on the shared_mutex while holding the shared lock; it upgrades atomically B) There is no upgrade: release the shared lock, take a `std::unique_lock`, and re-check the condition, since it may have changed in between C) Writers may modify the data under a shared lock if they are quick D) Convert the `shared_lock` into a `unique_lock` with `std::move`

### F-Q38
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: Several threads may hold the same `std::shared_mutex` in shared mode (for example through `std::shared_lock`) at the same time, while exclusive ownership excludes every other owner.

### F-Q39
- subtopic: ST10
- type: short
- difficulty: 1
- question: Which standard function runs a callable exactly once, even when several threads call it at the same time with the same `std::once_flag`?
- accept: std::call_once | call_once | std::call_once() | call_once()

### F-Q40
- subtopic: ST10
- type: explain
- difficulty: 3
- question: Explain why classic double-checked locking (`if (!p) { lock; if (!p) p = new T; }` with a plain pointer) was broken before C++11, give the correct C++11 atomic version in a few lines, and say what you should normally write instead.

### F-Q41
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: Which statement about `std::latch` and `std::barrier` is correct?
- options: A) Both can be reused for any number of phases B) A latch is single-use (its counter only goes down to zero once); a barrier is reusable, resets after each phase and can run a completion function once per phase C) A barrier is single-use; a latch is reusable D) A latch's completion function runs on the thread that created it

### F-Q42
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: A `std::counting_semaphore` (or `binary_semaphore`) may be released by a different thread than the one that acquired it.

### F-Q43
- subtopic: ST12
- type: mcq
- difficulty: 3
- question: How do you check, without blocking, whether the result of `std::future<int> f` (from `std::async(std::launch::async, …)`) is ready?
- options: A) `f.valid()` returns true once the task has finished B) `f.wait_for(std::chrono::seconds(0)) == std::future_status::ready` C) `f.get()` returns 0 while the task is still running D) Compare `f.share()` with `nullptr`

### F-Q44
- subtopic: ST12
- type: true-false
- difficulty: 2
- question: The destructor of the last `std::future` referring to the shared state of a `std::async(std::launch::async, …)` call blocks until the task has finished.

### F-Q45
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: `worker` sums the tokens of a job and reports through a `std::promise<int>`. For the second job `parse_sum` throws, the exception escapes the thread and the program terminates. Change only `worker` so that the exception is delivered to `main` through the future, where the existing `catch` prints it.
- starter:
  ```cpp
  #include <future>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <thread>
  #include <vector>

  int parse_sum(const std::vector<std::string>& tokens) {
      int sum = 0;
      for (const auto& t : tokens) {
          if (t.empty() || t.find_first_not_of("0123456789") != std::string::npos)
              throw std::invalid_argument("bad token " + t);
          sum += std::stoi(t);
      }
      return sum;
  }

  void worker(std::promise<int> p, std::vector<std::string> tokens) {
      p.set_value(parse_sum(tokens));      // BUG: an exception here escapes the thread
  }

  int main() {
      std::vector<std::vector<std::string>> jobs{{"10", "20", "30"}, {"5", "x", "7"}};
      for (auto& job : jobs) {
          std::promise<int> p;
          std::future<int> f = p.get_future();
          std::jthread t(worker, std::move(p), job);
          try {
              int sum = f.get();               // rethrows the worker's exception, if any
              std::cout << "sum = " << sum << '\n';
          } catch (const std::exception& e) {
              std::cout << "error: " << e.what() << '\n';
          }
      }
  }
  ```
- expected:
  ```
  sum = 60
  error: bad token x
  ```
- solution:
  ```cpp
  #include <future>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <thread>
  #include <vector>

  int parse_sum(const std::vector<std::string>& tokens) {
      int sum = 0;
      for (const auto& t : tokens) {
          if (t.empty() || t.find_first_not_of("0123456789") != std::string::npos)
              throw std::invalid_argument("bad token " + t);
          sum += std::stoi(t);
      }
      return sum;
  }

  void worker(std::promise<int> p, std::vector<std::string> tokens) {
      try {
          p.set_value(parse_sum(tokens));
      } catch (...) {
          p.set_exception(std::current_exception());   // rethrown by f.get() in main
      }
  }

  int main() {
      std::vector<std::vector<std::string>> jobs{{"10", "20", "30"}, {"5", "x", "7"}};
      for (auto& job : jobs) {
          std::promise<int> p;
          std::future<int> f = p.get_future();
          std::jthread t(worker, std::move(p), job);
          try {
              int sum = f.get();               // rethrows the worker's exception, if any
              std::cout << "sum = " << sum << '\n';
          } catch (const std::exception& e) {
              std::cout << "error: " << e.what() << '\n';
          }
      }
  }
  ```

### F-Q46
- subtopic: ST13
- type: short
- difficulty: 1
- question: Which member function of `std::packaged_task` (and of `std::promise`) returns the `std::future` for its result?
- accept: get_future | get_future() | .get_future() | std::packaged_task::get_future

### F-Q47
- subtopic: ST14
- type: mcq
- difficulty: 3
- question: A "thread-safe" queue locks its mutex in each of `empty()`, `front()` and `pop()`. Consumers run `if (!q.empty()) { auto x = q.front(); q.pop(); use(x); }`. What is wrong, and what is the fix?
- options: A) Nothing: every member function is locked B) An interface race: between the calls another consumer can take the item, so `front()` may hit an empty queue or two consumers get the same item; offer one combined operation such as `std::optional<T> try_pop()` (or a blocking `wait_and_pop`) C) The mutex should be recursive D) `front()` should return by reference

### F-Q48
- subtopic: ST14
- type: true-false
- difficulty: 2
- question: If every public member function of a class locks the same internal mutex, every way of using the class from several threads is free of race conditions.

### F-Q49
- subtopic: ST15
- type: mcq
- difficulty: 3
- question: A task running on a fixed-size thread pool calls `pool.wait_for_all_tasks()` (which blocks until the pool's task count is zero). What happens?
- options: A) It returns at once, because the calling task is not counted B) It waits for itself: the count can never reach zero while the calling task is still running, so it hangs (deadlock) C) The pool starts an extra worker to finish the wait D) It throws `std::system_error` as the standard requires

### F-Q50
- subtopic: ST15
- type: true-false
- difficulty: 2
- question: A thread pool can store a `std::packaged_task<int()>` directly in a `std::function<void()>` because `packaged_task` is copyable.

## Answer Key

### F-Q1
- answer: True
- grading: 1 = True: two unsynchronized conflicting accesses, at least one a write, are a data race and UB regardless of the hardware; there are no "benign" races in C++ [S006, S011]. 0 = False.

### F-Q2
- answer: B
- grading: 1 = B: the release store synchronizes-with the acquire load that reads `true`, so `data = 42` happens-before the read [S006, S015]. A ignores synchronizes-with; C would be true with relaxed orders; D is the "store buffer" misconception. 0 = any other option.

### F-Q3
- answer: `memory_order_seq_cst` [S006, S012]
- grading: 1 = seq_cst; 0 = relaxed, release, acq_rel.

### F-Q4
- answer: C
- grading: 1 = C: with relaxed orders T2 may see `y == 1` but still the old `x`; with a release store of `y` and an acquire load that reads 1, `x = 1` happens-before the read of `x`, so r2 must be 1 [S015, S006]. A, B and D are possible in both cases. 0 = any other option.

### F-Q5
- answer: False
- grading: 1 = False: an acq_rel fence is acquire plus release; only a `seq_cst` fence orders an earlier store before a later load [S007, S015]. (The slide claim S028 p. 44 is wrong.) 0 = True.

### F-Q6
- answer: `std::atomic<std::shared_ptr<T>>` (C++20) [S007]
- grading: 1 = atomic<shared_ptr<T>>; 0 = atomic_ref, shared_ptr alone, atomic<T*>.

### F-Q7
- answer: Replace the load/store pair with a CAS loop: `long long v = value.load(); while (!value.compare_exchange_weak(v, v * 3 % 1000003)) {}`. A failed CAS reloads `v`, so the new value is always computed from the current one and no update is lost [S007, S016]. 4,000 multiplications by 3 mod 1,000,003 give 400,755 in any order.
- grading: 1 = CAS loop recomputing from the reloaded value, output matches; 0.5 = output matches using a mutex; 0 = unchanged load/store, or `compare_exchange` without a loop (updates lost), or wrong output.

### F-Q8
- answer: B
- grading: 1 = B: a CAS fails only because another thread's CAS succeeded, so the system progresses, but one thread may starve [S017 14.2, S016]. A is wait-free; C describes locks; D confuses "lock-free" with "no mutex". 0 = any other option.

### F-Q9
- answer: False
- grading: 1 = False: the CAS compares only the value; other threads may have popped and pushed back the same address in between (ABA) [S017 14.2]. 0 = True.

### F-Q10
- answer: C
- grading: 1 = C [S020 P2530]. A is the unsafe immediate delete; B is RCU's grace period; D is reference counting. 0 = any other option.

### F-Q11
- answer: `std::terminate` [S008]
- grading: 1 = terminate; 0 = "the exception propagates", "it is ignored".

### F-Q12
- answer: C
- grading: 1 = C: each call writes its own pre-sized element, so there is no race [S008]. A and D race on shared data; B locks a mutex under `par_unseq`, which is vectorization-unsafe. 0 = any other option.

### F-Q13
- answer: 1 / (0.5 + 0.5/4) = 1 / 0.625 = 1.6 [S026]
- grading: 1 = 1.6; 0 = 2, 4, 2.5.

### F-Q14
- answer: False
- grading: 1 = False: thread creation and destruction are significant costs (CP.41); amortize them with a fixed pool [S010, S025]. (The slide claim "very cheap", S029 p. 60, is wrong.) 0 = True.

### F-Q15
- answer: B
- grading: 1 = B: added tracing changes timing and can hide a heisenbug [S017 11.6]. A: the race is still there; C is false; D is unfounded. 0 = any other option.

### F-Q16
- answer: 1 − 0.9⁵ ≈ 0.41 → about 41 % [S017 11.6]
- grading: 1 = 41 %; 0 = 50 %, 10 %, 59 %.

### F-Q17
- answer: False
- grading: 1 = False: a coroutine continues on whichever thread resumes its handle, which may be a different one [S009]. 0 = True.

### F-Q18
- answer: B
- grading: 1 = B [S009, S019]. A is the OS scheduler; C confuses channels; D confuses the C++17 policies with C++26 senders. 0 = any other option.

### F-Q19
- answer: (1) `std::unique_lock<std::mutex>(log_mutex);` declares a new variable named `log_mutex` and locks nothing: CP.44, name your locks (`std::unique_lock lk2(log_mutex);`, or drop it if unused). (2) `q_cv.wait(lk);` without a predicate: CP.42, use `q_cv.wait(lk, [] { return !q.empty() || stopping; });` (spurious and lost wakeups; `front()` on an empty queue). (3) `t.detach()`: CP.26 / CP.25, don't detach; own the thread (a `std::jthread` member joined at shutdown). (4) `for (;;)` with no way to stop and a detached thread: use a `stop_token` / stop flag checked in the wait predicate [S001]. (5) Optional: `write()` runs while `q_mutex` is held: CP.43 (and CP.22 if `write` is unknown code); pop the item under the lock and write after unlocking [S010].
- grading: 1 = at least CP.44, CP.42 and CP.26 with fixes; 0.5 = two of them; 0 = one or none.

### F-Q20
- answer: B
- grading: 1 = B: close lets the workers drain and exit; joining before destroying prevents use-after-destruction [S031, S003, S010 CP.23]. A and C destroy the queue while threads use it; D: `request_stop()` only sets a flag; workers blocked in `pop()` wait forever unless the queue is closed (or the wait uses the token) [S001]. 0 = any other option.

### F-Q21
- answer: False
- grading: 1 = False: the value is implementation-defined (64 on this course's MSVC), never portable output [S012, index conflict 15]. 0 = True.

### F-Q22
- answer: B
- grading: 1 = B: false sharing [S017 3.2.3]. A: different elements are different memory locations, no data race; C: volatile is irrelevant; D: `hardware_concurrency()` only reports a number. 0 = any other option.

### F-Q23
- answer: C
- grading: 1 = C: destroying a joinable `std::thread` calls `std::terminate`; use `std::jthread` or join on every path [S001, S010 CP.25]. 0 = any other option.

### F-Q24
- answer: `std::ref` [S001]
- grading: 1 = std::ref; 0 = std::move, `&data`, std::cref (const, would not compile with a non-const reference parameter).

### F-Q25
- answer: False
- grading: 1 = False: `request_stop()` only sets the shared stop state; the thread stops when its code checks the `stop_token` (cooperative cancellation) [S001, S018]. 0 = True.

### F-Q26
- answer: `std::stop_callback` [S001]
- grading: 1 = stop_callback; 0 = stop_source, stop_token, jthread.

### F-Q27
- answer: B
- grading: 1 = B: all accesses are atomic, so there is no data race, but check-then-act is not one atomic operation: a race condition that breaks the invariant [S006, S010 CP.2]. Fix: a CAS loop (subtract only if the balance still covers the amount) or a mutex around the whole transaction. 0 = any other option.

### F-Q28
- answer: True
- grading: 1 = True: that is the definition of a data race [S006, S011]. 0 = False.

### F-Q29
- answer: `std::unique_lock<std::mutex>(hits_mutex);` declares a new default-constructed `unique_lock` **named** `hits_mutex` that shadows the global mutex and locks nothing, so `++hits` races. Name the lock: `std::unique_lock<std::mutex> lock(hits_mutex);` (or `std::lock_guard lock(hits_mutex);`) [S010 CP.44, S002].
- grading: 1 = a named lock on `hits_mutex`, output matches; 0.5 = output matches with an atomic counter instead of fixing the lock; 0 = wrong output.

### F-Q30
- answer: `std::lock_guard` [S002]
- grading: 1 = lock_guard; 0 = unique_lock (has more operations), scoped_lock (C++17, several mutexes).

### F-Q31
- answer: D
- grading: 1 = D: a single acquisition order makes a cycle of waits impossible [S026, S017 7.1, S002]. 0 = any other option.

### F-Q32
- answer: One thread: locking a non-recursive `std::mutex` it already holds (e.g. a member function that locks `m` and calls another member that locks `m` again) deadlocks with one thread and one mutex; "Deadlock can therefore occur even given but one thread and one lock!" [S017 7.1.1] (formally UB for `std::mutex` [S002]). Two threads: T1 locks A then B, T2 locks B then A; each holds one and waits for the other (circular wait) [S026]. Prevention: lock both with `std::scoped_lock(a, b)` / `std::lock` [S010 CP.21]; or a global lock order/hierarchy (always A before B) [S017 7.1]; or `try_lock` with back-off; and never call unknown code under a lock (CP.22).
- grading: 1 = one-thread example + two-thread cycle + two valid preventions; 0.5 = two of these; 0 = accepts the claim.

### F-Q33
- answer: True
- grading: 1 = True: the predicate overload checks `ready` under the lock before blocking; if the notifier set `ready` (under the mutex) before notifying, the waiter sees it and does not block [S003, S010 CP.42]. 0 = False.

### F-Q34
- answer: B
- grading: 1 = B: spurious wakeups and "stolen" state make the condition untrue at wake-up [S003, S010 CP.42]. A: `notify_one` wakes one; C: the mutex is reacquired before `wait` returns; D: applies to both. 0 = any other option.

### F-Q35
- answer: B
- grading: 1 = B: after close, pushes fail; pops drain remaining items and then report closed [S031]. 0 = any other option.

### F-Q36
- answer: full [S003, S030]
- grading: 1 = full; 0 = empty, locked.

### F-Q37
- answer: B
- grading: 1 = B: `std::shared_mutex` has no upgrade; release, lock exclusively, re-check [S002]. A deadlocks (or is UB) because the thread already owns the mutex in shared mode; C is a data race; D does not compile. 0 = any other option.

### F-Q38
- answer: True
- grading: 1 = True: shared mode allows many concurrent owners; exclusive mode allows exactly one and no shared owners [S002]. 0 = False.

### F-Q39
- answer: `std::call_once` [S002]
- grading: 1 = call_once; 0 = once_flag alone, lock_guard, static.

### F-Q40
- answer: Before C++11 there was no memory model: the compiler or CPU could publish the pointer before the constructor's writes became visible, so a second thread could pass the unlocked first check and use a half-built object; `volatile` did not help [S024, S016]. C++11: `std::atomic<T*> p; T* q = p.load(std::memory_order_acquire); if (!q) { std::lock_guard l(m); q = p.load(std::memory_order_relaxed); if (!q) { q = new T; p.store(q, std::memory_order_release); } } return q;` [S016, S010 CP.111]. Normally write a function-local `static T instance;` (thread-safe initialization since C++11) or `std::call_once` instead (CP.110) [S010, S011, S013].
- grading: 1 = reordering/visibility reason + acquire/release (or seq_cst) version + static/call_once recommendation; 0.5 = two of the three; 0 = says DCLP still cannot be fixed, or uses volatile.

### F-Q41
- answer: B
- grading: 1 = B [S004, S021]. A, C: a latch is single-use; D: a latch has no completion function (a barrier's runs on an unspecified participating thread). 0 = any other option.

### F-Q42
- answer: True
- grading: 1 = True: semaphores have no ownership; any thread may `release` (unlike a mutex, which must be unlocked by its owner) [S004, S021]. 0 = False.

### F-Q43
- answer: B
- grading: 1 = B [S005]. A: `valid()` only says the future has a shared state (it becomes false after `get()`); the slide claim S028 p. 118 is wrong. C: `get()` blocks; D is meaningless. 0 = any other option.

### F-Q44
- answer: True
- grading: 1 = True: the shared state of a `std::async` launch makes the last future's destructor wait for the task [S005, S012]. 0 = False.

### F-Q45
- answer: Wrap the body: `try { p.set_value(parse_sum(tokens)); } catch (...) { p.set_exception(std::current_exception()); }`. The promise stores the exception in the shared state and `f.get()` rethrows it in `main` [S005, S010 CP.60].
- grading: 1 = `set_exception(std::current_exception())` in a catch, output matches; 0.5 = output matches but the worker stores a sentinel value or a string instead of the exception; 0 = the exception still escapes (`std::terminate`) or wrong output.

### F-Q46
- answer: `get_future()` [S005]
- grading: 1 = get_future; 0 = get, share, valid.

### F-Q47
- answer: B
- grading: 1 = B: the interface race and the combined-operation fix [S030, S023, S031]. A ignores the gap between calls; C and D do not close it. 0 = any other option.

### F-Q48
- answer: False
- grading: 1 = False: locking each call does not make a **sequence** of calls atomic; a caller combining calls (check-then-act) still has a race condition: the interface race [S030, S023]. 0 = True.

### F-Q49
- answer: B
- grading: 1 = B: waiting on its own pool from a task waits for itself and hangs; S025 warns of exactly this deadlock (its pool can optionally throw instead, but that is the library's choice, not a standard rule) [S025]. 0 = any other option.

### F-Q50
- answer: False
- grading: 1 = False: `std::packaged_task` is move-only and `std::function` (C++20) requires copyable callables; wrap it in a `std::shared_ptr` and call it through the pointer (or use C++23 `std::move_only_function`, text only on this course) [S005]. 0 = True.
