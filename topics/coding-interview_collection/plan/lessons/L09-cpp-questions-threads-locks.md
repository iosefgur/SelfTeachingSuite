---
id: L09
title: "C/C++ interview questions, threads & locks"
subtopics: [ST14, ST15]
minutes: 60
prerequisites: [L04, L06]
---
> **Method card (see L01).** 1 Understand (*Listen*) · 2 Examples (*Example*) · 3 Break down & design (*Brute force → Optimize → Walk through*) · 4 Analyze (Big O, BCR) · 5 Implement (*Implement*) · 6 Test (*Test*: conceptual → weird code → hot spots → small → special) [S001, S005].
> Recommended background from the C++ course: L05 (copy/move, rule of zero), L06 (smart pointers), L10 (virtual functions), L14 (concurrency).

## Objectives
By the end you can:
1. **Answer** the classic C/C++ questions the modern way: how virtual dispatch works (vtable/vptr), why a polymorphic base needs a virtual destructor, shallow vs deep copy vs move, and `unique_ptr` by default with `shared_ptr` only for shared ownership.
2. **Explain** why `volatile` is not synchronization and what a data race is (undefined behaviour), and **fix** a racy counter with `std::atomic` or a mutex.
3. **Name** the four deadlock conditions and **prevent** deadlock with lock ordering or `std::scoped_lock`.
4. **Use** `std::condition_variable` with a predicate to order threads, and **explain** release/acquire publication.

## Theory

### Classic C/C++ questions, modern answers
CTCI's C/C++ chapter is pre-C++11 in style. Its *questions* are still asked, but each answer needs the modern restatement [S023]:

- **Static vs dynamic binding.** A non-virtual call through `Base*` runs `Base`'s version, chosen at compile time from the static type. A `virtual` function is chosen at run time from the object's dynamic type [S023]. **Overloading** (same name, different parameters, chosen at compile time) is not **overriding** (a derived class re-implements a virtual function with the same signature, chosen at run time) [S023].
- **How virtual functions work.** Each class with virtual functions has a **vtable**, a table of function addresses. Each object carries a hidden **vptr** that points to its class's vtable. A derived class's vtable holds its overrides and inherits the base entries it does not override. A virtual call loads the vptr, indexes the table and calls through it [S023]. The vtable is an implementation technique, not something the standard requires [S023]. The vptr is set during construction, so a virtual call inside a constructor or destructor goes to the class currently being built. Mark overrides with `override` [S023].
- **Pure virtual / abstract.** `virtual void f() = 0;` makes the class abstract, so it cannot be instantiated [S023].
- **Virtual destructor.** `delete` through a `Base*` whose destructor is not virtual is **undefined behaviour**. In practice it usually runs only `~Base`. With a virtual destructor, `~Derived` runs first, then `~Base` [S023]. A base class destructor should be either public and virtual, or protected and non-virtual [S023].
- **Shallow vs deep copy.** The implicit copy is member-wise, so two objects end up sharing a raw pointer, which leads to a double free or a dangling pointer [S023]. The modern answer is the **rule of three/five/zero**: hold members as `std::vector`/`std::string`/`std::unique_ptr` so the defaults are already correct [S023] (C++ course L05).
- **"Write a smart pointer."** CTCI's reference-counted class is a fine whiteboard exercise. In real code, use `std::unique_ptr` (sole owner, move-only, no overhead) by default and `std::shared_ptr` via `std::make_shared` only for genuinely shared ownership [S023]. The book's version is not thread-safe and has no move operations [S023].
- **Templates vs generics.** Java generics erase types, leaving one runtime class. C++ templates produce one instantiation per type argument: primitives are allowed, `T` can be constructed, and each instantiation has its own statics [S027].
- **Long `unique_ptr` chains.** Destroying the head of a list linked through `std::unique_ptr<Node> next` destroys each node from inside the previous node's destructor. "The recursion depth is linear WRT list size", so a long list can overflow the stack. Optimized builds may hide this with tail calls [S047]. The fix is an iterative destructor: `while (head) head = std::move(head->next);` [S047].
- **Book style to avoid in answers:** `void main`, `using namespace std` in headers, owning raw `new`/`delete` [S023].

▶ Check: L09-Q1, L09-Q3, L09-Q4

