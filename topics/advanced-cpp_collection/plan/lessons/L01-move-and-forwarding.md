---
id: L01
title: "Value categories, move semantics and perfect forwarding"
subtopics: [ST01, ST02]
minutes: 45
prerequisites: []
---
# Value categories, move semantics and perfect forwarding

> Toolchain: C++20 (Study App Run: MSVC `/std:c++20 /W4 /EHsc /permissive-`; GCC/Clang `-std=c++20` work too) · sources [S005, S007, S013]

The previous course (`cpp-for-c-programmers`) showed *how* to write a move constructor and why `std::unique_ptr`
can be moved but not copied. Today is about the *rules underneath*: which expressions can be moved from, what
`std::move` really does, and how a template can pass arguments on without turning moves into copies.
Coming from C: C has only "lvalue or not"; C++ adds a second axis ("may I steal from it?"), and that axis drives
overload resolution.

## Objectives
By the end you can:
1. **Classify** any expression as lvalue, xvalue or prvalue and predict which overload (`T&`, `const T&`, `T&&`) it selects.
2. **Explain** why `std::move` moves nothing, why a moved-from object may only be assigned or destroyed, and why moves should be `noexcept`.
3. **Identify** forwarding references and apply the reference-collapsing rule.
4. **Apply** `std::forward` in a wrapper so lvalues are copied and rvalues are moved, and **diagnose** `std::move`-on-forwarding-reference bugs and greedy forwarding constructors.

## Theory

### 1. Two properties of every expression (≈ 5 min)
Every expression has a **type** (`int`, `std::string`, …) *and* a **value category**; the two are independent [S007].
There are three basic categories [S007]:

| Category | Meaning | Examples (with `int x; std::string s;`) |
|---|---|---|
| **lvalue** | has identity, not expiring | `x`, `s`, `*p`, `s[0]`, a call to a function returning `int&` |
| **xvalue** ("expiring") | has identity, but its resources may be reused | `std::move(s)`, a call to a function returning `std::string&&` |
| **prvalue** ("pure") | computes a value / initialises an object | `42`, `x + 1`, `std::string("hi")`, a call returning `std::string` by value |

Two groupings sit on top [S007]: **glvalue** = lvalue or xvalue (expressions that name an object), and
**rvalue** = prvalue or xvalue (things an rvalue reference `T&&` may bind to). Overload resolution uses the
category: an lvalue picks `f(int&)`, a const lvalue picks `f(const int&)`, and any rvalue prefers `f(int&&)` —
`const int&` would also accept it, but `int&&` is the better match [S007]. Worked example 1 shows all cases.

▶ Check: answer **L01-Q1** below.

### 2. Names are lvalues; `std::move` is only a cast (≈ 5 min)
The most surprising rule: **a variable declared as an rvalue reference is itself an lvalue when you use its name**
[S007]. Inside `void sink(Widget&& w)`, the expression `w` has a name and identity, so it is an lvalue; passing it on
as `other(w)` selects the copy overload. That is why `std::move` exists [S007].

`std::move(x)` is an **unconditional cast to an xvalue** (essentially `static_cast<T&&>(x)`); it moves nothing by
itself [S007]. Moving happens only if the cast result reaches a move constructor or move assignment. If the type
has no move operations (or they are suppressed — see L02), the cast silently ends in a copy.

After a real move, the source is in a **valid but unspecified** state: the only safe operations are assigning a
new value or destroying it [S007]. A moved-from `std::string` may or may not be empty; never print or rely on it.
(Exception: library types that document their moved-from state, e.g. a moved-from `std::unique_ptr` is null.)

▶ Check: answer **L01-Q2** below.

### 3. Moves that containers trust; returning locals (≈ 5 min)
`std::vector` keeps a strong exception-safety promise when it grows: if relocating elements fails, the old
buffer must still be intact. Therefore it relocates with `std::move_if_noexcept`: elements are **moved only if
the move constructor is `noexcept`** (or the type cannot be copied); otherwise they are **copied** [S007]. A move
constructor without `noexcept` is a performance bug that no compiler error reveals. Worked example 2 counts it.

