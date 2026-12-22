---
id: L01
title: "Value categories, move semantics and perfect forwarding"
minutes: 18
sources: [S005, S007, S013, S034]
---
## Why we start with the rules underneath

Welcome to the first lecture of the advanced C++ course. In the previous course you learned how to write a move constructor, and you saw that a `std::unique_ptr` can be moved but not copied. Today we go one level deeper. We ask which expressions may be moved from at all, what `std::move` really does, and how a template can pass its arguments on to another function without quietly turning every move into a copy.

If you come from C, here is a picture to hold on to. In C an expression is either an lvalue or it is not; you can take its address or you cannot. C++ keeps that question and adds a second one: may I steal the resources of this thing, because nobody will look at it again? That second question is what drives overload resolution between copying and moving, and once you see it clearly, most of the rules in this lecture become obvious.

There are five parts. First, the value categories. Second, the surprising fact that names are always lvalues, and that `std::move` is only a cast. Third, why moves must be `noexcept`, and how to return local objects. Fourth, forwarding references and reference collapsing. And fifth, `std::forward` and two classic mistakes people make with it.

## Two properties of every expression

Every expression in C++ has two independent properties: a type, such as `int` or `std::string`, and a value category [S007]. There are three basic categories [S007].

The first is the lvalue. An lvalue has identity and is not about to expire. A variable name is the classic lvalue. So is dereferencing a pointer, indexing a string, or calling a function that returns a reference such as `int&`.

The second is the xvalue, short for expiring value. It has identity, it refers to a real object, but that object's resources may be reused. The typical xvalue is the result of `std::move` applied to something, or a call to a function that returns an rvalue reference such as `std::string&&`.

The third is the prvalue, the pure rvalue. It does not name an existing object; it computes a value or initialises a new object. The literal forty-two is a prvalue, so is `x + 1`, so is a freshly constructed temporary string, and so is a call to a function that returns a string by value [S007].

Two groupings sit on top of these three [S007]. A glvalue is an lvalue or an xvalue: an expression that names an object. An rvalue is a prvalue or an xvalue: anything an rvalue reference may bind to. So the xvalue belongs to both groups. It names an object, like an lvalue, but it may be stolen from, like a temporary.

Why does this matter? Because overload resolution looks at the category. Picture three overloads of a function `f`: one taking `int&`, one taking `const int&`, and one taking `int&&`. A plain variable picks the `int&` version. A const variable picks the `const int&` version. Any rvalue, whether a literal, a sum, or a moved variable, prefers the `int&&` version. The `const int&` version would accept an rvalue too, but the rvalue reference is the better match [S007].

The lesson's first worked example probes nine calls this way, and it is worth walking through them slowly, because it trains the eye. There is a plain integer `x`, a constant integer `cx`, and a variable `r` declared as `int&& r = 3`. There are also two helper functions: `get_ref` returns a reference to a global integer, and `get_val` returns a copy of it.

Calling `f` with `x` names an object, so it is an lvalue, and the `int&` overload prints. Calling it with `cx` is a const lvalue, so the `const int&` overload prints. Calling it with the literal forty-two, or with `x + 1`, gives a prvalue, so the `int&&` overload prints. Calling it with `std::move(x)` gives an xvalue, again the `int&&` overload. Calling it with `get_ref()` is an lvalue, because the function returns a reference, so we are back to `int&`. Calling it with `get_val()` is a prvalue, so `int&&`. Then comes the surprise: calling `f(r)`, even though `r` was declared as an rvalue reference, picks the `int&` overload. And finally, `f(std::move(r))` picks `int&&` again [S007].

A quick way to test yourself on any expression is to ask two questions. Can I name the object this refers to and find it again later? If yes, it has identity. Has someone declared that its resources may be taken? If yes, it is movable. Identity without movability is an lvalue; identity with movability is an xvalue; movability without identity is a prvalue. The line to remember from the probe is `f(r)`, and that brings us to the next part.

## Names are lvalues, and std::move is only a cast

Here is the most surprising rule of the day. A variable declared as an rvalue reference is itself an lvalue when you use its name [S007]. Think about a function `sink` that takes a parameter `Widget&& w`. The caller handed in something movable. But inside the function, the expression `w` has a name and an identity, so it is an lvalue. If you pass it on as `other(w)`, the copy overload is chosen. That is exactly why `std::move` exists [S007].