### Data races and the volatile myth
**The rule.** Suppose two evaluations touch the same memory location, at least one of them writes, at least one is not atomic, and neither *happens-before* the other. Then the program has a **data race**, and its behaviour is undefined [S045]. Happens-before comes from ordering within one thread or from synchronization between threads: mutex unlock → lock, release store → acquire load, thread start, and `join` [S045].

**The conflict, stated explicitly.**
- CTCI 12.6 says `volatile` is useful for variables shared between threads [S023]. CTCI 15.1 says a change made by one thread is "immediately visible" to its sibling threads [S024].
- The standard C++ memory model says the opposite. "Standard volatile semantics are not applicable to multi-threaded programming" [S045]. Volatile accesses are not atomic, do not order other memory accesses and do not synchronize threads [S045]. Without a happens-before edge there is **no** visibility guarantee at all, only a data race [S045, S028]. The C++ Core Guidelines agree (CP.8, "Don't try to use volatile for synchronization"; see the C++ course).
- **Where the myth comes from:** MSVC's non-standard default (`/volatile:ms`) gives `volatile` acquire/release semantics on x86. It does not do this on ARM, and not with `/volatile:iso` [S045].
- **What `volatile` is for:** memory-mapped hardware registers, and `volatile std::sig_atomic_t` flags shared with a signal handler running in the same thread [S023, S045].

**Answer interviews with the standard rule:** use `std::atomic<T>` for a single shared value and a mutex for invariants that span several variables [S045, S028].

```cpp
// UB — do not rely on output. Both versions are data races.
int plain = 0;            // ++plain from 4 threads: lost updates, any result possible
volatile int vol = 0;     // ++vol is still a non-atomic read-modify-write: same race
```

▶ Check: L09-Q2

### Atomics and memory order
`std::atomic<T>` makes a concurrent read and write of the same object well-defined. `T` must be trivially copyable. The type provides `load`, `store`, `exchange`, `compare_exchange_weak/strong` and, for integers and pointers, `fetch_add`/`fetch_sub`. Atomic objects cannot be copied or moved [S045].

- **Default order is `seq_cst`**: release/acquire plus a single total order of all seq_cst operations. It is the most expensive order [S045].
- **`relaxed`** gives atomicity only, with no ordering of other memory. That is enough for a **counter**: 10 threads × 1000 `fetch_add(1, relaxed)` always end at 10000 [S045].
- **release/acquire** is for **publishing data**. A release store *synchronizes with* an acquire load that reads the stored value, so every write made before the release is visible after the acquire. Mutex unlock is a release and lock is an acquire [S045]. A `relaxed` "ready" flag that guards other data is a bug [S045].
- `consume` is discouraged. Compilers treat it as acquire [S045].

▶ Check: L09-Q6

### Locks and deadlock
**Process vs thread.** A process has its own address space, and processes communicate through IPC. Threads inside one process share the heap and globals but each has its own stack and registers [S024]. Sharing is cheap, which is exactly why races happen [S024].

**Mutex with RAII.** Write `std::lock_guard lk(m);` or `std::scoped_lock lk(m);` and never bare `lock()`/`unlock()`, so that early returns and exceptions still release the lock [S024]. Keep the **check and the act in the same critical section**. "If the balance is enough (locked), then withdraw (locked again)" is a check-then-act race [S024]. **Name the lock object**: `std::scoped_lock(mtx);` declares a new variable called `mtx` and locks nothing, and `std::scoped_lock{mtx};` is a temporary that unlocks at the semicolon [S028].

**Deadlock** needs all four Coffman conditions [S024]:
1. mutual exclusion,
2. hold and wait,
3. no preemption,
4. circular wait.

Prevention removes at least one of them. Most practical schemes attack **circular wait** [S024]. "Most deadlock prevention algorithms focus on avoiding condition #4: circular wait." — McDowell, Ch. 15 [S024].
- **Global lock order:** if every thread acquires locks in the same order (by ID, by rank, or by sorted address), no cycle can form [S024]. The dining-philosopher fix of always picking up the lower-numbered chopstick first is exactly this [S024].
- **`std::scoped_lock lk(m1, m2);`** (C++17) locks several mutexes with a deadlock-avoidance algorithm, the same one `std::lock` uses, so callers need not agree on an order [S028].
- **Try-and-back-off** ("if I can't get the second lock, release the first") avoids deadlock but can **livelock** when everyone retries in lockstep [S024].

