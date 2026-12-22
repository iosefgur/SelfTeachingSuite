---
id: L13
title: "Modules, macros and testing: life without headers and the preprocessor"
minutes: 20
sources: [S001, S003, S004, S005, S008, S011, S014]
---
## Three things C++ gives you by habit

Welcome to lecture thirteen. So far in this course we have written programs that fit in one file. Real code does not, and in C++ the moment a project grows past one file you reach for three old tools: header files with include guards to split code into pieces, the preprocessor to switch code on and off and to write macros, and an external test framework such as GoogleTest or Catch2 to check that it all works. Today we look at what Rust uses in place of each of these. The short version is that Rust replaces headers with a module tree, replaces most of the preprocessor with attributes and syntax-aware macros, and builds testing into the toolchain.

There are four parts. First, crates, modules and visibility. Second, importing names with `use`, and conditional compilation with `cfg`. Third, macros written with `macro_rules`. And fourth, the three kinds of tests that `cargo test` runs, which is also what you practise in Lab T.

## No headers: crates and modules

Let us start with two words. A crate is one compilation unit: either a library or a binary. Inside a crate, modules form a tree, and that tree gives you two things at once, namespacing and privacy [S005, S001].

You can declare a module inline, by writing the keyword `mod`, a name, and then a block in braces with the contents. Or you can write `mod net` followed by a semicolon, which tells the compiler to load the module's contents from a file called `net.rs`, or from `net/mod.rs` inside a folder. This looks like an include at first glance, but it is not one. There is no textual pasting of one file into another. Each module is compiled exactly once, as part of its crate. So there are no include guards to write, no one-definition-rule violations from two translation units seeing different versions of a header, and no declaration that can quietly drift away from its definition, because there is no separate declaration at all [S003, S004].

The second property of the module tree is privacy. Every item is private by default. A private item is visible in its own module and in that module's children, and nowhere else. A child can even reach a private function of its parent by going up the tree with the path keyword `super`. To open an item up, you write `pub` in front of it, and then the parent module and everything beyond it can see it. There are two narrower forms that are worth learning. `pub(crate)` makes an item visible anywhere in this crate but not to users of the library; you can think of it as internal linkage for a whole library. And `pub(super)` makes an item visible only to the parent module [S005].

Privacy also works at the level of struct fields, and this is where C++ programmers sometimes get surprised. A struct marked `pub` can still have private fields. Each field needs its own `pub` if you want it public. Outside the module, reading a private field is error E0616, and trying to build the struct with a literal, listing its fields, is error E0451, because you cannot name a field you cannot see. Calling a private function from outside is error E0603 [S014]. This is exactly how you protect invariants, the same job that `private` members do in a C++ class. If outsiders cannot construct the struct directly, they must go through your constructor function, and your constructor can check whatever it needs to check.

Two familiar C++ keywords have no counterpart here. There is no `friend`, and there is no `protected`. In Rust, privacy follows the module, not the type. If some code needs access to the inside of a type, you put that code in the same module, or in a child module. And since Rust has no inheritance of data, there is nothing for `protected` to protect [S004]. You will see in the testing part that this module rule is exactly why unit tests can see private functions without any special permission.

Let me describe the first worked example of the lesson in words. It defines a module called `geometry`, and inside it a public module called `shapes`. In `shapes` there is a public struct `Rect` with a public width field and a private height field. It has a public constructor `new`, a public method `area`, and a method `debug_h` that returns the height and is marked `pub(crate)`, so the rest of the program can call it but a library user could not. There is also a helper function in `shapes` marked `pub(super)`, which means only `geometry` may call it, and indeed the `geometry` module has a public function `describe` that calls the helper. From `main`, the program can create a rectangle, print its area, call the crate-visible `debug_h`, and call `describe`. What `main` cannot do is read the height field directly, or call the helper itself.

## Importing names, and conditional compilation

The `use` keyword brings names into scope. Writing `use std::collections::HashMap` brings in one name, HashMap. That is much closer to a C++ using-declaration for one name than to the blunt `using namespace std` [S005]. Glob imports, with a star, do exist, but they are discouraged except for preludes and inside test modules, where pulling in everything from the parent is the normal thing to do. A path starts either at `crate`, meaning the root of this crate, or at `self`, meaning the current module, or at `super`, the parent, or at the name of an external crate [S005].

