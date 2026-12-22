---
id: L04
title: "Classes, constructors/destructors & RAII"
minutes: 18
sources: [S001, S004, S005, S006, S037]
---
## The most important idea in this course

Welcome to the fourth lecture. If you remember only one idea from this whole course, let it be today's: RAII, short for Resource Acquisition Is Initialization. It is the reason C++ code can be both low-level and leak-free, and nearly everything later in the course, from copying and moving to smart pointers, locks and exceptions, is built on it.

We get there in five steps. First, how a C struct plus a family of functions becomes a class. Second, constructors, initialiser lists and the keyword explicit. Third, destructors and the order in which they run. Fourth, RAII itself, as the replacement for the goto cleanup pattern. And fifth, why C++ prefers scoped objects to heap allocation. Then a recap.

## From struct plus functions to a class

A C "object" is usually a struct plus a set of functions that take a pointer to it, plus a convention. Picture a struct buffer with a data pointer and a size, a function buffer init that allocates, and a function buffer destroy that frees. The convention says: call init first, call destroy last, and don't touch the fields directly. Nothing enforces any of it. A caller can set the size to ninety-nine by hand, or forget destroy entirely.

A C++ class bundles the data with the functions that maintain its invariants. An invariant is a rule that must always hold, such as "size is the number of bytes that data points to". Access control is what enforces it. Members declared after the label private can only be touched by the class's own member functions, so a caller simply cannot write b dot size equals ninety-nine.

You may wonder about the keywords class and struct. In C++ the only language difference between them is the default access: in a class, members are private by default, and in a struct they are public by default. The same default applies to base classes, which you will need in lesson ten [S037]. So a C++ struct can have member functions, constructors, everything a class has. A common convention, though not a rule of the language, is to use struct for plain data and class for types with invariants [S037].

Member functions receive the object implicitly, through the pointer called this. So the C call buffer size of ampersand b becomes simply b dot size. And a member function that does not change the object's observable state should be marked const, which is Core Guideline Con.2 [S001]. A size function declared const can be called on const objects and through the const reference parameters from lesson two.

But the big change is not syntax. The constructor replaces init, the destructor replaces destroy, and the compiler calls both of them for you.

## Constructors, initialiser lists and explicit

In C you typically declare a struct uninitialised and then call init, or you memset it to zero.

A C++ constructor has the same name as the class, has no return type, and runs automatically when the object is created. The preferred place to give members their values is the member-initialiser list, the part after a colon following the parameter list. It constructs each member directly with its value, instead of first creating it and then assigning to it. And if a constructor cannot establish the invariant, for example because an allocation failed, it should throw an exception, so that a half-built object never escapes into the program [S006].

A C habit to drop right away: do not use memset or memcpy to initialise or copy objects of class type. That is Core Guideline C.90 [S001]. A class may contain members like a standard string, which have their own internal pointers and invariants. Overwriting them with zero bytes corrupts them. Initialise through constructors instead. Using memset on a raw byte buffer that the class owns is a different matter, and is fine.

Now the keyword explicit. A constructor that can be called with a single argument also works as an implicit conversion. The Core Guidelines give a memorable example. Imagine a String class whose constructor takes an int size and is not marked explicit. Then the line "String s equals 10" compiles, and silently creates a string of ten characters. Worse, passing the number ten to any function that expects a String also compiles [S001]. Rule C.46 therefore says: make single-argument constructors explicit by default [S001]. After that, the deliberate form with braces, String s brace ten brace, still works, while the accidental conversions become compile errors.

## Destructors and deterministic cleanup

In C you call buffer destroy yourself, on every path out of the function, and hope that nobody later adds a return statement in between.

A C++ destructor is written as a tilde followed by the class name. It runs automatically when the object's lifetime ends. For a local variable, that means whenever control leaves its scope, by any route at all: falling off the end of the block, a return, a break, or an exception passing through [S006]. You never call it by hand for a local object.

Destruction happens in the reverse order of construction [S006]. If A is created and then B, then B is destroyed first. That is exactly the order a careful C programmer writes cleanup labels in, with the label for closing B above the label for closing A. The same rule applies to the members of a class and to its base classes. And if a constructor throws halfway, the members and bases that were already constructed are destroyed, again in reverse order, so nothing leaks [S006].

The lesson's first worked example makes the order visible with a small class called Tracer. Its constructor prints "acquire" and a name, and its destructor prints "release" and the name. The main function creates a Tracer called A, then opens an inner block and creates a Tracer called B inside it. The output is: acquire A, acquire B, release B, and finally release A. B goes first because its block ends first, and A goes last at the end of main.

One rule about destructors is absolute: a destructor must not throw an exception. Destructors are where resources are released [S006], and Microsoft's guidance makes the same point, never let exceptions escape from destructors or deallocation functions [S005]. If releasing can genuinely fail, for instance a final flush to disk, report it another way. Log it, or offer an explicit close function that the caller can call and check, and let the destructor do best-effort cleanup.

## RAII: acquisition is initialisation

Here is the C pattern every systems programmer knows, the goto cleanup chain. A function sets the return code to minus one, allocates a buffer with malloc and jumps to the end if that fails. It opens a file and, if that fails, jumps to a label that frees the buffer. It parses, and if parsing fails it jumps to a label that closes the file. On success it sets the return code to zero, and then falls through the labels: close the file, free the buffer, return the code. It works, but every new resource means a new label, and every new early exit is a chance to jump to the wrong one.

