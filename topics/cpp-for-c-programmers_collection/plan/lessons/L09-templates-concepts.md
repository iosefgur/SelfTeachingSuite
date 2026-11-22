---
id: L09
title: "Templates & concepts"
subtopics: [ST11]
minutes: 45
prerequisites: [L03, L08]
---
## Objectives
By the end you can:
1. **Replace** function-like macros and `void*` generic code with function templates, and **predict** the template arguments the compiler deduces.
2. **Write** a class template and **explain** lazy member instantiation and why template definitions live in headers.
3. **Constrain** templates with standard concepts (`std::totally_ordered`) and a custom `concept` built from a requires-expression.
4. **Explain** why an explicit specialization is not an overload, and predict which function a call picks.

## Theory

### From MAX() to max<T>
**The C habit.** In C you get "generic" code in two ways: a function-like macro such as `#define MAX(a,b) ((a)>(b)?(a):(b))`, or a `void*` interface such as `qsort(void*, size_t, size_t, cmp)`. The macro is pure text substitution: an argument with a side effect (`i++`) can be evaluated twice, and the macro neither knows nor checks the types it is given [S022]. The `void*` route throws type information away, so the compiler can no longer check that the comparator matches the element type [S010].

**The C++ way.** A function template is a blueprint: `template <typename T> T max_of(T a, T b) { return a > b ? a : b; }`. The compiler generates (instantiates) a real function for each type you use, so arguments are evaluated exactly once and the body is type-checked like ordinary code [S022]. Templates are *not* macros: they respect scope, are type-checked and, with concepts, can have their interface checked too [S010, S022]. The Core Guidelines also tell you not to use macros for functions at all (ES.31) [S001].

**`typename` vs `class`.** In `template <class T>` the word `class` does **not** mean T must be a class type — any type works, `int` included; `typename` means exactly the same and is the preferred spelling [S022]. By convention a bare `T` means "any reasonable type"; use a descriptive name when there are requirements [S022].

▶ Check: L09-Q1, L09-Q4

### Deduction and instantiation
**The C habit.** In C you either write `max_int`, `max_double`, … by hand or cast through `void*`. Each copy is code you maintain.

**The C++ way.** For a call like `max_of(7, 3)` the compiler performs *template argument deduction*: it looks at the argument types and infers `T = int`, then instantiates `max_of<int>` [S023]. You can also give arguments explicitly and let the compiler deduce the rest. With `template <typename To, typename From> To convert(From f);`, the call `convert<int>(d)` fixes `To = int` explicitly and deduces `From` from `d` [S023]. A template parameter that appears only in the return type (like `To`) cannot be deduced, which is why it must be given explicitly — and why it is listed first.

A template by itself generates no code: cppreference puts it bluntly — "A function template by itself is not a type, or a function." [S023]. Code exists only after instantiation, and there is **one instantiation per distinct set of template arguments**: calling `max_of(1, 2)` and `max_of(5, 9)` reuses the same `max_of<int>`; adding `max_of(1.5, 2.5)` creates a second function, `max_of<double>` [S023]. "Templates bloat code" is therefore not automatic — you pay per distinct type, and `extern template` lets you control *where* an instantiation is emitted [S023].

Note that deduction does not perform conversions: `max_of(1, 2.5)` fails because `T` would have to be both `int` and `double` (write `max_of<double>(1, 2.5)`).

▶ Check: L09-Q3

### Class templates
**The C habit.** A generic C container is usually `struct stack { void **items; size_t n; }` plus casts at every use, or a macro that stamps out `stack_int`, `stack_str`, ….

**The C++ way.** `template <typename T> class Stack { std::vector<T> items_; … };` gives one type-safe container per element type: `Stack<int>`, `Stack<std::string>` [S023]. Two rules surprise C programmers:

- **Members are instantiated lazily.** A member function of a class template is only instantiated when it is used, so a member that would not compile for some `T` is harmless as long as nobody calls it for that `T` [S023]. Worked example 2 shows a `Stack<Point>` whose `largest()` member would not compile — and the program is fine because it never calls it.
- **Definitions must be visible where the template is used.** To instantiate `Stack<int>::push`, the compiler needs its *body*, not just a declaration. That is why template definitions normally live in headers; the C habit "declaration in `.h`, definition in `.cpp`" produces undefined-reference link errors [S023]. The ODR explicitly permits identical template definitions in several translation units [S013]. The escape hatch is explicit instantiation — `template class Widget<int>;` in one `.cpp` and `extern template class Widget<int>;` in the header — which only works for a fixed set of types (details in L13) [S023].

C++17 also deduces class template arguments from constructor arguments (CTAD): `std::pair p(1, 2.0);` is a `std::pair<int, double>` [S023].

▶ Check: L09-Q5

