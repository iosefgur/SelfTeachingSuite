---
id: L12
title: "Casts, undefined behaviour, aliasing & detection tools"
minutes: 19
sources: [S001, S008, S011, S018, S019, S020, S025, S031, S032]
---
## Where C habits become undefined behaviour

Welcome to lesson twelve. This one is about the places where code that looks perfectly normal to a C programmer quietly becomes undefined behaviour in C++, and about the tools that help you find it. There are four parts. First, casts: why the C cast is more dangerous in C++ than you think, and which four named casts replace it. Second, strict aliasing and type punning: how to read a float's bits without breaking the rules. Third, object lifetime: why C++ thinks in objects rather than bytes, and how that produces dangling views and invalidated pointers. And fourth, the detection tools: compiler warnings and the address and undefined-behaviour sanitizers.

## Why C casts are dangerous in C++

In C, the parenthesised cast is the only cast you have, and you use it for everything. You cast the `void` pointer that comes back from `malloc`. You cast a double to an int. You drop a `const`. You read some bytes as another type. One syntax, many jobs.

C++ keeps the syntax, but it does not mean "convert sensibly". A C-style cast in C++ tries a list of conversions in a fixed order: first a `const_cast`; then a `static_cast`; then a `static_cast` followed by a `const_cast`; then a `reinterpret_cast`; and finally a `reinterpret_cast` followed by a `const_cast`. It silently uses the first one that compiles [S031]. So a single innocent-looking cast between two pointer types can strip away `const` and reinterpret the bits at the same time, with no warning at all [S031]. It can even convert to a private base class, which no named cast is allowed to do [S031].

That is why the Core Guidelines say two things: avoid casts, which is rule ES.48, and when you must cast, use a named cast, which is rule ES.49 [S001]. Their example is telling. A C cast from a pointer to some class B to a pointer to an unrelated class D compiles without complaint. A `static_cast` between the same types refuses to compile. The named cast has turned a hidden bug into a compile error [S001]. Named casts are also easy to search for in a code base, which you cannot say about a pair of parentheses [S032].

Your usual `-Wall` and `-Wextra` will not point these casts out. GCC has a separate option, `-Wold-style-cast`, which warns on every C-style cast to a non-void type, and you have to enable it yourself [S032].

Two small asides. The function-style cast, where you write a type name followed by one argument in parentheses, is exactly a C cast with different spelling [S031]. And there is a famous parsing trap called the most vexing parse: a line that declares a variable `w` of type S, initialised with "int of a" in parentheses, actually declares a function, not an object. Writing the same thing with braces declares an object [S031].

## The four named casts

Each named cast does one job, so the compiler can reject everything else [S031]. Let us take them one at a time.

`static_cast` performs conversions the compiler can check at compile time. That covers numeric conversions, so a static cast of 3.14 to int gives three. It covers enums to integers and back. It covers converting a `void` pointer from a C API back to a typed pointer. And it covers converting a base-class pointer to a derived-class pointer, but without any run-time check. If the object is not really of the derived type, the result is undefined behaviour [S031]. What `static_cast` cannot do is remove `const`, or convert between unrelated pointer types [S031].

`dynamic_cast` is checked at run time using run-time type information. For downcasts, the source type must be polymorphic, which means it has at least one virtual function. When the cast fails, the pointer form returns a null pointer, and the reference form throws `std::bad_cast` [S031]. Why the difference? A pointer can represent "no object", but a reference cannot, so failure has to be reported by an exception. A dynamic cast costs time, and compiling with `-fno-rtti` disables it for downcasts [S031, S032].

`const_cast` only adds or removes `const` and `volatile`. Removing `const` is allowed. But modifying an object that was originally defined as `const`, through the result of that cast, is undefined behaviour [S031]. And the Guidelines' advice is simply: don't cast away const, which is rule ES.50 [S001].

`reinterpret_cast` reinterprets bits. It converts a pointer to an integer of type `std::uintptr_t` and back, one object pointer type to another, one function pointer type to another. It cannot remove `const` [S011]. And the pointer it gives you is often unusable in practice, because of the aliasing rule we will meet in a moment [S011].

So what becomes of the C programmer's habit of casting a `void` pointer, such as the user-data pointer handed to a C callback, back to its real type? In C++ it becomes a `static_cast`, or, better still, you avoid the `void` pointer entirely by using a typed container or a lambda [S032, S020].

