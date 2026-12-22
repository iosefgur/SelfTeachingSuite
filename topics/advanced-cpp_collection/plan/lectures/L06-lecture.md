---
id: L06
title: "Type erasure and static polymorphism"
minutes: 18
sources: [S003, S005, S006, S011, S014]
---
## Many ways to treat different types alike

Welcome to lecture six. In the previous course you met virtual functions, lambdas, and the basics of `std::optional` and `std::variant`. Virtual functions are one way to treat different types uniformly, but only one. Today we compare four others: the standard type-erased wrappers `std::function` and `std::any`; hand-written type erasure; the curiously recurring template pattern, usually called CRTP; and `std::variant` together with `std::visit`.

Each tool answers three questions differently, so keep them in mind for the whole lecture. Which types are allowed? Which operations are allowed? And who pays at run time, and how much? By the end you should be able to hear a design problem and say: this is an open set of types with a fixed interface, or a closed set of types with open operations, and pick the tool accordingly.

## std::function: one signature, any callable

`std::function` is parameterised by a call signature, such as "takes an `int`, returns an `int`". It is a type-erased, copyable wrapper that can hold any callable with a compatible signature: a free function, a lambda with or without captures, or a function object [S011].

The lesson's first example puts four very different things into one vector of such functions: a lambda that squares, a free function that doubles, a function object that adds seven, and a lambda that captured a local `offset` of one hundred by value. Calling each with five prints twenty-five, ten, twelve and one hundred five. One loop, four unrelated kinds of callable.

The price is hidden. Every call goes through an indirection. Copying the wrapper copies the stored callable. And the wrapper may allocate memory to store a large callable. Implementations are allowed to keep small callables in an internal buffer, the small-buffer optimisation, but the standard does not guarantee it [S011]. A default-constructed `std::function` is empty; converting it to `bool` gives `false`, and calling it throws `std::bad_function_call`. The same example demonstrates exactly that and catches the exception [S011].

Because the wrapper must be copyable, it cannot hold a move-only callable, such as a lambda that owns a `std::unique_ptr`, or a `std::packaged_task` [S011]. This is exactly why a thread pool that hands out futures needs its own move-only task wrapper, which we will build in lecture eleven [S003]. C++23 adds `std::move_only_function` for this case; in this course it is a preview only [S011].

Two practical pitfalls. A lambda that captures locals by reference and is stored in a `std::function` can outlive those locals [S011]. That is why the example captured `offset` by value. And "std::function is free" is a misconception: it is a convenience with a run-time cost [S011].

## std::any: an open box with no interface

`std::any` holds one value of any copy-constructible type [S011]. To get it out, you need `std::any_cast` with the exact stored type. The value form throws `std::bad_any_cast` on a mismatch; the pointer form, where you pass the address of the box, returns a null pointer instead [S011]. There is no conversion at all. An `int` inside is not a `double`. And assigning a string literal stores a `const char` pointer, not a `std::string`.

The lesson's second example walks through those rules. It stores forty-two and casts it back as an `int`. It then stores a real `std::string`, written explicitly, because a bare literal would have stored a pointer, and reads it through the pointer form; asking the same box for an `int` through the pointer form gives null. Then it stores seven and asks for a `double`, which throws `bad_any_cast`, because an `int` is not a `double`. Finally it resets the box and reports that it no longer has a value.

`any` gives you an open set of types but no common interface. The code that reads the box must already know what to ask for, and every access is a run-time check [S011]. Reaching for `any` as a general-purpose object type, instead of designing types, is a listed misconception [S011]. Its legitimate uses are narrow, such as passing opaque user data through a library layer that does not care what it is.

## Hand-written type erasure: the triad

Suppose you want an open set of types, but with an interface you choose, for example "anything that can print itself". Then you write your own wrapper. The common structure has three parts, sometimes called the triad [S005][S011].

Part one is a private abstract class, conventionally called `Concept`, which declares the operations you need, plus a `clone` operation for copying. Part two is a private class template, `Model` of `T`, which derives from `Concept`, stores a `T` by value, and forwards each operation to it. Part three is the public wrapper, which holds a `std::unique_ptr` to a `Concept`. Its copy constructor calls `clone`, so copies are deep, and the wrapper behaves like an `int`, not like a pointer.