### Specializations vs overloads
**The C habit.** In C, "special-casing" a type means writing another function with another name; there is no ambiguity about which one runs.

**The C++ way.** C++ offers two different tools that look similar: you can **overload** a function template with another template (or a non-template), or you can give an **explicit specialization** — a replacement body for one specific set of arguments of an *existing* template, written `template<> void f(int*)`. Only primary templates (and non-templates) take part in overload resolution; explicit specializations do not [S023]. The compiler first picks the best primary template — using partial ordering, the most specialized wins, e.g. `f(T*)` beats `f(T)` for a pointer argument — and only *then* checks whether that chosen template has a specialization for the deduced arguments [S023].

The classic surprise [S023]:

```cpp
#include <iostream>

template <class T> void f(T)  { std::cout << "f(T)\n"; }           // #1 primary
template <>        void f(int*) { std::cout << "f<int*> specialization\n"; } // specializes #1
template <class T> void f(T*) { std::cout << "f(T*)\n"; }          // #3 another primary

int main() {
    int x = 1;
    f(&x);   // overload resolution: #1 (T=int*) vs #3 (T=int) -> #3 is more specialized
}
```

The output is `f(T*)`: the `int*` specialization belongs to #1, which lost. If you want "a different function for `int*`", write a plain overload `void f(int*)` instead of a specialization.

▶ Check: L09-Q6

### Concepts
**The C habit.** `qsort` accepts any `void*` and trusts you; if your comparator is wrong, you find out at run time.

**The C++ way.** Before C++20 a template's requirements on `T` were implicit — written only in documentation [S022]. A **concept** is a named compile-time predicate on template arguments that becomes part of the template's interface [S010]. Standard ones live in `<concepts>` (`std::integral`, `std::same_as`, `std::convertible_to`, `std::totally_ordered`, …) [S010]. So the type-safe successor of `qsort` is `template <std::totally_ordered T> void sort_span(std::span<T>)`: element type kept, comparison checked, and the compiler can inline it [S010].

You can write your own with a **requires-expression**, which checks that expressions are valid and what they return [S010]:

```cpp
template <class T>
concept Hashable = requires(T a) {
    { std::hash<T>{}(a) } -> std::convertible_to<std::size_t>;
};
```

Four equivalent spellings exist: `template <Hashable T>`, `template <typename T> requires Hashable<T>`, a trailing `requires` clause, or `void f(Hashable auto x)` [S010]. In a `requires` clause, anything that is not a primary expression must be parenthesised: `requires is_small<T>()` is an error; `requires (is_small<T>())` is fine [S010].

Benefits: errors are reported at the call site ("constraint not satisfied") instead of deep inside the body; and when several overloads match, the **more constrained** one wins [S010]. Concepts are **compile-time only** — no runtime checks, no change to generated code [S010]. The Core Guidelines (T.20, quoted by cppreference) prefer concepts that express meaning — Number, Range — over pure syntax like "HasPlus" [S010].

▶ Check: L09-Q2

## Worked examples

### Example 1 — macro vs template
The macro evaluates `i++` twice; the template evaluates `j++` once. (The conditional operator sequences its operands, so the macro line is well-defined here — merely surprising.)

```cpp
#include <iostream>

#define MAX(a, b) ((a) > (b) ? (a) : (b))

template <typename T>
T max_of(T a, T b) {
    return a > b ? a : b;
}

int main() {
    int i = 1;
    int r1 = MAX(i++, 0);        // expands to ((i++) > (0) ? (i++) : (0))
    std::cout << "macro: result=" << r1 << " i=" << i << '\n';

    int j = 1;
    int r2 = max_of(j++, 0);     // T deduced as int; j++ evaluated once
    std::cout << "template: result=" << r2 << " j=" << j << '\n';
}
```
Output:
```
macro: result=2 i=3
template: result=1 j=2
```

### Example 2 — a class template and lazy instantiation
`Stack<Point>` compiles even though `largest()` uses `<`, which `Point` lacks: that member is never called for `Point`, so it is never instantiated [S023].

```cpp
#include <cstddef>
#include <iostream>
#include <string>
#include <vector>

template <typename T>
class Stack {
public:
    void push(const T& value) { items_.push_back(value); }
    T pop() {
        T top = items_.back();
        items_.pop_back();
        return top;
    }
    bool empty() const { return items_.empty(); }
    std::size_t size() const { return items_.size(); }
    T largest() const {                         // needs operator< on T
        T best = items_.front();
        for (const T& v : items_)
            if (best < v) best = v;
        return best;
    }
private:
    std::vector<T> items_;
};

struct Point { int x, y; };                     // no operator<

int main() {
    Stack<int> numbers;
    for (int i = 1; i <= 3; ++i) numbers.push(i);
    std::cout << "largest: " << numbers.largest() << '\n';
    while (!numbers.empty()) std::cout << numbers.pop() << ' ';
    std::cout << '\n';

    Stack<std::string> words;
    words.push("hello");
    words.push("world");
    while (!words.empty()) std::cout << words.pop() << ' ';
    std::cout << '\n';

    Stack<Point> points;                        // OK: largest() never used for Point
    points.push({1, 2});
    points.push({3, 4});
    std::cout << "points: " << points.size() << '\n';
    // points.largest();                        // would not compile: no operator< for Point
}
```
Output:
```
largest: 3
3 2 1 
world hello 
points: 2
```

