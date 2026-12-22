---
id: L10
title: "Generics and dispatch: templates, concepts and vtables revisited"
minutes: 18
sources: [S001, S002, S003, S004, S005, S007, S010, S011, S012]
---
## Where we are

Welcome to lecture ten. Yesterday we replaced the C++ class with structs, `impl` blocks and traits, and we left one question open: when you call a method through a trait, is that a template-style call resolved at compile time, or a virtual call through a table? The answer is that you choose, and today is about making that choice well. A C++ programmer brings a lot of useful intuition here, from templates, from C++20 concepts and from virtual functions, but each intuition needs a small correction.

There are five parts. First, generic functions, and the one big difference from templates, which is when the body is checked. Second, bounds, `where` clauses and generic types. Third, `impl Trait`. Fourth, `dyn Trait` and its vtable. And fifth, a rule of thumb for choosing between generics, trait objects and enums.

## Generic functions: compiled like templates, checked differently

Picture a function called `largest`. It has a type parameter `T`, with the bounds `PartialOrd` and `Copy`, takes a slice of `T` and returns a `T`. Like a C++ function template, a Rust generic function is monomorphized: the compiler generates a separate copy of the function for each concrete type it is used with. So generic code runs as fast as code you would write by hand for each type. That is the zero-cost part. The price is the same as in C++: more machine code [S001][S005].

The difference lies in when the body is checked [S001]. A C++ template is checked properly only when it is instantiated with concrete types, so an error in the body shows up only for the types that trigger it, often deep inside a long instantiation trace. C++20 concepts improve this for the interface: they constrain what callers may pass, and a failed constraint is reported at the call site.

Rust goes further. It type-checks a generic body once, at the definition, against its bounds. The body may use only what the bounds promise. Take a function `sum` with a type parameter `T` and no bounds at all, which simply returns a plus b. Rust rejects it with error E0369, cannot add `T` to `T`, even if the only calls in the entire program pass integers. The body uses addition, and nothing promised that a `T` can be added. The fix is to add the bound that `T` implements `Add`, with an output of type `T`. On the other side, a caller whose type does not satisfy a bound gets error E0277 at the call site; for example, calling `largest` with a type that implements neither `PartialOrd` nor `Copy`. That second error feels much like a concept failure in C++.

So traits and concepts have a similar purpose, but a different checking model. Microsoft's comparison table describes them as having nearly identical intent [S004]. That is true for the intent. It is not true for the checking, and the common misconception that Rust generics are checked only when used, like templates, is exactly backwards [S001].

## Bounds, where clauses and generic types

Bounds can be written inline, inside the angle brackets, such as `T` colon `Display` plus `Clone`. When the list gets long, you move it into a `where` clause after the signature. That clause is the Rust spelling of what C++ expresses with a `requires` clause or with `enable_if` [S004][S005].

Structs and enums can be generic too. A pair with two fields of type `T` is written as a struct `Pair` of `T`. And you can write an `impl` block that adds methods only when `T` qualifies, for example only when `T` implements `PartialOrd`. That is like a constrained member function in C++: the method simply does not exist for pairs whose element type cannot be compared [S005].

Rust also has const generics, where a parameter is a compile-time value rather than a type. A ring buffer with an element type `T` and a constant `N` of type `usize` is the analogue of a C++ template with a `size_t` parameter. Const generics have been stable since Rust 1.51 [S012].

What Rust deliberately leaves out is specialization and SFINAE trickery. There is one implementation per pair of trait and type, and the compiler checks that implementations do not overlap [S007].

The lesson's first example shows all of these. `largest` starts with the first element and walks the slice, keeping the biggest value it has seen; it needs `PartialOrd` to compare and `Copy` to take elements out of the slice by value. Main calls it with integers, with floating point numbers and with characters, and it prints nine, one point five, and the letter z. One function body, three monomorphized copies. A second function, `sum_all`, uses a `where` clause to require that `T` can be added to give a `T`, can be copied, and has a default value. It starts from the default, which is zero for numbers, and adds every element. Called with one, two and three it prints six; called with a half and a quarter it prints zero point seven five. Finally a `Ring` struct takes an element type and a constant `N`, and holds an array of `N` slots. Its `show` method, available when the elements implement `Display`, turns each slot into a string and prints the number `N` followed by the slots joined with commas. For a ring built from seven, eight and nine it prints "three slots", then seven, eight, nine. Notice that `N` is used inside the method as an ordinary value; the compiler worked it out from the array length.

## impl Trait: static dispatch with an unnamed type

The keyword combination `impl Trait` appears in two positions, and it means slightly different things in each [S001][S005].

In argument position, a function such as `print_all` that takes items of type `impl Iterator` of thirty-two bit integers is just shorthand for a generic parameter with that bound. It is still monomorphized.

In return position, a function such as `evens` that returns `impl Iterator` of thirty-two bit integers returns exactly one concrete type, but a type the caller cannot name. The caller only knows that it is some iterator over integers. This is how you return closures and iterator chains, which have unnameable types, without boxing them; we use it a lot in lesson twelve. It is the Rust counterpart of an `auto` return type in C++. But there is a catch. Since it is one hidden concrete type, you cannot return a dog from one branch and a cat from another, even if both implement the `Animal` trait. The two branches have different types, and the compiler reports error E0308, mismatched types. That case needs a box of `dyn Animal` [S005].

A note on editions only, not for testing in depth: in edition 2024, a return-position `impl Trait` automatically captures all the generic parameters in scope, lifetimes included, and a new `use` syntax with angle brackets narrows that list when you need to [S011].

## dyn Trait: an explicit vtable

Now dynamic dispatch. A trait object, written as a reference to `dyn Shape` or as a box of `dyn Shape`, erases the concrete type and dispatches at run time [S001][S005].

