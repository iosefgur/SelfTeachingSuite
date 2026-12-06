# Final exam (day 14): Advanced C++

> Checked against: MSVC 19.51, Study App Run `/std:c++20` · sources [S001–S034]. Covers L01–L11, two questions per subtopic in subtopic order (F-Q1–2 = ST01 … F-Q45–46 = ST23). Closed book; 46 questions, about 45 minutes. The four code questions (F-Q4, F-Q19, F-Q23, F-Q37) each need only a few changed lines in the starter and are run on submission.

## Questions

### F-Q1
- subtopic: ST01
- type: short
- difficulty: 1
- question: Value categories form two groupings on top of lvalue, xvalue and prvalue. What is the name of the grouping "prvalue or xvalue", i.e. the expressions an `int&&` may bind to?
- accept: rvalue | rvalues | an rvalue

### F-Q2
- subtopic: ST01
- type: mcq
- difficulty: 2
- question: `std::string s = "hello"; std::string t = std::move(s);` Which statement about `s` afterwards is correct?
- options: A) `s` is guaranteed to be empty B) `s` is valid but its value is unspecified: assign it a new value or let it be destroyed, but do not rely on its contents C) Any use of `s`, even assigning to it, is undefined behaviour D) `s` still holds `"hello"`, because `std::move` is only a cast

### F-Q3
- subtopic: ST02
- type: true-false
- difficulty: 2
- question: For `template <class T> void f(T&& x);` and `int n = 0;`, the call `f(n)` deduces `T` as `int&`, and reference collapsing makes the parameter type `int&`.

