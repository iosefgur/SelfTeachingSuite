---
id: L05
title: "Coroutines: the machinery and a hand-written generator"
minutes: 19
sources: [S010, S013, S019, S020]
---
## A state machine the compiler writes for you

Welcome to lecture five, on coroutines. Let us start from something a C programmer already knows. Suppose you want a generator in C: a thing you can ask again and again for the next value. You write a struct that remembers where it stopped, and a `next` function that continues from there, usually with a switch statement on a state field. Every local variable that must survive between calls becomes a field in the struct. It works, but it turns a simple loop inside out.

A C++20 coroutine lets the compiler build that state machine for you. You write the body as a plain loop, and the keyword `co_yield` marks the places where it pauses. There is a catch. C++20 gives you only the language machinery, declared in the header `coroutine`. A ready-made generator type, `std::generator`, arrives only in C++23 [S010][S019]. So today we build the machinery's parts one by one, and we finish with our own small `Generator` template, which compiles with Microsoft's compiler in C++20 mode and needs no extra flag [S019].

This lecture leans on lecture one, for moves, `std::exchange` and move-only types, and on lecture four, for iterators and sentinels. There are four parts: what a coroutine is made of; the promise hooks and the awaiters; the anatomy of a generator; and finally ownership, lifetime and threads.

## What makes a function a coroutine

A function is a coroutine if its body contains `co_await`, `co_yield` or `co_return` [S010]. Nothing in the declaration says so. The caller sees an ordinary function that returns some type, say a `Generator` of `int`. Some restrictions follow. A coroutine cannot use a plain `return` statement, it cannot be `constexpr`, and `main`, constructors and destructors cannot be coroutines [S010].

Every call of a coroutine creates three things [S010][S020].

The first is the coroutine frame. This is the state that must survive suspension: copies of the parameters, the local variables that live across a suspension point, and the promise object. It is normally allocated on the heap. The compiler may elide that allocation, and the promise can customise it [S010]. In our C picture, the frame is the struct that remembers where you stopped.

The second is the promise object. This is a class that you, the library author, write, and it must be named `promise_type`. The compiler finds it through the coroutine's return type. Its member functions are hooks that the compiler calls at fixed points in the coroutine's life [S010][S020].

The third is the `std::coroutine_handle`. It is a small, non-owning handle to the frame. With it you can resume the coroutine, destroy it, ask whether it is done, and reach its promise [S010]. Treat it exactly like a raw pointer: it owns nothing, and someone must call `destroy` on it exactly once [S010][S020].

One more thing before we go on. A coroutine is not a thread. It is a function that can pause and later be resumed. Who resumes it, and on which thread, is decided by an awaiter or a scheduler, not by the keyword [S010].

## The promise hooks and the awaiters

What does the compiler do with a coroutine body? Roughly this, in words [S010][S020]. It creates the promise inside the frame. It calls the promise's `get_return_object` to make the value the caller will receive. It then awaits the result of `initial_suspend`, which decides whether the body starts right away or waits. It runs your body inside a try block, and if an exception escapes the body, it calls the promise's `unhandled_exception`. And when the body finishes, it awaits the result of `final_suspend`, which must be `noexcept` [S010].

Inside the body, writing `co_yield` with a value means awaiting the result of the promise's `yield_value` with that value. Writing `co_return` with nothing calls `return_void`, and writing `co_return` with a value calls `return_value` [S010][S020]. Be careful about one detail: falling off the end of a coroutine whose promise has no `return_void` is undefined behaviour [S020].

Now, every `co_await` talks to an awaiter, an object with three member functions [S010][S020]. The first, `await_ready`, answers the question: is the result already available? If it returns `true`, the coroutine does not suspend at all. The second, `await_suspend`, is called only after the coroutine has suspended, and it receives the handle. It decides what happens next: return to whoever resumed us, or hand the handle to someone who will resume it later. The third, `await_resume`, is called when the coroutine continues, and its return value becomes the value of the whole `co_await` expression.

The standard library ships two trivial awaiters [S010]. `std::suspend_always` returns `false` from `await_ready`, so it always suspends. `std::suspend_never` returns `true`, so it never suspends. Which one a hook returns is the whole difference between a lazy coroutine and an eager one. There is also an advanced form of `await_suspend` that returns another handle to resume next. It is called symmetric transfer, and it avoids stack growth when coroutines resume each other [S010]. Generators do not need it.

