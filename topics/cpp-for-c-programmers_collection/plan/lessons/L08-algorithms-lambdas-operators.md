---
id: L08
title: "Algorithms, lambdas & operator overloading"
subtopics: [ST10]
minutes: 45
prerequisites: [L03, L07]
---
## Objectives
By the end you can:
- **replace** hand-written search/count loops and `qsort` with `std::sort`, `std::find_if` and `std::count_if` plus lambdas;
- **choose** captures (`[=]`, `[&]`, init-capture), **identify** dangling captures, and **state** which lambdas convert to C function pointers;
- **write** a function object with `operator()` and **explain** a lambda as a compiler-generated class;
- **overload** arithmetic, comparison and `<<` operators by the canonical conventions and **state** the limits (no new operators, overloaded `&&` does not short-circuit).

## Theory

### Iterators and algorithms
In C you write the same loops over and over: "find the first element that…", "count how many…", "sort with `qsort` and a `void*` comparator". The C++ standard library packages these as **algorithms** in `<algorithm>`: `find_if`, `count_if`, `sort`, `transform`, `for_each`, `lower_bound` and many more [S004].

Algorithms do not take a container; they take a pair of **iterators** `[begin, end)` — a generalised version of the C idiom `for (p = arr; p != arr + n; ++p)`. For a `vector`, an iterator behaves much like a pointer, and it shares the pointer's weakness: modifying the container can invalidate it (L07) [S008].

```cpp
// fragment: "find the first value above x and below y" — C loop vs algorithm
auto it = std::find_if(v.begin(), v.end(), [=](int i) { return i > x && i < y; });
if (it != v.end()) { /* found *it */ }
```

The behaviour is passed in as a **lambda** — an inline function object (next section) [S004]. Why prefer this to a raw loop? The name says what the loop does (`count_if` cannot be mistaken for anything else), you no longer manage an index by hand (the source of off-by-one bugs that range-for also removes [S004]), and the predicate is type-checked. For `sort`, Microsoft's guide adds that comparators should implement a strict `<`, ideally written as named lambdas [S004].

▶ Check: L08-Q1

### Lambdas are objects
A lambda expression `[captures](parameters) -> return_type { body }` creates a **closure**: an object of a unique, unnamed class whose `operator()` contains the body [S009]. Captured variables become data members of that class. It is an ordinary value — the lambda itself is not heap-allocated [S009].

Captures decide how the body sees enclosing variables [S009]:
- `[=]` copies every variable used; `[&]` refers to them; `[x, &y]` lists them individually.
- **Init-capture** `[name = expr]` (C++14) creates a new member from any expression — including move-only values: `[p = std::move(p)]`.
- `operator()` is `const` by default, so by-copy captures can't be modified unless the lambda is declared `mutable` — and then only the closure's own copies change, never the originals.
- Globals and statics are not captured; they are used directly.

Two traps:
- **Dangling captures.** Closures do not extend the lifetime of objects captured by reference [S009]. A lambda that captures a local by `&` and is returned from the function refers to a dead variable.
- **`[=]` in a member function** did not copy the members; it implicitly captured the `this` pointer, so the members were still reached through `this`. That implicit capture is deprecated in C++20; write `[this]` or `[*this]` explicitly [S009].

▶ Check: L08-Q3

### Lambdas and C callbacks
C passes behaviour as a function pointer: `qsort(arr, n, sizeof(int), cmp_int)`. A lambda **without captures** converts implicitly to a plain function pointer, so it can be handed to C APIs such as `qsort` [S009]. A capturing lambda cannot: it has data members, and a bare function pointer has nowhere to keep them [S009].

```cpp
// fragment: qsort with a captureless lambda
std::qsort(arr, n, sizeof(int), [](const void* a, const void* b) {
    const int x = *static_cast<const int*>(a);
    const int y = *static_cast<const int*>(b);
    return (x > y) - (x < y);      // not x - y: subtraction can overflow
});
```

The classic C comparator `return x - y;` overflows for extreme values; `(x > y) - (x < y)` does not [S009].

Inside C++ code, prefer `std::sort` to `qsort`. Microsoft's guide calls function pointers hard to follow and not type-safe, and recommends lambdas instead [S004]. `qsort` loses the element type behind `void*`; a typed algorithm keeps it, so the compiler checks the comparison and can inline it [S010].

