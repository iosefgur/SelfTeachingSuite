---
id: L07
title: "API design and structural patterns"
minutes: 18
sources: [S004, S005, S006, S013, S014, S015, S026, S027]
---
## An interface is a contract

Welcome to lecture seven. Today we move from language features to design. An interface is a contract that usually lives longer than the code behind it. Once other people call your function, its signature is hard to change, so it pays to make that signature say as much as possible. In the earlier course you learned RAII and smart pointers. Today you use them to let a function signature say who owns what. Then we add small types that stop arguments from being mixed up, we decide how errors cross an interface, and we hide implementation details with the pimpl idiom. The second half of the lecture covers four structural patterns that all wrap one object inside another: adapter, decorator, bridge and proxy.

If you come from C, think of how much a C header leaves unsaid. A function that takes a pointer to a struct might borrow it, might free it, or might store it for later, and only the comment tells you which. Modern C++ lets the type itself carry that information.

## Ownership in signatures

The C++ Core Guidelines make the parameter type carry the lifetime contract [S013]. There are four shapes to remember.

The first shape is a reference or a raw pointer, for example a `draw` function that takes a const reference to a shape. This borrows. The caller keeps ownership, and the function just uses the object while it runs. The pointer form adds one piece of information: the argument may be null. The guidelines are firm that ownership is never transferred through a raw pointer or a reference; those are always non-owning [S013].

The second shape is a function that takes a `unique_ptr` by value. That is called a sink. The function takes ownership, and the caller has to move the pointer in explicitly, so the transfer is visible at the call site [S013].

The third shape is a function that takes a `shared_ptr` by value. It says: I will keep a share of this object's lifetime, perhaps by storing it in a member [S013].

The fourth shape is the return type. A factory that returns a `unique_ptr` gives ownership to the caller [S013].

Here is the practical rule that follows. Take smart pointers as parameters only when the function's job involves the lifetime of the object [S013]. A function that merely reads or modifies an object should take a plain reference or a const reference. Why not just pass a `shared_ptr` everywhere, to be safe? Because that forces every caller to own the object through a `shared_ptr`, even callers that keep it on the stack, and because copying a `shared_ptr` costs atomic updates of the reference count. So passing `shared_ptr` everywhere is not safer; it is only more restrictive and slower.

The guidelines add one subtle trap. Suppose there is a global `shared_ptr`, and you pass the object it points to into a function by reference. If that function, somewhere deep inside, resets the global pointer, the object dies while you are still using it. The fix is to take a local copy of the `shared_ptr` first, so that your copy keeps the object alive for the duration of the call [S013]. And a last small rule: give the result of an allocation to its owner at once, rather than holding a naked pointer for a while [S013].

## Strong types

The next guideline says: make interfaces precisely and strongly typed [S013]. Picture a function `discount` that takes two doubles, a price and a percentage. You can call it with the arguments the wrong way round and the compiler says nothing, because both are doubles. The result is silently wrong.

The cure is tiny. You define a struct called `Price` and a struct called `Percent`, each holding one double, each with an explicit constructor. The function now takes a `Price` and a `Percent`. Calling it with the percentage first and the price second does not compile, because there is no conversion between the two. And because the constructors are explicit, a call with two bare numbers is rejected too [S013]. At run time these wrappers cost nothing; they exist only for the type checker.

Notice what would not work: a type alias. If you write `using Price` equals double, then `Price` is just another name for double, and the swap compiles again. To get a distinct type you need a distinct struct. A generic version of the idea is a template called `NamedType`, which takes the underlying type and a tag type. The tag is never used for anything; it exists only so that each instantiation is a different type. Such an unused parameter is called a phantom type [S027].

Two related guidelines complete the picture: make every input explicit, and avoid non-const globals. Then a reader sees all of a function's dependencies in its signature [S013].

## Error contracts