**Returning.** Return a local by name — `return result;` — and do **not** write `return std::move(result);`
[S007]. The plain form allows copy elision (and, if no elision happens, the local is still moved automatically);
the `std::move` form turns the expression into an xvalue and *prevents* elision [S007]. A function parameter
of type `X&&` is different: [S007] shows that returning it by name needs `std::move(w)` to move rather than copy.
Since C++20 (P1825R0) a plain `return w;` also moves implicitly from an `X&&` parameter, because rvalue-reference
parameters became move-eligible; writing `std::move(w)` there remains correct but redundant [S034]. Only the bare
name is move-eligible: `return w.member;` is still copied [S034]. Under `/std:c++17` the older rule applies [S034].

```cpp
// fragment
std::vector<int> make() { std::vector<int> v(1000); return v; }        // good: elision or implicit move
std::vector<int> bad()  { std::vector<int> v(1000); return std::move(v); } // pessimisation: blocks elision
Widget pass(Widget&& w) { return std::move(w); }                     // correct for an X&& parameter
```

**Core Guidelines F.18:** for a "will-move-from" parameter, take `X&&` and `std::move` it inside [S013].

▶ Check: answer **L01-Q3** below (code exercise).

### 4. Forwarding references and reference collapsing (≈ 5 min)
`&&` does not always mean "rvalue reference". If a parameter is declared `T&&` **and `T` is deduced** — a function
template parameter `template<class T> void f(T&& x)` or a variable `auto&& x = …` — it is a **forwarding reference**
that binds to anything [S007]. Scott Meyers called it a *universal reference*; this course uses the standard term
"forwarding reference" and treats the two as synonyms [S007].

Not forwarding references (all plain rvalue references) [S007]:
- `template<class T> void f(std::vector<T>&& v)` — the form is not exactly `T&&`;
- `template<class T> void f(const T&& x)` — `const` disqualifies it;
- `template<class T> struct Box { void set(T&& x); };` — `T` is fixed when `Box<int>` is instantiated, nothing is deduced at the call.

How does one parameter bind to both? For an lvalue argument of type `int`, `T` is deduced as `int&`, so the
parameter type is `int& &&`. **Reference collapsing** turns it into a single reference: `& &`, `& &&` and `&& &`
all collapse to `&`; only `&& &&` stays `&&` [S007]. For an rvalue argument `T = int` and the parameter is `int&&`.
So `T` itself records whether the caller passed an lvalue (`T` is a reference) or an rvalue (`T` is not).

▶ Check: answer **L01-Q4** below.

### 5. `std::forward` and its pitfalls (≈ 5 min)
`std::forward<T>(x)` reads that record: it casts `x` to an rvalue **only if** the original argument was an rvalue
(`T` deduced as a non-reference), and leaves it an lvalue otherwise [S007]. It is therefore meaningful only on a
forwarding reference, with the deduced `T` spelled out [S007]. **Core Guidelines F.19:** take forwarding
parameters as `TP&&` and *only* `std::forward` them [S013]. Worked example 3 (a `make_unique` look-alike)
forwards to a constructor; it also shows that a move-only `std::unique_ptr` argument only passes through
because of `forward`.

Two classic pitfalls [S007]:
1. **`std::move` on a forwarding reference.** It moves unconditionally, so a caller who passed an lvalue finds
   their object gutted afterwards. The reverse mistake — `std::forward` on a parameter that is not a forwarding
   reference — is confusing at best.
2. **The greedy forwarding constructor.** A constructor `template<class S> Person(S&& name)` is an exact match
   for a non-const `Person` lvalue (`S = Person&`), while the copy constructor needs `const Person&` — so copying
   picks the template. Worked example 4 shows the fix with a C++20 `requires` constraint (concepts come in L04).

▶ Check: answer **L01-Q5** and **L01-Q6** below.

## Worked examples

