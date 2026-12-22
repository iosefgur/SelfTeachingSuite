---
id: L02
title: "Everything is an expression; move by default"
minutes: 19
sources: [S001, S003, S005, S007, S009, S010, S014, S016, S018]
---
## Two habits to unlearn

Welcome back. In the first lecture we rewired some small syntax habits: immutable bindings, exact integer types, explicit casts. Today we rewire two bigger ones, and both of them will change the way you write every function.

The first habit is the split between statements and expressions. In C and C++, a statement does something, and an expression has a value. When you want a value that needs a little logic to compute, you reach for the ternary operator, or an immediately invoked lambda, or you declare a variable first and assign it in several branches. In Rust almost everything is an expression, and that makes most of those tricks unnecessary.

The second habit is copying. C++ copies by default and moves only when you ask. Rust moves by default and copies only when the type is plain data or when you ask explicitly. That one decision is the foundation of the ownership system, which fills the next few lessons.

So today has four parts: blocks, if and loop as expressions; match, plus a first look at `Option` and `Result`; moves; and finally `Copy`, `Clone`, and the copy constructor that Rust does not have.

## Blocks, if and loop have values

Start with the smallest unit, the block: a pair of curly braces with some code inside. In Rust a block has a value, namely the value of its last expression, provided that last expression is written without a trailing semicolon [S001, S005]. If you put a semicolon after it, it becomes a statement, and the block's value becomes the empty tuple, which Rust calls the unit type and writes as two empty parentheses. That one semicolon matters. A common misconception is that a trailing semicolon is just style; in Rust it changes the type of the block [S005].

Because blocks have values, `if` is an expression too, and Rust has no ternary operator. You simply write `let sign` equals: if x is less than zero, then minus one, else one. Both branches must have the same type. If one branch yields the number five and the other yields the string "five", the compiler does not look for a common type the way C's conditional operator does. You get error E0308, which reports that the if and else branches have incompatible types [S005, S014]. And the condition must be a real boolean. There is no truthiness of integers or pointers; you cannot write "if pointer" or "if count" and mean "if not zero" [S018].

Loops get the same treatment. The keyword `loop` is an infinite loop, and inside it you can write `break` followed by a value; the whole loop then evaluates to that value [S001, S005]. Think of the C idiom where you declare a "found" flag, loop, set the flag, break, and then test the flag after the loop. In Rust the loop itself hands you the result. Here is an example. Start with a mutable `p` equal to one. Then `let first` equals a loop that doubles `p` and, as soon as `p` is greater than one thousand, breaks with `p`. The binding `first` ends up as one thousand and twenty-four, and there is no flag anywhere.

Rust also has `while`, with a boolean condition, and `for`, which iterates over ranges and collections. A range is written with two dots, zero dot dot n, which goes up to but not including n, or with dot dot equals, which includes the end. What Rust does not have is the C-style for loop with an initializer, a condition and a step [S001, S005]. And when loops are nested, you can label the outer one with a name that starts with an apostrophe, and break out of it by that label, so you never need goto to escape two loops at once.

Functions follow the same rule as blocks. The last expression of the function body, without a semicolon, is the return value. The keyword `return` exists, but idiomatic code uses it only for early exits.

Try predicting this one. A binding `n` is eight. A binding `label` is a block that computes a quarter of `n`, which is two, and then evaluates to an if expression: if the quarter is greater than three, "wide", else "narrow". Then a binding `steps` is a loop that immediately breaks with `n` plus one. The program prints label and steps. The answer is "narrow nine". The block's value is its last expression, and the loop's value comes from break [S001, S005]. If your instinct said "a block cannot produce a value" or "a loop has no value", that was the C++ habit talking.

## match: a switch without fallthrough

The `match` expression compares a value against a list of patterns, from top to bottom, and runs exactly one arm. There is no fallthrough and no `break` to forget [S001]. The patterns are much richer than case labels. An arm can match a literal, a range such as one through nine, alternatives separated by a vertical bar, for example the character a or the character e, it can bind a name, and it can add a guard, such as "n if n is even". The underscore is the wildcard that matches anything.

