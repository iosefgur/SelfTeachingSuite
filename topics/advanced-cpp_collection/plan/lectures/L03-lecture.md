---
id: L03
title: "Variadic templates, folds, CTAD and compile-time computation"
minutes: 18
sources: [S008, S017, S021, S022, S023]
---
## Two new kinds of power

Welcome to lecture three. The previous course covered templates with a fixed number of parameters and gave you a first look at `constexpr`. Today we add two kinds of power. The first is templates that accept any number of arguments and reduce them with a single expression. The second is code that runs inside the compiler.

If you come from C, both ideas replace things you know. Variadic templates replace the `va_list` and `printf` style of functions, which have no type checking at all, with code the compiler checks for every argument. And `constexpr` and `consteval` replace many macro tricks and hand-written lookup tables.

There are five parts: parameter packs and fold expressions; other places where a pack can be expanded; class template argument deduction, usually called CTAD; the three keywords `constexpr`, `consteval` and `constinit`; and finally `if constexpr` with compile-time tables.

## Parameter packs and fold expressions

A template parameter pack, written `class... Args`, accepts zero or more template arguments. A function parameter pack, written `Args... args`, holds the matching function arguments. The operator `sizeof...` applied to the pack gives the number of elements [S008]. You never index a pack like an array. Instead you expand it, by writing a pattern followed by three dots, and the compiler repeats the pattern once for each element [S008].

Before C++17, the usual way to process a pack was head-and-tail recursion. You peel off the first argument, handle it, and call yourself recursively on the rest, and you also write a base case for the empty pack, or test whether the remaining pack is non-empty [S017]. Stroustrup lists the weaknesses of that style: the recursion is tricky to get right, type checking is ad hoc, and it costs compile time [S017].

Let us picture that old style once, so you recognise it in legacy code. Suppose you want a function `all` that returns `true` only if every argument is true. In the recursive style you write two functions. The base case takes no arguments and returns `true`. The general case takes a head and a tail pack, and returns the head combined with logical and with a recursive call on the tail. Every call with four arguments instantiates a chain of functions, one with four parameters, one with three, one with two, one with one, and the base case. Rainer Grimm uses exactly this comparison to motivate folds: the recursive version and a one-line fold give the same answer, and calling `all` with three trues and a false gives `false` either way [S021]. The fold version is simply the logical and of all the arguments, written with three dots, and nothing else.

C++17 added fold expressions, which reduce a whole pack with one binary operator and no recursion [S008][S021]. There are four forms, made by two choices [S021]. The first choice: with or without an initial value. A fold without one is called a unary fold, a fold with one is a binary fold. The second choice: left or right, which depends on which side of the pack the three dots stand.

Let me say it in words for a pack of three arguments a, b and c, folded with an operator. A unary right fold nests to the right: a, combined with the result of b combined with c. A unary left fold nests to the left: a combined with b first, and that result combined with c. A binary fold does the same, but includes the initial value at the far end: on the right for a right fold, on the left for a left fold.

Does direction matter? Only for operators that are not associative, such as minus or division [S021][S017]. For plus, both directions give the same number.

What about an empty pack? A unary fold over an empty pack is allowed for only three operators. Logical and gives `true`, logical or gives `false`, and the comma operator gives a void expression [S008]. For plus and every other operator you must write a binary fold with an initial value, such as zero plus the pack [S008][S021]. And a fold need not be arithmetic at all. Folding the stream insertion operator over `std::cout` and a pack prints every argument in turn [S017].

The lesson's first example shows three folds. A function `print_all` uses a comma fold, which runs left to right, to print each argument with a separator. The separator variable starts as an empty string and becomes a comma after the first element, so no special case is needed for the first item. A `sum` function is a binary left fold starting at zero, so calling it with no arguments returns zero rather than failing to compile. And `all_positive` is a unary fold over logical and, so with no arguments it returns `true`.

## Pack expansion beyond folds

The pattern in front of the three dots can be any expression or type that mentions the pack, and the expansion is allowed in many places [S008]. In function call arguments, you can write a call that forwards every argument with its own value category; that is the forwarding idiom from lecture one, now for many arguments [S017][S008]. In initialisers, you can build a vector of strings with one element per argument, by converting each argument to a string inside the braces [S008]. In base-class lists, a struct can inherit from every type in a pack [S008]. And a lambda can capture the whole pack [S008].

