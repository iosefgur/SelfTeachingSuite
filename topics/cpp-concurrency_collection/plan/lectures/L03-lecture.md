---
id: L03
title: "Data races, race conditions and RAII locking"
minutes: 19
sources: [S002, S006, S010, S011, S013, S014, S015]
---
## Two bugs with similar names

Welcome to the third lecture. Today we deal with two words that sound almost the same and name two completely different bugs. A data race is a property of memory accesses, and it makes your whole program undefined. A race condition is a property of your program's logic, and it makes the result depend on timing. Locks fix the first kind automatically. They fix the second kind only if they cover the whole logical operation. By the end of this lecture you should be able to look at a piece of code and say which of the two, if any, it contains.

There are five parts. First, the precise definition of a data race. Second, the difference between a data race and a race condition. Third, what is not a race, especially in standard containers. Fourth, the family of RAII lock types and their traps. And fifth, how to design a class around a mutex.

## What exactly is a data race

The standard builds the definition from a smaller word: conflict. Two evaluations conflict if one of them modifies a memory location and the other reads or modifies the same location [S011][S006]. Two reads never conflict. A read and a write to the same place do, and so do two writes.

A program has a data race if it contains two conflicting actions that are potentially concurrent, at least one of them is not atomic, and neither happens before the other [S011]. And the standard's verdict on that is one sentence, which I will quote: "Any such data race results in undefined behavior." [S011]

Read the definition again and you will see that it also contains the two ways out [S006]. The first way out is to make both accesses atomic, using `std::atomic`. The second is to order the two accesses with happens-before. You already know several sources of that ordering. Unlocking a mutex synchronizes with the next lock of the same mutex. The start of a thread is ordered after its constructor. The return from `join` is ordered after the end of the thread. And there are more, which we meet on later days.

You may wonder about a third way out that many C programmers reach for: the keyword `volatile`. In standard C++, volatile accesses are not atomic, they do not synchronize, and they do not order other memory accesses, so volatile does not remove a data race [S006]. There is one local twist you should know about on this course's compiler. By default, Microsoft's compiler gives volatile reads acquire semantics and volatile writes release semantics, a non-standard extension. The option `/volatile:iso` switches back to standard behaviour, and on ARM that is already the default [S006]. Code that relies on the extension silently breaks when it moves to another compiler or platform, so in this course volatile is never a synchronization tool.

Now the most important word in the definition: undefined. Many programmers believe that a data race on an `int` just means you might read an old value, or perhaps a half-written one. That is wrong, and the reason is the compiler. The compiler is allowed to assume that your program has no data races, because a race-free program cannot tell the difference. So it may keep a shared variable in a register for a whole loop. It may merge two loads into one, or split one load into two. The Core Guidelines give a striking example, in rule CP.2: a `switch` statement on a shared value may be compiled into a jump table, and if the value changes between two reads, the program can jump to an address that belongs to no case at all [S010]. The standard does protect you in one direction: compilers must not introduce writes to shared memory that your program did not ask for [S011]. But a data race on an `int` is not "you may get a stale value". It is "the program has no meaning" [S006][S011].

## Data race versus race condition

A race condition is a different animal. It is a logic bug: the outcome depends on the order in which the threads happen to run, even if every single memory access is perfectly synchronized.

The classic shape is called check-then-act. The lesson shows a stock of tickets stored in a `std::atomic<int>`. A function `take` first checks whether the stock covers the requested number, and if so, subtracts it and reports success. Every access is atomic. Now let two threads each try to take more than half of the stock at the same moment. Both read the stock, both pass the check, then both subtract, and the stock ends below zero.

Is that a data race? No. Every access is atomic, so there is no data race and no undefined behaviour [S006]. The program does exactly what it says. But the invariant "the stock never goes below zero" is broken. The point to remember is that atomicity is per operation, while this invariant spans two operations, the check and the act. Another thread can slip in between them.

The fix is to make the check and the act into one indivisible unit. Either put a mutex around both of them, so they form one critical section, or turn them into a single atomic read-modify-write, which is the compare-and-swap loop of day thirteen.

