---
id: L02
title: "References & const-correctness"
subtopics: [ST03]
minutes: 36
prerequisites: [L01]
---
## Objectives
By the end of this lesson you can:
1. **Contrast** references with pointers: a reference must be bound, cannot be reseated, cannot be null and has no arithmetic.
2. **Choose** a parameter form: `T` (cheap value), `const T&` (large, read-only), `T&` (out / in-out), `T*` (optional, non-owning).
3. **Read and write** `const int*`, `int* const` and `const int&` correctly, and **apply** "const by default".
4. **Explain** when binding a temporary to `const T&` extends its lifetime and when it does not.

## Theory

### A reference is the object
**The C habit.** To let a function change the caller's variables you pass their addresses, and the callee dereferences:

```c
void swap(int *x, int *y) { int t = *x; *x = *y; *y = t; }
swap(&a, &b);          /* caller must remember the &; callee must trust non-NULL */
```

**The C++ idiom.** A reference parameter `int& x` *is* the caller's object under another name. The isocpp FAQ puts it strongly: a reference is not a separate object and not "a pointer with nicer syntax" — taking its address gives the address of the referent [S002]. So `void swap(int& x, int& y)` is called as `swap(a, b)`, and inside, `x = y` assigns to the caller's `a`.

Three rules follow from "alias, not object" [S002]:
- **It must be bound** when it is created, and there is no null reference.
- **It cannot be reseated.** `int& r = a; r = b;` does *not* make `r` refer to `b`; it copies `b`'s value into `a`. A reference behaves like a `T* const` that is automatically dereferenced.
- **No pointer arithmetic**; you operate on the object itself.

"Can't be null" is a language rule, not a runtime check. `T& r = *p;` with `p == nullptr` is already undefined behaviour at the moment of binding — and because a valid program can never have a null reference, the compiler may delete a later `if (&r == nullptr)` test [S002].

▶ Check: L02-Q1

### Pointers or references in interfaces
**The C habit.** Every "pass by address" parameter is a `T*`, and a reader of `void f(struct cfg *c)` cannot tell whether `c` may be `NULL`, whether `f` writes through it, or whether `f` will `free` it.

**The C++ idiom.** Choose the form that states your intent [S002, S001]:

| You want | Parameter |
|---|---|
| a small, cheap value (int, double, small struct) | `T` |
| to read a large object without copying | `const T&` |
| to modify the caller's object (out / in-out) | `T&` |
| an *optional* object — "nothing" is a valid input | `T*` (may be `nullptr`) |

Use references when no reseating and no "null" are needed; use a pointer when "no object" must be representable [S002].

**Ownership.** In modern C++ a raw `T*` or `T&` parameter is *non-owning*: the function uses the object but never deletes it. Ownership is never transferred through a raw pointer (I.11, R.3), and ordinary functions should take `T*`/`T&` rather than smart pointers (F.7) [S001]. Owning types appear in L06.

**Output parameters.** C uses out-parameters because it can only return one scalar cheaply. In C++ you can often simply return a value (a struct, a `std::string`); keep `T&` out-parameters for in-out cases such as `swap`.

▶ Check: L02-Q2

### const-correctness
**The C habit.** `const` is optional decoration in C, often skipped. In C++ it is part of the interface: a `const T&` parameter promises the callee won't modify the argument, and the compiler enforces it.

The Core Guidelines make it a default [S001]:
- Con.1 — by default, make objects immutable.
- Con.3 — pass pointers and references to `const` unless the callee modifies the object.
- Con.2 — make member functions `const` unless they change the object's observable state (full treatment with classes in L04).

**Reading pointer declarations.** Read right-to-left from the name:

```cpp
const int* p1;        // p1 is a pointer to const int: *p1 = 1 is an error, p1 = &x is fine
int* const p2 = &x;   // p2 is a const pointer to int: p2 = &y is an error, *p2 = 1 is fine
const int* const p3 = &x;  // neither may change
const int& r = x;     // read-only alias of x (a reference is already "const" itself)
```

A reference behaves like `int* const` (fixed target), *not* like `const int*` [S002]. To get a read-only view you write `const int&`.

Because `const` is part of the type, a function taking `std::vector<int>&` cannot be called with a `const` vector, while one taking `const std::vector<int>&` accepts both — another reason to make read-only parameters `const` (Con.3) [S001].

▶ Check: L02-Q5

### constexpr vs const
**The C habit.** `const int n = read_config();` is the only kind of constant, and array bounds use `#define`.

C++ separates two promises:
- **`const`** — "this object will not be modified *through this name*". The value can be computed at run time: `const int n = read_config();` is fine.
- **`constexpr`** — "this value is known at *compile time*". Con.5: use `constexpr` for values that can be computed at compile time [S001]. A `constexpr` variable can be used where the language needs a constant expression (array bounds, `static_assert`, template arguments).