The comma fold, which calls a function once per argument, left to right, can also compute facts about types. The lesson's second example counts how many arguments are of type `int` by folding plus over a series of zero-or-one values, each saying whether one argument's type is the same as `int`. Called with an integer, a double, another integer and a character, it reports two, and it can even be checked with a `static_assert` because it is `constexpr`.

The same example has two more small functions worth hearing in words. One returns `sizeof...` of its type pack, so with four arguments it reports four. The other converts every argument to a string and returns them in a vector, by placing the expansion inside the braces of the return statement; called with one, twenty-two and three hundred thirty-three it yields three strings. Notice that none of these functions contains a loop or a recursion. The repetition is done by the compiler, once per element of the pack, and each repetition is type-checked separately. That is the real advantage over `va_list`: a wrong argument type is a compile error, not a crash at run time.

Stroustrup points out one trap [S017]. A variadic `sum` that accepts mixed argument types converts silently. Depending on where the conversion happens, adding a character, the double two point four and an integer can truncate two point four to two. So constrain or at least document which types you accept.

## Class template argument deduction

Since C++17 you can write `std::pair p{1, 2.5}` without template arguments, and the compiler deduces a pair of `int` and `double` [S008]. This is class template argument deduction. It works by building implicit deduction guides from the class's constructors, plus a copy-deduction candidate that deduces `X<T>` from an argument that already has type `X<T>` [S008]. You can also add user deduction guides, written like a function declaration with a trailing return type. For example, a guide can say that a `Box` constructed from a `const char` pointer should be a `Box` of `std::string` [S008]. C++20 extends CTAD to aggregates, meaning simple structs without constructors, and to alias templates [S008].

Deduction can surprise you, and the lesson lists three cases [S008]. First, a vector initialised with braces around one and two is a vector of `int` with two elements, because the initializer-list constructor wins for braces. The same with parentheses gives one element whose value is two. Second, a vector initialised in braces from another vector of `int` is not a vector of vectors; the copy-deduction candidate is preferred, so you get a plain copy. Third, without a deduction guide, a `Box` initialised from a string literal deduces `Box` of `const char` pointer, because the array decays to a pointer, which is rarely what you want for a value type.

The lesson's third example checks all of this with `static_assert`: an aggregate `Named` deduces its type from its initialiser, the guide turns a literal into a string box, and the three vectors have sizes two, one and two. Remove the guide, and the assertion about the box fails [S008].

## constexpr, consteval and constinit

A `constexpr` function may run at compile time. Compile-time evaluation is guaranteed only when its result is needed in a constant-evaluated context: initialising a `constexpr` variable, a template argument, an array bound, or a `static_assert` [S008][S022]. With a run-time argument, the very same function simply runs at run time [S022]. So the popular summary "constexpr means compile time" is a misconception. It only permits compile time [S008][S022].

A `consteval` function is an immediate function. Every call must produce a constant expression, or the program does not compile [S008][S022]. Its parameters are not themselves constant expressions, so calling it with a run-time value is an error [S022]. Use it for things that must never cost run time, such as lookup tables or compile-time checked format strings. Wrapping a `constexpr` call inside a `consteval` function forces the compile-time answer [S022].

`constinit` applies to a variable with static or thread storage duration. It guarantees that the variable is initialised at compile time, so there is no dynamic initialisation and no static-initialisation-order problem, but the variable stays mutable [S008]. Compare the two: a `constexpr` variable is constant-initialised and also const; a `constinit` variable is constant-initialised only.

One more subtlety: `std::is_constant_evaluated` returns `true` only in a context that requires a constant expression. If the optimiser happens to fold a call at compile time on its own, the function still sees `false`. So it cannot prove that something ran at compile time [S022].

The learncpp article behind this part makes a related point [S022]. Because a function can ask whether it is being constant-evaluated, it is possible to write one function that gives a different answer at compile time than at run time. That is technically allowed, but it is a design smell: a reader expects a `constexpr` function to compute the same thing wherever it runs. Use the query to pick a different algorithm, not a different result.

