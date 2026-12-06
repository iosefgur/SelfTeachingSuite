# W1 review (day 8): modern C++ language mechanics

> Checked against: MSVC 19.51, Study App Run `/std:c++20` · sources [S005–S011, S013–S015, S018, S020–S023]. Covers L01–L06 (ST01–ST10, ST12), weighted toward the weight-3 subtopics. Closed book; 18 questions, about 35 minutes. The three code questions (W1-Q5, W1-Q11, W1-Q13) are run on submission.

## Questions

### W1-Q1
- subtopic: ST01
- type: true-false
- difficulty: 1
- question: With `int x = 1;` and the two overloads `void f(const int&)` and `void f(int&&)`, both overloads could accept the argument `x + 1`, but overload resolution picks `f(int&&)`.

### W1-Q2
- subtopic: ST01
- type: explain
- difficulty: 2
- question: A `Matrix` class has a hand-written move constructor that is **not** marked `noexcept` (and a normal copy constructor). Explain what `std::vector<Matrix>` does with its existing elements when `push_back` has to grow the buffer, why the library behaves that way, and how you would fix the class.

### W1-Q3
- subtopic: ST02
- type: mcq
- difficulty: 2
- question: `template <class T> void relay(T&& x) { sink(std::forward<T>(x)); }` and `std::string s = "a";`. What value category does `sink` receive for the calls `relay(std::string("b"));` and then `relay(s);`, in that order?
- options: A) rvalue, rvalue B) rvalue, lvalue C) lvalue, lvalue D) lvalue, rvalue

### W1-Q4
- subtopic: ST02
- type: explain
- difficulty: 3
- question: `struct Name { template <class S> Name(S&& s); Name(const Name&); };` and `Name a{"x"}; Name b{a};`. Which constructor initialises `b`, and why? Then show a C++20 way to make `Name b{a};` use the copy constructor again.

