---
id: L05
title: "Copy/move semantics & the rule of 0/3/5"
subtopics: [ST06]
minutes: 45
prerequisites: [L04]
---
## Objectives
By the end you can:
- **explain** why the implicit memberwise copy of a resource-owning class causes a double free — the old C struct-copy bug, now triggered automatically by destructors;
- **implement** the rule-of-three and rule-of-five members (copy-and-swap, `std::exchange`, `noexcept` move);
- **apply** the rule of zero by composing `std::string`, `std::vector` and `std::unique_ptr` members;
- **explain** what `std::move` really does (a cast to an rvalue) and what state a moved-from object is in.

## Theory

### The shallow-copy bug, now with destructors
In C you have probably been bitten by this once:

```c
struct buf { char *data; size_t len; };
struct buf a = make_buf("hi");   /* data = malloc(...) */
struct buf b = a;                /* copies the pointer, not the bytes */
free_buf(&a);
free_buf(&b);                    /* double free */
```

Struct assignment in C copies every member bit for bit, so `a.data` and `b.data` point to the same block. In C the bug needs a second, explicit `free_buf` call. In C++ it gets *worse*, because L04 taught you to put the `free` into a destructor — and destructors run automatically. A class that owns a raw pointer and has a destructor, but relies on the compiler-generated copy, gets a **shallow** copy: two objects, one buffer, two destructor calls, a double free [S006].

LearnCpp builds exactly this mistake on purpose: a home-made smart pointer `Auto_ptr1` deletes in its destructor, and the first time it is passed or returned by value the implicit copy duplicates the pointer and the program deletes the same object twice [S017]. The same holds for any handle-like member — a file descriptor, a socket, a lock [S006].

The lesson for a C programmer: in C++ "copying a struct" calls a function — the copy constructor or copy assignment operator. If your class owns something, *you* must decide what that function does: copy the resource deeply, transfer it, or forbid copying.

▶ Check: L05-Q1

### Rule of three
The rule of three says: if a class needs a user-defined **destructor**, **copy constructor** or **copy assignment operator**, it almost always needs all three [S006]. The Core Guidelines state the same idea as C.21: if you define or `=delete` any copy, move or destructor operation, define or delete them all [S001].

- **Copy constructor** `T(const T& other)` — builds a new object as a deep copy: allocate fresh storage, copy the bytes.
- **Copy assignment** `T& operator=(const T& other)` — replaces an existing object's contents. It must release the old resource, survive self-assignment (`a = a;`), and return `*this` [S009].
- **Destructor** — releases the resource.

The tidy way to write copy assignment is **copy-and-swap**: copy the argument into a temporary (which may throw — and if it does, `*this` is untouched), then swap your members with the temporary; the temporary's destructor frees your *old* data [S006]. Self-assignment is handled for free, and there is no duplicated cleanup code.

```cpp
// fragment: copy-and-swap for a class holding (char* data_, std::size_t len_)
Text& operator=(const Text& other) {
    Text tmp(other);                 // deep copy; may throw, *this unchanged
    std::swap(data_, tmp.data_);     // take the new buffer
    std::swap(len_, tmp.len_);
    return *this;                    // tmp's destructor frees the old buffer
}
```

Compare with C, where you would write `buf_assign(&dst, &src)` by hand and hope every caller uses it instead of `=`.

▶ Check: L05-Q2

### Moves and the rule of five
Deep copies cost an allocation. Often the source is about to die anyway — a temporary, or a local you will not use again — so stealing its buffer is enough. C++11 added **rvalue references** (`T&&`) and two more special members: the **move constructor** `T(T&& other)` and **move assignment** `T& operator=(T&& other)` [S006]. A move copies the pointer and then nulls it in the source, so only one object owns the buffer. This is exactly LearnCpp's `Auto_ptr2` fix: transfer ownership and leave the source empty [S017].

The idiomatic move constructor uses `std::exchange`, which stores a new value and returns the old one: `data_(std::exchange(other.data_, nullptr))`. Mark moves `noexcept` — they only shuffle pointers [S006]. Declaring all five (destructor, two copies, two moves) is the **rule of five** [S006].

What does `std::move` do? Nothing at run time. It is a cast: `std::move(x)` is equivalent to `static_cast<T&&>(x)`, which makes `x` *eligible* to bind to a move constructor [S031]. The actual stealing happens in whichever move constructor or assignment is then chosen. The moved-from object still exists and its destructor still runs; cppreference's example shows a `std::vector` that is empty after being moved from [S031]. Assign to it or destroy it; just don't assume it still holds its old value.

