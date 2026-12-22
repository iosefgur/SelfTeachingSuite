---
id: L05
title: "Copy/move semantics & the rule of 0/3/5"
minutes: 18
sources: [S001, S006, S009, S017, S031]
---
## What does copying a struct mean?

Welcome to the fifth lecture. Last time you learned to put cleanup into destructors, and that was a big step forward. Today you will see that it comes with a new obligation. Once a class owns something, you have to decide what happens when it is copied. That question leads to three famous rules of C++: the rule of three, the rule of five, and the rule of zero. Spoiler: the rule of zero is the one you will follow most of the time.

There are five parts. First, the shallow-copy bug, which you know from C, and why destructors make it worse. Second, the rule of three and the copy-and-swap idiom. Third, moves, the rule of five, and what standard move really does. Fourth, the rule of zero. And fifth, the keywords equals default and equals delete. Then a recap.

## The shallow-copy bug, now with destructors

Most C programmers have been bitten by this at least once. You have a struct buf with a char pointer and a length. You create one called a, whose data points to a malloc'ed block. Then you write "struct buf b equals a". Struct assignment in C copies every member bit for bit, so a's data pointer and b's data pointer now point to the same block. Free a's buffer, then free b's buffer, and you have a double free.

In C the bug needs a second, explicit call to free. In C++ it gets worse, because in lesson four you put the free into a destructor, and destructors run automatically. Consider a class that owns a raw pointer and has a destructor, but relies on the compiler-generated copy. The generated copy is shallow: it copies the pointer, not the data. You get two objects, one buffer, and two destructor calls, which is a double free that nobody wrote by hand [S006].

The lesson's first example is a class called Bad that allocates a char array in its constructor and deletes it in its destructor, with no copy members written. A function creates a Bad called a, then copies it into b. At the end of the function, b's destructor deletes the buffer, and then a's destructor deletes it again. That is undefined behaviour, which is why the lesson marks that example "do not run".

LearnCpp builds exactly this mistake on purpose. It writes a home-made smart pointer called Auto underscore ptr one that deletes in its destructor. The first time one is passed or returned by value, the implicit copy duplicates the pointer, and the program deletes the same object twice [S017]. And the same problem appears with any handle-like member, such as a file descriptor, a socket or a lock [S006].

So here is the key idea for a C programmer. In C++, copying a struct calls a function: the copy constructor, or the copy assignment operator. If your class owns something, you must decide what that function does. It can copy the resource deeply, it can transfer it, or it can forbid copying altogether.

## The rule of three

The rule of three says: if a class needs a user-defined destructor, a copy constructor, or a copy assignment operator, it almost always needs all three [S006]. The Core Guidelines state the same idea, slightly extended, as rule C.21: if you define or delete any copy, move or destructor operation, define or delete them all [S001].

Let us take the three in turn.

The copy constructor takes a const reference to another object of the same class and builds a new object as a deep copy. It allocates fresh storage and copies the bytes into it.

The copy assignment operator also takes a const reference, but it replaces the contents of an object that already exists. That means it has three jobs. It must release the old resource. It must survive self-assignment, the odd but legal statement "a equals a". And it must return a reference to star this, so that assignments can be chained [S009].

The destructor releases the resource.

Copy assignment is where people make mistakes, so there is a tidy idiom for it called copy-and-swap. First, copy the argument into a local temporary. That copy may throw, but if it does, your own object has not been touched yet. Second, swap your members with the temporary's members, so you now hold the new buffer and the temporary holds your old one. Third, return. When the temporary goes out of scope, its destructor frees your old data [S006]. Self-assignment is handled for free, because copying yourself and swapping is harmless, and there is no duplicated cleanup code anywhere.

Compare that with C, where you would write a function called buf assign by hand, and hope that every caller remembers to use it instead of the plain equals sign.

## Moves and the rule of five

A deep copy costs an allocation. But very often the source is about to die anyway: it is a temporary, or a local variable you will never use again. In that case, stealing its buffer is enough.

C++11 made that possible. It added rvalue references, written with a double ampersand, and two more special member functions: the move constructor and the move assignment operator [S006]. A move copies the pointer and then sets the pointer in the source to null, so that exactly one object owns the buffer. That is the fix LearnCpp applies in its second version, Auto underscore ptr two: transfer ownership, and leave the source empty [S017].

The idiomatic way to write a move constructor uses standard exchange. Exchange stores a new value into a variable and returns the old one. So the move constructor initialises its own data pointer with exchange of the other object's pointer and nullptr: it takes the pointer and leaves null behind in one step. Mark both move operations noexcept, because all they do is shuffle pointers [S006]. Declaring all five special members together, the destructor, the two copies and the two moves, is the rule of five [S006].

Now a question that confuses almost everyone: what does standard move actually do? The surprising answer is: nothing at run time. It is a cast. Calling standard move on x is equivalent to a static cast of x to an rvalue reference of its type, which makes x eligible to bind to a move constructor [S031]. The actual stealing happens inside whichever move constructor or move assignment is then chosen.

And the moved-from object still exists. Its destructor still runs. The cppreference example shows a standard vector that is empty after it has been moved from [S031]. You may assign a new value to it, or let it be destroyed. What you should not do is assume it still holds its old value.

## A rule-of-five string class

The lesson's second worked example puts all of this into one class, called Str, and it is worth hearing in full.

Str has two members, a length and a char pointer. The length is declared first, because members are initialised in declaration order, and the constructor uses the length to size the allocation. The constructor is explicit, takes a C string, measures it, allocates length plus one chars and copies the bytes including the terminator. The destructor deletes the array.

