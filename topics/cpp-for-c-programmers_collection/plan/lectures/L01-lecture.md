---
id: L01
title: "From C to C++: what breaks, what's safer"
minutes: 18
sources: [S001, S003, S004, S019, S020, S032]
---
## Why this course starts with what breaks

Welcome to the first lecture of C++ for C programmers. You already know a lot. You know pointers, you know how memory is laid out, you know what the preprocessor does and how a program is compiled and linked. This course does not want you to forget any of that. What it wants is to show you, lesson by lesson, where your C habits still work in C++, where they quietly stop working, and where C++ gives you a safer tool for the same job.

Today has five parts. First, the uncomfortable fact that C is not simply a subset of C++, and which ordinary C lines a C++ compiler refuses. Second, the more dangerous case: code that compiles in both languages but means something different. Third, two small habits that pay off from day one, the `nullptr` literal and brace initialisation. Fourth, replacing macros and plain enums with typed tools. And fifth, `auto` and the range-based for loop. At the end there is a short recap.

## C++ is not a superset of C

Many C programmers carry a comfortable belief: C++ is C plus classes, so if I rename my file from dot c to dot c p p, everything still compiles and I get the new features for free. Bjarne Stroustrup, who designed C++, says plainly in his FAQ that this is false. C is not a strict subset of C++. What is true is that well-written C usually lies in the common subset of the two languages, so the gap is small, but it is real [S003].

Let us walk through the lines that most often break when a C file meets a C++ compiler.

The first and by far the most common one is the conversion from a void pointer. In C you write something like "int pointer p equals malloc of ten times sizeof int", and the void pointer that `malloc` returns converts silently into an int pointer. A C++ compiler rejects that line. The conversion from void pointer to any other object pointer must be written explicitly. This is a deliberate choice: C++ has stronger type checking, and the C++ Core Guidelines actually use exactly this rejected conversion as one of their arguments for preferring C++ over C [S001, S003].

The second family of failures is about names. C++ has more keywords than C. Words like `class`, `new`, `template`, `delete` and `this` are ordinary identifiers in C, and C code sometimes uses them, for example a struct member called new or a variable called class. In C++ every one of those lines is an error [S020].

The third one is subtle and old. In C before the C23 standard, a declaration like "void f, open parenthesis, close parenthesis" means that the function takes unspecified arguments, so calling it with an argument compiles. In C++, empty parentheses mean exactly "no parameters", so the same call is an error. Interestingly, C23 has finally adopted the C++ meaning, but older C has not [S003, S020]. Closely related: calling a function that was never declared is merely poor style in old C, and illegal in C++ [S003].

Two more are worth remembering. A switch or a goto that jumps past a declaration with an initialiser is rejected in C++. So if a case label is directly followed by "int y equals 2", the compiler complains, and the fix is to wrap that case body in its own braces [S020]. And in C++ a const object must be initialised when it is declared [S020].

None of these fixes is hard. Add a cast, rename a variable, add a pair of braces. The real danger is not the fix, it is the mental model that says "C code is C++ code".

## Same code, different meaning

A compile error is actually the friendly case. You notice it, you fix it, you move on. The cases that hurt are the ones that compile cleanly under both compilers and simply behave differently [S020].

The classic example is the character literal. In C, a character literal such as quote a quote has type int. So sizeof of that literal equals sizeof int, typically four. In C++, the same literal has type char, so its size is one [S003, S020]. Any code that used sizeof of a character literal as a roundabout way of saying "the size of an int" now gives a different number, and nothing warns you.

The second example concerns const variables at namespace scope, which in C terms means file scope. Imagine a header that contains "const int N equals 10", and two source files include that header. In C, that const object has external linkage, so both translation units define the same external symbol, and the linker reports a duplicate definition. In C++, a const object at namespace scope has internal linkage. Each translation unit quietly gets its own private copy of N, and the program links without complaint [S020]. Neither behaviour is wrong in its own language, but the same header means two different things.

