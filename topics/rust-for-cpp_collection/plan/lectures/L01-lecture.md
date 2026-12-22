---
id: L01
title: "Compile in 10 minutes: Cargo, rustc and syntax habits rewired"
minutes: 19
sources: [S001, S003, S004, S005, S010, S011, S012, S014, S018, S021, S022, S026]
---
## Where we are going

Welcome to the first lecture of Rust for C++ programmers. You already know how to build software in C and C++, and that is a real advantage, because most of what Rust does is a deliberate answer to a problem you have met yourself. So in this course we will keep asking one question: what was the C++ habit, and what replaces it in Rust?

Today has four parts. First, the tooling: Cargo, the manifest and the lock file, and why a Rust project has no headers. Second, editions, the compiler `rustc`, and how the Study App's Run button compiles your code. Third, variables, which Rust calls bindings, and the two kinds of global item, `const` and `static`. And fourth, integers: exact sizes, no promotion, no silent conversion, and what really happens when an addition overflows. By the end you should be able to predict what Rust does in exactly the places where C and C++ would promote, convert, or quietly invoke undefined behaviour.

## One tool instead of five

Think about how a typical C++ project gets built. CMake or Make generates the build. Ninja or MSBuild runs it. vcpkg or Conan fetches libraries. And clang-format and clang-tidy are bolted on at the side, each with its own configuration. Cargo is one tool for all of that. It builds your code, resolves and downloads dependencies, which Rust calls crates and which come from crates.io, runs your tests, formats your code and lints it [S003, S005].

Let us walk through the everyday commands and their C++ counterparts. The project is described by a file called `Cargo.toml`, the manifest. It holds the package name, the edition, and the dependencies with their version requirements. It plays the role of your CMakeLists file plus your vcpkg manifest. Next to it Cargo writes `Cargo.lock`, which records the exact versions it actually chose. You never edit the lock file by hand; Cargo generates it [S021].

Here is the distinction that matters. The manifest says what you are willing to accept, for example "some version compatible with one point two". The lock file says what was actually picked, for example "one point two point seven, from this source". That is why the lock file is what makes builds repeatable from machine to machine, and the advice from the Cargo documentation is simple: when in doubt, commit it [S021].

To build, you type `cargo build`. That uses the debug profile, which Cargo calls `dev`, and puts the program into the folder `target\debug`. When you want an optimized build, the equivalent of your Release configuration or of minus O two, you type `cargo build --release`, and the result lands in a separate folder, `target\release` [S021]. Two profiles, two folders, never mixed.

Then there is a command that has no real C++ equivalent, and you will use it more than any other: `cargo check`. It runs the type checker and the borrow checker, the part of the compiler that enforces Rust's ownership rules, but it writes no binary [S005]. It answers the question "does this even compile?" faster than a full build, so it is the tightest edit loop you have. Tests are built in and run with `cargo test`; we cover testing properly in lesson thirteen. And the formatter and linter are `cargo fmt` and `cargo clippy`, which take the place of clang-format and clang-tidy [S022].

Now the part that surprises C++ programmers most: there are no header files. A crate is compiled as a whole, and items can be used before they are declared in the file. So there are no forward declarations, no include guards, no pragma once. Modules replace the include directive, and we will meet them in lesson thirteen [S004]. Whole families of header problems, such as a declaration that has drifted away from its definition, simply have no place to happen.

## Editions, rustc and the Run button

Rust has a concept that C++ does not quite have: the edition. An edition is a set of language changes that a crate opts into, written in the manifest, for example `edition = "2024"`. The key property is that crates of different editions still link together, so one library can stay on an older edition while your application moves forward, and the command `cargo fix --edition` migrates most code automatically [S011]. Edition 2024 shipped with Rust one point eighty-five, in February 2025 [S012]. On the toolchain this course uses, `cargo new` writes edition 2024 into every new project, and you will verify that yourself in the first lab.

Under the hood, Cargo drives the compiler, which is called `rustc`, and you can call it directly. But be careful: plain `rustc` has different defaults from Cargo [S026]. Three of them matter to us.

First, if you leave out the edition flag, `rustc` compiles your file as edition 2015, not the newest edition [S026]. That is a classic trap. You copy a modern example, compile it with plain `rustc main.rs`, and it fails for reasons that have nothing to do with your code. Cargo hides this because it passes the edition from the manifest. The Study App's Run button hides it by passing `--edition 2024` explicitly.