### Example 1 — overload probe: which category is this?
```cpp
#include <iostream>
#include <utility>

void f(int&)       { std::cout << "f(int&)\n"; }
void f(const int&) { std::cout << "f(const int&)\n"; }
void f(int&&)      { std::cout << "f(int&&)\n"; }

int g_value = 7;
int& get_ref() { return g_value; }   // call is an lvalue
int  get_val() { return g_value; }   // call is a prvalue

int main() {
    int x = 1;
    const int cx = 2;
    int&& r = 3;               // r is declared as an rvalue reference...

    f(x);                      // lvalue                -> f(int&)
    f(cx);                     // const lvalue          -> f(const int&)
    f(42);                     // prvalue               -> f(int&&)
    f(x + 1);                  // prvalue               -> f(int&&)
    f(std::move(x));           // xvalue                -> f(int&&)
    f(get_ref());              // lvalue                -> f(int&)
    f(get_val());              // prvalue               -> f(int&&)
    f(r);                      // ...but the NAME r is an lvalue -> f(int&)
    f(std::move(r));           // xvalue                -> f(int&&)
}
```
Output, in order: `f(int&)`, `f(const int&)`, `f(int&&)`, `f(int&&)`, `f(int&&)`, `f(int&)`, `f(int&&)`,
`f(int&)`, `f(int&&)`. The line `f(r)` is the one to remember [S007].

### Example 2 — why moves must be `noexcept` (counts, not traces)
`Tracer<true>` has a `noexcept` move constructor, `Tracer<false>` a potentially-throwing one. Both vectors reserve
room for one element and then receive two, forcing one reallocation. The idea of a type that reports its special
member calls comes from [S005]; the code is original. We print *counts* only, because the order of events inside
`vector` growth is not specified.
```cpp
#include <iostream>
#include <vector>

template <bool NoexceptMove>
struct Tracer {
    static inline int copies = 0;
    static inline int moves = 0;
    int id;
    explicit Tracer(int i) : id(i) {}
    Tracer(const Tracer& o) : id(o.id) { ++copies; }
    Tracer(Tracer&& o) noexcept(NoexceptMove) : id(o.id) { ++moves; }
    Tracer& operator=(const Tracer&) = default;
    Tracer& operator=(Tracer&&) = default;
    ~Tracer() = default;
};

template <bool B>
void run(const char* label) {
    std::vector<Tracer<B>> v;
    v.reserve(1);
    v.push_back(Tracer<B>(1));   // temporary moved in: 1 move
    v.push_back(Tracer<B>(2));   // temporary moved in + old element relocated
    std::cout << label << ": copies=" << Tracer<B>::copies
              << " moves=" << Tracer<B>::moves << '\n';
}

int main() {
    run<true>("noexcept move ");
    run<false>("throwing move ");
}
```
Output:
```text
noexcept move : copies=0 moves=3
throwing move : copies=1 moves=2
```
The two temporaries are always moved in (they are prvalues bound to `push_back(T&&)`). The difference is the
relocated old element: moved when the move is `noexcept`, **copied** when it is not [S007].

