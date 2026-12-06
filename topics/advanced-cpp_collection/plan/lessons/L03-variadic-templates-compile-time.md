---
id: L03
title: "Variadic templates, folds, CTAD and compile-time computation"
subtopics: [ST04, ST06]
minutes: 45
prerequisites: [L01]
---
# Variadic templates, folds, CTAD and compile-time computation

> Toolchain: C++20 (Study App Run: MSVC `/std:c++20 /W4 /EHsc /permissive-`; GCC/Clang `-std=c++20` work too) · sources [S008, S013, S017, S021, S022, S023]

The previous course covered function and class templates with a fixed number of parameters and a first look at
`constexpr`. Today adds two kinds of power: templates that take **any number** of arguments (and reduce them with
one expression), and code that runs **inside the compiler**. Coming from C: variadic templates replace
`va_list`/`printf`-style functions with type-safe code, and `constexpr`/`consteval` replace many macro tricks and
hand-written lookup tables.

## Objectives
By the end you can:
1. **Write** variadic function templates that expand a parameter pack in calls, initialisers and fold expressions, and use `sizeof...`.
2. **Predict** the result of left vs right, unary vs binary folds, including what happens with an empty pack.
3. **Explain** how class template argument deduction (CTAD) chooses template arguments, and **add** a deduction guide.
4. **Distinguish** `constexpr`, `consteval` and `constinit`, and **force** a computation to happen at compile time.
5. **Apply** `if constexpr` to give one template different code paths per type.

## Theory

### 1. Parameter packs and fold expressions (≈ 5 min)
A **template parameter pack** (`class... Args`) accepts zero or more template arguments; a **function parameter
pack** (`Args... args`) holds the matching function arguments, and `sizeof...(args)` gives their number [S008].
You never index a pack; you **expand** it with a pattern followed by `...` [S008].

Before C++17 the usual way to process a pack was head/tail recursion: peel off the first argument, recurse on the
rest, and write a base case for the empty pack (or test `if constexpr (sizeof...(tail) > 0)`) [S017]. Stroustrup
lists the weaknesses: the recursion is tricky to get right, type checking is ad hoc, and it costs compile time [S017].

C++17 **fold expressions** reduce a pack with one binary operator, with no recursion [S008][S021]. Two choices
give four forms [S021]: *with or without* an initial value (binary vs unary fold) and *left or right* (which side
the `...` is on):

| Form | Written | Expands (pack `a, b, c`) |
|---|---|---|
| unary right | `(args op ...)` | `a op (b op c)` |
| unary left | `(... op args)` | `(a op b) op c` |
| binary right | `(args op ... op init)` | `a op (b op (c op init))` |
| binary left | `(init op ... op args)` | `((init op a) op b) op c` |

Direction matters only for non-associative operators such as `-` or `/` [S021][S017]. An **empty pack** is allowed
in a unary fold only for `&&` (gives `true`), `||` (gives `false`) and the comma operator (gives `void()`) [S008];
for `+` and every other operator you must write a binary fold with an initial value, e.g. `(0 + ... + args)`
[S008][S021]. A fold need not be arithmetic: `(std::cout << ... << args)` streams every argument [S017].

▶ Check: answer **L03-Q1** and **L03-Q2** below.

### 2. Pack expansion beyond folds (≈ 5 min)
The pattern before `...` can be any expression or type that mentions the pack, and the expansion is allowed in many
contexts [S008]:
- **function-call arguments:** `g(std::forward<Args>(args)...)` passes every argument on with its value category
  (the forwarding idiom from L01, now for many arguments) [S017][S008];
- **initialisers:** `std::vector<std::string> v{std::to_string(args)...};` builds one element per argument [S008];
- **base-class lists:** `struct Overloaded : Fs... {};` inherits from every type in the pack [S008];
- **lambda captures:** a lambda can capture the whole pack, e.g. `[args...]` [S008].

The comma fold `(f(args), ...)` calls `f` once per argument, left to right; combined with an expression such as
`std::is_same_v<T, Args>` it also computes things *about the types*, e.g. how many arguments are `int`
(worked example 2). One trap Stroustrup points out: a variadic `sum` with mixed argument types silently converts —
`sum('a', 2.4, x)` can truncate `2.4` to `2` depending on where the conversion happens, so constrain or
document the types you accept [S017].

▶ Check: answer **L03-Q3** below.

