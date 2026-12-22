---
id: L05
title: "Borrowing: aliasing XOR mutation"
minutes: 18
sources: [S001, S005, S006, S009, S012, S014, S018, S024]
---
## Looking without owning

Welcome to lecture five. Last time we learned that every value has exactly one owner. But if ownership were the only tool, every function that wanted to look at a string would have to take it and hand it back, which would be absurd. So today we learn borrowing: how to give a function access to a value without giving it the value.

As a C++ programmer you already have references, and at first Rust's references look just like them. The difference is one rule, and that rule is what lets the compiler rule out dangling references, iterator invalidation and, later on, data races.

We have four parts. First, the two kinds of reference and how they compare to C++. Second, the central rule: aliasing XOR mutation, meaning many readers or one writer, never both. Third, how long a borrow lasts, which is shorter than you might think. And fourth, a tour of the borrow errors you will meet and the standard fixes for each.

## Two kinds of reference

A function that only needs to look at a value borrows it instead of taking ownership [S005]. There are two kinds of borrow.

The first is the shared reference, written with an ampersand before the type. It is read-only, it is the closest thing to a C++ reference to const, and you can have as many of them at once as you like.

The second is the mutable reference, written ampersand mut. It may modify the value, so it resembles a plain C++ reference. But while it exists, no other reference to the same value may be used. Comprehensive Rust prefers to call it an exclusive reference, to stress that uniqueness, not mutability, is the real point [S001]. So the common belief that an ampersand mut is "just a C++ reference" misses the half that matters: it is a C++ reference plus a promise that nothing else uses the value meanwhile [S001].

How else do Rust references differ from C++ references and pointers [S001, S018]?

A reference is always valid and never null. The compiler proves that it does not outlive the value it refers to; that is the subject of the next lesson. Pointers that may be null or may dangle exist only as raw pointers inside unsafe code. When you need "maybe a reference", you use an `Option` wrapped around a reference [S009].

Borrowing is visible at the call site. To pass a string to a length function you write ampersand s; to pass a vector to a function that pushes onto it you write ampersand mut v. Anyone reading the call can see that `v` may change. In C++, a call that takes a non-const reference looks exactly like a call by value.

The dot operator dereferences automatically, so there is no arrow operator. When you want to read or write the referent explicitly, you put a star in front of the reference; for example, to increment a counter through a mutable reference you write star count plus equals one.

Assigning to a variable that holds a reference makes it point somewhere else. A C++ reference can never be reseated, and assignment through it changes the referent; a Rust reference variable behaves more like a pointer in that respect [S001].

And to borrow something mutably, its owner must be declared `mut`. Borrowing an immutable binding mutably is error E0596 [S014].

So, given a function `bump` that takes an ampersand mut `u32`, which description is right? It is like a C++ reference to a uint32, but while the parameter is in use no other reference to the same number may be used, and the caller has to write ampersand mut c to call it [S001, S005]. It is not a pointer that might be null [S018], and nothing is copied in and back out.

Here is a small example that uses both kinds. A function `total_len` takes a shared slice of strings and adds up their byte lengths, only reading. A function `shout_all` takes a mutable reference to a vector of strings, walks it with `iter_mut`, replaces each word by its upper-case form by writing through the star, and finally pushes an exclamation mark as an extra element. In `main`, a mutable vector holds "borrow" and "check". We print the total length with a shared borrow, then call `shout_all` with a mutable borrow, then print the vector and its total length again. Every call site tells you exactly who may change what.

## Aliasing XOR mutation

Now the central rule of the day. At any point, a value has either any number of shared borrows or exactly one mutable borrow, never both [S005, S001]. Brown University's interactive version of the Rust Book calls this the Pointer Safety Principle, and states it in one line: "data should never be aliased and mutated at the same time" [S006].

Why should a C++ programmer care? Think of the classic iterator invalidation bug. You hold a pointer or an iterator into a vector, then you call push back. Push back may reallocate the buffer, and your pointer now dangles. In C++ that is undefined behaviour at run time. In Rust the same program does not compile [S006].

Let me walk through a different one. A mutable string `s` holds "ab". A binding `head` holds a slice of its first byte, a shared borrow of `s`. Then we call `s.push_str` with "c", which needs a mutable borrow of `s`. Then we print `head`. The compiler rejects the push with error E0502: cannot borrow `s` as mutable because it is also borrowed as immutable [S006, S014]. The push might reallocate, so a live slice into the old buffer and a mutable borrow of the whole string cannot coexist.

The same rule produces error E0499 when two mutable borrows of one value are both live. And it rejects a loop that iterates over a shared borrow of a vector while pushing onto that same vector inside the body, because the loop holds its shared borrow for its whole duration; that is again E0502. Later, in the concurrency lesson, you will see that the same rule, applied across threads, rules out data races. So the idea that the borrow checker only stops dangling pointers is a misconception; it also stops aliased mutation such as iterator invalidation and data races [S006, S005].

Try this one. A mutable vector of scores holds seventy, eighty-five and ninety. A binding `best` borrows element two. Then we push one hundred, then print `best` and the vector. It fails with E0502, and it is precisely the C++ invalidation bug: the push may reallocate and leave `best` dangling [S014, S006]. There are two easy fixes that keep the intent. You can copy the value out instead of borrowing it, because an `i32` is `Copy`. Or you can print `best` before the push, so the borrow has already ended. And that second fix leads us to the next part.

## Borrows end at their last use

A borrow does not last until the end of the enclosing block. It lasts until the last use of the reference. This is called non-lexical lifetimes, or NLL, and it arrived with edition 2018 [S012, S006]. So if you take the vector, borrow element zero into `first`, print `first`, and only then push four, the program compiles. The print was the last use of `first`, so the borrow ended there, and the push is free to borrow the vector mutably. Believing that a borrow lasts until the closing brace is a common misconception [S006].