### Example 3 — a forwarding factory (`make_unique` look-alike)
`Args&&... args` is a *pack* of forwarding references (any number of arguments; packs are L03's topic).
```cpp
#include <iostream>
#include <memory>
#include <string>
#include <utility>

struct Widget {
    std::string name;
    explicit Widget(const std::string& n) : name(n) { std::cout << "  Widget: copied the string\n"; }
    explicit Widget(std::string&& n) noexcept : name(std::move(n)) { std::cout << "  Widget: moved the string\n"; }
};

struct Holder {                       // accepts a move-only argument
    std::unique_ptr<int> p;
    explicit Holder(std::unique_ptr<int> q) : p(std::move(q)) {}
};

template <class T, class... Args>
std::unique_ptr<T> make_with_log(Args&&... args) {
    return std::make_unique<T>(std::forward<Args>(args)...);   // keep each argument's category
}

int main() {
    std::string s = "kept";
    std::cout << "lvalue argument:\n";
    auto a = make_with_log<Widget>(s);                     // Args = std::string&  -> copy
    std::cout << "rvalue argument:\n";
    auto b = make_with_log<Widget>(std::string("temp"));   // Args = std::string   -> move
    std::cout << "caller's string is still: " << s << '\n';

    auto h = make_with_log<Holder>(std::make_unique<int>(42));  // only compiles thanks to forward
    std::cout << "holder value: " << *h->p << '\n';
    std::cout << a->name << ' ' << b->name << '\n';
}
```
Output:
```text
lvalue argument:
  Widget: copied the string
rvalue argument:
  Widget: moved the string
caller's string is still: kept
holder value: 42
kept temp
```
Replace `std::forward<Args>(args)...` with plain `args...` and both `Widget`s copy and the `Holder` line no longer
compiles (a named `unique_ptr` is an lvalue, and `unique_ptr` cannot be copied) [S007].

### Example 4 — the greedy forwarding constructor and its fix
The broken version (fragment, does not compile):
```cpp
// fragment: does NOT compile
struct Person {
    std::string name;
    template <class S> explicit Person(S&& n) : name(std::forward<S>(n)) {}
    Person(const Person&) = default;
};
Person a("Ann");
Person b(a);   // S = Person& is an exact match; Person(const Person&) needs a const conversion.
               // The template wins and tries to build a std::string from a Person -> error.
```
The fix: exclude `Person` itself (and `const Person`, `Person&&`, …) from the template with a constraint.
```cpp
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>

struct Person {
    std::string name;

    template <class S>
        requires (!std::is_same_v<std::remove_cvref_t<S>, Person>)
    explicit Person(S&& n) : name(std::forward<S>(n)) { std::cout << "forwarding ctor\n"; }

    Person(const Person& o) : name(o.name) { std::cout << "copy ctor\n"; }
    Person(Person&& o) noexcept : name(std::move(o.name)) { std::cout << "move ctor\n"; }
    Person& operator=(const Person&) = default;
    Person& operator=(Person&&) = default;
    ~Person() = default;
};

int main() {
    Person a("Ann");           // const char(&)[4] -> forwarding ctor
    Person b(a);               // non-const lvalue Person -> copy ctor (template is excluded)
    const Person c("Cy");
    Person d(c);               // const lvalue -> copy ctor
    Person e(std::move(b));    // xvalue -> move ctor
    std::cout << a.name << ' ' << d.name << ' ' << e.name << '\n';
}
```
Output:
```text
forwarding ctor
copy ctor
forwarding ctor
copy ctor
move ctor
Ann Cy Ann
```
`std::remove_cvref_t` strips references and `const`, so all `Person` flavours are excluded. Concepts and
`requires` are studied properly in L04.

## Common misconceptions
- **"`&&` always means rvalue reference."** Only when nothing is deduced; `T&&` with deduced `T` (and `auto&&`) is a forwarding reference [S007].
- **"`std::move` moves."** It is a cast; the move happens in a move constructor/assignment, if one is selected [S007].
- **"A moved-from string is empty."** Valid but unspecified — assign or destroy only [S007].
- **"`return std::move(local);` is faster."** It blocks copy elision; return the local by name [S007].
- **"Declaring `Widget&& w` makes `w` an rvalue inside the function."** The name `w` is an lvalue [S007].
- **"`std::forward` works on any parameter."** Only on a forwarding reference with its deduced `T` [S007][S013].

## Summary
- Every expression has a type and a value category: lvalue, xvalue or prvalue (glvalue/rvalue are groupings) [S007].
- Named variables — even `T&&` ones — are lvalues; `std::move` is an unconditional cast to xvalue [S007].
- Moved-from objects: assign or destroy only; make moves `noexcept` or `vector` will copy when it grows [S007].
- Return locals by name; take will-move-from parameters as `X&&` + `std::move` (F.18) [S007][S013].
- `T&&` with deduced `T` is a forwarding reference; reference collapsing + `std::forward<T>` preserve the caller's category (F.19); constrain greedy forwarding constructors [S007][S013].

## Check questions

### L01-Q1
- subtopic: ST01
- type: mcq
- difficulty: 1
- question: Given `int n = 5;`, what are the value categories of the three expressions `n`, `std::move(n)` and `n + 1`, in that order?
- options: A) lvalue, xvalue, prvalue B) lvalue, prvalue, prvalue C) rvalue, xvalue, lvalue D) lvalue, lvalue, prvalue
- answer: A
- hint: Which one names an object, which one names an object that may be stolen from, and which one just computes a value?
- grading: 1 = A: `n` names an object (lvalue), `std::move(n)` is a cast to an expiring glvalue (xvalue), `n + 1` computes a new value (prvalue) [S007]. B confuses xvalue and prvalue; D believes `std::move` changes nothing about the category; C calls a name an rvalue. 0 = any other option.

