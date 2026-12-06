---
id: L06
title: "Type erasure and static polymorphism"
subtopics: [ST09, ST10]
minutes: 45
prerequisites: [L02, L03]
---
# Type erasure and static polymorphism

`cpp-for-c-programmers` showed you `virtual` functions, lambdas and the basics of `std::optional`/`std::variant`.
Virtual functions are only one way to treat different types uniformly. Today compares four others: the standard
type-erased wrappers (`std::function`, `std::any`), hand-written type erasure, CRTP, and `std::variant` with
`std::visit`. Each answers a different question: *which types are allowed, which operations are allowed, and who
pays at run time?*

## Objectives
By the end you can:
1. **Use** `std::function` and `std::any` correctly, including their failure modes (`bad_function_call`, `bad_any_cast`).
2. **Build** a value-semantic type-erased wrapper from a private concept interface, a model template and a `clone` for copies.
3. **Classify** a design problem as "open or closed set of types" and "open or closed set of operations", and pick virtual functions, `variant`, or type erasure accordingly.
4. **Apply** CRTP for static dispatch and mixins (instance counters, operators derived from `<`) and guard it against the wrong-derived-type bug.
5. **Write** `std::visit` calls with the `overloaded` helper and with a generic lambda plus `if constexpr`, including a two-variant visit.

## Theory

### `std::function`: one signature, any callable
`std::function<R(Args...)>` is a type-erased, **copyable** wrapper that can hold any callable with a compatible
signature: a free function, a lambda (capturing or not), or a function object [S011]. The price is hidden: every
call goes through an indirection, copying the wrapper copies the stored callable, and the wrapper **may allocate**
to store a large callable. Implementations are allowed to use a small internal buffer for small callables
(small-buffer optimisation), but the standard does not guarantee it [S011]. A default-constructed `std::function`
is empty; calling it throws `std::bad_function_call` [S011].

Because the wrapper must be copyable, it cannot hold a **move-only** callable, such as a lambda that owns a
`std::unique_ptr` or a `std::packaged_task` [S011]. This is exactly why a thread pool that returns futures needs
its own move-only task wrapper (L11) [S003]. C++23 adds `std::move_only_function` for this case (preview only in
this course) [S011].

Two practical pitfalls: a lambda that captures locals **by reference** and is stored in a `std::function` can
outlive those locals [S011]; and "`std::function` is free" is a misconception: it is a convenience with a run-time
cost [S011].

▶ Check: L06-Q2.

### `std::any`: an open box with no interface
`std::any` holds one value of **any copy-constructible type** [S011]. To get it out you need `std::any_cast<T>`
with the **exact** stored type: the value form throws `std::bad_any_cast` on a mismatch, the pointer form
(`std::any_cast<T>(&box)`) returns `nullptr` instead [S011]. There is no conversion: an `int` inside is not a
`double`, and `box = "hi"` stores a `const char*`, not a `std::string`.

`any` gives you an open set of types but **no common interface**: the code that reads the box must already know
what to ask for, and every access is a run-time check [S011]. Reaching for `any` as a general "object" type instead
of designing types is a listed misconception [S011]. Its legitimate uses are narrow: passing opaque user data
through a library layer that does not care what it is.

### Hand-written type erasure: the triad
When you want an **open set of types** but a **chosen interface** (say, "anything that can `print` itself"), write
your own wrapper. The common structure has three parts [S005][S011]:

1. a private abstract `Concept` with the operations you need (plus `clone` for copying);
2. a private `Model<T>` template that derives from `Concept`, stores a `T` by value and forwards each operation to it;
3. a public value-semantic wrapper holding `std::unique_ptr<Concept>`; its copy constructor calls `clone`, so copies
   are deep and the wrapper behaves like an `int`, not like a pointer.

The stored types need no common base class and need not know about the wrapper: they only need the operations.
`std::function` is this same idea with the interface fixed to "call with `Args...`" [S011]. S005 places this
technique between intrusive inheritance and the closed `std::variant` [S005].

