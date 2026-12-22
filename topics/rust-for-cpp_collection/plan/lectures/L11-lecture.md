---
id: L11
title: "Enums, patterns and errors: std::variant, nullptr and exceptions, rethought"
minutes: 20
sources: [S001, S003, S004, S005, S008, S009, S011, S012, S014, S023]
---
## Where we are

Welcome to lecture eleven. In the last lecture we ended with a rule of thumb: generics when the type is known at compile time, trait objects when the set of types is open, and enums when the set is closed. Today is the enum day, and it turns out to be much more than a way of modelling shapes. The same feature replaces three things a C++ programmer uses every day: the tagged union or `std::variant`, the null pointer, and the exception. If you take only one lesson from this course back to your C++ work, it may well be this one.

There are five parts. First, enums as tagged unions that the compiler checks. Second, patterns: destructuring, guards, ranges and bindings. Third, the short forms `if let`, `let else` and let chains. Fourth, `Option` and `Result` in place of null pointers, error codes and exceptions, together with the question mark operator. And fifth, how to design your own error types, and when to panic instead.

## Enums are tagged unions the compiler checks

A Rust `enum` is what type theorists call a sum type. Each variant can carry its own data, and the value records which variant it currently holds [S001][S005]. In C you would write a struct with an integer tag and a union, and then hope that every piece of code that reads it checks the tag first. In C++17 you would reach for `std::variant` and visit it with `std::visit`. In Rust, the feature is built into the language.

The lesson's running example is a `Shape` enum with three variants. `Circle` carries a field `r`, the radius. `Rect` carries a width `w` and a height `h`. And `Point` carries no data at all. The first two are written like little structs inside the enum, with named fields in braces.

What makes this better than the C version? First, you can only read a variant's data by matching on it, so you can never read the wrong member of the union [S003]. Second, a `match` must be exhaustive. If you leave out a variant, you get error E0004, non-exhaustive patterns. The practical effect is wonderful in a large code base: when someone adds a variant, the compiler lists every `match` in the program that now needs updating. A `switch` over a C enum gives you at most an optional warning [S001][S014]. There is one way to switch this check off, the underscore arm, which matches everything that is left. Use it deliberately, because it also silences the compiler when a new variant arrives.

Enums can have `impl` blocks and implement traits, exactly like the structs of lesson nine. Their size is roughly the size of the largest variant plus a tag. And you already know one important exception from lesson seven: an `Option` of a reference or of a box needs no tag at all, because the null pointer stands for `None`, and the standard library guarantees it [S009].

Speaking of which: `Option` and `Result` are not magic. They are ordinary library enums. `Option` of `T` has two variants, `None` and `Some` holding a `T`. `Result` of `T` and `E` has two variants, `Ok` holding a `T` and `Err` holding an `E` [S005]. Everything we say about enums and patterns applies to them.

## Patterns: destructuring, guards, ranges and bindings

Each arm of a `match` is a pattern, and a pattern can test a value and take it apart in a single step [S005][S008]. Let me go through the kinds you will use most, with their nearest C++ equivalents.

A pattern such as `Shape::Rect` with `w` and `h` in braces matches the rectangle variant and binds its two fields to local names. In C++ you would need `std::get_if` followed by a structured binding. If you only need some fields, two dots stand for "and ignore the rest". A vertical bar means "either": zero or ten, like two `case` labels falling through to the same code. Two dots followed by an equals sign make an inclusive range, so one through nine; standard C++ has no range cases at all, only a GCC extension. An at sign binds a name while testing: `x` at one through nine checks that the value is in the range and gives you the value as `x`. An `if` after a pattern is a guard, an extra boolean test that must also be true for the arm to match, such as `Some` of `n` if `n` is greater than three. And the underscore matches anything and binds nothing, like `default`.

One subtle point: guards do not count toward exhaustiveness. The compiler cannot see inside the `if`, so even if your guards logically cover every case, you still need an arm that covers the rest [S005].

