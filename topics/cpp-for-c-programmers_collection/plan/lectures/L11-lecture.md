---
id: L11
title: "Error handling: exceptions, error codes, optional/variant/expected"
minutes: 23
sources: [S001, S004, S005, S006, S014, S020, S027]
---
## Why error handling deserves a whole lesson

Welcome to lesson eleven. Today's topic is something every C programmer has written thousands of times without thinking about it: what a function does when it cannot do its job. In C the answer is almost always a return code. In C++ there are several answers, and part of becoming fluent in the language is knowing which one to reach for and being able to defend that choice. So this lecture has a slightly unusual goal. Besides learning mechanisms, you will learn to argue for a policy, because the sources we use genuinely disagree in emphasis, and that disagreement is useful.

We will go in five steps. First, what C does and where it breaks. Second, exceptions the modern way, together with RAII. Third, the two value types `std::optional` and `std::variant`. Fourth, C++23's `std::expected`. And fifth, how to choose between all of these for a given situation.

## What C does, and where it goes wrong

A typical C function reports failure through its return value. It returns minus one, or a null pointer, or a negative error code, and it often leaves the details in a global such as `errno`. On Windows you meet the same idea as `GetLastError`, and in COM as an `HRESULT` [S005]. Every caller has to check. Every layer in between has to pass the code upward by hand. And cleanup is that familiar ladder of `goto cleanup` labels at the bottom of the function.

The weak point is simple to state: nothing forces the check. A caller can ignore the return value, or forget to read the global, and the program carries on with bad data until it crashes somewhere far away or, worse, quietly produces wrong results [S005]. Sentinel values add a second trap. If minus one or zero is also a legitimate result, the caller cannot tell "not found" from "found it, and the answer is zero". Picture a C function that parses a port number and returns zero for bad input, when zero could itself be a legitimate value: the two cases are indistinguishable.

C also has a non-local exit: `setjmp` and `longjmp`, the "big jump" that skips straight back to an earlier point on the stack. In C++ this is dangerous. If the jump passes over stack frames that hold objects with non-trivial destructors, the behaviour is undefined, because those destructors are simply skipped [S020]. Think of a file wrapper or a lock guard in one of those frames; it would never release its resource. So the C escape hatch is off the table. C++ needs a mechanism that leaves a function early and still runs every destructor on the way out.

C++ offers two families of answers. The first is exceptions, where the failure travels automatically to whoever is able to handle it. The second is value-based results, namely `std::optional`, `std::variant` and, from C++23, `std::expected`, which make the failure case part of the return type, so that it cannot be overlooked [S005, S014, S027]. The rest of the lecture covers both.

## Exceptions the modern way

Let us begin with exceptions. The C habit we are replacing is the line "if the return code is not zero, clean up and return the code", repeated in every layer of the program.

The C++ Core Guidelines give four rules that together describe modern use [S001]. Rule E.2 says: throw an exception when a function cannot perform its assigned job. Rule E.3 says: use exceptions for error handling only, not for normal control flow. So you should not, for example, throw an exception as a clever way to "return" the index you found in a search. Rule E.6 says: use RAII to prevent leaks. And rule E.14 says: throw purpose-designed types, such as `std::invalid_argument` or your own class derived from `std::exception`, rather than throwing plain integers or string literals [S001, S005].

Rule E.6 is the heart of the whole design, so let us slow down on it. When an exception propagates out of a function, the runtime performs stack unwinding. It walks back through the exited frames and destroys every automatic object in them, in reverse order of construction. Because each resource is owned by an object whose destructor releases it, the resources are released automatically on the way out. That is why C++ has no `finally` keyword and does not need one [S001, S005]. Your `goto cleanup` ladder is replaced by destructors that you wrote once, in the class.

Microsoft's guidance adds several practical points [S005]. First, an exception cannot be silently ignored. If nobody catches it, the program calls `std::terminate`. Compare that with a return code nobody looks at. Second, throw by value and catch by reference. A handler should look like "catch a const reference to `std::exception`". Catching by value makes a copy, and if the thrown object was of a derived type, the copy keeps only the base part, which is called slicing. Third, don't catch what you cannot handle; let it travel to a layer that can. Fourth, and this one is absolute: never let an exception escape a destructor. Destructors must not throw [S005, S006]. Fifth, mark functions that cannot fail as `noexcept`. The classic example is a move constructor, as in the rule-of-five example we saw in an earlier lesson [S006].

What about cost? The usual fear is that exceptions are slow. According to Microsoft, the cost is close to zero when nothing is thrown. Actually throwing costs real work for every frame that is unwound, and that matters only in hot loops with frequent failures, or in memory-constrained systems. The advice is to measure rather than assume [S005].

Let me describe the first worked example in words. There is a small struct called `Tracer`. Its constructor prints "acquire" followed by a name, and its destructor prints "release" followed by the name. Then there is a function `parse_int` that walks through a string character by character. If the string is empty, or if any character is not a digit, it throws `std::invalid_argument` with a message such as "not a number: abc". Otherwise it builds up the integer value. In `main`, inside a try block, we create a tracer called T, then print the result of parsing "42", then try to parse "abc", and finally there is a line that would print "never printed". The catch block catches `std::invalid_argument` by const reference and prints "error:" followed by the message.

