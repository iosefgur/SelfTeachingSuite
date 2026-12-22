---
id: L09
title: "Templates & concepts"
minutes: 18
sources: [S001, S010, S013, S022, S023]
---
## Where we are

Welcome to the lecture on templates and concepts. Every C programmer has needed "generic" code at some point: a maximum that works for integers and for doubles, a stack that can hold anything, a sort that works for any element type. C gives you two tools for that, macros and `void` pointers, and both have sharp edges. Today we see what C++ offers instead.

There are five parts. First, function templates as the replacement for function-like macros. Second, how the compiler deduces template arguments and when it generates code. Third, class templates, and why their definitions live in headers. Fourth, a subtle point about specializations versus overloads. And fifth, concepts, which let you state what a template requires of its types.

## From the MAX macro to a max template

Start with the C habit. There are two ways to get generic code in C. One is a function-like macro, such as the classic `MAX` macro that expands to "a greater than b, question mark, a, colon, b", with parentheses everywhere. The other is a `void` pointer interface, like `qsort`. The macro is pure text substitution. An argument with a side effect, such as `i` plus plus, can be evaluated twice, and the macro neither knows nor checks the types it is given [S022]. The `void` pointer route throws type information away, so the compiler can no longer check that the comparator matches the element type [S010].

Now the C++ way. A function template is a blueprint. You write the word `template`, then in angle brackets `typename T`, and then an ordinary-looking function, say `max_of`, which takes two `T`s and returns the larger one. The compiler generates, or instantiates, a real function for each type you actually use. So arguments are evaluated exactly once, and the body is type-checked like ordinary code [S022]. Templates are not macros: they respect scope, they are type-checked, and with concepts, which we meet at the end, their interface can be checked too [S010][S022]. The Core Guidelines also tell you plainly not to use macros for functions at all [S001].

The first worked example makes the difference visible. It defines the `MAX` macro and the `max_of` template side by side. With `i` equal to one, it computes `MAX` of `i` plus plus and zero. The macro expands into a conditional that mentions `i` plus plus twice: once in the test and once in the chosen branch. The test sees one, which is greater than zero, so `i` becomes two; then the chosen branch runs `i` plus plus again, which yields two and leaves `i` at three. The program prints "macro: result=2 i=3". With `j` equal to one, calling the template `max_of` with `j` plus plus and zero evaluates the argument once: the result is one and `j` is two. The program prints "template: result=1 j=2". By the way, the conditional operator sequences its operands, so the macro line is well defined here. It is not undefined, merely surprising.

One more detail about the spelling. In a template parameter list you may write `class T` instead of `typename T`. The word `class` here does not mean that `T` must be a class type. Any type works, `int` included. The two spellings mean exactly the same thing, and `typename` is the preferred one [S022]. By convention a bare `T` means "any reasonable type"; when there are real requirements, use a more descriptive name [S022].

## Deduction and instantiation

In C you would either write `max_int`, `max_double` and so on by hand, or cast everything through `void` pointers. Each copy is code you have to maintain.

In C++, for a call like `max_of` of seven and three, the compiler performs template argument deduction. It looks at the argument types, infers that `T` is `int`, and instantiates `max_of` for `int` [S023]. You can also give some arguments explicitly and let the compiler deduce the rest. Take a template with two parameters, `R` and `A`, and a function `reinterpret` that takes an `A` and returns an `R`. When you call `reinterpret` with `float` in angle brackets and a `long` variable `n` as the argument, you fix `R` as `float` explicitly, and `A` is deduced from `n` [S023]. Why must `R` be given explicitly? Because it appears only in the return type, and a parameter that appears only in the return type cannot be deduced from the arguments. That is also why it is listed first, so you can give it and leave the rest to deduction.

Here is a sentence from cppreference that is worth remembering word for word: "A function template by itself is not a type, or a function." [S023]. A template on its own generates no code. Code exists only after instantiation, and there is one instantiation per distinct set of template arguments. So calling a template `square` with three, and later with eight, reuses the same `int` version. Adding a call with two point five creates a second function, the `double` version [S023]. That tells you something about the common claim that "templates bloat code". It is not automatic. You pay per distinct type, and a feature called `extern template` lets you control where an instantiation is emitted [S023].