▶ Check: L09-Q5

### Condition variables
A `std::condition_variable` needs a `std::unique_lock<std::mutex>` [S028]. **Waiter:** lock, then `cv.wait(lk, pred)`. `wait` releases the mutex while it sleeps and re-acquires it before returning. `wait(lk, pred)` is exactly `while (!pred()) cv.wait(lk);`, which handles **spurious wakeups** and also a notify that arrived before the wait (a lost wakeup) [S028, S024]. **Notifier:** lock, modify the shared state, (optionally unlock), then `notify_one`/`notify_all`. This holds **even if the flag is `std::atomic`**: it must change under the mutex, or the waiter can miss it [S028]. Prefer blocking on a condition variable over spinning on a lock [S024].

C++20 adds `std::jthread` (joins in its destructor), `std::counting_semaphore`/`binary_semaphore`, `std::latch` (single use) and `std::barrier` (reusable) [S028, S024]. Reader-writer locks, producer–consumer queues and thread pools exist as well (`std::shared_mutex` is C++17 [S028]). This lesson does not cover them.

▶ Check: L09-Q7

## Worked examples

### Worked problem 1 — Polymorphism, virtual destructors and ownership
**Step 1 — Understand.** This is a "trace the output" question. `Base` has a virtual destructor and a virtual `speak()`, and `Derived` overrides both. A `std::unique_ptr<Base>` owns a `Derived` object, calls `speak()`, and is then `reset()`. Next a `std::shared_ptr<int>` is copied and one copy is reset, and `use_count()` is printed at each stage. The interviewer wants the exact output and an explanation of each line. Clarifying questions: is the base destructor virtual (yes, but be ready for "what if it weren't")? Is anything printed from constructors (no)? The detail that matters is the **`virtual` on `~Base`** [S023].

**Step 2 — Examples.** Trace by hand. `p->speak()` dispatches through the vptr to `Derived::speak` [S023]. `p.reset()` deletes through `Base*`. Because the destructor is virtual, this runs `~Derived` and then `~Base` [S023]. `make_shared` gives count 1, a copy raises it to 2, and resetting the copy drops it back to 1. Edge variations for step 6: no `virtual` on `~Base`, and calling `speak()` from `Base`'s constructor.

**Step 3 — Break down & design.** There is no algorithm here. The "brute force" is to guess from the static type (`Base`), and the "optimization" is to apply the dynamic-binding model: vtable lookup for `speak` and for the destructor [S023]. *Without* `virtual ~Base()`, `delete` through a `Base*` is **UB**. Typically only `~Base` runs, so `Derived`'s resources leak [S023]. We describe this case and do not run it. Ownership design: `unique_ptr` for the single owner and `shared_ptr` only where ownership is shared [S023].

**Step 4 — Analyze.** A virtual call costs one indirect call (load the vptr, index the table) and usually prevents inlining [S023]. The space cost is one vptr per object and one vtable per class [S023]. Copying a `shared_ptr` updates a reference count in a control block [S023].

**Step 5 — Implement.**
```cpp
#include <iostream>
#include <memory>

struct Base {
    virtual ~Base() { std::cout << "~Base\n"; }
    virtual void speak() const { std::cout << "Base::speak\n"; }
};

struct Derived : Base {
    ~Derived() override { std::cout << "~Derived\n"; }
    void speak() const override { std::cout << "Derived::speak\n"; }
};

int main() {
    std::unique_ptr<Base> p = std::make_unique<Derived>();
    p->speak();                 // dynamic binding: Derived's override
    p.reset();                  // virtual destructor: ~Derived, then ~Base

    auto s = std::make_shared<int>(7);
    std::cout << "count=" << s.use_count() << '\n';
    auto t = s;                 // shared ownership: count goes up
    std::cout << "count=" << s.use_count() << '\n';
    t.reset();
    std::cout << "count=" << s.use_count() << '\n';
}
```
Output:
```text
Derived::speak
~Derived
~Base
count=1
count=2
count=1
```

**Step 6 — Test.** *Conceptual:* there are no owning raw pointers and no `delete`. The two smart pointers state the ownership. *Weird code:* `~Derived() override` looks odd, but destructors can carry `override`, and it makes the compiler check that the base destructor is virtual. *Hot spots:* the destruction order (derived first, then base) and `use_count()` after `reset()`. *Special case:* remove `virtual` from `~Base` and the program has UB [S023]. Do not "test" that. Explain it. *Refactor:* if `Base` were not meant to be deleted polymorphically, make its destructor `protected` and non-virtual [S023].