### 3. Class template argument deduction (≈ 5 min)
Since C++17 you can write `std::pair p{1, 2.5};` and the compiler deduces `std::pair<int, double>` [S008]. CTAD
works by building **implicit deduction guides** from the class's constructors, plus a **copy-deduction candidate**
that deduces `X<T>` from an argument of type `X<T>` [S008]. You can add **user deduction guides**, written like a
trailing-return function declaration: `Box(const char*) -> Box<std::string>;` [S008]. C++20 adds CTAD for
**aggregates** (a struct with no constructors) and for alias templates [S008].

Deduction can surprise you [S008]:
- `std::vector v{1, 2};` → `std::vector<int>` with **two** elements (the `initializer_list` constructor wins
  for braces), but `std::vector v(1, 2);` → **one** element whose value is 2.
- `std::vector v2{v1};` with `v1` a `std::vector<int>` → `std::vector<int>`, a **copy** of `v1`, not a
  `std::vector<std::vector<int>>`: the copy-deduction candidate is preferred.
- Without a guide, `Box b{"hi"};` deduces `Box<const char*>` (the array decays to a pointer), which is usually not
  what you want for a value type.

▶ Check: no new check here — CTAD is tested in quiz **Q-L03**; try worked example 3 and predict its output first.

### 4. `constexpr`, `consteval`, `constinit` (≈ 5 min)
A **`constexpr` function** *may* run at compile time; compile-time evaluation is guaranteed only when its result is
needed in a **constant-evaluated context** — initialising a `constexpr` variable, a template argument, an array
bound, a `static_assert` [S008][S022]. With a run-time argument the same function simply runs at run time [S022].
So "`constexpr` means compile time" is a misconception: it only *permits* it [S008][S022].

A **`consteval` function** is an *immediate function*: every call must produce a constant expression, or the
program does not compile [S008][S022]. Its parameters are not themselves constant expressions, so calling it with
a run-time value is an error [S022]. Use it for things that must never cost run time (lookup tables, compile-time
checked format strings). Wrapping a `constexpr` call in a `consteval` function forces the compile-time answer [S022].

**`constinit`** (on a variable with static or thread storage duration) guarantees the variable is **initialised
at compile time** — no dynamic initialisation, so no "static initialisation order" problems — but the variable
stays **mutable** [S008]. Compare: `constexpr` variable = constant-initialised *and* const; `constinit` =
constant-initialised only.

`std::is_constant_evaluated()` returns `true` only in a context that *requires* a constant expression; a call the
optimiser happens to fold at compile time still sees `false`, so it cannot prove that something ran at compile
time [S022].

▶ Check: answer **L03-Q4** and **L03-Q5** below.

### 5. `if constexpr`, compile-time tables and `static_assert` (≈ 5 min)
`if constexpr (condition)` evaluates `condition` at compile time; **inside a template**, the discarded branch is
not instantiated, so it may contain code that would be invalid for the current type [S008]. **Outside a
template**, both branches are still fully checked — `if constexpr` is not a preprocessor `#if` [S008]. This lets
one function template replace an overload set (worked example 5) and, like a `sizeof...(tail) > 0` test, it can
end a recursion without a separate base case [S017].

Since C++20 more is allowed in constant evaluation: virtual calls, `try` blocks (as long as nothing is thrown) and
**transient dynamic allocation** — `new`/`delete` are allowed if every allocation is freed before the evaluation
ends [S008][S023]. A leak is then a *compile error*, and a mismatched `delete`/`delete[]` is rejected too [S023].
Heap memory cannot survive into the program, so the result must be copied into something like a `std::array`
[S023]. Library and compiler support for `constexpr std::vector`/`std::string` varies, so this course builds
compile-time tables with `std::array` [S008][S023].

`static_assert(expr)` is a free compile-time unit test: if a `constexpr`/`consteval` function computes the wrong
value, the build fails. Pair it with each compile-time table you write.

▶ Check: answer **L03-Q6** below.

## Worked examples

### Example 1 — three folds: print, sum, all
```cpp
#include <iostream>

template <class... Args>
void print_all(const Args&... args) {
    const char* sep = "";
    ((std::cout << sep << args, sep = ", "), ...);   // comma fold, left to right
    std::cout << '\n';
}

template <class... Args>
int sum(Args... args) {
    return (0 + ... + args);        // binary left fold: legal for an empty pack
}

template <class... Args>
bool all_positive(Args... args) {
    return (... && (args > 0));     // unary fold over &&: empty pack gives true
}

int main() {
    print_all(1, "two", 3.5);
    std::cout << sum(1, 2, 3, 4) << ' ' << sum() << '\n';
    std::cout << std::boolalpha << all_positive(3, 1, 4) << ' '
              << all_positive(2, -7) << ' ' << all_positive() << '\n';
}
```
Output:
```text
1, two, 3.5
10 0
true false true
```
`sum()` compiles only because of the initial value `0`; with `(... + args)` the empty call would be ill-formed
[S008][S021]. The `sep` trick prints separators without a special case for the first element.

