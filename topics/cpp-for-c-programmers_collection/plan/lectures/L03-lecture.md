---
id: L03
title: "Overloading, default arguments & namespaces"
minutes: 18
sources: [S001, S002, S012, S016, S017, S021, S022]
---
## Names in C and names in C++

Welcome to the third lecture. Today is about names: how many functions may share one name, how a function can be called with fewer arguments than it has parameters, and how to keep your names from colliding with everyone else's.

In C every name in a program is global and unique. That single fact produces a lot of familiar C style. Families of functions get suffixes, such as abs, labs and fabs. Libraries put a prefix on every public name, such as mylib underscore init. Private helpers get the keyword static so they stay inside one file. C++ has a dedicated tool for each of those situations, and at the end we will see why the tools change what the linker sees, which is the reason C code cannot simply call C++ functions.

There are five parts: overloading, default arguments, namespaces, unnamed namespaces as the replacement for file-static, and name mangling.

## Overloading instead of name suffixes

In C++, several functions may share the same name in the same scope, as long as the compiler can tell them apart by their parameter types [S017]. So instead of add underscore int and add underscore double, you write two functions both called add: one taking two ints and returning an int, one taking two doubles and returning a double. The lesson's first example calls add with one and two, which picks the int version and prints three, and then calls add with one point two and three point four, which picks the double version and prints four point six.

How does the compiler choose? At every call it performs overload resolution: it looks at the types of the arguments and picks the overload whose parameters match them best [S017].

Two situations are compile errors, and that is good news, because you find out at once rather than at run time [S017]. The first is a pair of overloads the compiler cannot tell apart. Overloads must differ in their parameters. Two functions named read_level that both take no parameters, one returning int and one returning a string, differ only in the return type, so they cannot coexist. The second is a call that matches no overload, or matches several equally well. That second case is called an ambiguous call.

Default arguments, which come next, can create exactly that ambiguity. Imagine one function trace taking a const char pointer with a default of an empty string, and another trace taking a bool with a default of false. A call to trace with no arguments matches both equally well, and the compiler rejects it [S022].

You have actually been using overloading since lesson one without naming it. Printing with standard cout and the double less-than operator works for ints, doubles and strings because each of those is a different overload of that operator. Operators get their own treatment in lesson eight.

## Default arguments

Here is a familiar C problem. A widely used function needs one more parameter. Either you change every caller, or you add a second function with an underscore ex suffix.

C++ offers default arguments. If you declare print as taking an int x and an int y with a default of four, callers may write print of one, and the compiler inserts the four at the call site [S022]. That last detail matters: the default is filled in where the call is compiled, not inside the function.

The rules are strict, and they are worth remembering one by one [S021, S022].

Defaults are trailing only. Once a parameter has a default, every parameter after it needs one too. And you cannot skip an argument in the middle: there is no call syntax that leaves a gap between two supplied arguments.

Declare the default once, in the declaration. Best practice is to put it in the header, not in the definition in the dot c p p file. Repeating it in both places, even with the same value, is a redefinition error. The lesson's second example shows this layout: the header declaration of print carries the equals four, and the definition below it does not repeat it. Calling print of one prints one and four, and calling print of one and nine prints one and nine.

Adding a default later is allowed. A later redeclaration in the same scope may add defaults for parameters that had none. If f is first declared with two int parameters and then redeclared with a default of seven for the second, a call to f of three becomes f of three and seven [S021]. The same worked example prints exactly three and seven.

A default may not refer to another parameter. Declaring b with a default equal to a is an error [S021].

Defaults are not part of the function's type. A function taking an int with a default of zero still has the type "function taking int, returning int". So if you take a pointer to it, every call through that pointer must supply the argument. Defaults do not travel through function pointers [S021].

And finally, the default expression is evaluated again at every call that omits it [S021].

There is one more twist with virtual functions, where the static type of the expression picks the default. That waits for lesson ten.

## Namespaces instead of prefixes

Every public name of a C library carries a prefix to avoid clashes. In C++ you put those names into a namespace instead. Inside "namespace mylib" you declare init and free, and callers write mylib colon colon init [S016].

Namespaces have a few useful properties [S016]. They can be reopened, so the same namespace can be extended in several files. Members can be defined outside the namespace block with a qualified name: you declare init inside the block, and later define "void mylib colon colon init" on its own. And since C++17 you can open nested namespaces in one go, writing a colon colon b colon colon c.

If typing the prefix gets tiring, there are two tools, and they are not equally safe [S016]. A using-declaration, such as "using mylib colon colon init", brings exactly one name into the current scope. A using-directive, such as "using namespace mylib", makes all names of that namespace visible to unqualified lookup. Note what the directive does not do: it does not prevent conflicts, it only postpones them to the place where you use the name.

For long names there is the namespace alias. Writing "namespace fs equals std colon colon filesystem" lets you say fs from then on [S016].

Now the rule that matters most in practice. Never write a using namespace directive at global scope in a header. That is Core Guideline SF.7, with the standard literals namespace as the one listed exception [S001, S016]. The reason is that every file which includes your header inherits the directive, and it may suddenly get name clashes or even a different overload chosen. Inside a dot c p p file, or inside a function, a using-directive only affects that file or that scope, which is much more contained.

One last piece of namespace machinery explains something you have seen already. When you write standard cout, double less-than, x, without any std prefix on the operator, how does the compiler find the right operator? Through argument-dependent lookup: function names are also looked up in the namespaces of the argument types. Since cout belongs to namespace std, the operators in std are considered [S016].