The lesson's third example makes the hook order visible. A traced promise prints a line from every hook, and a tiny coroutine called `two` prints "body starts" and then yields one and two. A small custom awaiter, chosen at run time, plays the role of either `suspend_always` or `suspend_never` for the initial suspend. Everything runs on one thread, so the order is fully deterministic.

In the lazy run, you hear this sequence. The promise is constructed. Then `get_return_object`. Then initial suspend, lazy. Then main says it got the object. Main resumes, and only now the body starts, and yields one; main reads value one. Main resumes, the body yields two, main reads two. Main resumes once more, the body falls off its end, `return_void` runs, then final suspend. Main says done, the wrapper destroys the frame, and the promise is destroyed [S010][S020].

In the eager run, the beginning differs. After initial suspend, eager, the body starts immediately and yields one, all inside the call to `two`, before main even has its object. Main's loop, written for a lazy coroutine, resumes first and only then reads a value, so it never sees the one. That is the practical reason generators start lazily. Notice also that the frame, and the promise inside it, dies only when `destroy` is called, because the final suspend really suspended [S010].

## Anatomy of a generator

A generator is a coroutine whose promise stores the yielded value and suspends at every `co_yield`. The caller holds the handle inside a wrapper type that offers `begin` and `end`, so it can be used in a range-based for loop [S010][S020]. There are six design decisions, and each has a reason.

First, `initial_suspend` returns `suspend_always`: a lazy start. Nothing runs until the first `begin`, so no value is produced before anyone asks for it [S020].

Second, `yield_value` stores the value in the promise and returns `suspend_always`. Control goes back to the loop that called resume, and that loop then reads the current value from the promise [S010][S020].

Third, `final_suspend` also returns `suspend_always`. After the body ends, the frame stays alive in its final state, so the iterator can still ask the handle whether it is done. With `suspend_never`, the frame would destroy itself at the end, and asking `done` would touch a dead handle [S010][S020].

Fourth, `unhandled_exception` stores the current exception in an exception pointer, and the wrapper rethrows it after each resume. Once a coroutine has suspended for the first time, an exception from its body no longer travels to the caller by itself [S020].

Fifth, the wrapper owns the handle and is move-only. Its destructor calls `destroy`, so a copy would destroy the same frame twice [S010][S020]. Its move constructor steals the handle with `std::exchange`, leaving a null handle behind, just as in lecture one.

Sixth, the iterator compares itself with `std::default_sentinel_t`. "End" is not a position in memory; it is the condition that the handle is done. That is exactly the iterator and sentinel split from lecture four. The resulting range is an input range: you can walk it only once [S019].

The lesson's first example is this design in about forty lines. The coroutine itself is tiny: `counter` takes a start and an end, loops from one to the other, and yields each number. Used in a for loop from one to five, it prints one, two, three, four, five. Here is what happens underneath. The loop calls `begin`, which resumes the coroutine for the first time; the body runs until it yields one. The loop reads the value through the iterator, then increments the iterator, which resumes the body until it yields two, and so on. After five, the loop variable inside the coroutine becomes six, the body falls off its end, `return_void` and final suspend run, `done` becomes true, and the iterator compares equal to the end sentinel, so the loop stops [S010][S020]. The check in the wrapper's destructor, whether the handle is non-null, only protects against a moved-from wrapper. It says nothing about whether the coroutine is done.

The second example is an infinite Fibonacci generator. Its body is an endless loop that yields the current number and then advances two variables with `std::exchange`. That sounds dangerous, but it is harmless, because the coroutine is lazy: each value is computed only when the consumer asks [S010]. The consumer prints the first ten numbers, zero, one, one, two, three, five, eight, thirteen, twenty-one, thirty-four, and then breaks out of the loop. At that point the temporary generator is destroyed while the coroutine is suspended at a `co_yield`. Destroying a suspended coroutine is allowed, and it frees the frame and runs the destructors of its live locals [S010].

## Ownership, lifetime and threads

The frame lives longer than the call that created it, and that is where coroutine bugs come from [S010].

First, parameters. By-value parameters are copied into the frame and stay valid. Reference parameters are not: the frame stores only the reference. If the caller passed a temporary, or the referenced object dies before the generator is consumed, the body later reads a destroyed object [S010]. The same holds for a coroutine lambda that captures locals by reference and outlives them [S010].

The lesson's fourth example shows this bug. A generator `chars` takes a const reference to a string and yields its characters. A caller creates the generator from a temporary string, and only on the next line loops over it. The temporary dies at the end of the first line. Because the generator is lazy, its body has not read a single character yet, so when the loop finally starts it, it reads a destroyed string: undefined behaviour [S010]. The fix is to take the string by value. The temporary is then moved into the frame, and the loop prints a, b and c with dashes between them. Rule of thumb: coroutine parameters by value, unless you can prove the referenced object outlives the whole iteration [S010].

