---
id: L01
title: "Why concurrency: tasks, threads and the hardware underneath"
minutes: 19
sources: [S001, S006, S010, S015, S017, S025]
---
## Where this course starts

Welcome to the first lecture of the course on C++ concurrency. You already know the basic moves from the earlier C++ course: you can start a `std::thread`, lock a `std::mutex`, and count with a `std::atomic`. This course goes underneath those moves and beyond them. Today we will not write much new code. Today is about why we use concurrency at all, what it costs, and which facts about the hardware explain the rules you will meet for the next two weeks.

There are five parts today. First, the two reasons to run code concurrently. Second, the habit of thinking in tasks instead of threads. Third, caches and cache lines, which make shared writes expensive. Fourth, store buffers, which make the hardware reorder memory operations. And fifth, false sharing, a performance trap where threads fight even though they share nothing.

## Two reasons to use concurrency

There are two quite different reasons to run code concurrently. The first is structure and responsiveness. Picture a program that waits for the network, for the disk and for the user, all at the same time. You could write it as one big loop that polls everything in turn. But it is usually easier to write it as several independent activities, each of which simply waits for its own thing. The second reason is throughput. You have work that keeps the processor busy, and you split it across several cores so that it finishes sooner [S017].

The second reason is where the trouble starts. As soon as you split work, the pieces usually need to share data, and sharing costs both time and correctness [S017].

The C++ Core Guidelines open their concurrency section with a defensive rule, numbered CP.1: assume your code will run as part of a multi-threaded program [S010]. Think of a library function that keeps a hidden `static` cache, or that quietly modifies a global variable. It works perfectly for years. Then one day somebody calls it from two threads, and it becomes a bug. So even if your own program is single-threaded today, write code that is safe to share, or at least document clearly that it is not.

Paul McKenney, in his book on parallel programming, puts the performance side bluntly. On modern machines, communication, not computation, dominates the cost of parallel code [S017]. Moving a cache line from one core to another, or from one processor socket to another, costs far more than the arithmetic you do on the data inside it. The lesson he draws is that parallel speed-ups come from not sharing, rather than from clever sharing [S017]. Keep that sentence in mind. It will come back again and again in this course. How much speed-up is possible at all is a separate question, called Amdahl's law, and we meet it on day fourteen.

## Think in tasks, not threads

The Core Guidelines have a second rule that shapes the whole course. CP.4 says: think in terms of tasks, rather than threads [S010]. What is the difference?

A task is an idea from your application. Resize this image. Parse this file. Add up this block of numbers. A thread is an implementation tool: an execution context that the operating system schedules, with its own stack. The split of responsibilities is this. You decide what can run concurrently; those are the tasks. A runtime, or a thread pool, decides where each task actually runs; those are the threads.

Why make this distinction? Because threads are not free. Creating a thread and destroying it again costs a system call, a stack, and work for the scheduler. The guideline CP.41 says: minimize thread creation and destruction, and it recommends a fixed set of worker threads that pull jobs from a queue [S010]. Barak Shoshany's paper on thread pools makes the same point from the other side. Starting a new `std::thread` for every task has significant overhead. And running more threads than the hardware can actually execute at once, which is called oversubscription, makes the program slower, not faster [S025].

So the default design looks like this. A small, fixed number of threads, often close to the number reported by `std::thread::hardware_concurrency`, runs many tasks one after another [S025]. That number depends on the machine, so a program should ask for it rather than assume it. On day ten we build exactly such a pool.

You may find course slides on the internet which claim that threads are very cheap to create. That is not the position of the open sources we use [S010][S025], and nothing in this course relies on it. If you catch yourself writing a loop that starts a thread for every small item, stop and think about tasks instead.

## Caches, cache lines and coherence

Now let us go down to the hardware. Each core reads and writes memory through its own caches. Memory does not travel byte by byte. It moves between the main memory and the caches, and between one cache and another, in fixed-size blocks called cache lines [S017].

