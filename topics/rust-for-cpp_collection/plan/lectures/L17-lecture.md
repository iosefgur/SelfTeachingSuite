---
id: L17
title: "FFI and interop: calling C, being called by C, and where C++ fits"
minutes: 18
sources: [S002, S003, S007, S009, S010, S011, S012, S016, S019, S020]
---
## Two languages, one process

Welcome to lecture seventeen. Very few Rust projects start from nothing. Most of them have to live next to existing C or C++ code: a C library you want to call, a C program that should call your new Rust code, or a large C++ codebase that is being moved to Rust piece by piece. The common language at that border is C. Not C++, but plain C, because C is the one thing every compiler on the platform agrees on: how a function is called, how a struct is laid out, and what a string looks like in memory.

Today has six parts. Declaring C functions in Rust, using the edition 2024 syntax. Laying out shared data with the `repr` attributes. Converting strings at the border. Callbacks and exporting Rust functions to C. What changes when the other side is C++, and which tools exist for that. And finally Lab 4, where you link C and Rust together with the Microsoft toolchain in both directions.

## Declaring foreign functions

To call a C function, you declare it inside an `extern "C"` block, giving its Rust signature. In edition 2024 that block must be written as `unsafe extern "C"` [S011, S016]. The reason is honest: the compiler never sees the C header, so it cannot check that your declared signature matches the real function. By writing unsafe on the block, you take responsibility for that promise. If you write the old form without unsafe, edition 2024 rejects it with the message "extern blocks must be unsafe", with no error code. Older code and many tutorials still use the 2021 form [S003]. Read it, but do not write it.

Each function declared in such a block is unsafe to call by default, so every call needs an unsafe block, otherwise you get E0133, the same error as in the last lesson. But since Rust 1.82 you can mark individual items in the block with the word `safe` [S011, S012]. A function marked safe is called like any ordinary Rust function, with no unsafe block. Do this only when no possible argument value can cause undefined behaviour. The absolute-value function for longs, `labs`, is the lesson's example: any long you pass in is fine. The function `strlen` is the opposite: give it a pointer that is not to a NUL-terminated string, and it reads memory it should not, so it stays unsafe.

For the parameter types, use the C type aliases from the `std::ffi` module: `c_int`, `c_long`, `c_char` and `c_void`. They matter, because the C types do not have the same size everywhere. A `c_long` is thirty-two bits on Windows and sixty-four bits on Linux, exactly like C's long [S009]. If you wrote a Rust sixty-four-bit integer instead, your declaration would be wrong on Windows.

Functions from the C runtime are linked automatically. For any other library you either put a `link` attribute with the library name on the block, or, more flexibly, tell Cargo from a build script, which is what Lab 4 does [S016].

## Data across the border: repr

Next, structs. By default, Rust does not promise any particular field order or padding; that is the `repr(Rust)` layout from lesson seven. For data shared with C you add the attribute `repr(C)`. Then the fields are laid out in declaration order, with C alignment and padding, and that layout is defined by the Reference [S010]. A struct with a byte, a thirty-two-bit integer and another byte is twelve bytes under `repr(C)`: one byte, three bytes of padding so the integer is aligned, four bytes of integer, one byte, and three bytes of tail padding so the size is a multiple of four. That twelve is guaranteed, unlike anything you observe about the default layout.

Two other `repr` forms are worth knowing. `repr(transparent)` is for a newtype with a single field: the wrapper gets exactly the same ABI as its field. So a `Meters` type wrapping a double can be passed where C expects a double, while Rust code still enjoys the type safety of a distinct type [S010]. And `repr(u8)` or `repr(i32)` on an enum without fields fixes the type of its tag. Here is a trap, though. A C function can return any integer, including one that matches no variant of your enum. For a Rust enum, a value with an invalid tag is undefined behaviour, as we saw last lesson. So receive C enums as plain integers, and convert them with a `TryFrom` implementation that can reject bad values [S010, S016].