Second, handles. A handle must be destroyed exactly once, and resuming a finished coroutine is undefined [S010][S020]. Test `done` before resuming. A handle converted to `bool` only tells you it is non-null, not that the coroutine can still run [S020].

Third, discarded return objects. If the caller throws away the return object and the wrapper has no destructor, the frame leaks [S020]. Our wrapper's destructor makes leaking impossible, even when a for loop breaks early [S010].

Fourth, locks. A coroutine may be resumed later, possibly on another thread. The Core Guidelines rule CP.52 says: do not hold a lock across a suspension point [S013].

Finally, a toolchain note. `std::generator` exists only in C++23 [S010][S019]. In Microsoft's standard library, the `generator` header is gated on C++23 mode. In C++20 mode it defines nothing and emits warning STL4038. You need the `/std:c++latest` switch or `/std:c++23preview`, available from Visual Studio 2022 version 17.13 [S019]. That is why this course writes its own generator. The lesson's last example previews the C++23 version: the coroutine body for `counter` is identical, only the return type changes to `std::generator` of `int`. The standard type is also move-only and an input range, and it works with range adaptors such as take, so the hand-written wrapper becomes unnecessary once your toolchain targets C++23 [S010][S019]. The Microsoft team also notes a practical limit: inside a `std::generator` you cannot `co_await` asynchronous operations [S019].

The same Microsoft material adds three more observations worth knowing before you switch [S019]. First, its showcase is an infinite Fibonacci generator piped through range adaptors that drop the first six numbers and take the next three, which are then summed. Only the requested values are ever computed, so laziness carries straight through the pipeline. Second, when the yielded type is a reference-like type, the values can dangle, so it is safer to give a plain value type explicitly. Third, generators are not free: in one hot-loop measurement the Microsoft team reported a generator running roughly three times slower than the equivalent hand-written loop. The lesson from lecture four applies again: elegant is not the same as fast, so measure when it matters.

## How the pieces fit, one more time

Because there are many moving parts, let us retell the whole life of one generator in a single breath, as a step-by-step tutorial would build it up [S020]. You call `counter`. The compiler allocates a frame, copies the two integer parameters into it, and constructs the promise there. The promise makes the `Generator` object, which receives the handle. The initial suspend says "always suspend", so control returns to the caller with the `Generator` in hand and not a single line of the body has run. The for loop calls `begin`, which resumes the handle; the body runs to the first `co_yield`, which stores the value in the promise and suspends. The loop reads the value, increments, resumes, and reads again. When the body ends, the final suspend keeps the frame alive so that `done` can report true. The loop stops, the `Generator` goes out of scope, its destructor calls `destroy`, and the frame, with the promise and the parameter copies, is freed. Every bug in this lecture is a break somewhere in that chain: a reference that died too early, a frame destroyed twice, or a resume after the end.

## Common misconceptions

"co_await starts a thread": no, it suspends the current function, or not, depending on `await_ready`, and where it resumes is the awaiter's decision [S010]. "The generator object can be copied": no, two copies would both call `destroy`, so it must be move-only [S010][S020]. "A generator's final suspend can return `suspend_never`": then the frame destroys itself and the iterator's `done` check uses a dead handle [S010][S020]. "The frame keeps referenced arguments alive": only by-value parameters are copied into the frame [S010]. "A non-null handle can still be resumed": ask `done` instead [S020]. And "a coroutine promise is related to `std::promise`": they are unrelated; `std::promise` belongs to the futures library, which comes in lecture eleven [S020].

## Recap

A function is a coroutine because its body uses `co_await`, `co_yield` or `co_return`; C++20 supplies only the machinery, and C++23 adds `std::generator` [S010][S019]. The frame holds the state, the promise holds the hooks you write, and the handle is a non-owning pointer that must be destroyed exactly once [S010][S020]. A `co_await` suspends only if `await_ready` returns false, and `suspend_always` versus `suspend_never` chooses lazy or eager behaviour [S010]. A generator starts lazily, stores each yielded value in the promise, suspends at the end so `done` stays valid, lives in a move-only wrapper that destroys the frame, and ends at a default sentinel [S010][S020]. Take coroutine parameters by value, never resume a finished coroutine, and never hold a lock across a suspension point [S010][S013].
