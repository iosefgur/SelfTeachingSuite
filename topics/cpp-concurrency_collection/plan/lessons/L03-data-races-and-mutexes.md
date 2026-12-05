---
id: L03
title: "Data races, race conditions and RAII locking"
subtopics: [ST04, ST05]
minutes: 60
prerequisites: [L02]
---
# Data races, race conditions and RAII locking

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · sources read 2026-12-04 [S002, S006, S010, S011, S013, S014, S015]

Two words that sound alike name two different bugs. A **data race** is a property of memory accesses and makes
the program undefined. A **race condition** is a property of your logic and makes the result depend on timing.
Locks fix the first automatically and the second only if they cover the whole logical operation.

## Objectives
By the end you can:
1. **Define** a data race precisely and explain why it is undefined behaviour, not "a stale value".
2. **Distinguish** a data race from a race condition (check-then-act) and find both in code.
3. **State** which concurrent accesses to standard containers are safe.
4. **Choose** between `lock_guard`, `unique_lock` and `scoped_lock`, and avoid the unnamed-lock bug.
5. **Design** a class whose mutex sits beside the data it guards, with short critical sections.

## Theory

### What exactly is a data race
Two evaluations **conflict** if one of them modifies a memory location and the other reads or modifies the same
location [S011, S006]. A program has a **data race** if two conflicting actions are potentially concurrent, at
least one is not atomic, and neither **happens before** the other [S011]. The standard's verdict is short:
"Any such data race results in undefined behavior." ([intro.races] ¶17) [S011].

The escape routes are exactly the ones in the definition [S006]:
- make both accesses **atomic** (`std::atomic<T>`), or
- order them with **happens-before**: a mutex unlock synchronizes-with the next lock of the same mutex, a
  thread's start is ordered after its constructor, `join()` after the thread's end, and so on.