### Example 2 — pack expansion in calls, initialisers and type queries
```cpp
#include <cstddef>
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>

template <class F, class... Args>
void apply_to_each(F f, const Args&... args) {
    (f(args), ...);                                  // one call per argument
}

template <class T, class... Args>
constexpr int count_matching(const Args&...) {
    return (0 + ... + static_cast<int>(std::is_same_v<T, Args>));
}

template <class... Ts>
constexpr std::size_t count_args(const Ts&...) { return sizeof...(Ts); }

template <class... Args>
std::vector<std::string> to_strings(Args... args) {
    return {std::to_string(args)...};                // expansion inside an initialiser list
}

int main() {
    apply_to_each([](const auto& x) { std::cout << '[' << x << ']'; }, 1, "a", 2.5);
    std::cout << '\n';
    static_assert(count_matching<int>(1, 2.0, 3, 'c') == 2);
    std::cout << count_matching<int>(1, 2.0, 3, 'c') << " ints among "
              << count_args(1, 2.0, 3, 'c') << " arguments\n";
    for (const auto& s : to_strings(1, 22, 333)) std::cout << s << '|';
    std::cout << '\n';
}
```
Output:
```text
[1][a][2.5]
2 ints among 4 arguments
1|22|333|
```

### Example 3 — CTAD: aggregates, a deduction guide and the `vector` pitfalls
```cpp
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

template <class T>
struct Named {                 // aggregate: C++20 deduces T from the initialiser
    std::string name;
    T value;
};

template <class T>
class Box {
public:
    explicit Box(T v) : value_(std::move(v)) {}
    const T& get() const { return value_; }
private:
    T value_;
};
Box(const char*) -> Box<std::string>;          // user deduction guide

int main() {
    Named n{"answer", 42};
    static_assert(std::is_same_v<decltype(n), Named<int>>);
    Box b{"hi"};
    static_assert(std::is_same_v<decltype(b), Box<std::string>>);
    std::cout << n.name << '=' << n.value << ", box holds " << b.get().size() << " chars\n";

    std::vector v1{1, 2};      // braces: initializer_list -> two elements
    std::vector v2(1, 2);      // parentheses: count 1, value 2
    std::vector v3{v1};        // copy-deduction candidate: std::vector<int>
    static_assert(std::is_same_v<decltype(v3), std::vector<int>>);
    std::cout << v1.size() << ' ' << v2.size() << ' ' << v3.size() << '\n';
}
```
Output:
```text
answer=42, box holds 2 chars
2 1 2
```
Remove the deduction guide and the second `static_assert` fails: the implicit guide from `Box(T v)` deduces
`Box<const char*>` [S008].

### Example 4 — compile-time tables with `consteval`, a dual-use `constexpr`, and `constinit`
```cpp
#include <array>
#include <cstddef>
#include <iostream>

consteval std::array<long long, 10> make_factorials() {
    std::array<long long, 10> t{};
    t[0] = 1;
    for (std::size_t i = 1; i < t.size(); ++i)
        t[i] = t[i - 1] * static_cast<long long>(i);
    return t;
}

constexpr std::array<long long, 10> factorials = make_factorials();
static_assert(factorials[5] == 120);           // compile-time unit test

constexpr int square(int x) { return x * x; }
static_assert(square(12) == 144);              // constant-evaluated context: compile time

constinit int counter = square(3);             // initialised at compile time, still mutable

int main() {
    int n = 0;
    for (int i = 0; i < 3; ++i) n += i + 2;    // run-time value 9
    std::cout << "square(" << n << ") = " << square(n) << '\n';   // same function, run time
    for (std::size_t i = 0; i < 6; ++i) std::cout << factorials[i] << ' ';
    std::cout << '\n';
    ++counter;                                 // allowed: constinit is not const
    std::cout << "counter=" << counter << '\n';
}
```
Output:
```text
square(9) = 81
1 1 2 6 24 120
counter=10
```
`make_factorials()` cannot be called with run-time data at all; `square` serves both worlds [S008][S022].