### F-Q4
- subtopic: ST02
- type: exercise
- difficulty: 2
- language: cpp
- question: `make_widget` should pass every argument to `Widget`'s constructor with the value category the caller used, but it currently prints `from lvalue` three times. Fix only the body of `make_widget` so the program prints the lines below. Do not change `Widget` or `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <utility>

  struct Widget {
      explicit Widget(const std::string&) { std::cout << "from lvalue\n"; }
      explicit Widget(std::string&&) { std::cout << "from rvalue\n"; }
  };

  template <class... Args>
  Widget make_widget(Args&&... args) {
      return Widget(args...);            // BUG: every named parameter is an lvalue
  }

  int main() {
      std::string name = "knob";
      std::string other = "dial";
      make_widget(name);
      make_widget(std::string("tmp"));
      make_widget(std::move(other));
  }
  ```
- expected:
  ```
  from lvalue
  from rvalue
  from rvalue
  ```

### F-Q5
- subtopic: ST03
- type: short
- difficulty: 1
- question: Which two-word suffix on a special member declaration, such as `Widget(Widget&&) noexcept ___;`, says "use the compiler-generated version" while keeping the member visible to readers (Core Guideline C.80)?
- accept: = default | =default | default | = default;

### F-Q6
- subtopic: ST03
- type: explain
- difficulty: 2
- question: A `ReportWriter` class holds a C `FILE*` plus a `std::string` and a `std::vector<int>`, and must close the file when it is destroyed. A colleague plans to write all five special members of `ReportWriter`. Describe the design the Core Guidelines prefer, and which rule `ReportWriter` then follows.

### F-Q7
- subtopic: ST04
- type: mcq
- difficulty: 1
- question: Which fold expression compiles and has a defined value when the pack `args` is **empty**?
- options: A) `(... + args)` B) `(args && ...)` C) `(args * ...)` D) `(... - args)`

### F-Q8
- subtopic: ST04
- type: short
- difficulty: 2
- question: With class template argument deduction, `std::vector a{1, 2};` and `std::vector b(1, 2);`. What are `a.size()` and `b.size()`? Write the two numbers separated by a space.
- accept: 2 1 | 2, 1 | 2,1

### F-Q9
- subtopic: ST05
- type: true-false
- difficulty: 2
- question: A concept such as `template <class T> concept Addable = requires(T a, T b) { a + b; };` also verifies that `+` really performs addition for the types it accepts.

### F-Q10
- subtopic: ST05
- type: mcq
- difficulty: 2
- question: `void f(std::integral auto) { std::cout << "integral "; }` and `void f(std::signed_integral auto) { std::cout << "signed "; }`. What does `f(-5); f(5u);` print?
- options: A) `signed integral` B) `integral integral` C) Nothing: the call `f(-5)` is ambiguous and does not compile D) `signed signed`

### F-Q11
- subtopic: ST06
- type: true-false
- difficulty: 2
- question: `std::is_constant_evaluated()` returns `true` whenever the optimiser happens to compute a `constexpr` function call at compile time, so it can be used to prove that a call was folded.

### F-Q12
- subtopic: ST06
- type: mcq
- difficulty: 2
- question: In C++20, a `constexpr` function used to initialise a `constexpr` variable calls `new int[4]` and returns without `delete[]`. What happens?
- options: A) The program compiles and leaks 16 bytes at run time B) Compile error: memory allocated during constant evaluation must be freed before the evaluation ends C) Undefined behaviour that no compiler diagnoses D) The memory is automatically copied into the program's static data

### F-Q13
- subtopic: ST07
- type: mcq
- difficulty: 3
- question: `template <class R> void show(const R& r) { for (auto x : r) std::cout << x; }` compiles for a `std::vector<int>` but not for `v | std::views::filter(is_even)`. Why, and what is the usual fix?
- options: A) `filter_view::begin()` caches the first match and is non-const, so a `const` filter view cannot be iterated; take the range as `R&&` B) Views are move-only, so they cannot bind to `const R&`; pass `std::move(view)` C) The lambda inside the filter is not copyable; use a function pointer D) Range-for does not work on views; use `std::ranges::for_each`

### F-Q14
- subtopic: ST07
- type: short
- difficulty: 1
- question: Which C++ standard (write it like `C++17`) adds `std::ranges::to`, the one-call way to collect a view into a container?
- accept: C++23 | c++23 | 23 | C++ 23

### F-Q15
- subtopic: ST08
- type: true-false
- difficulty: 2
- question: When a range-for over a generator `break`s early, the generator wrapper's destructor may destroy the still-suspended coroutine; this is allowed and runs the destructors of the coroutine's live local variables.

### F-Q16
- subtopic: ST08
- type: explain
- difficulty: 3
- question: In the hand-written `Generator<T>`, `promise_type::unhandled_exception()` stores `std::current_exception()`, and the iterator rethrows it after calling `resume()`. Explain why the generator does this instead of simply letting the exception propagate out of the coroutine body.

### F-Q17
- subtopic: ST09
- type: short
- difficulty: 1
- question: Which exception type does calling a default-constructed (empty) `std::function<int(int)>` throw?
- accept: std::bad_function_call | bad_function_call

### F-Q18
- subtopic: ST09
- type: mcq
- difficulty: 2
- question: A plugin system must store, by value, objects of types written by other teams later (no common base class), and each object only needs a `draw(std::ostream&)` operation. Which tool fits best?
- options: A) `std::variant<...>` listing the plugin types B) `std::any` C) A hand-written type-erasure wrapper (`Concept` + `Model<T>` + value wrapper) with `draw` as its interface D) A CRTP base `Drawable<T>`

### F-Q19
- subtopic: ST10
- type: exercise
- difficulty: 2
- language: cpp
- question: Implement `describe` with **one** `std::visit` call and a generic lambda that branches with `if constexpr` on the alternative's type (`std::is_same_v`), so the program prints the lines below. Do not use `std::get`, `get_if` or `index()`. Do not change the event types or `main`.
- starter:
  ```cpp
  #include <iostream>
  #include <string>
  #include <type_traits>
  #include <variant>
  #include <vector>

  struct Click { int x; int y; };
  struct Key { char c; };
  struct Scroll { int lines; };
  using Event = std::variant<Click, Key, Scroll>;

  std::string describe(const Event& e) {
      // TODO: one std::visit with a generic lambda and if constexpr
      (void)e;
      return "?";
  }

  int main() {
      std::vector<Event> events{Click{3, 4}, Key{'k'}, Scroll{2}, Click{0, 1}};
      for (const Event& e : events) std::cout << describe(e) << '\n';
  }
  ```
- expected:
  ```
  click at 3,4
  key k
  scroll 2
  click at 0,1
  ```

### F-Q20
- subtopic: ST10
- type: true-false
- difficulty: 2
- question: If the visitor passed to `std::visit` has no overload for one of the variant's alternatives, the program still compiles, and `visit` simply does nothing when that alternative is active.

### F-Q21
- subtopic: ST11
- type: true-false
- difficulty: 1
- question: `std::pmr::string` and `std::string` are the same type, so a `std::pmr::string` can be passed to a function that takes `std::string&`.

### F-Q22
- subtopic: ST11
- type: mcq
- difficulty: 3
- question: `arena` is a `std::pmr::monotonic_buffer_resource`, and `std::pmr::vector<int> a(&arena);` is filled. Then `std::pmr::vector<int> b(a);` is written without passing a resource. Where does `b` get its memory?
- options: A) From `arena`, because the copy inherits `a`'s resource B) From the default resource (normally `new`/`delete`), silently leaving the arena C) Nowhere: the copy does not compile without a resource argument D) `b` shares `a`'s buffer until one of them is modified

### F-Q23
- subtopic: ST12
- type: exercise
- difficulty: 3
- language: cpp
- question: `Schedule::add` must give the **strong** exception-safety guarantee: if it throws, `names_` and `slots_` must be exactly as before. It currently appends the name first, so a rejected slot leaves the schedule with three names and two slots. Rewrite only the body of `add` so the program prints the lines below, and so that a `std::bad_alloc` from either `push_back` would also leave the old state intact.
- starter:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>
  #include <vector>

  int checked(int slot) {
      if (slot < 0) throw std::invalid_argument("bad slot");
      return slot;
  }

  class Schedule {
  public:
      void add(const std::string& name, int slot) {
          names_.push_back(name);
          slots_.push_back(checked(slot));   // may throw: names_ is already longer
      }
      void print() const {
          std::cout << "names=" << names_.size() << " slots=" << slots_.size() << '\n';
          for (std::size_t i = 0; i < names_.size() && i < slots_.size(); ++i)
              std::cout << names_[i] << '@' << slots_[i] << ' ';
          std::cout << '\n';
      }
  private:
      std::vector<std::string> names_;
      std::vector<int> slots_;
  };

  int main() {
      Schedule s;
      s.add("ann", 1);
      s.add("bob", 2);
      try {
          s.add("cid", -1);
      } catch (const std::exception& e) {
          std::cout << "rejected: " << e.what() << '\n';
      }
      s.print();
  }
  ```