The copy constructor allocates its own new array of the same size, copies the bytes, and prints the word "copy". The move constructor uses exchange twice: it takes the other object's length, leaving zero, and takes its data pointer, leaving nullptr. It is marked noexcept and prints the word "move". Copy assignment uses copy-and-swap: copy into a temporary, swap with it, return star this. Move assignment simply swaps with the dying source. A small swap member function swaps both members, and there are two accessors: one returning the C string, or an empty string when the pointer is null, and one telling whether the Str is empty.

Main creates a Str a holding "hi". It copies a into b, which prints "copy". Then it initialises c from standard move of a, which prints "move". Finally it prints b equals hi, c equals hi, and a underscore empty equals one. So b got its own buffer, c took a's buffer, and a was left empty but alive. When a's destructor runs at the end, it deletes a null pointer, which is a harmless no-op.

## The rule of zero

After all that work, here is the best advice in the lesson: the best number of special member functions to write is zero.

Classes that do not exclusively manage ownership should declare none of the five. Instead they should hold members that already manage themselves, such as standard string, standard vector and standard unique pointer [S006, S001]. In the Core Guidelines this is rule C.20. The compiler-generated copy of such a class copies each member using that member's own copy constructor. So a string member is copied deeply, a vector member is copied deeply, and a unique pointer member, which cannot be copied, automatically makes the whole class move-only.

The lesson's third example is a struct Person with a string called name and a vector of ints called scores, and not a single special member written. A Person p is created as Ann with three scores. Then q is a copy of p, and a fourth score is pushed onto q's vector. Printing both gives Ann three, and Ann four. Changing the copy did not touch the original, and there was no destructor to write [S006, S001].

So the C reflex, "this struct holds a buffer, so I must write copy and free helpers", becomes in C++: pick a member type that owns the buffer, and the struct behaves correctly with a plain equals sign.

There is one trap here for C programmers who like to be explicit. Declaring "just a destructor", even an empty defaulted one, is not harmless. Declaring a destructor or a copy operation suppresses the implicit move operations. The class silently falls back to copying, and the implicit copies of a class with a user-declared destructor are deprecated [S006]. cppreference describes omitted moves as usually not an error, but a missed optimisation opportunity [S006]. So the advice is: if you need any of the five, think about all five, and if you can avoid all five, do.

## Defaulting and deleting

Two keywords let you tell the compiler exactly what to generate.

Equals default means: generate the usual memberwise version. It is handy for bringing back an operation you suppressed, for example the moves after you declared a destructor.

Equals delete means: this operation does not exist, and using it is a compile error. A class that wraps a resource that must not be copied should delete both copy operations, the constructor and the assignment. Deleting only one of them and leaving the other implicit is typically wrong [S006]. The lesson sketches a move-only Handle class in exactly that shape: both copies deleted, both moves declared noexcept to transfer ownership, and a destructor.

Polymorphic base classes, which get their full story in lesson ten, are a special case. They need a virtual destructor, which by itself already blocks the implicit moves. And if you default all five copies and moves, the class becomes easy to slice. Slicing means copying a derived object into a base object by value, which silently throws away the derived part [S006, S001]. The Core Guidelines, in rule C.67, therefore suggest that polymorphic classes suppress public copying and offer a virtual clone function instead [S001].

## Choosing between zero, three and five

With all the pieces in place, how do you decide what to write for a new class? Think of it as a short series of questions.

The first question is: does this class directly own a raw resource, such as a raw pointer from new, a file descriptor or a socket handle? If it does not, because all its members are ordinary values or library types like string and vector, you are done. Write none of the special members, and the compiler-generated ones will be correct. That is the rule of zero, and it covers the great majority of classes [S006, S001].

If the class does hold a raw resource, ask whether it really has to. Often a member of a library type can own it for you. A unique pointer can own heap memory, and a vector can own an array. If you can make that swap, you are back at the rule of zero.

If the class really is a resource manager, its whole job being to own one thing, then ask the next question: should copying be allowed at all? If copying makes no sense, as for a lock or a unique handle, delete both copy operations and write the two moves, marked noexcept, plus the destructor [S006]. That is the move-only Handle shape from the lesson. If copying does make sense, write all five: a deep-copying copy constructor, copy assignment via copy-and-swap, the two noexcept moves using exchange, and the destructor. That is the Str class.

And whatever you choose, never leave the set half-written. Rule C.21 is the guard rail: if you define or delete any of them, define or delete all of them [S001].

## Five traps

Let us end the main part with the traps that this topic sets for C programmers.

The first is believing that the compiler's copy is fine for a struct holding a malloc'ed pointer. It copies the pointer, not the data, and once destructors are involved that becomes a double free [S006].

The second is believing that declaring just a destructor is harmless. It suppresses the implicit moves, and the implicit copies it still allows are deprecated [S006].

The third is believing that standard move moves something. It is only a cast to an rvalue reference; the move constructor or move assignment does the work [S031].

The fourth is believing that a moved-from object is destroyed or unusable. It still exists, it will be destroyed normally, and a moved-from vector is empty and can be reused [S031].

And the fifth is believing that defaulting all five on a polymorphic base is the safest choice. It invites slicing, so delete the public copies and offer a clone function instead [S006, S001].

## Recap

Copying a class calls its copy constructor or copy assignment, and the implicit versions copy members shallowly, so an owning raw pointer gets duplicated and later freed twice by the destructors [S006, S017]. The rule of three says the destructor and the two copy operations come together, and copy-and-swap gives an assignment that is safe against exceptions and self-assignment [S006]. The rule of five adds noexcept move operations that steal the resource with exchange and leave the source empty [S006]. Standard move is only a cast to an rvalue reference, and the moved-from object stays alive [S031]. And whenever you can, follow the rule of zero: hold strings, vectors and unique pointers, write no special members, and use equals default and equals delete deliberately [S006, S001].
