---
id: L15
title: "Concurrency: fearless, not careless (threads, Send/Sync, locks, channels, atomics)"
minutes: 18
sources: [S002, S003, S004, S005, S009, S011, S012, S014, S017]
---
## What "fearless" means

Welcome to lecture fifteen, on concurrency. Rust's slogan here is "fearless concurrency", and the first thing to do is pin down what that slogan promises, because it is easy to hear more than it says. In safe Rust, a data race does not compile. That is the promise, and it is a strong one: in C++ any type can be shared between threads, a data race is undefined behaviour, and you find it later, if you are lucky, with a tool such as ThreadSanitizer. But deadlocks, logic races where the order of events is wrong, and starvation are all still possible in Rust. Fearless means no data races, not no bugs [S002, S003].

Today has six parts. Starting threads, with spawn, move and scope. The two traits Send and Sync, which are how the compiler knows what may cross threads. Mutexes and their relatives, including poisoning. The lifetime of lock guards, with one deadlock you must learn to recognise. Channels. And finally atomics and memory ordering, mapped onto the C++20 model you may already know.

## Threads: spawn, move and scope

The function `thread::spawn` takes a closure, starts a thread running it, and returns a join handle. Calling `join` on the handle waits for the thread and gives you the closure's return value. So it is like `std::thread` with a built-in future for the result [S005, S002].

There is one rule to understand. A spawned thread may outlive the function that started it. So the closure must not borrow anything from that function's stack; formally, it must be `'static`. If your closure only borrows a local vector, for instance to print it, you get error E0373, "closure may outlive the current function" [S005, S014]. The fix is the keyword `move` in front of the closure, which moves ownership of the captured values into the thread. Now the thread owns its data, and nothing can dangle.

But sometimes you really want several threads to work on borrowed local data and finish before the function returns. For that, Rust 1.63 added scoped threads [S009, S012]. You call `thread::scope` with a closure that receives a scope object, and you spawn threads through that object. The guarantee is that every thread spawned in the scope is joined before `scope` returns. Because of that guarantee, those threads may borrow local data, with no Arc and no `'static` requirement. It is the safe version of "fork, then join before the data goes away", which in C++ you can only get by discipline.

Two smaller differences from C++. Dropping a join handle without joining simply detaches the thread; there is no `std::terminate`, as there is when a joinable `std::thread` is destroyed. And if a thread panics, its `join` returns an error value. The panic does not take down the whole process. The opposite is also worth knowing: returning from `main` ends the whole process, even if other spawned threads are still running, so join the threads whose work you need [S017]. If you want to give a thread a name, which then appears in panic messages, or a different stack size, you create it through a thread builder instead of plain spawn [S017].

The first worked example of the lesson shows five ways of getting one correct answer from several threads. The first part spawns a thread with a move closure that sums a vector, and the main thread joins it and prints the sum, ten. The second part splits the numbers one to a hundred into two halves and, inside a scope, spawns one thread per half, each summing its borrowed half; the scope returns both sums, which add up to five thousand and fifty. We will come back to the other three parts in a moment.

## Send and Sync: data-race freedom in the type system

Two automatic traits decide what may cross threads [S009, S005]. A type is Send if a value of it may be moved to another thread. A type is Sync if a shared reference to it may be used from several threads at once; equivalently, a shared reference to it is Send. You almost never write these traits yourself. The compiler derives them from a type's fields: a struct is Send if all its fields are Send, and likewise for Sync.

Here is how this catches real bugs. The reference-counted pointer Rc is neither Send nor Sync, because its reference count is updated with ordinary, non-atomic operations. If you move an Rc into a spawned thread, the compiler refuses with error E0277, saying that an Rc cannot be sent between threads safely [S014]. The cell type RefCell is Send but not Sync, because its borrow flag is not thread-safe either. That is why a RefCell cannot simply be shared between threads, whatever pointer type wraps it [S009, S014]. An Arc is only Send if what it holds is both Send and Sync.

