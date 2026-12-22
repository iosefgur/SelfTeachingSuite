---
id: L02
title: "Special members at depth and exception safety"
minutes: 18
sources: [S006, S007, S013, S015]
---
## What bites experienced programmers

Welcome to the second lecture. You already know RAII, and you have heard the names rule of three and rule of five. Today is about the parts of that story that still bite experienced programmers. We will see how one innocent-looking destructor silently turns every move of a class into a copy. We will look at the swap idiom and copy-and-swap assignment. And we will define precisely what it means for code to be exception safe.

If you come from C, think of the cleanup chain you write by hand: allocate the first thing, allocate the second, and if the second fails, jump to a label that frees the first. In C++ the compiler writes that chain for you, but only if every resource has an owner whose destructor runs. Most of today's lecture is about making sure that condition holds.

The plan has five parts: what the compiler generates and when it stops; rule of zero versus rule of five; swap and copy-and-swap; the three exception-safety guarantees; and finally how to reach the strong guarantee, what `noexcept` really promises, and where to catch.

## What the compiler writes for you, and when it stops

A class has six special member functions: the default constructor, the destructor, the copy constructor, copy assignment, the move constructor and move assignment. The compiler can generate all of them, but their generation is linked [S007].

The first link: if you declare a copy operation or a destructor yourself, the compiler does not declare the implicit move constructor and move assignment [S007]. Copying is still generated. So code that writes `std::move(x)` still compiles, and it quietly copies, because the xvalue from `std::move` binds happily to the copy constructor's `const T&` parameter. You saw this mechanism in the first lecture.

The second link: if you declare a move operation, the implicit copy operations are defined as deleted [S007].

Now picture the scenario in the lesson's first example. A class called `Payload` announces whether it is copied or moved. A class `Log` holds a `Payload` member and has an empty destructor, perhaps added just to put a log statement in it one day. A second class, `LogFixed`, holds the same member and has the same empty destructor, but it also declares all five copy and move operations explicitly with `= default`. Moving a `Log` prints "Payload copied". Moving a `LogFixed` prints "Payload moved". The compiler gives no warning; only a copy counter or a profiler would tell you. And the even better fix is simply to delete the empty destructor, which brings you back to the rule of zero.

## Rule of zero first, rule of five when you must

The Core Guidelines state the rule of zero as rule C.20: if you can avoid defining any default operations, do [S013]. Let members that already manage themselves, such as `std::vector`, `std::string` and `std::unique_ptr`, own the resources. Then all six generated members are correct, including `noexcept` moves [S007][S013].

The rule of five is rule C.21: if you define or delete any one of the copy constructor, copy assignment, move constructor, move assignment or destructor, then define or delete all of them [S013]. Writing them consistently, which is rule C.22, avoids exactly the silent move suppression we just saw [S013].

Two tools help. Writing `= default` says: the compiler's version is what I want. It also keeps the member visible to a reader of the class, which is rule C.80 [S013]. Writing `= delete` forbids an operation. Compared with the old C++98 trick of a private member that is never defined, a deleted function gives a clear compile error right at the call site, even when called from inside the class or from a friend.

When do you really write the five? Typically for a class that directly owns a raw handle, such as a C `FILE` pointer or an operating-system handle, or for a class that must log or count its own lifetime. Even then, the better design is to wrap the raw handle in its own small RAII class, so that the outer class can go back to the rule of zero [S013][S015].

## Swap and copy-and-swap

A class that owns a resource should offer a cheap, non-throwing `swap` that just exchanges members [S006][S015]. The convention is a member function `swap` marked `noexcept`, plus a non-member friend `swap` taking two references, also `noexcept`. Generic code calls it in a particular way: first it writes `using std::swap;`, and then it calls `swap(a, b)` unqualified. Argument-dependent lookup then finds your own overload if there is one, and falls back to `std::swap` for other types [S006].

Copy-and-swap assignment builds the new state first and then exchanges it in [S006][S015]. The assignment operator takes its parameter by value. That is the clever bit: if the caller assigns from an lvalue, the parameter is copy-constructed; if the caller assigns from an rvalue, it is move-constructed. Either way, any work that can throw happens while the parameter is being built, before the function body runs. Inside the body, you swap your members with the parameter, which cannot throw, and return. The old contents now sit in the parameter and die with it at the end of the function.