### Worked problem 2 — A counter shared by 4 threads
**Step 1 — Understand.** Four threads each increment a shared counter 10000 times, and main prints the total after joining them. Then a second task: one thread produces a value (`data = 42`) and signals "ready", and another thread consumes it. Clarifying questions: must the total be exact (yes, 40000)? Is printing order between threads relevant (no, main prints after `join`)? Does the consumer have to see the value written *before* the flag (yes)? The detail that matters is **"shared between threads"**: every access needs a happens-before edge [S045].

**Step 2 — Examples.** With a plain `int`, `++` is load, add, store. Two threads can both load 7 and both store 8, so one update is lost. cppreference's run of 10 × 10000 on a plain `int` printed 69696 instead of 100000 [S045]. Marking it `volatile` changes nothing [S045]. Expected correct results: 40000 for each counter and 42 for the handoff. Edge cases for step 6: one thread, zero iterations, and a consumer that starts before the producer.

**Step 3 — Break down & design.** *Brute force:* the racy `int` or `volatile int` version (fragment below). It is UB, not merely "slow" [S045]. *Fix A:* `std::atomic<int>` with `fetch_add(1, std::memory_order_relaxed)`. A counter needs atomicity, not ordering [S045]. *Fix B:* a plain `int` guarded by a `std::mutex` with `std::lock_guard` [S024]. *Handoff:* the producer writes `data`, then `ready.store(true, release)`. The consumer spins on `ready.load(acquire)` and then reads `data`. The release→acquire edge makes `data = 42` visible [S045]. *Walk-through:* threads go in a `std::vector<std::thread>`, all of them are joined, and only then does main print. `join` is itself a synchronization point [S045, S024].

```cpp
// UB — do not rely on output (the racy "brute force")
int counter = 0;                 // or: volatile int counter = 0;
auto work = [&] { for (int i = 0; i < 10000; ++i) ++counter; };   // lost updates
```

**Step 4 — Analyze.** Each version does n = threads × iterations = 40000 increments, so O(n) total work. The atomic version pays for an atomic read-modify-write on every increment. The mutex version pays for a lock and unlock on every increment, which serializes the threads. Both are O(n) but with different constants [S045, S024]. A faster design accumulates locally in each thread and merges once (see Q-L09). Space is O(t) for t threads.

**Step 5 — Implement.**
```cpp
#include <atomic>
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

int main() {
    constexpr int threads = 4, iterations = 10000;

    // Fix A: atomic counter, relaxed is enough for a pure count
    std::atomic<int> hits{0};
    {
        std::vector<std::thread> pool;
        for (int t = 0; t < threads; ++t) {
            pool.emplace_back([&hits] {
                for (int i = 0; i < iterations; ++i) hits.fetch_add(1, std::memory_order_relaxed);
            });
        }
        for (auto& th : pool) th.join();
    }
    std::cout << "atomic: " << hits.load() << '\n';

    // Fix B: plain int under a mutex
    int total = 0;
    std::mutex m;
    {
        std::vector<std::thread> pool;
        for (int t = 0; t < threads; ++t) {
            pool.emplace_back([&total, &m] {
                for (int i = 0; i < iterations; ++i) {
                    std::lock_guard<std::mutex> lk(m);   // named lock object
                    ++total;
                }
            });
        }
        for (auto& th : pool) th.join();
    }
    std::cout << "mutex: " << total << '\n';

    // Handoff: release store publishes data; acquire load receives it
    int data = 0;
    int seen = 0;
    std::atomic<bool> ready{false};
    std::thread consumer([&] {
        while (!ready.load(std::memory_order_acquire)) std::this_thread::yield();
        seen = data;                                   // guaranteed to read 42
    });
    std::thread producer([&] {
        data = 42;                                     // plain write ...
        ready.store(true, std::memory_order_release);  // ... published by the release
    });
    producer.join();
    consumer.join();
    std::cout << "handoff: " << seen << '\n';
}
```
Output:
```text
atomic: 40000
mutex: 40000
handoff: 42
```

