---
id: L07
title: "Strings, containers & span"
minutes: 18
sources: [S001, S004, S008, S011, S016]
---
## Where we are

Welcome to the lecture on strings, containers and span. A large part of everyday C code is bookkeeping: a character buffer and the hope that it is big enough, an array pointer and a separate count, a `realloc` that may move everything. Today we look at the standard C++ types that take over that bookkeeping, and at the few places where the old C dangers come back in a new costume.

There are five parts. First, `std::string` as the replacement for character buffers. Second, `std::string_view`, a non-owning pair of pointer and length. Third, the standard containers, with `std::vector` first. Fourth, iterator invalidation, which is really `realloc` in disguise. And fifth, `std::span`, together with two small C++17 conveniences: structured bindings and `if` with an initializer.

## std::string replaces char buffers

Picture the C way of building a name. You declare a character array of sixty-four bytes, you `strcpy` the first name into it, you `strcat` a comma and a space, and you `strcat` the last name. And you, not the compiler, are responsible for checking that sixty-four bytes is enough. `std::string`, from the header `string`, owns its characters and grows as needed, and that removes most of the classic C-string bugs [S004].

`std::string` is a value type, and that changes how the operators behave. Assignment copies the text. The double equals operator compares the contents, character by character, not the addresses, which is the mistake every C beginner makes with two `char` pointers. Plus and plus-equals concatenate. And `size` gives you the length without you having to scan for the terminating zero yourself. So the whole C sequence above becomes one line: the name is the first name plus a comma and space plus the last name, and there is no buffer size to guess. Comparing that name to a literal with double equals really compares the characters.

Of course you still live in a world full of C libraries. When a C function needs a `const char` pointer, you call `c_str` on the string, and you get a NUL-terminated character pointer suitable for a C API [S004][S008]. `std::string` is also a contiguous container, like `vector`, so it interoperates with C through its data pointer [S008].

The first worked example puts this together. It builds "hello, world" from a variable holding "hello", a literal comma and space, and the literal "world". It prints the string together with its size, which is twelve. It compares the string with the literal "hello, world" using double equals and prints "equal". And finally it hands `c_str` to the C function `strlen`, which also reports twelve. So the C++ string and the C view of the same text agree.

## string_view: a pointer and a length, owning nothing

Now a design question. You write a function that only reads text, for example one that returns the first word of a sentence. What should the parameter type be? A `const char` pointer loses the length, and every caller who holds a `std::string` has to call `c_str`. A const reference to `std::string` needs an actual `std::string` object to bind to. C++17 answers with `std::string_view`, from the header `string_view`. Conceptually it is a `const char` pointer plus a size, and it never allocates and never copies the characters [S008]. It is the recommended type for read-only string parameters [S004], and because it is cheap to copy, you pass it by value [S008].

Two consequences follow directly from the phrase "pointer plus length", and both are worth saying slowly.

The first consequence: a view is not necessarily NUL-terminated. If you take a view of part of a string, for example with `substr`, there is no zero byte at its end. The characters simply continue. So the view's `data` pointer must not be passed to a C function that expects a C string [S008].

The second consequence: a view owns nothing. It does not keep the characters alive, exactly like a `const char` pointer into a buffer that someone else frees [S008]. A view of a string literal is fine, because literals live for the whole program. But a view initialised from a temporary `std::string` dangles as soon as that temporary dies at the end of the statement [S008]. And here is a trap for people who already know some C++: binding a view to a temporary does not extend the temporary's lifetime, the way binding a const reference to `std::string` would [S011].

The second worked example shows both the use and the danger. The function `first_word` takes a `string_view` by value, finds the first space, and returns either the whole view or a sub-view up to that space. Called with the literal "hello there", it returns "hello". Called with a `std::string` holding "alpha beta gamma", it returns "alpha". Both results are safe, because they point into the literal and into the string, and both are alive while they are printed. Then the example warns, in a comment, against calling `first_word` on a temporary `std::string` and keeping the result: the temporary is destroyed at the end of the line, and the view is left pointing at freed memory. Notice also that the "alpha" view is followed in memory by " beta gamma", so its `data` pointer is not a C string for "alpha" [S008].