▶ Check: L05-Q3

### Rule of zero
The best number of special members to write is **zero**. Classes that do not exclusively manage ownership should declare none of them, and instead hold members that already manage themselves — `std::string`, `std::vector`, `std::unique_ptr` [S006, S001 C.20]. The compiler-generated copy of such a class copies each member with *that member's* copy constructor, so a `std::string` member is deep-copied, a `std::vector` is deep-copied, and a `std::unique_ptr` member makes the class move-only automatically.

So the C reflex "this struct holds a buffer, I must write copy/free helpers" becomes: *pick a member type that owns the buffer*, and the struct behaves correctly with `=`.

A trap for C programmers who like explicit code: declaring "just a destructor" — even `~T() = default;` — is **not** harmless. Declaring a destructor or a copy operation suppresses the implicit move operations; the class silently falls back to copying, and implicit copies of a class with a user-declared destructor are deprecated [S006]. cppreference calls omitted moves "usually not an error, but a missed optimization opportunity" [S006]. If you need any of the five, think about all five; if you can avoid all five, do.

▶ Check: L05-Q4

### Deleting and defaulting
Two keywords let you say explicitly what the compiler should generate:

- `= default` — "generate the usual memberwise version". Useful to *bring back* an operation you suppressed (for example the moves after declaring a destructor).
- `= delete` — "this operation does not exist"; using it is a compile error. A class that wraps a non-copyable resource should delete **both** copy operations; deleting one and leaving the other implicit is typically wrong [S006].

```cpp
// fragment: a move-only handle
class Handle {
public:
    Handle(const Handle&) = delete;
    Handle& operator=(const Handle&) = delete;
    Handle(Handle&&) noexcept;             // defined to transfer ownership
    Handle& operator=(Handle&&) noexcept;
    ~Handle();
};
```

Polymorphic base classes (full story in L10) are a special case. They need a virtual destructor, which already blocks the implicit moves, and if you `= default` all five copies and moves the class becomes easy to **slice** — copying a derived object into a base object by value loses the derived part [S006, S001]. Core Guidelines C.67 therefore suggests that polymorphic classes suppress public copying and offer a virtual `clone()` instead [S001].

▶ Check: L05-Q5

## Worked examples

### 1. The shallow copy (UB — do not run)
```cpp
// UB — do not rely on output. Fragment only.
class Bad {
    char* p_;
public:
    explicit Bad(std::size_t n) : p_(new char[n]) {}
    ~Bad() { delete[] p_; }            // destructor but no copy members
};

void oops() {
    Bad a(16);
    Bad b = a;      // implicit copy: b.p_ == a.p_
}                   // ~b deletes the buffer, then ~a deletes it again: double free
```
This is the C `struct buf b = a;` bug, but nobody had to write a second `free` — the destructors did it [S006, S017].

### 2. A rule-of-five string class
```cpp
#include <cstddef>
#include <cstring>
#include <iostream>
#include <utility>

class Str {
    std::size_t len_ = 0;      // declared before data_: initialised first
    char* data_ = nullptr;

public:
    explicit Str(const char* s) : len_(std::strlen(s)), data_(new char[len_ + 1]) {
        std::memcpy(data_, s, len_ + 1);
    }
    ~Str() { delete[] data_; }

    // copy constructor: deep copy
    Str(const Str& other) : len_(other.len_), data_(new char[other.len_ + 1]) {
        std::memcpy(data_, other.c_str(), len_ + 1);
        std::cout << "copy\n";
    }
    // move constructor: steal and leave the source empty
    Str(Str&& other) noexcept
        : len_(std::exchange(other.len_, 0)), data_(std::exchange(other.data_, nullptr)) {
        std::cout << "move\n";
    }
    // copy assignment: copy-and-swap
    Str& operator=(const Str& other) {
        Str tmp(other);
        swap(tmp);
        return *this;
    }
    // move assignment: swap with the dying source
    Str& operator=(Str&& other) noexcept {
        swap(other);
        return *this;
    }

    void swap(Str& other) noexcept {
        std::swap(len_, other.len_);
        std::swap(data_, other.data_);
    }
    const char* c_str() const { return data_ ? data_ : ""; }
    bool empty() const { return len_ == 0; }
};

int main() {
    Str a("hi");
    Str b = a;              // copy constructor
    Str c = std::move(a);   // move constructor (std::move is only a cast)
    std::cout << "b=" << b.c_str() << " c=" << c.c_str()
              << " a_empty=" << a.empty() << '\n';
}
```
Output:
```
copy
move
b=hi c=hi a_empty=1
```
`b` got its own buffer; `c` took `a`'s buffer and `a` was left empty but alive — its destructor still runs and deletes `nullptr`, which is a no-op.