"Undefined" is meant literally. Because a race-free program cannot tell, the compiler may keep a shared
variable in a register, merge or split loads, or turn a `switch` on a shared value into a jump table that jumps
anywhere if the value changes between two reads (CP.2's example) [S010]. The standard also forbids the opposite
trick: compilers must not **introduce** writes to shared memory that the program did not ask for [S011]. A data
race on an `int` is therefore not "you may get an old value"; it is "the program has no meaning" [S006, S011].

▶ Check: see L03-Q1

### Data race vs race condition
A **race condition** is a logic bug: the outcome depends on the order in which threads happen to run, even if
every single access is synchronized. The classic shape is **check-then-act**:

```cpp
// Fragment: no data race (balance is atomic), but a race condition
std::atomic<int> balance{100};
bool withdraw(int amount) {
    if (balance.load() >= amount) {    // check
        balance -= amount;             // act: another thread may have withdrawn in between
        return true;
    }
    return false;
}
```

Two threads withdrawing 80 can both pass the check and drive the balance to −60. Every access is atomic, so
there is **no data race and no UB**, yet the invariant "balance ≥ 0" breaks [S006]. Atomicity is **per
operation**; the invariant spans two operations. The fix is to make check and act **one** critical section
(a mutex around both) or one atomic read-modify-write (a CAS loop, day 13).

| | Data race | Race condition |
|---|---|---|
| Level | memory accesses | program logic / invariants |
| Defined by | the standard ([intro.races]) | your specification |
| Consequence | undefined behaviour | wrong but defined result |
| Typical fix | atomics or a lock around the access | widen the critical section to the whole logical operation |

▶ Check: see L03-Q1

### Containers and other things that are *not* races
Data races are about the **same memory location**. All standard containers except `std::vector<bool>` allow
different threads to modify **different elements** concurrently without a data race; modifying the same element,
or the container itself (`push_back`, `insert`, `erase`), concurrently with any other access is a race [S006].
`std::vector<bool>` is the exception because its "elements" are bits packed into shared words [S006].

Two reads never conflict, so read-only shared data (initialized before the threads start, or published with
proper synchronization) needs no lock [S011, S006].

Finding races is hard because a racy program usually *seems* to work. Clang's ThreadSanitizer instruments
memory accesses and reports both conflicting accesses with stack traces [S014]; it is not available with MSVC,
which offers AddressSanitizer for memory errors but no thread sanitizer [S013]. Day 14 returns to testing.

▶ Check: see L03-Q2

### The RAII lock family
A `std::mutex` is exclusive and non-recursive: locking it again from the owning thread is undefined, and so is
destroying it while it is owned [S002]. You should almost never call `lock()`/`unlock()` yourself (CP.20) [S010];
use an RAII wrapper [S002]:

| Wrapper | Use it when |
|---|---|
| `std::lock_guard<std::mutex>` (C++11) | one mutex, locked for exactly one scope; the cheapest choice |
| `std::unique_lock<std::mutex>` (C++11) | you need flexibility: `defer_lock`, `try_to_lock`, `adopt_lock`, timed locking, early `unlock()` and re-`lock()`, moving the lock, `owns_lock()`; required by `std::condition_variable` |
| `std::scoped_lock` (C++17) | zero or more mutexes; with several it locks them with a deadlock-avoidance algorithm (day 4) |

Two traps:
- `unique_lock::release()` gives up the association **without unlocking**; you then own an unlocked
  responsibility [S002].
- **Unnamed locks** (CP.44) [S010, S002]. `std::scoped_lock{m};` constructs a temporary that unlocks at the end of
  the statement, protecting nothing. `std::unique_lock<std::mutex>(m);` is worse: it *declares a new variable
  named `m`* (a default-constructed lock that owns nothing), shadowing the mutex. Always give the lock a name:
  `std::scoped_lock lk(m);`.

▶ Check: see L03-Q3

### Designing with a mutex
Three Core Guidelines turn locking into design [S010]:
- **CP.50: define a mutex together with the data it guards.** Put the mutex and the data in the same class,
  make the data private, and lock inside every member function that touches it. The proposed
  `synchronized_value<T>` (P0290, not standard) packages exactly this idea [S010].
- **CP.43: minimize time spent in a critical section.** Compute outside the lock, lock only to read or publish
  shared state. Long critical sections serialize the threads and invite deadlock [S010].
- **CP.3: minimize explicit sharing of writable data.** The less you share, the less you lock [S010].

The lock also provides **visibility**: everything a thread wrote before `unlock()` is visible to the next thread
that `lock()`s the same mutex, because unlock synchronizes-with that lock [S006, S015]. Two threads using
**different** mutexes to "protect" the same data get no such guarantee: one mutex per invariant, used by
everyone.

▶ Check: see L03-Q4

## Worked examples

### Example 1: an account whose check and act are one critical section
`Account` keeps its mutex beside its data (CP.50). `try_withdraw` checks and acts under one lock, so the
"never negative" invariant holds whatever the scheduling. Four threads each try 50 withdrawals of 10 from a
balance of 1000: exactly 100 succeed.

```cpp
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

class Account {
public:
    explicit Account(int initial) : balance_(initial) {}

    bool try_withdraw(int amount) {
        std::lock_guard<std::mutex> lk(m_);      // check and act under ONE lock
        if (balance_ < amount) {
            return false;
        }
        balance_ -= amount;
        return true;
    }

    int balance() const {
        std::lock_guard<std::mutex> lk(m_);
        return balance_;
    }

private:
    mutable std::mutex m_;                       // beside the data it guards
    int balance_;
};

int main() {
    Account acc(1000);
    std::vector<int> successes(4, 0);
    std::vector<std::thread> threads;
    for (int t = 0; t < 4; ++t) {
        threads.emplace_back([&acc, &successes, t] {
            for (int i = 0; i < 50; ++i) {
                if (acc.try_withdraw(10)) {
                    ++successes[t];              // own element: no race
                }
            }
        });
    }
    for (auto& th : threads) {
        th.join();
    }
    int total = 0;
    for (int s : successes) {
        total += s;
    }
    std::cout << "successful withdrawals: " << total << '\n';
    std::cout << "final balance: " << acc.balance() << '\n';
}
```
Output:
```text
successful withdrawals: 100
final balance: 0
```
How many succeed *per thread* depends on scheduling, so the program prints only the total.

### Example 2: compute outside, merge inside (CP.43)
Each thread builds a **local** histogram of word lengths without any lock, then merges it into the shared one
under a short critical section using `std::unique_lock` with `std::defer_lock` (locked only when needed).

```cpp
#include <array>
#include <iostream>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

struct Histogram {
    std::mutex m;
    std::array<int, 8> bins{};                   // bins[k] = number of words of length k (k < 8)
};

void count_words(const std::string& text, Histogram& shared) {
    std::array<int, 8> local{};                  // no sharing while we work
    std::istringstream in(text);
    std::string w;
    while (in >> w) {
        if (w.size() < local.size()) {
            ++local[w.size()];
        }
    }
    std::unique_lock<std::mutex> lk(shared.m, std::defer_lock);
    lk.lock();                                   // short critical section: just the merge
    for (std::size_t k = 0; k < local.size(); ++k) {
        shared.bins[k] += local[k];
    }
}   // lk unlocks here

int main() {
    std::vector<std::string> texts = {"a bb ccc dddd", "bb bb ccc", "a a a eeeee"};
    Histogram h;
    std::vector<std::thread> threads;
    for (const auto& t : texts) {
        threads.emplace_back(count_words, std::cref(t), std::ref(h));
    }
    for (auto& th : threads) {
        th.join();
    }
    for (std::size_t k = 1; k <= 5; ++k) {
        std::cout << "length " << k << ": " << h.bins[k] << '\n';
    }
}
```
Output:
```text
length 1: 4
length 2: 3
length 3: 2
length 4: 1
length 5: 1
```

### Example 3: the unnamed lock protects nothing
A single-threaded demonstration: after the statement `std::lock_guard<std::mutex>{m};` the temporary is already
destroyed, so `try_lock()` succeeds. With a named lock the mutex stays locked until the end of the scope [S010,
S002].

```cpp
#include <iostream>
#include <mutex>

int main() {
    std::mutex m;
    {
        std::lock_guard<std::mutex>{m};          // BUG: temporary, unlocked at the semicolon
        bool got = m.try_lock();
        std::cout << "unnamed lock: try_lock " << (got ? "succeeded (mutex was free)" : "failed") << '\n';
        if (got) {
            m.unlock();
        }
    }
    {
        std::lock_guard<std::mutex> lk(m);        // named: held until the closing brace
        std::cout << "named lock: holding the mutex for the whole scope\n";
    }
}
```
Output:
```text
unnamed lock: try_lock succeeded (mutex was free)
named lock: holding the mutex for the whole scope
```
When you run it, MSVC's library also prints warning C4858 ("discarding return value: A lock should be stored in a
variable…") for the buggy line: on this compiler, read your warnings. Other compilers may stay silent, which is
why CP.44 exists [S010]. (We only call `try_lock()` on the free mutex. Calling it while *this* thread owns the mutex would be undefined
behaviour [S002].)

## Common misconceptions
- **"A data race just gives an old or torn value."** It is undefined behaviour; the compiler may transform the code in ways that break it completely [S011, S006, S010].
- **"Atomics make my logic thread-safe."** They remove data races, not race conditions; a check and an act are two operations [S006].
- **"Two threads writing different elements of one vector is a race."** Not for different elements (except `vector<bool>`); `push_back` concurrently with anything is [S006].
- **"`std::scoped_lock{m};` locks until the end of the block."** An unnamed temporary unlocks at the end of the statement (CP.44) [S010, S002].
- **"`unique_lock::release()` unlocks."** It disassociates without unlocking [S002].
- **"Locking the same `std::mutex` twice in one thread just works."** Undefined behaviour [S002].
- **"It passed the tests, so there is no race."** Racy programs often seem to work; use a race detector such as TSan where available (not MSVC) [S014, S013].

## Summary
- Data race = conflicting accesses, at least one non-atomic, not ordered by happens-before; it is UB [S011, S006].
- Race condition = timing-dependent logic (check-then-act); fix by making the whole logical operation one critical section [S006].
- Different container elements are independent (except `vector<bool>`); container-level changes need a lock [S006].
- Use RAII locks: `lock_guard` (simple), `unique_lock` (flexible, cv), `scoped_lock` (several mutexes); always name them [S002, S010].
- Keep the mutex beside its data (CP.50), critical sections short (CP.43), sharing minimal (CP.3); unlock→lock gives visibility [S010, S006].

## Check questions

### L03-Q1
- subtopic: ST04
- type: mcq
- difficulty: 2
- question: Which of these is a **race condition but not a data race**?
- options: A) Two threads do `++counter` on a plain `int counter` without a lock B) Two threads each run `if (seats.load() > 0) seats.fetch_sub(1);` on a `std::atomic<int> seats` C) One thread writes `v[0]` and another writes `v[1]` of a `std::vector<int>` D) One thread calls `v.push_back(1)` while another reads `v[0]`
- answer: B
- grading: 1 = B: every access is atomic, so there is no data race, but the check and the decrement are two operations and both threads can pass the check with one seat left [S006]. A and D are data races (UB) [S011, S006]; C is neither (different elements) [S006]. 0 = any other option.