The stored types need no common base class, and they need not know the wrapper exists. They only need the operations. `std::function` is this very idea, with the interface fixed to "callable with these arguments" [S011]. Galindo's design-patterns collection places this technique between intrusive inheritance and the closed `std::variant`, and uses it for things like serialization and task queues [S005].

The lesson's third example is called `AnyPrintable`. Three unrelated structs, a point, a label and a count, each have a `print` member function and nothing else in common. A vector of `AnyPrintable` holds one of each. The program copies the whole vector, clears the original, and prints the copy: all three still print correctly, because each copy went through `clone` and owns its own value. Two details are worth saying out loud. The converting constructor carries a `requires` clause that excludes `AnyPrintable` itself, for the same reason as the greedy forwarding constructor in lecture one: otherwise copying a non-const wrapper could wrap it inside a second wrapper. And the copy assignment builds the clone first and only then replaces the pointer, so if `clone` throws, the object is untouched, which is the strong guarantee from lecture two.

## Comparing the tools

Let us compare the four tools along our three questions, in words [S011].

Virtual functions with inheritance give an open set of types, because anyone can add a new derived class, but a closed set of operations, namely the virtual functions in the base. The cost is an indirect call and, usually, objects on the heap.

`std::variant` with `visit` is the mirror image: a closed set of types, listed in the variant's type, but an open set of operations, because you can write a new visitor any time. The value is stored in place, without allocation.

`std::any` gives an open set of types but no operations at all; you cast to the exact type, with a run-time check, and it may allocate.

`std::function` and hand-written erasure give an open set of types with the one interface you chose, at the cost of an indirection and possibly an allocation.

Galindo's collection recommends exactly this teaching approach, solving one problem with inheritance, CRTP, variant and type erasure side by side, so the trade-offs become visible [S005].

## CRTP: static polymorphism and mixins

In the curiously recurring template pattern, a class derives from a base template instantiated with itself. For example, a class `Version` derives from `Comparable` of `Version` [S014]. The name was coined by Jim Coplien in 1995 [S014]. Inside the base, a `static_cast` of `*this` to a reference to the derived class reaches the derived class's members. The call is resolved at compile time, so there is no vtable, and the compiler can inline it [S014].

There are two main uses [S014]. The first is static dispatch: a base algorithm calls a step function on the derived object, and each derived class supplies its own step. The lesson shows a minimal program: a `Report` base template has a `print` function that prints the derived class's title in brackets and then its body, and a `Daily` class supplies the title "daily" and a body line. Calling `print` on a `Daily` object is resolved entirely at compile time. The second use is mixins: reusable behaviour bolted onto any class, such as an instance counter, or the operators equal, not-equal and greater-than, all derived from a single less-than.

The lesson's fourth example combines both mixins. `Counted` of some type keeps a static count of live instances, incremented in its constructors and decremented in its destructor. `Comparable` defines equality as "neither is less than the other", not-equal as the negation, and greater-than by swapping the operands of less-than. `Version` uses both mixins and writes only its own less-than, comparing major and then minor numbers. A separate class, `Session`, uses only the counter. Inside a block, with two versions outside and three sessions plus a copied version inside, it reports three versions and three sessions, and all three comparisons are true. After the block, two versions and zero sessions. Each derived class gets its own counter, because `Counted` of `Version` and `Counted` of `Session` are different classes [S014].

CRTP does not give run-time polymorphism. `Comparable` of `Version` and `Comparable` of `Date` are unrelated types, so you cannot put both into one container through the base [S014].

There is a classic bug: passing the wrong derived type after a copy-paste, for example declaring `Date` as deriving from `Comparable` of `Version`. The guard is to make the base's constructor private and declare `friend Derived`, so that only the named derived class can construct the base [S014]. The `Counted` mixin in the example does exactly that, so a `Session` that mistakenly derived from `Counted` of `Version` would not compile. One more subtlety: while the base is being instantiated, the derived class is still incomplete, so the base may use derived members only inside function bodies, not in its own member declarations [S014].

C++23 adds "deducing this", explicit object parameters, which remove the template base in many CRTP uses; Galindo's collection presents it as the cleaner successor [S005]. In this C++20 course, CRTP is the answer, and deducing this is only a preview.

## std::variant and std::visit: closed types, open operations