Imagine two cores that both write to the same cache line. A core needs exclusive ownership of a line to write it, so the hardware's coherence protocol has to hand exclusive ownership of the line back and forth between the two cores. Every hand-over is a slow piece of communication across the chip [S017]. This is the hardware meaning of McKenney's sentence about communication.

The same picture explains the cost of atomic operations. Take an atomic read-modify-write such as `fetch_add`, which reads a counter, adds one and writes it back as one indivisible step. The processor makes it indivisible by first getting exclusive ownership of the cache line, and that can stall the pipeline. An ordinary store, by contrast, can sit in a store buffer without waiting [S017]. And the cost grows with distance. An atomic on a line that this core already owns is cheap. One whose line currently lives in another core's cache costs much more. And one whose line lives on another socket costs the most [S017].

To give you a feeling for the scale, McKenney measured one large server with eight sockets. A compare-and-swap on a line held by the same processor took about seven nanoseconds. When the line had to come from another core, it took roughly a hundred nanoseconds. From another socket, more than four hundred [S017]. That is a factor of over sixty between the cheapest and the expensive case, for what looks like the same line of source code.

You do not need exact numbers, and they differ from machine to machine anyway. You need the shape. Local is cheap. Shared and written is expensive. Across sockets is the most expensive of all.

A short warning about an old picture. Some slides describe an atomic operation as "a cache flush and a bus lock". That is an outdated description. The open source we follow explains the cost as cache-line ownership, and that is the model this course uses [S017].

## Store buffers and reordering

Here is the fact that surprises most programmers. A core does not wait for each store to reach its cache. Stores go into a small queue called the store buffer and drain into the cache a little later. Meanwhile the core continues. So a later load, from a different address, may complete before an earlier store has become visible to the other cores. This is called StoreLoad reordering: a store followed by a load behaves, as seen from outside, as if the load came first. And it happens even on x86, the architecture that people call strong [S015].

Jeff Preshing showed this with a tiny experiment, and it is worth walking through in words. There are two shared variables, X and Y, both starting at zero. Thread one sets X to one, then reads Y into a register called r1. Thread two does the mirror image: it sets Y to one, then reads X into r2. Now think about every way you could interleave those four statements. In every interleaving, at least one of the two stores comes before both loads, so at least one of the registers must end up as one. Yet when Preshing ran the experiment many times, occasionally both r1 and r2 were zero [S015]. Each core's store was still waiting in its store buffer when the other core's load went to memory [S015]. It was not frequent: on his test machine it showed up roughly once in every six thousand six hundred runs [S015]. That rarity is the real danger. A bug that appears once in thousands of runs passes most tests and then shows up in production. The hardware cure is a special full barrier instruction, and in C++ terms this is precisely the case that only the strongest memory order, sequentially consistent, prevents [S015]. You will hear those words again on day twelve.

And x86 is the friendly case. Weaker processors, such as ARM and POWER, reorder even more kinds of operations. Preshing sorts machines into families. On x86, every ordinary load already behaves like an acquire and every ordinary store like a release, and the only reordering left is exactly this StoreLoad case. On ARM and PowerPC, almost any pair of memory operations may be reordered unless something forbids it [S015]. On top of that, the compiler also reorders memory operations when it optimizes your code [S015].

What is the consequence for us as C++ programmers? You cannot reason about shared memory by imagining the statements of your threads shuffled together in source order. That mental model is simply wrong on real machines. Instead, correctness must come from the language's synchronization tools, that is mutexes, and atomics with memory orders. These tools tell both the compiler and the processor which operations must not move. Days eleven and twelve make this precise. For now it is enough to know why those rules exist.

## False sharing

The last hardware topic is a performance trap with a misleading name. Suppose two threads write two different variables. Logically they share nothing. But if those two variables happen to sit in the same cache line, the hardware still has to pass that line back and forth between the two cores, exactly as if they were writing the same variable. This is false sharing: no data is shared in your program, yet the cache line ping-pongs between cores [S017][S001].