### Example 3 — constraining with concepts
`sort_span` is the typed successor of `qsort`; `Shape` is a custom concept. Note that deduction does not convert a `std::vector` into a `std::span<T>`, so the call wraps it with `std::span{v}` (CTAD) [S023].

```cpp
#include <algorithm>
#include <concepts>
#include <cstddef>
#include <iostream>
#include <span>
#include <string>
#include <vector>

template <std::totally_ordered T>
void sort_span(std::span<T> s) {
    std::sort(s.begin(), s.end());
}

template <typename T>
void print_all(const std::vector<T>& v) {
    for (std::size_t i = 0; i < v.size(); ++i)
        std::cout << (i ? " " : "") << v[i];
    std::cout << '\n';
}

template <typename T>
concept Shape = requires(const T& t) {
    { t.area() } -> std::convertible_to<double>;
};

struct Rect {
    int w, h;
    int area() const { return w * h; }
};

template <Shape S>
void print_area(const S& s) {
    std::cout << "area: " << s.area() << '\n';
}

int main() {
    std::vector<int> nums{3, 1, 2};
    sort_span(std::span{nums});
    print_all(nums);

    std::vector<std::string> fruit{"cherry", "apple", "banana"};
    sort_span(std::span{fruit});
    print_all(fruit);

    print_area(Rect{2, 3});
    // print_area(42);
    //   error at the call site: 'int' does not satisfy 'Shape'
    //   (the requirement { t.area() } is invalid for int) — no runtime cost, no runtime check.
}
```
Output:
```
1 2 3
apple banana cherry
area: 6
```

## Common misconceptions
- **"Templates are just macros."** No — templates are type-checked, scoped, evaluate arguments once and (with concepts) have checked interfaces [S010, S022].
- **"`template <class T>` means T must be a class."** Any type is allowed; `class` and `typename` are interchangeable there [S022].
- **"Declare in the `.h`, define in the `.cpp`, like a normal function."** The definition must be visible at the point of instantiation; otherwise you get undefined-reference link errors unless you explicitly instantiate every type you use [S023].
- **"Every member must compile for every T."** Only members that are actually used are instantiated [S023].
- **"An explicit specialization is an overload."** Specializations are not considered in overload resolution; only primary templates are [S023].
- **"Concepts add runtime checks."** They are compile-time only [S010].
- **"Templates bloat code automatically."** One instantiation per distinct argument set; `extern template` controls where it is emitted [S023].

## Summary
- A function template is a type-checked blueprint; unlike a macro it evaluates each argument once and respects scope [S022, S010].
- The compiler deduces template arguments from the call (`f(7)` → `f<int>`), you may give some explicitly (`convert<int>(d)`), and each distinct argument set yields one instantiation [S023].
- Class template members are instantiated only when used, and template definitions must be visible where used — hence headers (or explicit instantiation) [S023, S013].
- Overload resolution chooses among primary templates; explicit specializations are looked at only afterwards — prefer a plain overload for special cases [S023].
- Concepts (`std::totally_ordered`, custom `concept` + requires-expression) state requirements at compile time, give call-site errors and rank overloads by "more constrained" [S010].

## Check questions

### L09-Q1
- subtopic: ST11
- type: mcq
- difficulty: 1
- question: Which types can be used for `T` in `template <class T> T twice(T x) { return x + x; }` (ignoring whether `+` exists)?
- options: A) Only class and struct types, because of the keyword `class` B) Any type, e.g. `int`, `double` or `std::string` — `class` means the same as `typename` here C) Only built-in types; classes need `typename` D) Only types derived from a common base class
- answer: B
- grading: 1 for B. Distractor A is the "class means class type" misconception [S022]; D confuses templates with inheritance.

### L09-Q2
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: A function declared `template <std::integral T> T half(T x);` checks at run time that its argument is an integer and throws if it is not.
- answer: False — concepts are checked at compile time only; a call with a non-integral type does not compile, and no runtime check is generated [S010].
- grading: 1 for False (with or without explanation); 0 for True.

### L09-Q3
- subtopic: ST11
- type: short
- difficulty: 2
- question: Given `template <typename To, typename From> To convert(From f);` and `double d = 2.5;`, the call `convert<int>(d)` instantiates `convert<int, X>`. What type is `X`?
- answer: double — `To` is given explicitly as `int`, `From` is deduced from the argument `d` [S023].
- accept: double | From = double | double d
- grading: 1 for double; 0 otherwise (e.g. int — the explicit argument binds the first parameter, To).