There is a nice trick for library authors called re-exporting. If you write `pub use` followed by a deep path, the item becomes visible at the place of the `pub use` as well. So a library can keep a deep, well organised internal tree of modules and still present a flat, simple public interface to its users [S005].

Now the preprocessor. In C and C++, `ifdef` blocks cut text out of the file before the compiler even sees it. Rust does conditional compilation with attributes instead [S004, S008]. You put an attribute called `cfg` on an item or a statement. For example, a `cfg` that says target operating system equals windows keeps the next item only on Windows builds, and a `cfg` that says not debug assertions keeps the next item only in optimised builds. There is also a macro, `cfg` with an exclamation mark, that evaluates to true or false. That one does not remove anything: both branches of your if statement still have to compile, which is a useful safety net. One configuration you will meet constantly is `cfg(test)`. Code marked with it exists only when you build with `cargo test`. And Cargo features, which we discuss in the next lesson, set configuration values of the form feature equals some name, from your Cargo manifest.

Here is the important difference from `ifdef`. The code that a `cfg` attribute removes must still parse as Rust, and an attribute applies to a whole item or statement. It cannot cut an expression in half. So the kind of spaghetti where an `ifdef` opens a brace in one branch and closes it somewhere else simply cannot be written.

## Macros that work on syntax, not text

Rust does have macros, and you have been using them since the first day: every call that ends in an exclamation mark, such as `println`, `vec` or `assert_eq`, is a macro call. You can write your own with `macro_rules`. A macro defined this way matches patterns of tokens, and each pattern has typed fragments. A fragment marked `expr` matches an expression, `ident` matches an identifier, `ty` matches a type, and there is a repetition syntax that matches a comma-separated list of expressions. The matching rule then expands into code [S005, S004, S008].

How does this compare with `define`? Four ways, and each one removes a classic preprocessor pitfall.

First, there are no precedence surprises. An expression fragment is substituted as one complete expression, as a unit. Take a macro called `triple` that takes an expression and produces that expression times three. Calling it on two plus three gives fifteen in Rust, because the fragment is one unit. The C macro that does the same textually expands to two plus three times three, which is eleven. You remember the C habit of wrapping every macro parameter in parentheses; in Rust that habit is not needed [S004].

Second, there is no double evaluation, provided you bind the argument once. Inside the macro you write a `let` that stores the expression in a local variable, and then use the variable as many times as you like. The worked example defines a `square` macro that way, and calls it with an argument that increments a counter through a closure. The output shows that the counter was incremented exactly once. The C macro that multiplies its parameter by itself would have called the function twice.

Third, macros are hygienic. A local variable that the macro introduces cannot capture or shadow a variable of the same name at the call site [S004]. In the `square` example, the macro's internal variable is called `v`, and even if the caller has its own `v`, the two never collide.

Fourth, macros are scoped and checked. A macro must be defined or imported before it is used, and after expansion the resulting code is type-checked like any other code.

The worked example has two more macros worth describing. One is `max_of`, which takes one or more expressions. It has two rules. With a single expression it just returns it. With several, it binds the first one, calls itself recursively on the rest, and returns whichever is larger. So `max_of` of three, nine, four and seven yields nine. The other is `make_getter`, which takes an identifier for a function name, an identifier for a field and a type, and generates a whole function that returns that field. That is something no function and no C++ template can do, because it invents a new function name from its input. Only the preprocessor could imitate it, and badly.

Common standard macros you should recognise are the formatting family, `println`, `format` and `write`; `vec` for building vectors; the assertion family; `panic`; the placeholders `todo` and `unimplemented`; `matches`, which tests a value against a pattern; and `dbg`, which prints an expression and its value to standard error. There is also a second, more powerful kind of macro, the procedural macro. The `derive` attribute you have used is one. Procedural macros are Rust programs that run at compile time, and they need a separate crate type, so this course only uses the standard derives [S005].

A word of advice to finish this part. Prefer a function or a generic whenever one will do. Macros are for what functions cannot do, such as taking a variable number of arguments or generating new items.