Most importantly, a match must be exhaustive. If some possible value is not covered by any arm, that is a compile error, not a silent default [S005]. We will study the full rules in lesson eleven. And like `if`, a match is an expression, so all its arms must produce values of the same type.

Here is a small function called `classify` that takes an `i32` and returns a static string. One arm covers everything from the minimum `i32` up to minus one and returns "negative". The next arm matches zero and returns "zero". The next matches one through nine and returns "digit". The last, the wildcard, returns "large". Notice that the arms together cover every possible `i32`, so the compiler is satisfied. Feed it minus three, zero, seven and forty-two, and you get negative, zero, digit and large.

This is also the right moment for a preview of two types you will see everywhere. Rust has no null pointer that means "maybe a value", and no exceptions that mean "maybe an error". Instead it has `Option`, which is either `Some` with a value or `None`, and `Result`, which is either `Ok` with a value or `Err` with an error. Until lesson eleven you need only three ways to handle them [S005, S009]. You can match on the variants. You can write `if let Some(x) = opt`, which runs a block only when a value is present. Or you can call `unwrap`, or `expect` with a message, which extracts the value and panics if it is missing. Panicking is fine in examples and tests, but not on real input that might legitimately be absent.

## Move by default

Now the big one. In C++, if you write a string `b` initialized from a string `a`, the characters are copied. If you want to move, you write `std::move` of `a`, and `std::move` is really only a cast that makes the move constructor eligible. Rust does the opposite [S001, S003]. Create a `String` called `a` holding "hello", then write `let b = a`. That is a move: `b` now owns the heap buffer. If on the next line you try to print `a`, the compiler stops you with error E0382, "borrow of moved value" [S014].

There are three differences from `std::move`, and each one closes a class of C++ bugs.

The first difference: the move is destructive. After the move, the compiler treats `a` as uninitialized, and any later use is rejected at compile time [S014]. Compare that with a moved-from C++ string, which still exists in a valid but unspecified state and can be used again by mistake [S001].

The second difference: a move is a bitwise copy of the value itself. For a `String`, the value is a small header of three machine words, a pointer, a length and a capacity. The move copies those bits and never runs any user code. There are no move constructors in Rust at all, and the heap buffer is not touched [S001, S016]. So a common misconception, "a Rust move copies the heap data", is wrong: only the header is copied, and the heap buffer simply changes owner [S001]. Another misconception is "I can write a move constructor to fix up internal pointers". You cannot; every move is a memcpy [S016].

The third difference: the source is not destroyed a second time. Only the new owner frees the buffer, so there is no double free, and no destructor ever runs on a moved-from shell [S007].

Moves happen on every use by value. A `let` moves. An assignment moves. Passing an argument to a function that takes the value moves it into the function. Returning a value moves it out. Storing a value into a struct or pushing it into a vector moves it in.

Here is a classic mistake. A function `send` takes a `Vec<u8>` by value. In `main` you build a packet and then loop over three peers, calling `send` with the packet each time. It does not compile, error E0382, at the call inside the loop. The first iteration moves the packet into `send`; on the second iteration the packet is already gone, and the compiler knows it [S014]. If you must keep the signature, the fix is to pass a clone on each call, one explicit copy per call, or to build the value inside the loop. The better design is to make `send` borrow a slice, which you will learn in lesson five.

You can also move part of a value. Take a tuple called `pair` containing the number seven and the string "seven". If you write `let name` equals `pair.1`, only the string moves out. The first element, an `i32`, is still usable, so you can still print `pair.0`. But `pair` as a whole can no longer be used, because part of it is gone [S010].

## Copy, Clone, and the missing copy constructor

Some types are exempt from moving. They are called `Copy` types. Using them by value copies the bits, and the source stays usable. All the integer and floating-point types are `Copy`, as are `bool`, `char`, shared references, and tuples and arrays whose elements are all `Copy` [S001, S005]. So if `x` is five and you write `let y = x`, both `x` and `y` remain usable. Crucially, a copy can never run custom logic. That is the difference from a C++ copy constructor, which can do anything [S001].