▶ Check: L08-Q4

### Function objects
A lambda is shorthand for something you can write by hand: a class with an overloaded `operator()`. Any object you can call like a function is a **function object** (functor) [S009]. Unlike a C function pointer, it can carry state with it:

```cpp
// fragment: a function object with state
struct Linear {
    double a, b;
    double operator()(double x) const { return a * x + b; }
};
Linear f{2, 1};
double y = f(1);     // 3
```

`Linear{2, 1}` and the lambda `[a = 2.0, b = 1.0](double x) { return a * x + b; }` are the same idea: the coefficients are data members and the call is a member function [S009]. You write the struct when the type needs a name — to reuse it in several places, to give it more members, or to use it as a template argument. Because the call operator is an ordinary member function of a known type, the compiler knows exactly which function runs [unsourced].

The C contrast: to pass `a` and `b` to a C callback you add a `void* user_data` parameter and cast it back inside the callback. A function object makes that context typed.

▶ Check: L08-Q2

### Operator overloading
In C, multiplying two fractions is `fraction_mul(&r, &a, &b)`. In C++ you can define what `a * b` means for your type: `a @ b` is resolved as either `a.operator@(b)` or `operator@(a, b)` [S009]. The conventions [S009]:

- **`*=` as a member, `*` in terms of it**: `friend Fraction operator*(Fraction lhs, const Fraction& rhs) { lhs *= rhs; return lhs; }`. Symmetric binary operators are usually non-members so conversions apply to both sides.
- **`==`/`!=`** compare values; C++20 can even default `operator<=>`.
- **`<<` for streams must be a non-member**, because the left operand is the `std::ostream`.
- **`=`, `()`, `[]`, `->` must be members.**
- **Prefix `++` returns `X&`**; postfix takes a dummy `int` and returns the *old value by value* — a copy, so postfix can cost more.

The limits [S009]: at least one operand must be a class or enum type; you cannot invent operators (`operator**` does not exist); precedence and arity are fixed; `::`, `.`, `.*` and `?:` cannot be overloaded; and overloaded `&&`/`||` lose short-circuit evaluation — both operands are always evaluated. The guiding rule: overloads should behave as much like the built-in operators as possible [S009].

▶ Check: L08-Q5, L08-Q6

## Worked examples

### 1. qsort vs std::sort, then find_if and count_if
```cpp
#include <algorithm>
#include <cstddef>
#include <cstdlib>
#include <iostream>
#include <vector>

int main() {
    // C way: void* comparator, captureless lambda converts to a function pointer
    int arr[] = {5, 3, 8, 1, 2};
    const std::size_t n = sizeof arr / sizeof arr[0];
    std::qsort(arr, n, sizeof(int), [](const void* a, const void* b) {
        const int x = *static_cast<const int*>(a);
        const int y = *static_cast<const int*>(b);
        return (x > y) - (x < y);
    });
    std::cout << "qsort:";
    for (int x : arr) std::cout << ' ' << x;
    std::cout << '\n';

    // C++ way: typed, inlinable comparison (default is <)
    std::vector<int> v{5, 3, 8, 1, 2};
    std::sort(v.begin(), v.end());
    std::cout << "std::sort:";
    for (int x : v) std::cout << ' ' << x;
    std::cout << '\n';

    auto it = std::find_if(v.begin(), v.end(), [](int x) { return x > 4; });
    if (it != v.end()) std::cout << "first > 4: " << *it << '\n';

    auto evens = std::count_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; });
    std::cout << "count even: " << evens << '\n';
}
```
Output:
```
qsort: 1 2 3 5 8
std::sort: 1 2 3 5 8
first > 4: 5
count even: 2
```

### 2. Init-capture: a reference and a copy under new names
```cpp
#include <iostream>

int main() {
    int x = 4;
    // r is a reference to x; the closure's own member "x" is a copy initialised to x + 1
    auto y = [&r = x, x = x + 1]() -> int {
        r += 2;          // modifies the outer x: 4 -> 6
        return x * x;    // uses the captured copy: 5 * 5
    }();                 // () calls the lambda immediately
    std::cout << "x=" << x << " y=" << y << '\n';
}
```
Output:
```
x=6 y=25
```
This is cppreference's own init-capture example [S009]: the captured names live in the closure, independent of the enclosing scope's names.