### L01-Q2
- subtopic: ST01
- type: true-false
- difficulty: 2
- question: Inside `void store(Widget&& w) { … }`, the expression `w` is an rvalue, so `members.push_back(w);` moves the widget into the container.
- answer: False
- grading: 1 = False: a variable declared as an rvalue reference is an lvalue when used by name, so `push_back(w)` selects the copying overload; `push_back(std::move(w))` is needed (F.18) [S007][S013]. 0 = True.

### L01-Q3
- subtopic: ST01
- type: exercise
- difficulty: 2
- language: cpp
- question: The program below prints `copies=1 moves=0` although `main` calls `std::move(b)`. Explain why in one sentence (as a comment), then add a move constructor to `Buffer` so that the program prints `copies=0 moves=1`. The move constructor must count moves and be suitable for use by `std::vector` when it grows. Do not change `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Buffer {
      static inline int copies = 0;
      static inline int moves = 0;
      std::vector<int> data;

      explicit Buffer(std::size_t n) : data(n, 0) {}
      Buffer(const Buffer& o) : data(o.data) { ++copies; }
      // TODO: add a move constructor that counts moves
  };

  int main() {
      std::vector<Buffer> v;
      v.reserve(2);
      Buffer b(1000);
      v.push_back(std::move(b));
      std::cout << "copies=" << Buffer::copies << " moves=" << Buffer::moves << '\n';
  }
  ```
- expected:
  ```
  copies=0 moves=1
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Buffer {
      static inline int copies = 0;
      static inline int moves = 0;
      std::vector<int> data;

      explicit Buffer(std::size_t n) : data(n, 0) {}
      Buffer(const Buffer& o) : data(o.data) { ++copies; }
      // The user-declared copy constructor suppresses the implicit move constructor,
      // so std::move(b) produced an xvalue that could only bind to the copy constructor.
      Buffer(Buffer&& o) noexcept : data(std::move(o.data)) { ++moves; }
  };

  int main() {
      std::vector<Buffer> v;
      v.reserve(2);
      Buffer b(1000);
      v.push_back(std::move(b));
      std::cout << "copies=" << Buffer::copies << " moves=" << Buffer::moves << '\n';
  }
  ```
- answer: Declaring a copy constructor suppresses the implicit move constructor, so the xvalue `std::move(b)` binds to `const Buffer&` and copies — `std::move` itself moves nothing [S007]. Add `Buffer(Buffer&& o) noexcept : data(std::move(o.data)) { ++moves; }`: the member must be moved with `std::move` (the name `o.data` is an lvalue), and `noexcept` lets `vector` move instead of copy when it reallocates [S007].
- grading: 1 = output matches, members moved with `std::move`, move constructor `noexcept`, correct reason given; 0.5 = output matches but `noexcept` missing (vector would copy on growth) or no/incorrect explanation; 0 = output differs, `main` changed, or does not compile.

