---
id: L09
title: "C/C++ interview questions, threads & locks"
minutes: 20
sources: [S001, S005, S023, S024, S027, S028, S045, S047]
---
## Old questions, modern answers

Welcome to the lecture on C and C++ interview questions, threads and locks. CTCI's C and C++ chapter is written in a style from before C++11. Its questions are still asked in interviews, but each answer needs a modern restatement [S023]. And in the concurrency material, two of the book's statements are simply wrong under the C++ memory model. Today we fix both.

There are four parts. First, the classic language questions: binding, virtual functions, destructors, copying and smart pointers. Second, data races and the myth about the `volatile` keyword. Third, atomics and memory order. And fourth, locks, deadlock and condition variables. Three worked problems run through the whole method [S001, S005].

## Binding, vtables and destructors

Start with static versus dynamic binding. Suppose you call a function through a pointer to a base class. If the function is not virtual, the compiler picks the base version at compile time, from the static type of the pointer. If it is virtual, the version is chosen at run time, from the dynamic type of the object [S023]. So with a non-virtual log function in a Logger class and a FileLogger that hides it, a call through a Logger pointer to a FileLogger object is resolved from the pointer's declared type, not from the object it points to. Do not confuse overloading with overriding. Overloading means the same name with different parameters, resolved at compile time. Overriding means a derived class re-implements a virtual function with the same signature, resolved at run time [S023].

How do virtual functions work? Each class with virtual functions has a vtable, a table of function addresses. Each object carries a hidden pointer, the vptr, that points to its class's vtable. A derived class's table holds its own overrides and inherits the base entries it does not override. A virtual call loads the vptr, indexes into the table and calls through the entry [S023]. Two refinements make your answer stronger. The vtable is an implementation technique, not something the standard requires. And the vptr is set during construction, so a virtual call inside a constructor or destructor goes to the class currently being built, not to the most derived class. Mark your overrides with the `override` keyword [S023]. A pure virtual function, declared with "equals zero", makes its class abstract, so the class cannot be instantiated [S023].

The costs are modest. A virtual call is one indirect call and usually prevents inlining. The space cost is one vptr per object and one vtable per class [S023].

Now the virtual destructor. Deleting a derived object through a base pointer whose destructor is not virtual is undefined behaviour. In practice it usually runs only the base destructor, so the derived part leaks. With a virtual destructor, the derived destructor runs first, then the base destructor [S023]. The guideline is crisp: a base class destructor should be either public and virtual, or protected and non-virtual [S023]. And note that "the derived class adds no members, so it is fine" is a myth; the deletion is undefined regardless [S023].

## Copies, ownership and smart pointers

The implicit copy is member-wise. If a class holds a raw owning pointer, two copies end up sharing it, which leads to a double free or a dangling pointer. That is the shallow copy problem [S023]. The modern answer is the rule of three, five or zero. Hold your members as vectors, strings and unique pointers, and the default copy and move operations are already correct [S023].

A favourite question is "write a smart pointer". CTCI's reference-counted class is a fine whiteboard exercise. But in real code, use `std::unique_ptr` by default: a sole owner, move-only, with no overhead. Use `std::shared_ptr`, created with `make_shared`, only for genuinely shared ownership [S023]. The book's version is not thread-safe and has no move operations [S023]. The lesson's exercise asks for a move-only owner instead; work out its move operations, release and reset yourself [S023].

When asked about templates versus Java generics, the key difference is this. Java generics erase the types, leaving one runtime class. C++ templates produce one instantiation per type argument. So primitives are allowed, a template can construct its parameter type, and each instantiation has its own static members [S027].

Here is a subtle trap that smart pointers do not remove. Picture a linked list where each node owns the next one through a unique pointer. Destroying the head runs the head's destructor, which destroys its next pointer, which runs the next node's destructor, and so on. In the words of the source, "the recursion depth is linear WRT list size" [S047]. A test with a thousand nodes passes; five million nodes overflow the stack, at least in a debug build. An optimized build may turn the chain into a tail call and hide the problem, but nothing guarantees that [S047]. The fix is an iterative destructor for the list: while the head is not empty, move the head's next pointer into the head. Each step destroys exactly one node whose next pointer is already empty, so the depth stays constant [S047].

Finally, some book style to avoid in your answers: `void main`, `using namespace std` in headers, and owning raw `new` and `delete` [S023].

## Worked problem one: tracing polymorphism