Let me walk you through the first worked example. It starts by allocating four integers with `std::malloc` and converting the result with `static_cast`; it prints "malloc ok" and frees the memory. Then there is a polymorphic `Base` with a virtual destructor, and a `Derived` with a `name` function. One base pointer points to a real `Base` object, another points to a `Derived` object. A dynamic cast of the first pointer to a `Derived` pointer yields null, so the program prints "b1: null". A dynamic cast of the second succeeds, so it prints "b2: Derived". Then the program tries the reference form, casting the plain `Base` object to a `Derived` reference. That cannot succeed, and a reference cannot be null, so it throws, and the handler prints "bad_cast caught". Finally there is a function `bump` that takes a const reference to int and increments it through a `const_cast`. It is called with an ordinary, non-const int with value five, and the program prints "n = 6". That is the one legitimate use: the object behind the const reference was never const itself. Had `n` been declared `const int` instead, the same call would still compile, and it would be undefined behaviour [S031].

The exercise for this part gives you a short program full of C casts to port. As you do it, ask of each cast which named cast it really was, and whether it was needed at all. Some C casts are really a `const_cast` in disguise [S031], and the best fix for those is usually not to use any cast.

## Strict aliasing and type punning

Now the second part. The classic C trick for looking at the bits of a float is to take the float's address, cast it to a pointer to a 32-bit unsigned integer, and dereference. Or to put a float and an unsigned integer into a union, write one and read the other. In C++, both are undefined behaviour.

The rule behind this is the type-aliasing rule. An object may be accessed only through an lvalue of its own type, or a similar type, or its signed or unsigned variant, or through `char`, `unsigned char`, or `std::byte` [S011]. Reading a float through a pointer to a 32-bit unsigned integer is none of these, so it is undefined behaviour. And this is not a theoretical concern: optimisers use the rule to assume that pointers to different types do not overlap, and reorder code accordingly [S011]. On the other hand, looking at any object as raw bytes through an `unsigned char` pointer is fine. That is how the classic endianness check works [S011].

Union punning differs between the two languages. C allows you to read a union member other than the one written last. In standard C++ that is undefined behaviour. Many compilers tolerate it as an extension, but an extension is not a guarantee [S011].

The safe replacements copy the object representation instead of aliasing it [S011]. One is `std::memcpy`: copy the bytes of the float into an unsigned integer variable of the same size. That works in every C++ standard. The other, in C++20, is `std::bit_cast` from the header called `bit`. You ask for the unsigned integer type, pass the float, and get a value back. The two types must have the same size, and both must be trivially copyable [S011].

The second worked example does exactly this. It first asserts at compile time that a float and a 32-bit unsigned integer have the same size. It sets a float to one point zero. The forbidden pointer pun appears only as a comment. Then it copies the bytes with `memcpy` into one variable, computes the same thing with `bit_cast` into another, and prints both in hexadecimal. Both lines show 3f800000, the IEEE-754 representation of one point zero on all mainstream platforms.

A warning about warnings: GCC's `-Wstrict-aliasing`, which is part of `-Wall`, is a heuristic. It can miss real violations, so silence from the compiler proves nothing [S019].

## Object lifetime

The third part is about lifetime, and it asks you to change how you think. C thinks in bytes. If storage of the right size exists, the struct is "there". C++ thinks in objects that have lifetimes. An object's lifetime begins when its storage is suitable and its initialisation is complete. It ends when its destructor starts, or when its storage is released or reused [S011]. Using a pointer to that storage outside the lifetime is allowed only in limited ways, for example treating it as a `void` pointer. Accessing members through it is undefined behaviour [S011].

This has several consequences for C habits. First, memory from `malloc` is not automatically an object of your class type. C++20 does allow some simple types, called implicit-lifetime types, to be created implicitly by certain operations. But a class with constructors, or with a `std::string` member, or with virtual functions, needs real construction: placement new, or simply `new`, or a container [S011].

Second, reusing storage with the wrong type is undefined behaviour. If you destroy an object of type B by calling its destructor explicitly, then construct a T in the same storage with placement new, things break when B's destructor runs again automatically at the end of the scope [S011].

Third, dangling. A temporary object dies at the end of the full expression in which it was created, unless it is bound directly to a const reference or an rvalue reference, which extends its life. A `string_view` is not such a reference. So if you initialise a `string_view` from a temporary `std::string`, the string is destroyed at the end of the statement, and the view is left pointing at freed memory [S011, S008]. The short-answer question asks you to apply this rule to a concrete line.

Fourth, invalidation. Suppose you take a pointer to the first element of a vector and then push back another element. If the vector had to reallocate to make room, your pointer now points into freed memory. This is exactly the same as keeping a pointer across a `realloc` in C [S008]. The Guidelines' rule ES.65 says simply: don't dereference an invalid pointer [S001].

