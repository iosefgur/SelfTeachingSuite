---
id: L04
title: "From SFINAE to concepts; type traits; ranges and views"
subtopics: [ST05, ST07]
minutes: 45
prerequisites: [L03]
---
# From SFINAE to concepts; type traits; ranges and views

> Toolchain: C++20 (Study App Run: MSVC `/std:c++20 /W4 /EHsc /permissive-`; GCC/Clang `-std=c++20` work too) · sources [S008, S009, S010, S013, S017, S018]

The previous course introduced `std::integral auto` and a first `requires`; L03 added `if constexpr`. Today you see
**why** concepts were needed (the SFINAE machinery they replace, which you will still meet in older code), how to
write your own requirements and how overloads are ordered by them. The second half is C++20 **ranges**: whole-range
algorithms with projections, and lazy **views** composed into pipelines — plus the lifetime and laziness rules that
make them safe or surprising. Coming from C: think of a view as a smart, typed "iterator pair plus a recipe",
never as an array.

## Objectives
By the end you can:
1. **Explain** SFINAE and the immediate context, and **recognise** `enable_if` code in legacy libraries.
2. **Write** concepts with requires-expressions (simple, type, compound requirements) and constrained overloads, and **predict** which overload subsumption selects.
3. **Use** type-trait queries and transformations (`is_same_v`, `remove_cvref_t`, `decay_t`, `conditional_t`).
4. **Compose** view pipelines and ranges algorithms with projections, and **predict** their output and how often lambdas run.
5. **Diagnose** dangling results, stale views and const-iteration errors.

## Theory

### 1. SFINAE: how templates were constrained before C++20 (≈ 5 min)
When the compiler considers a function template for a call, it substitutes the deduced types into the
declaration. If that substitution produces an invalid type or expression **in the immediate context** (the
function's signature: parameter types, return type, template parameters), the candidate is silently removed from
the overload set — "substitution failure is not an error" [S008]. Errors outside the immediate context — inside the
function body, or inside some other template that gets instantiated as a side effect — are **hard errors** [S008].

`std::enable_if_t<cond, R>` turns a boolean into SFINAE: it is `R` if `cond` holds and invalid otherwise [S008].
A classic pitfall: two overloads that differ **only** in a default template argument,
`template <class T, class = std::enable_if_t<A<T>>> void f(T);` and the same with `!A<T>`, are *redeclarations*
of one template, so the program does not compile [S008]. The working form puts the condition in a non-type
template parameter or the return type (worked example 1). This code is hard to read and gives poor error messages,
so the Core Guidelines say: use concepts, and fall back to `enable_if` only where concepts are unavailable (T.48)
[S013]. You will still find SFINAE in pre-C++20 libraries and books [S008].

▶ Check: answer **L04-Q1** below.

### 2. Concepts, requires-clauses and subsumption (≈ 5 min)
A **concept** is a named compile-time predicate on template arguments: `template <class T> concept Name = expr;`
[S008]. You apply it in three equivalent ways: `template <Name T>`, a **requires-clause**
`template <class T> requires Name<T>`, or the abbreviated `void f(Name auto x)` [S008]. When a constraint fails,
the compiler reports *which* atomic constraint was not satisfied, instead of an error deep inside the body [S008].

If several constrained overloads match, **subsumption** orders them: the overload whose constraints imply the
other's is *more constrained* and wins [S008]. Example: `std::signed_integral` is defined as `std::integral` plus
a signedness check, so `f(std::signed_integral auto)` beats `f(std::integral auto)` for `-1`, while `1u` only
matches the `integral` overload (worked example 3). An unconstrained overload loses to a constrained one that also
matches.

▶ Check: answer **L04-Q2** below.

### 3. Requires-expressions, type traits and the guidelines (≈ 5 min)
A **requires-expression** checks that code would compile, without running it [S008]:
```cpp
template <class T>
concept Container = requires(T c, const T& cc) {
    c.clear();                                        // simple requirement: expression is valid
    typename T::value_type;                           // type requirement: nested type exists
    { cc.size() } -> std::convertible_to<std::size_t>; // compound: valid AND result satisfies a concept
};
```
Concepts check **syntax only**; the semantics are a promise you document. T.20 asks for concepts with meaningful
semantics (not "has a `+`" but "is a number-like type"), and T.10 says to constrain every template argument [S013].

**Type traits** in `<type_traits>` are the building blocks [S008]: *queries* answer yes/no (`std::is_same_v<A, B>`,
`std::is_integral_v<T>`, `std::is_constructible_v<T, Args...>`), *transformations* compute a type
(`std::remove_cvref_t<const int&>` is `int`; `std::decay_t<int[3]>` is `int*`; `std::conditional_t<c, A, B>`
picks one of two types). The `_v` and `_t` helpers spare you `::value` and `typename ...::type` [S008]. Many traits
appear inside concept definitions, as in `requires std::is_arithmetic_v<T>`.

▶ Check: answer **L04-Q3** below.

### 4. Ranges, views and pipelines (≈ 5 min)
A **range** is anything with `begin` and `end` [S009]; a range may also be "begin + count" or "begin + predicate",
which allows infinite and generated sequences [S017]. The `std::ranges::` algorithms take the whole range
(`std::ranges::sort(v)`), which removes mismatched-iterator bugs, and accept a **projection** — a function applied
to each element before comparing — e.g. `std::ranges::sort(people, {}, &Person::age)` [S009][S017].

A **view** is a lightweight range that is cheap to copy and move, **does not own** its elements and is evaluated
**lazily**: nothing is computed until you iterate [S009][S017]. Range adaptors (`views::filter`, `transform`,
`take`, `drop`, `take_while`, `reverse`, `keys`, `values`, `join`, `split`) turn a range into a view, and range
factories such as `views::iota(a, b)` generate elements; `iota(a)` with one argument is infinite, so pair it with
`take` [S009][S017]. The pipe `r | views::filter(p) | views::take(3)` reads left to right and needs no temporary
containers [S009][S017]. "Lazy" is not "free": long pipelines inflate compile times and error messages, and
Stroustrup advises measuring against a plain loop [S009][S017].

▶ Check: answer **L04-Q4** below.

### 5. Laziness, lifetime and const-iteration (≈ 5 min)
- **Re-evaluation.** A view stores no results; iterating twice runs the lambdas twice [S009] (worked example 6).
- **Cached `begin()`.** `filter_view` remembers its first matching position after the first `begin()` call so that
  later calls are cheap; therefore `begin()` modifies the view, and a filter view is **not const-iterable** in
  general [S009][S018]. A function `void show(const R& r)` rejects it; take the range as a forwarding reference
  `R&&` instead (or by value) [S018]. Copying a view copies its cache [S018].
- **Don't modify the source.** Changing the underlying container while a view over it exists (especially after
  the cached `begin()`) leaves the view stale [S009][S018]. Views are also not meant to be iterated from several
  threads at once [S009].
