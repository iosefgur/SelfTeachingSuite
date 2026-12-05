---
id: L15
title: "Concurrency: fearless, not careless (threads, Send/Sync, locks, channels, atomics)"
subtopics: [ST20]
minutes: 60
prerequisites: [L14]
---
# Concurrency: fearless, not careless (threads, Send/Sync, locks, channels, atomics)

> Toolchain: rustc 1.100.1 stable (MSVC), edition 2024 · Run button = rustc --edition 2024 -C opt-level=0 (overflow checks on) [S026]

## Objectives
By the end you can:
- **spawn** threads with `move` closures (E0373) and borrow local data safely with `thread::scope`;
- **explain** `Send` and `Sync` and read the E0277 errors for `Rc` and `RefCell` across threads;
- **share** state with `Arc<Mutex<T>>` / `RwLock`, explain lock poisoning, and wait with `Condvar`;
- **pass** messages with `mpsc` channels;
- **map** Rust atomics and `Ordering` onto the C++20 memory model;
- **avoid** the lock-guard-in-`match` deadlock and know what edition 2024 changed for `if let`.

## Theory

### Threads: `spawn`, `move` and `scope`
`std::thread::spawn` takes a closure and returns a `JoinHandle<T>`; `join()` returns the closure's
result, like `std::thread` plus a built-in future [S005, S002] [C++: cpp-concurrency/S011].
- The spawned thread may outlive the function that created it, so the closure must be `'static`. A
  closure that only *borrows* a local is **E0373**, "closure may outlive the current function"
  (probe-verified). The fix is `move`, which hands ownership to the thread [S005, S014].
- `std::thread::scope(|s| { s.spawn(…); … })` (Rust 1.63) guarantees every scoped thread is joined
  before `scope` returns, so its threads **may borrow** local data, with no `Arc` and no `'static`
  [S009, S012]. It's the safe form of "fork, then join before the data goes away", which C++ only
  gets by discipline.
- Dropping a `JoinHandle` detaches the thread. There's no `std::terminate` as with an unjoined
  `std::thread`.
- If a thread panics, `join()` returns `Err`. The panic doesn't take down the whole process.

### `Send` and `Sync`: data-race freedom in the type system
Two auto-traits decide what may cross threads [S009, S005]:
- `T: Send`: a value of `T` may be **moved** to another thread.
- `T: Sync`: `&T` may be **shared** between threads (equivalently, `&T: Send`).

The compiler derives both from a type's fields. `Rc` is neither, because its reference count isn't
atomic; moving an `Rc` into `spawn` is **E0277**, "`Rc<i32>` cannot be sent between threads safely"
(probe-verified). `RefCell` is `Send` but not `Sync`, so `Arc<RefCell<i32>>` shared by two threads is
also **E0277**, "cannot be shared between threads safely" (probe-verified) [S014]. Use `Arc` instead
of `Rc`, and `Mutex` or `RwLock` instead of `RefCell` (the L08 ladder).

In C++ any type can be shared, and a data race is undefined behaviour that you find with
ThreadSanitizer [C++: cpp-concurrency/S006]. In safe Rust, a data race doesn't compile. Deadlocks,
race conditions in your logic, and starvation are still possible: "fearless" means no data races,
not no bugs [S002, S003].

▶ Check: L15-Q1, L15-Q2

### `Arc<Mutex<T>>`: the mutex owns the data
In C++, a `std::mutex` sits *beside* the data it protects, and nothing stops code from touching the
data without locking. A Rust `Mutex<T>` **contains** the `T`: the only way in is
`lock()`, which returns a `MutexGuard` that dereferences to `T` and unlocks when dropped (RAII, like
`std::lock_guard`) [S009, S004] [C++: cpp-for-c-programmers/S007].
- Share it between spawned threads with `Arc<Mutex<T>>`. Inside `thread::scope`, a plain `&Mutex<T>` is enough.
- **Poisoning:** if a thread panics while holding the guard, the mutex is marked poisoned and later
  `lock()` calls return `Err`. You can still recover the data with `into_inner()` on the error
  [S009]. C++ mutexes have no such signal.
- `RwLock<T>`: many readers or one writer (`read()` / `write()`), like `std::shared_mutex`.
- `Condvar` works with a `Mutex` guard; `wait_while(guard, |v| condition)` handles spurious wake-ups
  for you [S009].