How do the tools compare [S011]?

| Tool | Set of types | Set of operations | Typical cost |
|---|---|---|---|
| `virtual` + inheritance | open (new derived classes) | closed (the base's virtuals) | indirection, usually heap objects |
| `std::variant` + `visit` | closed (listed in the type) | open (write a new visitor any time) | in place, no allocation |
| `std::any` | open | none (cast to the exact type) | run-time check, may allocate |
| `std::function` / hand-written erasure | open | the chosen interface | indirection, may allocate |

▶ Check: L06-Q1, L06-Q3.

### CRTP: static polymorphism and mixins
In the **Curiously Recurring Template Pattern** a class derives from a base template instantiated with itself:
`class Version : public Comparable<Version>` [S014]. Inside the base, `static_cast<Derived&>(*this)` (or the
`const` form) reaches the derived class's members, so the call is resolved at **compile time**: no vtable, and the
compiler can inline it [S014]. Two main uses [S014]:

- **static dispatch**: a base algorithm calls `derived().step()`, with each derived class supplying `step`;
- **mixins**: reusable behaviour added to any class, such as an instance counter or `==`, `!=`, `>` derived from `<`.

CRTP does **not** give run-time polymorphism: `Comparable<Version>` and `Comparable<Date>` are unrelated types,
so you cannot put both in one container through the base [S014]. A classic bug is passing the wrong derived type
after copy-paste (`class Date : public Comparable<Version>`); the guard is to make the base's constructor private
and declare `friend Derived;`, so only the named derived class can construct it [S014]. Also, while the base is
being instantiated the derived class is still incomplete, so the base may use derived members only inside
function bodies, not in its own member declarations [S014].

C++23 "deducing `this`" (explicit object parameters) removes the template base in many CRTP uses; S005 presents it
as the cleaner successor [S005]. In this C++20 course CRTP is the answer and deducing `this` is a preview:

```text
// C++23 preview, not compiled
struct Widget { void print(this const auto& self) { self.name(); } };
```

A minimal static-dispatch program:

```cpp
#include <iostream>

template <class Derived>
class Report {
public:
    void print() const {
        std::cout << "[" << self().title() << "] " << self().body() << '\n';
    }
private:
    Report() = default;
    friend Derived;                       // only Derived may construct this base
    const Derived& self() const { return static_cast<const Derived&>(*this); }
};

class Daily : public Report<Daily> {
public:
    const char* title() const { return "daily"; }
    const char* body() const { return "3 builds, 0 failures"; }
};

int main() {
    Daily d;
    d.print();                            // resolved at compile time, no vtable
}
```

▶ Check: L06-Q4, L06-Q6.

### `std::variant` and `std::visit`: closed types, open operations
`std::variant<A, B, C>` is a type-safe tagged union over a **closed** list of types, stored in place with no
allocation [S011]. You query it with `holds_alternative<T>` and `get_if<T>` (pointer, `nullptr` on mismatch), or
dispatch with `std::visit`, which calls your callable with whichever alternative is active [S011]. If an
assignment or `emplace` throws half-way, the variant can end up holding nothing; `valueless_by_exception()` then
returns `true` [S011].

`std::visit` checks **at compile time** that your callable accepts every alternative, and all branches must return
the same type [S011]. Two common ways to write the visitor [S011]:

- the `overloaded` helper: `template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };`
  combines several lambdas into one overload set (C++20 aggregate CTAD deduces `Ts`; C++17 needed a deduction guide);
- one generic lambda `[](const auto& x) { ... }` with `if constexpr` on the deduced type.

Visiting two variants at once (`std::visit(f, a, b)`) calls `f` with both active alternatives: multiple dispatch,
handy for collision tables [S011]. A variant cannot contain itself directly; a recursive type (an expression tree)
needs indirection such as `std::unique_ptr` or a `std::vector` of nodes [S011]. Adding a **new alternative** forces
you to update every visitor (the compiler tells you where); adding a **new operation** is just a new visitor. That is
the mirror image of virtual functions [S011]. S005 uses `variant` to replace the GoF Visitor, while S006 keeps the
class-based Visitor; both are legitimate: `variant` for a closed set of types, class-based double dispatch for an
open hierarchy [S005][S006][S011].

▶ Check: L06-Q5.

## Worked examples

### Example 1: a list of `std::function`s and an empty call
Four very different callables behind one signature [S011].

```cpp
#include <functional>
#include <iostream>
#include <vector>

int twice(int x) { return 2 * x; }

struct AddN {                              // a function object (functor)
    int n;
    int operator()(int x) const { return x + n; }
};

int main() {
    int offset = 100;
    std::vector<std::function<int(int)>> ops;
    ops.push_back([](int x) { return x * x; });              // captureless lambda
    ops.push_back(twice);                                    // free function
    ops.push_back(AddN{7});                                  // functor
    ops.push_back([offset](int x) { return x + offset; });   // capturing lambda
    for (const auto& op : ops) std::cout << op(5) << ' ';
    std::cout << '\n';

    std::function<int(int)> empty;
    std::cout << std::boolalpha << "empty holds a target: " << static_cast<bool>(empty) << '\n';
    try {
        empty(1);
    } catch (const std::bad_function_call&) {
        std::cout << "caught bad_function_call\n";
    }
}
```

Output: `25 10 12 105`, then `empty holds a target: false` and `caught bad_function_call`. Note that `offset` is
captured **by value**; capturing it by reference would tie the stored callable to the lifetime of `main`'s local.

### Example 2: `std::any` and the exact-type rule
```cpp
#include <any>
#include <iostream>
#include <string>

int main() {
    std::any box = 42;
    std::cout << std::any_cast<int>(box) << '\n';

    box = std::string("hello");                     // not "hello": that would store const char*
    if (auto* s = std::any_cast<std::string>(&box)) std::cout << *s << '\n';
    if (std::any_cast<int>(&box) == nullptr) std::cout << "pointer form: not an int now\n";

    box = 7;
    try {
        double d = std::any_cast<double>(box);     // int stored, double requested
        std::cout << d << '\n';
    } catch (const std::bad_any_cast&) {
        std::cout << "bad_any_cast: an int is not a double\n";
    }
    box.reset();
    std::cout << std::boolalpha << "has_value: " << box.has_value() << '\n';
}
```

The reader of the box must know the type in advance [S011]; nothing here would stop a typo from compiling.

### Example 3: a hand-written `AnyPrintable`
Three unrelated types, no common base, one vector, value semantics [S005][S011].

```cpp
#include <concepts>
#include <iostream>
#include <memory>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

class AnyPrintable {
    struct Concept {                                   // 1. the chosen interface
        virtual ~Concept() = default;
        virtual void print(std::ostream& os) const = 0;
        virtual std::unique_ptr<Concept> clone() const = 0;
    };
    template <class T>
    struct Model final : Concept {                     // 2. one model per stored type
        T value;
        explicit Model(T v) : value(std::move(v)) {}
        void print(std::ostream& os) const override { value.print(os); }
        std::unique_ptr<Concept> clone() const override { return std::make_unique<Model>(*this); }
    };
    std::unique_ptr<Concept> self_;
public:                                                // 3. value-semantic wrapper
    template <class T>
        requires (!std::same_as<std::remove_cvref_t<T>, AnyPrintable>)
    AnyPrintable(T v) : self_(std::make_unique<Model<T>>(std::move(v))) {}
    AnyPrintable(const AnyPrintable& o) : self_(o.self_->clone()) {}
    AnyPrintable& operator=(const AnyPrintable& o) { self_ = o.self_->clone(); return *this; }
    AnyPrintable(AnyPrintable&&) noexcept = default;
    AnyPrintable& operator=(AnyPrintable&&) noexcept = default;
    void print(std::ostream& os) const { self_->print(os); }
};

struct Point { int x, y; void print(std::ostream& os) const { os << "Point(" << x << ", " << y << ")"; } };
struct Label { std::string text; void print(std::ostream& os) const { os << "Label \"" << text << '"'; } };
struct Count { int n; void print(std::ostream& os) const { os << n << " items"; } };

int main() {
    std::vector<AnyPrintable> items{Point{1, 2}, Label{"total"}, Count{3}};
    std::vector<AnyPrintable> copy = items;            // deep copy through clone()
    items.clear();                                     // the copies do not depend on the originals
    for (const auto& p : copy) { p.print(std::cout); std::cout << '\n'; }
}
```

The `requires` clause stops the converting constructor from competing with the copy constructor when you copy an
`AnyPrintable` (otherwise a non-const lvalue could be wrapped inside a second wrapper). The copy assignment
operator gives the strong guarantee: if `clone` throws, `self_` is untouched (L02).

### Example 4: CRTP mixins, `Counted<T>` and `Comparable<T>`
```cpp
#include <iostream>

template <class Derived>
class Counted {                              // mixin: live instance counter per Derived
public:
    static int live() { return count_; }
private:
    Counted() { ++count_; }
    Counted(const Counted&) { ++count_; }
    ~Counted() { --count_; }
    friend Derived;                          // guard: only Derived can construct this base
    inline static int count_ = 0;
};

template <class Derived>
struct Comparable {                          // mixin: ==, != and > from Derived's <
    friend bool operator==(const Derived& a, const Derived& b) { return !(a < b) && !(b < a); }
    friend bool operator!=(const Derived& a, const Derived& b) { return !(a == b); }
    friend bool operator>(const Derived& a, const Derived& b) { return b < a; }
};

struct Version : Counted<Version>, Comparable<Version> {
    int major, minor;
    Version(int ma, int mi) : major(ma), minor(mi) {}
    bool operator<(const Version& o) const { return major != o.major ? major < o.major : minor < o.minor; }
};

struct Session : Counted<Session> {};

int main() {
    Version a{1, 4}, b{2, 0};
    {
        Session s1, s2, s3;
        Version c = a;
        std::cout << "versions " << Counted<Version>::live() << ", sessions " << Counted<Session>::live() << '\n';
        std::cout << std::boolalpha << (c == a) << ' ' << (a != b) << ' ' << (b > a) << '\n';
    }
    std::cout << "versions " << Counted<Version>::live() << ", sessions " << Counted<Session>::live() << '\n';
}
```

Output: `versions 3, sessions 3`, `true true true`, `versions 2, sessions 0`. Each `Derived` gets its **own**
counter, because `Counted<Version>` and `Counted<Session>` are different classes [S014]. Writing
`struct Session : Counted<Version>` would not compile: `Counted<Version>`'s constructor is private to everyone
except `Version`.

### Example 5: shapes as a `variant`, two visitors, then a two-variant visit
```cpp
#include <iomanip>
#include <iostream>
#include <numbers>
#include <string>
#include <type_traits>
#include <variant>
#include <vector>

template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };

struct Circle { double r; };
struct Rect { double w, h; };
struct Triangle { double base, height; };
using Shape = std::variant<Circle, Rect, Triangle>;

int main() {
    std::vector<Shape> shapes{Circle{1.0}, Rect{2.0, 3.0}, Triangle{4.0, 5.0}};
    auto area = overloaded{                                      // one lambda per alternative
        [](const Circle& c) { return std::numbers::pi * c.r * c.r; },
        [](const Rect& r) { return r.w * r.h; },
        [](const Triangle& t) { return 0.5 * t.base * t.height; }};
    auto name = [](const auto& s) -> std::string {               // generic lambda + if constexpr
        using T = std::remove_cvref_t<decltype(s)>;
        if constexpr (std::is_same_v<T, Circle>) return "circle";
        else if constexpr (std::is_same_v<T, Rect>) return "rect";
        else return "triangle";
    };
    std::cout << std::fixed << std::setprecision(2);
    double total = 0.0;
    for (const auto& s : shapes) {
        double a = std::visit(area, s);
        total += a;
        std::cout << std::visit(name, s) << ' ' << a << '\n';
    }
    std::cout << "total " << total << '\n';
}
```

Output: `circle 3.14`, `rect 6.00`, `triangle 10.00`, `total 19.14`. Delete the `Triangle` lambda from `area` and
the program no longer compiles: `visit` cannot skip an alternative [S011].

Visiting **two** variants gives a dispatch table on both types [S011]:

```cpp
#include <iostream>
#include <variant>

template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };

struct Asteroid {};
struct Ship {};
using Body = std::variant<Asteroid, Ship>;

int main() {
    auto collide = overloaded{
        [](Asteroid, Asteroid) { return "rocks bounce"; },
        [](Asteroid, Ship) { return "ship damaged"; },
        [](Ship, Asteroid) { return "ship damaged"; },
        [](Ship, Ship) { return "ships dock"; }};
    Body bodies[] = {Asteroid{}, Ship{}};
    for (const Body& a : bodies)
        for (const Body& b : bodies)
            std::cout << std::visit(collide, a, b) << '\n';
}
```

Output, one per line: `rocks bounce`, `ship damaged`, `ship damaged`, `ships dock`.

## Common misconceptions
- **"`std::function` is free."** It adds an indirect call, copies its target when copied, and may allocate; small-buffer optimisation is allowed, not guaranteed [S011].
- **"`std::any` is a typed design."** It has no interface; every reader must know the exact stored type and checks it at run time [S011].
- **"`visit` can skip an alternative."** The visitor must accept every alternative or the program does not compile, and all branches must return the same type [S011].
- **"CRTP gives runtime polymorphism."** Each `Base<Derived>` is a separate type resolved at compile time; there is no common base to hold in a container [S014].
- **"A variant can contain itself."** A recursive structure needs indirection (`unique_ptr`, a vector of nodes) [S011].

## Summary
- `std::function` erases "callable with this signature"; copyable, may allocate, empty call throws `bad_function_call`, cannot hold move-only callables in C++20 [S011].
- `std::any` holds any copy-constructible value but offers no interface; `any_cast` needs the exact type [S011].
- Hand-written erasure = private `Concept` + `Model<T>` + value wrapper with `clone`: open set of types, chosen interface [S005][S011].
- CRTP: `static_cast<Derived&>(*this)` gives compile-time dispatch and mixins; guard with a private constructor and `friend Derived` [S014].
- `variant` + `visit`: closed set of types, open set of operations, compile-time exhaustiveness; virtual functions are the mirror image [S011].

## Check questions

### L06-Q1
- subtopic: ST09
- type: mcq
- difficulty: 1
- question: Which pairing of tool and "open/closed" classification is correct?
- options: A) `std::variant`: open set of types, closed set of operations B) virtual functions with inheritance: open set of types, closed set of operations C) `std::any`: closed set of types with a common interface D) `std::variant`: every alternative is allocated on the heap
- answer: B
- grading: 1 = B. Virtual functions let anyone add a derived class (open types) but the operations are fixed by the base's virtuals [S011]. A is the reverse of the truth (variant = closed types, open operations); C is wrong (any = open types, no interface); D is wrong (variant stores in place). 0 = any other option.