## Containers: vector first

The C way to hold "some number of things" is either a fixed array or a buffer from `malloc` and `realloc`, plus a count variable that you keep in sync by hand. Microsoft's guide to modern C++ says it plainly: stop using C-style arrays, use `std::vector`, and when a legacy C API needs the data, pass the vector's `data` and `size` [S004]. A vector stores its elements contiguously, just like your C buffer, and it manages growth, copying and cleanup for you.

Here is a short decision guide with four containers [S004][S008]. `std::vector` is the default sequence; it is contiguous and C-compatible through `data`. `std::array` has a size fixed at compile time and stores its elements in place, with no heap; it replaces a C array of fixed size, but it does not decay to a pointer. `std::map` keeps its elements sorted by key, with logarithmic operations, and Microsoft's guide recommends it as the default associative container. `std::unordered_map` is a hash table; it is constant time on average but linear in the worst case, and it has no ordering, so you reach for it when profiling shows that lookups matter [S008][S004].

A word on threads, since people often assume too much. Containers are not "thread-safe" in general. Several threads may use one container concurrently through const operations, and threads may modify different elements, but anything that may invalidate iterators must not run at the same time as any other use [S008].

## Invalidation is realloc in disguise

You know this C bug. You keep a pointer called `first` to the start of a buffer, then you `realloc` the buffer to twice its capacity. The block may have moved, and `first` may now point into freed memory. `std::vector` does the very same thing internally. When a `push_back` exceeds the current capacity, the vector allocates a bigger block, moves the elements over and frees the old block. After that, all pointers, references and iterators into the vector are invalid. Even without a reallocation, an insertion invalidates those at or after the insertion point, and the `end` iterator is always invalidated by a modification [S008].

Picture a vector of doubles and a pointer `last` that takes the address of its final element. Then the code calls `resize` with a much larger size. That call may reallocate. If it did, dereferencing `last` is undefined behaviour, because it points into the old, freed block. The Core Guidelines name this rule directly: do not dereference an invalid pointer [S001][S008].

What are the safer habits? Keep an index instead of a pointer, because index two is still index two after the vector moves. Or acquire the pointer again after the modification. And note that node-based containers behave differently: inserting into a `std::list`, a `std::map` or a `std::set` never invalidates the existing iterators [S008].

## span: pointer and count done right

C passes arrays as two parameters, a pointer and a count, and hopes that the two stay in sync. The Core Guidelines put this as a principle: if you pass a pointer, pass the element count with it [S001]. C++20's `std::span`, from the header `span`, bundles the two. A span is a non-owning view over contiguous elements, the type-safe replacement for the pointer-and-count parameter pair [S008][S001].

Imagine a function `sum` that takes a span of `const int`. You can call it with a vector of integers, with a `std::array` of integers, or with a plain C array, and each converts implicitly; the size travels along automatically. A span of `const int` means "I only read the elements". A span of plain `int` lets the function modify the elements in place. Like `string_view`, a span owns nothing, so it must not outlive the data it views [S008]. Use it for function parameters, not for storing data.

The third worked example compares the two styles side by side. A C-style function `sum_c` takes a pointer and a count and adds up the elements in a loop. A C++20 function `sum_span` takes a span of `const int` and uses a range-for loop. A vector holds the numbers one to five. The program calls `sum_c` with the vector's `data` and `size`, and `sum_span` with the vector itself, and both print fifteen. The C interface still works; the span version simply cannot get the count wrong.

## Structured bindings and if with an initializer

Two small C++17 features make container code much tidier.

Iterating over a `std::map` gives you key and value pairs, and writing `first` and `second` everywhere is noise. Structured bindings let you name the parts. You write a range-for loop over the map with `const auto` reference, and in square brackets the names `name` and `age` [S016]. Structured bindings work for arrays, for tuple-like types such as `pair` and `tuple`, and for plain structs with public members [S016].

Watch the qualifier, though. Plain `auto` with square brackets first copies the whole object into a hidden variable and binds the names to that copy. If you want the names to refer to the original object, write `auto` reference, or `const auto` reference [S016].