Typical victims are an array of per-thread counters, where each thread increments its own element but the elements sit next to each other, or two busy members of one struct that are written by different threads.

The fix is to give each busy, independently written variable its own cache line. C++17 offers a constant for this in the header `<new>`, called `std::hardware_destructive_interference_size`. It means the minimum distance between two objects that avoids false sharing [S001]. Its value is implementation-defined. On this course's compiler, Microsoft's, it is sixty-four, which is typical for x86-64, but you should use the named constant rather than writing the number yourself [S001]. The lesson shows a small fragment: a struct called `PaddedCounter` that holds one atomic counter and is declared with `alignas` of that constant, so every counter starts on its own line.

How large is the effect? cppreference shows a benchmark where two threads update atomics that sit in one cache line, and the program ran several times slower than the padded version [S001]. The exact ratio depends on the machine. That is why this course never grades timings.

McKenney lists false sharing among the dark sides of a hardware optimization. Large cache lines make sequential access fast, but they also make it likely that unrelated variables land in one line, and the cure he names is the same: alignment directives that push them apart [S017].

## The two worked examples

The first worked example of the lesson puts the principle "do not share" into practice. The program adds up the numbers from one to one million using four worker threads. Each worker computes the range of numbers it owns, adds them up in a local variable called `sum`, and at the very end writes that sum once into its own slot of a vector called `partial`. The main thread joins all four workers and only then adds the four partial sums. It prints the well-known result, five hundred billion five hundred thousand, written as 500000500000.

Notice what the program does not need. There is no lock and no atomic. During the loop nothing is shared at all, because each thread works on a local variable. The only shared writes are the four final stores, each to a different element. And the main thread reads those elements only after `join`. The end of a thread synchronizes with the return of its `join` call, so the join itself is the synchronization that makes the results visible [S001][S017].

The lesson adds a subtle remark. Writing `partial[w] += i` directly inside the loop would also be correct, because different elements of a vector are different memory locations, so it is not a data race [S006]. But all four elements sit in one or two cache lines, so every single iteration would bounce those lines between the cores. Correct, but slowed down by false sharing [S017]. The local accumulator removes the problem completely.

The second example makes false sharing visible, and it is the kind of program where the timing varies by design. Two threads each increment their own atomic counter five million times. In version A, a struct holds the two counters next to each other, so they very likely sit in one cache line. In version B, the first counter is aligned to the interference size and followed by a gap, so the second counter starts a full interference size later, on its own line. The program prints the totals, which are always five million each, and then the time for A and the time for B. When you run it on a multi-core machine, B is typically noticeably faster than A. Run it a few times and compare, but remember that the times belong to your machine and are not part of any answer. The counters use the relaxed memory order, which is enough for pure counters; day twelve explains why.

## Misconceptions to drop

Let me close with the beliefs this lesson wants you to drop. More threads do not mean more speed; beyond what the hardware can run in parallel, extra threads only add switching and contention [S025]. Threads are not very cheap to create, so reuse them through a pool [S010][S025]. A function that is "never called from two threads" today should still be written as if it will be [S010]. An atomic increment is not as cheap as a normal one; under contention it is far slower, because it needs exclusive ownership of the cache line [S017]. x86 does reorder memory operations, namely stores followed by loads, and the compiler reorders too [S015]. And different variables can interfere with each other when they share a cache line and are written by different cores [S017][S001].

## Recap

Concurrency buys you either a cleaner structure for programs that wait on many things, or throughput on many cores, and its price is communication, which dominates the cost of parallel code. Think in tasks, and let a small fixed set of threads run them, because creating a thread per small job is expensive and oversubscription slows you down. Shared, written cache lines are expensive, and atomics pay for exclusive ownership of the line, more so across cores and sockets. Store buffers and compilers reorder memory operations, even on x86, so correctness must come from C++ synchronization and not from imagined interleavings. Finally, independent busy variables on one cache line cause false sharing, and you separate them with `hardware_destructive_interference_size`.