### L03-Q2
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: Two threads may concurrently assign to different elements of a `std::vector<bool>` without a data race, just as with `std::vector<int>`.
- answer: False
- grading: 1 = False: `vector<bool>` is the exception to the container rule; its elements are packed bits sharing memory locations, so writing two of them concurrently can be a data race [S006]. 0 = True.

### L03-Q3
- subtopic: ST05
- type: explain
- difficulty: 2
- question: A reviewer finds `void add(int x) { std::unique_lock<std::mutex>(mtx); total += x; }` in a class that has members `std::mutex mtx; int total;`. Explain precisely what this line does, why `total` is unprotected, and give the fixed line.
- answer: `std::unique_lock<std::mutex>(mtx);` is parsed as a **declaration** of a new local variable named `mtx` of type `unique_lock` (default-constructed, owning no mutex), which shadows the member mutex. Nothing is locked, so concurrent `add` calls race on `total` (UB) [S010 CP.44, S002]. Fix: `std::lock_guard<std::mutex> lk(mtx);` (or `std::scoped_lock lk(mtx);`), a named lock that holds the member mutex until the end of the function [S010, S002].
- grading: 1 = declaration/shadowing explained + named lock fix; 0.5 = "unnamed temporary unlocks at once" (the other CP.44 variant, nearly right) with a correct fix; 0 = thinks the line locks the mutex.

### L03-Q4
- subtopic: ST05
- type: true-false
- difficulty: 2
- question: Two functions update the shared `std::map<int, std::string> cache`: `put()` locks `mutex_a` and `erase()` locks `mutex_b`, both with correct RAII locks. Because each modification happens inside a critical section, `put()` and `erase()` cannot race with each other.
- answer: False
- grading: 1 = False: a mutex only orders the critical sections that use **the same** mutex (unlock synchronizes-with the next lock of that mutex); with two different mutexes a `put` and an `erase` can run concurrently on the map: a data race. One mutex must guard the map for every access, kept together with it (CP.50) [S006, S015, S010]. 0 = True.