**Step 6 — Test.** *Conceptual:* every shared variable is atomic, is accessed only under `m`, or is ordered by release/acquire or `join`. *Weird code:* `data` and `seen` are plain `int`s touched by two threads. This is correct only because of the release/acquire pair and the joins, and making `ready` `relaxed` would turn it into a data race [S045]. *Hot spots:* the consumer is started first on purpose, so it may spin before the producer runs, and the program is still correct. *Small/special cases:* with `threads = 1` or `iterations = 0` the totals are 10000 or 0. *Tooling:* "it printed 40000 once" proves nothing. Run the racy version under ThreadSanitizer (C++ course L14) to see the report.

### Worked problem 3 — Bank transfers without deadlock, and ping-pong ordering
**Step 1 — Understand.** Two accounts start at A = B = 1000. Thread 1 moves 1 unit from A to B 1000 times, and thread 2 moves 1 unit from B to A 500 times, at the same time. Each transfer must be atomic as a whole, and the program must never hang. Expected final state: A = 500, B = 1500, total 2000. Then two threads must print `ping` and `pong` alternately, three times each, starting with `ping`. Clarifying questions: may a balance go negative (not with these numbers)? Does one transfer have to lock both accounts (yes, the debit and credit form one invariant)? The detail that matters is **"opposite directions"**, because it means opposite lock orders [S024, S028].

**Step 2 — Examples.** The naive `transfer(from, to)` locks `from.m` and then `to.m`. Thread 1 holds A's mutex and wants B's, while thread 2 holds B's and wants A's. That is a cycle, so both wait forever. All four Coffman conditions hold: mutexes are exclusive, each thread holds one while waiting for the other, nobody can take a mutex away, and the waits form a cycle [S024]. Check the arithmetic: 1000 − 1000 + 500 = 500 and 1000 + 1000 − 500 = 1500. Ping-pong: a shared `turn` variable (0 = ping, 1 = pong) that each thread flips after printing.

**Step 3 — Break down & design.** *Brute force:* one global mutex for all accounts. It is correct but serializes every transfer in the bank. *Optimize:* keep one mutex per account and break **circular wait**. Either order the locks globally (for example by account ID) [S024], or let `std::scoped_lock lk(from.m, to.m);` acquire both with its deadlock-avoidance algorithm [S028]. The fix breaks condition 4 (circular wait). Mutual exclusion, hold-and-wait and no-preemption still hold, and that is fine [S024]. *Ping-pong:* a mutex, a condition variable and `turn`. Each thread runs `cv.wait(lk, [&]{ return turn == me; })`, prints, flips `turn` under the lock, and calls `notify_all` [S028]. The predicate is what makes the order deterministic and immune to spurious wakeups [S028].

**Step 4 — Analyze.** Transfers: O(1) each and O(k) for k transfers, with no hang possible. Locking per account lets transfers between disjoint account pairs run in parallel, which the global lock cannot. Ping-pong: 6 prints and O(1) work per hand-off.

**Step 5 — Implement.**
```cpp
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <thread>

struct Account {
    explicit Account(int initial) : balance(initial) {}
    std::mutex m;
    int balance;
};

void transfer(Account& from, Account& to, int amount) {
    std::scoped_lock lk(from.m, to.m);   // both or neither, deadlock-free in any order
    from.balance -= amount;
    to.balance += amount;
}

int main() {
    Account a(1000), b(1000);
    std::thread t1([&] { for (int i = 0; i < 1000; ++i) transfer(a, b, 1); });   // locks (a, b)
    std::thread t2([&] { for (int i = 0; i < 500; ++i) transfer(b, a, 1); });    // locks (b, a)
    t1.join();
    t2.join();
    std::cout << "A=" << a.balance << " B=" << b.balance << " total=" << a.balance + b.balance << '\n';

    std::mutex m;
    std::condition_variable cv;
    int turn = 0;                        // 0: ping's turn, 1: pong's turn
    auto player = [&](int me, const char* word) {
        for (int i = 0; i < 3; ++i) {
            std::unique_lock<std::mutex> lk(m);
            cv.wait(lk, [&] { return turn == me; });   // predicate: spurious wakeups are harmless
            std::cout << word << '\n';
            turn = 1 - me;                             // shared state changed under the mutex
            lk.unlock();
            cv.notify_all();
        }
    };
    std::thread pong(player, 1, "pong");                // started first on purpose
    std::thread ping(player, 0, "ping");
    ping.join();
    pong.join();
}
```
Output:
```text
A=500 B=1500 total=2000
ping
pong
ping
pong
ping
pong
```

