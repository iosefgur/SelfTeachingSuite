---
id: L10
title: "Inheritance, virtual functions & vtables"
minutes: 18
sources: [S001, S002, S006, S017, S021, S022, S028, S029, S030, S032]
---
## Where we are

Welcome to the lecture on inheritance, virtual functions and vtables. Many C programmers expect this to be the most foreign part of C++. In fact it is probably the most familiar, because if you have read or written kernel-style C, you have already built a virtual function table by hand. Today we start from that C pattern and watch the compiler take it over.

There are six parts. First, the C ops table and the C++ vtable. Second, the keywords `virtual`, `override`, `final` and pure virtual. Third, virtual destructors. Fourth, slicing. Fifth, a surprise about default arguments on virtual functions. And sixth, devirtualization, which is how compilers sometimes remove the cost of a virtual call.

## The vtable you already wrote in C

Kernel-style C code models "objects with behaviour" using function pointers. The simplest form stores a function pointer in every object. Picture a struct `Worker` with an integer `stress` and a function pointer `work` that takes a pointer to a `Worker`. You call it by writing `w.work` and passing the address of `w` itself, as a "self" argument [S028]. Real code, such as the Linux kernel's ops structs, usually goes one step further. It moves all the function pointers into one shared, read-only table, and each object stores only a pointer to that table. A call then reads: follow the object's table pointer, pick the function, and pass the object [S028]. At the machine level this is an indirect call: load the function pointer from the table, then call through it [S028].

The C++ keyword `virtual` asks the compiler to build exactly that. In the typical implementation, each class with virtual functions gets one static table, with one entry per virtual function, each pointing at the most-derived override. Each object carries one hidden pointer, usually called the vptr, to its class's table, and the constructor sets it [S017][S028]. The `this` pointer is passed automatically, so you never write the self argument [S028]. Because the table is shared, objects stay small: one pointer per object, no matter how many virtual functions there are [S028].

Let us trace a small hierarchy from the lesson [S017]. A class `Base` has two virtual functions, `function1` and `function2`. Class `D1` overrides only `function1`. Class `D2` overrides only `function2`. Base's table has slot zero pointing at Base's `function1` and slot one pointing at Base's `function2`. D1's table has slot zero pointing at D1's own `function1`, while slot one still points at Base's `function2`. D2's table is the mirror image: slot zero points at Base's `function1`, and slot one at D2's `function2`. Now take a `Base` pointer `p` that points at a `D1` object, and call `function1`. The program follows `p`'s vptr to D1's table, reads slot zero, and calls D1's `function1`. The cost is a small indirect call, and it is usually insignificant [S017].

A note on numbers. Two of our sources count the extra steps of a virtual call differently: one speaks of two extra fetches, the other of three operations. They describe the same mechanism, so remember the mechanism rather than a number [S002][S017].

The first worked example shows both styles in one program. The C half is legal C++ as well. There is a struct `CAnimalVtbl` with one function pointer, `speak`, that takes a const `CAnimal` pointer and returns a string. A `CAnimal` holds only a pointer to such a table, the hand-written vptr. Two plain functions return "woof" and "meow", and two constant tables, one for dogs and one for cats, hold one of them each. In `main`, two C-style animals are created with their tables, and a loop calls `speak` through each table, passing the animal explicitly as self. It prints "C: woof" and "C: meow". The C++ half defines an abstract `Animal` with a virtual destructor and a pure virtual `speak`. `Dog` and `Cat` are marked `final` and override `speak`. A vector of `unique_ptr` to `Animal` holds a dog and a cat, and a loop calls `speak` on each, with the implicit `this` and with signatures checked by the compiler. It prints "C++: woof" and "C++: meow". Same behaviour, but in the C++ half the compiler wrote the tables [S028].

## virtual, override, final and pure virtual

In C, nothing checks that a function stored in an ops table has the right signature beyond the pointer type. And a forgotten entry is a null pointer that crashes only when somebody calls it [S028].

In C++, four tools change that. First, `virtual` in the base class declares a function that derived classes may override. A call through a base pointer or reference then dispatches on the dynamic type of the object [S002].