### L01-Q4
- subtopic: ST02
- type: short
- difficulty: 1
- question: Which parameter is a forwarding reference? A) `template<class T> void f(std::vector<T>&& v)` B) `template<class T> void f(const T&& x)` C) `template<class T> void f(T&& x)` D) `template<class T> struct Box { void set(T&& x); };` — answer with the letter.
- answer: C
- accept: C | c | C)
- grading: 1 = C: only there is the parameter exactly `T&&` with `T` deduced at the call [S007]. A is not of the form `T&&`, B is disqualified by `const`, and in D `T` is fixed by `Box<…>`, so `set` takes a plain rvalue reference [S007]. 0 = any other letter.

### L01-Q5
- subtopic: ST02
- type: explain
- difficulty: 2
- question: A colleague writes `template<class T> void log_and_store(T&& item) { log(item); store.push_back(std::move(item)); }`. Explain what goes wrong for a caller who writes `Item mine; log_and_store(mine); use(mine);`, why it happens (mention how `T` is deduced), and how to fix the wrapper.
- answer: For the lvalue `mine`, `T` is deduced as `Item&` and the parameter collapses to `Item&` (`& &&` → `&`), so `item` refers to the caller's object [S007]. `std::move` is an unconditional cast, so `push_back` moves from the caller's `mine`, leaving it valid but unspecified; the later `use(mine)` sees a gutted object although the caller never wrote `std::move` [S007]. Fix: `store.push_back(std::forward<T>(item));` — `forward` casts to an rvalue only when `T` is a non-reference (an rvalue was passed), so lvalues are copied and rvalues moved (F.19: forwarding parameters are only forwarded) [S007][S013].
- grading: 1 = names the moved-from caller object, explains deduction/collapsing (`T = Item&`) and gives `std::forward<T>(item)`; 0.5 = correct fix with only a vague reason ("move is wrong here"); 0 = thinks `std::move` respects the argument's category or proposes removing the reference.

### L01-Q6
- subtopic: ST02
- type: exercise
- difficulty: 3
- language: cpp
- question: `add` should copy lvalue arguments and move rvalue arguments into the vector, but it currently prints `move move`. Fix only the body of `add` so the program prints `copy move`. Do not change `Item` or `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Item {
      Item() = default;
      Item(const Item&) { std::cout << "copy "; }
      Item(Item&&) noexcept { std::cout << "move "; }
      Item& operator=(const Item&) = default;
      Item& operator=(Item&&) = default;
      ~Item() = default;
  };

  template <class T>
  void add(std::vector<Item>& store, T&& item) {
      store.push_back(std::move(item));   // BUG: also moves from the caller's lvalues
  }

  int main() {
      std::vector<Item> store;
      store.reserve(2);
      Item a;
      add(store, a);        // lvalue: must be copied
      add(store, Item{});   // rvalue: may be moved
      std::cout << '\n';
  }
  ```
- expected:
  ```
  copy move
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <utility>
  #include <vector>

  struct Item {
      Item() = default;
      Item(const Item&) { std::cout << "copy "; }
      Item(Item&&) noexcept { std::cout << "move "; }
      Item& operator=(const Item&) = default;
      Item& operator=(Item&&) = default;
      ~Item() = default;
  };

  template <class T>
  void add(std::vector<Item>& store, T&& item) {
      store.push_back(std::forward<T>(item));   // lvalue stays lvalue, rvalue stays rvalue
  }

  int main() {
      std::vector<Item> store;
      store.reserve(2);
      Item a;
      add(store, a);        // lvalue: must be copied
      add(store, Item{});   // rvalue: may be moved
      std::cout << '\n';
  }
  ```
- answer: Replace `std::move(item)` with `std::forward<T>(item)`. For `add(store, a)`, `T = Item&`, so `forward` yields an lvalue and `push_back(const Item&)` copies; for `add(store, Item{})`, `T = Item`, so `forward` yields an rvalue and `push_back(Item&&)` moves [S007]. F.19 [S013].
- grading: 1 = `std::forward<T>(item)` and output matches; 0.5 = output matches by a different route (e.g. two overloads `const Item&` / `Item&&` instead of forwarding) or `std::forward` without the explicit `<T>` attempted; 0 = output differs or does not compile.