### Example 5 — one template, several code paths with `if constexpr`
```cpp
#include <cmath>
#include <iostream>
#include <string>
#include <string_view>
#include <type_traits>
#include <vector>

template <class T>
std::string describe(const T& v) {
    if constexpr (std::is_same_v<T, bool>) {
        return v ? "bool true" : "bool false";
    } else if constexpr (std::is_integral_v<T>) {
        return "integer " + std::to_string(v) + (v % 2 == 0 ? " (even)" : " (odd)");
    } else if constexpr (std::is_floating_point_v<T>) {
        return "floating, rounds to " + std::to_string(std::lround(v));
    } else if constexpr (std::is_convertible_v<const T&, std::string_view>) {
        return "text of length " + std::to_string(std::string_view(v).size());
    } else {
        return "something else";
    }
}

int main() {
    std::cout << describe(true) << '\n'
              << describe(42) << '\n'
              << describe(3.75) << '\n'
              << describe(std::string("hello")) << '\n'
              << describe("hi") << '\n'
              << describe(std::vector<int>{1, 2}) << '\n';
}
```
Output:
```text
bool true
integer 42 (even)
floating, rounds to 4
text of length 5
text of length 2
something else
```
`v % 2` would not compile for `std::string`, but inside the template the integer branch is discarded for that
type [S008]. The same trick does **not** work in an ordinary function:
```cpp
// Not a template: both branches are checked, so this fragment does NOT compile.
void f() {
    int x = 1;
    if constexpr (false) {
        x.size();   // error: int has no member size — checked even though discarded
    }
}
```

## Common misconceptions
- **"`constexpr` means compile time."** It permits compile-time evaluation; it is guaranteed only in a
  constant-evaluated context. Use `consteval` or a `constexpr` variable to force it [S008][S022].
- **"`if constexpr` skips checking, like `#if`."** Only inside a template is the discarded branch not instantiated;
  outside templates both branches must compile [S008].
- **"`(... + args)` works for zero arguments."** Only `&&`, `||` and `,` have an empty-pack value; other operators
  need a binary fold with an initial value [S008][S021].
- **"Left and right folds give the same result."** Only for associative operators; for `-` they differ [S021][S017].
- **"`std::vector v2{v1};` is a vector of vectors."** The copy-deduction candidate makes it a copy of `v1` [S008].
- **"`constinit` makes a variable constant."** It guarantees compile-time initialisation, not immutability [S008].

## Summary
- A parameter pack is expanded with `pattern...`; `sizeof...` counts it; expansions work in calls, initialisers,
  base lists and captures [S008].
- Folds come in four forms (unary/binary × left/right); empty packs only for `&&`, `||`, `,` [S008][S021].
- CTAD deduces from constructors, the copy candidate and your deduction guides; C++20 adds aggregates [S008].
- `constexpr` = may run at compile time; `consteval` = must; `constinit` = initialised at compile time but mutable
  [S008][S022].
- `if constexpr` discards branches only in templates; C++20 constexpr allows transient allocation, but tables are
  returned in `std::array`; test them with `static_assert` [S008][S023].

## Check questions

### L03-Q1
- subtopic: ST04
- type: short
- difficulty: 2
- question: Given `template <class... Ts> int lf(Ts... a) { return (... - a); }` and `template <class... Ts> int rf(Ts... a) { return (a - ...); }`, what does `std::cout << lf(10, 3, 2) << ' ' << rf(10, 3, 2);` print? Write the two numbers separated by a space.
- answer: `5 9`. The left fold `(... - a)` expands to `(10 - 3) - 2 = 5`; the right fold `(a - ...)` expands to `10 - (3 - 2) = 9`. Direction matters because `-` is not associative [S021][S017].
- accept: 5 9 | 5, 9 | 5,9
- hint: Write out the parentheses: on which side does the `...` sit?
- grading: 1 = both numbers correct; 0.5 = one number correct (typically treating both as left folds); 0 = otherwise.

### L03-Q2
- subtopic: ST04
- type: true-false
- difficulty: 1
- question: A unary fold over `+`, such as `return (... + args);`, compiles and returns 0 when the function is called with no arguments.
- answer: False
- grading: 1 = False (only `&&`, `||` and the comma operator have an empty-pack value; `+` needs a binary fold such as `(0 + ... + args)` [S008][S021]); 0 = True.