- `OnceLock` (1.70) and `LazyLock` (1.80) give thread-safe one-time initialization, like a function
  `static` or `std::call_once` [S012].

**Guard lifetimes.** A guard lives until the end of its scope, or, for a temporary, until the end of
the statement. Some cases [S011]:
- `*m.lock().unwrap() += 1;` locks and unlocks within one statement.
- A `match` on `lock.read().unwrap().something()` keeps the read guard alive **through all arms**.
  Taking a `write()` inside an arm then deadlocks.
- Edition 2024 changed `if let`: the scrutinee's temporaries are dropped **before the `else` block**,
  so the same read-then-write pattern written with `if let … else` no longer deadlocks in 2024
  (probe-verified). The `match` form still does (the probe timed out).

```text
// Try-it only (deadlocks: the run hits the 5 s limit)
match lock.read().unwrap().first() {   // read guard lives to the end of the match
    Some(x) => println!("{x}"),
    None => lock.write().unwrap().push(1), // waits for the read guard forever
}
```
The robust habit is to bind the guard to a named variable with `let`, so you can see where it ends,
and `drop(guard)` explicitly before taking another lock [S017].

▶ Check: L15-Q3

### Channels
`std::sync::mpsc::channel()` gives a `(Sender<T>, Receiver<T>)` pair: multiple producers, single
consumer. Sending **moves** the value to the receiver, so no one else can touch it afterwards
[S005, S003]. `Sender` can be cloned. `rx.iter()` ends when every `Sender` is dropped, so `drop(tx)`
your original. Since 1.67 the implementation is based on crossbeam's, and since 1.72 `Sender` is
`Sync` [S012]. Results from several threads arrive in a **scheduling-dependent order**: sort them
before printing anything you want to compare.

### Atomics and memory ordering
`std::sync::atomic` (`AtomicBool`, `AtomicU64`, `AtomicUsize`, …) offers `load`, `store`,
`fetch_add`, `compare_exchange` and so on, each taking an `Ordering` [S009]. The orderings are the
C++20 ones [S017] [C++: cpp-concurrency/S006]:

| Rust `Ordering` | C++ `std::memory_order` |
|---|---|
| `Relaxed` | `memory_order_relaxed` |
| `Release` (stores) / `Acquire` (loads) | `memory_order_release` / `memory_order_acquire` |
| `AcqRel` (read-modify-write) | `memory_order_acq_rel` |
| `SeqCst` | `memory_order_seq_cst` |
| – | `memory_order_consume` (Rust has no Consume) |

Use `Relaxed` for counters whose value is read after a `join`, release/acquire to **publish** data
from one thread to another, and `SeqCst` when in doubt. Atomics are `Sync`, so a `static` atomic or
an `&AtomicU64` can be shared directly, with no `Mutex` [S009, S017].

## Worked examples

### 1. Five ways to get one correct answer from several threads
```rust
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    // 1. spawn + move + join returning a value
    let data = vec![1u64, 2, 3, 4];
    let h = thread::spawn(move || data.iter().sum::<u64>());
    println!("spawned sum = {}", h.join().unwrap());

    // 2. scoped threads borrow local data
    let nums: Vec<u64> = (1..=100).collect();
    let (left, right) = nums.split_at(50);
    let (a, b) = thread::scope(|s| {
        let ha = s.spawn(|| left.iter().sum::<u64>());
        let hb = s.spawn(|| right.iter().sum::<u64>());
        (ha.join().unwrap(), hb.join().unwrap())
    });
    println!("scoped: {a} + {b} = {}", a + b);

    // 3. Arc<Mutex<T>>: the mutex owns the data
    let counter = Arc::new(Mutex::new(0u64));
    let mut handles = Vec::new();
    for _ in 0..4 {
        let c = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            for _ in 0..1000 {
                *c.lock().unwrap() += 1; // guard dropped at the end of the statement
            }
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("mutex total = {}", *counter.lock().unwrap());

    // 4. atomics: shared by reference inside a scope
    let hits = AtomicU64::new(0);
    thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                for _ in 0..1000 {
                    hits.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    println!("atomic total = {}", hits.load(Ordering::Relaxed));

    // 5. channel: arrival order varies, so sort before printing
    let (tx, rx) = mpsc::channel();
    for id in 0..3u64 {
        let tx = tx.clone();
        thread::spawn(move || tx.send((id, id * id)).unwrap());
    }
    drop(tx); // otherwise rx.iter() never ends
    let mut got: Vec<(u64, u64)> = rx.iter().collect();
    got.sort();
    println!("channel: {:?}", got);
}
```