The third example is `inline`. In C you need an extern declaration in exactly one translation unit so that the out-of-line copy of an inline function is emitted somewhere. C++ handles this automatically [S020].

And the fourth example is serious: `setjmp` and `longjmp`. Many C code bases use them as a poor man's exception mechanism. In C++, if a longjmp jumps over stack frames that hold objects with non-trivial destructors, the behaviour is undefined, because those destructors never run [S020]. C++ has its own answer to that problem, exceptions plus destructors, which you will meet in lesson four and lesson eleven.

One related topic, mixing C and C++ object files in one program with `extern "C"`, has its own lesson later in the course, lesson thirteen.

## nullptr and brace initialisation

Now two small habits that change a lot.

In C a null pointer is written NULL or simply zero. C++11 added a dedicated literal, `nullptr`. It has its own type, and that type converts only to pointer types, never to integers. The Core Guidelines rule ES.47 says simply: use nullptr rather than zero or NULL [S001].

Why does it matter? Because C++ has overloading, which you will study properly in lesson three. Suppose there are two functions with the same name f, one taking an int and one taking a char pointer. If you call f with the argument zero, the compiler picks the int version, because zero is an integer first and a null pointer only second. If you call f with nullptr, only the pointer version can match [S001]. The lesson's worked example prints exactly that: the call with zero reports the int overload, and the call with nullptr reports the char pointer overload. The macro NULL is deliberately left out of that example, because different compilers and libraries define it differently, so a call with NULL might pick the int version or might even be rejected as ambiguous. With nullptr there is no such doubt.

The second habit is initialising with braces. In C++ you can initialise practically anything with curly braces: a plain int, a struct, or a whole container, such as a vector initialised with the numbers one, two and three [S004]. That uniformity is nice, but the important part is what braces refuse to do. In C, "int a equals 3.5" compiles and silently stores three. Write the same thing with braces, "int b, brace, 3.5, brace", and C++ rejects it as a narrowing conversion. Narrowing means a conversion that may lose information, such as double to int, or int to char. Core Guideline ES.23 prefers brace initialisation precisely because it rejects narrowing [S001].

What exactly happens depends a little on the compiler. GCC diagnoses narrowing inside braces by default. For a constant like 3.5 it is a hard error, and in other cases it is a warning, and the warning flag `-Wnarrowing` is part of `-Wall` [S032]. So braces are not a matter of taste. They turn a silent C truncation into a compile-time diagnostic.

## constexpr instead of macros, enum class instead of enum

Every C programmer writes "hash define SIZE 10". In C++ the replacement is a typed constant: "constexpr int size equals 10" [S004]. The Core Guidelines are direct about it. ES.31 says don't use macros for constants or functions, and Con.5 says use constexpr for values that can be computed at compile time [S001]. The differences are practical. A constexpr variable has a type. It obeys scope and namespaces, so it cannot clash with a name in someone else's header. And it is visible in the debugger. A macro, by contrast, is text pasted by the preprocessor before the compiler has seen a single type.

Function-like macros are worse. Picture the classic macro SQUARE of x, defined as x times x. Call it with one plus two. The preprocessor pastes the text, so you get one plus two times one plus two. Multiplication binds tighter than addition, so the result is one plus two plus two, which is five, not nine. That is our own illustration of the warning in ES.31. Now write a constexpr function called square that takes an int x and returns x times x. When you call it with one plus two, it receives the value three, computes nine, and, because it is constexpr, it can still be evaluated at compile time [S001]. The lesson's worked example even checks that with a static assertion that square of three equals nine. So you keep the "free at run time" property of the macro and lose the precedence trap.

Enumerations get the same treatment. A plain C enum dumps its constants into the surrounding scope, and they behave like ints. C++ offers `enum class`, and Core Guideline Enum.3 says to prefer it [S001]. Its enumerators are scoped, so you write Color colon colon Red, and two different enums can both have a Red without clashing. And they do not convert implicitly to int. If you really need the number, you say so with a `static_cast` to int [S001]. In the worked example, an enum class Color has Red and Green, and printing the static cast of Green gives one. Assigning a Color straight to an int would be a compile error.