- **Dangling.** A ranges algorithm called on a **temporary** container would return an iterator into a destroyed
  object; instead it returns the empty type `std::ranges::dangling`, which cannot be dereferenced, so the bug
  becomes a compile error [S009] (worked example 7).
- **Materialising.** C++20 has no one-call "view → vector": loop and `push_back`, or use the iterator-pair
  constructor (via `views::common` when the view's end is a different type) [S009]. `std::ranges::to<std::vector>()`
  is C++23 [S009] — preview only, not used in this course's code. The generator ↔ ranges bridge (`std::generator` is
  a view) is also C++23 and is mentioned in L05 [S010].

▶ Check: answer **L04-Q5** and **L04-Q6** below.

## Worked examples

### Example 1 — one function three ways: `enable_if`, concepts, `if constexpr`
```cpp
#include <iomanip>
#include <iostream>
#include <string>
#include <type_traits>

// (a) SFINAE: the condition sits in a non-type template parameter (not a default type argument)
template <class T, std::enable_if_t<std::is_arithmetic_v<T>, int> = 0>
T twice_a(T x) { return x * 2; }
template <class T, std::enable_if_t<!std::is_arithmetic_v<T>, int> = 0>
T twice_a(T x) { return x + x; }

// (b) C++20: constrained overload beats the unconstrained one
template <class T> requires std::is_arithmetic_v<T>
T twice_b(T x) { return x * 2; }
template <class T>
T twice_b(T x) { return x + x; }

// (c) one template with a compile-time branch
template <class T>
T twice_c(T x) {
    if constexpr (std::is_arithmetic_v<T>) return x * 2;
    else return x + x;
}

int main() {
    const std::string s = "ab";
    std::cout << std::fixed << std::setprecision(2);
    std::cout << twice_a(21) << ' ' << twice_a(1.25) << ' ' << twice_a(s) << '\n';
    std::cout << twice_b(21) << ' ' << twice_b(1.25) << ' ' << twice_b(s) << '\n';
    std::cout << twice_c(21) << ' ' << twice_c(1.25) << ' ' << twice_c(s) << '\n';
}
```
Output (three identical lines):
```text
42 2.50 abab
42 2.50 abab
42 2.50 abab
```
Version (a) is what pre-C++20 libraries look like; (b) and (c) are what T.48 asks for today [S008][S013].