### 2. Release/acquire publication
```rust
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::thread;

static DATA: AtomicU64 = AtomicU64::new(0);
static READY: AtomicBool = AtomicBool::new(false);

fn main() {
    thread::scope(|s| {
        s.spawn(|| {
            DATA.store(42, Ordering::Relaxed);
            READY.store(true, Ordering::Release); // publish everything written before
        });
        s.spawn(|| {
            while !READY.load(Ordering::Acquire) {
                std::hint::spin_loop();
            }
            // Acquire synchronizes with the Release store, so 42 is visible.
            println!("reader sees {}", DATA.load(Ordering::Relaxed));
        });
    });
}
```

### 3. Poisoning and recovery
```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let m = Arc::new(Mutex::new(vec![1]));
    let m2 = Arc::clone(&m);
    let r = thread::spawn(move || {
        let mut g = m2.lock().unwrap();
        g.push(2);
        panic!("worker failed"); // the panic message goes to stderr
    })
    .join();
    println!("worker ok: {}", r.is_ok());
    println!("poisoned: {}", m.is_poisoned());
    match m.lock() {
        Ok(g) => println!("ok {:?}", *g),
        Err(e) => println!("recovered {:?}", *e.into_inner()),
    }
}
```
The worker's panic message on stderr includes a thread id that changes on every run, so only stdout is
meaningful here.

### 4. Waiting on a condition
```rust
use std::sync::{Arc, Condvar, Mutex};
use std::thread;

fn main() {
    let pair = Arc::new((Mutex::new(None::<u32>), Condvar::new()));
    let p2 = Arc::clone(&pair);
    let producer = thread::spawn(move || {
        let (lock, cv) = &*p2;
        *lock.lock().unwrap() = Some(42);
        cv.notify_one();
    });
    let (lock, cv) = &*pair;
    let guard = cv.wait_while(lock.lock().unwrap(), |v| v.is_none()).unwrap();
    println!("got {:?}", *guard);
    drop(guard);
    producer.join().unwrap();
}
```

## Common misconceptions
- "Rust prevents all concurrency bugs." It prevents data races in safe code; deadlocks and logic races remain [S002, S005].
- "`Mutex` protects data the way `std::mutex` does." The Rust mutex owns the data; you can't reach it without locking [S009].
- "`Arc` makes anything thread-safe." `Arc<RefCell<T>>` is still rejected (E0277), because `RefCell` isn't `Sync` [S009].
- "Threads must use `Arc` to share local data." Scoped threads can borrow it [S009].
- "Channel output comes in send order." Order across producers depends on scheduling; sort it [S005].
- "Rust has `memory_order_consume`." It doesn't [S009, S017].

## Summary
- `spawn` needs `'static` (use `move`, else E0373); `scope` lets threads borrow.
- `Send`/`Sync` make data races a compile error (E0277 for `Rc`, or for `RefCell` behind `Arc`).
- `Arc<Mutex<T>>`: the mutex owns the data, the guard is RAII, panics poison; `RwLock`, `Condvar`, `OnceLock`/`LazyLock`.
- Guard lifetimes: `match` keeps scrutinee guards alive through the arms; 2024 `if let` drops them before `else`; prefer named guards.
- Channels move values; atomics use C++20 orderings without Consume.

## Check questions

### L15-Q1
- subtopic: ST20
- type: short
- difficulty: 1
- question: Edition 2024. Which error code does this give?
  ```text
  use std::thread;
  fn main() {
      let v = vec![1, 2, 3];
      let h = thread::spawn(|| println!("{:?}", v));
      h.join().unwrap();
  }
  ```
- accept: E0373 | e0373
- answer: **E0373**: the closure borrows `v`, but `spawn` needs a `'static` closure because the thread may outlive `main`'s frame (probe-verified) [S014, S005]. Fix: `thread::spawn(move || …)`, or use `thread::scope` to borrow safely.
- grading: 1 = E0373. 0 = otherwise.