The first worked problem is a "trace the output" question. A Base class has a virtual destructor and a virtual speak function, and Derived overrides both, each printing its name. A unique pointer to Base owns a Derived object. We call speak, then reset the pointer. Next, a shared pointer to an int is created, copied, and the copy is reset, and the use count is printed at each stage. The detail that matters is the word "virtual" on the base destructor [S023].

Trace it by hand. Speak dispatches through the vptr, so it prints "Derived speak". Reset deletes through the base pointer, and because the destructor is virtual, it prints the derived destructor's message first, then the base destructor's. The shared pointer starts with a count of one, the copy raises it to two, and resetting the copy drops it back to one. That is exactly what the program prints.

The variations are where the interview goes next. Without `virtual` on the base destructor, the deletion is undefined behaviour; you explain it, you do not run it. A destructor marked `override` looks odd, but it is allowed, and it makes the compiler check that the base destructor really is virtual. And if Base is not meant to be deleted polymorphically, give it a protected non-virtual destructor instead [S023].

## Data races and the volatile myth

Now concurrency, and first the rule that governs everything. Suppose two evaluations touch the same memory location, at least one of them writes, at least one is not atomic, and neither happens before the other. Then the program has a data race, and its behaviour is undefined [S045]. "Happens before" comes from ordering inside one thread, or from synchronization between threads: a mutex unlock followed by a lock, a release store read by an acquire load, starting a thread, and joining it [S045].

Here the sources conflict, and you should know both sides. CTCI's C++ chapter says `volatile` is useful for variables shared between threads [S023]. CTCI's threads chapter says a change made by one thread is immediately visible to its sibling threads [S024]. The standard C++ memory model says the opposite. As cppreference puts it: "Standard volatile semantics are not applicable to multi-threaded programming." [S045] Volatile accesses are not atomic, they do not order other memory accesses, and they do not synchronize threads [S045]. Without a happens-before edge there is no visibility guarantee at all, only a data race [S045, S028].

Where does the myth come from? Microsoft's compiler, by default, gives `volatile` acquire and release semantics on x86. That is a non-standard extension. It does not hold on ARM, nor with the ISO-conforming compiler switch [S045]. So what is `volatile` actually for? Memory-mapped hardware registers, and a `volatile sig_atomic_t` flag shared with a signal handler that runs in the same thread [S023, S045].

The interview answer is the standard rule: use `std::atomic` for a single shared value, and a mutex for invariants that span several variables [S045, S028]. And remember that incrementing a volatile int is still a non-atomic read, add and write, so it races exactly like a plain int [S045].

## Atomics and memory order

An atomic object makes a concurrent read and write of the same object well-defined. Its type must be trivially copyable. It offers load, store, exchange, and compare-exchange, plus fetch-add and fetch-sub for integers and pointers. Atomic objects cannot be copied or moved [S045].

Memory orders say how much ordering of other memory an atomic operation provides [S045]. The default is sequentially consistent: release and acquire semantics, plus one total order over all such operations. It is the most expensive. Relaxed gives atomicity only, with no ordering of other memory. That is enough for a counter: ten threads that each do a thousand relaxed increments always end at ten thousand. Release and acquire are for publishing data. A release store synchronizes with an acquire load that reads the stored value, so every write made before the release is visible after the acquire. A mutex unlock is a release and a lock is an acquire [S045]. A relaxed "ready" flag that guards other data is a bug [S045]. And the consume order is discouraged; compilers treat it as acquire anyway [S045].

## Worked problem two: a shared counter and a handoff

The second worked problem: four threads each increment a shared counter ten thousand times, and main prints the total after joining them. Then one thread produces a value, forty-two, and signals "ready", and another thread consumes it.

What goes wrong with a plain int? Increment is load, add, store. Two threads can both load seven and both store eight, so one update is lost. In cppreference's run of ten threads times ten thousand increments on a plain int, the program printed 69696 instead of one hundred thousand [S045]. Marking it `volatile` changes nothing [S045]. And this is undefined behaviour, not merely an inaccurate count.

There are two fixes. Fix A is an atomic int with relaxed fetch-add, because a counter needs atomicity, not ordering [S045]. Fix B is a plain int guarded by a mutex, locked through a lock guard [S024]. For the handoff, the producer writes the data and then stores true into an atomic flag with release order. The consumer spins on an acquire load of the flag and then reads the data. The release-acquire edge makes the value forty-two visible [S045]. All threads live in a vector and are joined before main prints, and joining is itself a synchronization point [S045, S024].

