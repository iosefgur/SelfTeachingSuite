---
id: L08
title: "Algorithms, lambdas & operator overloading"
minutes: 18
sources: [S004, S008, S009, S010]
---
## Where we are

Welcome to the lecture on algorithms, lambdas and operator overloading. In C, there are two ways to pass behaviour around. Either you write the loop yourself, again and again, or you pass a function pointer, often with a `void` pointer for context, as `qsort` does. Today we see how C++ handles both. There are four parts. First, iterators and the standard algorithms. Second, lambdas, which turn out to be ordinary objects, and how they relate to C callbacks. Third, function objects, the hand-written form of a lambda. And fourth, operator overloading, which lets your own types use the familiar operators.

## Iterators and algorithms

Think about how many times you have written the same loops in C. "Find the first element that satisfies some condition." "Count how many elements satisfy it." "Sort with `qsort` and a comparator that takes two `void` pointers." The C++ standard library packages these loops as algorithms in the header `algorithm`: `find_if`, `count_if`, `sort`, `transform`, `for_each`, `lower_bound`, and many more [S004].

An algorithm does not take a container. It takes a pair of iterators, a beginning and an end, where the beginning is included and the end is not. This is a generalised version of a loop you know very well from C: start a pointer at the array, and keep going while the pointer is not equal to the array plus `n`. For a vector, an iterator behaves much like a pointer, and it shares the pointer's weakness. As we saw in the previous lesson, modifying the container can invalidate it [S008].

The behaviour you want, such as the condition to search for, is passed in as a lambda, an inline function object [S004]. Picture the lesson's fragment: "find the first value above `x` and below `y`". You call `find_if` with the vector's begin, the vector's end, and a lambda that captures `x` and `y` by copy, takes one integer `i`, and returns whether `i` is greater than `x` and less than `y`. The result is an iterator. If it is not equal to the end, you found something, and dereferencing the iterator gives you the value.

Why prefer this to a raw loop? There are three reasons. The name says what the loop does: `count_if` cannot be mistaken for anything else. You no longer manage an index by hand, which removes a classic source of off-by-one bugs, the same bugs that range-for loops also remove [S004]. And the predicate is type-checked. For `sort`, Microsoft's guide adds that a comparator should implement a strict less-than, ideally written as a named lambda [S004].

## Lambdas are objects

A lambda expression has four parts: captures in square brackets, parameters in parentheses, an optional return type after an arrow, and a body in braces. What does it create? A closure: an object of a unique, unnamed class whose call operator contains the body [S009]. The captured variables become data members of that class. The closure is an ordinary value, and the lambda itself is not heap-allocated [S009]. If you had a picture in your head of some hidden runtime machinery, drop it. A lambda is a small struct that the compiler writes for you.

The captures decide how the body sees variables from the enclosing scope [S009]. Equals in the square brackets copies every variable the body uses. Ampersand refers to them instead. You can also list them one by one, for example `x` by copy and `y` by reference.

C++14 added the init-capture, where you write a new name, an equals sign and any expression. It creates a new member of the closure from that expression, and that includes move-only values: you can write `p` equals `std::move` of `p`, to move a `unique_ptr` into the lambda [S009].

The call operator of a lambda is const by default. So the body cannot modify the copies it captured, unless you declare the lambda `mutable`. And even then, only the closure's own copies change, never the original variables [S009]. Global and static variables are not captured at all; the body simply uses them directly [S009].

The second worked example is cppreference's own init-capture example [S009], and it is worth following closely. A variable `x` holds four. A lambda has two init-captures. The first is a reference called `r`, bound to `x`. The second is a new member that is also called `x`, initialised to `x` plus one, so it holds five. The body adds two through `r`, which changes the outer `x` from four to six. Then it returns its own `x` times itself, which is five times five. The lambda is called immediately, with empty parentheses right after its closing brace, and the result is stored in `y`. The program prints "x=6 y=25". The lesson is that the captured names live inside the closure, independent of the names in the enclosing scope.

There are two traps with captures.

