---
id: L04
title: "Ownership and Drop: RAII without the rule of five"
minutes: 18
sources: [S001, S005, S007, S008, S010, S014, S016, S018, S023, S024]
---
## RAII, but not optional

Welcome to lecture four, the first of three lectures that form the heart of Rust: ownership today, borrowing next time, and lifetimes after that. If you have written modern C++, you already believe in RAII: tie a resource to an object, and let the destructor release it. Today you will see that Rust takes that idea and makes it mandatory.

We have four parts. First, the three ownership rules and how they relate to RAII. Second, the `Drop` trait, which is Rust's destructor, and how to end a value's life early. Third, the exact order in which values are dropped. And fourth, a group of practical topics: why there is no rule of five, how to move a value out of something you only hold a mutable reference to, and why leaking memory is, surprisingly, not unsafe.

## The three rules

The Rust Book states the ownership rules in three lines [S005]. First, each value has an owner. The owner can be a variable, a field of a struct, or a slot in a collection. Second, there is exactly one owner at a time; as you saw in lecture two, a move transfers ownership. Third, when the owner goes out of scope, the value is dropped: its destructor runs and its resources are released, whether those are heap memory, file handles or locks.

The Book itself points out that this is the pattern C++ calls RAII [S005]. Rust By Example even demonstrates it by running a program under valgrind and finding no leaks [S008]. So what is new? In C++, RAII is a convention. You can still write `new` without `delete`, keep a raw owning pointer, or copy a handle by accident. In safe Rust every heap allocation has an owner and is freed by a drop. There is no `delete` and no `free` to call [S001, S018]. As a result, use after free and double free are impossible in safe Rust [S018].

Let us make it concrete. A function `build` creates a `String` called `s` holding the word "temporary", and returns its length. When is the heap buffer freed? Not never, as if you had to call free. Not when a garbage collector runs, because Rust has no garbage collector. And not at program exit. It is freed when `s` goes out of scope at the end of `build`, by its drop [S005]. The length, a plain number, is returned; the string dies on the closing brace.

## Drop is the destructor

To run your own code when a value dies, you implement the `Drop` trait [S005, S007]. Imagine a type called `TempFile`. You write an implementation of `Drop` for `TempFile` with a single method, also called `drop`, that takes the value by mutable reference. Inside it you do what the C++ destructor would do: delete the file, close the handle.

Three details are worth knowing.

First, after your `drop` method returns, code that the compiler generates, called drop glue, drops every field of the value automatically. That matches how a C++ destructor destroys the members after its body has run [S007, S010].

Second, you cannot call the `drop` method yourself. Suppose a type `Lock` wraps a number and its destructor prints "released" followed by that number. In `main` you create lock seven, then call `l.drop()`, then print "after release". That does not compile: you get error E0040, explicit use of a destructor method [S014]. The reason is that the value would still be dropped again at the end of the scope, so it would die twice. To end a value's life early, you call the free function `drop`, passing the value itself. That function simply takes ownership of the value and lets it go out of scope immediately [S007]. With that fix, the lock is released at the call, before anything printed after it.

Third, `drop` takes the value by mutable reference and returns nothing. So a destructor cannot report failure. The Rust API guidelines state that destructors never fail, and recommend that if errors on closing matter, you also offer an explicit `close` method that consumes the value and returns a `Result` [S023].

## Drop order

The Rust Reference fixes the order in which things are dropped, so you never have to guess [S010]. There are five rules.

Rule one. Local variables in a scope are dropped in reverse order of declaration, just as C++ destroys locals [S007, S010].

Rule two. The fields of a struct or a tuple are dropped in declaration order, first field first. Arrays drop from the first element to the last [S010]. This differs from what many C++ programmers expect, so it is a common misconception that fields drop in reverse like C++ members; in Rust they drop in declaration order [S010].

Rule three. Assigning a new value to a place that already holds one drops the old value immediately, as part of the assignment.