Note one more thing: deduction does not perform conversions. A call to a two-parameter template with a `long` argument and a `float` argument fails, because `T` would have to be both types at once. If that is what you mean, you can name the type explicitly in angle brackets, and the other argument is then converted normally.

## Class templates

The C habit for a generic container is usually a struct with a `void` pointer pointer for the items and a count, plus casts at every use. Or a macro that stamps out `stack_int`, `stack_str` and so on.

The C++ way is a class template: a `Stack` of `T` that keeps its items in a vector of `T`. That gives you one type-safe container per element type, such as a `Stack` of `int` and a `Stack` of `std::string` [S023]. Two rules about class templates surprise C programmers.

The first rule: members are instantiated lazily. A member function of a class template is only instantiated when it is used. So a member that would not compile for some `T` is harmless, as long as nobody calls it for that `T` [S023].

The second worked example shows exactly that. The `Stack` template has `push`, `pop`, `empty`, `size`, and a member called `largest` that walks through the items and keeps the biggest, using the less-than operator. A `Stack` of `int` is filled with one, two and three; `largest` prints three, and popping everything prints three, two, one. A `Stack` of strings gets "hello" and "world" and pops them as "world hello". Then comes the interesting part. There is a struct `Point` with two integers and no less-than operator. A `Stack` of `Point` is created, two points are pushed, and the size prints as two. That compiles and runs fine, because `largest` is never called for `Point`, so it is never instantiated. A commented-out line shows that calling `largest` on the point stack would not compile.

The second rule: definitions must be visible where the template is used. To instantiate `push` for `Stack` of `int`, the compiler needs the body of `push`, not only its declaration. That is why template definitions normally live in headers. The C habit of putting the declaration in the dot-h file and the definition in the dot-cpp file produces "undefined reference" errors at link time [S023]. The one definition rule explicitly allows identical template definitions to appear in several translation units, which is what makes headers work here [S013]. There is an escape hatch: explicit instantiation. You instantiate the template for specific types in one source file, and declare it `extern template` in the header. That only works for a fixed set of types, and we come back to it in lesson thirteen [S023].

One convenience from C++17: the compiler can deduce class template arguments from the constructor arguments. Writing a `std::pair` called `p` initialised with one and two point zero gives you a pair of `int` and `double` without spelling out the types [S023].

## Specializations are not overloads

In C, special-casing a type means writing another function with another name, and there is never any doubt which one runs. C++ has two different tools that look similar, and they behave differently.

You can overload a function template with another template or with an ordinary function. Or you can write an explicit specialization: a replacement body for one specific set of arguments of an existing template. It is written `template` followed by empty angle brackets. The key fact is this: only primary templates, and non-templates, take part in overload resolution. Explicit specializations do not [S023]. The compiler first picks the best primary template, and among templates the most specialized wins; for a pointer argument, a template taking `T` pointer beats a template taking plain `T`. Only then does the compiler check whether the chosen template has a specialization for the deduced arguments [S023].

Here is the classic surprise from cppreference [S023]. There are three declarations, in this order. Number one is a primary template `f` taking a `T`, which prints "f of T". Number two is an explicit specialization for `int` pointer, which prints "f int pointer specialization". Because it comes right after number one, it is a specialization of number one. Number three is another primary template, `f` taking `T` pointer, which prints "f of T pointer". Now `main` calls `f` with the address of an `int`. Overload resolution compares the two primaries: number one with `T` as `int` pointer, and number three with `T` as `int`. Number three is more specialized, so it wins. The program prints "f of T pointer". The `int` pointer specialization belonged to number one, which lost, so it is never even considered.

The practical advice: if you want a different function for `int` pointer, write a plain overload, an ordinary function taking `int` pointer, instead of a specialization.

## Concepts