Second, `override` on the derived function asks the compiler to verify that it really overrides something. Without it, an "override" that differs slightly, say it takes a `double` where the base takes an `int`, or it forgets a `const`, compiles silently as a new, unrelated function. Calls through the base still run the base version, and you get no warning [S001]. The Core Guidelines say to mark each overrider with exactly one of `virtual`, `override` or `final` [S001]. The lesson shows a derived class that declares `f` taking a `double` with `override`, and `count` without `const` with `override`. Both are compile errors, because neither actually overrides anything. That is precisely the point: the mistake is caught at compile time.

Third, `final` forbids further overriding of a function, or further derivation from a class [S029].

Fourth, writing equals zero after a virtual function makes it pure virtual. A class with a pure virtual function is abstract, and it cannot be instantiated. A class with only pure virtuals acts as an interface [S002]. If a derived class forgets to implement one of them, it is abstract too, so trying to create an object of it is a compile-time error. That is the C++ answer to C's null table entry [S028][S002].

## Virtual destructors

In C you free a struct with a destroy function stored in the ops table, and you call it through the table. In C++ the equivalent trap is quieter. Calling `delete` on a `Base` pointer, or letting a `unique_ptr` to `Base` go out of scope, calls the destructor through the static type. If `Base`'s destructor is not virtual and the object is really a `Derived`, that is undefined behaviour, and in practice `Derived`'s members, say a `std::string`, are never destroyed [S001].

The Core Guidelines give a precise rule: a base class destructor should be either public and virtual, or protected and non-virtual. The second option turns `delete` through a base pointer into a compile error instead [S001]. A related rule says that a class with any virtual function should have a virtual or protected destructor [S001], and the C++ FAQ gives the same advice [S002].

The fix costs one line: declare the destructor virtual and defaulted [S001]. Keep in mind from lesson five that declaring a destructor suppresses the implicit move operations, which is one reason polymorphic bases often disable copying as well [S006]. GCC can also warn you about deletes through a base without a virtual destructor; the warning is part of `-Wall` [S032].

The second worked example shows the correct case. `Base` has a virtual destructor that prints "tilde Base", and `Derived` has a destructor that prints "tilde Derived". `main` creates a `Derived` with `make_unique` and stores it in a `unique_ptr` to `Base`. When `main` ends, the pointer deletes through the base, the virtual destructor dispatches to `Derived`'s destructor, and that one then runs `Base`'s destructor. The output is "tilde Derived", then "tilde Base". If you removed the word `virtual`, the program would have undefined behaviour, and you must not rely on any output in that case [S001].

## Slicing

In C, copying a "derived" struct into a "base" struct with a cast obviously copies only the base part. In C++ the same thing happens implicitly and silently. Passing or assigning a `Derived` by value to a `Base` copies only the `Base` part of it. This is called slicing [S001]. The copy is a genuine `Base`. Its vptr points to Base's table, so virtual calls on it run the Base versions.

The Core Guidelines say simply: don't slice. They recommend that polymorphic classes suppress public copying, and if you really need a polymorphic copy, provide a virtual `clone` function that returns a smart pointer [S001]. The lesson sketches such a `Shape` class: a public virtual destructor, a pure virtual `clone` that returns a `unique_ptr` to `Shape`, and the default constructor, copy constructor and copy assignment all made protected. Outside code then cannot copy a `Shape` by value, so it cannot slice one by accident.

The everyday rule is short: pass polymorphic objects by reference or by pointer, including `unique_ptr`, and never by value [S001].

## Default arguments on virtual functions

C has no default arguments, so there is nothing to unlearn. But C programmers have a good intuition here: anything the compiler fills in, it fills in at the call site. That intuition is exactly right. Default arguments are inserted by the compiler at the call site [S022].

For virtual functions, this has a surprising consequence. The body is chosen at run time, by the dynamic type. But the default argument is chosen at compile time, by the static type of the expression. An overrider does not inherit the base's defaults [S021].

The lesson's example: `Base` declares a virtual `f` taking an `int` with a default of seven. `Derived` overrides `f` taking an `int`, with no default. Take a `Derived` object `d`, and a `Base` reference `b` bound to it. Calling `b.f()` with no argument runs `Derived`'s body with the value seven: the body from `Derived`, the default from `Base`. Calling `d.f()` with no argument is a compile error, because `Derived`'s `f` has no default. And if `Derived` had declared its own default of nine, then `b.f()` would still pass seven, while `d.f()` would pass nine [S021]. The advice: avoid default arguments on virtual functions, or keep them identical everywhere [S021].