It is worth being precise about how this is laid out, because it differs from C++. A trait object is a fat pointer: one pointer to the data, and one pointer to a vtable for that particular pair of type and trait [S010][S001]. A C++ polymorphic object carries its vtable pointer inside the object, in every single instance, whether or not anybody ever calls a virtual function on it. In Rust, plain structs carry no vtable pointer at all. You pay for the table only at the place where you erase the type. That clears up another common misconception: a struct does not carry a vtable pointer just because it implements a trait [S010].

The cost of a `dyn` call is an indirect call, which the optimizer usually cannot inline [S005]. And the familiar C++ container of polymorphic objects, a vector of `unique_ptr` to a base class, becomes in Rust a vector of boxes of `dyn Shape` [S004].

Not every trait can be used this way. Only dyn-compatible traits can; the older name for this property was object safe. The reason is mechanical. A vtable holds one function pointer per method. A method that returns `Self` cannot go into a vtable, because the caller does not know which concrete type, or what size, would come back. A method with its own type parameters cannot go in either, because it would need one entry per possible type. Using a trait with such a method as `dyn` is error E0038. If the rest of the trait is useful behind a vtable, you can exclude the offending method by adding the clause `where Self: Sized` to it; it then simply is not callable through the trait object [S010].

Since Rust 1.86 there is also trait upcasting: if `Animal` is a supertrait of `Pet`, a box of `dyn Pet` can be converted into a box of `dyn Animal` [S012].

The lesson's second example puts both kinds of dispatch side by side. A `Shape` trait has a required `area` method and a default `name` method that returns the word "shape". A `Square` holding its side implements both, with a name that includes the side length. A `Circle` holding its radius implements only `area`, using three as the value of pi to keep the output short, and keeps the default name. A function `print_static` takes a reference to `impl Shape`. The compiler makes one copy of it for squares and another for circles, and each copy calls the right methods directly. Main calls it with a square of side two, which prints "square 2" and an area of four, and with a circle of radius one, which prints "shape" and an area of three. Then main builds a vector of boxes of `dyn Shape`, holding a square of side one and a circle of radius two, and passes it to a function `total`. There is only one copy of `total`, and each area call goes through the vtable. It prints a total of thirteen: one for the square and twelve for the circle. Finally a loop over the vector prints each name through the vtable: "square 1" and "shape".

## Generic, dyn or enum?

How do you choose? Comprehensive Rust and Microsoft's training both frame this as three kinds of polymorphism [S002][S003].

Use generics or `impl Trait` when the concrete type is known at compile time, especially on hot paths. That is the template case. Use `dyn Trait` when the set of types is open, for example plugins or types supplied by your users, or when you need a collection that holds different types at once. That is the virtual function case. And use an enum with a `match` when the set of variants is closed and known in advance. That is the case where C++ would use a `std::variant` with `std::visit`, and it is the subject of the next lecture.

Microsoft's first case study carries a warning that is worth repeating to every C++ team. Do not translate every class hierarchy one to one into boxes of `dyn Trait`. A closed hierarchy is usually better as an enum. Their fifth case study shows the situations where trait objects really are the right answer [S003].

## Four situations worked through

Let us finish with four situations in the same spirit as the lesson's check questions, each training a different reflex. They use different examples from the questions, which are yours to work out.

The first situation is an unbounded function. A colleague writes a Rust function `diff` with a type parameter `T` and no bounds, whose body subtracts one argument from the other, and points out that the equivalent C++ template compiles and works for two `int` values. Both observations are correct, and the difference is the point of today. The C++ template body is compiled only when it is instantiated, so an error would appear only for a type with no minus. Rust checks the body once, against the declared bounds, and an unbounded `T` promises no subtraction, so the definition itself is rejected with error E0369 [S001]. The fix is to state the promise with a `Sub` bound from `std::ops` [S005]. Once it is written, every caller who passes a type without subtraction gets a clear error at the call site.

The second situation is a factory. `Square` and `Circle` both implement `Shape`, and a function takes a number and must return `impl Shape`: a square for one value and a circle otherwise. Return-position `impl Trait` stands for one concrete type that the function chooses, so two branches with two types cannot be unified, and the compiler reports error E0308. A generic parameter does not help, because it is chosen by the caller. When the concrete type is decided at run time, you need a trait object, and each branch boxes its value [S005].

The third situation is a trait with a method that returns `Self`. A `Prototype` trait has a `duplicate` method that takes `&self` and returns `Self`. As soon as anyone writes `dyn Prototype`, the compiler reports error E0038. Through a vtable, the caller does not know which concrete type would come back, nor how large it is. One remedy is to opt that method out of the vtable with `where Self: Sized`; another is to return a box of a trait object instead [S010].

The fourth situation is a plugin port. A C++ text editor keeps a vector of `unique_ptr` to a `Command` base class, and extensions may add new command classes. That is an open set, so this is the trait object case: define a trait, implement it for each command type, and store them as a vector of boxes of `dyn Command` [S004]. An extension writes a new type and the host does not change. If the set of commands had been fixed and private, an enum would have been the better choice.

## Recap

Generic functions are monomorphized like templates, so they cost nothing at run time but produce more code, and unlike templates they are type-checked once against their bounds, so an unbounded operation in the body is error E0369 and a caller's missing bound is error E0277. Bounds go inline or in a `where` clause, generic types can add methods only for qualifying parameters, and const generics take compile-time values. `impl Trait` means static dispatch with an unnamed type, one concrete type even in return position, while `dyn Trait` is a fat pointer with a vtable that only dyn-compatible traits can use, error E0038 otherwise. Choose generics when the type is known at compile time, `dyn` when the set of types is open, and an enum when it is closed.