`qsort` accepts any `void` pointer and trusts you. If your comparator is wrong, you find out at run time, if at all. Before C++20, the requirements a template placed on `T` were implicit as well; they were written only in documentation [S022].

A concept is a named compile-time predicate on template arguments, and it becomes part of the template's interface [S010]. Standard concepts live in the header `concepts`: for example `std::integral`, `std::same_as`, `std::convertible_to` and `std::totally_ordered` [S010]. So the type-safe successor of `qsort` is a template that takes a span of `T`, where `T` must satisfy `std::totally_ordered`. The element type is kept, the comparison is checked, and the compiler can inline it [S010].

You can write your own concepts with a requires-expression, which checks that certain expressions are valid and what they return [S010]. The lesson's example defines a concept `Hashable`. It requires that, for a value `a` of type `T`, calling `std::hash` of `T` on `a` is valid and returns something convertible to `size_t`.

There are four equivalent ways to apply a concept [S010]. You can put the concept name in place of `typename` in the template header. You can write a `requires` clause after the template header. You can write a trailing `requires` clause after the function's parameter list. Or you can write the concept name followed by `auto` as the parameter type. One syntax detail catches people out: in a `requires` clause, anything that is not a primary expression must be parenthesised. A function call like `is_wide` of `T` must be wrapped in parentheses, otherwise it is an error [S010].

What do you gain? First, errors are reported at the call site, as "constraint not satisfied", instead of deep inside the template body. Second, when several overloads match, the more constrained one wins [S010]. And it costs nothing at run time: concepts are compile-time only, with no runtime checks and no change to the generated code [S010]. The Core Guidelines, quoted by cppreference, prefer concepts that express meaning, such as Number or Range, over pure syntax like "has a plus" [S010].

The third worked example ties it together. A template `sort_span` requires `std::totally_ordered` and sorts a span with `std::sort`. It sorts a vector holding three, one and two into "1 2 3", and a vector of "cherry", "apple" and "banana" into alphabetical order. Note one detail: deduction does not convert a vector into a span of `T`, so the call wraps the vector explicitly, letting class template argument deduction build the span [S023]. Then a custom concept `Shape` requires that `t.area()` is valid and convertible to `double`. A struct `Rect` with width two and height three satisfies it, and `print_area` prints "area: 6". A commented-out call with the number forty-two would be rejected at the call site, because `int` does not satisfy `Shape`.

## How the pieces fit

Before the misconceptions, let me connect the five parts. A macro is text; a template is a blueprint that the compiler checks and turns into real functions [S022]. Deduction decides which functions to generate, one per distinct set of arguments [S023]. Class templates apply the same idea to types, with the practical consequences that unused members are never instantiated and that definitions belong in headers [S023][S013]. Overload resolution picks among primary templates and only then looks at specializations [S023]. And concepts finally write the requirements down, so that a mismatch is reported where you made the call, at no runtime cost [S010].

## Common misconceptions

The lesson lists these misconceptions. "Templates are just macros." No: they are type-checked, scoped, evaluate arguments once, and with concepts have checked interfaces [S010][S022]. "`class T` means `T` must be a class." Any type is allowed [S022]. "Declare in the header, define in the source file, like a normal function." The definition must be visible where the template is instantiated [S023]. "Every member must compile for every `T`." Only members that are used are instantiated [S023]. "An explicit specialization is an overload." It is not considered in overload resolution [S023]. "Concepts add runtime checks." They are compile-time only [S010]. And "templates bloat code automatically." You get one instantiation per distinct argument set [S023].

## Recap

A function template is a type-checked blueprint; unlike a macro, it evaluates each argument once and respects scope [S022][S010]. The compiler deduces template arguments from the call, you may give some explicitly, and each distinct set of arguments yields exactly one instantiation [S023]. Members of a class template are instantiated only when used, and template definitions must be visible where they are used, which is why they live in headers [S023][S013]. Overload resolution chooses among primary templates, and explicit specializations are looked at only afterwards, so prefer a plain overload for special cases [S023]. Concepts state requirements at compile time, give errors at the call site and rank overloads by how constrained they are [S010].