### 3. Fraction operators and a function object
```cpp
#include <iostream>

class Fraction {
    int num_, den_;
public:
    Fraction(int num, int den) : num_(num), den_(den) {}

    Fraction& operator*=(const Fraction& rhs) {           // member, modifies *this
        num_ *= rhs.num_;
        den_ *= rhs.den_;
        return *this;
    }
    friend Fraction operator*(Fraction lhs, const Fraction& rhs) {   // built from *=
        lhs *= rhs;
        return lhs;
    }
    friend bool operator==(const Fraction& a, const Fraction& b) {    // cross-multiply
        return a.num_ * b.den_ == b.num_ * a.den_;
    }
    friend bool operator!=(const Fraction& a, const Fraction& b) { return !(a == b); }
    friend std::ostream& operator<<(std::ostream& os, const Fraction& f) {  // non-member
        return os << f.num_ << '/' << f.den_;
    }
};

struct Linear {                                           // function object
    double a, b;
    double operator()(double x) const { return a * x + b; }
};

int main() {
    Fraction p = Fraction{1, 2} * Fraction{3, 4};
    std::cout << p << '\n';
    std::cout << "equal: " << (p == Fraction{6, 16}) << '\n';
    Linear f{2, 1};
    std::cout << f(1) << '\n';
}
```
Output:
```
3/8
equal: 1
3
```
Compare the C version `fraction_mul(&r, &a, &b); fraction_print(&r);` — the C++ operators read like arithmetic and follow the built-in conventions [S009].

## Common misconceptions
- **"Lambdas are heap-allocated closures."** A lambda is a value of a compiler-generated class [S009].
- **"Any lambda can be passed as a C function pointer."** Only captureless lambdas convert [S009].
- **"`[=]` copies the members."** In a member function it implicitly captured `this` (deprecated in C++20) [S009].
- **"Overloaded `&&` short-circuits."** It evaluates both operands [S009].
- **"I can define `operator**`."** No new operators can be invented [S009].
- **"Function pointers are the natural way to pass behaviour."** Lambdas/function objects are type-safe and local [S004].
- **"Postfix and prefix `++` cost the same."** Postfix returns a copy of the old value [S009].

## Summary
- Algorithms (`find_if`, `count_if`, `sort`, …) over `[begin, end)` iterator ranges replace hand-written loops and name their intent [S004, S008].
- A lambda creates a closure object; captures become members, `mutable` changes only the copies, and reference captures can dangle [S009].
- Only captureless lambdas convert to C function pointers; inside C++ prefer typed `std::sort` to `qsort` [S009, S004, S010].
- A function object is any class with `operator()`; a lambda is the compiler writing one for you [S009].
- Overload operators canonically (`*` via `*=`, `<<` as non-member, prefix `++` returns `X&`); no new operators, and `&&`/`||` lose short-circuiting [S009].

## Check questions

### L08-Q1
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: Replace both hand-written C loops with standard algorithms and lambdas: count the values greater than `limit` with `std::count_if` (the lambda must **capture** `limit`), and find the first multiple of 7 with `std::find_if`.
  ```c
  int count = 0;
  for (int i = 0; i < n; ++i) if (a[i] > limit) ++count;
  int first = -1;
  for (int i = 0; i < n; ++i) if (a[i] % 7 == 0) { first = a[i]; break; }
  ```