### L09-Q4
- subtopic: ST11
- type: exercise
- difficulty: 2
- language: cpp
- question: This C macro clamps a value but evaluates `x` up to three times and ignores types:
  ```c
  #define CLAMP(x, lo, hi) ((x) < (lo) ? (lo) : (x) > (hi) ? (hi) : (x))
  ```
  Replace it with a function template `clamp_to` constrained with `std::totally_ordered` so that the given `main` compiles and prints the expected output (note: `n++` must be evaluated once).
- starter:
  ```cpp
  #include <concepts>
  #include <iostream>
  #include <string>

  // TODO: template <std::totally_ordered T> T clamp_to(T x, T lo, T hi)

  int main() {
      int n = 15;
      int r = clamp_to(n++, 0, 10);
      std::cout << r << ' ' << n << '\n';
      std::cout << clamp_to(-3, 0, 10) << '\n';
      std::cout << clamp_to(2.5, 0.0, 1.0) << '\n';
      std::cout << clamp_to(std::string("m"), std::string("a"), std::string("k")) << '\n';
  }
  ```
- expected:
  ```
  10 16
  0
  1
  k
  ```
- solution:
  ```cpp
  #include <concepts>
  #include <iostream>
  #include <string>

  template <std::totally_ordered T>
  T clamp_to(T x, T lo, T hi) {
      if (x < lo) return lo;
      if (hi < x) return hi;
      return x;
  }

  int main() {
      int n = 15;
      int r = clamp_to(n++, 0, 10);
      std::cout << r << ' ' << n << '\n';
      std::cout << clamp_to(-3, 0, 10) << '\n';
      std::cout << clamp_to(2.5, 0.0, 1.0) << '\n';
      std::cout << clamp_to(std::string("m"), std::string("a"), std::string("k")) << '\n';
  }
  ```
- answer: A constrained function template `template <std::totally_ordered T> T clamp_to(T x, T lo, T hi)`; arguments are evaluated once (so `n` becomes 16, not 17 or 18), and the same code works for `int`, `double` and `std::string` [S022, S010].
- hint: The parameters are copies, so `x` is read as often as you like without re-evaluating `n++`.
- grading: 1 = template with `std::totally_ordered` (any of the four constraint spellings), correct output; 0.5 = correct output but unconstrained template or a separate overload per type; 0 = keeps the macro, doesn't compile, or wrong output.

### L09-Q5
- subtopic: ST11
- type: mcq
- difficulty: 2
- question: You declare `template <typename T> T sum(const std::vector<T>& v);` in `sum.h`, put its body in `sum.cpp`, and call `sum(std::vector<int>{1, 2})` from `main.cpp` (which includes only `sum.h`). Nothing else is added. What happens?
- options: A) Works exactly like a normal function split into `.h`/`.cpp` B) Compiles, but the link fails with an undefined reference to `sum<int>` C) Compile error in `main.cpp`: templates cannot be declared without a body D) Works, but only in release builds
- answer: B
- grading: 1 for B: `main.cpp` sees only the declaration, so it expects `sum<int>` from elsewhere; `sum.cpp` never instantiated it. Fix: define it in the header, or add `template int sum<int>(const std::vector<int>&);` in `sum.cpp` (explicit instantiation) [S023]. A is the ".h/.cpp like a normal function" misconception.

### L09-Q6
- subtopic: ST11
- type: explain
- difficulty: 3
- question: A colleague wants special behaviour for `const char*` and writes
  ```cpp
  template <class T> void show(T)        { std::cout << "generic\n"; }
  template <>        void show(const char*) { std::cout << "C string\n"; }
  template <class T> void show(const T*) { std::cout << "pointer\n"; }
  ```
  `show("hi");` prints `pointer`. Explain why the specialization was ignored, and give the simplest fix that prints `C string`.
- answer: The explicit specialization specializes the first template (`T = const char*`); it is not an overload and does not take part in overload resolution. Overload resolution only compares the primary templates: `show(T)` with `T = const char*` and `show(const T*)` with `T = char`; partial ordering picks the more specialized `show(const T*)`, so its body runs and the specialization of the losing template is never consulted [S023]. Fix: write an ordinary overload `void show(const char*)` (a non-template is preferred over an equally good template [unsourced]), or declare the specialization after `show(const T*)` so it specializes that template.
- grading: 1 = says specializations are not considered in overload resolution, explains that the more specialized primary template `show(const T*)` wins, and gives a working fix (plain overload preferred); 0.5 = correct fix or correct reason, but not both; 0 = claims the specialization is a better overload or that the call is ambiguous.