### L03-Q3
- subtopic: ST04
- type: exercise
- difficulty: 2
- language: cpp
- question: Implement the variadic function template `max_of(first, rest...)` that returns the largest of its arguments (all of the same type). Use a fold expression, not recursion. It must work with a single argument too. Do not change `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <string>

  // TODO: template <class T, class... Rest> T max_of(T first, Rest... rest)

  int main() {
      std::cout << max_of(3, 9, 4) << '\n';
      std::cout << max_of(7) << '\n';
      std::cout << max_of(std::string("pear"), std::string("apple"), std::string("fig")) << '\n';
  }
  ```
- expected:
  ```
  9
  7
  pear
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <string>

  template <class T, class... Rest>
  T max_of(T first, Rest... rest) {
      T m = first;
      ((m = (rest > m ? rest : m)), ...);   // comma fold: one comparison per remaining argument
      return m;
  }

  int main() {
      std::cout << max_of(3, 9, 4) << '\n';
      std::cout << max_of(7) << '\n';
      std::cout << max_of(std::string("pear"), std::string("apple"), std::string("fig")) << '\n';
  }
  ```
- answer: Keep a running maximum initialised with `first` and update it with a comma fold over `rest` — an empty comma fold is allowed, so `max_of(7)` works [S008]. An alternative is a binary fold over a helper, e.g. `((m = std::max(m, rest)), ...)`.
- grading: 1 = output matches and a fold expression is used; 0.5 = output matches but uses recursion or an initializer_list instead of a fold, or fails for a single argument; 0 = output differs or does not compile.

### L03-Q4
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: Given `consteval int sq(int n) { return n * n; }`, which line inside `main` fails to compile?
- options: A) `constexpr int a = sq(4);` B) `int b = sq(4);` C) `int n = 4; int c = sq(n);` D) `static_assert(sq(4) == 16);`
- answer: C
- grading: 1 = C (a consteval function is an immediate function: each call must be a constant expression, and the non-constexpr variable `n` is not one [S008][S022]; B is fine because `sq(4)` itself is constant even though `b` is an ordinary variable); 0 = any other option.

### L03-Q5
- subtopic: ST06
- type: short
- difficulty: 1
- question: Which C++20 keyword, applied to a variable with static storage duration, guarantees that it is initialised at compile time while still allowing the program to modify it later?
- answer: `constinit` [S008]
- accept: constinit
- grading: 1 = constinit; 0 = constexpr, consteval, const or anything else.

### L03-Q6
- subtopic: ST06
- type: exercise
- difficulty: 2
- language: cpp
- question: Write a `consteval` function `fib(int n)` (fib(0) = 0, fib(1) = 1) and a `consteval` function `make_fib_table()` returning a `std::array<int, 10>` of fib(0)…fib(9). Check `fib(10) == 55` with `static_assert`, store the table in a `constexpr` variable and print it at run time, separated by spaces.
- starter:
  ```cpp
  #include <array>
  #include <iostream>

  // TODO: consteval int fib(int n)
  // TODO: consteval std::array<int, 10> make_fib_table()

  int main() {
      // TODO: static_assert, constexpr table, print it
  }
  ```
- expected:
  ```
  0 1 1 2 3 5 8 13 21 34
  ```
- solution:
  ```cpp
  #include <array>
  #include <cstddef>
  #include <iostream>

  consteval int fib(int n) {
      int a = 0, b = 1;
      for (int i = 0; i < n; ++i) {
          int next = a + b;
          a = b;
          b = next;
      }
      return a;
  }

  consteval std::array<int, 10> make_fib_table() {
      std::array<int, 10> t{};
      for (std::size_t i = 0; i < t.size(); ++i) t[i] = fib(static_cast<int>(i));
      return t;
  }

  static_assert(fib(10) == 55);

  int main() {
      constexpr std::array<int, 10> table = make_fib_table();
      for (std::size_t i = 0; i < table.size(); ++i) {
          if (i > 0) std::cout << ' ';
          std::cout << table[i];
      }
      std::cout << '\n';
  }
  ```
- answer: `fib` and `make_fib_table` are immediate functions, so the whole table is computed by the compiler; calling `fib(i)` inside `make_fib_table` is allowed because that call is itself inside an immediate function, whereas calling `fib` with a run-time loop index in `main` would not compile [S008][S022]. The result lives in a `constexpr std::array` and `static_assert` acts as a compile-time unit test.
- grading: 1 = output matches, both functions `consteval`, `static_assert` present, table is a `constexpr` variable; 0.5 = output matches but uses `constexpr` functions only or computes the table at run time; 0 = output differs or does not compile.