### L15-Q2
- subtopic: ST20
- type: mcq
- difficulty: 2
- question: Edition 2024. A colleague replaces `Rc<RefCell<i32>>` with `Arc<RefCell<i32>>` to share a counter between two spawned threads. What happens?
- options: A) It compiles and works, because `Arc` is atomic B) It's rejected with E0277: `RefCell<i32>` isn't `Sync`, so it can't be shared between threads; use `Arc<Mutex<i32>>` or an `AtomicI32` C) It compiles but panics at run time when both threads borrow D) It's rejected with E0373
- answer: B
- grading: 1 = B: `Arc<T>` is `Send` only if `T: Send + Sync`, and `RefCell`'s borrow flag isn't thread-safe; the probe gives E0277, "cannot be shared between threads safely" [S009, S014]. A ignores `Sync`. C describes what would happen without the compile-time check. D is the missing-`move` error.

### L15-Q3
- subtopic: ST20
- type: mcq
- difficulty: 3
- question: Edition 2024, `lock: RwLock<Vec<i32>>`. Which version deadlocks when the vector is empty?
  ```text
  // (1)
  if let Some(x) = lock.read().unwrap().first() {
      println!("{x}");
  } else {
      lock.write().unwrap().push(1);
  }
  // (2)
  match lock.read().unwrap().first() {
      Some(x) => println!("{x}"),
      None => lock.write().unwrap().push(1),
  }
  ```
- options: A) Both B) Only (1) C) Only (2): `match` keeps the read guard (a scrutinee temporary) alive through all arms, while edition 2024 drops `if let` scrutinee temporaries before `else` D) Neither: guards are dropped as soon as `first()` returns
- answer: C
- grading: 1 = C: the 2024 temporary-scope change applies to `if let`; `match` scrutinee temporaries still live to the end of the `match` (probe-verified: (1) works, (2) hits the 5 s limit) [S011]. In edition 2021, (1) would deadlock too. Habit: bind the guard with `let` and `drop` it before locking again [S017]. A is the 2021 answer. D is false.

### L15-Q4
- subtopic: ST20
- type: exercise
- difficulty: 2
- language: rust
- question: Write `fn sum_squares_parallel(data: &[u64], parts: usize) -> (Vec<u64>, u64)` that splits `data` into `parts` chunks (chunk length `data.len().div_ceil(parts)`), sums the squares of each chunk in its own **scoped** thread, and returns the per-chunk sums in chunk order plus the total. No `Arc`, no `Mutex`.
- starter:
  ```rust
  use std::thread;

  fn sum_squares_parallel(data: &[u64], parts: usize) -> (Vec<u64>, u64) {
      todo!()
  }

  fn main() {
      let data: Vec<u64> = (1..=10).collect();
      let (parts, total) = sum_squares_parallel(&data, 3);
      println!("{:?} {}", parts, total);
      let (parts, total) = sum_squares_parallel(&data, 1);
      println!("{:?} {}", parts, total);
  }
  ```
- expected:
  ```
  [30, 174, 181] 385
  [385] 385
  ```
- solution:
  ```rust
  use std::thread;

  fn sum_squares_parallel(data: &[u64], parts: usize) -> (Vec<u64>, u64) {
      let chunk = data.len().div_ceil(parts);
      let partials: Vec<u64> = thread::scope(|s| {
          let handles: Vec<_> = data
              .chunks(chunk)
              .map(|c| s.spawn(move || c.iter().map(|x| x * x).sum::<u64>()))
              .collect();
          handles.into_iter().map(|h| h.join().unwrap()).collect()
      });
      let total = partials.iter().sum();
      (partials, total)
  }

  fn main() {
      let data: Vec<u64> = (1..=10).collect();
      let (parts, total) = sum_squares_parallel(&data, 3);
      println!("{:?} {}", parts, total);
      let (parts, total) = sum_squares_parallel(&data, 1);
      println!("{:?} {}", parts, total);
  }
  ```
- answer: Scoped threads may borrow `data`, so each thread gets a `&[u64]` chunk with no copying or `Arc` [S009]. The handles are collected first (so all threads start) and then joined **in chunk order**, which makes the output deterministic whatever the scheduling. `move` copies the chunk reference into each closure. Note the `collect` before joining: joining inside the same lazy chain would run the threads one after another.
- grading: 1 = exact output with `thread::scope` and per-chunk threads. 0.5 = exact output but with `Arc`/`spawn`, or with sequential joins inside one lazy chain. 0 = wrong output or doesn't compile.