What does it print? First "acquire T". Then "42". Then the parse of "abc" throws. Now the important part: before the handler runs, the try block is left, and the tracer is destroyed during unwinding, so the next line is "release T". Only then does the handler print "error: not a number: abc". The "never printed" line is indeed never printed. That ordering, release before the handler, is RAII and unwinding in action.

### Bugs are not errors

One more distinction, and it is an important one. A violated precondition is a programming bug. An index out of range because of a logic mistake, or a null pointer that "cannot happen", is a bug in the program, not an error in the world. Bugs are checked with `assert`. Exceptions are for failures that can happen even in a correct program: bad user input, a missing file, a full disk [S005]. To be honest about the source: Microsoft's introduction also recommends exceptions for logic errors, but the same document then advises `assert` for conditions that indicate bugs. This course follows the second piece of advice.

So consider a function that binary-searches an array and documents the precondition "the array is sorted". A caller passing unsorted data has a bug. Such a violated precondition is a matter for an assertion, not for a thrown exception, and certainly not for a magic return value or a global error variable that callers can ignore [S005].

## optional: maybe a value

Now the value-based tools. The C habit for "maybe a value" is one of three things: a sentinel value, a boolean result plus an out-parameter, or a pointer that might be null.

C++17 gives us `std::optional` of T. An optional holds either a T or nothing. The value is stored inside the optional object itself; there is no heap allocation [S027]. A default-constructed optional is empty, and so is one assigned `std::nullopt` [S027]. To test it, you write "if opt", or call `has_value`. To read it you have three options: the star operator, the member `value`, or `value_or` with a fallback [S027].

Here is the trap, and it is worth repeating. Using the star operator on an empty optional is undefined behaviour. It does not check anything. The member function `value` is the checked access: on an empty optional it throws `std::bad_optional_access` [S027]. So "star" is fast and unchecked, "value" is checked and throws. cppreference puts the main purpose plainly: "A common use case for optional is the return value of a function that may fail." [S027] What an optional cannot do is tell you why it failed [S027, S014]. It only says "nothing here".

Now back to the port example. In C++ the parsing function returns an optional of int: the number when parsing succeeds, and `std::nullopt` otherwise. The caller tests the optional in an `if` before using it. Now a parsed zero and "bad input" are two different states, and the sentinel problem is gone [S027].

## variant: a type-safe union

The C habit for "one of several types" is a tagged union. You write a struct with an enum tag, say circle or rectangle, and a union holding either a circle or a rectangle. If you read the wrong member for the current tag, nothing stops you, and you get silent undefined behaviour.

C++17's `std::variant` is a type-safe union. It holds exactly one of its alternative types at a time, stored inline [S027]. Microsoft's overview of modern C++ recommends it over raw unions [S004]. There are several ways to get at the contents. The most important is `std::visit`. You pass it a callable and a variant, and it calls the callable with whichever alternative is currently active. In effect, the switch over the tag is generated for you, and every alternative must be handled for the call to compile. There is also `std::get` with a type, which throws `std::bad_variant_access` if that type is not the active one; `std::get_if`, which returns a null pointer instead of throwing; and `index` and `std::holds_alternative`, which tell you which alternative is active [S027].

The second worked example puts these together. A function `find_index` searches a vector of names and returns an empty optional instead of a magic minus one. Searching for "cy" in a list of three names prints "index: 2"; searching for a name that is missing and calling `value_or` with minus one prints "missing -> -1". Then a `Shape` is defined as a variant of a `Rect` with a width and a height, and a `Square` with a side. A small struct called `AreaOf` has one call operator per alternative: width times height for a rectangle, side times side for a square. Looping over a rectangle three by four and a square of side three and visiting each one prints "area 12" and then "area 9". No tag, no switch, and no way to read the wrong member.

The example ends with a surprise that comes from overload rules: initialising a variant from a string literal does not necessarily select the `std::string` alternative, because the conversions you inherited from C still operate inside modern library types. Work out which alternative is chosen, and why, when you meet it in the questions [S027].

## expected: value or reason, in C++23

Now the newest tool. Picture the C habit for a parser: a function that takes a pointer to a string pointer and a pointer to a double, returns zero on success or minus one on error, and writes the value through the out-parameter. The caller may ignore the status and read garbage from the out-parameter anyway [S014].

C++23 adds `std::expected` of T and E, in the header called `expected`. It holds either the expected value of type T or an error of type E. It is never valueless, and its storage is inline [S014]. To return an error you write "return `std::unexpected`" of the error value [S014]. Access mirrors optional. You test it with `has_value` or by converting it to bool. The star and arrow operators are undefined behaviour when it holds an error. The member `value` throws `std::bad_expected_access`. The member `error` returns the reason, and `value_or` gives a fallback [S014]. There are also so-called monadic members, `and_then`, `transform` and `or_else`, which let you chain processing steps without a ladder of if statements [S014].