So here is how to tell the two apart. A data race lives at the level of memory accesses, it is defined by the standard, its consequence is undefined behaviour, and you fix it with atomics or a lock around the access. A race condition lives at the level of program logic and invariants, it is defined by your own specification, its consequence is a wrong but well-defined result, and you fix it by widening the critical section to cover the whole logical operation.

## What is not a race

Data races are about the same memory location. That gives an important rule for standard containers. All standard containers, with one exception, allow different threads to modify different elements at the same time without a data race [S006]. Thread one may write element zero of a vector while thread two writes element five. But modifying the same element from two threads is a race, and so is changing the container itself, with `push_back`, `insert` or `erase`, while any other thread touches it [S006].

The exception is `std::vector<bool>`. Its elements are not separate objects; they are bits packed together into shared words. Writing two different "elements" can mean writing the same word, so for that type even different elements race [S006].

And since two reads never conflict, data that is only read needs no lock at all, as long as it was initialized before the threads started, or was published to them with proper synchronization [S011][S006].

There is one more uncomfortable fact. A program with a data race usually seems to work. It passes your tests, perhaps for months. Tools help. Clang's ThreadSanitizer instruments every memory access and, when it finds a race, reports both conflicting accesses with stack traces, and even tells you where each thread was created [S014]. It costs a lot, typically a slowdown of five to fifteen times, so it is a testing tool, not something you ship [S014]. Using it is straightforward on the platforms that support it: you compile and also link with the flag `-fsanitize=thread`, ideally with some optimization switched on for speed and with debug information so that reports show file names and line numbers [S014]. Besides data races it can also report lock-order inversions, which are potential deadlocks, and that will matter tomorrow [S014]. And it is not available with Microsoft's compiler, which offers AddressSanitizer for memory errors but no thread sanitizer [S013]. We come back to testing on day fourteen.

## The RAII lock family

Now for the tools. A `std::mutex` is exclusive and non-recursive. Locking it again from the thread that already owns it is undefined behaviour. So is destroying a mutex while it is still owned [S002]. And you should almost never call `lock` and `unlock` on it yourself. The Core Guidelines say so in CP.20: use RAII, never plain lock and unlock [S010]. There are three RAII wrappers to choose from [S002].

The first is `std::lock_guard`, from C++11. It handles one mutex, locked for exactly one scope. It is the simplest and cheapest choice.

The second is `std::unique_lock`, also from C++11. Choose it when you need flexibility. You can create it without locking, by passing `defer_lock`. You can try to lock with `try_to_lock`. You can adopt a mutex that is already locked with `adopt_lock`. It supports timed locking, unlocking early and locking again, moving the lock to another owner, and asking `owns_lock`. And it is the type that `std::condition_variable` requires, which matters on day five. The price is that it is a bit heavier than `lock_guard` [S002].

The third is `std::scoped_lock`, from C++17. It takes zero, one or several mutexes. With several, it locks them all using a deadlock-avoidance algorithm, which is tomorrow's topic [S002].

There are two traps in this family. The first is `unique_lock::release`. The name suggests it releases the mutex, but it does not. It breaks the association between the lock object and the mutex without unlocking. The mutex stays locked, and now unlocking it is your job [S002].

The second trap is the unnamed lock, and the Core Guidelines give it its own rule, CP.44 [S010][S002]. Suppose you write `std::scoped_lock` followed by the mutex in curly braces, and a semicolon, with no variable name. That constructs a temporary object. A temporary lives until the end of the statement, which is the semicolon. So the mutex is locked and immediately unlocked again, and the code below it is not protected at all. With round parentheses it gets even stranger. If you write `std::unique_lock` of mutex, with parentheses around `m` and no name, the compiler reads it as a declaration of a new variable called `m`, a default-constructed lock that owns nothing, which shadows your mutex. The rule is simple: always give the lock a name, such as `lk`.