There is also a quiet difference even for plain enums. In C, before C23, enumeration constants have type int. In C++ they have the type of the enumeration itself [S020].

## auto and range-based for

The last part is about writing less, and writing it more safely.

C++ types can get long. An iterator into a map from int to a list of strings has a type name that fills half a line. The keyword `auto` tells the compiler to deduce the variable's type from its initialiser, so "auto i equals m dot begin" is enough [S004]. Please do not confuse this with dynamic typing. The type is still fixed at compile time. You just did not have to spell it.

The second tool is the range-based for loop. Instead of an index loop from zero to size, you write "for auto and num colon v", and the loop visits every element [S004]. That removes the off-by-one errors that index loops invite. It also sidesteps a classic C-flavoured warning. In the index loop "k less than v dot size", k is a signed int and size returns an unsigned value, so you are comparing signed with unsigned, and Core Guideline ES.100 says don't mix signed and unsigned arithmetic [S001].

Now, choose the loop variable on purpose, because there are three spellings and they mean different things. "auto and x" declares a reference, which is another name for each element in turn, so writing to x changes the container. References are the topic of the next lesson. Plain "auto x" declares a fresh copy of each element, so any change to x is thrown away at the end of the iteration. And "const auto and x" reads each element without copying it and without being allowed to change it. A check question in this lesson tests exactly that: a vector holding one, two, three, a first loop that doubles plain-auto copies, and a second loop that adds one through references. The first loop changes nothing, the second changes the elements, so the vector ends up holding two, three and four.

One more limit. A range-based for loop works on a C array whose size the compiler can see, for example an array declared in the same scope. It does not work on a pointer that arrived as a function parameter, because array-to-pointer decay has thrown the size away. The Core Guidelines list that decay as one of the type-safety holes in the language, in rule P.4 [S001]. Standard containers, which come in lesson seven, do not decay.

A short practical tip to finish. From day one, compile your C++ with a standard flag such as dash std equals c++20, plus `-Wall`, `-Wextra` and `-pedantic` on GCC or Clang. The pedantic flag reports GNU extensions that are not ISO C++, for example variable-length arrays, and remember that `-Wall` does not actually mean all warnings [S019].

## Putting it together: porting a C snippet

Let us retell the first worked example of the lesson, because it ties the ideas together. The C original allocates ten ints with malloc and relies on the implicit void pointer conversion. A C++ compiler refuses that.

The literal port keeps malloc but adds a `static_cast` to int pointer. It then checks the result against nullptr, fills the ten slots with the numbers zero to nine, and frees the block. That compiles and works, and it is a reasonable first step when you are moving a large C code base.

The idiomatic port drops malloc entirely. It creates a standard vector of ten ints, fills it with zero to nine using a standard algorithm, and sums the elements with a range-based for loop. The vector allocates its own memory and releases it on its own. There is no free to forget. The program prints the sum, forty-five, and as a bonus it prints sizeof of a character literal, which in C++ is one. In C it would have been the size of an int.

So a sensible order for porting real C code is the order of this lecture. First let the C++ compiler, with warnings switched on, show you every line it refuses, and fix those. Then go looking on purpose for the silent differences, because no compiler will point at them: character literals inside sizeof, const variables in headers, and any setjmp or longjmp [S020]. Only after that start modernising, with nullptr, braces, constexpr, enum class and containers.

## Recap

C is not a subset of C++: implicit conversions from void pointers, C++ keywords used as names, empty parentheses with arguments, and jumps past initialisations are all rejected [S003, S020]. Worse, some code compiles in both languages with a different meaning, such as sizeof of a character literal and the linkage of a const at file scope [S020]. Use nullptr for null pointers and brace initialisation, which catches narrowing conversions [S001, S032]. Replace hash-define constants and function-like macros with constexpr, and plain enums with enum class [S001, S004]. And use auto for long type names and range-based for loops for whole containers, choosing reference, const reference or copy deliberately [S004, S001].