The first trap is a dangling capture. A closure does not extend the lifetime of an object it captured by reference [S009]. Imagine code that registers a callback capturing a loop variable by reference, where the callback is stored and only called after the loop has ended. The stored closure now refers to a dead variable. It is the same bug as returning a pointer to a local in C, just better hidden.

The second trap concerns equals inside a member function. People assume that capturing with equals copies the members of the object. It did not. It implicitly captured the `this` pointer, so the members were still reached through `this`. That implicit capture is deprecated in C++20. Write `this` explicitly in the captures, or `*this` if you really want a copy of the whole object [S009].

## Lambdas and C callbacks

C passes behaviour as a function pointer. The classic example is `qsort`: an array, a count, an element size and a comparison function. Here is the bridge. A lambda without any captures converts implicitly to a plain function pointer, so it can be handed straight to C APIs such as `qsort` [S009]. A capturing lambda cannot convert. It has data members, and a bare function pointer has nowhere to keep them [S009].

The lesson shows a `qsort` call with a captureless lambda as the comparator. The lambda takes two `const void` pointers, casts each one back to a pointer to `const int` with `static_cast`, and reads the two values `x` and `y`. Then it returns, in words, "x greater than y" minus "x less than y". That gives minus one, zero or one. Notice what it does not return: `x` minus `y`. The classic C comparator that subtracts can overflow for extreme values, while the version built from two comparisons cannot [S009].

Still, inside C++ code, prefer `std::sort` to `qsort`. Microsoft's guide calls function pointers hard to follow and not type-safe, and recommends lambdas instead [S004]. `qsort` hides the element type behind `void`; a typed algorithm keeps the type, so the compiler checks the comparison and can inline it [S010].

The first worked example shows the whole progression. It sorts a C array of five, three, eight, one and two with `qsort` and the captureless lambda, and prints "1 2 3 5 8". It sorts a vector with the same values using `std::sort` with the default less-than, and prints the same order. Then it uses `find_if` with a lambda that asks "greater than four" and prints "first > 4: 5". And it uses `count_if` with a lambda that asks "is even", and prints "count even: 2", for the two and the eight.

## Function objects

A lambda is shorthand for something you could always write by hand: a class with an overloaded call operator. Any object you can call like a function is called a function object, or functor [S009]. Unlike a C function pointer, a function object can carry state with it.

The lesson's example is a struct called `Linear` with two `double` members, `a` and `b`, and a const call operator that takes `x` and returns `a` times `x` plus `b`. You create one with `a` equal to two and `b` equal to one, and calling it with one gives three. Now compare it with a lambda that has two init-captures, `a` equal to two point zero and `b` equal to one point zero, and a body that returns `a` times `x` plus `b`. These are the same idea. In both, the coefficients are data members and the call is a member function [S009]. You write the struct yourself when the type needs a name: to reuse it in several places, to give it more members, or to use it as a template argument.

Here is the contrast with C. To pass `a` and `b` to a C callback, you add a `void` pointer parameter, usually called user data, and you cast it back inside the callback, hoping that the cast is right. A function object makes that context typed.

## Operator overloading

In C, multiplying two fractions looks like a function call with three pointers: the result, the left operand and the right operand. In C++ you can define what `a` times `b` means for your own type. An expression with a binary operator is resolved either as a member function of the left operand, called `operator` followed by the symbol, or as a free function with two parameters [S009].

There are conventions for doing this well [S009], and I will give you five. First: write compound assignment, such as times-equals, as a member, and write plain times in terms of it. The usual form is a friend function that takes the left operand by value, applies times-equals with the right operand, and returns the result. Symmetric binary operators are usually non-members, so that conversions apply to both sides equally. Second: equality and inequality compare values, and C++20 can even generate the three-way comparison operator for you. Third: the stream output operator, the double less-than, must be a non-member, because its left operand is the output stream, not your object. Fourth: assignment, function call, subscript and arrow must be members. Fifth: prefix increment returns a reference to the object, while postfix increment takes a dummy `int` parameter and returns the old value by value. That is a copy, so postfix can cost more.