How do you choose between the three keywords in practice? Ask what you want to guarantee. If a function is useful both with constants and with run-time data, make it `constexpr`, and when you need the compile-time result, store it in a `constexpr` variable or use it in a `static_assert`. If running the function at run time would be a mistake, for example because it builds a large table that must be baked into the program, make it `consteval`, and the compiler will refuse any run-time call. And if you have a global variable that must be ready before any code runs, but that the program will change later, mark it `constinit`.

The lesson's fourth example puts these together. A `consteval` function fills a `std::array` of ten factorials, and a `constexpr` variable stores the result; a `static_assert` checks that the fifth factorial is one hundred and twenty. A `constexpr` function `square` is checked at compile time with a `static_assert` and also called at run time with a value computed in a loop. And a `constinit` counter is initialised at compile time to nine and then incremented at run time to ten, which is allowed because `constinit` is not const [S008][S022].

## if constexpr, compile-time tables and static_assert

`if constexpr` evaluates its condition at compile time. Inside a template, the discarded branch is not instantiated, so it may contain code that would be invalid for the current type [S008]. Outside a template, both branches are still fully checked. `if constexpr` is not a preprocessor `#if` [S008]. With it, one function template can replace a whole overload set, and like a test on the size of the remaining pack, it can end a recursion without a separate base case [S017].

The lesson's fifth example is a `describe` function template with a chain of compile-time branches: one for `bool`, one for integers that says whether the value is even or odd, one for floating-point numbers that rounds the value, one for anything convertible to a string view that reports the length, and a fallback for everything else. The integer branch uses the remainder operator, which would not compile for a string. Inside the template that is fine, because for a string the integer branch is discarded [S008]. In an ordinary function, though, an `if constexpr (false)` block that calls a member on an `int` still fails to compile.

C++20 also widened what constant evaluation may do: virtual calls, try blocks as long as nothing is actually thrown, and transient dynamic allocation [S008][S023]. Transient means `new` and `delete` are allowed if every allocation is freed before the evaluation ends. A leak then becomes a compile error, and a mismatched `delete` versus array `delete` is rejected too [S023]. Heap memory cannot survive into the running program, so a result must be copied into something like a `std::array` [S023]. Support for `constexpr` vector and string varies between libraries and compilers, so this course builds its compile-time tables with `std::array` [S008][S023].

The C++ Stories article on this feature shows the pattern well [S023]. In C++17 style you might compute a sum at compile time from a fixed-size array whose size is a template parameter. In C++20 style, a `constexpr` function may allocate an array with `new`, fill it, perhaps with standard algorithms such as `iota` and `accumulate`, which are usable at compile time, and delete it before returning the final number. The article even builds a tiny vector-like buffer class that only ever lives during constant evaluation [S023]. The rule to remember is the shape of the result: a number, or a fixed-size array copied out at the end. You cannot keep a `std::vector` itself as a `constexpr` variable [S023].

Finally, `static_assert` is a free compile-time unit test. If a `constexpr` or `consteval` function computes a wrong value, the build fails. Pair one with every compile-time table you write.

## Common misconceptions

"constexpr means compile time": no, it only permits it; use `consteval` or a `constexpr` variable to force it [S008][S022]. "if constexpr skips checking, like `#if`": only inside templates [S008]. "A unary plus fold works for zero arguments": only and, or, and comma have an empty-pack value [S008][S021]. "Left and right folds always agree": only for associative operators [S021][S017]. "Braces around a vector give a vector of vectors": the copy-deduction candidate makes a copy [S008]. And "constinit makes a variable constant": it guarantees compile-time initialisation, not immutability [S008].

## Recap

A parameter pack is expanded with a pattern followed by three dots, `sizeof...` counts it, and expansions work in calls, initialisers, base lists and captures [S008]. Folds come in four forms, unary or binary and left or right, and only and, or and comma accept an empty pack [S008][S021]. CTAD deduces from constructors, the copy candidate and your own guides, and C++20 adds aggregates [S008]. `constexpr` may run at compile time, `consteval` must, and `constinit` is initialised at compile time but stays mutable [S008][S022]. `if constexpr` discards branches only in templates, and compile-time tables go into a `std::array` and are tested with `static_assert` [S008][S023].