```cpp
constexpr int max_users = 64;        // compile-time constant
const int today = read_clock();      // constant after initialisation, value known at run time
// constexpr int bad = read_clock(); // error: not a constant expression
```

Every `constexpr` variable is also `const`; the reverse is not true. Rule of thumb: `constexpr` where you can, `const` everywhere else that the value doesn't change (Con.1, Con.5) [S001].

▶ Check: L02-Q3

### Temporaries and lifetime extension
**The C habit.** C has no temporaries with destructors, so "how long does this value live?" is only ever about variables. In C++, `std::string("abc") + "def"` creates a *temporary* `std::string` that is destroyed at the end of the full-expression [S011].

**Lifetime extension.** If you bind a temporary *directly* to a `const T&` (or `T&&`), the temporary lives as long as the reference [S011]:

```cpp
const std::string& s = std::string("abc") + "def";   // OK: the temporary lives as long as s
```

**No extension through anything else.** Only the reference bound to the temporary itself extends it. A reference obtained *from* the temporary — through a member function call — does not [S011]:

```cpp
auto& f = std::vector<int>{1, 2}.front();   // dangling: the vector dies at the ';'
// using f here is undefined behaviour
```

The same applies to views such as `std::string_view` (L07): `std::string_view v = std::string("abc");` dangles [S011]. Rule of thumb: if you need the value later, store a *value* (`std::string s = ...;`) — lifetime extension is a narrow rule, not a general safety net.

▶ Check: L02-Q4

### Casting away const
**The C habit.** In C you can write `(char*)some_const_ptr` and modify what it points to.

C++ has a dedicated cast for this, `const_cast`, which makes such code easy to find — but Core Guideline ES.50 says simply: don't cast away `const` [S001]. Modifying an object that was *originally declared* `const` through a pointer or reference obtained by casting away `const` is undefined behaviour (ES.50) [S001]. The compiler may have placed that object in read-only memory or folded its value into the code. "I'm careful" doesn't help: the UB is in the write itself.

Legitimate uses are narrow (e.g. calling an old C API that takes `char*` but never writes). The full catalogue of named casts and what a C-style cast silently becomes is in L12.

▶ Check: L02-Q3

## Worked examples

### Example 1 — swap, C style and C++ style

```cpp
#include <iostream>

// C style: the caller passes addresses; the callee must trust they are valid.
void swap_c(int* x, int* y) {
    int t = *x;
    *x = *y;
    *y = t;
}

// C++ style: the parameters ARE the caller's objects.
void swap_ref(int& x, int& y) {
    int t = x;
    x = y;
    y = t;
}

int main() {
    int a = 1, b = 2;
    swap_c(&a, &b);
    std::cout << "C-style: a=" << a << " b=" << b << '\n';

    a = 1;
    b = 2;
    swap_ref(a, b);              // no &: the reference binds to a and b directly
    std::cout << "C++: a=" << a << " b=" << b << '\n';
}
```
Output:
```
C-style: a=2 b=1
C++: a=2 b=1
```

### Example 2 — a read-only large parameter

```cpp
#include <iostream>
#include <vector>

// const&: no copy of the vector, and the compiler enforces "read only".
double average(const std::vector<int>& v) {
    // v.push_back(0);   // error: v is a reference to const, push_back modifies it
    if (v.empty()) return 0.0;
    long long sum = 0;
    for (int x : v) sum += x;
    return static_cast<double>(sum) / static_cast<double>(v.size());
}

int main() {
    const std::vector<int> data{1, 2, 3, 4};   // a const vector binds to const& too
    std::cout << "avg = " << average(data) << '\n';
}
```
Output:
```
avg = 2.5
```

### Example 3 — no reseating, and lifetime extension

```cpp
#include <iostream>
#include <string>

int main() {
    int a = 10, b = 20;
    int& r = a;      // r is another name for a, for its whole life
    r = b;           // copies b's VALUE into a; r still refers to a
    std::cout << "a=" << a << " b=" << b << '\n';

    const std::string& s = std::string("abc") + "def";   // temporary lives as long as s
    std::cout << s << '\n';
}
```
Output:
```
a=20 b=20
abcdef
```

## Common misconceptions
- **"A reference is just a pointer with nicer syntax."** It is an alias for the object itself [S002].
- **"References can be null."** Binding one to `*p` with null `p` is already UB, and later null checks may be deleted [S002].
- **"`r = b` makes `r` refer to `b`."** It assigns `b`'s value to the referent; references cannot be reseated [S002].
- **"A reference always keeps a temporary alive."** Only direct binding to `const T&`/`T&&` does; not through a member call or a view [S011].
- **"`const_cast` is fine if I'm careful."** Writing to an originally-const object is UB (ES.50) [S001].
- **"A raw pointer parameter means the callee owns it."** Raw `T*`/`T&` are non-owning by convention (R.3) [S001].