One function therefore serves as both copy and move assignment, handles self-assignment automatically, and gives the strong guarantee that we define in a moment [S015]. But there is a cost. A copy assignment always allocates a fresh buffer, even when the existing buffer is already big enough, and a move assignment does one extra move. Separate copy and move assignment operators could reuse storage. For most classes clarity wins; for a hot container it may not.

Why is self-assignment handled automatically? Think of the naive alternative. A hand-written copy assignment that first frees its own buffer and then copies from the other object destroys the very data it is about to copy if both are the same object. Classic code therefore starts with an explicit check that the two addresses differ. Copy-and-swap does not need that check: the parameter is a separate copy made before anything is freed, so assigning an object to itself just swaps with an identical copy and throws the old version away [S006][S015]. The price is one unnecessary copy in that rare case, which is usually acceptable.

The lesson's second example is a `Buffer` class built on a `std::unique_ptr` to an integer array. Its copy constructor allocates and copies the elements, its move constructor steals the pointer and uses `std::exchange` to set the source's size to zero, and its single assignment operator is copy-and-swap. The test copies a buffer, changes the copy, move-assigns it into a third buffer, and then even assigns that buffer to itself through an alias. Self-assignment is safe, because we swap with a copy. The example deliberately does not print the moved-from buffer, because a reader should not depend on what is left in it.

## Three exception-safety guarantees

An operation can promise one of three levels of safety if an exception escapes [S015].

The no-throw guarantee, also called no-fail, says nothing escapes: the operation always succeeds. In code this is what `noexcept` expresses.

The strong guarantee, also called commit-or-rollback, says: if an exception escapes, the program state is unchanged, and nothing leaks. Either the whole operation happened or none of it did.

The basic guarantee says: if an exception escapes, invariants still hold and nothing leaks, but the state may have changed.

Wikipedia adds a fourth level, no guarantee, where anything can happen; the hierarchy is otherwise the same [S015]. Both the strong and the basic guarantee assume that destructors do not throw, and the standard library requires that of your types [S015].

Two facts about construction follow [S015]. First, a constructor that throws does not run its own destructor. Members and base classes that were already fully constructed are destroyed, but the destructor body of the half-built object never runs. So a class that holds two owning raw pointers, and allocates both in its constructor, leaks the first allocation if the second one throws. The lesson's fourth example shows exactly this. A class `Leaky` allocates two parts with `new`, and the second part's constructor throws. Afterwards, one part is still alive, leaked. A class `Safe` holds the two parts in `std::unique_ptr` members instead. The first member was fully constructed before the second threw, so its destructor runs during stack unwinding, and afterwards no part is alive [S015]. The fix is one owner per resource [S015][S013].

Second, cleanup belongs in destructors, which is rule E.6, and not in catch blocks [S013][S015]. A catch block is skipped on every other exit path and duplicates code.

To make the three levels feel concrete, imagine inserting an element into the middle of a vector-like container, and imagine that copying one of the shifted elements throws half way. This is the kind of case the Microsoft guidance walks through [S015]. Under the strong guarantee, the container afterwards looks exactly as it did before the call: same size, same elements, same order. Under the basic guarantee, the container is still a valid container, its size matches its contents and nothing has leaked, but which elements it now holds is not specified; some may have been shifted, some not. Under no guarantee at all, you could find a corrupted size, a leaked buffer, or worse. Notice that the basic guarantee is not a weak promise. It is the minimum every piece of code should give, because without it you cannot even safely destroy the object afterwards.

There is also a design lesson in the Microsoft article: keep resource classes simple, ideally one resource per class, and use smart pointers or containers instead of owning raw pointers [S015]. When every resource lives in its own small owner, the basic guarantee comes almost for free, because stack unwinding runs exactly the destructors that are needed. And the same source lists throwing from a destructor among the classic pitfalls, because both stronger guarantees rest on destructors never throwing [S015].

## Getting the strong guarantee; noexcept; where to catch

The recipe for the strong guarantee is short: do all the work that can throw on the side, in a copy, and then commit with operations that cannot throw, such as a `noexcept` swap or move [S015][S006].