The difference from optional fits into one sentence. An optional says "no value". An expected says "no value, and here is why" [S014, S027].

The lesson shows a fragment adapted from cppreference's number parser. Because this course targets C++20, it is a fragment rather than a runnable program. An enum class called `parse_error` has two values, invalid input and overflow. The function `parse_number` takes a string view, calls the C function `strtod` on it, and checks two things. If `strtod` consumed no characters, it returns `std::unexpected` of invalid input. If the result is infinite, it returns `std::unexpected` of overflow. Otherwise it removes the consumed prefix from the view and returns the double. The caller then writes "if r is truthy, use star r; otherwise report r dot error". For the inputs "42", "42abc", "meow" and "inf", the results are forty-two, forty-two, invalid input, and overflow [S014]. Notice what changed compared with the C version: the value is reachable only through the type, and the reason travels with it.

One caution from the same source: `expected` is a tool for expected, local failures. It does not replace exceptions everywhere [S014].

## Choosing a policy

So now we have exceptions, error codes, optional, variant and expected. Which one should you use? Here the sources disagree in emphasis, and that disagreement is the real lesson.

On one side there is the exceptions-first view. Microsoft says: "In modern C++, in most scenarios, the preferred way to report and handle both logic errors and runtime errors is to use exceptions." [S005] Its overview of modern C++ says the same [S004]. The arguments are the ones we have already seen: exceptions cannot be ignored, intermediate layers need no plumbing, RAII cleans up during unwinding, and the path where nothing goes wrong is fast [S005].

On the other side there are value-based and no-exception approaches. The Core Guidelines also treat exceptions as the default for most code, but rules E.25 through E.28 address environments that cannot use them at all. There they suggest simulating RAII with "is this object valid" checks, considering fail-fast termination with `abort`, and using error codes systematically [S001]. Meanwhile `std::optional` and `std::expected` give typed results that cannot be silently ignored, without throwing anything [S027, S014]. And even Microsoft suggests error codes in performance-critical loops where the error is detected and handled close together [S005].

How do you weigh them? The lesson gives five criteria, and I will go through them one at a time.

The first criterion is whether the failure is expected or exceptional. "Key not found" or "the user typed letters instead of digits" is routine, so it fits optional or expected. "The disk vanished in the middle of a save", deep in a call chain, is exceptional, and fits an exception [S001, S014].

The second criterion is the distance between detection and handling. If the failure is detected many layers below the code that can do something about it, exceptions carry it there without every layer forwarding codes. If the immediate caller handles it, a value-based result is simpler [S005, S014].

The third criterion is the environment. Hard real-time systems, memory-constrained systems and builds with exceptions disabled point to value-based results, error codes or fail-fast [S001, S005].

The fourth criterion is boundaries with C: a C interface is a place where your policy has to be decided deliberately. We will look at that boundary properly in lesson thirteen.

And the fifth criterion: bugs get `assert`, whatever your policy for errors [S005].

Let us apply these criteria to two different cases. Case one: a command-line tool reads a number typed by the user, and a typo is an everyday event handled by the very next line of code. Detection and handling are adjacent and the failure is routine, so a value-based result such as an optional or an expected fits [S027, S014]. Case two: a database library discovers, deep inside a commit, that the disk is full. The failure is rare, the code that can react is many layers above, and half-built objects must be cleaned up on the way, so an exception with RAII fits [S005, S001]. Notice that in both cases the answer came from naming the context, and that a violated precondition in either program would still get an `assert` [S005]. The explain question gives you two other contexts to argue for yourself.

There is no universally correct answer. A good answer names the context and justifies the choice.

## Common misconceptions

Before the recap, let me walk through the misconceptions this lesson targets. "Exceptions are always slow": no, the cost is near zero until you throw [S005]. "Use exceptions for bugs like a null dereference": no, bugs get assertions [S005]. "Catch by value": no, catch by reference, or you copy and slice [S005]. "Throwing from a destructor is fine": no, destructors must not throw [S005, S006]. "Exceptions are a neat way to return a found result": no, that is normal control flow, which rule E.3 rules out [S001]. "Star on an optional or an expected checks for emptiness": no, both are undefined behaviour when empty or holding an error; `value` is the checked access [S027, S014]. "An optional can tell me why it failed": no, that is the job of expected or of an exception [S014, S027]. And "unions are fine for variant data": use `std::variant`, which is type-safe and has checked access [S004, S027].

## Recap

C error codes and globals like `errno` can be silently ignored, and `longjmp` skips C++ destructors, which is undefined behaviour [S005, S020]. When a function cannot do its job, throw a purpose-designed type, catch it by reference, never throw from a destructor, and rely on RAII to make unwinding leak-free [S001, S005, S006]. Use `assert` for bugs, and keep exceptions out of normal control flow [S005, S001]. `std::optional` means "maybe a value", `std::variant` with `std::visit` is a type-safe union, and C++23's `std::expected` means "value or reason"; in all of them the star operator is unchecked and `value` throws [S027, S014]. Choosing between exceptions and value-based results is a design decision driven by how often the failure happens, how far away its handler is, the environment, and C boundaries [S001, S005, S014].
