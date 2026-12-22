---
id: L02
title: "References & const-correctness"
minutes: 18
sources: [S001, S002, S011]
---
## Two promises a C pointer never makes

Welcome to the second lecture. Today is about two features that look small on paper and change how you read every C++ interface: references and const.

Think about a C function declared as taking a pointer to a struct config. Looking only at that line, you cannot tell three things. May the pointer be NULL? Will the function write through it? And will the function free it? In C, the answers live in comments and conventions. In C++, most of them can live in the type itself. That is the theme of this lecture.

There are six parts. First, what a reference really is. Second, how to choose between values, references and pointers in a function's parameter list. Third, const-correctness and how to read pointer declarations. Fourth, the difference between const and constexpr. Fifth, temporaries and when their lifetime is extended. And sixth, why you should not cast const away. Then a recap.

## A reference is the object

In C, if a function must change the caller's variables, you pass their addresses. The classic swap takes two int pointers, saves the first pointed-to value in a temporary, copies the second into the first, and writes the temporary into the second. The caller has to remember the ampersands, and the callee has to trust that neither pointer is NULL.

In C++ you can declare the parameters as references to int instead. A reference parameter is the caller's object under another name. So the C++ swap is called simply as swap of a and b, with no ampersands, and inside the function, assigning to x really assigns to the caller's a. The lesson's first worked example runs both versions side by side, and both print a equals two, b equals one.

The isocpp FAQ puts the idea strongly. A reference is not a separate object, and it is not "a pointer with nicer syntax". It is an alias. If you take the address of a reference, you get the address of the object it refers to [S002].

Three rules follow from "alias, not object" [S002]. First, a reference must be bound when it is created, and there is no such thing as a null reference. Second, a reference cannot be reseated. Suppose r is bound to a, and you then write "r equals b". That does not make r refer to b. It copies the value of b into a. A helpful picture is a constant pointer that is automatically dereferenced every time you use it. The lesson's third example shows this: a is ten, b is twenty, r refers to a, then r is assigned b, and the program prints a equals twenty, b equals twenty. And third, there is no reference arithmetic. You work with the object itself.

Now a warning about "cannot be null". That is a rule of the language, not a check performed at run time. If p is a null pointer and you bind a reference to star p, the program already has undefined behaviour at the moment of binding. And because a valid program can never contain a null reference, the compiler is allowed to delete a later test that asks whether the address of r is null [S002]. So you cannot "check a reference for null" afterwards. You must check the pointer before you bind.

## Pointers or references in interfaces

So when should a parameter be a value, a reference or a pointer? The lesson gives a four-way rule, built from the FAQ and the Core Guidelines [S002, S001].

If the parameter is a small, cheap value, such as an int, a double or a tiny struct, pass it by value. If you want to read a large object without copying it, pass a reference to const. If the function should modify the caller's object, as an output or an in-out parameter, pass a plain reference. And if "no object at all" is a valid input, pass a pointer, because a pointer can be nullptr and a reference cannot.

The FAQ's short version is: use references when you need neither reseating nor null, and use pointers when "no object" must be representable [S002].

There is a fourth question from our C example, the one about freeing. In modern C++, a raw pointer or a reference parameter is non-owning. The function uses the object, but never deletes it. The Core Guidelines say that ownership is never transferred through a raw pointer, in rules I.11 and R.3, and that ordinary functions should take raw pointers or references rather than smart pointers, in rule F.7 [S001]. The types that do own things arrive in lesson six.

One more C habit to question is the output parameter. C uses out-parameters because it can only return one cheap scalar comfortably. In C++ you can often simply return a value, a struct or a string. Keep reference out-parameters for genuine in-out cases such as swap.

## const-correctness

In C, const is often treated as optional decoration, and many code bases skip it. In C++ it is part of the interface. When a function takes a reference to const, it promises not to modify the argument, and the compiler enforces that promise.

The Core Guidelines make const the default [S001]. Con.1 says: by default, make objects immutable. Con.3 says: pass pointers and references to const unless the callee modifies the object. And Con.2 says: make member functions const unless they change the object's observable state. That last one comes back with classes in lesson four.

Now the part that confuses everyone at first: reading pointer declarations. The trick is to read from the name outwards, right to left.

"const int star p1" reads as: p1 is a pointer to a const int. You may not write through it, but you may point p1 somewhere else.

"int star const p2" reads as: p2 is a const pointer to an int. You may write through it, but you may not make it point elsewhere.

"const int star const p3" fixes both: neither the pointer nor the pointed-to int may change.

And "const int and r" is a read-only alias. Note that a reference is already fixed to its target, so in the picture from before, a reference behaves like the constant pointer, not like a pointer to const [S002]. If you want a read-only view, you have to write const in front of the type.

Because const is part of the type, it also decides which calls compile. A function that takes a plain reference to a vector of ints cannot be called with a const vector. A function that takes a const reference accepts both [S001]. That is another practical reason to make read-only parameters const. The lesson's second example shows the pattern: a function `average` takes a const reference to a vector of ints, so nothing is copied, and if you tried to push a value into the vector inside that function the compiler would stop you. It is called with a const vector holding one, two, three and four, and prints an average of two point five.

## constexpr versus const

C has essentially one kind of constant, and when you need an array bound you reach for a define. C++ separates two different promises.