`std::variant` over a list of types is a type-safe tagged union over that closed list, stored in place with no allocation [S011]. If you come from C, think of a struct holding a tag and a union, except that the compiler keeps the tag and the union in sync for you. You can query it with `holds_alternative`, or with `get_if`, which returns a null pointer on mismatch. Or you can dispatch with `std::visit`, which calls your callable with whichever alternative is active [S011]. If an assignment or an `emplace` throws half way, the variant can end up holding nothing at all, and then `valueless_by_exception` returns true [S011].

`std::visit` checks at compile time that your callable accepts every alternative, and all branches must return the same type [S011]. There are two common ways to write the visitor [S011]. The first is the `overloaded` helper: a tiny struct template that inherits from a pack of lambdas and pulls all their call operators into one overload set. That is the pack expansion in a base-class list from lecture three, and in C++20 aggregate CTAD deduces its template arguments. The second way is a single generic lambda that takes `const auto&` and branches with `if constexpr` on the deduced type.

The lesson's fifth example uses both. Shapes are a variant of circle, rectangle and triangle. An `overloaded` visitor computes the area with one lambda per shape, and a generic lambda with `if constexpr` returns the shape's name. For a circle of radius one, a two by three rectangle and a triangle of base four and height five, it prints circle three point one four, rect six, triangle ten, and a total of nineteen point one four. Delete the triangle's lambda from the area visitor, and the program no longer compiles: `visit` cannot skip an alternative [S011].

Visiting two variants at once calls the visitor with both active alternatives. That is multiple dispatch, handy for collision tables [S011]. The second part of the example has asteroids and ships. Visiting every pair prints "rocks bounce" for two asteroids, "ship damaged" for an asteroid and a ship in either order, and "ships dock" for two ships.

Two final facts. A variant cannot contain itself directly; a recursive type such as an expression tree needs indirection, for example a `std::unique_ptr` or a vector of nodes [S011]. And note the mirror image with virtual functions once more: adding a new alternative forces you to update every visitor, and the compiler tells you where; adding a new operation is just a new visitor [S011]. Galindo uses variant to replace the classic Visitor pattern, while the Packt design-patterns book keeps a class-based Visitor. Both are legitimate: variant for a closed set of types, class-based double dispatch for an open hierarchy [S005][S006][S011].

## Choosing in practice

Let us practise the decision on three small scenarios, using only the three questions from the start.

First, a plug-in system where other teams will add new kinds of export format next year, and every format offers the same two operations. The set of types is open and the set of operations is fixed. That points to virtual functions, or, if you want value semantics and no common base class, to hand-written type erasure [S011][S005].

Second, a parser that produces tokens of exactly five kinds, and over the years you keep adding new passes: pretty-printing, checking, optimising. The set of types is closed and the set of operations keeps growing. That is the home ground of `std::variant` with `visit`, and the compiler will point at every visitor you forgot when a sixth token kind finally appears [S011]. Galindo's collection makes the same point with state machines, contrasting classic state classes with a variant-based machine [S005].

Third, a numeric library where a base algorithm must call a step supplied by each derived class, in a hot loop, and nobody needs to store different derived types in one container. There is no run-time choice at all, so CRTP gives the reuse without paying for a virtual call [S014].

And when is `std::any` right? Rarely: when a layer of code must carry a value it never looks at, and only the code at the far end knows what it is [S011].

## Common misconceptions

"std::function is free": no, it adds an indirect call, copies its target when copied, and may allocate [S011]. "std::any is a typed design": no, it has no interface, and every reader must know the exact type [S011]. "visit can skip an alternative": no, the visitor must accept them all and return one type [S011]. "CRTP gives run-time polymorphism": no, each base instantiation is a separate type resolved at compile time [S014]. And "a variant can contain itself": no, recursion needs indirection [S011].

## Recap

`std::function` erases "callable with this signature"; it is copyable, may allocate, throws `bad_function_call` when empty, and cannot hold move-only callables in C++20 [S011]. `std::any` holds any copy-constructible value but offers no interface, and `any_cast` needs the exact type [S011]. Hand-written type erasure is a private concept, a model template and a value wrapper with `clone`: an open set of types with an interface you choose [S005][S011]. CRTP uses a static cast to the derived class for compile-time dispatch and mixins, guarded by a private constructor and `friend Derived` [S014]. And `variant` with `visit` gives a closed set of types, an open set of operations and compile-time exhaustiveness, the mirror image of virtual functions [S011].
