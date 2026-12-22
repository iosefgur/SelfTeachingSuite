---
id: L13
title: "Compilation model & interoperating with C"
minutes: 19
sources: [S001, S002, S007, S009, S012, S013, S016, S020, S021, S023]
---
## The familiar model, with new rules

Welcome to lesson thirteen. Today we look at how C++ programs are built from separate files, and at how C++ and C code live together in one program. For a C programmer this is familiar ground with a few new rules on top. Most real C++ projects contain some C, whether it is a system API, a legacy library, or a plugin interface. So knowing exactly what `extern "C"` does, and what it does not do, pays off quickly.

The lecture has five parts. First, translation units and the One Definition Rule. Second, what may go into a header. Third, `extern "C"` and name mangling. Fourth, calling in both directions: from C into C++ and from C++ into C. And fifth, a look at C++20 modules.

## Translation units and the One Definition Rule

You know the C model. Each source file, together with the headers it includes, is compiled on its own, and the linker matches up the symbols afterwards. C++ keeps that model. A translation unit is a source file after preprocessing [S013]. For ordinary functions and variables, the rule is the C rule: exactly one definition in the whole program. If there are two, you usually get a linker error [S013].

The One Definition Rule, the ODR, adds a second category of entities. Class types, enumerations, templates, inline functions and, since C++17, inline variables may be defined in several translation units. That is precisely why they can live in headers. But there is a condition: every one of those definitions must be token-for-token identical, with the same meaning [S013]. One detail worth remembering is that member functions defined inside the class body are implicitly inline [S013].

What happens if you break that rule? The standard calls the program "ill-formed, no diagnostic required". In plain words: the compiler and linker are not obliged to tell you. Suppose one source file defines a struct called `Config` with a single bool flag, and another source file defines a different struct, also called `Config`, with a string name followed by a bool flag. The program typically links without complaint and then behaves unpredictably, because the two files disagree about where `x` lives [S013]. This is one of the nastiest bugs you can have, because nothing points to it.

The fix for types and helper functions that are meant to be private to one file is an unnamed namespace. Everything inside it has internal linkage. It is the C++ replacement for the C habit of marking file-local functions `static` [S013, S016].

One more difference from C. A `const` variable at namespace scope has internal linkage in C++, whereas in C it has external linkage. So a line defining a constant integer N equal to ten in a header does not produce duplicate symbols when many files include it [S020].

## What goes in headers

The Core Guidelines turn the ODR into practical rules for source files [S001]. Rule SF.2 says headers must not contain definitions of non-inline functions or objects. If you put an ordinary function body, say a function `half_of` that halves its argument, in a header, you get multiple-definition link errors as soon as two files include it, exactly as in C [S001, S013]. Rule SF.7 says: no `using namespace` at global scope in a header, because it leaks into every file that includes the header [S001]. Rule SF.8 says: use include guards. The `pragma once` directive is common, but it is not standard [S001].

So what is allowed in a header? Class definitions, inline functions, templates, and inline or constexpr variables [S013].

Templates deserve a special word, because they trip up almost every C programmer at least once. A template's definition must be visible wherever it is instantiated, so its body normally goes in the header. If you declare a template in the header and put the definition in a source file, as you would with an ordinary function, you get "undefined reference" link errors. There is a way around it: the source file explicitly instantiates every type that will be used, for example a widget of int, and the header declares that instantiation `extern template` [S023]. But the usual answer is: put template bodies in headers.

Default arguments belong on the declaration in the header. If you repeat them on the definition in the source file, that is a redefinition error [S021].

And static data members. Before C++17, a static const int member declared in a class needed a separate out-of-class definition as soon as it was odr-used, for example when it was bound to a const reference parameter. Since C++17 you declare it `inline` or `constexpr`; static constexpr members are implicitly inline, so one definition exists for the whole program [S013].

The third worked example shows this. A struct called `Config` has a static constexpr int `max` equal to eight. There is also a namespace-scope inline constexpr int `limit` equal to sixty-four. A function `show` takes a name and a const reference to an int, which is what odr-uses the constant, and prints "name equals value". Main calls it twice, and the output is "max = 8" and then "limit = 64". Both constants could live in a header included by any number of files [S013].