The third worked example shows the fix for invalidation. It starts with a vector holding ten, twenty and thirty. Instead of keeping a pointer to the first element, it keeps an index, zero. Then it pushes back the values forty up to two hundred in steps of ten, which may reallocate several times. At the end it prints the element at the saved index, and the output is "value: 10". An index survives reallocation; a pointer does not. The other fix is to take the pointer again after the container has grown [S008, S001].

## Finding undefined behaviour: warnings and sanitizers

The final part is about tools. In C you probably build with `-Wall` and debug with printf or valgrind. There are two upgrades.

The first upgrade is more warnings. Despite its name, `-Wall` is not all warnings; GCC's own documentation says some flags are not implied by it [S019]. A good baseline is the C++20 standard flag with `-Wall`, `-Wextra` and `-Wpedantic`, plus `-Wshadow`, `-Wconversion`, `-Wsign-conversion`, `-Wcast-qual`, and the `-Wold-style-cast` we already met [S019, S032]. One detail: in C++, `-Wconversion` does not report sign conversions unless you also add `-Wsign-conversion` [S019]. And `-Wpedantic` flags GNU extensions. The best-known one is the variable-length array, a local char buffer whose size is a run-time variable. GCC accepts it in C++, but it is not standard C++ [S019, S020].

The second upgrade is sanitizers, which add run-time checks to your program [S018]. AddressSanitizer, switched on with `-fsanitize=address`, finds out-of-bounds accesses on the heap, the stack and globals, use after free, use after scope, double free, and leaks. It stops at the first error and reports where the memory was allocated and where it was freed. The program runs roughly twice as slowly, and it is a testing tool, not a production hardening feature [S018].

UndefinedBehaviorSanitizer, switched on with `-fsanitize=undefined`, finds signed overflow, misaligned or null accesses, invalid shifts, out-of-bounds indexing where the bound is known statically, and more. By default it reports and continues; the option `-fno-sanitize-recover` makes it stop instead [S018].

Two rules about using them. You must pass the sanitizer flag when compiling and when linking [S018]. And sanitizers catch only what they instrument, and only on the paths your program actually executes. For example, strict-aliasing violations are not among UBSan's checks [S018]. For data races there is a third sanitizer, ThreadSanitizer, which we will meet in lesson fourteen [S025].

The worked example ends with a typical debug build. You compile with clang in C++20 mode, with debug information, light optimisation, frame pointers kept, both address and undefined sanitizers, and the usual warnings, and you link with the same flags [S018, S019]. Then it shows a small function that allocates an array of a hundred integers with `new`, deletes it, and then reads an element. Running that under AddressSanitizer produces an error report titled heap use after free, followed by the stack of the bad read, the place where the block was freed, and the place where it was allocated [S018].

Now think about what these tools can and cannot promise. Clean warnings plus passing sanitizer runs are strong evidence, but never proof. Ask yourself of each tool what exactly it checks, which flags are not implied by `-Wall`, which of its warnings are only heuristics, what happens on code paths the tests never execute, whether it reports and continues or stops, and which kinds of bugs need a different tool altogether, such as data races [S019][S018][S025]. The explain question asks you to turn that list into an argument.

## Common misconceptions

Let me close with the misconceptions. "A C-style cast in C++ is just a `static_cast`": no, it silently falls back to reinterpret and const casts [S031]. "`static_cast` checks downcasts": no, a wrong downcast is undefined behaviour; only `dynamic_cast` checks [S031]. "`dynamic_cast` works on any class": downcasts need a polymorphic type [S031]. "Casting away const is fine if I'm careful": modifying an originally const object is undefined behaviour [S031, S001]. "`reinterpret_cast` can strip const": only `const_cast` can [S011]. "Union punning works as in C": in standard C++ it does not [S011]. "Adding the sanitizer flag at compile time is enough": you must link with it too [S018].

## Recap

A C-style cast in C++ picks the first of several conversions that compiles, including reinterpret and const casts, so use named casts and turn on `-Wold-style-cast` [S031, S032]. `static_cast` is checked at compile time but does not check downcasts, while `dynamic_cast` checks at run time, needs a polymorphic type, and gives a null pointer or throws `std::bad_cast` on failure [S031]. Reading one type through a pointer to another, and union punning, are undefined behaviour in C++; copy the bytes with `std::memcpy` or `std::bit_cast` instead [S011]. Respect lifetimes: no views of dead temporaries, and no pointers kept across container growth [S011, S008]. Build your tests with extra warnings and the address and undefined sanitizers, remembering that they help a great deal but never prove the absence of undefined behaviour [S019, S018].