### L06-Q2
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: `std::function` never allocates memory, because the standard requires a small-buffer optimisation for every stored callable.
- answer: False
- grading: 1 = False: `std::function` may allocate; small-buffer optimisation is allowed but not guaranteed, so large callables are typically stored on the heap [S011]. 0.5 = False without the reason. 0 = True.

### L06-Q3
- subtopic: ST09
- type: exercise
- difficulty: 3
- language: cpp
- question: Implement the class `Callback` **without** `std::function`, using hand-written type erasure (a private interface, a model template and a value-semantic wrapper). A `Callback` must accept any callable taking `int` and returning `int`, be callable with `cb(x)`, and be **copyable** with independent copies. Keep `main` unchanged; the program must print the three lines shown.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <vector>

  class Callback {
      // TODO: Concept, Model<F>, a std::unique_ptr<Concept>,
      //       a constructor from any callable, copy and move, operator()
  };

  struct Scale {
      int factor;
      int operator()(int x) const { return x * factor; }
  };

  int main() {
      int base = 5;
      std::vector<Callback> cbs;
      cbs.emplace_back(Scale{3});
      cbs.emplace_back([base](int x) { return x + base; });
      for (const auto& cb : cbs) std::cout << cb(10) << '\n';
      Callback first = cbs[0];      // a copy that must outlive the vector's contents
      cbs.clear();
      std::cout << "copy: " << first(10) << '\n';
  }
  ```
- expected:
  ```
  30
  15
  copy: 30
  ```
- solution:
  ```cpp
  #include <concepts>
  #include <iostream>
  #include <memory>
  #include <type_traits>
  #include <utility>
  #include <vector>

  class Callback {
      struct Concept {
          virtual ~Concept() = default;
          virtual int call(int x) const = 0;
          virtual std::unique_ptr<Concept> clone() const = 0;
      };
      template <class F>
      struct Model final : Concept {
          F f;
          explicit Model(F fn) : f(std::move(fn)) {}
          int call(int x) const override { return f(x); }
          std::unique_ptr<Concept> clone() const override { return std::make_unique<Model>(*this); }
      };
      std::unique_ptr<Concept> self_;
  public:
      template <class F>
          requires (!std::same_as<std::remove_cvref_t<F>, Callback>) && std::invocable<const F&, int>
      Callback(F f) : self_(std::make_unique<Model<F>>(std::move(f))) {}
      Callback(const Callback& o) : self_(o.self_->clone()) {}
      Callback& operator=(const Callback& o) { self_ = o.self_->clone(); return *this; }
      Callback(Callback&&) noexcept = default;
      Callback& operator=(Callback&&) noexcept = default;
      int operator()(int x) const { return self_->call(x); }
  };

  struct Scale {
      int factor;
      int operator()(int x) const { return x * factor; }
  };

  int main() {
      int base = 5;
      std::vector<Callback> cbs;
      cbs.emplace_back(Scale{3});
      cbs.emplace_back([base](int x) { return x + base; });
      for (const auto& cb : cbs) std::cout << cb(10) << '\n';
      Callback first = cbs[0];      // a copy that must outlive the vector's contents
      cbs.clear();
      std::cout << "copy: " << first(10) << '\n';
  }
  ```
- answer: A private abstract `Concept` with `call(int) const` and `clone() const`; a `Model<F>` template storing the callable by value and forwarding `call` to it; a wrapper holding `std::unique_ptr<Concept>` whose copy constructor/assignment use `clone()` (deep copy) and whose moves are defaulted `noexcept`. The converting constructor should be constrained so it does not hijack copying of a `Callback` [S005][S011].
- grading: 1 = triad present, no `std::function`/`std::any`, copies are deep via clone, output matches, compiles without warnings. 0.5 = output matches but copies share state (e.g. `shared_ptr` to a mutable model) or there is no copy support beyond what `main` needs by luck, or `std::function` used internally. 0 = does not compile or wrong output.

### L06-Q4
- subtopic: ST10
- type: short
- difficulty: 1
- question: In the Curiously Recurring Template Pattern, which C++ cast does the base class template `Base<Derived>` apply to `*this` to call a member of the derived class?
- answer: `static_cast` (to `Derived&` or `const Derived&`); it is checked at compile time and needs no run-time type information [S014].
- accept: static_cast | static_cast<Derived&> | static_cast<const Derived&> | static_cast<Derived&>(*this) | static_cast<const Derived&>(*this)
- hint: The conversion is known to be valid at compile time, so the run-time-checked cast is not needed.
- grading: 1 = static_cast. 0.5 = "a downcast" without naming the cast. 0 = dynamic_cast or reinterpret_cast.

### L06-Q5
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: Add a `Square` alternative (one `double side`) to `Shape`, add its branch to the `area` visitor, and add `Square{3.0}` as the third element of `shapes`, so the program prints the four lines shown. Do not use `std::get` or `index()`: dispatch only through `std::visit`.
- starter:
  ```cpp
  #include <iomanip>
  #include <iostream>
  #include <numbers>
  #include <variant>
  #include <vector>

  template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };

  struct Circle { double r; };
  struct Rect { double w, h; };
  using Shape = std::variant<Circle, Rect>;   // TODO: add Square

  int main() {
      std::vector<Shape> shapes{Circle{2.0}, Rect{2.0, 5.0}};   // TODO: add Square{3.0}
      auto area = overloaded{
          [](const Circle& c) { return std::numbers::pi * c.r * c.r; },
          [](const Rect& r) { return r.w * r.h; }};             // TODO: Square branch
      std::cout << std::fixed << std::setprecision(2);
      double total = 0.0;
      for (const auto& s : shapes) {
          double a = std::visit(area, s);
          total += a;
          std::cout << a << '\n';
      }
      std::cout << "total " << total << '\n';
  }
  ```
- expected:
  ```
  12.57
  10.00
  9.00
  total 31.57
  ```
- solution:
  ```cpp
  #include <iomanip>
  #include <iostream>
  #include <numbers>
  #include <variant>
  #include <vector>

  template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };

  struct Circle { double r; };
  struct Rect { double w, h; };
  struct Square { double side; };
  using Shape = std::variant<Circle, Rect, Square>;

  int main() {
      std::vector<Shape> shapes{Circle{2.0}, Rect{2.0, 5.0}, Square{3.0}};
      auto area = overloaded{
          [](const Circle& c) { return std::numbers::pi * c.r * c.r; },
          [](const Rect& r) { return r.w * r.h; },
          [](const Square& s) { return s.side * s.side; }};
      std::cout << std::fixed << std::setprecision(2);
      double total = 0.0;
      for (const auto& s : shapes) {
          double a = std::visit(area, s);
          total += a;
          std::cout << a << '\n';
      }
      std::cout << "total " << total << '\n';
  }
  ```
- answer: Declare `struct Square { double side; };`, add it to the variant's type list, add `[](const Square& s) { return s.side * s.side; }` to the overload set and `Square{3.0}` to the vector. If the variant gains `Square` but the visitor does not, `std::visit` fails to compile, which is the exhaustiveness check at work [S011].
- grading: 1 = all three edits, dispatch only via visit, all lambdas return `double`, output matches. 0.5 = output matches but `Square` modelled as a `Rect` with equal sides (misses the point of the exercise), or a lambda returns a different type that happens to convert. 0 = does not compile or wrong output.

### L06-Q6
- subtopic: ST10
- type: explain
- difficulty: 2
- question: A colleague proposes replacing a small virtual hierarchy (`Base` with a virtual `step()`) by CRTP "for speed". Explain two benefits and two costs of CRTP compared with virtual functions, and name one situation where you would keep `virtual`.
- answer: Benefits: calls are resolved at compile time, so no vtable lookup and the compiler can inline; no virtual destructor/vptr needed; mixins can add behaviour (counters, operators) to unrelated classes [S014]. Costs: no run-time polymorphism, because `Base<A>` and `Base<B>` are unrelated types, so you cannot store mixed objects in one container or choose the type at run time; more template code in headers and longer compile times / code bloat; the wrong-derived-type bug unless guarded with a private constructor + `friend Derived` [S014]. Keep `virtual` when the concrete type is chosen at run time (plugins, objects read from a file, heterogeneous containers) or when the set of types must stay open across separately compiled modules [S011][S014].
- grading: 1 = at least two correct benefits, two correct costs (must include "no run-time polymorphism / no common container"), and a sensible keep-virtual case. 0.5 = only one side argued well, or the run-time-polymorphism limitation is missing. 0 = claims CRTP gives run-time polymorphism or is always better.