### W1-Q5
- subtopic: ST03
- type: exercise
- difficulty: 2
- language: cpp
- question: Someone added a destructor to `Book` "for statistics". Since then, moving a `Book` copies every `Page` and the program reports `copies=4`. Fix **only the class `Book`** (keep the destructor and its counter) so that moving a `Book` moves its pages and the program prints the lines below. Do not change `Page`, `Counter` or `main`.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <utility>
  #include <vector>

  struct Counter {
      static inline int copies = 0;
      static inline int moves = 0;
  };

  struct Page {
      std::string text;
      explicit Page(std::string t) : text(std::move(t)) {}
      Page(const Page& o) : text(o.text) { ++Counter::copies; }
      Page(Page&& o) noexcept : text(std::move(o.text)) { ++Counter::moves; }
      Page& operator=(const Page& o) { text = o.text; ++Counter::copies; return *this; }
      Page& operator=(Page&& o) noexcept { text = std::move(o.text); ++Counter::moves; return *this; }
      ~Page() = default;
  };

  class Book {
  public:
      explicit Book(std::string t) : title_(std::move(t)) {}
      ~Book() { ++closed; }                        // added "for statistics"
      void add(Page p) { pages_.push_back(std::move(p)); }
      std::size_t size() const { return pages_.size(); }
      static inline int closed = 0;
  private:
      std::string title_;
      std::vector<Page> pages_;
  };

  int main() {
      Book a{"draft"};
      a.add(Page{"p1"});
      a.add(Page{"p2"});
      Counter::copies = 0;
      Counter::moves = 0;

      Book b = std::move(a);      // should move the pages
      Book c{"empty"};
      c = std::move(b);           // should move the pages

      std::cout << "pages=" << c.size() << '\n';
      std::cout << "copies=" << Counter::copies << " moves=" << Counter::moves << '\n';
  }
  ```
- expected:
  ```
  pages=2
  copies=0 moves=0
  ```

### W1-Q6
- subtopic: ST03
- type: true-false
- difficulty: 2
- question: If a class declares only a move constructor (no other special members), then `T b = a;` with an lvalue `a` still compiles, because the compiler keeps generating the copy constructor.

### W1-Q7
- subtopic: ST12
- type: mcq
- difficulty: 1
- question: `struct Pair { Big* a; Big* b; Pair() : a(new Big), b(new Big) {} ~Pair() { delete a; delete b; } };` The second `new Big` throws. What happens to the first `Big`?
- options: A) `~Pair()` runs and deletes it B) It leaks: the destructor of an object whose constructor threw is not run, and a raw pointer member destroys nothing C) `std::terminate` is called because a constructor must not throw D) The compiler rejects two `new` expressions in one initialiser list

### W1-Q8
- subtopic: ST12
- type: explain
- difficulty: 3
- question: `void Roster::add(const Person& p) { names_.push_back(p.name); ages_.push_back(p.age); }` keeps two parallel vectors whose sizes must always match. Which exception-safety guarantee does `add` give if the second `push_back` throws `std::bad_alloc`? Describe one way to make `add` give the **strong** guarantee, and say which step of your version may throw and why that is harmless.

### W1-Q9
- subtopic: ST04
- type: short
- difficulty: 1
- question: `template <class... Ts> int prod(Ts... xs) { return (xs * ... * 1); }` What do `prod()` and `prod(2, 3, 4)` return? Write the two numbers separated by a space.
- accept: 1 24 | 1, 24 | 1,24

### W1-Q10
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: Given `constexpr int sq(int n) { return n * n; }`, which line inside `main(int argc, char**)` **guarantees** that `sq` is evaluated at compile time?
- options: A) `int a = sq(4);` B) `constexpr int b = sq(4);` C) `const int c = sq(argc);` D) `std::cout << sq(4);`

### W1-Q11
- subtopic: ST05
- type: exercise
- difficulty: 2
- language: cpp
- question: Write a concept `Sized<T>` that holds when, for a `const T& t`, the expression `t.size()` is valid and its result is convertible to `std::size_t`. Then write two overloads of `describe`: one constrained with `Sized` that prints `sized: <size>`, and one unconstrained (`const auto&`) that prints `other`. Finally write `total_size(const Ts&... xs)`, constrained so every argument is `Sized`, returning the sum of the sizes with a fold expression. Do not change `main`.
- starter:
  ```cpp
  #include <array>
  #include <concepts>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  // TODO: concept Sized, two overloads of describe, total_size

  int main() {
      std::string s = "abc";
      std::vector<int> v{1, 2, 3, 4};
      std::array<int, 2> a{};
      describe(s);
      describe(v);
      describe(42);
      std::cout << "total=" << total_size(s, v, a) << '\n';
  }
  ```
- expected:
  ```
  sized: 3
  sized: 4
  other
  total=9
  ```

### W1-Q12
- subtopic: ST05
- type: explain
- difficulty: 3
- question: A pre-C++20 header contains `template <class T, class = std::enable_if_t<std::is_integral_v<T>>> void f(T);` and `template <class T, class = std::enable_if_t<!std::is_integral_v<T>>> void f(T);`. The code does not compile. Explain why, describe a working SFINAE form, and state what the Core Guidelines recommend instead.

### W1-Q13
- subtopic: ST07
- type: exercise
- difficulty: 2
- language: cpp
- question: Using one pipeline over `words` built from `std::views::filter`, `std::views::transform` and `std::views::take`, print the **lengths** of the first three words that have more than three letters, separated by spaces, then print their sum as `sum=<n>` on the next line. Do not copy the words into another container. Do not change the vector.
- starter:
  ```cpp
  #include <iostream>
  #include <ranges>
  #include <string>
  #include <vector>

  int main() {
      std::vector<std::string> words{"a", "tree", "is", "growing", "in", "the", "garden", "today"};
      // TODO: build the view, print the lengths, then sum=<n>
  }
  ```
- expected:
  ```
  4 7 6
  sum=17
  ```

### W1-Q14
- subtopic: ST08
- type: mcq
- difficulty: 2
- question: In a hand-written `Generator<T>`, why does `promise_type::final_suspend()` return `std::suspend_always` rather than `std::suspend_never`?
- options: A) So that the coroutine starts lazily, only when `begin()` is called B) So the frame stays alive after the body ends, and the wrapper's iterator can still call `handle.done()` and later `destroy()` the frame exactly once C) Because `suspend_never` is not allowed to be `noexcept` D) So that the coroutine is resumed on another thread after the last value

### W1-Q15
- subtopic: ST09
- type: true-false
- difficulty: 1
- question: In C++20, a `std::function<void()>` can store a lambda that captures a `std::unique_ptr<int>` by move, e.g. `[p = std::move(ptr)] { use(*p); }`.

### W1-Q16
- subtopic: ST09
- type: explain
- difficulty: 2
- question: A hand-written type-erasure wrapper `AnyDrawable` stores `std::unique_ptr<Concept> self_;`, where `Concept` has a virtual `clone()` and `Model<T>` implements it. Explain why the wrapper's copy constructor calls `self_->clone()` instead of copying the pointer, and what kind of semantics the wrapper gets from that choice.

### W1-Q17
- subtopic: ST10
- type: short
- difficulty: 1
- question: Which standard function, given a pointer to a `std::variant<int, std::string>` and the type `std::string`, returns a pointer to the held string, or `nullptr` if the variant currently holds an `int`?
- accept: std::get_if | get_if | std::get_if<std::string> | get_if<std::string>

### W1-Q18
- subtopic: ST10
- type: mcq
- difficulty: 3
- question: A CRTP base `template <class D> class Comparable { /* uses static_cast<const D&>(*this) */ private: Comparable() = default; friend D; };`. A copy-paste bug produces `class Date : public Comparable<Version> { ... };`. What does the private constructor plus `friend D;` achieve here?
- options: A) `Date` no longer compiles, because only `Version` may construct `Comparable<Version>`, so the wrong `static_cast` can never run B) It makes `Comparable` abstract, so `Date` must override every operator C) It adds a run-time check that throws when `D` is not the derived class D) It only prevents copying `Date` objects through the base

## Answer Key

### W1-Q1
- answer: True
- grading: 1 = True: `x + 1` is a prvalue; `const int&` can bind to it, but `int&&` is the better match for an rvalue [S007]. 0 = False.

### W1-Q2
- answer: When growing, `vector` relocates elements with `std::move_if_noexcept`: it moves only if the move constructor is `noexcept` (or the type cannot be copied), otherwise it **copies** every element [S007]. The reason is the strong guarantee of `push_back`: if a move threw half-way, the old buffer would already be partly gutted and could not be restored; copies leave the old buffer intact [S007][S015]. Fix: mark the move constructor (and move assignment, swap) `noexcept`, which is true if it only steals pointers, or let members own the resources and default the moves (rule of zero) [S007][S013].
- grading: 1 = copies instead of moves + reason (strong guarantee / old buffer intact) + `noexcept` fix; 0.5 = says "copies" and the fix but no reason, or reason without the fix; 0 = says vector moves anyway or that it fails to compile.

### W1-Q3
- answer: B
- grading: 1 = B: for the temporary `T = std::string`, so `std::forward<T>` yields an rvalue; for `s` `T = std::string&`, and `std::forward` leaves it an lvalue [S007]. A is what `std::move` would do; C is what passing `x` without `forward` would do. 0 = any other option.

### W1-Q4
- answer: The template constructor wins. For a non-const lvalue `a`, `S` is deduced as `Name&`, so the template takes `Name&`, an exact match, while the copy constructor needs a conversion to `const Name&`; the better match wins [S007]. Fix with a constraint that removes the template when the argument is a `Name`: `template <class S> requires (!std::is_same_v<std::remove_cvref_t<S>, Name>) Name(S&& s);` (or `std::constructible_from<std::string, S>`) [S007][S008].
- grading: 1 = template chosen + deduction `S = Name&` / exact-match reason + a working requires-constraint using `remove_cvref_t` (or equivalent); 0.5 = correct choice and reason but no or wrong fix, or a fix without the reason; 0 = says the copy constructor is chosen.

### W1-Q5
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <utility>
  #include <vector>

  struct Counter {
      static inline int copies = 0;
      static inline int moves = 0;
  };

  struct Page {
      std::string text;
      explicit Page(std::string t) : text(std::move(t)) {}
      Page(const Page& o) : text(o.text) { ++Counter::copies; }
      Page(Page&& o) noexcept : text(std::move(o.text)) { ++Counter::moves; }
      Page& operator=(const Page& o) { text = o.text; ++Counter::copies; return *this; }
      Page& operator=(Page&& o) noexcept { text = std::move(o.text); ++Counter::moves; return *this; }
      ~Page() = default;
  };

  class Book {
  public:
      explicit Book(std::string t) : title_(std::move(t)) {}
      Book(const Book&) = default;
      Book& operator=(const Book&) = default;
      Book(Book&&) noexcept = default;             // the destructor suppressed these two
      Book& operator=(Book&&) noexcept = default;
      ~Book() { ++closed; }                        // added "for statistics"
      void add(Page p) { pages_.push_back(std::move(p)); }
      std::size_t size() const { return pages_.size(); }
      static inline int closed = 0;
  private:
      std::string title_;
      std::vector<Page> pages_;
  };

  int main() {
      Book a{"draft"};
      a.add(Page{"p1"});
      a.add(Page{"p2"});
      Counter::copies = 0;
      Counter::moves = 0;

      Book b = std::move(a);      // should move the pages
      Book c{"empty"};
      c = std::move(b);           // should move the pages

      std::cout << "pages=" << c.size() << '\n';
      std::cout << "copies=" << Counter::copies << " moves=" << Counter::moves << '\n';
  }
  ```