- expected:
  ```
  rejected: bad slot
  names=2 slots=2
  ann@1 bob@2
  ```

### F-Q24
- subtopic: ST12
- type: short
- difficulty: 1
- question: An exception tries to leave a function declared `noexcept`. Which standard function is called?
- accept: std::terminate | terminate | std::terminate() | terminate()

### F-Q25
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: `void render(const std::shared_ptr<Scene>& s);` only reads the scene and never stores it. Following Core Guideline R.30, what is the better parameter type?
- options: A) `const Scene&` B) `std::shared_ptr<Scene>` by value C) `std::unique_ptr<Scene>` by value D) `std::weak_ptr<Scene>`

### F-Q26
- subtopic: ST13
- type: explain
- difficulty: 3
- question: Compare `using Meters = double; using Seconds = double;` with a generic strong type `template <class T, class Tag> struct NamedType { explicit NamedType(T v); T get() const; ... };` used as `NamedType<double, struct MetersTag>` and `NamedType<double, struct SecondsTag>`. Explain which version stops `speed(t, d)` with swapped arguments from compiling and why, including the role of the unused `Tag` parameter and of `explicit`.

### F-Q27
- subtopic: ST14
- type: true-false
- difficulty: 2
- question: Because a function-local static ("Meyers singleton") is initialised thread-safely since C++11, using it removes the problems that Core Guideline I.3 lists against singletons.

### F-Q28
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: A factory registry is a `std::map<std::string, std::function<std::unique_ptr<Shape>()>>`. How do you add support for a new shape?
- options: A) Add a `case` to the `switch` inside the factory function B) Register one more creator (for example a lambda returning `std::make_unique<Hexagon>()`) under its name C) Derive a new registry class for each shape D) Change the map's value type to `Shape*`

### F-Q29
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: `class Compressing : public Stream` holds a `std::unique_ptr<Stream>`, implements the same `write()` interface, compresses the data and forwards it to the wrapped stream. It can be stacked with an `Encrypting` stream, and the stacking order changes the result. Which pattern is this?
- options: A) Adapter B) Decorator C) Bridge D) Proxy

### F-Q30
- subtopic: ST15
- type: true-false
- difficulty: 2
- question: For the Adapter pattern, the object adapter (which holds the adaptee as a member) is generally preferred to the class adapter (which inherits from the adaptee).

### F-Q31
- subtopic: ST16
- type: true-false
- difficulty: 2
- question: When the set of states is known and fixed, modelling a State machine as a `std::variant` of state structs with `std::visit`-based transitions lets the compiler check that every state is handled.

### F-Q32
- subtopic: ST16
- type: explain
- difficulty: 3
- question: What is the "lapsed listener" problem in the Observer pattern, how does an RAII subscription token (or Boost.Signals2's `scoped_connection`) address it in single-threaded code, and why is unsubscribing in a destructor not enough on its own in multithreaded code?

### F-Q33
- subtopic: ST17
- type: short
- difficulty: 1
- question: Core Guideline E.19 recommends an object that runs a cleanup action at scope exit when no suitable resource handle exists. What name do the Guidelines give it (the GSL provides it through `gsl::finally`)?
- accept: final_action | gsl::final_action | finally | gsl::finally

### F-Q34
- subtopic: ST17
- type: true-false
- difficulty: 2
- question: A `ScopeGuard` class may keep its implicitly generated copy constructor; copying a guard is harmless because each copy refers to the same action.

### F-Q35
- subtopic: ST18
- type: mcq
- difficulty: 1
- question: What does the destructor of a joinable `std::jthread` do?
- options: A) Detaches the thread B) Calls `std::terminate` C) Requests stop through its stop source, then joins the thread D) Kills the thread immediately

