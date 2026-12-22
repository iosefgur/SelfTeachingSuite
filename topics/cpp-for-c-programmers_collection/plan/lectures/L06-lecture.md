---
id: L06
title: "Dynamic memory & smart pointers"
minutes: 19
sources: [S001, S002, S004, S007, S017]
---
## Where we are

Welcome to the lecture on dynamic memory and smart pointers. In the last two lessons you met two big ideas. The first was RAII: an object whose destructor releases a resource, so that cleanup happens on every exit path without a single `goto cleanup`. The second was ownership transfer with move semantics: the source hands over its resource and is left empty. Today we put those two ideas to work on the most common resource of all, heap memory.

If you come from C, your hands already know a pattern by heart. You call `malloc`, you check the result for null, you use the memory, and somewhere later you call `free`, hopefully exactly once, and hopefully on every path out of the function. Today we will see what changes when you write C++. There are five parts. First, how `new` and `delete` differ from `malloc` and `free`. Second, `std::unique_ptr`, the default owner. Third, `std::shared_ptr` and `std::weak_ptr`, for the rarer case of truly shared ownership. Fourth, how parameter types say who owns what. And fifth, the short rule that ties it all together: no naked `new`.

## new and delete are not malloc and free

Start with the basic difference. In C, `malloc` gives you raw bytes, and nothing more. In C++, the expression `new T` with some arguments does two jobs: it allocates memory and it runs the constructor of `T` on that memory. The matching `delete p` runs the destructor first and then frees the memory [S002]. The C functions know nothing about constructors and destructors, and that is why the Core Guidelines tell you to avoid `malloc` and `free` in C++ code [S001].

There are four rules a C programmer has to re-learn here [S002].

The first rule: plain `new` does not return null when it fails. It throws an exception called `std::bad_alloc`. So the habit of writing `if p equals null, return minus one` right after a `new` is dead code. That branch can never be taken. The failure arrives as an exception instead.

The second rule: arrays need the array form of delete. If you allocated with `new int` with a count in square brackets, you must release with `delete` followed by empty square brackets. Using plain `delete` on an array is undefined behaviour, and this is true even for a type as simple as `int` [S002][S001]. Many C programmers think that for plain integers it cannot matter. The language says otherwise, and undefined behaviour means the compiler owes you nothing.

The third rule: never mix the two families. Do not call `free` on memory that came from `new`, and do not call `delete` on memory that came from `malloc` [S002].

The fourth rule: there is no `realloc` for memory that came from `new` with square brackets [S002]. `realloc` may move the bytes to a new place, and such a bitwise move breaks C++ objects [S002]. When you need a growing buffer, use `std::vector`, which grows correctly [S002].

There is also one habit you can simply drop. Deleting a null pointer is a harmless no-op, so writing `if p, then delete p` is redundant [S002]. Just write the `delete`.

Now picture a small fragment written with C habits. It allocates ten integers with array `new`. It then checks whether the pointer is null, which can never be true. And finally it releases the array with plain `delete`, without the square brackets, which is undefined behaviour. Three lines, and two of them are wrong in C++.

Even a perfectly correct pair of `new` and `delete` has a deeper problem. If the function returns early, or if an exception passes through, the `delete` is skipped and the memory leaks. That is the same problem that `goto cleanup` solved in C. The rest of this lesson hands the `delete` to an owner object, so that you never write it yourself.

## unique_ptr: one owner, no surprises

`std::unique_ptr`, from the header `memory`, owns exactly one object. It deletes that object when the `unique_ptr` itself is destroyed, reset or assigned a new value [S007]. In other words, it is the RAII class you wrote by hand in lesson four, but ready-made and tested [S004]. You create one with the factory function `std::make_unique`, giving it the type and the constructor arguments [S007].

The key property is that a `unique_ptr` is move-only. Think about why. If you could copy it, you would have two objects that both believe they own the same memory, and both would delete it. So the copy constructor is deleted, and the compiler refuses any attempt to copy. To pass ownership on, you write `std::move`, and after the move the source pointer is null [S007]. This is exactly the fix from lesson five: transfer ownership and null out the source [S017].

Let me walk you through the first worked example in the lesson. There is a small struct `D` whose constructor prints "D ctor" and whose destructor prints "D dtor". There is a function called `sink` that takes a `unique_ptr` to `D` by value and simply returns it. In `main`, we create `p` with `make_unique`. Then we call `sink` with `std::move` of `p`, and store the result in `q`. Ownership travels from `p` into the parameter, and from the parameter back out into `q`. After that, the program prints whether `p` is null, and it prints one, meaning true. When `main` ends, `q` is destroyed. The output is three lines: "D ctor", then "p null: 1", then "D dtor". The object was constructed once and destroyed once, and nowhere in the program did anyone write `delete` [S007].