The last data rule concerns function pointers. A Rust function pointer can never be null. A C callback parameter, though, often can be. The Rust type for a nullable C callback is an Option of an `extern "C"` function pointer. Thanks to the null-pointer optimisation, that Option has exactly the size of a plain pointer, with None represented by null [S016, S009]. So the C side sees an ordinary pointer, and the Rust side is forced to handle the null case.

## Strings: CStr, CString and c-string literals

Strings are where C and Rust differ the most. A Rust string is a pointer and a length; it has no terminating NUL byte, and a string slice may even contain a NUL byte in the middle. A C string is a pointer to bytes ending at the first NUL [S003, S016]. Two types bridge the gap, plus a literal syntax.

When C gives you a char pointer, you wrap it with `CStr::from_ptr`, inside an unsafe block, because you promise that the pointer really points to a NUL-terminated string that stays alive. You get a borrowed C string, much like a C++ `string_view`, and calling `to_str` on it checks that the bytes are valid UTF-8 and gives you an ordinary Rust string slice.

When you need to give C a char pointer, you create a `CString` from your text. That constructor can fail, because the text might contain an interior NUL, which C would read as the end of the string. If it succeeds, you get an owned, NUL-terminated buffer, and its `as_ptr` method gives the pointer, like `c_str` on a C++ string. For constants, Rust 1.77 added C-string literals: the letter c directly in front of a quoted string, which produces a static borrowed C string with the NUL already in place [S012].

Two mistakes to avoid. First, calling `as_ptr` on a Rust String gives a pointer to bytes, not to C chars, and there is no terminating NUL, so passing it where C expects a char pointer is a type error, E0308, and would be a bug even if it compiled. Second, keep the CString alive for as long as C uses its pointer. If you create a CString and take its pointer in one expression, the temporary CString is dropped at the end of the statement, and the pointer dangles [S016].

The lesson's second worked example shows this in practice. A small function `parse_c` takes a Rust string, converts it into a CString with an early return of None if that fails, and calls C's `atoi` with the pointer while the CString is still alive in a local variable. Called with "42" it returns Some forty-two; with "17abc" it returns Some seventeen, because `atoi` stops at the first non-digit; and with a string containing a NUL in the middle, the conversion fails and it returns None. A second function, `shout`, takes a borrowed C string and builds an uppercase Rust string by calling C's `toupper`, declared safe, on each byte. Passed the literal "ffi ok", it returns the uppercase version.

## Callbacks and exports

A Rust function declared with `extern "C"` uses the C calling convention, so you can hand it to C as a function pointer, and C can call back into Rust [S016, S002]. The first worked example does exactly this with the C library's `qsort`. It declares `qsort` with a nullable comparator parameter, and writes a Rust comparator, an `extern "C"` function that takes two void pointers, reads them as thirty-two-bit integers inside an unsafe block, and returns the result of comparing them. Then it sorts an array of five, minus one, three and zero by passing the array's pointer, its length, the size of one element, and Some comparator. The array comes back as minus one, zero, three, five. The same example calls `labs` without unsafe, because it was declared safe, calls `abs` and `strlen` inside unsafe blocks, and prints the size of a `repr(C)` header struct with a byte, a thirty-two-bit integer and a byte, which is twelve.

The other direction is exporting. To let C call a Rust function, you write it as a public `extern "C"` function and put the attribute `no_mangle` on it, so the symbol keeps its plain name instead of Rust's mangled one. In edition 2024 that attribute must be written as unsafe, with `no_mangle` in parentheses after the word unsafe, because an unmangled symbol can clash with another symbol of the same name in the final program. The 2021 spelling without unsafe fails with "unsafe attribute used without unsafe", again with no error code [S011, S016]. You then build the crate as a static library or a C-compatible dynamic library, and write or generate a C header for it.

One rule protects you from a whole class of crashes: a panic must not unwind through an `extern "C"` function. If a Rust panic or a C++ exception may cross the border, use the ABI string "C-unwind" instead of "C", or catch the panic at the border before it escapes [S016].

## Where C++ fits

C++ is harder than C, for two reasons. First, C++ has no stable ABI for classes, templates or exceptions, so plain FFI can only talk to C++ through `extern "C"` shim functions written on the C++ side [S002, S019].