And what does `std::move` do? Nothing at run time. It is an unconditional cast to an xvalue, essentially a `static_cast` to `T&&` [S007]. It moves nothing by itself. A move happens only if the result of that cast reaches a move constructor or a move assignment operator. If the type has no move operations, or if they have been suppressed, which we will see in the next lecture, then the cast quietly ends in a copy. The compiler does not complain.

After a real move, the source object is in a valid but unspecified state. The only safe things to do with it are to assign it a new value or to destroy it [S007]. A moved-from `std::string` may be empty, or it may not; never print it and never rely on its contents. There are exceptions where a library type documents its moved-from state: a moved-from `std::unique_ptr` is guaranteed to be null [S007]. But as a default rule, treat a moved-from object as an empty shell.

## Moves that containers trust, and returning locals

Now a rule with real performance consequences. When a `std::vector` grows, it has to relocate its elements into a bigger buffer. The vector promises strong exception safety while doing this: if relocation fails half way, the old buffer must still be intact. So it relocates with a helper called `std::move_if_noexcept`. Elements are moved only if their move constructor is `noexcept`, or if the type cannot be copied at all. Otherwise they are copied [S007].

Think about what that means. A move constructor without `noexcept` compiles fine and looks fine, but every time the vector grows, it copies all your elements instead of moving them. No compiler error reveals it. The lesson's second example demonstrates this with a small tracer type that counts its own copies and moves; the idea of such a reporting type comes from [S005]. Two versions of the tracer are pushed into a vector that has room for only one element, so pushing the second forces a reallocation. With a `noexcept` move, the count is three moves and zero copies: the two temporaries are moved in, and the old element is moved over. With a potentially throwing move, the count is two moves and one copy: the old element was copied during relocation [S007].

Next, returning values. When you return a local variable, write `return result;` with just the name. Do not write `return std::move(result);` [S007]. The plain form allows copy elision, where the compiler builds the result directly in the caller's storage; and if elision does not happen, the local is still moved automatically. The `std::move` form turns the expression into an xvalue, and that actually prevents elision [S007]. It is a pessimisation dressed up as an optimisation.

There is one special case. Suppose a function's parameter is itself declared as `X&&`, and you want to return it. The older rule, described in [S007], says that returning it by name copies, so you need `std::move` there. Since C++20, thanks to the paper P1825, a plain return of the parameter's name also moves implicitly, because rvalue reference parameters became move-eligible. Writing `std::move` there is still correct, just redundant [S034]. Only the bare name is move-eligible: returning a member of the parameter, such as `w.member`, still copies [S034]. And if you compile in C++17 mode, the older rule applies [S034].

The C++ Core Guidelines give a simple rule for parameters you intend to move from, rule F.18: take such a parameter as `X&&` and call `std::move` on it inside the function [S013].

## Forwarding references and reference collapsing

Now we come to templates. The double ampersand does not always mean rvalue reference. If a parameter is declared as `T&&`, and `T` is deduced at the call, then it is a forwarding reference, and it binds to anything [S007]. That covers a function template parameter such as `template<class T> void f(T&& x)`, and also a variable declared with `auto&&`. Scott Meyers called these universal references; this course uses the standard term, forwarding reference, and treats the two names as synonyms [S007].

The rule is strict about its form, and the lesson lists three look-alikes that are plain rvalue references [S007]. A parameter of type `std::vector<T>&&` is not a forwarding reference, because the form is not exactly `T&&`. A parameter of type `const T&&` is not one either, because the `const` disqualifies it. And inside a class template `Box<T>`, a member function `set(T&& x)` is not one, because `T` was fixed when somebody wrote `Box<int>`; nothing is deduced when `set` is called.

So how can one parameter bind to both lvalues and rvalues? Follow the deduction. If you pass an lvalue of type `int`, the compiler deduces `T` as `int&`. The parameter type would then be `int&` followed by another `&&`, a reference to a reference. C++ resolves this with reference collapsing: if either side is a single ampersand, the result is a single ampersand. Only two double ampersands stay a double ampersand [S007]. So the parameter becomes `int&`. If you pass an rvalue, `T` is deduced as plain `int`, and the parameter is `int&&`.

The key insight is that `T` itself now records what the caller passed. If `T` is a reference type, the caller passed an lvalue. If `T` is not a reference, the caller passed an rvalue. The parameter's name, of course, is still an lvalue inside the function, as always. But the information is not lost; it is stored in `T`.