### F-Q36
- subtopic: ST18
- type: true-false
- difficulty: 2
- question: `std::condition_variable_any::wait(lock, token, pred)` returns when `pred()` becomes true or when a stop is requested through `token`, and it returns the value of `pred()`, so a `false` result means "woken by a stop request".

### F-Q37
- subtopic: ST19
- type: exercise
- difficulty: 2
- language: cpp
- question: Two threads call `rebalance(x, y)` and `rebalance(y, x)` 10000 times each. Because `rebalance` locks its first argument's mutex and then its second's, the starter can deadlock. Fix `rebalance` with a single `std::scoped_lock` so the program always finishes and prints the line below. Do not change `main` or `Shelf`.
- starter:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>

  struct Shelf {
      std::mutex m;
      int items = 0;
  };

  void rebalance(Shelf& a, Shelf& b) {
      std::lock_guard<std::mutex> la(a.m);   // BUG: lock order depends on the argument order
      std::lock_guard<std::mutex> lb(b.m);
      int sum = a.items + b.items;
      a.items = sum / 2;
      b.items = sum - sum / 2;
  }

  int main() {
      Shelf x, y;
      x.items = 10;
      y.items = 30;
      {
          std::jthread t1([&] { for (int i = 0; i < 10000; ++i) rebalance(x, y); });
          std::jthread t2([&] { for (int i = 0; i < 10000; ++i) rebalance(y, x); });
      }
      std::cout << "x=" << x.items << " y=" << y.items << " total=" << x.items + y.items << '\n';
  }
  ```
- expected:
  ```
  x=20 y=20 total=40
  ```

### F-Q38
- subtopic: ST19
- type: true-false
- difficulty: 3
- question: If every function that needs two mutexes always locks "the mutex of its first argument, then the mutex of its second argument", the program follows a fixed global lock order and cannot deadlock on those mutexes.

### F-Q39
- subtopic: ST20
- type: mcq
- difficulty: 3
- question: A consumer does `std::unique_lock lk(m); cv.wait(lk, [&] { return ready.load(); });`. The producer sets `ready.store(true);` (an `std::atomic<bool>`) **without locking `m`**, then calls `cv.notify_one()`. What can go wrong?
- options: A) Nothing: the predicate and the atomic make it correct B) The consumer can evaluate the predicate (false), the producer then stores and notifies before the consumer has blocked, and the consumer sleeps forever (lost wake-up) C) `notify_one` throws because the mutex is not held D) The atomic store is torn and the consumer reads a half-written `bool`

### F-Q40
- subtopic: ST20
- type: short
- difficulty: 1
- question: Which lock type must you pass to `std::condition_variable::wait`? (Give the class template name.)
- accept: std::unique_lock | unique_lock | std::unique_lock<std::mutex> | unique_lock<std::mutex> | unique_lock<mutex>

### F-Q41
- subtopic: ST21
- type: short
- difficulty: 1
- question: Which standard class template wraps a callable so that invoking it stores the result, or the thrown exception, in an associated `std::future`, and is therefore the building block of thread pools?
- accept: std::packaged_task | packaged_task

### F-Q42
- subtopic: ST21
- type: mcq
- difficulty: 2
- question: `void fill(std::vector<int>& v);` and `std::vector<int> data;`. Why does `auto f = std::async(std::launch::async, fill, data);` not do what was intended, and what is the fix?
- options: A) Arguments are copied or moved into the task as for `std::thread`, so a reference parameter cannot bind to the caller's `data`; pass `std::ref(data)` (or capture `data` by reference in a lambda) and keep `data` alive until `get()` B) `std::launch::async` cannot call functions that return `void`; use `std::launch::deferred` C) `fill` must be `noexcept` to be used with `std::async` D) Nothing is wrong; `data` is passed by reference automatically

### F-Q43
- subtopic: ST22
- type: true-false
- difficulty: 2
- question: Four threads each call `hits.fetch_add(1, std::memory_order_relaxed)` 1000 times on a `std::atomic<int> hits{0}`. After all four threads have been joined, reading `hits` gives exactly 4000.

### F-Q44
- subtopic: ST22
- type: mcq
- difficulty: 2
- question: Core Guideline CP.111 says not to hand-write double-checked locking for lazy initialisation. What should you use instead?
- options: A) A function-local static or `std::call_once` B) A `volatile bool initialised` flag C) A `std::atomic<bool>` flag with `memory_order_relaxed` loads and stores D) Initialise in a detached thread at program start

### F-Q45
- subtopic: ST23
- type: short
- difficulty: 1
- question: A thread pool usually starts about as many workers as the hardware can run threads concurrently. Which standard function reports that number?
- accept: std::thread::hardware_concurrency | thread::hardware_concurrency | hardware_concurrency | std::thread::hardware_concurrency() | hardware_concurrency()

### F-Q46
- subtopic: ST23
- type: explain
- difficulty: 3
- question: A colleague parallelises an image filter by submitting one pool task per pixel (two million `submit` calls, each returning a `std::future<void>`), and the program becomes slower than the plain single-threaded loop. Explain why, and how you would restructure the work for the pool.

## Answer Key

### F-Q1
- answer: rvalue (= prvalue or xvalue); the other grouping, glvalue, is lvalue or xvalue [S007].
- grading: 1 = rvalue; 0 = glvalue, xvalue, prvalue.

### F-Q2
- answer: B
- grading: 1 = B: a moved-from object is valid but unspecified; only assign or destroy it [S007]. A is the "moved-from string is empty" misconception; C is too strong; D confuses the cast with the move constructor that the initialisation of `t` then calls [S007]. 0 = any other option.

### F-Q3
- answer: True
- grading: 1 = True: for an lvalue argument `T` is deduced as `int&`, the parameter type `int& &&` collapses to `int&` (only `&& &&` stays `&&`) [S007]. 0 = False.

### F-Q4
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <utility>

  struct Widget {
      explicit Widget(const std::string&) { std::cout << "from lvalue\n"; }
      explicit Widget(std::string&&) { std::cout << "from rvalue\n"; }
  };

  template <class... Args>
  Widget make_widget(Args&&... args) {
      return Widget(std::forward<Args>(args)...);
  }

  int main() {
      std::string name = "knob";
      std::string other = "dial";
      make_widget(name);
      make_widget(std::string("tmp"));
      make_widget(std::move(other));
  }
  ```
