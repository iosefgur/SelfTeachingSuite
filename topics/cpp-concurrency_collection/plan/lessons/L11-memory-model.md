---
id: L11
title: "The C++ memory model: happens-before, synchronizes-with, and why volatile is not for threads"
subtopics: [ST16]
minutes: 60
prerequisites: [L01, L03]
---
# The C++ memory model: happens-before, synchronizes-with, and why volatile is not for threads

> Checked against: MSVC 19.51 (toolset 14.51), Study App Run `/std:c++20 /EHsc /permissive-` · MSVC compiles with `/volatile:ms` by default on x64 (a volatile flag "works" there: never evidence of correctness) · sources read 2026-12-04 [S006, S010, S011, S013, S015, S024]

Day 1 showed that compilers and CPUs reorder memory operations. Day 3 defined a data race with the words
"happens before". Today we make that phrase precise. With it you can prove that a program is race-free and know
exactly which values a read may see.

## Objectives
By the end you can:
1. **Define** sequenced-before, synchronizes-with and happens-before, and explain why happens-before is not "earlier in time".
2. **Apply** the guard/payload (message-passing) pattern and prove the payload is visible.
3. **State** the guarantee for race-free programs that use only mutexes and seq_cst atomics.
4. **Explain** why `volatile` is neither atomic nor ordering, and why "it works on MSVC x64" proves nothing.
5. **Recognise** forward-progress assumptions that break spin loops on plain variables.

## Theory

### Why a memory model
Without threads, the compiler may transform your code in any way that the program cannot observe (the "as-if"
rule): keep variables in registers, reorder independent stores, merge loads. With threads, other threads *can*
observe the difference, so the language must say which reorderings are allowed. C++11 gave C++ that model; before it,
thread safety could not be expressed in the language at all, which is why pre-C++11 DCLP had no portable fix
[S024].

The model's central promise, in one sentence: if your program has **no data races** and uses only mutexes and
`seq_cst` atomics (the default), it behaves as if all threads' operations were interleaved in some single order
(sequential consistency) [S011]. Everything else today explains what "no data races" requires, and what you get when
you step outside that promise (day 12).

▶ Check: see L11-Q1

### The relations
The working draft and cppreference define a chain of relations [S011, S006]:

| Relation | Meaning |
|---|---|
| **sequenced-before** | order within one thread, from the program text (statement A before statement B) |
| **modification order** | every atomic object has one total order of all modifications; all threads agree on it (coherence) |
| **synchronizes-with** | a *release* operation in one thread and an *acquire* operation in another that reads the value it wrote (or a value later in its release sequence) |
| **happens-before** | sequenced-before, or synchronizes-with, chained transitively across threads |
| **visible side effect** | the write a read must see: one that happens-before the read, with no other write to the same object in between |

Synchronizes-with arises from many library operations, not just atomics [S006, S015]: a mutex `unlock()`
synchronizes-with the next `lock()` of the same mutex; the end of a `std::thread` constructor with the start of the
thread function; the thread's completion with the return of `join()`; `promise::set_value` with the future's `get()`.
That is why every program so far was correct: each cross-thread read was ordered by one of these.

Two warnings from Preshing [S015]:
- **Happens-before is not wall-clock time.** A can happen-before B and B's effect can still become visible first
  (the compiler may reorder `A = B + 1; B = 1;` because no race-free program can tell). Conversely, seeing a plain
  `int` flag set does **not** create a happens-before relation, so the reader may see stale payload.
- **Synchronizes-with is a run-time relation.** It exists only when the acquire actually **reads** the value the
  release wrote, not merely because the code contains both.

▶ Check: see L11-Q1, L11-Q3

### The message-passing pattern
Preshing's vocabulary: a **guard** variable (atomic) and a **payload** (ordinary data) [S015].

```cpp
// Fragment
int payload;                                   // ordinary data
std::atomic<bool> ready{false};                // guard

// writer                                      // reader
payload = 42;                                  // while (!ready.load(std::memory_order_acquire)) {}
ready.store(true, std::memory_order_release);  // use(payload);   // guaranteed to see 42
```

Proof: `payload = 42` is sequenced-before the release store; the release store synchronizes-with the acquire load
that reads `true`; the acquire load is sequenced-before `use(payload)`. By transitivity the write happens-before
the read, so it is the visible side effect, and there is no data race on `payload` [S006, S015]. Remove the
`release`/`acquire` (make the flag a plain `bool`) and every step of the proof fails: a data race, UB.