The third worked example combines this with slicing. `Base` has the virtual `f` with default seven and a virtual `name` returning "Base"; `Derived` overrides both. Calling `f` with no argument through a base reference to a `Derived` prints "Derived::f(7)". A function that takes a const `Base` reference prints "by ref: Derived", because no copy is made and the dynamic type stays `Derived`. A function that takes a `Base` by value prints "by value: Base", because the argument was sliced to a real `Base` [S021][S001].

## Devirtualization and final

An indirect call through a C function pointer is, in general, opaque to the optimiser. C++ compilers can often do better. They can turn a virtual call back into a direct call, which is called devirtualization, and then inline it [S029]. Why does that matter? Indirect calls cost more than direct ones because of branch prediction and instruction cache effects, but above all because they block inlining and all the optimisations that inlining makes possible [S029].

Two situations allow devirtualization. The first is a known dynamic type: when you call a virtual function on an object itself, not through a pointer or reference, for example a `Dog` called `d` and then `d.speak()`, MSVC, GCC and Clang all devirtualize it without help [S029]. The second is when no further overriders are possible. Through a reference to a `final` class, or when calling a `final` function, only one implementation can run, so the call can be made direct and inlined, and major compilers handle this reliably [S029][S030]. So `final` is not only documentation [S029].

Beyond those cases, compilers differ. Simple, "obvious" cases are sometimes missed, and putting a class in an unnamed namespace may help on GCC [S030]. GCC also has warnings, `-Wsuggest-final-types` and `-Wsuggest-final-methods`, that suggest where `final` would enable more devirtualization; they are most effective with link-time optimisation [S032]. And there are no guaranteed numbers here. The source articles recommend measuring your own code [S029].

## Porting a C ops table, step by step

Let us replay the lesson as a port of one C design. Suppose you have a C "sensor" with an ops table holding three function pointers: sample, calibrate and destroy. Each sensor struct starts with a pointer to its table.

Step one: the ops struct becomes an abstract base class with three pure virtual functions. The table pointer in each object disappears from your source, because the compiler adds the hidden vptr and sets it in the constructor [S017][S028]. A sensor type that forgets to implement one of the operations can no longer be created at all, instead of crashing on a null entry later [S028][S002].

Step two: the destroy entry becomes a virtual destructor in the base, so that deleting through a base pointer, or letting a `unique_ptr` to the base go out of scope, runs the right cleanup [S001].

Step three: each concrete sensor class marks its functions `override`, so a slip in a parameter type or a missing `const` is a compile error rather than a silently unused function [S001]. If nothing should derive from a concrete sensor, mark the class `final`, which also gives the compiler a chance to make calls direct [S029].

Step four: the code that used the sensors passes them by reference or holds them in `unique_ptr`s, never by value, so nothing is sliced [S001]. And if the old C code relied on default parameter values through macros, do not move them onto the virtual functions, because the defaults would follow the static type [S021].

## Common misconceptions

Here are the misconceptions the lesson lists. "Virtual functions are magic, or slow." They are the same mechanism you write by hand with a C ops table: a table lookup and an indirect call, usually an insignificant cost [S028][S017]. "Each object stores all its method pointers." Typically it stores one vptr, and the table is shared by the whole class [S028][S017]. "C ops tables are just as safe." In C a missing entry or a mismatched function fails at run time; C++ checks overriding and refuses to instantiate abstract classes [S028][S001][S002]. "Every virtual call pays the vtable cost." Not when the compiler can prove the dynamic type [S029]. "`final` is only documentation." It also lets the compiler make calls direct [S029]. "Through a base reference, the overrider uses its own default argument." Defaults come from the static type [S021]. And "a mistyped override is a compile error even without `override`." Without it, you silently declare a new function [S001].

## Recap

A C++ virtual function is the compiler-generated version of a C ops table: one shared table per class, one vptr per object, and an indirect call through a slot [S028][S017]. `override` turns silent signature mismatches into compile errors, a pure virtual function makes a class abstract so a "missing entry" cannot be instantiated, and `final` stops further overriding or derivation [S001][S002][S029]. A polymorphic base needs a public virtual or a protected non-virtual destructor, otherwise deleting a derived object through the base is undefined behaviour [S001]. Passing a polymorphic object by value slices it, so pass by reference or pointer and use `clone` for polymorphic copies [S001]. Default arguments of virtual functions follow the static type, and compilers may devirtualize calls when the dynamic type is known or the class or function is `final` [S021][S029][S030].