- answer: `return Widget(std::forward<Args>(args)...);`. Each `args` is a named forwarding reference and therefore an lvalue; `std::forward<Args>` restores the caller's category, and the `...` expands the pattern for every argument [S007][S008]. F.19: forwarding parameters are only `std::forward`ed [S013].
- grading: 1 = `std::forward<Args>(args)...`, output matches; 0.5 = correct `std::forward` idea with a syntax slip (e.g. missing `...` or `<Args>`) that the student explains; 0 = `std::move(args)...` (prints three `from rvalue` and would gut the caller's `name`), unchanged lvalues, or changed `Widget`/`main`.

### F-Q5
- answer: `= default` [S013]
- grading: 1 = `= default`; 0 = `= delete` (forbids the operation), `noexcept`, `override`.

### F-Q6
- answer: Wrap the `FILE*` in its own small RAII class (or a `std::unique_ptr<FILE, Closer>`) whose destructor calls `fclose`; that class handles its one resource (and its copy/move rules). `ReportWriter` then holds the handle, the string and the vector as members and declares **no** special members: rule of zero, C.20 [S013][S015]. If one is ever needed, C.21 says define or delete all five [S013].
- grading: 1 = separate RAII wrapper for the `FILE*` + outer class follows rule of zero (C.20); 0.5 = rule of zero named without the wrapper, or wrapper without saying the outer class needs no special members; 0 = endorses writing the five in `ReportWriter` as the preferred design.

### F-Q7
- answer: B
- grading: 1 = B: an empty unary fold is allowed only for `&&` (true), `||` (false) and `,` (void()) [S008][S021]. A, C, D need a binary fold with an initial value. 0 = any other option.

### F-Q8
- answer: `2 1` — braces prefer the `initializer_list` constructor (two elements 1 and 2); parentheses call `vector(count, value)` (one element of value 2) [S008].
- grading: 1 = `2 1`; 0 = anything else.

### F-Q9
- answer: False
- grading: 1 = False: concepts check only that expressions compile (syntax); their meaning is a documented promise, which is why T.20 asks for concepts with meaningful semantics [S008][S013]. 0 = True.

### F-Q10
- answer: A
- grading: 1 = A: for `-5` both overloads match and `signed_integral` subsumes `integral`, so the more constrained one wins; `5u` only satisfies `integral` [S008]. 0 = any other option.

### F-Q11
- answer: False
- grading: 1 = False: it returns `true` only in a context that requires a constant expression; a call the optimiser folds anyway still sees `false` [S022]. 0 = True.

### F-Q12
- answer: B
- grading: 1 = B: C++20 allows only transient allocation in constant evaluation; a leak (or a mismatched `delete`/`delete[]`) becomes a compile error, and heap memory cannot survive into the program [S008][S023]. 0 = any other option.

### F-Q13
- answer: A
- grading: 1 = A: `filter_view` caches its `begin()`, so `begin()` is non-const and a const filter view is not iterable in general; take the range as a forwarding reference `R&&` (or by value) [S009][S018]. B is false (views are cheap to copy), C and D are false. 0 = any other option.

### F-Q14
- answer: C++23 [S009]
- grading: 1 = C++23; 0 = C++20, C++26. (In C++20 collect with a loop or the iterator-pair constructor via `views::common`.)

### F-Q15
- answer: True
- grading: 1 = True: destroying a suspended coroutine through its handle is allowed and destroys its live locals; this is why the move-only wrapper's destructor calls `destroy()` exactly once [S010]. 0 = False.

### F-Q16
- answer: Once the coroutine has suspended for the first time, the caller has already received the generator object and is no longer "inside" the body; later parts of the body run inside `resume()` calls made by the iterator, so an exception from the body does not propagate to the code using the generator by itself [S020]. The compiler wraps the body in `try { … } catch (...) { p.unhandled_exception(); }` [S010][S020]; storing `std::current_exception()` in the promise and rethrowing it in the iterator after `resume()` delivers the error to the consumer at the point where it asked for the next value [S020].
- grading: 1 = explains that the body runs inside `resume()` after the first suspension, the compiler's catch calling `unhandled_exception`, and rethrowing at the consumer; 0.5 = mentions only one of the mechanism or the purpose; 0 = says the exception would terminate the coroutine "on another thread" or confuses it with `std::promise`.

### F-Q17
- answer: `std::bad_function_call` [S011]
- grading: 1 = bad_function_call; 0 = bad_any_cast, bad_variant_access, std::terminate.

### F-Q18
- answer: C
- grading: 1 = C: open set of types + a chosen interface + value semantics is exactly hand-written type erasure [S005][S011]. A needs the closed list of types up front; B has no interface (exact-type casts); D gives no common type to store [S011][S014]. 0 = any other option.

### F-Q19
- solution:
  ```cpp
  #include <iostream>
  #include <string>
  #include <type_traits>
  #include <variant>
  #include <vector>

  struct Click { int x; int y; };
  struct Key { char c; };
  struct Scroll { int lines; };
  using Event = std::variant<Click, Key, Scroll>;

  std::string describe(const Event& e) {
      return std::visit([](const auto& ev) -> std::string {
          using T = std::remove_cvref_t<decltype(ev)>;
          if constexpr (std::is_same_v<T, Click>)
              return "click at " + std::to_string(ev.x) + "," + std::to_string(ev.y);
          else if constexpr (std::is_same_v<T, Key>)
              return std::string("key ") + ev.c;
          else
              return "scroll " + std::to_string(ev.lines);
      }, e);
  }

  int main() {
      std::vector<Event> events{Click{3, 4}, Key{'k'}, Scroll{2}, Click{0, 1}};
      for (const Event& e : events) std::cout << describe(e) << '\n';
  }
  ```
- answer: One `std::visit` with a generic lambda; inside, `using T = std::remove_cvref_t<decltype(ev)>;` and an `if constexpr` chain on `std::is_same_v<T, …>`; every branch returns `std::string` (same return type required) [S011][S008]. Only the matching branch is instantiated for each alternative, so `ev.x` is never compiled for `Key` [S008].
- grading: 1 = single visit + generic lambda + `if constexpr` with `remove_cvref_t`/`decay_t`, same return type, output matches; 0.5 = output matches with an `overloaded` set of lambdas instead of `if constexpr`; 0 = uses `get`/`get_if`/`index()`, or output differs.

### F-Q20
- answer: False
- grading: 1 = False: `std::visit` checks at compile time that the visitor accepts every alternative, and all branches must return the same type [S011]. 0 = True.

### F-Q21
- answer: False
- grading: 1 = False: they differ in the allocator template parameter (`polymorphic_allocator<char>` vs `std::allocator<char>`), so they are distinct types [S012][S024]. 0 = True.

### F-Q22
- answer: B
- grading: 1 = B: copy-constructing a pmr container without a resource gives the copy the default resource, silently leaving the arena [S012][S024]. A is the misconception; C and D are false. 0 = any other option.

### F-Q23
- solution:
  ```cpp
  #include <cstddef>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>
  #include <vector>

  int checked(int slot) {
      if (slot < 0) throw std::invalid_argument("bad slot");
      return slot;
  }

  class Schedule {
  public:
      void add(const std::string& name, int slot) {
          std::vector<std::string> names = names_;   // build aside: may throw,
          std::vector<int> slots = slots_;           // *this is untouched so far
          names.push_back(name);
          slots.push_back(checked(slot));
          names_.swap(names);                        // commit: cannot throw
          slots_.swap(slots);
      }
      void print() const {
          std::cout << "names=" << names_.size() << " slots=" << slots_.size() << '\n';
          for (std::size_t i = 0; i < names_.size() && i < slots_.size(); ++i)
              std::cout << names_[i] << '@' << slots_[i] << ' ';
          std::cout << '\n';
      }
  private:
      std::vector<std::string> names_;
      std::vector<int> slots_;
  };

  int main() {
      Schedule s;
      s.add("ann", 1);
      s.add("bob", 2);
      try {
          s.add("cid", -1);
      } catch (const std::exception& e) {
          std::cout << "rejected: " << e.what() << '\n';
      }
      s.print();
  }
  ```
- answer: Build the new state on the side (copies of both vectors, push into the copies), then commit with non-throwing `swap`s: every operation that can throw happens before `*this` changes [S015][S006]. An equivalent strong version catches, undoes `names_.pop_back()` and rethrows.
- grading: 1 = copy-modify-swap (or a complete rollback that also covers `bad_alloc` from the second `push_back`), output matches; 0.5 = output matches only by calling `checked(slot)` first (the `bad_alloc` case still leaves the vectors out of step: basic at best); 0 = output differs, or the exception is swallowed inside `add`.

### F-Q24
- answer: `std::terminate` [S015][S013]
- grading: 1 = terminate; 0 = "the exception propagates", "it is ignored", "compile error".

### F-Q25
- answer: A
- grading: 1 = A: take smart pointers as parameters only when the function's job involves the lifetime (R.30); a function that only uses the object takes `T&`/`const T&` [S013]. B forces shared ownership and atomic count updates; C transfers ownership; D is for observers that may outlive the owner. 0 = any other option.

### F-Q26
- answer: The aliases change nothing: `Meters` and `Seconds` are both `double`, so swapped arguments still compile [S027]. `NamedType<double, MetersTag>` and `NamedType<double, SecondsTag>` are different types because the unused (phantom) `Tag` parameter differs, so a `Seconds` cannot be passed where `Meters` is expected [S027]. `explicit` stops a plain `double` from converting silently into either wrapper, so callers must write `Meters{d}` and say what they mean (I.4) [S027][S013]. The wrappers cost nothing at run time [S013].
- grading: 1 = alias = same type + phantom tag makes distinct types + role of `explicit`; 0.5 = two of the three; 0 = claims the aliases already prevent the swap.

### F-Q27
- answer: False
- grading: 1 = False: thread-safe initialisation (C++11, [S025]) does not remove the hidden dependency, shared mutable state, initialisation-order and testing problems of a global; I.3 prefers passing the dependency in [S013]. Only initialisation is synchronised, not later use [S025]. 0 = True.

### F-Q28
- answer: B
- grading: 1 = B: the registry maps names to creator functions, so a new product is one more registered lambda; no `switch` is edited [S005][S011]. D would give up the ownership-carrying `unique_ptr` return (R.20) [S013]. 0 = any other option.

### F-Q29
- answer: B
- grading: 1 = B: same interface, adds behaviour, holds the wrapped object, stackable with order-dependent results [S004][S006]. Adapter converts an interface; Bridge separates abstraction from implementation; Proxy controls access [S004]. 0 = any other option.

### F-Q30
- answer: True
- grading: 1 = True: the class adapter couples you to the adaptee's whole interface; the object adapter just holds it [S004]. 0 = False.

### F-Q31
- answer: True
- grading: 1 = True: `visit` requires the callable to accept every alternative, so a forgotten state is a compile error [S011][S005]. 0 = False.

### F-Q32
- answer: A lapsed listener is an observer that stays registered after it no longer cares (or no longer exists); with raw `Observer*` lists the next notification calls through a dangling pointer [S030][S029][S013]. An RAII token returned by `subscribe()` (`scoped_connection` in Boost.Signals2) unsubscribes in its destructor, tying the registration to the observer's lifetime [S005][S029]. In multithreaded code a notification may already be running on another thread when the destructor unsubscribes, so the observer can be called while or after it is being destroyed; the subject needs additional synchronisation (and `weak_ptr` lists did not simplify such designs in Griffiths's experience) [S028].
- grading: 1 = definition + RAII token mechanism + concurrent-notification race; 0.5 = two of the three; 0 = describes only "remember to unsubscribe".