## std::forward and its pitfalls

`std::forward<T>(x)` reads that record. It casts `x` to an rvalue only if the original argument was an rvalue, that is, only if `T` was deduced as a non-reference. Otherwise it leaves `x` as an lvalue [S007]. That is why `std::forward` makes sense only on a forwarding reference, with the deduced `T` spelled out explicitly [S007]. The Core Guidelines turn this into rule F.19: take forwarding parameters as `T&&` and only ever `std::forward` them [S013].

The lesson's third example builds a look-alike of `make_unique`. It is a function template taking a pack of forwarding references, any number of arguments, and it passes each one on with `std::forward`. We will study packs properly in lecture three. In the example, a `Widget` class has two constructors, one taking a const string reference, which copies, and one taking a string rvalue reference, which moves. Called with a named string, the factory copies, and the caller's string is still intact afterwards. Called with a temporary string, the factory moves. And there is a third test: a `Holder` class that takes a `std::unique_ptr` by value. That call compiles only because of `std::forward`. If you replaced the forwarding with plain names, both widgets would copy, and the holder line would no longer compile at all, since a named `unique_ptr` is an lvalue, and a `unique_ptr` cannot be copied [S007].

Now the two classic pitfalls [S007].

The first pitfall is calling `std::move` on a forwarding reference. Imagine a colleague's template that logs an item and then pushes it into a container with `std::move`. A caller passes their own named object, and afterwards uses it again. What happens? `T` was deduced as a reference, so the parameter refers to the caller's object. `std::move` casts unconditionally, so the container steals from the caller's object. The caller never wrote `std::move`, yet their object is now in a valid but unspecified state [S007]. The fix is to write `std::forward<T>(item)` instead. Lvalues are then copied, and rvalues are moved. The reverse mistake, using `std::forward` on a parameter that is not a forwarding reference, is at best confusing [S007].

The second pitfall is the greedy forwarding constructor. Picture a class `Person` with a template constructor taking `S&&`, a forwarding reference meant for a name, plus the usual copy constructor taking `const Person&`. Now you try to copy a non-const `Person`. The template, with `S` deduced as `Person&`, is an exact match. The copy constructor needs a conversion to const. So the template wins, and then it tries to build a string from a `Person`, which fails to compile [S007]. The surprise is that a copy you never thought about is routed into the forwarding template.

The fix, shown in the lesson's fourth example, is a C++20 constraint on the template: a `requires` clause saying that the decayed type of `S`, with const and references removed by `std::remove_cvref_t`, must not be `Person`. Now every flavour of `Person`, const or not, lvalue or rvalue, is excluded from the template. Copying a person runs the copy constructor; moving one runs the move constructor; and building one from a string literal still uses the forwarding constructor. Concepts and constraints get their own lecture, lecture four.

## Common misconceptions

Let us collect the traps one more time, because each of them compiles silently. First, the double ampersand does not always mean rvalue reference; with a deduced `T`, and with `auto&&`, it is a forwarding reference [S007]. Second, `std::move` does not move; it is a cast, and the move happens in a move constructor or assignment if one is selected [S007]. Third, a moved-from string is not necessarily empty; it is valid but unspecified, so assign it or destroy it [S007]. Fourth, `return std::move(local)` is not faster; it blocks copy elision [S007]. Fifth, declaring a parameter as `Widget&& w` does not make `w` an rvalue inside the function; the name is an lvalue [S007]. And sixth, `std::forward` does not work on just any parameter; only on a forwarding reference, with its deduced `T` [S007][S013].

## Recap

Every expression has a type and a value category: lvalue, xvalue or prvalue, with glvalue and rvalue as groupings on top [S007]. Names are lvalues even when declared as rvalue references, and `std::move` is just an unconditional cast; moved-from objects may only be assigned or destroyed, and moves should be `noexcept` or a growing vector will copy [S007]. Return locals by name, and take will-move-from parameters as `X&&` and move them inside, as rule F.18 says [S007][S013]. A `T&&` with deduced `T` is a forwarding reference, reference collapsing records the caller's category in `T`, and `std::forward<T>` restores it, as rule F.19 asks [S007][S013]. Finally, constrain forwarding constructors so they do not steal the copy constructor's job.