- answer: The user-declared destructor suppresses the implicit move constructor and move assignment, so `std::move(a)` binds to the copy operations and every `Page` is copied [S007]. Declare all five (rule of five, C.21): default the copy operations and default the two moves (`noexcept`) [S013]. Moving a `std::vector` then steals its buffer, so no `Page` is copied or moved (`moves=0`) [S007].
- grading: 1 = all five declared consistently (moves `= default`, copies `= default` or deleted), destructor kept, output matches; 0.5 = output matches but only the moves were added (C.21 not respected), or the destructor was removed; 0 = output still shows copies, or `main`/`Page` changed.

### W1-Q6
- answer: False
- grading: 1 = False: declaring a move operation makes the implicit copy constructor and copy assignment deleted, so copying an lvalue does not compile [S007]. 0 = True.

### W1-Q7
- answer: B
- grading: 1 = B: a constructor that throws does not run its own destructor; already-constructed members are destroyed, but destroying a raw pointer frees nothing [S015]. Fix: `std::unique_ptr<Big>` members (one owner per resource) [S015][S013]. A is the misconception; C confuses constructors with destructors/`noexcept`. 0 = any other option.

### W1-Q8
- answer: Neither strong nor really basic: if the second `push_back` throws, `names_` has one more element than `ages_`, so the class invariant (equal sizes) is broken. At best it gives no leak, but not the basic guarantee, which requires invariants to hold [S015]. Strong version: do the throwing work on the side and commit with non-throwing operations, e.g. copy both vectors, `push_back` into the copies, then `swap` the copies in (`noexcept`) [S015][S006]. Only the copies and the pushes into them may throw; at that point `*this` has not been touched, so a failure leaves the old state intact, and the commit (two swaps) cannot throw [S015]. Alternative: roll back with `names_.pop_back()` in a catch block (or a guard, L09) and rethrow.
- grading: 1 = identifies broken invariant (not even basic) + a correct strong technique + which step throws and why the state is still unchanged at that point; 0.5 = calls it "basic" but gives a correct strong technique, or correct diagnosis with a vague fix; 0 = calls it strong, or proposes `catch (...) {}`.