Brown's book offers a model that makes these rules easy to reason about. It attaches permissions to each place, where a place is a variable, a field, or the thing behind a reference [S006]. There are three permissions: read, write and own, where own means you may move or drop the value. A binding declared `let mut` starts with all three. Creating a shared reference to `v` takes away write and own from `v` while the reference is live, but `v` stays readable. Creating a mutable reference to `v` takes away all of `v`'s permissions while it is live, and gives them to the reference. When the reference is no longer used, the permissions come back.

So when the compiler rejects a line, ask yourself two questions: which permission does this line need, and which live borrow took it away? The Brown book is careful to say this is a teaching model, not the compiler's actual algorithm, but it predicts the errors well [S006].

## The other borrow errors and their fixes

Let us go through the error codes you will meet most, with the usual fix for each [S014].

E0499 means two mutable borrows of the same value are live at once. The fix is to finish using one before creating the other, or to split the data, for example borrowing two different fields separately, or using a method like `split_at_mut` that divides one slice into two non-overlapping halves.

E0502 means a mutable borrow while a shared one is live, or the other way round. Reorder the code so the shared borrow's last use comes first, or copy the value out instead of borrowing it.

E0505 means you moved a value while it was borrowed. Finish using the borrow before the move, or borrow instead of moving.

E0506 means you assigned to a value while it was borrowed. Same fix: end the borrow first.

E0507 means you tried to move out of a reference. The classic example is a vector of strings, where you write `let s` equals element zero. For an integer that would be a copy, but a `String` cannot be copied, and moving it out would leave a hole in the vector. The fixes are to borrow the element instead, to clone it, or to use one of the tools from the last lecture that leave something valid behind, such as `mem::take`, `swap_remove`, or `take` on an `Option`.

And E0596, as we saw, means you took a mutable borrow of a binding that is not declared `mut`. Add the `mut`.

One piece of advice above all. Borrow checker problems are often design problems. It is tempting to sprinkle calls to `clone` until the errors go away, but cloning just to satisfy the borrow checker is a listed anti-pattern in the Rust design patterns book [S024]. Before reaching for `clone`, check whether a borrow can end sooner, or whether you can compute first and mutate afterwards.

## Iterator invalidation done right

Let us finish with that "compute first, mutate after" pattern, since it replaces a whole family of C++ bugs. In C++ you might write a range-for over a vector of integers that, for every even number, pushes back ten times that number. That is undefined behaviour if push back reallocates. In Rust you split the work into two phases. First, create an empty vector called `extra`. Loop over a shared borrow of `v`, and for each even number push ten times it into `extra`. The loop ends, and with it the shared borrow. Second, call `extend` on `v` with `extra`. Now `v` holds the original numbers followed by the new ones, and nothing was ever aliased and mutated at the same time [S006, S005].

The exercise in this lesson applies the same idea to names: a C++ loop appends to the very vector it is iterating, which is undefined behaviour. In Rust you take the vector by mutable reference; decide which phase only reads and which phase writes, so that the two borrows never overlap. What you should not do is clone the whole vector just to iterate over the copy; that works, but it is exactly the clone-until-it-compiles habit we want to avoid [S024].

## Reading an error with the permissions model

Let us practise the permissions model once, slowly, on the case that surprises people most, because it shows why reordering works.

A mutable vector `n` holds a single number, 5. At this point `n` has read, write and own. Now `lead` borrows element zero. While `lead` is live, `n` loses write and own, but keeps read. On the next line we print `lead`. That is the last use of `lead`, so right after this line the borrow ends and `n` gets write and own back. Then we push 6, which needs write on `n`, and it has it. The program compiles [S006, S012].

Now swap two lines, so that the push comes before the print of `first`. At the push, `first` is still live, because it is used afterwards. So `v` is missing write, and the compiler reports E0502. Nothing about the data changed; only the order in which the borrow is used. That is non-lexical lifetimes in action [S006].

One more use of the model. Suppose `v` is a vector of strings and you write `let s` equals element zero. Moving needs the own permission on that element, but you only reach the element through the vector, and taking it would leave a hole. So the compiler answers with E0507, and the fixes are the ones we listed: borrow it, clone it, or take it while leaving something valid behind [S014].

## Five traps to remember

Notice the pattern in all of these examples. The compiler is not asking you to give up mutation, and it is not asking you to give up sharing. It is asking you not to do both to the same value at the same moment. Most of the time the fix is to finish reading before you start writing, and the error message tells you exactly which two lines are in conflict [S006, S014].

Here are the misconceptions this lesson is meant to remove.

First: "a mutable reference is just a C++ reference". It is a C++ reference plus a promise that no other reference is used meanwhile [S001].

Second: "a borrow lasts until the end of the block". It ends at its last use [S006].

Third: "the borrow checker only stops dangling pointers". It also stops aliased mutation, such as iterator invalidation and data races [S006, S005].

Fourth: "clone until it compiles". That is an anti-pattern; reorder or restructure first [S024].

And fifth: "references can be null". Only raw pointers can; for "maybe a reference", use an `Option` around a reference [S009].

## Recap

A shared reference is like a reference to const and you may have many; a mutable reference is like a plain C++ reference but exclusive, and both are non-null and never dangle. The core rule is aliasing XOR mutation: E0499 for two live mutable borrows, E0502 for a shared and a mutable borrow together. Borrows end at their last use, thanks to non-lexical lifetimes, so reordering code often fixes an error. E0505 and E0506 mean you moved or assigned while borrowed, E0507 means you tried to move out of a borrow, and E0596 means a missing `mut`. And iterator invalidation becomes a compile error, fixed by computing first and mutating after.