## Testing is built in

There is nothing to install for testing. The command `cargo test` builds and runs three kinds of tests [S005, S003].

The first kind is unit tests. By convention they live in the same file as the code they test, in a child module called `tests` that is marked with `cfg(test)`. Inside that module you write `use super::*` to bring everything from the parent into scope, and each test is a function with the `test` attribute. Here is the key point: because the tests module is a child of the module under test, it can see private items. That is the module rule from the first part, and it is why Rust does not need `friend` for tests. And because of the `cfg(test)` attribute, none of this code is compiled into normal builds.

The second kind is integration tests. Each file in a folder called `tests`, next to `src`, is compiled as a separate crate. That crate links to your library like any outside user would, so it can only see the public API. That is exactly what you want from an integration test: it tests what your users can actually do.

The third kind is documentation tests. Code examples inside doc comments, the comments that start with three slashes, are compiled and run as tests. Like integration tests, they use only the public API. The lovely consequence is that the examples in your documentation cannot go stale, because a broken example is a failing test. Edition 2024 also made doc tests much faster, by compiling them together into one binary where possible [S011].

Inside a test you use the assertion macros. `assert` checks a condition. `assert_eq` and `assert_ne` compare two values, and when `assert_eq` fails it prints both values, which is usually all you need to find the bug. A failed assertion panics, and a panic fails the test. If you want to test that something does panic, you add the attribute `should_panic`, optionally with an expected message. With an expected message such as "odd", the test passes only if the function panics and the panic message contains that text. A test can also return a Result whose error type you choose, and then use the question mark operator inside it; returning an error fails the test. Tests run in parallel threads by default, and you can run a subset by giving `cargo test` a part of a test name as a filter.

One practical rule for this course. The Run button builds a single file with plain `rustc`, and that build does not run functions marked as tests. So in the Run button exercises we put our assertions directly in `main`. The second worked example does exactly that: a function `halve` returns Some of half the number for even inputs and None for odd ones, and `main` asserts that halving eight gives Some four, halving three gives None, and halving zero gives Some. If all assertions pass, it prints "all checks passed". In a real Cargo project those same lines would be test functions in a tests module.

## Lab T: a real test suite

Lab T is where you see all three kinds of tests running together. You create a new library with Cargo. In it you write a public `add` function with a doc comment that contains an example calling it and asserting the result, and a private `halve` function that panics with the message "odd" on odd input. Then you add a tests module with three tests: one that calls the private `halve` directly, one marked `should_panic` with the expected message "odd", and one that returns a Result. Finally you add one integration test file in the tests folder that calls `add`.

When you run `cargo test`, read the output carefully. Check question four asks you to explain what the sections of the output are and what each kind of test can see, why the should-panic test passes, and why the build may warn about `halve`; work those out from your own run.

## Misconceptions to drop

Let me close with the misconceptions the lesson lists. First, `mod foo` with a semicolon is not an include of a header. It adds the file to the module tree exactly once, and there is no textual inclusion [S005]. Second, marking a struct `pub` does not make its fields public; each field needs its own `pub`, otherwise you get E0616 when reading and E0451 when constructing [S005, S014]. Third, Rust has no `friend` for tests, and does not need one, since unit tests live in a child module that can see private items [S005]. Fourth, Rust macros are not as dangerous as `define`: their fragments are parsed as syntax, they are hygienic, and their expansion is type-checked [S004]. And fifth, integration tests cannot test private functions, because each file in the tests folder is a separate crate that sees only public items [S005].

## Recap

A crate is one compilation unit, and its module tree replaces headers: each module is compiled once, items are private by default, and `pub`, `pub(crate)` and `pub(super)` open them up step by step, with private items giving E0603 and private fields giving E0616 and E0451. The `use` keyword imports single names, `pub use` re-exports them, and `cfg` attributes replace `ifdef` with code that must still parse. Macros written with `macro_rules` match typed fragments, are hygienic, avoid precedence surprises, and evaluate an argument once if you bind it once. Finally, `cargo test` runs unit tests that can see private items, integration tests that see only the public API, and doc tests that keep your examples honest, with `should_panic` and Result-returning tests for the cases in between.