A **release sequence** extends the reach of a release store: later read-modify-write operations on the same atomic
(for example a `fetch_add` by a third thread) keep it "alive", so an acquire that reads their result still
synchronizes with the original release. Since C++20 only RMWs extend a release sequence [S006].

▶ Check: see L11-Q3

### volatile is not for threads
`volatile` tells the compiler that every access is observable (memory-mapped hardware). It does **not** make an
access atomic, it does **not** order other memory accesses, and it does **not** synchronize: two threads using a
volatile variable without other synchronization still have a data race, which is undefined behaviour [S006, S011].
CP.8: *don't try to use `volatile` for synchronization*; CP.200: use `volatile` only to talk to non-C++ memory (such
as a hardware register) [S010]. Meyers and Alexandrescu showed already in 2004 that `volatile` cannot repair DCLP
[S024].

**The MSVC trap.** By default on x86/x64 MSVC compiles with `/volatile:ms`, which gives volatile reads acquire and
volatile writes release semantics (and may emit barriers); `/volatile:iso` restores the standard meaning and is the
default on ARM [S013, S006]. So a volatile-flag program can "work" on this course's compiler. That proves nothing:
the same source is undefined on other compilers, on ARM, or with `/volatile:iso`, which Microsoft itself recommends
together with explicit synchronization [S013]. This course never runs or grades volatile-synchronized code.

▶ Check: see L11-Q2

### Forward progress and spin loops
The standard lets implementations assume that every thread eventually terminates, performs I/O, accesses a volatile
object, or performs an atomic or synchronization operation; trivial infinite loops like `for (;;);` are well defined
since P2809 [S006, S011]. Combined with the data-race rule this explains a classic bug: in `while (!done) {}` with a
plain `bool done`, the compiler may read `done` once and spin forever, because no race-free program could see it
change [S006]. Make `done` a `std::atomic<bool>` (or wait on a condition variable/atomic `wait`).

## Worked examples

### Example 1: message passing with release/acquire
The writer fills a vector and an `int`, then publishes with a release store. The reader spins on an acquire load and
then reads the payload without any lock. Only the reader prints, after it has synchronized.

```cpp
#include <atomic>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

int main() {
    std::vector<std::string> items;            // payload (plain data)
    int version = 0;                           // payload
    std::atomic<bool> ready{false};            // guard

    std::thread writer([&] {
        items = {"alpha", "beta", "gamma"};
        version = 42;
        ready.store(true, std::memory_order_release);    // publish
    });
    std::thread reader([&] {
        while (!ready.load(std::memory_order_acquire)) { // synchronizes-with the store it reads
        }
        std::cout << "version " << version << ", " << items.size() << " items, first " << items[0] << '\n';
    });
    writer.join();
    reader.join();
}
```
Output:
```text
version 42, 3 items, first alpha
```

### Example 2: happens-before is transitive across a mutex and an atomic
Thread A writes `log` under a mutex. Thread B takes the same mutex, sees A's entry (B waits on a condition variable
until it is there), appends its own and publishes `done` with a release store. Thread C acquires `done` and reads
`log` **without the mutex**: A's write happens-before C's read through unlock→lock, sequenced-before, and
release→acquire, and nobody writes `log` after B's release.

```cpp
#include <atomic>
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <string>
#include <thread>

int main() {
    std::mutex m;
    std::condition_variable cv;
    std::string log;
    std::atomic<bool> done{false};

    std::thread a([&] {
        { std::lock_guard lk(m); log += "A;"; }       // unlock synchronizes-with B's lock
        cv.notify_one();
    });
    std::thread b([&] {
        std::unique_lock lk(m);
        cv.wait(lk, [&] { return !log.empty(); });
        log += "B;";
        lk.unlock();
        done.store(true, std::memory_order_release);   // publish both entries
    });
    std::thread c([&] {
        while (!done.load(std::memory_order_acquire)) {
        }
        std::cout << "C sees: " << log << '\n';        // no lock needed: happens-before chain
    });
    a.join();
    b.join();
    c.join();
}
```
Output:
```text
C sees: A;B;
```