### Example 2 — a concept with a compound requirement
```cpp
#include <concepts>
#include <iomanip>
#include <iostream>

template <class T>
concept HasArea = requires(const T& s) {
    { s.area() } -> std::convertible_to<double>;
};

struct Square { double side; double area() const { return side * side; } };
struct Rect   { double w, h;  double area() const { return w * h; } };
struct Label  { const char* text; };

template <HasArea... Shapes>
double total_area(const Shapes&... shapes) {
    return (0.0 + ... + shapes.area());
}

int main() {
    static_assert(HasArea<Square> && HasArea<Rect>);
    static_assert(!HasArea<Label> && !HasArea<int>);
    std::cout << std::fixed << std::setprecision(2)
              << total_area(Square{2.0}, Rect{1.5, 2.0}) << '\n';
    // total_area(Square{1.0}, Label{"x"});   // error: constraint HasArea<Label> not satisfied
}
```
Output:
```text
7.00
```
Uncommenting the last line gives an error whose shape is roughly (wording differs per compiler):
```text
error: no matching function for call to 'total_area'
note: candidate template ignored: constraints not satisfied [with Shapes = <Square, Label>]
note: because 'Label' does not satisfy 'HasArea'
note: because 's.area()' would be invalid: no member named 'area' in 'Label'
```
The error points at the failed requirement, not at a line inside the body [S008].

### Example 3 — subsumption picks the more constrained overload
```cpp
#include <concepts>
#include <iostream>

void f(std::integral auto)        { std::cout << "integral\n"; }
void f(std::signed_integral auto) { std::cout << "signed_integral\n"; }

int main() {
    f(-1);   // both match; signed_integral subsumes integral
    f(1u);   // only the integral overload matches
    f(7L);   // long is signed
}
```
Output:
```text
signed_integral
integral
signed_integral
```

### Example 4 — a lazy pipeline, printed and materialised
```cpp
#include <iostream>
#include <ranges>
#include <vector>

template <std::ranges::input_range R>   // R&&, not const R&: filter views are not const-iterable
void show(R&& r) {
    for (auto&& x : r) std::cout << x << ' ';
    std::cout << '\n';
}

int main() {
    namespace views = std::views;
    auto pipeline = views::iota(1, 30)
                  | views::filter([](int x) { return x % 3 == 0; })
                  | views::transform([](int x) { return x * x; })
                  | views::take(4);
    show(pipeline);

    auto common = pipeline | views::common;                  // same type for begin and end
    std::vector<int> squares(common.begin(), common.end());  // C++20 way to materialise
    std::cout << "stored " << squares.size() << ", last " << squares.back() << '\n';
}
```
Output:
```text
9 36 81 144
stored 4, last 144
```
Nothing is computed when `pipeline` is built; each element is produced when the loop asks for it [S009][S017].

### Example 5 — projections instead of comparator lambdas
```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Person {
    std::string name;
    int age;
};

int main() {
    std::vector<Person> people{{"Mira", 41}, {"Ari", 29}, {"Zoe", 35}, {"Ben", 52}};
    std::ranges::sort(people, {}, &Person::age);                 // default less, compare by age
    for (const auto& p : people) std::cout << p.name << ':' << p.age << ' ';
    std::cout << '\n';
    const auto& last = std::ranges::max(people, {}, &Person::name);   // max by name
    std::cout << "alphabetically last: " << last.name << '\n';
}
```
Output:
```text
Ari:29 Zoe:35 Mira:41 Ben:52
alphabetically last: Zoe
```
The `{}` means "default comparison" (`std::ranges::less`); the projection is applied to both operands [S009].

### Example 6 — laziness probe: a view runs its lambda on every traversal
```cpp
#include <iostream>
#include <ranges>

int main() {
    int calls = 0;
    auto squares = std::views::iota(0, 5)
                 | std::views::transform([&calls](int x) { ++calls; return x * x; });
    int total = 0;
    for (int s : squares) total += s;   // first traversal: 5 calls
    for (int s : squares) total += s;   // second traversal: 5 more calls
    std::cout << "total=" << total << " calls=" << calls << '\n';
}
```
Output:
```text
total=60 calls=10
```
A view keeps no results; if a lambda is expensive and you need the values twice, materialise them once [S009].
(Only `transform` is used here so the count is fixed; a `filter` would add its own predicate calls.)