RAII binds the lifetime of a resource that must be acquired before use to the lifetime of an object. The constructor acquires the resource, or throws. The destructor releases it [S006]. Another name for the same idea is Scope-Bound Resource Management [S006]. If every resource has a class, the C function above shrinks to "create the objects, do the work, return". The compiler emits the cleanup on every path, in reverse order, and there are no labels left to get wrong.

RAII is not only about memory. The definition explicitly covers heap memory, files, sockets, threads, locked mutexes and database connections [S006]. The standard library is full of RAII types: string, vector, unique pointer and lock guard among them [S006].

The mutex case shows why this matters. Picture code that locks a mutex, calls a function f, returns early if some check fails, and otherwise unlocks the mutex at the end. If the early return is taken, or if f throws, the mutex stays locked forever. Replace the manual lock and unlock with a single local lock guard constructed from the mutex, and the bug disappears, because the lock guard's destructor unlocks on every exit path [S006]. A class can also simply hold an RAII member, such as a unique pointer to an int array, and get correct cleanup for free [S004]. Lessons five and six take that further.

This also explains why C++ has no finally block. Destructors run while the stack is being unwound by an exception, so RAII already does the cleanup on exception paths [S005]. The lesson's third example shows it: inside a try block a Tracer called R is created and then an exception with the message boom is thrown. The output is acquire R, then release R, and only then "caught: boom". The destructor ran during unwinding, before the handler.

## A Buffer class over malloc

The lesson's second worked example is worth retelling in detail, because it is exactly the C buffer from the start, rebuilt as a class.

The class Buffer has two private members, a pointer to unsigned char called data and a size. Its constructor is marked explicit and takes the size. In the initialiser list it calls malloc, casts the result with a static cast, and stores the size. In the body it checks for a null result and, if allocation failed, throws the standard bad alloc exception, because it cannot establish its invariant. Otherwise it zeroes the raw bytes with memset, which is fine here because these are plain bytes, not class objects.

The destructor frees the block and prints "released". The copy operations are deleted, so two Buffer objects can never end up freeing the same block. Lesson five explains copying properly. There is a const member function returning the size, and a function giving access to the data.

Then there is a function called write header, which creates a local Buffer of a given size, prints its size, and returns false early if the size is less than thirty-two. Main calls it with sixteen. The output is "size equals sixteen", then "released". The early return needed no free call, and nothing leaked. And a line in main that tries to write "Buffer b equals 16" is commented out, because with an explicit constructor it would not compile.

## Prefer scoped objects

The last C habit for today: anything non-trivial gets allocated with malloc and passed around by pointer.

In C++, prefer scoped objects, meaning local variables and members, to heap allocation. That is Core Guideline R.5 [S001]. A local Widget created with braces is constructed on entry and destroyed at scope exit, with no extra code. A Widget created with new needs a matching delete on every path, and it leaks the moment one path is missed or an exception intervenes. The Guidelines' resource rules start from RAII itself, in rule R.1, and from the philosophy rule P.8, "Don't leak any resources" [S001].

Be careful with the word scoped. A scoped object can still own heap memory. A local vector is a small scoped object whose destructor frees its heap buffer. "Scoped" is about who decides the lifetime, not about where the bytes live. When you genuinely need a dynamic lifetime, you will use smart pointers in lesson six, and they are themselves scoped RAII objects.

So the summary rule from the same guidelines is: give each resource an owner object, and let the owner's destructor, not the caller, release it [S001, S006].

## Rewriting the goto chain, and five traps

Let us go back to the goto cleanup idea from earlier and see how it changes in general. In the C version every resource needs its own label, and the labels must be written in exactly the reverse order of acquisition. With RAII, each resource becomes a local object whose constructor acquires it, or throws, and whose destructor releases it. The function body then reads almost like pseudo-code: no return code initialised to minus one, and no labels. If a later acquisition throws, the objects that were already constructed are destroyed during unwinding, and on an early return they are destroyed in reverse order of construction, exactly as the C labels did by hand [S006]. And if a new resource is added next year, it is one more line, not one more label. Writing such classes for a malloc block and a simulated connection is exactly the practice the lesson's questions ask of you.

Now five traps, each a belief that C experience makes very natural.

The first trap is thinking that RAII is only about memory. It is about any resource that must be acquired and later released: files, sockets, threads, locks and database connections as well as heap memory [S006]. Some of the nastiest bugs it prevents are locks that are never released.

The second trap is missing finally. Programmers who come to C++ via Java or C sharp sometimes look for a finally block. C++ does not need one, because destructors run during stack unwinding and do that cleanup already [S005].

The third trap is reporting errors from a destructor by throwing. Destructors must not throw [S005, S006]. If release can fail in a way the caller should know about, give the class an explicit close function that returns or throws, and keep the destructor as the quiet safety net.

The fourth trap is zeroing an object with memset. That is fine for raw bytes and for plain C structs, but not for objects of class type, whose members may have their own invariants. Let constructors initialise them, as rule C.90 says [S001].

And the fifth trap is assuming that a constructor with a single parameter is harmless. Without explicit, it is also an implicit conversion, and a plain number can quietly turn into a String of that length, as in the Guidelines' example [S001]. Make it explicit, and opt in to conversions only where you really want them.

## Recap

A class protects its invariant with private data and member functions, and the only difference between class and struct is the default access [S037]; mark non-modifying member functions const [S001]. Constructors initialise members through the initialiser list or throw, single-argument constructors should be explicit, and class objects must never be memset [S001, S006]. Destructors run automatically at scope exit, on every path, in reverse order of construction, and they must not throw [S006, S005]. RAII ties any acquired resource, whether memory, a file, a lock or a socket, to an object's lifetime, and so replaces both goto cleanup and finally [S006, S005]. And prefer scoped objects to explicit heap allocation [S001].