**Step 6 — Test.** *Conceptual:* every access to a balance happens under that account's mutex. `turn` is read and written only under `m`. *Weird code:* `std::scoped_lock lk(from.m, to.m)` must have a name. `std::scoped_lock(from.m);` would lock nothing [S028]. *Hot spots:* `pong` is started before `ping`, but the predicate keeps it waiting until `turn == 1`, so the output is fixed. Without the predicate, the output and termination would depend on timing [S028]. *Small/special cases:* `transfer(a, a, 1)` would try to lock the same mutex twice, so guard against `&from == &to` in production code. Zero transfers leaves 1000/1000. *Refactor:* with a manual global order, sort the two mutexes by account ID before locking [S024].

## Common misconceptions
- **"`volatile` makes a shared flag thread-safe."** It is neither atomic nor ordering, and the access is a data race [S045] (this corrects CTCI 12.6 [S023]).
- **"One thread's write is immediately visible to the others."** Only after a happens-before edge: a mutex, release/acquire, start or join [S045, S028] (this corrects CTCI 15.1 [S024]).
- **"`relaxed` is fine for a ready flag that guards data."** Use release/acquire [S045].
- **"A non-virtual destructor is fine if the derived class adds no members."** Deleting through the base pointer is UB regardless [S023].
- **"`std::lock_guard(m);` locks for the scope."** An unnamed lock declares a variable or creates a temporary, and locks nothing for the scope [S028].
- **"`cv.wait(lk)` without a predicate is OK if I notify correctly."** Spurious and lost wakeups say otherwise [S028, S024].
- **"Try-lock-and-back-off can't fail."** It can livelock [S024].
- **"Smart pointers make deep structures safe to destroy."** Ownership is safe, but destruction depth is linear in a `unique_ptr` chain [S047].
- **"Templates are Java generics."** Templates create one instantiation per type, generics erase the types [S027].

## Summary
- Virtual dispatch goes object → vptr → class vtable → function. A polymorphic base needs a public virtual destructor (or a protected non-virtual one) [S023].
- Ownership: rule of zero with standard members, `unique_ptr` by default, `shared_ptr` for real sharing, and an iterative destructor for long `unique_ptr` chains [S023, S047].
- A data race (conflicting access, at least one non-atomic, no happens-before) is UB. `volatile` does not help. Use `std::atomic` (relaxed for counters, release/acquire to publish data) or a mutex [S045].
- Deadlock needs mutual exclusion, hold-and-wait, no preemption and circular wait. Break the circular wait with a global lock order or `std::scoped_lock(m1, m2)` [S024, S028].
- Condition variables: `unique_lock` + `wait(lk, pred)`, change the shared state under the mutex, then notify [S028].

## Practice problems
1. **`Owner<T>`.** Write a move-only owner with `get`, `release` and `reset`, with copying deleted. *Hint:* `std::exchange` in the move operations, and `reset` deletes the old pointer after storing the new one. (Also check L09-Q4.)
2. **First, second, third.** Three threads must print `first`, `second`, `third` in that order whatever order they start in. *Hint:* a condition variable with a `stage` predicate, or C++20 semaphores/latches [S024, S028]. (Also check L09-Q7.)
3. **Three mutexes.** T1 locks A then B, T2 locks B then C, and T3 locks C then A. Can this deadlock? *Hint:* draw the wait-for graph, find the cycle, and impose a global order [S024].

## Check questions

### L09-Q1
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: `struct Shape { void draw() const; };` (not virtual) and `struct Circle : Shape { void draw() const; };`. Given `Circle c; const Shape* p = &c; p->draw();`, which function runs, and why?
- options: A) Circle::draw, because p points to a Circle B) Shape::draw, because a non-virtual call is bound at compile time from the static type C) Circle::draw, because the vptr is always consulted D) it does not compile without virtual
- answer: B
- grading: 1 = B. Without `virtual` there is no dynamic binding: the call is resolved from the static type `Shape` [S023]. A and C describe what happens only for virtual functions. There is no vtable lookup for non-virtual calls [S023].