C++17 also lets you put an initializer inside an `if`, which keeps helper variables scoped to the test [S016]. The lesson's example inserts "Ann" into a set of names. The `insert` call returns a pair: an iterator and a flag that says whether something new was inserted. The `if` statement unpacks that pair with a structured binding into `it` and `inserted`, then a semicolon, then tests `inserted`. Inside the branch you may use the iterator. After the `if`, both names are out of scope, so they cannot leak into the rest of the function.

The end of the third worked example shows both features. A map from names to ages holds "bob" with twenty-seven and "ann" with thirty-one. The loop with structured bindings prints "ann 31" first and then "bob 27", because a map is sorted by key, not by insertion order. Then a small set of numbers is given an `if` with an initializer around an `insert` of a value that is already in the set. The flag is false, so the program prints "inserted: 0".

## Porting one C function, step by step

Let us put the whole lesson to work on one imaginary C function, so you can hear the decisions in order. Suppose the C function receives an array of integer scores as a pointer and a count, and a name as a `const char` pointer. Inside, it builds a label in a fixed character buffer with `strcpy` and `strcat`, and it collects the passing scores into a buffer that it grows with `realloc`, while keeping a pointer to the first passing score.

Step one is the parameters. The pointer and the count become a single span of `const int`, because the function only reads the scores and the count now travels with the pointer [S001][S008]. The name becomes a `string_view` passed by value, because the function only reads it, and callers may pass either a literal or a `std::string` without any copy [S004][S008].

Step two is the label. The fixed buffer with `strcpy` and `strcat` becomes a `std::string` built with plus, so there is no size to guess [S004]. If the label must be handed to an old C logging function, you pass `c_str` of that string, not `data` of the view, because only the string guarantees a terminating zero [S008].

Step three is the growing buffer. The `malloc` and `realloc` pair becomes a `std::vector` of `int`, filled with `push_back` [S004]. And here the old bug would come back if you kept the habit of holding a pointer to the first passing score: the next `push_back` may reallocate and leave that pointer dangling, exactly as `realloc` did [S008]. So you keep the index zero instead, or you take the address only after the vector has stopped growing [S008].

Step four is the result. If the function later needs to hand the vector to a C API, it passes `data` and `size` [S004]. And if it should return a lookup table from names to counts, a `std::map` gives sorted output, which a structured-binding loop can print with readable names [S004][S016].

Notice that every step removed a piece of manual bookkeeping, but two dangers survived in a new form: a view that outlives its text, and a pointer that outlives a reallocation. Those are the two things to listen for whenever you review C++ code written by a C programmer.

## Common misconceptions

Let me close with the misconceptions the lesson lists. "A string view's `data` is a C string." It may not be NUL-terminated [S008]. "A `string_view` keeps its string alive." It does not, and a view of a temporary dangles [S008][S011]. "Pointers into a vector stay valid after `push_back`." Not if the capacity changes; that is `realloc` again [S008]. "`unordered_map` is always constant time." On average yes, in the worst case linear [S008]. "Standard containers are thread-safe." Only within the limited guarantees we discussed [S008]. "Raw arrays are faster than vector." The guidance is to stop using C arrays and to pass `data` to legacy APIs [S004]. And "plain `auto` with square brackets binds references to the original." It binds to a copy unless you write `auto` reference [S016].

## Recap

`std::string` owns and grows its text; plus, double equals and `size` replace `strcat`, `strcmp` and `strlen`, and `c_str` lends a C string to C APIs [S004][S008]. `std::string_view` is a non-owning pointer and length for read-only parameters, not NUL-terminated, and it never keeps the text alive [S008][S011]. Default to `std::vector`, give C APIs its `data` and `size`, use `std::array` for fixed sizes, `std::map` by default and `unordered_map` as an optimisation [S004][S008]. Any insertion can reallocate a vector and invalidate every pointer and iterator into it, so keep indices instead [S008][S001]. And `std::span` replaces pointer-and-count parameters, while structured bindings and `if` with an initializer tidy up map and set code [S001][S008][S016].