### W1-Q9
- answer: `1 24` — a binary right fold with initial value 1: `prod()` is just the init value, `prod(2, 3, 4)` is `2 * (3 * (4 * 1))` [S008][S021].
- grading: 1 = `1 24`; 0 = anything else (e.g. "compile error" for the empty call, which applies only to a unary `*` fold).

### W1-Q10
- answer: B
- grading: 1 = B: initialising a `constexpr` variable is a constant-evaluated context; in A and D the compiler may evaluate at compile time but is not required to, and C has a run-time argument [S008][S022]. 0 = any other option.

### W1-Q11
- solution:
  ```cpp
  #include <array>
  #include <concepts>
  #include <cstddef>
  #include <iostream>
  #include <string>
  #include <vector>

  template <class T>
  concept Sized = requires(const T& t) {
      { t.size() } -> std::convertible_to<std::size_t>;
  };

  void describe(const Sized auto& x) { std::cout << "sized: " << x.size() << '\n'; }
  void describe(const auto&) { std::cout << "other\n"; }

  template <Sized... Ts>
  std::size_t total_size(const Ts&... xs) {
      return (std::size_t{0} + ... + static_cast<std::size_t>(xs.size()));
  }

  int main() {
      std::string s = "abc";
      std::vector<int> v{1, 2, 3, 4};
      std::array<int, 2> a{};
      describe(s);
      describe(v);
      describe(42);
      std::cout << "total=" << total_size(s, v, a) << '\n';
  }
  ```