### L09-Q2
- subtopic: ST14
- type: true-false
- difficulty: 1
- question: In standard C++, declaring a flag `volatile bool done;` that one thread sets and another thread polls is a correct way to signal between threads, because `volatile` forces every read to go to memory.
- answer: False
- grading: 1 = False. `volatile` forces the access to happen but gives no atomicity, no ordering of other memory and no synchronization. The unsynchronized write/read pair is a data race (UB) [S045]. Use `std::atomic<bool>` (release/acquire if it guards data) or a mutex and a condition variable [S045, S028]. CTCI 12.6's advice [S023] is the source of this misconception, and MSVC's `/volatile:ms` is the origin of the myth [S045].

### L09-Q3
- subtopic: ST14
- type: explain
- difficulty: 2
- question: A linked list owns its nodes through `std::unique_ptr<Node> next`, and the list has no user-written destructor. A test with 1000 nodes passes. In production, destroying a list of 5 million nodes crashes in a debug build but not always in release. Explain why, why the release build may "work", and give the fix.
- answer: Destroying the head runs `~Node`, which destroys `next`, which runs the next node's `~Node`, and so on. Each node adds stack frames, so the destruction depth is linear in the list length and a long list overflows the stack [S047]. In optimized builds the compiler may turn this into a tail call and hide the problem, but nothing guarantees that [S047]. Fix: give the list (or the head owner) an iterative destructor such as `~List() { while (head) head = std::move(head->next); }`. Each iteration destroys one node whose `next` is already empty, so the depth stays constant [S047].
- grading: 1 = recursion depth linear in nodes → stack overflow, optimization masking, iterative destructor; 0.5 = identifies the recursion but no working fix (or fix without explanation); 0 = blames a leak or a double free.

### L09-Q4
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: Implement a minimal move-only `Owner<T>` (like `std::unique_ptr` for one object): an explicit constructor from `T*`, a destructor that deletes, deleted copy operations, a `noexcept` move constructor and move assignment, `get()`, `operator->`, `release()` (gives up ownership and returns the pointer) and `reset(T* p = nullptr)` (deletes the old object). Use it so that `main` prints exactly the expected lines.
- starter:
  ```cpp
  #include <iostream>
  #include <utility>

  struct Tracer {
      explicit Tracer(int i) : id(i) { std::cout << "make " << id << '\n'; }
      ~Tracer() { std::cout << "destroy " << id << '\n'; }
      int id;
  };

  template <class T>
  class Owner {
      // TODO
  };

  int main() {
      // TODO: a owns Tracer(1); move it into b; print "a empty: ..." and "b id: ...";
      //       b.reset(new Tracer(2)); release it into raw, print "released id: ...", re-own it in c
  }
  ```
- expected:
  ```
  make 1
  a empty: 1
  b id: 1
  make 2
  destroy 1
  released id: 2
  destroy 2
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <utility>

  struct Tracer {
      explicit Tracer(int i) : id(i) { std::cout << "make " << id << '\n'; }
      ~Tracer() { std::cout << "destroy " << id << '\n'; }
      int id;
  };

  template <class T>
  class Owner {
  public:
      explicit Owner(T* p = nullptr) noexcept : ptr_(p) {}
      ~Owner() { delete ptr_; }

      Owner(const Owner&) = delete;                    // sole ownership: no copies
      Owner& operator=(const Owner&) = delete;

      Owner(Owner&& other) noexcept : ptr_(std::exchange(other.ptr_, nullptr)) {}
      Owner& operator=(Owner&& other) noexcept {
          if (this != &other) reset(other.release());
          return *this;
      }

      T* get() const noexcept { return ptr_; }
      T* operator->() const noexcept { return ptr_; }
      T* release() noexcept { return std::exchange(ptr_, nullptr); }
      void reset(T* p = nullptr) noexcept {
          T* old = std::exchange(ptr_, p);             // store the new one first
          delete old;                                  // then destroy the old one
      }

  private:
      T* ptr_;
  };

  int main() {
      Owner<Tracer> a(new Tracer(1));
      Owner<Tracer> b = std::move(a);
      std::cout << "a empty: " << (a.get() == nullptr) << '\n';
      std::cout << "b id: " << b->id << '\n';
      b.reset(new Tracer(2));
      Tracer* raw = b.release();
      std::cout << "released id: " << raw->id << '\n';
      Owner<Tracer> c(raw);                            // re-owned: destroyed at end of main
  }
  ```