And there are limits [S009]. At least one operand must be a class or enumeration type, so you cannot change what plus means for two `int`s. You cannot invent new operators; there is no `operator` star star for exponentiation. Precedence and the number of operands are fixed. Scope resolution, member access with a dot, pointer-to-member with dot star, and the conditional operator cannot be overloaded at all. And the most surprising limit: overloaded logical and and logical or lose short-circuit evaluation, so both operands are always evaluated. The guiding rule behind all of this is that an overload should behave as much like the built-in operator as possible [S009].

The third worked example builds a `Fraction` class with a numerator and a denominator. Times-equals is a member: it multiplies the numerators and the denominators and returns a reference to itself. Times is a friend that takes the left side by value, applies times-equals and returns it. Equality is a friend that cross-multiplies, so that one half equals two quarters. Inequality is simply the negation of equality. And the stream operator is a friend non-member that prints the numerator, a slash and the denominator. In `main`, one half times three quarters prints "3/8". Comparing it with six sixteenths prints "equal: 1", because cross-multiplication finds them equal. The same program also creates a `Linear` with two and one and prints three. Compare all of that to the C version, a call to a multiply function followed by a call to a print function: the C++ operators read like arithmetic and follow the built-in conventions [S009].

## Choosing the right tool

Let me finish the theory with a small decision guide, because you now have several ways to pass behaviour, and it helps to know which one to reach for first.

If the job is one of the standard loop shapes, such as finding, counting, sorting or transforming, use the algorithm that names it, and give it a short lambda for the condition [S004]. The name documents the intent, and there is no index to get wrong [S004].

If the lambda needs values from the surrounding code, think about lifetime before you choose the capture. When the lambda is used immediately, inside the same function, capturing by reference is fine, because the variables are alive. When the lambda is stored or returned and runs later, capture by copy, or move the value in with an init-capture, because a closure does not keep referenced variables alive [S009]. Inside a member function, write the capture of `this` explicitly, so that the reader can see that the members are reached through a pointer [S009].

If you must call a C library that takes a function pointer, the lambda must have no captures, because only captureless lambdas convert [S009]. Any context then has to travel the C way, through the library's user data pointer. If you control the code, prefer a typed algorithm such as `std::sort` to `qsort` [S004][S010].

If the same behaviour with its state is needed in several places, or needs a name, write a function object: a small struct with data members and a call operator [S009].

And if you are designing a type that behaves like a number or a value, give it the operators a reader expects, built by the conventions we discussed, and nothing that surprises them [S009]. If an operator would not behave like its built-in meaning, a named function is the better choice [S009].

## Common misconceptions

Here are the misconceptions the lesson lists. "Lambdas are heap-allocated closures." No, a lambda is a value of a compiler-generated class [S009]. "Any lambda can be passed as a C function pointer." Only captureless lambdas convert [S009]. "Equals in a member function copies the members." It implicitly captured `this`, and that is deprecated in C++20 [S009]. "Overloaded logical and short-circuits." It evaluates both operands [S009]. "I can define `operator` star star." No new operators can be invented [S009]. "Function pointers are the natural way to pass behaviour." Lambdas and function objects are type-safe and local [S004]. And "postfix and prefix increment cost the same." Postfix returns a copy of the old value [S009].

## Recap

Standard algorithms such as `find_if`, `count_if` and `sort` work on ranges given by a begin and an end iterator, and they replace hand-written loops while naming their intent [S004][S008]. A lambda creates a closure object: captures become members, `mutable` changes only the copies, and captures by reference can dangle [S009]. Only captureless lambdas convert to C function pointers, and inside C++ the typed `std::sort` is preferred to `qsort` [S009][S004][S010]. A function object is any class with a call operator, and a lambda is simply the compiler writing one for you [S009]. Overload operators by the canonical conventions, such as times built from times-equals and the stream operator as a non-member, remembering that you cannot invent operators and that overloaded logical and and or lose short-circuiting [S009].