How a function reports failure is also part of the interface. The guidelines say: throw an exception to signal that a function cannot do its job [S013]. And mark a function `noexcept` when it cannot throw, or when throwing would be unacceptable. Remember the consequence from lesson two: if an exception does escape a `noexcept` function, the program calls `std::terminate` [S013][S015]. The guarantee a function gives, whether no-throw, strong or basic, belongs in its documentation [S015].

There is a second style, called errors as values. The function returns a `std::variant` that holds either the result or an error object, and the caller uses `visit` to handle both cases. The failure path is now visible in the type, and the caller cannot ignore it by accident [S005]. C++23 standardises exactly this shape under the name `std::expected`, but in this course it is only a preview [S005].

The lesson's third example writes one parser in both styles. The variant version, `parse_port`, converts a string to a number with `from_chars`. If the text is not a number, or the number is outside one to sixty-five thousand five hundred and thirty-five, it returns a `ParseError` with a message. Otherwise it returns the integer. The main function feeds it three inputs. Eight thousand and eighty prints as a port. The word "http" prints "not a number". And seventy thousand prints "out of range". The throwing version simply calls the variant version and, if it finds an error inside, throws an `invalid_argument` exception. So the call with four hundred and forty-three prints the number, and the call with "abc" ends in the catch block, which prints the exception message.

Which style should you choose? The variant forces every caller to deal with both outcomes right at the call site. The exception keeps the happy path short and lets a caller several levels up handle the failure [S005][S013][S015]. As a rule of thumb, exceptions suit errors that the immediate caller cannot handle, and error values suit expected, local failures, such as parsing user input [S005][S015].

## Pimpl, the compilation firewall

Here is a cost of C++ that C programmers often meet with surprise. To use a class, a caller must see its size and layout, which means its whole definition, private members included. So when you edit a private member, every file that includes the header must recompile [S014].

The pimpl idiom, short for pointer to implementation, breaks that dependency. You move the private part into a struct called `Impl`. The header only forward-declares it, and the class holds a `unique_ptr` to it. The header now shows only the public interface and needs fewer includes. Herb Sutter reports that in one project, applying this to a few widely included classes roughly halved the build time [S014].

Now the rule that trips everyone. The `unique_ptr` must delete the `Impl`, and its deleter needs `Impl` to be a complete type at the point where the deleter is instantiated. If you let the compiler generate the destructor in the header, or write it as equals default inside the class, then it is generated in every file that destroys the object, and in those files `Impl` is still incomplete. The build fails with an incomplete type error [S014]. The fix: declare the destructor in the header, and define it in the source file, after `Impl` has been defined. Equals default is perfectly fine there; what matters is where it is written. The same applies to the move operations, because move assignment has to destroy the old `Impl` [S014].

The lesson's second example shows this layout. A `Widget` class has a name and a vector of values, both hidden inside `Impl`. The constructor creates the `Impl` with `make_unique`. The destructor and the two move operations are declared in the header part and defaulted in the source part. The program adds three and four, moves the widget into a new variable, and reports "sensor: 2 values, sum 7". If you now add a member to `Impl`, only the widget's own source file recompiles. You also decide what goes into `Impl`: only the private data, all private members, or everything [S014].

Pimpl is not free. Each object costs one extra heap allocation, every access goes through one extra indirection, and copying needs a hand-written deep copy [S014]. Library authors also use pimpl for a second reason: binary compatibility. Private members affect the size and layout of an object, so hiding them in `Impl` lets a library change its implementation without breaking clients compiled against an earlier version [S026]. But this holds only while the public class itself stays unchanged, meaning its size, its virtual functions and its inline functions [S026].

## Four ways to wrap an object

Now the structural patterns. Adapter, decorator, bridge and proxy all put one object in front of another. Structurally they look alike. What separates them is intent [S004][S006].

