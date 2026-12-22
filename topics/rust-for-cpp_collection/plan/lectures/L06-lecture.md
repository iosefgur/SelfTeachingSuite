---
id: L06
title: "Lifetimes and temporaries (Lab 2: the C++ bug zoo)"
minutes: 18
sources: [S001, S003, S005, S006, S010, S011, S014, S017, S024]
---
## A rule you already know, now checked

Welcome to lecture six, the last of the three core lectures on ownership. Every C++ programmer learns, usually the hard way, never to return a reference to a local variable, and never to keep a pointer into an object that has already been destroyed. In C++ that rule lives in your head and in code review. The compiler may not even warn you. Rust takes that mental rule and turns it into something the type checker enforces. Every reference has a lifetime, which is the region of code where it is valid, and the borrow checker proves that no reference outlives the value it points to [S005, S003].

Today we have five parts. First, dangling references and the errors that catch them. Second, lifetime annotations: what they say, and the crucial point of what they do not do. Third, the three elision rules, which explain why most functions need no annotations at all. Fourth, temporaries, and two changes in edition 2024 that move the point where they die. And fifth, the lab, a small zoo of classic C++ bugs that all become compile errors in Rust.

## Dangling references are compile errors

Start with the smallest possible dangling reference. You declare a binding `r` without a value. Then, inside an inner block, you create `x` with the value five and set `r` to a reference to `x`. The block ends, so `x` is gone. After the block, you print `r`. In C++ the equivalent compiles and reads dead stack memory. In Rust the compiler points at the borrow and says error E0597: `x` does not live long enough [S005, S014].

The second classic is returning a reference to a local. Picture a function `make` that creates a `String` called `s` holding "x" and returns a reference to it. The string is dropped when the function returns, so the reference would dangle. That is error E0515: cannot return reference to local variable [S014]. 

Here is the important attitude. The fix is never to make the compiler stop complaining. The fix is to change who owns the data [S005, S014]. You can return the owned `String` instead of a reference to it. You can store the value in a place that lives longer. Or you can borrow from a parameter, because then the data belongs to the caller and outlives the call.

## Annotations describe, they do not extend

When a function returns a reference, the compiler has to know which input that reference borrows from. Consider a function `longest` that takes two string slices, `a` and `b`, and returns whichever is longer. Written without annotations, it fails with error E0106, missing lifetime specifier. The compiler cannot tell whether the result borrows from `a` or from `b`.

The fix is to add a generic lifetime parameter. By convention it is called tick a, written with an apostrophe and the letter a. You declare it in angle brackets after the function name, and then mark both parameters and the return type with it. The signature now says: the result is valid for as long as both arguments are valid. So at the call site, the result cannot outlive the shorter-lived of the two arguments [S005].

Here is the key idea of the whole lesson, and a very common misconception. Lifetime annotations never make anything live longer. They state a relationship. The compiler checks the function body against that relationship, and callers can rely on it without ever reading the body [S005, S003].

Let me show what that means in practice. In `main`, `text` is a `String` holding "lifetimes are relationships". Then we declare a binding called `winner` and open an inner block. Inside, `short` is a `String` holding "tiny". We call `longest` with both, and immediately take the length of the result, which is a plain number. The block ends and `short` dies, but that is fine: we only kept a number, which is `Copy`, not the reference. Had we tried to keep the reference returned by `longest` past the end of the block, the compiler would have refused, because the signature ties the result to the shorter-lived `short`.

A struct that holds a reference needs a lifetime parameter too. Imagine a `Parser` with a field `input` that is a string slice, and a position. You write the struct name followed by tick a in angle brackets, and give the field the type string slice with lifetime tick a. Read it as: a `Parser` cannot outlive the string it parses. Leave the parameter off and you get E0106 again [S005, S014]. A method on this parser called `rest` can return the remaining input from the current position onwards, with the lifetime tick a. That result borrows from the original text, not from the parser, so it can outlive the parser itself.

One special lifetime has a name: tick static, meaning valid for the whole run of the program. String literals have it. But as a bound on a type, as in "T must be static", it means something different: the type contains no borrowed data with a shorter lifetime. An owned `String` satisfies that bound, even though it lives on the heap and will be freed eventually. That is why spawning a thread, which you will see in lesson fifteen, asks for it [S005]. So the belief that tick static means "allocated in static memory" is a misconception [S005].

## The three elision rules

If every reference needed an annotation, Rust would be unbearable. It does not, because the compiler applies three elision rules that fill in the obvious cases [S010, S003].

Rule one: each elided lifetime in the parameters becomes its own separate lifetime parameter.

Rule two: if there is exactly one input lifetime, it is given to all elided output lifetimes.

Rule three: if there is a self receiver, by shared or mutable reference, its lifetime is given to all elided outputs.

If an output lifetime is still undetermined after these three rules, the signature is an error, E0106.

Let us apply them. A function `first_word` that takes one string slice and returns a string slice is fine by rule two: there is only one input, so the result must borrow from it. A method `name` that takes a reference to self and returns a string slice is fine by rule three: the result borrows from the object. Notice what that means when the method has another reference parameter, say a key: the result is still assumed to borrow from self, not from the key. And `longest`, with two inputs and no self, needs an annotation. Finally, a function that takes two string slices but returns a plain number, such as a count, needs nothing at all, because there is no output reference to elide.

Microsoft's training presents these rules as the C programmer's mental model made explicit: when a C function takes one pointer and returns a pointer, you already assume the returned pointer points into that argument [S003]. And if you want to say "a lifetime goes here, please infer it", you can write tick underscore [S010]. So the claim that every function returning a reference needs tick a is a misconception [S010].

## Temporaries and edition 2024