### Example 7 — `std::ranges::dangling` turns a use-after-free into a compile error
```cpp
#include <algorithm>
#include <iostream>
#include <iterator>
#include <type_traits>
#include <vector>

std::vector<int> make_vec() { return {1, 2, 3, 4}; }

int main() {
    // auto it = std::ranges::find(make_vec(), 3);  // compiles, but it is std::ranges::dangling ...
    // std::cout << *it;                            // ... so this line is a compile error
    static_assert(std::is_same_v<decltype(std::ranges::find(make_vec(), 3)),
                                 std::ranges::dangling>);

    const auto v = make_vec();                      // name the container: it outlives the iterator
    auto it = std::ranges::find(v, 3);
    std::cout << "found " << *it << " at index " << std::distance(v.begin(), it) << '\n';
}
```
Output:
```text
found 3 at index 2
```
The temporary vector dies at the end of the full expression; returning `dangling` instead of a real iterator makes
the mistake impossible to use [S009].

## Common misconceptions
- **"SFINAE catches any error in the template."** Only failures in the immediate context (the signature) remove
  a candidate; errors in the body are hard errors [S008].
- **"Concepts check semantics."** They check that expressions compile; meaning is your documented promise
  (T.20) [S008][S013].
- **"A view is a container."** It owns nothing and stores no results [S009][S017].
- **"Views are always free."** Lambdas re-run on every traversal, and big pipelines cost compile time; measure
  [S009][S017].
- **"I can iterate a `const` filter view / pass it as `const R&`."** `filter_view::begin()` caches and is
  non-const; take `R&&` [S009][S018].
- **"`std::ranges::to` is how C++20 collects a view."** That is C++23; in C++20 loop or use the iterator-pair
  constructor [S009].

## Summary
- SFINAE removes candidates only for failures in the immediate context; `enable_if` is legacy, T.48 [S008][S013].
- Concepts + requires-expressions state requirements at the interface; subsumption picks the more constrained
  overload [S008].
- Traits: `_v` queries and `_t` transformations such as `remove_cvref_t`, `decay_t`, `conditional_t` [S008].
- Ranges algorithms take whole ranges and projections; views are non-owning, cheap and lazy [S009][S017].
- Watch lifetimes: `dangling` for temporaries, no edits under a live view, filter views need `R&&` [S009][S018].

## Check questions

### L04-Q1
- subtopic: ST05
- type: mcq
- difficulty: 3
- question: A function template is being considered for a call. Which of these failures merely removes it from the overload set (SFINAE) instead of causing a compile error?
- options: A) The return type `typename T::value_type` names a member type that `T` does not have. B) The function body calls `t.size()`, which `T` does not have. C) A `static_assert(std::is_integral_v<T>)` in the function body fails. D) Substitution instantiates the class template `Wrapper<T>`, and a member declaration inside `Wrapper<T>` is invalid for this `T`.
- answer: A
- grading: 1 = A (the return type is part of the immediate context of substitution [S008]); 0 = B or C (body errors are hard errors after the overload is chosen) or D (an error inside another template instantiated as a side effect is outside the immediate context, a hard error [S008]).

### L04-Q2
- subtopic: ST05
- type: true-false
- difficulty: 1
- question: If two constrained overloads both match a call and the constraints of one subsume (imply) the constraints of the other, the more constrained overload is chosen.
- answer: True
- grading: 1 = True (subsumption orders constrained overloads [S008]; e.g. `std::signed_integral` beats `std::integral` for `-1`); 0 = False.

### L04-Q3
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: Write a concept `Printable<T>` that holds when `os << t` is valid for a `std::ostream& os` and a `const T& t` and returns `std::ostream&`. Then write `print_all(xs...)`, constrained so that every argument is `Printable`, which prints all arguments separated by single spaces followed by a newline. Make `Point` printable by adding an `operator<<` that prints `(x,y)`. Do not change `main`.
- starter:
  ```cpp
  #include <concepts>
  #include <iostream>

  struct Point { int x, y; };
  struct Opaque {};

  // TODO: operator<< for Point, concept Printable, print_all

  int main() {
      print_all(1, "two", Point{3, 4});
      std::cout << std::boolalpha << "Printable<Opaque>: " << Printable<Opaque> << '\n';
  }
  ```
- expected:
  ```
  1 two (3,4)
  Printable<Opaque>: false
  ```
- solution:
  ```cpp
  #include <concepts>
  #include <iostream>

  struct Point { int x, y; };
  struct Opaque {};

  std::ostream& operator<<(std::ostream& os, const Point& p) {
      return os << '(' << p.x << ',' << p.y << ')';
  }

  template <class T>
  concept Printable = requires(std::ostream& os, const T& t) {
      { os << t } -> std::same_as<std::ostream&>;
  };

  template <Printable... Ts>
  void print_all(const Ts&... xs) {
      const char* sep = "";
      ((std::cout << sep << xs, sep = " "), ...);
      std::cout << '\n';
  }

  int main() {
      print_all(1, "two", Point{3, 4});
      std::cout << std::boolalpha << "Printable<Opaque>: " << Printable<Opaque> << '\n';
  }
  ```