### F-Q33
- answer: `final_action` (E.19), created with `gsl::finally` [S013]
- grading: 1 = final_action (accept `finally`); 0.5 = "ScopeGuard" (right idea, not the Guidelines' name); 0 = unique_ptr, lock_guard.

### F-Q34
- answer: False
- grading: 1 = False: a copyable guard would run its action twice (once per copy); the guard deletes its copy operations [S006][S013]. 0 = True.

### F-Q35
- answer: C
- grading: 1 = C: a `jthread` destructor requests stop and then joins [S016]. B is what a joinable `std::thread` destructor does; A and D never happen automatically. 0 = any other option.

### F-Q36
- answer: True
- grading: 1 = True: the stop-token overload wakes on a stop request and returns `pred()` [S016]. 0 = False.

### F-Q37
- solution:
  ```cpp
  #include <iostream>
  #include <mutex>
  #include <thread>

  struct Shelf {
      std::mutex m;
      int items = 0;
  };

  void rebalance(Shelf& a, Shelf& b) {
      std::scoped_lock lock(a.m, b.m);       // both mutexes as one deadlock-free operation
      int sum = a.items + b.items;
      a.items = sum / 2;
      b.items = sum - sum / 2;
  }

  int main() {
      Shelf x, y;
      x.items = 10;
      y.items = 30;
      {
          std::jthread t1([&] { for (int i = 0; i < 10000; ++i) rebalance(x, y); });
          std::jthread t2([&] { for (int i = 0; i < 10000; ++i) rebalance(y, x); });
      }
      std::cout << "x=" << x.items << " y=" << y.items << " total=" << x.items + y.items << '\n';
  }
  ```
- answer: Replace the two `lock_guard`s with `std::scoped_lock lock(a.m, b.m);`, which acquires both mutexes with a deadlock-avoidance algorithm (CP.21) [S016][S001][S013]. The argument-dependent order of the starter is not a global order: one thread can hold `x.m` while the other holds `y.m` [S001]. After the first call both shelves hold 20, and every later call keeps them there, so the output is fixed.
- grading: 1 = one named `std::scoped_lock` over both mutexes, output matches; 0.5 = `std::lock` + `adopt_lock` guards, or ordering by address (correct but not what was asked); 0 = unnamed `std::scoped_lock{a.m, b.m};` (unlocks immediately, CP.44), a single mutex for one shelf only, or output differs.

### F-Q38
- answer: False
- grading: 1 = False: an order that depends on the arguments is not global; `f(x, y)` and `f(y, x)` running concurrently lock in opposite orders and can deadlock [S001]. Fix: lock both together (`std::scoped_lock`) or impose a real global order / lock hierarchy [S001][S013]. 0 = True.

### F-Q39
- answer: B
- grading: 1 = B: the shared state must be changed under the mutex; otherwise the change and the notification can fall between the waiter's predicate check and its blocking, and the waiter sleeps forever [S016][S001]. A: making `ready` atomic avoids a data race but not the lost wake-up; C and D are false. 0 = any other option.

### F-Q40
- answer: `std::unique_lock<std::mutex>` [S016][S001]
- grading: 1 = unique_lock; 0 = lock_guard, scoped_lock (they cannot be unlocked and relocked by `wait`).

### F-Q41
- answer: `std::packaged_task` [S001][S016]
- grading: 1 = packaged_task; 0 = promise (driven by hand, wraps no callable), async, future.

### F-Q42
- answer: A
- grading: 1 = A: arguments are copied/moved into the task as for `std::thread`, so pass references explicitly with `std::ref` or a capturing lambda and keep the object alive [S001]. B, C, D are false. 0 = any other option.

### F-Q43
- answer: True
- grading: 1 = True: relaxed operations are still atomic, so no increment is lost; joining the threads orders their work before the read. Relaxed is fine for such counters and wrong only for flags that publish other data [S002]. 0 = False.

### F-Q44
- answer: A
- grading: 1 = A: CP.111 — use a function-local static or `std::call_once` instead of hand-written double-checked locking [S013]. B: `volatile` is not synchronisation (CP.8); C: a relaxed flag publishes nothing [S002]; D: CP.26 don't detach [S013]. 0 = any other option.

### F-Q45
- answer: `std::thread::hardware_concurrency()` [S003]
- grading: 1 = hardware_concurrency; 0 = `std::thread::max_threads`, a fixed number, "one per task".

### F-Q46
- answer: Granularity: each task pays for `submit`, a queue push/pop under a mutex, a `packaged_task`/future shared state and a wake-up; for one pixel that overhead is far larger than the work itself, and two million futures add allocations and contention [S003]. Restructure into chunks: split the image into roughly a few tasks per worker (e.g. row bands), each processing many pixels in a loop, and wait on that handful of futures [S003]. Also avoid having tasks block on other tasks' futures inside the pool [S003].
- grading: 1 = per-task overhead vs tiny work (granularity) + chunking into a few tasks per worker; 0.5 = one of the two; 0 = blames only "too many threads" (the pool size is fixed) or proposes one thread per pixel.