Next, a feature called match ergonomics. When you match a reference, say a reference to a shape, against a pattern that is not written as a reference, the bindings automatically become references. So the width you bind is a reference to a floating point number, not a copy. Edition 2024 tightened this a little. It reserves some combinations of explicit `mut`, `ref` or ampersand inside such an implicitly borrowing pattern, so that the rules can be cleaned up in a later edition. For example, destructuring a mutable reference to a pair of integers with a pattern that says `mut a` comma `b` is rejected with the message "cannot mutably bind by value within an implicitly-borrowing pattern". Note that this error has no E-code. The fix is to write the reference pattern yourself, with an ampersand `mut` in front of the tuple pattern [S011].

The lesson's first example shows most of these patterns at work. An `area` function matches a reference to a shape with three arms: for a circle it returns three times r times r, using three as pi to keep the output short; for a rectangle, width times height; for a point, zero. A `describe` function is more interesting. Its first arm matches a rectangle whose width equals its height, using a guard, and says "square". The second arm matches any other rectangle, binds only the width, and says "rect" with the width. The third arm matches a circle whose radius lies in the range zero to one, binds it with an at sign, and says "small circle" with the radius. The fourth arm takes any other circle, and the last takes the point. Main runs both functions over five shapes. A circle of radius one is a small circle with area three. A two by two rectangle is a square with area four. A four by one rectangle is reported as rect with width four, area four. The point has area zero. And a circle of radius two is just a circle, with area twelve. Notice that the order of the arms matters: the square arm must come before the general rectangle arm, because the first matching arm wins.

## if let, let else and let chains

A full `match` is sometimes more than you need, and Rust has three shorter forms.

The first is `if let`. You write `if let Some` of `x` equals some option, and a block. It matches one pattern and ignores everything else [S005].

The second is `let else`. You write `let Some` of `x` equals some option, `else`, and a block. If the pattern matches, `x` is bound for the rest of the function. If it does not, the `else` block runs, and that block must diverge: it must `return`, `break`, `continue` or panic. If it can fall through, you get error E0308, with a message saying that the else clause of let-else does not diverge. This is the Rust spelling of the guard clause that C programmers write as "if not p, return". It has been stable since Rust 1.65 [S012].

The lesson's second example uses it twice, in a function that parses a line such as "w equals three". The first `let else` splits the line once at the equals sign and returns `None` if there is no equals sign. The second parses the trimmed value as an integer and returns `None` if that fails. After both guards, the function returns the trimmed key and the number. Run over four lines, it prints "w to three", skips "h equals x" because x is not a number, skips "nothing" because there is no equals sign, and prints "depth to twelve". The happy path reads straight down the page, with no nesting.

The third form is the let chain, which needs edition 2024 and has been stable since Rust 1.88. You can combine patterns and boolean tests with a double ampersand in one `if`, such as: if let `Some` of `x` equals `s`, and `x` is greater than three [S011][S012]. The first example uses one in a function called `first_wide`, which returns an `Option` of a reference to a shape, an optional result instead of a nullable pointer. It loops over the shapes, and if a shape is a rectangle and its width is greater than its height, it returns `Some` of that shape. If the loop ends, it returns `None`. On the five shapes it finds the four by one rectangle; on just the first two shapes it finds nothing and returns `None`.

## Option instead of null, Result instead of errno and exceptions

Now the heart of the lecture. A function that may have no answer returns an `Option`. The caller cannot use the value without handling `None`. C++ has `std::optional`, which looks similar, but dereferencing an empty optional is undefined behaviour, while calling `unwrap` on a Rust `None` panics in a well-defined way [S003][S004].

A function that can fail returns a `Result`. Unlike errno, the error is part of the return type, so you cannot forget that a failure is possible. And if you simply ignore a returned `Result`, the compiler warns you, through the lint called `unused_must_use` [S005]. Rust has no exceptions at all. The error path is made of ordinary return values, visible in every signature [S001][S003].

To work with these values without writing a `match` every time, there are combinators: `unwrap_or` gives a fallback value, `unwrap_or_default` falls back to the type's default, `map` transforms the success value, `and_then` chains another step that may fail, `ok_or` turns an `Option` into a `Result`, and `ok` goes the other way [S005].

But the tool you will use most is the question mark operator. Suppose you write `let n` equals `text.parse` as a sixty-four bit integer, followed by a question mark. This means: if the result is `Ok` of some value, continue with that value; if it is `Err` of some error, return early from the current function, with `Err` of the error converted through `From` [S005]. So the question mark does two jobs. First, it is the early return that C code writes after every single call: if the return code is not zero, return it. Second, it converts the error. If you implement `From` of the standard parse error for your own config error type, a parse error turns into your error type automatically as it passes through the question mark [S005][S004].