## Summary
- A reference is another name for an existing object: always bound, never null, never reseated [S002].
- Parameters: `T` for cheap values, `const T&` for large read-only, `T&` for in-out, `T*` for optional and non-owning [S002, S001].
- Make things `const` by default; read declarations right-to-left (`const int*` vs `int* const`) [S001].
- `constexpr` means known at compile time; `const` means not modified, possibly computed at run time (Con.5) [S001].
- Binding a temporary directly to `const T&` extends its life; anything indirect dangles. Never modify an originally-const object via `const_cast` [S011, S001].

## Check questions

### L02-Q1
- subtopic: ST03
- type: true-false
- difficulty: 1
- question: After `int a = 1, b = 2; int& r = a; r = b;` the reference `r` refers to `b`.
- answer: False
- grading: 1 = False. A reference cannot be reseated; `r = b` assigns 2 to `a` (both a and b are now 2), and `r` still refers to `a` [S002].

### L02-Q2
- subtopic: ST03
- type: mcq
- difficulty: 1
- question: Under the Core Guidelines' conventions, what does the signature `void log_settings(const Settings* s);` tell a reader about `s`?
- options: A) `log_settings` takes ownership and will delete `s` B) `s` is non-owning and may legitimately be `nullptr`; the function only reads it C) `s` can never be null, otherwise it would be a reference D) `s` points to an array of `Settings`
- answer: B
- grading: 1 = B. Raw pointers are non-owning (I.11, R.3) and a pointer (rather than a reference) is chosen when "no object" is a valid input; `const` says read-only [S001, S002]. A is the "raw pointer means owner" misconception.

### L02-Q3
- subtopic: ST03
- type: mcq
- difficulty: 2
- question: Which statement is correct?
- options: A) `const int* p` means `p` itself cannot be made to point elsewhere B) `constexpr int n = 5;` must be computable at compile time, whereas `const int m = read_sensor();` may get its value at run time C) Writing through a `const_cast` pointer to an object declared `const` is fine as long as no other code reads it D) `int* const p = &x;` forbids `*p = 1;`
- answer: B
- grading: 1 = B (Con.5) [S001]. A and D swap the meanings of pointer-to-const and const pointer; C is the "const_cast is fine if I'm careful" misconception — modifying an originally-const object is UB (ES.50) [S001].

### L02-Q4
- subtopic: ST03
- type: explain
- difficulty: 2
- question: One of these lines is fine and one dangles. Say which, and explain the rule that decides it.
  ```cpp
  const std::string& name = std::string("Ada") + " Lovelace";
  const int& first = std::vector<int>{7, 8, 9}.front();
  ```
- answer: `name` is fine: the temporary string is bound directly to a `const&`, so its lifetime is extended to that of `name`. `first` dangles: the reference is bound to an element obtained through a member call (`front()`) on the temporary vector; only the reference bound directly to a temporary extends it, so the vector is destroyed at the end of the full-expression and `first` refers to freed storage [S011].
- grading: 1 = correct line identified AND "direct binding only / not through member access" rule; 0.5 = correct line without the rule, or rule stated but lines swapped; 0 = claims both are safe (or both dangle).

### L02-Q5
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: Port this C function to C++: the input must be passed as a read-only reference to a `std::vector<int>` and the two results through references (no pointers). Print exactly the expected output for the data `{4, 2, 9, 7}`.
  ```c
  void min_max(const int *arr, int n, int *min, int *max) {
      *min = *max = arr[0];
      for (int i = 1; i < n; ++i) {
          if (arr[i] < *min) *min = arr[i];
          if (arr[i] > *max) *max = arr[i];
      }
  }
  ```
- starter:
  ```cpp
  #include <iostream>
  #include <vector>

  // TODO: void min_max(/* read-only vector */, /* out */, /* out */)

  int main() {
      const std::vector<int> data{4, 2, 9, 7};
      int lo = 0, hi = 0;
      // TODO: call min_max and print "min=<lo> max=<hi>"
  }
  ```
- expected:
  ```
  min=2 max=9
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <vector>

  void min_max(const std::vector<int>& v, int& mn, int& mx) {
      mn = v.front();
      mx = v.front();
      for (int x : v) {
          if (x < mn) mn = x;
          if (x > mx) mx = x;
      }
  }

  int main() {
      const std::vector<int> data{4, 2, 9, 7};
      int lo = 0, hi = 0;
      min_max(data, lo, hi);
      std::cout << "min=" << lo << " max=" << hi << '\n';
  }
  ```
- answer: `void min_max(const std::vector<int>& v, int& mn, int& mx)` — `const&` because the vector is large and read-only (Con.3), `int&` for the outputs; the size travels with the vector so the separate `n` disappears [S001, S002]. Returning a small struct instead of out-references is also acceptable.
- grading: 1 = compiles, output matches, input is `const std::vector<int>&` and outputs are references (or a returned struct); 0.5 = correct output but takes the vector by value or by non-const reference, or keeps pointers; 0 = doesn't compile or wrong output.