Next, arrays. For arrays there is a special array form, a `unique_ptr` of `int` followed by empty square brackets. That form calls `delete` with square brackets, as it must, and it gives you the subscript operator so you can write `buf` of `i` [S007]. You create one with `make_unique` of the array type and a count. Be careful here. If you write a plain `unique_ptr` of `int` and hand it memory from array `new`, it will call the wrong form of `delete` [S007]. The type has to say "array".

The deleter is a template parameter of `unique_ptr`, and that makes it surprisingly useful for C code. You can give it any callable that releases the pointer: `fclose` for a `FILE` pointer, or `free` for memory that came from `malloc` [S007]. This matters because the default deleter calls `delete`, and calling `delete` on `malloc`'d memory is mixing the families again [S007]. The lesson's advice is to write the deleter as a small struct or a lambda rather than taking the address of a library function.

The second worked example shows this. There is a struct called `FreeDeleter` whose call operator takes a void pointer and calls `std::free` on it. The program creates a `unique_ptr` to an array of `int`, with `FreeDeleter` as the deleter, and initialises it from a call to `malloc` for four integers. Notice that the program still checks for null here, because `malloc`, unlike `new`, can return null. It fills the four elements with one, two, three and four, adds them up and prints "sum = 10". When `main` ends, `FreeDeleter` runs and calls `free`. The same pattern wraps any C pair of open and close functions, such as `fopen` and `fclose` [S007]. This is one of the best tools a C programmer gets in C++: you keep the C library, and you add automatic cleanup on top.

One caution before we move on. If you build a long linked list where each node holds a `unique_ptr` to the next node, then destroying the head destroys the next node, which destroys the next one, and so on, recursively. A very long list can overflow the stack that way. Cppreference shows an iterative destructor for this case [S007].

## shared_ptr and weak_ptr

Sometimes ownership really is shared. Several objects must keep a resource alive, and nobody knows in advance which of them finishes last. For that case there is `std::shared_ptr`. It keeps a separate control block that holds two counters: a strong count, which counts the owners, and a weak count. The object is destroyed when the last owning `shared_ptr` is destroyed or reset [S007]. The factory `std::make_shared` allocates the object and the control block together, in one go [S007].

Three facts about `shared_ptr` trip people up.

The first fact: only the counts are thread-safe. Different copies of a `shared_ptr` may be used in different threads, and the counters will stay correct. But the object they point to gets no protection at all [S007]. If two threads modify the pointee, you still need your own synchronisation.

The second fact: never create two `shared_ptr`s from the same raw pointer. Each of them would create its own control block, each would believe it is the only owner, and both would delete the object [S007]. That is a double delete. If you need a second owner, copy the existing `shared_ptr`, so that both share one control block. Better still, never hold the raw pointer in the first place: create the object with `make_shared` [S007][S001].

The third fact: cycles leak. Suppose object A holds a `shared_ptr` to object B, and B holds a `shared_ptr` back to A. Even after everyone else lets go, each keeps the other alive, so neither count ever reaches zero. The Core Guidelines answer is to make one direction a `weak_ptr` [S001].

So what is a `weak_ptr`? It observes an object without owning it. It does not increase the strong count. When you want to use the object, you call `lock`, which returns a `shared_ptr` if the object is still alive, or an empty one if it is gone. And `expired` tells you directly which case you are in [S007].

The third worked example makes the counts visible. It declares a `weak_ptr` called `observer` outside an inner block. Inside the block, it creates `a` with `make_shared`, holding the value forty-two, and assigns `a` to the observer. Then it prints the use count, which is one, because the weak pointer does not count. Next it copies `a` into `b`, a second owner, and the count is two. Then `b.reset()` gives up ownership, and the count is back to one. When the block ends, `a` is destroyed, it was the last owner, and the integer is destroyed with it. After the block, the program asks the observer whether it has expired, and the answer is one, meaning yes. The `weak_ptr` never kept the object alive, and that is exactly why it can break a cycle [S007][S001].

Keep in mind that the default is still `unique_ptr`. The Core Guidelines say to reach for `shared_ptr` only when ownership is genuinely shared [S001].

## Ownership in interfaces