Rule four. A value that has been moved out is not dropped at its old place. Its new owner drops it. So nothing is dropped twice, and no destructor ever runs on a moved-from shell, whereas C++ does run destructors on moved-from objects [S007].

Rule five, a subtle one. If you write `let` underscore equals some expression, the underscore is not a binding at all, so the value is dropped at the end of that very statement. If you write `let` underscore guard, with a real name that merely starts with an underscore, the value lives until the end of the scope.

Now let us watch the rules at work. Picture a struct called `Noisy` that holds a short label and prints "drop" followed by the label in its destructor. There is also a struct `Pair` with two `Noisy` fields, `first` and `second`, and a function `take` that receives a `Noisy` by value and prints "took" with its label.

In `main`, we create `_a`. Then a `Pair` whose fields are labelled "first" and "second". Then a mutable `c` labelled "c-old", and we print it. Then we assign a new `Noisy` labelled "c-new" to `c`. By rule three, "drop c-old" is printed right there. Next we create `m`, labelled "moved", and pass it to `take`. Inside `take` the program prints "took moved", and at the end of `take` the parameter dies, so "drop moved" follows. By rule four, it is never dropped again in `main`. Then we create `_b` and print a line saying "end of main" with the three labels "c-new", "first" and "second".

Now the closing brace of `main`. By rule one, locals go in reverse: `_b` first, then `c`, which now holds "c-new", then the pair, then `_a`. And when the pair drops, rule two applies to its fields: "first" before "second". So the tail of the output reads: drop b, drop c-new, drop first, drop second, drop a [S010].

Here is a shorter puzzle for you. In `main`, `a` is created. Then we write `let` underscore equals a `Noisy` labelled "b". Then an inner block creates `_c` and prints "in". After the block, we call the free function `drop` on `a`, and then print "out". The answer: drop b, in, drop c, drop a, out [S010, S007]. The value "b" was never bound, so it died at the end of its statement; `_c` lived to the end of the inner block; `a` was ended early; and nothing is left to drop at the end of `main`.

One honest note. C++ destroys non-static members in reverse declaration order, but that C++ fact is not yet supported by a source in our collection, so treat it as background, not as something you will be tested on.

## No rule of five

In C++ you learn the rule of three, then five, then zero. What happens to them in Rust [S007, S016]?

The rule of five disappears. There are no copy constructors, no move constructors and no assignment operators to write. A move is always a bit copy, so the rule has nothing to apply to [S016, S007]. Likewise, the idea that you need a move constructor for a type that owns memory is a misconception; there is nothing to write [S016].

The rule of three survives in spirit. A type that needs a custom `Drop` usually manages a resource, and therefore it also needs a custom `Clone`, or no `Clone` at all [S007].

And the rule of zero is the default. A struct whose fields own their resources, such as a `String`, a `Vec` or a `Box`, needs no `Drop` of its own, and simply derives `Clone` [S007].

## Moving out of a mutable reference

Here is a situation you will meet constantly. You have a mutable reference to a struct, and you want to take one of its fields away, for example to hand a whole buffer to the caller. You cannot simply move the field out through the reference. That is error E0507, which we revisit in lesson five. If it were allowed, it would leave a hole in the struct, and the owner would later drop that hole. The solution is to leave something valid behind [S007, S024].

The standard library gives you three tools. `std::mem::take`, given a mutable reference to a field, moves the value out and leaves the type's default value in its place, for a vector that is an empty vector. `std::mem::replace` swaps in a value you choose and hands you the old one. And the `take` method on an `Option` moves the contents out and leaves `None` behind, which is the Rust form of "a moved-from unique pointer is null".

In C++ you would move the vector out of a member, clear the member, and return the result. In Rust a method that takes the owner by mutable reference can return `mem::take` of the field: no cloning, and the owner remains perfectly valid with an empty vector [S007, S024]. A destructor that reports how many items the owner still holds then shows the leftover state at the end of the program.