The lesson's third example makes this concrete. A `Config` holds two vectors. There are two ways to update it. The first clears the first vector, refills it, then clears the second vector and refills it. The second builds two brand new vectors on the side and then swaps each into place. The item type is rigged so that its fifth copy throws, a deterministic stand-in for running out of memory. With the in-place update, the first vector already holds three new items and the second holds only one when the exception arrives: no leaks, valid vectors, but a half-updated configuration. That is the basic guarantee. With the build-aside update, the exception happens before anything was touched, so both vectors still have their original two items. That is the strong guarantee [S015].

`noexcept` matters twice. First, moves and swap should be `noexcept`: containers move during growth only if moving cannot throw, as we saw last time, and the commit step of the strong guarantee needs an operation that cannot throw [S015][S007]. Rule E.12 says to use `noexcept` when throwing is impossible or unacceptable [S013].

Second, and this surprises people: `noexcept` is a promise, not a check. The compiler does not verify it. If an exception tries to leave a `noexcept` function at run time, `std::terminate` is called [S015][S013]. Picture a `commit` function marked `noexcept` that pushes a new item into a vector. A `push_back` can throw when memory runs out, and if it does, the program ends on the spot.

Where should you catch? Only where you can do something useful. A handler may swallow an exception only if it can recover completely. A middle layer may catch, add context about what it was trying to do, and rethrow. At the very top level, terminating can be the honest choice when correctness can no longer be guaranteed. Sprinkling empty catch-all handlers everywhere hides broken invariants [S015]. One more guideline, rule E.19, about cleanup without a dedicated handle class, will come back in lecture nine [S013].

## A checklist for your next class

Let us turn the lecture into a short routine you can run whenever you write a new class. First question: does this class directly own a resource, such as a raw handle or a raw pointer from `new`? If not, write none of the special members, and the compiler's versions will be correct, including `noexcept` moves [S013][S007]. Second question: if it does own a resource, can you move that resource into a small dedicated owner, such as a `std::unique_ptr` with the right deleter, or a tiny RAII class of its own? If so, do that, and the outer class is back at the rule of zero [S013][S015].

Third, if the class really must manage the resource itself, write or delete all five operations together, so that nothing is silently suppressed [S013]. Mark the move constructor, the move assignment and `swap` as `noexcept`, because containers and the strong guarantee both rely on them [S007][S015]. Consider copy-and-swap for the assignment, and accept its extra allocation unless the class is performance critical [S015].

Fourth, look at every constructor that acquires more than one resource. If the second acquisition can throw, is the first one already owned by a fully constructed member? If not, it will leak, because the destructor will not run [S015]. And fifth, for every operation that changes several things, decide which guarantee you promise, and if you promise strong, check that all throwing work happens before the first change to the object [S015].

## Common misconceptions

Let us collect the traps. "Always write the rule of five" is wrong: the rule of zero comes first, and the five are for a class that directly owns a resource [S013]. "Adding a destructor is harmless" is wrong: it suppresses the implicit moves, and `std::move` then copies silently [S007]. "Release resources in catch blocks" is wrong: use destructors [S015][S013]. "Catch-all handlers everywhere make code safe" is wrong: swallowing exceptions hides broken invariants [S015]. "A throwing move is fine, the vector will cope" is half right: it copes by copying every element when it grows [S007][S015]. And "`noexcept` makes the compiler check that nothing throws" is wrong: a violation calls `std::terminate` at run time [S015][S013].

## Recap

Declaring a destructor or a copy operation suppresses the implicit moves, and declaring a move deletes the implicit copies [S007]. Prefer the rule of zero; otherwise define or delete all five, and spell defaults with `= default` [S013]. Give resource classes a `noexcept` swap, call it with `using std::swap` first, and remember that copy-and-swap is simple and strongly safe but may allocate more [S006][S015]. The guarantees go from no-throw, through strong, to basic, and all assume destructors do not throw [S015]. A throwing constructor skips its own destructor, so give each resource its own owner, build changes on the side, commit with something that cannot throw, and remember that a violated `noexcept` means `std::terminate` [S015][S013].