In C, a function that takes a `T` pointer tells you nothing about ownership. Does the callee free it? Does it store it for later? Does it just read it during the call? You have to read the documentation, or the source. Modern C++ lets the type carry the answer [S001]. Let me go through the four cases from the Core Guidelines in words.

If the parameter is a plain reference, a const reference or a raw pointer, it means "non-owning". The function uses the object during the call and nothing more [S001]. If the parameter is a `unique_ptr` taken by value, it means "I take ownership"; such a function is called a sink. If the parameter is a reference to a `unique_ptr`, it means "I may reseat your pointer", so the function may replace what the caller owns. And if the parameter is a `shared_ptr` taken by value, it means "I will share ownership", for example by storing a copy [S001].

The most common case by far is the first one. Ordinary functions that just use an object should take a reference or a raw pointer, not a smart pointer [S001]. Imagine a function that only displays a value for the duration of the call, while the caller happens to hold that value through a smart pointer. The function should still take a plain reference or raw pointer to the value itself, and the caller passes what the smart pointer points to. Passing `shared_ptr` everywhere "to be safe" costs count updates on every call, and it ties every function to one particular ownership policy [S001].

The Guidelines add a subtle trap. Do not pass a reference obtained from a global or otherwise aliased smart pointer if that smart pointer might be reset during the call [S001]. The reference would then point at an object that has just been destroyed.

For older code that still owns memory through raw pointers, the Guidelines Support Library offers a marker called `gsl::owner`. It does not change what the code does; it tells readers and tools which raw pointers are owners [S001].

## No naked new

All of this leads to a rule that is short enough to remember: no explicit `new` or `delete` outside a class whose job is to manage a resource [S001]. Use `std::make_unique`, `std::make_shared` or a container instead. The payoff is concrete. Your code has no `delete` to forget, no confusion between `delete` and array `delete`, and every exit path cleans up, whether it is a normal return, an early return or an exception.

Here is how that looks in practice. Take any function that allocates a temporary array with `new`, has an early return somewhere in the middle, and ends with a `delete`. The early return leaks, and a plain `delete` on an array is the wrong form. If the array is owned by a `make_unique` of an array type, or by a `std::vector`, the cleanup is tied to the object and no longer depends on which path the function takes. The lesson's exercise gives you exactly such a function to repair, so try it yourself rather than just listening to it [S007][S002].

A short history note. C++98 had a smart pointer called `std::auto_ptr`. It tried to move ownership by abusing the copy operations, so simply passing it by value silently stole ownership from the caller. It used the non-array `delete`, and it did not work properly in containers. It was deprecated in C++11 and removed in C++17, and `unique_ptr` replaces it [S017]. If you meet `auto_ptr` in old code, port it to `unique_ptr` and write an explicit `std::move` at every point where ownership is transferred.

## Common misconceptions

Let me go through the misconceptions the lesson warns about, because they are the ones that come straight from C habits.

"I must check `new` for null." No, plain `new` throws `std::bad_alloc` [S002]. "Plain delete versus array delete does not matter for `int`." It is undefined behaviour for every type [S002]. "The default deleter is fine for `malloc`'d memory." It calls `delete`, so you must supply a deleter that calls `free` [S007]. "A `unique_ptr` of `int` works for array `new`." It does not; use the array form so the right `delete` is called [S007]. "A `shared_ptr` makes the object thread-safe." Only the reference count is protected [S007]. "Pass `shared_ptr` everywhere to be safe." Take a reference or raw pointer unless the function really shares ownership [S001]. And finally, "two `shared_ptr`s from the same raw pointer are fine." They create two control blocks, and that means a double delete [S007].

## Recap

In C++, `new` and `delete` run constructors and destructors; `new` throws instead of returning null, array `new` needs array `delete`, the two families never mix, and `std::vector` replaces `realloc` [S002][S001]. `std::unique_ptr` is the default owner: create it with `make_unique`, move it with `std::move`, use the array form for arrays, and give it a custom deleter for C resources such as `malloc`'d memory or a `FILE` pointer [S007]. `std::shared_ptr` is only for genuinely shared ownership; its counts are thread-safe but the object is not, and cycles must be broken with `weak_ptr` [S007][S001]. Parameter types document ownership: references and raw pointers borrow, a `unique_ptr` by value takes ownership, and a `shared_ptr` by value shares it [S001]. And the rule that sums it all up is no naked `new`, which also replaces the long-gone `auto_ptr` [S001][S017].