The keyword const says: this object will not be modified through this name. The value can still be computed at run time. "const int n equals read config" is perfectly fine.

The keyword constexpr says something stronger: this value is known at compile time. Con.5 tells you to use constexpr for values that can be computed at compile time [S001]. A constexpr variable can appear wherever the language needs a constant expression: an array bound, a static assertion, a template argument.

The lesson's illustration has three lines. "constexpr int max users equals 64" is a compile-time constant. "const int today equals read clock" is a constant after initialisation, but its value is only known at run time. And "constexpr int bad equals read clock" is an error, because a run-time call is not a constant expression.

So every constexpr variable is also const, but not the other way round. The rule of thumb: constexpr where you can, and const everywhere else that the value does not change [S001].

## Temporaries and lifetime extension

C has no temporaries with destructors, so the question "how long does this value live?" only ever concerns variables. C++ is different. When you write a string built from "abc" plus "def", the plus creates a temporary string object, and that temporary is destroyed at the end of the full expression, that is, at the semicolon [S011].

There is one rule that keeps such a temporary alive longer. If you bind a temporary directly to a reference to const, or to an rvalue reference, which you will meet in lesson five, the temporary lives as long as that reference [S011]. So a const string reference s, bound directly to the string that a function returns by value, is safe to use on the following lines. The lesson's third example prints a b c d e f from exactly such a reference.

But the rule is narrow. Only the reference bound to the temporary itself extends its life. A reference you obtain from the temporary, for instance through a member function call, does not [S011]. Picture a function that returns a map by value, and you take a reference to one of its values through a member call. The map dies at the semicolon, and your reference now dangles. Using it is undefined behaviour.

The same trap waits with views such as string view, which come in lesson seven. A string view initialised from a temporary string dangles as soon as the statement ends [S011]. The practical rule is simple. If you need a value later, store a value, a real string variable. Lifetime extension is a narrow rule of the language, not a general safety net.

## Casting away const

In C you can write a cast to char pointer on a pointer to const char and then modify what it points to. C++ has a dedicated cast for this, `const_cast`, and its main virtue is that it is easy to find with a text search. But Core Guideline ES.50 says simply: don't cast away const [S001].

Here is the hard rule behind that advice. If an object was originally declared const, and you modify it through a pointer or reference you obtained by casting const away, the behaviour is undefined [S001]. The compiler may have placed that object in read-only memory, or it may have folded its value directly into the generated code. Being careful does not help, because the undefined behaviour is in the write itself.

Legitimate uses are narrow. The typical one is calling an old C function that takes a char pointer but never writes through it. Lesson twelve covers all the named casts and what a C-style cast silently turns into.

## Putting it together: redesigning a C interface

Let us use everything from today on one imaginary C function and see how its signature changes. Suppose a C library offers a function that takes a pointer to a config struct, a pointer to a char buffer for the result, and a size. It reads the config, writes a message into the buffer, and returns an error code. Every pointer in that signature hides a question.

Start with the config. The function only reads it, and the config may be large, so in C++ it becomes a reference to const config. That one change answers all three of our opening questions at once. It cannot be null, because it is a reference. The function will not write to it, because it is const, and the compiler will hold it to that. And it will not free it, because a reference is non-owning by convention [S002, S001].

Now the output buffer and its size. In C they exist only because the function cannot conveniently return a string. In C++ the function can simply return a string by value, and the buffer and the size parameter both disappear. The caller no longer has to guess how big to make the buffer.

What if the config is genuinely optional, so that calling the function without one should fall back to defaults? Then a pointer to const config is the honest choice, because a pointer can say "nothing" by being nullptr, and the function checks for it [S002].

And what if the function needs to update a counter that belongs to the caller, say the number of messages produced so far? That is an in-out parameter, and a plain reference to int says so clearly. At the call site the caller just passes the variable, and anyone reading the declaration sees at once that it will be modified.

Notice what we did not do. We did not cast away const anywhere, and we did not keep a reference to anything temporary inside the function. If the function wanted to remember a piece of the config for later, it would copy it into a value, because a reference into someone else's object is only safe while that object lives [S011].

The general lesson for a C programmer is that a C++ signature is documentation the compiler checks. Values, const references, references and pointers each say something different, and once you choose them deliberately, most of the comments you used to write above C functions become unnecessary.

A last word on habits. When you are unsure, start with const. The Core Guidelines make immutability the default for a reason: it is much easier to remove a const later, when you discover that something really must change, than to add const to a code base where nobody promised anything [S001]. If adding const makes a call fail to compile, that error is telling you something real about who modifies what. And when you meet a pointer declaration with const in it, slow down and read it from the name outwards, one word at a time: is it the pointer that is fixed, or the thing it points to, or both? Saying it aloud, exactly as we did today, is the fastest way to get it right.

## Recap

A reference is another name for an existing object: it is always bound, it is never null, and it cannot be reseated [S002]. For parameters, pass cheap values by value, large read-only objects by const reference, in-out objects by plain reference, and optional non-owning objects by pointer [S002, S001]. Make things const by default, and read pointer declarations from right to left to tell a pointer to const from a const pointer [S001]. constexpr means known at compile time, while const only means not modified, possibly with a run-time value [S001]. Binding a temporary directly to a const reference extends its life, anything indirect dangles, and writing to an originally const object through a const cast is undefined behaviour [S011, S001].