The adapter converts an existing interface into the interface a client expects. The lesson's fourth example has a legacy C-style function, `legacy_write`, which takes a tag, a numeric level and a C string, and which we are not allowed to change. Clients, however, expect a C++ `Logger` interface with `info` and `error` methods. The adapter, `LegacyLogger`, implements `Logger`, stores the tag, and forwards `info` as level one and `error` as level three to the legacy function. One detail in it is worth remembering: a `string_view` is not guaranteed to be null-terminated, so the adapter first copies it into a `std::string` before handing a C pointer to the old function. A function called `run_job` takes the logger by reference, so it only borrows it, and prints a started line and a "disk full" error. The guidance here is to prefer an object adapter, which holds the adaptee, over a class adapter, which inherits from it, because inheriting couples you to the adaptee's whole interface [S004]. And in modern C++, when the target interface is a single function, a lambda is often the whole adapter; the example ends with a lambda that wraps the legacy call at level two [S005][S006].

The decorator keeps the same interface and adds behaviour. Decorators can be stacked, and the order of the stack changes the result. A decorator composes: it holds the wrapped object, typically as a `unique_ptr` to the interface. It does not inherit from the concrete class it decorates [S004][S006]. The fifth example makes this concrete. There is an interface `TextSource` with one method, `text`. A `Literal` returns a fixed string. Three decorators each wrap another source: `UpperCase` converts to capitals, `Trim` removes spaces at both ends, and `Prefix` puts a prefix in front. The input is the word hello with two spaces on each side. Stack number one applies upper case first, then trim, then the prefix "greater-than, space", and prints the prefix followed by HELLO in capitals with no stray spaces. Stack number two applies the prefix first and trims afterwards. Now the trim sees the prefix at the start, so it cannot remove the inner spaces, and the result keeps three spaces between the prefix and a lower-case hello. Same three kinds of pieces, different order, different output. Each decorator is a `TextSource` and has a `TextSource`, and none of them inherits from `Literal` [S004][S006]. That is why a decorator can wrap any implementation.

The bridge separates an abstraction from its implementation so that the two hierarchies can vary independently. Think of shapes on one side and renderers on the other: circles and squares, vector rendering and raster rendering. Without a bridge you would need a class for every combination; with a bridge, each shape holds a pointer to some renderer [S004]. Pimpl is the degenerate form of bridge. There is exactly one abstraction and one hidden, concrete implementation, with no alternatives, and it is chosen for build isolation rather than for variation [S004][S014].

The proxy keeps the same interface and controls access to the real object. A virtual proxy creates the real object lazily, a remote proxy forwards calls over a network, and a protection proxy checks permissions before passing a call on [S004]. The sixth example is a virtual proxy. A `DiskImage` prints "loading" in its constructor, standing in for an expensive file read. A `LazyImage` implements the same `Image` interface but only stores the path. The first time someone calls `draw`, it creates the real `DiskImage` and then forwards to it. The program builds a gallery of two lazy images and prints "gallery ready" without loading anything. It then draws the first image twice. You see one loading line and two drawing lines, and the second image is never loaded at all. One warning: this proxy is not thread-safe. If two threads called `draw` at once, they would race on the pointer to the real image; lessons ten and eleven show the fixes.

A quick exercise for the ear. A client expects temperatures in Celsius through one interface, and you have a sensor class with a different interface that reports Fahrenheit. A wrapper converts one to the other. Which pattern is it? It is an adapter, because the point is to change the interface into the one the client expects [S004].

Across all four patterns the modern style is the same: hold the wrapped object by `unique_ptr`, which makes ownership clear and lets you follow the rule of zero, instead of the raw owning pointers you find in older catalogues [S004][S005][S013].

## Recap

A signature carries ownership: references and raw pointers borrow, a `unique_ptr` taken by value is a sink, and a `shared_ptr` parameter is only for functions that share the lifetime. Strong types with explicit constructors turn swapped arguments into compile errors at no run-time cost. For errors, throw when the job cannot be done, mark `noexcept` what cannot fail, or return a variant of result and error when failure is expected and local. Pimpl hides private members behind a `unique_ptr` to `Impl`, and the destructor and move operations must be defined where `Impl` is complete. Finally, adapter converts an interface, decorator adds stackable behaviour behind the same interface, bridge lets two hierarchies vary independently with pimpl as its degenerate form, and proxy controls access to the real object.