The fix follows the interior mutability ladder from lesson eight. Use Arc instead of Rc, and Mutex or RwLock instead of RefCell. Mara Bos's book describes this ladder neatly: a mutex is the thread-safe version of RefCell, and it blocks instead of panicking, while atomics are the thread-safe version of Cell [S017].

## Arc of Mutex: the mutex owns the data

In C++, a `std::mutex` sits beside the data it protects. The connection between the two exists only in your head and in comments, and nothing stops a line of code from touching the data without taking the lock. A Rust Mutex contains its data. The only way to reach the data is to call `lock`, which returns a guard. The guard dereferences to the data, and it unlocks the mutex when it is dropped, which is the same RAII idea as `std::lock_guard` [S009, S004, S017].

To share a mutex between spawned threads, you wrap it in an Arc, giving Arc of Mutex. Inside a scope, a plain shared reference to the mutex is enough. The third part of the five-ways example does the first: four spawned threads each clone the Arc and increment a shared counter a thousand times, each time locking, adding one through the guard, and letting the guard drop at the end of the statement. After joining all four, the total is four thousand, every time.

Rust mutexes add one signal that C++ mutexes do not have, called poisoning. If a thread panics while holding the guard, the mutex is marked poisoned, and later calls to `lock` return an error instead of a guard. The data is not lost: the error lets you take the guard out anyway with `into_inner`, so you can decide whether the data is still usable [S009, S017]. The third worked example demonstrates this. A worker thread locks a vector holding the number one, pushes two, and then panics. The main thread sees that the worker's join was not ok, that the mutex reports itself as poisoned, and then recovers the vector through the error, printing one and two. The worker's panic message goes to standard error, with a thread number that changes from run to run, so only the standard output is meaningful.

A few relatives complete the toolbox. RwLock allows many readers or one writer, through `read` and `write`, like `std::shared_mutex`. Condvar is a condition variable that works together with a mutex guard; its method `wait_while` takes the guard and a condition, and keeps waiting while the condition holds, which handles spurious wake-ups for you [S009]. In the fourth worked example a producer thread stores the value forty-two into a mutex holding an empty Option and notifies the condition variable, while the main thread waits while the Option is still None, and then prints that it got forty-two. Finally, OnceLock, since Rust 1.70, and LazyLock, since Rust 1.80, give thread-safe one-time initialisation, like a function-local static or `std::call_once` in C++ [S012].

## Guard lifetimes, and a deadlock to recognise

Because the guard is what holds the lock, you need to know exactly when it is dropped. A guard stored in a named variable lives until the end of its scope. A guard that is only a temporary lives until the end of the statement [S011]. So a single statement that locks, dereferences and adds one locks and unlocks within that one statement, which is what the counter example relied on.

The trap is the `match` statement. Imagine a mutex around a vector. You write a match on the result of locking it and taking the first element. In the arm for None, the vector is empty, so you lock the mutex again to push a value. This deadlocks. The first guard is a temporary in the expression being matched, and those temporaries live to the end of the whole match, through all of its arms. So in the None arm the first guard is still alive, and the second lock waits for it forever [S011].

Now the subtle part. Edition 2024 changed the rule for `if let`. If you write the same logic as an if-let on the read lock's first element, with the write in the else block, the temporaries of the condition are now dropped before the else block runs. So in edition 2024 the if-let version works, while in edition 2021 it deadlocked too. The match version still deadlocks in 2024 [S011]. Bos's book, written before this change, warns about both forms, and its advice remains the robust habit [S017]: bind the guard to a named variable with `let`, so you can see where it ends, and drop it explicitly before taking another lock.

## Channels

The standard library's `mpsc` module, which stands for multiple producer, single consumer, provides channels. Calling `channel` gives you a pair, a Sender and a Receiver. Sending a value moves it to the receiver, so after sending, no one else can touch it; ownership is the synchronisation [S005, S003]. A Sender can be cloned, one per producer thread. On the receiving side, iterating over the receiver yields values until every Sender has been dropped. That last point has a practical consequence: if you clone the sender for each producer, remember to drop your original, or the receiving loop never ends. Since Rust 1.67 the implementation is based on the crossbeam library's channels, and since 1.72 Sender is Sync [S012].