Everything else is copied only when you ask, by calling `clone`. For a `String`, `clone` allocates a new heap buffer and copies the characters. Rust's design choice is to make the expensive operation visible in the source code [S001]. The Rustonomicon describes `Clone` as the moral equivalent of a copy constructor, except that it is never called implicitly, and it describes `Copy` as a `Clone` that is just a bit copy [S016].

Your own types opt in through `derive`. You write a derive attribute above a struct listing the traits you want. A struct called `Point`, with two `i32` fields `x` and `y`, can derive `Clone`, `Copy` and `Debug`, because all its fields are `Copy`. `Debug` lets you print the struct with the question-mark format. Then `let q = p` is a copy, and both points stay usable. A struct called `Label`, with a single `String` field, can derive `Clone` but not `Copy`, because it owns heap memory. Copying a label is therefore always an explicit call to `clone`.

There is one more rule, and it shows the logic behind all of this. A type that has a destructor, in Rust an implementation of the `Drop` trait which we meet in lesson four, cannot be `Copy`. Trying it is error E0184. If a bit copy of something that frees a resource were allowed, the resource would be freed twice [S014].

Let me summarize the mapping in words. The implicit C++ copy constructor becomes either `Copy`, which copies bits only, or an explicit call to `clone`. `std::move` of x becomes a plain `let y = x`. Move constructors and move assignment operators disappear, because every move is a memcpy [S016]. And the C++ rule of zero, where you write no special members at all, becomes deriving `Clone` and writing no `Drop` [S007].

A rule to remember when you design data types: a struct can derive `Copy` only if every one of its fields is `Copy`, so a single `String` field rules it out, and such a type is duplicated explicitly with `clone` instead [S001, S005].

## One program, every idea

Let me walk you through one more small program, because it puts moves, clones and copies side by side, and hearing them together helps them stick. A function called `consume` takes a `String` by value and returns its length. Because it owns its parameter, the string is dropped at the end of `consume`.

In `main`, we create a `String` called `a` holding "hello". Then `let b` equals `a.clone()`. That is an explicit deep copy: a new heap buffer, and `a` stays perfectly valid. Next, `let n` equals `consume(a)`. Now `a` is moved into the call, and from this line on the name `a` is dead. The program prints "consumed five bytes, b is still hello". If you added a line that printed `a` after the call, you would get E0382, borrow of a moved value [S014].

Then the partial move. A tuple called `pair` holds seven and the string "seven". We move the string out with `let name` equals `pair.1`, and print `pair.0` together with `name`. That compiles, because the `i32` in the first slot was never moved [S010]. Finally, `x` is five and `let y = x`. Both are printed, since integers are `Copy` [S001, S005].

Notice how the source code itself tells you where the expensive work happens. There is exactly one word, `clone`, and that is the one place where a heap buffer is duplicated [S001].

## Five traps to remember

Before the recap, here are the five misconceptions that trip up C++ programmers most in this lesson, in the order you are likely to meet them.

First: "writing `let b = a` copies, like in C++". For any type that is not `Copy` it moves, and `a` cannot be used again [S001].

Second: "a Rust move copies the heap data". Only the small header moves; the buffer changes owner without being touched [S001].

Third: "I can write a move constructor to fix up pointers". There are none, because every move is a memcpy [S016].

Fourth: "match falls through like switch". Exactly one arm runs [S001].

And fifth: "a trailing semicolon does not matter". It turns the value of a block into the unit type, the empty pair of parentheses, so a function that was meant to return a number suddenly returns nothing at all [S005].

## Recap

In Rust, blocks, if, loop and match all produce values; the last expression without a semicolon is the value, and `break` with a value gives a loop its result. A match runs exactly one arm, never falls through, and must cover every possible value. Values of non-Copy types move on assignment, on a call and on return, and using the source afterwards is error E0382. A move is a bitwise copy of the header that runs no user code, so there are no move or copy constructors. `Copy` is an implicit bit copy for plain data, `Clone` is an explicit deep copy, and a type with a destructor cannot be `Copy`.