### 3. Rule of zero
```cpp
#include <iostream>
#include <string>
#include <vector>

struct Person {                 // no special members written at all
    std::string name;
    std::vector<int> scores;
};

int main() {
    Person p{"Ann", {90, 85, 77}};
    Person q = p;               // memberwise copy: string and vector copy themselves deeply
    q.scores.push_back(60);
    std::cout << p.name << ' ' << p.scores.size() << '\n';
    std::cout << q.name << ' ' << q.scores.size() << '\n';
}
```
Output:
```
Ann 3
Ann 4
```
Changing the copy does not touch the original, and there is no destructor to write [S006, S001].

## Common misconceptions
- **"The compiler copy is fine for a struct holding a `malloc`'d pointer."** It copies the pointer, not the data → double free once destructors are involved [S006].
- **"Declaring just a destructor is harmless."** It suppresses the implicit moves (and deprecates implicit copies) [S006].
- **"`std::move` moves something."** It is only a cast to an rvalue reference; the move constructor/assignment does the work [S031].
- **"A moved-from object is destroyed or unusable."** It still exists and will be destroyed normally; a moved-from `std::vector` is empty and can be reused [S031].
- **"Copying a smart-pointer-like class with the default copy is safe."** That is LearnCpp's `Auto_ptr1` double delete [S017].
- **"Defaulting all five on a polymorphic base is safest."** It invites slicing; delete copying and use `clone()` instead [S006, S001].

## Summary
- Copying a class calls its copy constructor/assignment; the implicit versions copy members shallowly, so a raw owning pointer gets duplicated and later double-freed [S006].
- Rule of three: destructor, copy constructor, copy assignment come together; copy-and-swap gives safe, self-assignment-proof assignment [S006].
- Rule of five adds `noexcept` move constructor/assignment that steal the resource (`std::exchange`) and leave the source empty [S006].
- `std::move(x)` is just `static_cast<T&&>(x)`; the moved-from object stays alive [S031].
- Prefer the rule of zero: hold `std::string`/`std::vector`/`std::unique_ptr` and write no special members; use `= delete`/`= default` deliberately [S006, S001].

## Check questions

### L05-Q1
- subtopic: ST06
- type: mcq
- difficulty: 1
- question: A class has members `int* p_;` and `std::size_t n_;`, a constructor that does `p_ = new int[n_]`, a destructor that does `delete[] p_`, and no other special members. What happens at the end of `{ Arr a(4); Arr b = a; }`?
- options: A) `b` gets its own deep copy of the 4 ints, so everything is fine B) The same array is deleted twice — undefined behaviour C) Compile error: the class has no copy constructor D) Only `b`'s destructor runs because `a` was copied
- answer: B
- hint: What does the compiler-generated copy constructor do with a pointer member?
- grading: 1 = B. The implicit copy is memberwise (shallow), so both objects own the same array [S006]. A is the "compiler copy is fine" misconception; C is false because the implicit copy constructor exists.