## extern "C": linkage, not language

Now the third part. C++ mangles function names. The symbol the compiler emits encodes the parameter types, so that overloads of the same name end up with different symbols. A C compiler does not do this. So if C++ code declares a C library function without any help, it asks the linker for a mangled name that the C object file simply does not contain. And the error appears at link time, not at compile time [S002]. Your code compiles cleanly, and then the linker complains about an undefined reference. If you ever see that for a function you know exists in a C library, think of a missing `extern "C"`.

`extern "C"` changes the language linkage of a declaration. That covers the calling convention and the naming, so that the symbol matches what a C compiler would produce [S012]. It is just as important to know what it does not do, and there are five points [S012]. It does not compile the body as C; the body is still C++, and may use `std::cout`, classes and everything else. It does not allow overloading, because there is only one C symbol per name. A namespace does not help: an `extern "C"` function with the same name declared in two different namespaces is the same function. The braces of an `extern "C"` block do not create a scope. And members of classes declared inside such a block keep C++ linkage.

Because `extern "C"` is not valid C, a header shared by both languages hides it behind the macro `__cplusplus`, which only C++ compilers define [S012, S002]. The pattern looks like this when spoken. The header has its normal include guard. Then, if `__cplusplus` is defined, it opens an `extern "C"` block. Then come the plain C declarations, for example a function `c_add` taking two ints, and a function `run_callback` that takes a function pointer and an int. Then, again if `__cplusplus` is defined, it closes the block. A C compiler sees only the declarations; a C++ compiler sees them wrapped in C linkage. And for a C header you cannot edit, you can wrap the include directive itself inside an `extern "C"` block [S002].

## Calling in both directions

Now let us call across the boundary, first from C into C++. C has no member functions and no overloading. So you give it named `extern "C"` wrapper functions [S002]. To call a member function, you write a wrapper that takes a pointer to the object plus the arguments, and calls the member through the pointer. To expose an overloaded function `print`, you write one wrapper per overload with a distinct name, such as `log_int` for the int version and `log_double` for the double version. On the C side, the class is just an opaque pointer.

There is one trap with inheritance. C cannot perform the pointer adjustments that converting between base and derived pointers may need. So convert a derived pointer to a base pointer in C++, before handing it to C. And never go from a derived pointer to a `void` pointer and then to a base pointer, because the base part of the object may live at a different address [S002]. The FAQ also lists two practical prerequisites for mixing the languages: compile `main` with the C++ compiler, and let the C++ compiler drive the link [S002].

Only simple C-compatible structs should be shared field by field with C: no virtual functions, no base classes with virtual functions, and all data members with the same access [S002].

Now the other direction, from C++ into C. You declare the C functions with C linkage, normally through the dual-use header, and then you wrap the C interface in C++ in the calling code. That is Core Guideline CPL.3 [S001]. The typical wrapper uses RAII. You hold the C handle in a `std::unique_ptr` with a custom deleter, and the deleter calls the C close function. Then the close runs on every exit path, including when an exception is thrown [S007].

The second worked example shows that wrapper. It simulates a small C library inside an `extern "C"` block: a struct called `c_handle` with a usage counter, and three functions. `c_open` resets the counter, prints "open" and returns a handle. `c_use` increments the counter and returns it. `c_close` prints "close". On the C++ side, a small function object called `Closer` has a call operator, marked `noexcept`, that calls `c_close`. A type alias defines `Handle` as a unique pointer to `c_handle` with `Closer` as its deleter. In `main`, a handle is created from `c_open`; if it is null the program returns one; otherwise it prints "use" followed by the result of `c_use`. Main never calls `c_close` itself. The output is "open", then "use 1", then "close", printed by the unique pointer's destructor at the end of `main` [S007, S001].

Callbacks are the last piece. Many C APIs, such as `qsort`, take a function pointer. A lambda without captures converts to a plain function pointer, so you can pass it directly. A lambda with captures cannot be converted [S009]. If your callback needs state, pass that state through the API's `void` pointer user-data parameter instead.