### A litmus test to reason about (not runnable: racy by design)
```text
int x = 0, y = 0;            // plain ints
// Thread 1:  x = 1; r1 = y;
// Thread 2:  y = 1; r2 = x;
```
Which results are possible? None is guaranteed: the accesses conflict and are unordered, so this is a data race
and the program is undefined [S011]. With `std::atomic<int>` and the default `seq_cst`, the outcome
`r1 == 0 && r2 == 0` is impossible; with weaker orders it is allowed (day 12) [S015, S006].

## Common misconceptions
- **"Happens-before means it happened earlier."** It is a formal ordering; visibility order and wall-clock order can differ [S015].
- **"The release store and the acquire load are in the code, so they synchronize."** Only if the acquire reads the released value [S015].
- **"A plain flag works if I check it in a loop."** Data race; the compiler may hoist the load and spin forever [S006, S011].
- **"`volatile` makes a flag thread-safe."** It is neither atomic nor ordering (CP.8) [S010, S006].
- **"It works on MSVC x64, so it's correct."** `/volatile:ms` is a non-standard default; other targets and `/volatile:iso` differ [S013].
- **"Sequential consistency holds as long as I use some atomics."** Only for race-free programs using only mutexes and seq_cst atomics [S011].

## Summary
- The memory model defines which reorderings are allowed; race-free programs using mutexes and seq_cst atomics behave sequentially consistently [S011].
- Happens-before = sequenced-before + synchronizes-with, transitively; a read sees the write that happens-before it [S006, S011].
- Synchronizes-with: release→acquire that reads the value, unlock→lock, thread start/join, promise→future [S006, S015].
- Message passing: write payload, release the guard; acquire the guard, read the payload [S015].
- `volatile` gives no atomicity or ordering (CP.8); MSVC's `/volatile:ms` makes it look fine on x64, a trap [S010, S013].

## Check questions

### L11-Q1
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: Thread 1 does `data = 7; flag.store(1, std::memory_order_release);`. Thread 2 does `int f = flag.load(std::memory_order_acquire); int d = data;`. In one run, `f` is 0. What can you conclude about `d`?
- options: A) `d` is 7, because the release store is in the program B) Nothing is guaranteed, and if thread 1 writes `data` concurrently it is a data race: synchronizes-with only exists when the acquire reads the released value C) `d` is 0, because the acquire load happened first D) `d` is 7 on x86 and undefined elsewhere
- answer: B
- grading: 1 = B: no synchronizes-with in this run (the acquire did not read 1), so no happens-before between `data = 7` and the read; the concurrent plain accesses form a data race [S015, S006, S011]. C mistakes happens-before for timing; D appeals to hardware. 0 = any other option.

### L11-Q2
- subtopic: ST16
- type: true-false
- difficulty: 1
- question: A `volatile bool stop` flag set by one thread and polled by another is correct, portable C++, because MSVC on x64 gives volatile accesses acquire/release semantics.
- answer: False
- grading: 1 = False: in standard C++ volatile accesses are not atomic and do not synchronize, so this is a data race (UB) [S006, S011, S010 CP.8]; the acquire/release behaviour is MSVC's non-standard `/volatile:ms` default on x86/x64, not portable (and not on ARM or with `/volatile:iso`) [S013]. Use `std::atomic<bool>`. 0 = True.

### L11-Q3
- subtopic: ST16
- type: explain
- difficulty: 3
- question: Prove, using the relations of the memory model, that the reader in Example 1 cannot see `version == 0` once its loop has ended. Then explain what breaks in the proof if both `memory_order_release` and `memory_order_acquire` are replaced by `memory_order_relaxed`.
- answer: `version = 42` is sequenced-before the release store (same thread). The loop ends with an acquire load that reads `true`, the value written by that release store, so the store synchronizes-with that load. The load is sequenced-before the read of `version`. Happens-before is transitive, so `version = 42` happens-before the read, and it is the visible side effect (no other write in between): the reader sees 42 [S006, S011, S015]. With relaxed operations there is no synchronizes-with (relaxed atomics are not synchronization operations) [S011, S006], so the chain breaks: the plain writes and reads of `version` and `items` are unordered conflicting accesses, a data race (UB), and stale values become possible.
- grading: 1 = complete chain (sb → sw → sb, transitivity, visible side effect) + relaxed breaks sw → data race; 0.5 = chain with a gap or relaxed part missing; 0 = argues from timing ("the writer runs first").
