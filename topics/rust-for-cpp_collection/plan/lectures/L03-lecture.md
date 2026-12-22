---
id: L03
title: "Strings, slices, arrays and Vec (Lab 1: port a C tool)"
minutes: 18
sources: [S001, S004, S005, S018, S024, S027]
---
## From char pointers to fat pointers

Welcome to lecture three. So far we have rewired syntax habits and learned that Rust moves values by default. Today we meet the data types you will use in almost every program: strings, arrays, slices and vectors. If you come from C, your mental model of a string is a pointer to characters ending in a zero byte, and your model of an array is a pointer plus a length that you carry around separately and hope you never get wrong. If you come from modern C++, you know `std::string`, `std::string_view`, `std::span` and `std::vector`. Good news: every one of those has a close Rust counterpart. The differences are where the safety comes from, so we will focus on them.

Today has four parts. First, the two string types, `String` and `&str`, and why you cannot index a string with an integer. Second, arrays and slices. Third, `Vec` and a quick tour of the other standard containers. And fourth, formatted output, which prepares you for the lab, where you port a small C tool to Rust.

## String owns, str borrows

Rust has two main string types [S001, S005]. The first, `String`, owns a growable buffer on the heap, much like `std::string`. The second is written with an ampersand followed by `str`, and it is a borrowed view of UTF-8 bytes that someone else owns. It is Rust's version of `std::string_view`, with one important extra guarantee: its contents are always valid UTF-8 [S001]. A string literal in quotes is a borrowed `str` with the static lifetime, a view into the program's read-only data.

The ampersand means borrow. A borrow is a reference that does not own what it points to. We study the full rules in lesson five. For today you need just one: a borrow can never outlive the thing it points to, and the compiler checks that.

Now, which C and C++ habits no longer hold [S001, S018]?

First, there is no terminating zero byte. A borrowed string is a pointer plus a length, what Rust people call a fat pointer. And its `len` method gives the length in bytes, not in characters. The word "élan", with an accented e, has four characters but a length of five, because the accented e takes two bytes in UTF-8. A common misconception is that `len` counts characters; it counts bytes [S001].

Second, you cannot index a string with an integer. If you take a `String` holding "héllo" and write `s` bracket zero, the program does not compile. You get error E0277, which says that the type `str` cannot be indexed by an integer. Why does Rust refuse, when C++'s `std::string` would happily give you a char? Because byte zero might be only half of a multi-byte character, so "the element at index zero" is ambiguous [S001, S005]. Rust makes you say what you mean. If you want the first byte, you ask for the string as bytes and take element zero; you get a `u8`. If you want the first character, you ask for the characters with `chars` and take the next one; you get an `Option` of `char`, because the string might be empty. And if you want the number of characters, you count the `chars` iterator.

Third, you can slice a string by a byte range, for example bytes zero to two, but the range must fall on character boundaries. Slicing the first byte out of "élan" would cut the accented e in half, so it compiles but panics at run time.

To join strings you can use `push_str` to append, the `format!` macro to build a new string, or the plus operator, which takes the left-hand `String` by value, so it moves.

Here is the most useful piece of advice in this part. When a function only needs to read a string, take a borrowed `str` as the parameter, not a reference to a `String`. A reference to a `String` converts automatically to a borrowed `str`, so a function that takes the borrowed `str` accepts literals, owned strings and sub-slices alike. The Rust design patterns book lists this as the idiom "use borrowed types for arguments" [S024]. It is exactly the advice you know from C++ to take a `string_view` parameter.

Let me describe a small example. A function `count_vowels` takes a borrowed `str` and loops over its characters, counting those that are a, e, i, o, u or the accented e. In `main` there is an owned string "élan vital" and a literal "rust". The program prints the byte length and the character count of the owned string, which differ because of the accent. It prints the first character, which comes back wrapped in `Some`. It prints the first byte in hexadecimal. And then it calls `count_vowels` three times: with a reference to the owned string, with the literal, and with a sub-slice of the owned string starting at byte six. One signature, three kinds of string, no copies.