Both counters do the same O of n work, with different constants: the atomic version pays for an atomic read-modify-write per increment, the mutex version pays a lock and an unlock per increment and serializes the threads [S045, S024]. The program prints forty thousand twice, then forty-two. Notice two things in the test step. The consumer is started first on purpose, so it may spin before the producer runs, and the program is still correct. And making the flag relaxed would turn the data read into a data race [S045]. "It printed forty thousand once" proves nothing; run the racy version under ThreadSanitizer to see the report.

## Locks and deadlock

A process has its own address space; processes talk through inter-process communication. Threads inside one process share the heap and the globals, but each has its own stack and registers [S024]. Sharing is cheap, which is exactly why races happen [S024].

Lock a mutex through an RAII object, a lock guard or a scoped lock, never through bare lock and unlock calls, so early returns and exceptions still release it [S024]. Keep the check and the act in the same critical section: "if the balance is enough, under the lock, then withdraw, under the lock again" is a check-then-act race [S024]. And name the lock object. Writing a scoped lock with the mutex in parentheses but no variable name declares a new variable called after the mutex and locks nothing. Writing it with braces creates a temporary that unlocks at the semicolon [S028].

Deadlock needs all four Coffman conditions [S024]. Mutual exclusion. Hold and wait. No preemption. And circular wait. Prevention removes at least one of them, and most practical schemes attack the last one. McDowell writes: "Most deadlock prevention algorithms focus on avoiding condition #4: circular wait." [S024] There are three standard tools. A global lock order: if every thread acquires locks in the same order, say by account ID, no cycle can form. The dining philosophers fix of always picking up the lower-numbered chopstick first is exactly this [S024]. C++17's `scoped_lock` with several mutexes, which locks them all using a deadlock-avoidance algorithm, the same one `std::lock` uses, so callers need not agree on an order [S028]. And try-and-back-off: if you cannot get the second lock, release the first. That avoids deadlock but can livelock when everyone retries in lockstep [S024].

## Condition variables

A condition variable needs a unique lock on a mutex [S028]. The waiter locks, then calls wait with a predicate. Wait releases the mutex while it sleeps and re-acquires it before returning. Waiting with a predicate is exactly a loop: while the predicate is false, wait. That loop handles spurious wakeups, and also a notification that arrived before the wait began, a lost wakeup [S028, S024]. The notifier locks, modifies the shared state, optionally unlocks, and then notifies one or all waiters. This holds even if the flag is atomic: it must change under the mutex, or the waiter can miss it [S028]. In general, prefer blocking on a condition variable to spinning on a lock [S024].

C++20 adds a joining thread type, `jthread`, counting and binary semaphores, the single-use latch and the reusable barrier [S028, S024]. Reader-writer locks, producer-consumer queues and thread pools exist as well, but this lesson does not cover them [S028].

## Worked problem three: transfers and ping-pong

The last worked problem has two parts. Two accounts start at one thousand each. One thread moves one unit from A to B a thousand times; another moves one unit from B to A five hundred times, at the same time. Each transfer must be atomic as a whole, and the program must never hang. The expected end state is A five hundred, B fifteen hundred, total two thousand. The detail that matters is "opposite directions", because it means opposite lock orders [S024, S028].

Take a swap of two shared buffers that locks the first buffer and then the second. Thread one calls swap of X and Y; thread two calls swap of Y and X. Thread one holds X's mutex and wants Y's; thread two holds Y's and wants X's. That is a cycle, and all four Coffman conditions hold [S024]. A single global mutex would be correct but would serialize everything. The general remedy is one mutex per object plus a way to break the circular wait, and the lesson's bank-transfer worked problem and the exercises show how [S024, S028]. In production, also guard against swapping an object with itself, which would lock the same mutex twice.

The second part makes two threads print ping and pong alternately, three times each, starting with ping. Use a mutex, a condition variable and a shared turn variable. Each thread waits until it is its turn, prints, flips the turn under the lock, unlocks and notifies all [S028]. Even if the pong thread happens to start first, the predicate keeps it waiting until the turn is its own. Without the predicate, both the output and termination would depend on timing [S028].

## Recap

Virtual dispatch goes from the object, through its vptr, to its class's vtable and the function; a polymorphic base needs a public virtual destructor or a protected non-virtual one [S023]. For ownership, rely on the rule of zero, use `unique_ptr` by default and `shared_ptr` only for real sharing, and give long `unique_ptr` chains an iterative destructor [S023, S047]. A data race is undefined behaviour and `volatile` does not help; use atomics, relaxed for counters and release-acquire for publishing data, or a mutex [S045]. Deadlock needs all four Coffman conditions, and you break circular wait with a global lock order or a multi-mutex scoped lock [S024, S028]. And with condition variables, wait with a predicate, change the shared state under the mutex, then notify [S028].