- answer: A concept with a compound requirement `{ t.size() } -> std::convertible_to<std::size_t>` [S008]. Both `describe` overloads match a `std::string`; the constrained one is more constrained, so it wins, and `42` only matches the unconstrained one [S008]. `total_size` uses `template <Sized... Ts>` (or a requires-clause with `(Sized<Ts> && ...)`) and a binary fold with an initial value [S008][S021].
- grading: 1 = concept with a compound requirement, constrained overload chosen for sized types, binary fold, output matches; 0.5 = output matches but `total_size` is unconstrained or uses recursion, or the concept only checks `t.size()` without the result type; 0 = does not compile or output differs.

### W1-Q12
- answer: A default template argument is not part of the function template's signature, so the two declarations differ only in their defaults: they are redeclarations of one template, and redefining a default argument is an error [S008]. Working SFINAE forms put the condition in the signature: a non-type template parameter `template <class T, std::enable_if_t<cond, int> = 0>` or the return type `std::enable_if_t<cond, void> f(T);` [S008]. The Core Guidelines say to use concepts (`void f(std::integral auto)` and an unconstrained or `!std::integral` overload) and use `enable_if` only where concepts are unavailable (T.48) [S013].
- grading: 1 = redeclaration explanation + a working SFINAE form + concepts / T.48; 0.5 = two of the three; 0 = claims it is ambiguous at the call, or that SFINAE does not apply to default arguments without explanation.

### W1-Q13
- solution:
  ```cpp
  #include <iostream>
  #include <ranges>
  #include <string>
  #include <vector>

  int main() {
      std::vector<std::string> words{"a", "tree", "is", "growing", "in", "the", "garden", "today"};
      auto lengths = words
                   | std::views::filter([](const std::string& w) { return w.size() > 3; })
                   | std::views::transform([](const std::string& w) { return w.size(); })
                   | std::views::take(3);
      std::size_t sum = 0;
      for (std::size_t n : lengths) {
          std::cout << n << ' ';
          sum += n;
      }
      std::cout << "\nsum=" << sum << '\n';
  }
  ```
- answer: `words | views::filter(size > 3) | views::transform(size) | views::take(3)` yields 4 ("tree"), 7 ("growing"), 6 ("garden"); the view is lazy and non-owning, so one traversal prints and sums the values without a copy [S009][S017].
- grading: 1 = single filter→transform→take pipeline, no copied container, output matches; 0.5 = output matches but with a hand-written loop instead of views, or the pipeline is traversed twice without need; 0 = output differs or does not compile.

### W1-Q14
- answer: B
- grading: 1 = B: with `suspend_never` the frame destroys itself when the body ends, and `done()` would be called on a dead handle [S010][S020]. A describes `initial_suspend`; C is false; D confuses coroutines with threads. 0 = any other option.

### W1-Q15
- answer: False
- grading: 1 = False: `std::function` requires a copyable callable, and a lambda owning a `unique_ptr` is move-only; C++23 `std::move_only_function` addresses this (preview) [S011]. 0 = True.

### W1-Q16
- answer: Copying the `unique_ptr` is impossible (it is move-only), and copying a raw/shared pointer would make two wrappers share one object. The wrapper does not know the concrete `T`, so it asks the stored model to copy itself through the virtual `clone()`, which creates a new `Model<T>` holding a copy of the `T` [S005][S011]. Result: deep copies and **value semantics** — the wrapper behaves like an `int`, not like a pointer, and the stored types need no common base class [S011].
- grading: 1 = explains that the concrete type is unknown so a virtual `clone` is needed + deep copy / value semantics; 0.5 = one of the two; 0 = says the pointer is copied or the class should be non-copyable without reason.

### W1-Q17
- answer: `std::get_if<std::string>(&v)` [S011]
- grading: 1 = `get_if`; 0 = `std::get` (throws `bad_variant_access` instead), `holds_alternative` (returns `bool`), `std::visit`.

### W1-Q18
- answer: A
- grading: 1 = A: `Comparable<Version>`'s constructor is private and only `friend Version` may call it, so deriving `Date` from it fails to compile, catching the copy-paste bug [S014]. B, C and D describe things the guard does not do; CRTP has no run-time checks. 0 = any other option.