Second, and more fundamental: every Rust move is a plain memory copy. Rust assumes that any value can be copied bit for bit to a new address [S016]. C++ objects do not work that way. They may hold pointers into themselves, and their move constructors may have side effects. So Rust code cannot move a C++ object by value. C++ objects stay on the C++ heap, behind a pointer such as a unique pointer, or are pinned in place [S002]. That is also why the cxx library refuses to pass a C++ string or vector by value, and only allows them by reference or behind a pointer [S019].

Three tools handle FFI at scale, and the lesson treats them as concepts only, since they are crates or external programs. Bindgen reads C headers, or simple C++ headers, and generates the Rust declarations. It needs libclang from LLVM [S020]. Its C++ support has real limits: it cannot generate bindings for template functions or for methods of template classes, because it cannot instantiate templates, and constructors and destructors are bound but not called automatically [S020]. A common layering is a crate ending in "sys" that holds the raw generated bindings, plus a separate crate that wraps them in a safe interface [S020, S007]. Cbindgen goes the other way: it generates a C or C++ header from your Rust `extern "C"` interface. And cxx defines one bridge module that both sides agree on, with mapped types, so a Rust `UniquePtr` corresponds to a C++ unique pointer, and there are Rust-side types for C++ strings and vectors, with no copying or serialisation at the border [S019]. This is the approach that Chromium and Android use [S002].

## Lab 4: linking C and Rust with MSVC

Lab 4 has a runnable core and an evidence part. The core is the first worked example, which you run and then adapt in the code exercise: sort a different array in descending order with `qsort`, by reversing the comparison, and print the size of a `repr(C)` struct with a byte, a sixteen-bit integer and a byte. Work out the size you expect before you run it.

The evidence part needs the Visual Studio native tools command prompt. In part a, C calls go into Rust. You write a tiny C file with an `add_c` function and an `apply_c` function that calls a function pointer and multiplies the result by ten. You compile it with the dynamic C runtime switch, slash MD, and turn it into a static library. Then a Cargo build script prints two lines: one adds the C folder to the library search path, and one links the static library. Your Rust code declares the two functions, marking `add_c` safe, passes a Rust `extern "C"` function that adds one, and prints the two results. The slash MD switch selects a C runtime; why it should match the one Rust links is part of what you report.

In part b, Rust goes into C. You make a library crate of the static library type, export an unsafe `rust_sum` function with the unsafe `no_mangle` attribute and a Safety section, which builds a slice from a pointer and a length and sums it. You ask Cargo to print the native static libraries the library needs, a list of Windows system libraries, because the static library contains Rust's standard library, which depends on them. Then you compile a small C program that declares `rust_sum`, link it with your library and those system libraries, and it prints the sum of one, two, three and four.

## Misconceptions

To finish, the misconceptions from the lesson. An extern block without unsafe is not fine in edition 2024; it is rejected [S011]. A Rust string slice cannot be passed to C as a char pointer; it is not NUL-terminated and may contain NULs, so use a CString or a C-string literal [S016]. The `repr(C)` layout and the default layout are not the same; only `repr(C)` is defined to match C [S010]. A Rust panic does not travel through C frames like an exception, not through `extern "C"` [S016]. And Rust cannot hold a C++ string by value, because Rust moves are memory copies [S002, S019].

## Recap

In edition 2024, C functions are declared in an `unsafe extern "C"` block, where items are unsafe to call unless you mark them safe, and Rust functions are exported with the unsafe `no_mangle` attribute and the C ABI. Shared structs use `repr(C)`, newtypes can use `repr(transparent)`, incoming C enums arrive as integers, and nullable callbacks are an Option of an `extern "C"` function pointer. A borrowed C string is a CStr, an owned NUL-terminated buffer is a CString that must outlive its pointer, and C-string literals give static ones. Panics must not unwind through plain "C", and C++ objects cannot be moved by Rust, so they stay behind pointers. For C you link with a build script or as a static library, and at scale you reach for bindgen, cbindgen or cxx.