The same tools combine nicely with RAII guards. Imagine a `Logger` with a list of pending messages, and a `flush` method that takes them all with `mem::take`. And a small type called `Indent` whose destructor prints "leave level" and a number. If you create an outer indent, then an inner one inside a nested block, the inner one prints its message as the block closes. And if you create a third one and pass it to `drop` straight away, its message appears at that moment, not at the end of `main`.

## Leaking is safe

Finally, a fact that surprises many people. Rust does not guarantee that destructors run. The function `std::mem::forget`, which takes a value and never drops it, is a safe function. And reference-counted cycles, which we meet in lessons seven and eight, leak silently [S016]. So the belief that Rust guarantees destructors run, and therefore leaks are impossible, is a misconception.

What Rust does say is that leaking is a bug, but never undefined behaviour. The consequence matters for later: unsafe code must not rely on `Drop` running in order to stay sound [S016, S010]. That does not make destructors less useful for correctness. Scope guards built on `Drop`, like lock guards or a transaction that rolls back unless it was committed, remain the normal pattern; the design patterns book calls it the RAII guard pattern [S024].

## Following one program to the end

Let me return to the `Logger` and `Indent` program and follow it line by line, because it shows nearly every idea of today in a dozen lines.

A `Logger` starts with two pending messages, "boot" and "ready". We call `flush`, which uses `mem::take` on the pending list. The caller receives a vector with both messages, and the logger is left holding an empty vector. So the program prints that it flushed "boot" and "ready", and that what is left is an empty list. Nothing was cloned and the logger was never in a broken state [S007, S024].

Next we create an `Indent` at level one, bound to a name that starts with an underscore, so it lives until the end of `main`. Then we open an inner block and create an `Indent` at level two, and print "working". When the inner block closes, its local is dropped, so "leave level two" appears, indented. Then we create an `Indent` at level three called `early`, and immediately pass it to the free function `drop`. Its message, "leave level three", appears right there. Then we print "back at level one". Finally `main` ends, and the last local still alive, level one, prints "leave level one".

Hear the shape of it: entering and leaving levels nest correctly without a single explicit cleanup call, apart from the one place where we deliberately chose to end a life early. That is the RAII guard pattern in its simplest form [S024].

## Five traps to remember

A short word before the traps. A method behind a mutable reference can hand out an owned field in two ways: leave something valid behind with `mem::take` or `mem::replace`, or consume the owner entirely. Which one fits is for you to decide in the exercise [S007, S024].

Here are the misconceptions this lesson is meant to remove.

First: "Rust guarantees that destructors run, so leaks are impossible". `mem::forget` and reference-counted cycles leak in safe code, and leaking is safe [S016].

Second: "fields drop in reverse order, like C++ members". Rust drops fields in declaration order [S010].

Third: "I can call the `drop` method to destroy a value early". That is error E0040; call the free function `drop` and pass the value instead [S007].

Fourth: "a moved-from value is dropped twice, or its destructor still runs". Only the new owner drops it [S010, S007].

And fifth: "I need a move constructor for types that own memory". Moves are bit copies, so there is nothing to write [S016].

If you keep these five in mind, you can predict the output of almost any drop-order puzzle, and you will know which tool to reach for when you want a value gone, kept, or swapped out.

## Recap

Every value has exactly one owner, and when the owner goes out of scope the value is dropped: that is RAII, enforced by the compiler. Implementing `Drop` gives a type a destructor, drop glue then drops its fields, and the free function `drop` ends a value's life early, while calling the method directly is error E0040. Locals drop in reverse declaration order, fields in declaration order, an overwritten value drops at once, and a moved value drops only once, at its new owner. There is no rule of five, and `mem::take`, `mem::replace` and `Option::take` let you move out of a mutable reference by leaving something valid behind. Leaks are safe, so never rely on `Drop` for soundness, but do use it for RAII guards.