The first worked example combines these ideas in a single file. An `extern "C"` block defines `c_add`, which returns the sum of two ints, and `run_callback`, which simply calls the function pointer it was given with the given value. Both bodies are ordinary C++. Main prints "c_add: 5" for two plus three, and then passes a captureless lambda that prints "callback:" followed by its argument, together with the value seven. The output is "c_add: 5" and "callback: 7" [S012, S009]. One honest footnote from cppreference: strictly speaking, the standard treats function types with C linkage and with C++ linkage as different types, but in practice all major compilers treat them as the same, and that is what this example relies on [S012].

Before we leave the C boundary, here is a short way to diagnose the three link errors you are most likely to meet in mixed projects. If the linker says a function from a C library is undefined, although you are linking that library, suspect a missing `extern "C"` on the declaration, because the C++ side is asking for a mangled name [S002]. If the linker says a function is defined more than once, suspect an ordinary, non-inline function body sitting in a header that several files include [S001, S013]. And if the linker says a template function or member is undefined, suspect a template body that lives in a source file instead of the header [S023]. And remember the fourth case, the one with no error at all: two different definitions of the same class in two files, which links happily and then misbehaves [S013].

## Modules in C++20

The last part is modules. Headers work by textual inclusion. C++20 modules are an alternative [S013]. A module interface unit begins with the line `export module` followed by the module's name. Inside it, you mark with the keyword `export` whatever importers are allowed to see. Other files then write `import` followed by the module name [S013]. Names you do not export have module linkage, so two different modules can each have their own private function called `helper` without any conflict [S013].

The lesson's fragment describes a module named `hello`. It exports a function `greet` that returns the string "hello", and it also defines a function `helper` that returns "internal" but is not exported. In another file that imports `hello`, calling `greet` works, and calling `helper` is an error, because the name is not visible.

What changes for a C programmer? There are four points [S013]. First, named modules do not export macros. Importing `hello` gives you none of its defines. Header units, written as `import` followed by a header name in angle brackets such as iostream, do keep their macros. Second, legacy headers go into what is called the global module fragment: a line containing just the word `module` followed by a semicolon, then the include directives, and only then the `export module` line. Third, modules are orthogonal to namespaces. A module can export a namespace such as `mylib`, and names inside it are still qualified exactly as before. Modules do not replace namespaces. And fourth, C++23 adds `import std` for the whole standard library [S013].

## Common misconceptions

Here are the misconceptions this lesson targets. "`extern "C"` compiles the code as C": no, it changes linkage only, and the body is C++ [S012]. "`extern "C"` functions can be overloaded": no, there is one C symbol per name [S012]. "A namespace gives an `extern "C"` function its own symbol": no, it is the same entity in every namespace [S012, S016]. "A missing `extern "C"` is a compile error": it is usually a link error, because of name mangling [S002]. "Class definitions in headers violate the ODR": identical class definitions in many files are allowed [S013]. "The linker always catches mismatched definitions": for classes and inline entities, the violation needs no diagnostic [S013]. "Put template definitions in the source file like normal functions": that gives link errors unless you instantiate explicitly [S023]. "`import` brings in macros like `#include`": named modules do not [S013]. And "modules replace namespaces": they are independent of each other [S013].

## Recap

Ordinary functions and variables follow the C rule of one definition per program, while classes, templates, inline functions and inline variables may be defined in every file, as long as the definitions are identical; a mismatch is silent undefined behaviour [S013]. Headers hold declarations, class definitions, inline functions, templates and inline or constexpr variables, protected by include guards and free of global `using namespace` [S001, S013, S023]. `extern "C"` gives a declaration C linkage, which means no mangling and no overloading, and namespaces do not separate the names; guard it with `__cplusplus`, and remember that forgetting it shows up as a link error [S012, S002]. Expose C++ to C through `extern "C"` wrappers that take object pointers, wrap C APIs in RAII with a unique pointer and a deleter, and use captureless lambdas as C callbacks [S002, S001, S007, S009]. Modules use `export module` and `import`, export no macros, take legacy headers in the global module fragment, and leave namespaces as they are [S013].