A temporary is the result of an expression that is not bound to a name, such as the `String` returned by a function call. Normally it dies at the end of the statement. Here is the trap. Suppose you write: `let s`, of type string slice, equals `String::from` of "hi", then `as_str`. The `String` is a temporary. It is dropped at the semicolon, so `s` would dangle, and the compiler reports error E0716: temporary value dropped while borrowed. The fix is to bind the owner first, in its own `let`, and then borrow from it on the next line [S014].

Edition 2024 changed two temporary scopes, and older blog posts still show the 2021 behaviour [S011].

The first change concerns tail expressions, the final expression of a block. Temporaries created there now drop before the block's local variables. A block that creates a local and then, as its last expression, calls a method on it that produces a temporary borrow, used to be error E0597 in 2021 and now compiles [S011].

The second change concerns `if let`. Temporaries created in the expression you are matching on now drop before the `else` branch runs, though they still live through the `then` block. A `match`, in contrast, keeps them alive until the end of the whole statement [S011]. This matters a lot for lock guards, which you will meet in the concurrency lesson, and the habit of binding a guard to its own `let` remains the clearest way to write such code [S011, S017].

Let me describe an experiment. A type `Lease` holds a label and prints "release" with the label in its destructor. It also has a method `peek` that returns `Some` of a number or `None`, depending on a flag. First, an `if let` on lease P with `peek` returning `Some`: inside the `then` branch the lease is still alive, so "release P" follows the branch's own output. Second, an `if let` on lease Q with `peek` returning `None`. In edition 2024, the temporary is dropped before the `else` branch runs, so "release Q" comes before the else output; in edition 2021 the two lines would come out the other way round [S011]. Third, a `match` on lease R with `None`. The `None` arm prints first, and only then, at the end of the statement, is "release R" printed. Finally "end". So the belief that `if let` and `match` keep temporaries alive equally long is no longer true in edition 2024 [S011].

## Lab two: the C++ bug zoo

The lab collects five classic C++ bugs, each rewritten in Rust. In C++ every one of them compiles and then fails at run time, or silently corrupts memory. In Rust every one is a compile error. You paste each snippet into a Try it editor inside a `main` function, run it, note the error code, and then fix it.

The first bug is use after move: a string is moved into a new owner and then the old name is printed. In C++, a moved-from string still exists in a valid but unspecified state, often empty in practice, so the program prints something meaningless and nobody notices [S001]. The second is iterator invalidation: looping over a vector of numbers and pushing a new number onto the same vector when you see a two. The third is a dangling reference to a local that died at the end of an inner block. The fourth is two mutable aliases: two mutable references to one counter, both used. And the fifth is a reference to a temporary: taking a string slice of an upper-cased temporary string.

You have met every one of these error codes in the last three lectures, so try to name each before you run it. Each fix is one of the patterns we have practised [S006, S005]; choose the smallest one that keeps the program's intent, and check the result against the expected output.

The lab forbids `clone` for bugs two to five, and that is deliberate. A borrow error is rarely a sign that the borrow checker is too strict; usually it is telling you that the ownership design needs to change, and cloning to silence it is a listed anti-pattern [S024].

## The parser example, end to end

Let me tie the annotation ideas together with the worked example, and tell you what it prints. The text is the `String` "lifetimes are relationships".

First we call `first_word` with a reference to the text. The function splits on whitespace and returns the first piece, or an empty string if there is none. By elision rule two, the result borrows from the text, so it prints "lifetimes" [S010].

Then the `longest` call from earlier, with "tiny" in an inner block. We keep only the length of the winner, which is twenty-seven bytes, and print "longest has twenty-seven bytes". Keeping the number rather than the reference is what lets the inner `String` die without trouble [S005].

Finally we build a `Parser` over a reference to the text, starting at position zero, then move its position to ten and call `rest`. Byte ten is where "are" begins, so it prints "rest equals are relationships". The return type of `rest` carries the lifetime tick a, the lifetime of the input, rather than the lifetime of the borrow of the parser. That is a small but meaningful promise: the caller may drop the parser and keep using the slice, as long as the original text is still alive [S005].

Listen to what the annotations did in this program. They did not change when anything was freed. The text lives until the end of `main`, the short string until the end of its block. The annotations only told the compiler, and the reader, which borrows depend on which owners [S005, S003].

## Five traps to remember

One practical habit before the list. When you design a struct, first ask whether it should own its data or borrow it. Owning, with a `String` instead of a string slice, needs no lifetime parameter and is the simpler default. Borrowing, with a lifetime parameter, is the right choice for short-lived views such as a parser that walks over text it does not own, and the compiler then guarantees that the view never outlives the text [S005].

Here are the misconceptions this lesson is meant to remove.

First: "lifetime annotations make a value live longer". They only describe relationships that the compiler checks [S005].

Second: "every function that returns a reference needs tick a". Not when an elision rule applies [S010].

Third: "tick static means allocated in static memory". As a bound it means "contains no short-lived borrows", and an owned `String` qualifies [S005].

Fourth: "`if let` and `match` keep temporaries alive equally long". Not in edition 2024 [S011].

And fifth: "a borrow error means the borrow checker is too strict, so add a clone". Usually the ownership design needs to change [S024].

## Recap

Dangling references are compile errors in Rust: E0597 when a borrowed value dies first, E0515 when a function returns a reference to a local, and E0716 when a temporary dies while still borrowed. Lifetime annotations such as tick a relate the lifetimes of inputs and outputs; they never extend a lifetime. Thanks to the elision rules, one input lifetime or a self receiver fills in the output, and otherwise you get E0106. A struct that holds a reference carries a lifetime parameter, so it cannot outlive what it borrows. And in edition 2024, temporaries in a tail expression drop before the block's locals, while temporaries in an `if let` drop before the `else` branch but in a `match` live to the end of the statement.