Second, the optimization level defaults to zero, and at level zero two things are switched on: debug assertions and overflow checks [S026]. Keep that in mind; it comes back in a few minutes when we talk about overflow.

Third, the short flag minus capital O means optimization level three, and that switches both of those checks off [S026].

So what does the Run button actually do? It compiles one file with `rustc`, edition 2024, no debug info, optimization level zero. It uses the standard library only, with no external crates, and your file needs a `main` function. Anything that needs Cargo, such as a dependency or a multi-file project, becomes a lab that you do in a throwaway folder on your own machine.

One more practical note. Much of the Rust code you will find on the web is edition 2021 or older. This course writes edition 2024 code only, and when an older form matters, we show it labelled as "what you will see in older code" [S011].

## Bindings are immutable by default

C++ makes every variable mutable unless you write const. Rust flips that default. When you write `let x = 5`, the binding `x` is immutable, and assigning to it again is a compile error, error code E0384. If you mean to change it, you write `let mut x = 5` [S005, S014]. The compiler even warns you about a `mut` that is never used. The effect is that when you read Rust code, the word `mut` is a signal: this value is going to change, pay attention.

Rust also allows something that looks strange at first: shadowing. You can declare a new binding with the same name as an old one, and the new one can even have a different type. Picture reading a number from user input. You start with a string called `input`, which contains spaces around the digits. On the next line you write `let input` equals the trimmed version. And on the line after that, `let input`, with the type thirty-two-bit integer, equals the parsed value. Three bindings, one name, and each step is clear. The old values still exist, they just can no longer be named. This replaces the C habit of inventing names like `buf`, `buf2` and `buf_trimmed` [S005].

Now globals. Rust has two kinds of global item, `const` and `static` [S001, S004]. A `const`, for example a constant called `MAX` of type `usize` with the value four thousand and ninety-six, behaves like a C++ constexpr value. It is computed at compile time and inlined at every place you use it. It has no fixed address. Use it wherever you would have used a hash-define constant in C. A `static`, on the other hand, is like a C++ global variable: one object, with one address, that lives for the whole run of the program. A mutable static needs the `unsafe` keyword to touch, and edition 2024 goes further and denies taking references to it; we come back to that in the lesson on unsafe code [S011].

And here is a nice consequence. Rust has no static initialization order problem, the old puzzle of which global constructor runs first. A `static` must be initialized by a constant expression. When you genuinely need a global that is computed at run time, you use the library types `LazyLock` or `OnceLock`, which we meet in the concurrency lesson [S004].

Let me describe a small program that shows all of this. At the top there is a constant, the maximum number of users, four times one thousand and twenty-four. Then a static string slice called `GREETING` with the text "hello". In `main`, a binding called `input` holds the text "space space forty-two space". It is shadowed by its trimmed version, then shadowed again by the parsed integer. Then a mutable binding called `total` starts at that value, and we add eight to it. Finally the program prints the greeting, the total, and the maximum, by writing the names directly inside the curly braces of the format string. That inline capture of names in a format string has been available since Rust one point fifty-eight [S012]. The output is "hello, fifty of four thousand and ninety-six".

## Integers: exact sizes and no surprises

Rust's integer types say their size in their name. Signed ones are `i8`, `i16`, `i32`, `i64` and `i128`; unsigned ones are `u8` up to `u128`. Then there are `isize` and `usize`, which are pointer-sized, like intptr_t and size_t; array and vector indexes are always `usize`. An integer literal with no suffix defaults to `i32` [S018].

Two things you rely on in C and C++ simply disappear [S018, S003].

The first is integer promotion. In C, adding two unsigned chars actually happens in int. In Rust, adding two `u8` values is a `u8` addition, and the result is a `u8`.

The second is implicit conversion. Rust does not convert implicitly, not even to widen, and not between signed and unsigned. Picture a width of type `u16` and a height of type `u32`, and a line that multiplies them. In C++ that compiles and promotes. In Rust it does not compile: you get E0308, mismatched types, and on this toolchain also E0277, which says you cannot multiply a `u16` by a `u32` [S018, S014]. The fix is to say what you mean: convert the narrow value with `u32::from`, which is a lossless widening, and then multiply [S004]. In the same way, passing an `i32` where a function wants a `usize` is E0308.

## Overflow is never undefined behaviour

Now the most important rule of the day. In C and C++, signed integer overflow is undefined behaviour. In Rust, integer overflow is never undefined behaviour [S010]. What happens instead depends on whether debug assertions are on.