- answer: A requires-expression with a compound requirement `{ os << t } -> std::same_as<std::ostream&>` (or `std::convertible_to<std::ostream&>`) defines the concept [S008]; `template <Printable... Ts>` constrains every element of the pack, so `print_all(Opaque{})` would be rejected at the call with a "constraints not satisfied" error. The `operator<<` must be declared before the concept is checked for `Point`.
- grading: 1 = output matches, concept uses a requires-expression on `os << t`, every pack element constrained; 0.5 = output matches but the constraint is missing or only checks the first argument; 0 = output differs or does not compile.

### L04-Q4
- subtopic: ST07
- type: short
- difficulty: 1
- question: What does this loop print? `for (int x : std::views::iota(1, 20) | std::views::filter([](int n) { return n % 2 == 1; }) | std::views::transform([](int n) { return n * n; }) | std::views::take(3)) std::cout << x << ' ';` Write the numbers separated by spaces.
- answer: `1 9 25` — odd numbers 1, 3, 5 are squared, and `take(3)` stops after three elements [S009][S017].
- accept: 1 9 25 | 1, 9, 25 | 1,9,25
- grading: 1 = exactly 1 9 25; 0 = anything else (e.g. `1 3 5` forgetting transform, or squaring before filtering).

### L04-Q5
- subtopic: ST07
- type: explain
- difficulty: 2
- question: `auto it = std::ranges::find(load_scores(), 100);` (where `load_scores()` returns a `std::vector<int>` by value) compiles, but `std::cout << *it;` on the next line does not. Explain what type `it` has, why the library returns it, and how to fix the code.
- answer: `load_scores()` is a temporary that is destroyed at the end of the full expression, so any iterator into it would dangle. Because the argument is an rvalue of a non-borrowed range, `std::ranges::find` returns `std::ranges::dangling` instead of an iterator — an empty type with no `operator*`, which turns a use-after-free into a compile error [S009]. Fix: store the vector in a named variable (`auto scores = load_scores(); auto it = std::ranges::find(scores, 100);`) and check `it != scores.end()` before dereferencing.
- grading: 1 = names `std::ranges::dangling`, explains the temporary's lifetime and gives the named-variable fix; 0.5 = explains the lifetime problem and fix but not the `dangling` type (or vice versa); 0 = claims the code is fine or blames something else (e.g. the comparison).

### L04-Q6
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: Sort `staff` by salary, highest first, using `std::ranges::sort` with a **projection** (no comparator lambda), then print the names of the top three earners, one per line, by iterating over `staff | std::views::take(3)`.
- starter:
  ```cpp
  #include <algorithm>
  #include <functional>
  #include <iostream>
  #include <ranges>
  #include <string>
  #include <vector>

  struct Employee {
      std::string name;
      int salary;
  };

  int main() {
      std::vector<Employee> staff{
          {"Dana", 52000}, {"Eli", 71000}, {"Noa", 64000}, {"Omer", 48000}, {"Tal", 69000}};
      // TODO: sort by salary (descending) with a projection, print top 3 names
  }
  ```
- expected:
  ```
  Eli
  Tal
  Noa
  ```
- solution:
  ```cpp
  #include <algorithm>
  #include <functional>
  #include <iostream>
  #include <ranges>
  #include <string>
  #include <vector>

  struct Employee {
      std::string name;
      int salary;
  };

  int main() {
      std::vector<Employee> staff{
          {"Dana", 52000}, {"Eli", 71000}, {"Noa", 64000}, {"Omer", 48000}, {"Tal", 69000}};
      std::ranges::sort(staff, std::ranges::greater{}, &Employee::salary);
      for (const auto& e : staff | std::views::take(3)) std::cout << e.name << '\n';
  }
  ```
- answer: `std::ranges::sort(staff, std::ranges::greater{}, &Employee::salary);` — the comparator is `greater`, the projection `&Employee::salary` is applied to both operands [S009]. `staff | std::views::take(3)` is a non-owning view of the first three elements, so nothing is copied [S009][S017].
- grading: 1 = output matches, projection used, `views::take` used; 0.5 = output matches but with a comparator lambda instead of a projection, or a manual index loop instead of `take`; 0 = output differs or does not compile.