## Arrays and slices

Rust's fixed-size array is written with square brackets containing the element type, a semicolon, and the length. The length is part of the type, just like `std::array` of T and N. An array is `Copy` if its element type is `Copy`, and, unlike a C array, it never decays to a pointer [S001].

A slice is written as an ampersand followed by square brackets around the element type, or with ampersand mut for a mutable one. It is a fat pointer, a data pointer plus a length, to a run of elements that lives inside an array, a vector, or another slice. It is Rust's `std::span` [S004, S018]. Borrowing elements one up to three of a vector, written with the range one dot dot three, gives you elements one and two. Borrowing with just two dots gives you all of them.

And here is the big difference from C and from C++'s `operator[]`: indexing is bounds-checked. Asking for element ten of a three-element collection does not read past the end; it panics with an index out of bounds message. If being out of range is a normal outcome in your program, use the `get` method instead. It returns an `Option` of a reference: `Some` with the element, or `None` [S001, S004]. Microsoft's best-practice chapter for C++ programmers recommends `get` and iterators over unchecked indexing [S004]. So the misconception "an out-of-bounds index is undefined behaviour, as in C++" is wrong in Rust; it panics, and `get` gives you a fallible lookup [S004].

The parameter advice from strings carries over. A function that only reads a sequence should take a slice. It then accepts a reference to an array, a reference to a vector, and any sub-slice, just as a span parameter accepts any contiguous range.

Picture a function `sum` that takes a slice of `i32` and adds up its elements. In `main` there is an array of one to five, and a vector created with capacity four into which we push ten, twenty and thirty. Calling `sum` on the whole array gives fifteen, on the vector gives sixty, and on the sub-slice of the array from index one to four, which is two, three and four, gives nine. Then the program asks the vector for element one with `get`, which gives `Some` twenty, and for element seven, which gives `None`. Finally it reads the last element with ordinary indexing at length minus one, which is thirty. If you change that index to seven, the program panics instead of reading garbage.

## Vec and the container map

`Vec` of T is `std::vector` of T: a heap buffer with a length and a capacity, amortized constant-time `push`, and insertion or removal at index i that costs time proportional to the number of elements after i [S027]. You create one with `Vec::new`, with `Vec::with_capacity` when you know roughly how many elements are coming, or with the `vec!` macro and a list of initial elements. A reference to a vector converts to a slice automatically.

There are three ways to loop over a vector, and they show ownership at work [S005]. A `for` loop over a reference to the vector borrows each element. A `for` loop over a mutable reference gives you mutable borrows, so you can change elements in place. And a `for` loop over the vector itself, with no ampersand, moves the elements out and consumes the vector; afterwards the vector is gone.

The rest of the standard containers map quite directly [S004, S027]. `std::array` becomes the fixed array, `std::span` becomes the slice. `std::deque` becomes `VecDeque`, which is a growable ring buffer, so do not assume its contents are contiguous like a vector's [S027]. The unordered map and set become `HashMap` and `HashSet`, which use SipHash by default and iterate in an arbitrary order. The ordered map and set become `BTreeMap` and `BTreeSet`, which are sorted. The priority queue becomes `BinaryHeap`, a max-heap. And `std::list` becomes `LinkedList`, which both the standard library documentation and Microsoft's guide describe as rarely the right choice.

## Formatting output

The C tool you will port prints with format strings such as percent zero eight z x for an offset and percent zero two x for a byte. Rust's `println!` and `format!` macros use curly-brace placeholders, with a format specification after a colon. Colon zero eight x means hexadecimal, zero-padded to eight digits. Colon zero two x is two hex digits. A greater-than sign and a width right-aligns, a less-than sign and a width left-aligns, and a question mark asks for debug output. The format string is checked against its arguments at compile time, so the whole family of printf format-string bugs disappears. Microsoft's chapter on macros covers format strings and the capture of names inside the braces [S004].