The fifth part of the five-ways example uses a channel. Three threads, numbered zero to two, each send a pair of their number and its square. The main thread drops its own sender, collects everything from the receiver into a vector, sorts it, and prints it. Why sort? Because messages from several producers arrive in an order that depends on scheduling, and it can change from run to run. Sort anything you want to compare or test.

## Atomics and memory ordering

For single values, there are atomic types, such as AtomicBool, AtomicU64 and AtomicUsize, with operations like load, store, fetch-add and compare-exchange. Each operation takes an ordering argument [S009]. The orderings are the C++20 ones, and Rust's memory model is essentially copied from C++ [S017]. Relaxed corresponds to memory order relaxed. Release, used on stores, and Acquire, used on loads, correspond to their C++ namesakes. AcqRel is for read-modify-write operations, and SeqCst is sequentially consistent. The one C++ ordering missing is consume; Rust has no Consume, since compilers implement it as acquire anyway [S017].

When should you use which? Relaxed is fine for a counter whose value you only read after joining the threads, because the join itself provides the synchronisation. The fourth part of the five-ways example does exactly that: inside a scope, four threads each add one to a shared atomic counter a thousand times with relaxed ordering, and after the scope the counter reads four thousand. Note that no mutex was needed, because atomics are Sync, so a static atomic or a plain shared reference to one can be shared directly [S009, S017].

Release and acquire are for publishing data from one thread to another. The second worked example shows the pattern with two statics, a data value and a ready flag. One thread stores forty-two into the data with relaxed ordering, then stores true into the flag with release ordering. The other thread spins, loading the flag with acquire ordering, until it sees true, and then reads the data. It is guaranteed to see forty-two, because an acquire load that reads the value written by a release store synchronises with it: everything written before the release becomes visible after the acquire [S017]. Where does this "happens before" relationship come from in general? Bos lists the main sources: spawning a thread and joining it, unlocking a mutex and the next lock of it, and a release store followed by an acquire load that reads the stored value [S017]. Even relaxed operations are not completely without guarantees: for each single atomic variable, all threads agree on one total order of its modifications. What relaxed does not give you is any ordering between different variables, which is exactly why the flag in the publication example needs release and acquire.

SeqCst is the safe default when in doubt, though Bos points out that it is not automatically correct and is rarely needed, and that a stronger ordering does not make data visible any faster [S017].

## Lab-style exercise and misconceptions

The code exercise for this lesson asks you to split a slice into chunks, square and sum each chunk in its own scoped thread, and return the per-chunk sums plus the total, with no Arc and no Mutex. Think about how to keep the output deterministic.

The misconceptions to drop are these. Rust does not prevent all concurrency bugs, only data races in safe code [S002, S005]. A Rust mutex is not like `std::mutex`: it owns the data, and you cannot reach it without locking [S009]. Arc does not make anything thread-safe, since Arc of RefCell is still rejected [S009]. Threads do not need Arc to share local data, because scoped threads can borrow it [S009]. Channel output from several producers does not come in send order [S005]. And Rust has no consume ordering [S009, S017].

## Recap

A spawned thread needs a `'static` closure, so use `move` or you get E0373, and scoped threads let you borrow local data safely because they are all joined before the scope ends. Send and Sync, derived from a type's fields, turn data races into compile errors, which is why Rc, or RefCell behind an Arc, gives E0277. A Rust mutex owns its data, its guard unlocks on drop, and a panic while locked poisons it, with RwLock, Condvar, OnceLock and LazyLock completing the toolbox. A match keeps the guards in its scrutinee alive through every arm, while edition 2024 drops if-let temporaries before the else block, so bind guards with `let` and drop them before locking again. Channels move values from producers to one consumer in scheduling order, and atomics use the C++20 orderings without consume.