## Unnamed namespaces replace file-static

In C, helpers and globals that should be private to one source file are declared static. A file might have a static int counter and a static function bump that increments it.

In C++ the preferred replacement is an unnamed namespace: you write the keyword namespace, an opening brace with no name, and put the counter and bump inside. Members of an unnamed namespace have internal linkage, exactly like C's file-scope static [S016]. A bonus is that it works for types too. You cannot declare a struct static, but you can put a struct into an unnamed namespace, so all the file-private things live together in one place.

Keep unnamed namespaces out of headers. An unnamed namespace in a header gives every including source file its own private copy of everything inside it, which is almost never what you want. Core Guideline SF.21 says not to do it [S001].

There is a different tool with a similar name, the inline namespace. Members of an inline namespace behave as if they were members of the enclosing namespace. Libraries use this for versioning [S016]. Picture a namespace net containing one nested namespace with a newer function g and another nested namespace with an older g. When the newer one is marked as the inline namespace, a plain call to net colon colon g reaches it, while old code can still ask for the older one by its full nested name. The lesson's third example puts all three ideas together: it calls mylib init, which prints init; it calls lib f, which prints v2; and it calls the file-private bump twice and prints counter equals two.

## Why the linker sees different names

Now let us connect all this to the linker, because it explains a lot of puzzling error messages.

In C, the symbol in the object file is simply the function's name. So two functions called add in one program is a link error, full stop.

C++ needs several functions called add, and several functions called init in different namespaces, to coexist in one program. So the compiler encodes the parameter types and the namespace into the symbol it hands to the linker. This is called name mangling, and it gives every overload its own distinct symbol [S002, S012].

That is exactly what C code cannot call. A C compiler emits and expects the plain name. The bridge between the two worlds is `extern "C"`, which gives a function C language linkage: the C naming and calling conventions, and no mangling [S012]. The price follows directly. Because the symbol of an extern C function is just its name, extern C functions cannot be overloaded, and putting one inside a namespace does not give it a distinct symbol either [S012].

You will use this in lesson thirteen, on interoperating with C. For now remember the chain of reasons. Overloading needs mangling. Mangling means C cannot see C++ names. And extern C gives up overloading so that a function becomes callable from C.

## Six traps worth hearing twice

Before we put everything together, let us go back over the traps from today, because each of them catches C programmers in a slightly different way.

The first trap is believing that overloads can differ only by their return type. They cannot. The compiler chooses an overload by looking at the arguments of a call, and the return type is not an argument, so two functions with identical parameter lists are a compile error no matter what they return [S017]. If you really need two different result types, give the functions different names, or different parameters.

The second trap is a literal zero meeting an overload set. We saw it in lesson one. With one overload taking an int and another taking a pointer, a call with zero picks the int version, because zero is an integer before it is a null pointer. Writing nullptr sends the call to the pointer version [S001]. This is overload resolution doing exactly what it was asked to do, and it is the reason nullptr exists.

The third trap is the ambiguous call created by defaults. Two overloads that can both be called with no arguments at all, because every parameter has a default, make a call with empty parentheses ambiguous, and the compiler rejects it [S022]. When you add a default to one member of an overload set, check whether some call has just become ambiguous.

The fourth trap is repeating the default in the definition. It feels tidy and symmetrical, but a default argument may be given only once, and repeating it, even with the very same value, is a redefinition error [S021, S022]. Keep it in the header declaration, because that is what callers see, and the compiler inserts the default at each call site from the declaration it can see [S022].

The fifth trap is expecting defaults to follow a function pointer. They do not, because defaults are not part of the function's type. Through a pointer, every argument must be written out [S021]. The same is true when you store a function in a table of callbacks, a very C thing to do.

And the sixth trap is the convenient using namespace std at the top of a header. In a single source file it is a matter of taste. In a header, it silently changes name lookup in every file that includes that header, possibly years later and in someone else's code, which is why SF.7 forbids it [S001, S016].

Notice that most of these traps end in a compile error, not in wrong behaviour at run time. C++ name rules are strict, but they are strict at compile time, where problems are cheap to fix.

## Putting it together: porting a small C library

To close, picture a small C library with a header and one source file. The header declares mylib underscore init, mylib underscore free, and two functions mylib underscore print int and mylib underscore print double. The source file has a static counter and a static helper.

In C++, the header opens namespace mylib and declares init and free inside it. The two print functions become one overload set called print, one taking an int and one taking a double. If print should accept an optional width, the header declaration gets a trailing default argument, written once, only there. The header contains no using directive at all. The source file defines the functions with qualified names, and its counter and helper move into an unnamed namespace. Callers write mylib colon colon print, or, inside their own source file, bring in just that one name with a using-declaration. And if some C code must still call init, that one function is declared extern C, with a unique name and no overloads.

## Recap

Overloads share a name and must differ in their parameter types; overload resolution picks the best match, and an ambiguous call is a compile error [S017, S022]. Default arguments are trailing only, written once in the declaration, may be added by a later declaration, cannot use other parameters, and are not part of the function type [S021, S022]. Replace C prefixes with namespaces, prefer using-declarations, and never put using namespace at global scope in a header [S016, S001]. An unnamed namespace replaces file-scope static and belongs in source files, not headers, while inline namespaces version libraries [S016, S001]. And overloading requires name mangling, which extern C switches off, so extern C functions cannot be overloaded [S012].