## The lab: porting a C word counter and hex dump

In the lab you take a short C program that does two jobs. First it counts lines, words and bytes, like the Unix tool `wc`. Then it prints a hex dump with sixteen bytes per line: an eight-digit offset, the bytes in hexadecimal, and an ASCII column where unprintable bytes show as dots. The C version is typical C: it walks the input with an index, keeps an "in a word" flag, and builds each line in fixed-size character buffers with `sprintf`, computing how many bytes remain at the end.

Your port keeps the behaviour but changes the style, and the rules steer you towards the ideas of today. You do not do index arithmetic for the dump; instead you ask the input for its bytes and call `chunks` with sixteen, which hands you one sub-slice of up to sixteen bytes at a time, and you keep a running offset. Each chunk is a slice, so it carries its own length and cannot be overrun. You count words with `split_whitespace` and lines by counting newline bytes. You build each hex line as a `String`, and print it padded with a left-aligned width of forty-seven. And a byte appears as itself in the ASCII column if it is a visible ASCII character or a space, otherwise as a dot [S001, S004].

There is also an optional Cargo part where the input comes from a file named on the command line. That is where the difference between a string and bytes really shows. A file is arbitrary bytes, not guaranteed to be UTF-8, so the dump works on a byte slice, and counting words needs a conversion that tolerates invalid UTF-8 first. And reading the first command-line argument returns an `Option`, so a missing argument must be handled, instead of reading past the end of argv as a careless C program might [S001, S005].

## What the dump looks like

It helps to know what the finished port should look like, without spoiling the lab. The output opens with one counts line: lines, words and bytes. Then come the dump lines, sixteen bytes each, with a short final row when the input length is not a multiple of sixteen. Each dump line has an eight-digit hexadecimal offset, the bytes in hexadecimal, and the ASCII column between vertical bars, with dots for bytes that are not printable. The exact numbers and rows are yours to produce and to check against the expected output in the lab.

The hex part of a short last row has to be padded so that the ASCII column still lines up, and that is exactly what the left-aligned width in the format spec does for you.

Notice what you never had to think about in the Rust version: how many bytes remain in the last row, whether a buffer is big enough for a formatted line, or whether a hex buffer was terminated. Each chunk knows its own length, each `String` grows as needed, and the format string is checked at compile time [S001, S004].

## Five traps to remember

Before the list, one more word on why the borrowed parameter types matter so much. A function that takes a slice or a string slice does not care where the data lives: on the stack in an array, on the heap in a vector or a `String`, or in the program's read-only data as a literal. It only promises to read it. That makes one function reusable by every caller, without a single copy, exactly as a span or a string view parameter does in C++ [S004, S024].

Here are the five misconceptions this lesson is designed to remove.

First: "`len` counts characters". It counts bytes [S001].

Second: "a borrowed `str` is just a const char pointer". It is a pointer plus a length, it has no terminating zero, and it is always valid UTF-8 [S001, S018].

Third: "an out-of-bounds index is undefined behaviour, like `operator[]`". In Rust it panics, and `get` gives you an `Option` when out of range is a normal outcome [S004].

Fourth: "pass a reference to a `String` or a reference to a `Vec` to functions". Prefer the borrowed types, a string slice and a slice, so that one signature serves every caller [S024].

And fifth: "a `VecDeque` is contiguous, like a vector". Not necessarily; it is a ring buffer, so its elements may wrap around the end of its storage [S027].

## Recap

`String` owns its buffer and a borrowed `str` views someone else's; both are UTF-8 with no terminating zero, and `len` counts bytes. Strings cannot be indexed by integer, error E0277, so you ask for bytes, for characters, or for a byte range that lands on character boundaries. The fixed array is `std::array`, the slice is `std::span`, and `Vec` is `std::vector`. Indexing is bounds-checked and panics when out of range, while `get` returns an `Option`. And functions that only read should take borrowed types: a borrowed `str` for text and a slice for sequences.