There is one restriction. The question mark only works inside a function that itself returns a `Result` or an `Option`, or another type that supports it. Using it in a plain main function is error E0277 [S014]. You may, however, declare main to return a `Result` of unit and some error type, as long as that error type implements `Debug`.

## Custom errors, boxed errors, and panic versus Result

How should you design error types? The answer depends on who calls your code.

For library code, define an error enum, with one variant per kind of failure and the data needed to report it. Implement `Display`, which gives the message for people, and the standard `Error` trait. And add `From` implementations for the lower-level errors you wrap, so that the question mark can convert them [S005][S023]. Callers can then match on your enum, much as a C++ caller catches specific exception types.

The lesson's third example does exactly this for a configuration reader. The error enum has three variants. `Missing` holds the name of a missing key. `BadNumber` holds the standard integer parse error. And `OutOfRange` holds a key and the offending value. Its `Display` implementation prints "missing key" with the name in quotes, "bad number" followed by the parse error's own message, or the key and value followed by "out of range". It implements the `Error` trait, and it implements `From` of the parse error by wrapping it in `BadNumber`.

A `lookup` function scans the lines of a text, and, with a let chain, finds a line that splits at an equals sign into the requested key and a value; it returns the trimmed value, or the `Missing` error. Then the `port` function reads in three lines. It looks up the key "port", with a question mark. It parses the value as a sixty-four bit integer, with a question mark, and this is where the parse error is converted into a config error through `From`. Then it checks that the number lies between one and sixty-five thousand five hundred and thirty-five, returns `OutOfRange` if not, and otherwise returns the number as a sixteen bit port. Main tries four configurations. The first contains "port equals 8080" and prints "ok 8080". The second has only a host and prints the missing key error. The third says "port equals 80x" and prints the bad number error. The fourth says seventy thousand and prints the out of range error.

Compare that with C++. There, `port` would throw an `invalid_argument` from `stoi`, plus a custom exception for the range check, and nothing in its signature would say so. Here every failure is in the return type, and the question mark makes propagating it as short as letting an exception fly [S003][S005].

For application code, a lighter option is a box of `dyn Error`. It accepts any error type through the question mark, because the standard library provides the conversion. It is less precise, but quick [S005]. The example ends with a function `total_ports`, which returns a `Result` of an integer or a boxed error, and adds up the ports of several configurations, using the question mark on each. For the first configuration alone it returns `Ok` of 8080. For all four, it stops at the first failure and reports the missing key. In real projects two crates are common here: `thiserror`, which derives the boilerplate for error enums, and `anyhow`, a richer boxed error. We mention them only by name, because this course uses the standard library only [S003].

Finally, when do you panic? A panic is for bugs: a broken invariant, an index out of range, or an `unwrap` where you know the value must exist. A panic unwinds the stack and runs `Drop` for every value on the way, much like an uncaught exception, but you never use it for failures you expect [S005][S003]. Expected failures, such as bad input, missing files or network errors, are what `Result` is for, because the caller should handle them.

One last warning about analogies. Microsoft's guide maps the C++ idea of a no-throw function to a function that returns `Result`. But a `Result`-returning function can still panic: an overflow, an index out of range, an `unwrap` [S004]. A `Result` in the signature does not promise that the function never fails abruptly. What does carry over from C++ is the idea behind exception safety: if a panic unwinds through your code, leave your data structures in a valid state [S004].

## Recap

A Rust enum is a tagged union the compiler checks: you reach a variant's data only by matching, and a `match` must be exhaustive, error E0004, so adding a variant points you to every place that needs updating. Patterns destructure, ignore fields with two dots, combine alternatives with a bar, test ranges, bind with an at sign and refine with guards, and `if let`, `let else` and the edition 2024 let chains keep code flat. `Option` replaces the null pointer, `Result` replaces error codes and exceptions, and the question mark returns early and converts errors through `From`. Libraries define an error enum with `Display`, `Error` and `From`, applications can use a boxed `dyn Error`, and `panic` is reserved for bugs, remembering that a `Result` in a signature never promises that the function cannot panic.