### L05-Q2
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp
- question: `IntBuf` owns a heap array. Its copy operations are currently deleted. Replace the two `= delete` lines with a real **copy constructor** (deep copy) and a **copy assignment operator** written with copy-and-swap, so that the program prints `7 9 7 3`.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>

  class IntBuf {
      std::size_t n_;
      int* p_;
  public:
      explicit IntBuf(std::size_t n) : n_(n), p_(new int[n]{}) {}
      ~IntBuf() { delete[] p_; }

      // TODO: replace these two lines with a deep-copying copy constructor
      //       and a copy-and-swap copy assignment operator
      IntBuf(const IntBuf&) = delete;
      IntBuf& operator=(const IntBuf&) = delete;

      void set(std::size_t i, int v) { p_[i] = v; }
      int get(std::size_t i) const { return p_[i]; }
      std::size_t size() const { return n_; }
  };

  int main() {
      IntBuf a(3);
      a.set(0, 7);
      IntBuf b = a;     // copy constructor
      b.set(0, 9);
      IntBuf c(1);
      c = a;            // copy assignment
      std::cout << a.get(0) << ' ' << b.get(0) << ' ' << c.get(0) << ' ' << c.size() << '\n';
  }
  ```
- expected:
  ```
  7 9 7 3
  ```
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <utility>

  class IntBuf {
      std::size_t n_;
      int* p_;
  public:
      explicit IntBuf(std::size_t n) : n_(n), p_(new int[n]{}) {}
      ~IntBuf() { delete[] p_; }

      IntBuf(const IntBuf& other) : n_(other.n_), p_(new int[other.n_]) {
          for (std::size_t i = 0; i < n_; ++i) p_[i] = other.p_[i];
      }
      IntBuf& operator=(const IntBuf& other) {
          IntBuf tmp(other);            // may throw; *this untouched
          std::swap(n_, tmp.n_);
          std::swap(p_, tmp.p_);
          return *this;                 // tmp frees the old array
      }

      void set(std::size_t i, int v) { p_[i] = v; }
      int get(std::size_t i) const { return p_[i]; }
      std::size_t size() const { return n_; }
  };

  int main() {
      IntBuf a(3);
      a.set(0, 7);
      IntBuf b = a;
      b.set(0, 9);
      IntBuf c(1);
      c = a;
      std::cout << a.get(0) << ' ' << b.get(0) << ' ' << c.get(0) << ' ' << c.size() << '\n';
  }
  ```
- answer: Copy constructor allocates a new array of `other.n_` ints and copies the elements; copy assignment makes a temporary copy of `other`, swaps `n_` and `p_` with it and returns `*this`, so the temporary's destructor frees the old array. Output `7 9 7 3` shows `b` and `c` are independent of `a`.
- grading: 1 = deep copy in the copy constructor and copy-and-swap (or an equivalent self-assignment-safe, leak-free) assignment, correct output; 0.5 = correct output but assignment leaks the old array or breaks on self-assignment; 0 = shallow copy, doesn't compile, or wrong output.

### L05-Q3
- subtopic: ST06
- type: short
- difficulty: 2
- question: `T` prints `copy` in its copy constructor and `move` in its move constructor (separated by spaces, no newlines). Nothing else prints. What is the output of
  ```cpp
  T a;
  T b = a;
  T c = std::move(b);
  T d = c;
  ```
- answer: `copy move copy` — `b = a` copies; `std::move(b)` casts `b` to an rvalue so `c` is move-constructed; `d = c` copies because `c` is an lvalue.
- accept: copy move copy | copy, move, copy | copy,move,copy
- grading: 1 = exactly copy move copy; 0 otherwise (e.g. "copy move move" assumes moving is contagious; "copy copy copy" assumes `std::move` does nothing at compile time either) [S031].

### L05-Q4
- subtopic: ST06
- type: true-false
- difficulty: 2
- question: Adding `~Widget() = default;` to a class whose members are a `std::string` and a `std::vector<int>` changes nothing: `Widget w2 = std::move(w1);` still uses an implicit move constructor.
- answer: False
- grading: 1 = False. A user-declared destructor (even defaulted) suppresses the implicit move operations, so `std::move(w1)` falls back to the copy constructor — a silent missed optimisation [S006].

### L05-Q5
- subtopic: ST06
- type: explain
- difficulty: 3
- question: A colleague writes a polymorphic base class `Shape` (with virtual functions) that holds a `char*` name allocated with `new[]`, and adds `= default` for the copy constructor, copy assignment, move constructor and move assignment "to be safe". Explain two distinct problems with this design and how you would redesign the class (which special members, which member types).
- answer: (1) Defaulted copies/moves are shallow for the `char*` member → two objects share one buffer, double delete when both are destroyed (and the moved-from object still owns the pointer). (2) For a polymorphic base, public copying invites slicing: copying a derived object into a `Shape` by value loses the derived part. Redesign: replace `char*` with `std::string` (rule of zero for the resource), give `Shape` a virtual destructor, delete (or make protected) the copy operations and provide a virtual `clone()` if copies are needed [S006, S001 C.67].
- grading: 1 = both shallow-copy/double-free and slicing explained, plus a redesign with `std::string` member + virtual destructor + deleted/protected copy (clone optional); 0.5 = only one problem or redesign missing; 0 = claims defaulting is safe.