When debug assertions are on, which is the case in Cargo's `dev` profile and in the Run button, arithmetic overflow must panic. When they are off, which is the default in Cargo's `release` profile, the arithmetic wraps around in two's complement [S010, S021, S026]. One special case is always checked even with overflow checks off: dividing the minimum `i32` by minus one [S010]. And if the overflow is in a constant expression, say a `u8` initialized to two hundred and fifty-five plus one, the compiler rejects it outright, through a lint called `arithmetic_overflow` that is an error by default.

Here is a little experiment you can run. A function `add` takes two `u8` values and returns their sum. Main first calls it with two hundred and fifty, and prints two hundred and fifty. Then it calls it with two hundred and one hundred. In the Run button, at optimization level zero, that second call panics with the message "attempt to add with overflow", and the program exits with code one hundred and one [S026, S010]. Compile the same file with minus O and it prints forty-four instead, because three hundred wraps around to forty-four. Neither outcome is undefined behaviour. Notice that the numbers come in as function arguments on purpose: if you wrote the constant two hundred plus one hundred directly, the compiler would reject it before the program ever ran.

A common misconception is that release builds still check overflow. By default they do not. If you want checks in release, you set `overflow-checks = true` in the release profile of the manifest [S021].

When wrapping or saturating is what you actually want, Rust asks you to say so with a method [S001, S010]. There are four families. `wrapping_add` wraps around. `checked_add` returns an `Option`: either some value, or none if it overflowed. `saturating_add` sticks at the maximum or minimum. And `overflowing_add` returns a pair: the wrapped value and a flag that says whether overflow happened. Take a `u8` holding two hundred and fifty-five and add one. Wrapping gives zero. Checked gives none. Saturating gives two hundred and fifty-five. Overflowing gives the pair zero and true.

## Casts with `as`, and the safer alternative

Rust's numeric cast is the keyword `as`. It never fails and never causes undefined behaviour, but it can silently lose information [S010]. The rules are worth memorizing.

From integer to integer, `as` truncates or extends the bits. Three hundred as a `u8` is forty-four, because three hundred minus two hundred and fifty-six is forty-four. Minus one as a `u32` is four billion two hundred and ninety-four million and so on, the maximum `u32`, because the bits are simply reinterpreted.

From float to integer, `as` rounds towards zero and saturates. Three point nine becomes three. One times ten to the twentieth, far too big for an `i32`, becomes the maximum `i32`. And not-a-number becomes zero [S010]. This is where the claim "`as` is exactly a C cast" breaks down: in C, an out-of-range float-to-integer conversion is undefined behaviour, while Rust defines the result. So that claim is only approximately true [S010, S018].

When a value might not fit, prefer the checked conversion. `u8::try_from` with the argument three hundred does not truncate; it returns an error that you can match on, while a value that fits comes back as okay with the value inside [S004]. We give `Result` its full lesson later; for now you can match on the two cases or call `unwrap`. For lossless widening there is `From`, as in `i64::from` applied to an `i32`.

Finally, how do the four C++ casts map [S004]? A numeric static cast becomes `as`, `From`, or `TryFrom`. Const cast has no equivalent at all. Reinterpret cast becomes an unsafe operation called transmute, which is rarely the right tool. And dynamic cast becomes a `match` on an enum, which you will see in lessons nine to eleven.

Let me close with a practice scenario that combines today's ideas. Four sensor readings are stored as `u8`: one hundred, ninety, fifty and thirty. Their sum is two hundred and seventy, which does not fit in a byte. Computed with wrapping arithmetic you get fourteen. With saturating arithmetic you get two hundred and fifty-five. With checked arithmetic you get none, because the third reading pushes the sum over the limit. And if you widen each reading with `u32::from` before adding, you get the true answer, two hundred and seventy [S001, S010]. Four policies, all explicit, none of them undefined.

## Recap

Cargo is your build system, package manager, test runner, formatter and linter in one; the manifest holds version requirements and the lock file holds the exact versions, and there are no headers to maintain. Plain `rustc` defaults to edition 2015 and to optimization level zero with overflow checks on, which is why the Run button passes the edition explicitly. Bindings are immutable unless you write `mut`, shadowing creates a new binding, `const` is like constexpr and `static` is one global object. Integers have exact sizes, no promotion and no implicit conversion, and overflow panics in debug builds and wraps in release, but is never undefined behaviour. The cast `as` truncates and saturates silently, so prefer `From` and `TryFrom` when a value might not fit.