The lesson's third example demonstrates the first version of this bug in a single thread. Inside a block, it writes an unnamed `lock_guard` around a mutex, and then immediately calls `try_lock` on the same mutex. If the guard were still holding it, that call would fail. Instead it succeeds, and the program prints that `try_lock` succeeded and the mutex was free. In a second block the program uses a named guard, called `lk`, and prints that it holds the mutex for the whole scope. When you run it with Microsoft's library, you also get a warning for the buggy line, saying that a lock should be stored in a variable. On this compiler, read your warnings. Other compilers may stay silent, which is exactly why the guideline exists [S010]. One detail of that example deserves a mention: it only calls `try_lock` on a free mutex, because calling it while this thread already owns the mutex would itself be undefined behaviour [S002].

## Designing with a mutex

Three Core Guidelines turn locking from a habit into a design [S010].

CP.50 says: define a mutex together with the data it guards. Put the mutex and the data in the same class, make the data private, and lock inside every member function that touches it. Then nobody can forget the lock, because nobody can reach the data without going through a member function. There is a proposal, called `synchronized_value`, which packages exactly this idea into a library type, but it is not part of the standard [S010].

CP.43 says: minimize the time spent in a critical section. Do the computation outside the lock. Take the lock only to read shared state or to publish your result. Long critical sections make the threads wait for each other one by one, and they invite deadlock [S010].

CP.3 says: minimize explicit sharing of writable data. The less you share, the less you need to lock [S010].

There is also a second gift that a mutex gives you, beyond mutual exclusion: visibility. Everything a thread wrote before calling `unlock` is visible to the next thread that locks the same mutex, because the unlock synchronizes with that lock [S006][S015]. This only works with the same mutex. If two threads use two different mutexes to "protect" the same data, they get no such guarantee. The rule is one mutex per invariant, used by everyone who touches it.

## The worked examples

The lesson's first example applies CP.50 to the bank account. A class called `Account` keeps a private balance and, right beside it, a private mutex. The mutex is declared `mutable`, so that the const function which reads the balance can still lock it. The function `try_withdraw` takes the lock once, then checks the balance, and if there is enough, subtracts the amount, all under that single lock. Four threads each try fifty withdrawals of ten from a starting balance of one thousand. Exactly one hundred of them succeed, and the final balance is zero, no matter how the threads are scheduled. Each thread counts its own successes in its own element of a vector, which is not a race. How many succeed per thread depends on scheduling, so the program prints only the total.

The second example shows CP.43, compute outside and merge inside. Three threads each receive a short text and count how many words of each length it contains. Each thread builds its histogram in a local array, without any lock. Only at the end does it take the shared histogram's mutex, using a `unique_lock` created with `defer_lock` and locked just before the merge, and add its local counts into the shared bins. The critical section is just a short loop of additions. The program then prints how many words of length one to five were found across all texts: four, three, two, one and one.

## Misconceptions to drop

Let me collect the beliefs this lesson corrects. A data race does not just give an old or torn value; it is undefined behaviour, and the compiler may transform the code in ways that break it completely [S011][S006][S010]. Atomics do not make your logic thread-safe; they remove data races, not race conditions [S006]. Two threads writing different elements of one vector is not a race, except for `vector<bool>`, but a `push_back` concurrently with anything is [S006]. An unnamed `scoped_lock` does not lock until the end of the block; it unlocks at the end of the statement [S010][S002]. `unique_lock::release` does not unlock [S002]. Locking the same `std::mutex` twice in one thread does not just work; it is undefined behaviour [S002]. And a program that passed its tests may still contain a race; use a race detector where one is available [S014][S013].

## Recap

A data race means two conflicting accesses to the same memory location, at least one not atomic, with no happens-before order between them, and it makes the program undefined. A race condition is a timing-dependent logic bug, such as check-then-act, and you fix it by making the whole logical operation one critical section. Different elements of a standard container are independent, except in `vector<bool>`, while changes to the container itself need a lock. Use RAII locks, `lock_guard` for the simple case, `unique_lock` for flexibility and condition variables, and `scoped_lock` for several mutexes, and always give them a name. Finally, keep the mutex beside its data, keep critical sections short, share as little as possible, and remember that unlock followed by lock of the same mutex is what makes writes visible.