- starter:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int main() {
      std::vector<int> a{12, 5, 21, 8, 30, 14};
      int limit = 10;
      // your code: std::count_if and std::find_if with lambdas
  }
  ```
- expected:
  ```
  above 10: 4
  first multiple of 7: 21
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <iostream>
  #include <vector>

  int main() {
      std::vector<int> a{12, 5, 21, 8, 30, 14};
      int limit = 10;
      auto count = std::count_if(a.begin(), a.end(), [limit](int x) { return x > limit; });
      std::cout << "above " << limit << ": " << count << '\n';
      auto it = std::find_if(a.begin(), a.end(), [](int x) { return x % 7 == 0; });
      if (it != a.end())
          std::cout << "first multiple of 7: " << *it << '\n';
  }
  ```
- answer: `std::count_if(a.begin(), a.end(), [limit](int x) { return x > limit; })` and `std::find_if(..., [](int x) { return x % 7 == 0; })`, checking the result against `a.end()` before dereferencing [S004].
- grading: 1 = both algorithms, capturing lambda for the limit, `end()` check, correct output; 0.5 = correct output but one loop kept, or no `end()` check; 0 = wrong output or doesn't compile.

### L08-Q2
- subtopic: ST10
- type: true-false
- difficulty: 1
- question: A lambda expression is shorthand for an object of a compiler-generated class with an `operator()`; creating a lambda does not by itself allocate memory on the heap.
- answer: True
- grading: 1 = True. The closure is a value of a unique class type whose captures are data members [S009]. "False" reflects the "lambdas are heap-allocated closures" misconception.

### L08-Q3
- subtopic: ST10
- type: short
- difficulty: 2
- question: What does this print?
  ```cpp
  int n = 1;
  auto f = [n]() mutable { return ++n; };
  f();
  f();
  int r = f();
  std::cout << n << ' ' << r;
  ```
- answer: `1 4` — `[n]` copies `n` into the closure; `mutable` lets the closure increment *its own* copy (2, 3, 4), while the outer `n` stays 1 [S009].
- accept: 1 4
- grading: 1 = `1 4`; 0 otherwise (`4 4` = thinks `mutable` changes the original; `1 2` = thinks the copy is re-made on every call).

### L08-Q4
- subtopic: ST10
- type: mcq
- difficulty: 1
- question: Which of these can be passed directly as the comparison argument of the C function `qsort`?
- options: A) `[](const void* a, const void* b) { return cmp_ints(a, b); }` where `cmp_ints` is an ordinary function B) `[&](const void* a, const void* b) { ++calls; return 0; }` C) `[=](const void* a, const void* b) { return offset; }` D) `[n](const void* a, const void* b) { return n; }`
- answer: A
- grading: 1 = A. Only a captureless lambda converts to a plain function pointer [S009]. B, C, D capture something, so they have state that a function pointer cannot carry (the "any lambda can be a C callback" misconception).

### L08-Q5
- subtopic: ST10
- type: mcq
- difficulty: 2
- question: Which of these operator declarations is **not** allowed in C++?
- options: A) `Vec operator+(Vec a, const Vec& b);` as a non-member B) `Vec operator**(const Vec& a, int e);` for exponentiation C) `std::ostream& operator<<(std::ostream& os, const Vec& v);` as a non-member D) `bool operator==(const Vec& a, const Vec& b);`
- answer: B
- grading: 1 = B. You cannot invent new operators; `**` is not a C++ operator [S009]. A, C, D are canonical forms.

### L08-Q6
- subtopic: ST10
- type: explain
- difficulty: 3
- question: You are designing a `Money` class (cents stored in a `long long`). The team wants `a += b`, `a + b`, `a == b`, `std::cout << a`, and someone also proposes overloading `operator&&` so that `if (wallet && price)` means "both are non-zero". For each operator, say whether it should be a member or a non-member and how it should be implemented (including what `+` is built from), and argue whether `operator&&` should be overloaded.
- answer: `+=` as a member returning `Money&` (`*this`), modifying the object. `+` as a non-member (often a friend) taking the left operand by value and implemented via `+=`: `friend Money operator+(Money lhs, const Money& rhs) { lhs += rhs; return lhs; }` — symmetric, conversions apply to both sides, no duplicated logic. `==` as a non-member comparing the cents (or C++20 defaulted). `<<` must be a non-member taking `std::ostream&` first and returning it so calls chain. Do **not** overload `&&`: the overload is an ordinary function call, so both operands are always evaluated — no short-circuit — which surprises readers who expect built-in behaviour; overloads should behave like the built-ins. Use a named function or an explicit `is_zero()` test instead [S009].
- grading: 1 = correct member/non-member choices with reasons, `+` via `+=`, `<<` non-member returning the stream, and the short-circuit argument against `&&`; 0.5 = mostly correct but misses the `&&` short-circuit argument or the `+` via `+=` pattern; 0 = proposes overloading `&&` as harmless or makes `<<` a member.