- answer: This is the modern version of CTCI's "write a smart pointer" question, but with sole ownership instead of reference counting [S023]. Deleted copies make ownership unique. The move operations transfer the pointer with `std::exchange` and leave the source empty. `reset` installs the new pointer before deleting the old one, which is safe even if the old object's destructor reaches back into the owner. In real code use `std::unique_ptr` and `std::make_unique` [S023].
- grading: 1 = output matches, copy deleted, moves noexcept and leave source null, reset/release correct, no leak; 0.5 = output matches but copy not deleted or move leaves a dangling source; 0 = double delete, leak or doesn't compile.

### L09-Q5
- subtopic: ST15
- type: short
- difficulty: 2
- question: A team fixes a deadlock by requiring every thread to acquire mutexes in increasing order of their account ID. Which one of the four Coffman conditions does this rule eliminate?
- answer: Circular wait. With a global order, a thread holding a higher-ranked lock never waits for a lower-ranked one, so the wait-for graph cannot contain a cycle [S024].
- accept: circular wait | circular-wait | circular waiting | the circular wait condition
- grading: 1 = circular wait; 0 = mutual exclusion, hold and wait, or no preemption (those still hold under lock ordering).

### L09-Q6
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: Thread P runs `payload = compute(); flag.store(true, ORDER_1);` and thread C runs `while (!flag.load(ORDER_2)) {} use(payload);` where `payload` is a plain `int` and `flag` is `std::atomic<bool>`. Which choice is the weakest pair of orders that is guaranteed correct?
- options: A) ORDER_1 = relaxed, ORDER_2 = relaxed B) ORDER_1 = release, ORDER_2 = acquire C) ORDER_1 = release, ORDER_2 = relaxed D) none works — payload must also be volatile
- answer: B
- grading: 1 = B. The release store synchronizes with the acquire load that reads `true`, so everything written before the release (`payload`) is visible after the acquire [S045]. A and C order nothing else, so reading `payload` is a data race [S045]. D: `volatile` adds no synchronization [S045]. (Default `seq_cst` on both would also work but is stronger than necessary [S045].)

### L09-Q7
- subtopic: ST15
- type: exercise
- difficulty: 3
- language: cpp
- question: Three threads run `first()`, `second()` and `third()`, which print `first`, `second` and `third`. They are **started in reverse order** (third's thread first). Enforce the order first → second → third with one `std::mutex`, one `std::condition_variable` and an `int stage`, using `wait` with a predicate. No sleeps and no busy-waiting. Join all threads, then print `done`.
- starter:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <thread>

  int main() {
      // TODO: mutex, condition_variable, int stage = 0;
      //       a helper run(int my_stage, const char* word) that waits for stage == my_stage,
      //       prints, advances stage and notifies
      // start threads in the order third, second, first; join all; print "done"
  }
  ```
- expected:
  ```
  first
  second
  third
  done
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <thread>

  int main() {
      std::mutex m;
      std::condition_variable cv;
      int stage = 0;

      auto run = [&](int my_stage, const char* word) {
          std::unique_lock<std::mutex> lk(m);
          cv.wait(lk, [&] { return stage == my_stage; });   // predicate handles spurious wakeups
          std::cout << word << '\n';
          ++stage;                                          // modified under the mutex
          lk.unlock();
          cv.notify_all();                                  // wake whoever is next
      };

      std::thread t3(run, 2, "third");
      std::thread t2(run, 1, "second");
      std::thread t1(run, 0, "first");
      t1.join();
      t2.join();
      t3.join();
      std::cout << "done\n";
  }
  ```
- answer: Each thread waits on `cv.wait(lk, [&]{ return stage == mine; })`, prints, increments `stage` under the mutex and calls `notify_all`, because the waiting threads wait for different conditions [S028]. Plain booleans would be a data race [S024, S045]. A mutex pre-locked by one thread and unlocked by another is invalid, because only the owner may unlock [S024]. C++20 alternatives are two `std::binary_semaphore`s or `std::latch` objects [S024, S028].
- grading: 1 = output matches regardless of start order, predicate wait, state changed under the mutex, notify_all (or per-stage CVs), all joined; 0.5 = correct output but uses sleeps, busy-waiting or notify_one that can strand a thread; 0 = racy flags, deadlock, or wrong order.
