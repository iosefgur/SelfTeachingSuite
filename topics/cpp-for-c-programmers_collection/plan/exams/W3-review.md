# Week 3 review — errors, casts, UB, C interop, concurrency (day 20)

Covers L11–L14 (ST13–ST17) plus cumulative items on ST07, ST10 and ST12. 20 questions. Pass mark 70 %.

## Questions

### W3-Q1
- subtopic: ST13
- type: short
- difficulty: 1
- question: `std::optional<int> port = find_port(cfg);` — which member function of `std::optional` returns the contained value if there is one and a fallback you pass otherwise, e.g. 8080? (Name the member.)

### W3-Q2
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: This C parser reports errors through a return value of `-1` and a global `last_error`, which callers routinely forget to check:
  ```c
  int last_error;   /* 1 = bad digit, 2 = out of range */
  int parse_port(const char* s) {
      long v = 0;
      for (; *s; ++s) {
          if (*s < '0' || *s > '9') { last_error = 1; return -1; }
          v = v * 10 + (*s - '0');
          if (v > 65535) { last_error = 2; return -1; }
      }
      return (int)v;
  }
  ```
  Rewrite it with exceptions: define a purpose-designed `struct ConfigError : std::runtime_error`, make `int parse_port(const std::string&)` throw `ConfigError("bad port: <s>")` or `ConfigError("port out of range: <s>")` (also for an empty string or 0), and write `int load(const std::string&)` that creates an RAII `Guard` named `file` (prints `release file` when destroyed) and then returns `parse_port(text)`. `main` loads `"8080"`, `"80x"` and `"70000"`, catching `ConfigError` **by reference**.
- starter:
  ```cpp
  #include <initializer_list>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>

  // TODO: struct ConfigError, class Guard, int parse_port(const std::string&), int load(const std::string&)

  int main() {
      for (const char* text : {"8080", "80x", "70000"}) {
          // TODO: call load(text); print "port <n>" or "error: <what()>"
          (void)text;
      }
  }
  ```

### W3-Q3
- subtopic: ST13
- type: explain
- difficulty: 3
- question: You are porting a C image-decoding library to C++. Choose an error-handling mechanism — exceptions, `std::optional`, a value-or-error type (`std::expected` in C++23, or a variant/struct holding value or error code), or plain error codes — for each case below, and **justify** each choice with the criteria from the lesson (how expected the failure is, whether the caller needs the reason, how far the error must travel, the environment). Acknowledge the strongest argument for the alternative in at least one case.
  (a) `decode_file()` is called by a desktop viewer; a corrupt file must abort a decode that is ten function calls deep and show a message.
  (b) `pixel_at(x, y)` is called millions of times; coordinates outside the image are common and simply mean "no pixel".
  (c) The library must also expose `decode_file` to a C application through an `extern "C"` function.

### W3-Q4
- subtopic: ST13
- type: mcq
- difficulty: 2
- question: What happens here?
  ```cpp
  std::variant<int, std::string> v = 5;
  std::string s = std::get<std::string>(v);
  ```
- options: A) `s` is an empty string B) `std::get` throws `std::bad_variant_access` C) Undefined behaviour, like reading the wrong member of a C union D) Compile error: `v` holds an `int`

### W3-Q5
- subtopic: ST14
- type: mcq
- difficulty: 1
- question: Which named cast is the only one that can remove `const` from a pointer or reference?
- options: A) `static_cast` B) `reinterpret_cast` C) `const_cast` D) `dynamic_cast`

### W3-Q6
- subtopic: ST14
- type: exercise
- difficulty: 2
- language: cpp
- question: A C event loop identifies events by a `type` field and casts `(struct click*)e`. In the C++ version the events form a polymorphic hierarchy. Using **`dynamic_cast` only** (no C-style casts, no type fields): `count_clicks` must count the `Click` objects in the vector using the **pointer** form; `key_of` must return the key character using the **reference** form, which throws `std::bad_cast` when the event is not a `Key`. `main` handles that exception.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <typeinfo>
  #include <vector>

  struct Event { virtual ~Event() = default; };
  struct Click : Event { Click(int px, int py) : x{px}, y{py} {} int x, y; };
  struct Key : Event { explicit Key(char ch) : c{ch} {} char c; };

  // TODO: int count_clicks(const std::vector<std::unique_ptr<Event>>& events)
  // TODO: char key_of(const Event& e)

  int main() {
      std::vector<std::unique_ptr<Event>> events;
      events.push_back(std::make_unique<Click>(1, 2));
      events.push_back(std::make_unique<Key>('q'));
      events.push_back(std::make_unique<Click>(3, 4));
      // TODO: print "clicks: <n>", "key: <c>" for events[1],
      //       then try events[0] and print "not a key" on std::bad_cast
  }
  ```

### W3-Q7
- subtopic: ST14
- type: explain
- difficulty: 3
- question: Code review of a fresh C-to-C++ port. For each C-style cast, give the named cast (or a better alternative without a cast), and explain what could go wrong with the C cast:
  ```cpp
  void print_legacy(char* s);                   // old API: takes char* but never writes
  struct Shape { virtual ~Shape() = default; };
  struct Circle : Shape { double r = 1.0; };

  void demo(const std::string& name, Shape* shape, float f, std::size_t len) {
      int n = (int)len;                                         // (1)
      print_legacy((char*)name.c_str());                        // (2)
      double r = ((Circle*)shape)->r;   // shape may be a Square  (3)
      const unsigned char* bytes = (const unsigned char*)&f;    // (4) dump the 4 bytes
      (void)n; (void)r; (void)bytes;
  }
  ```

### W3-Q8
- subtopic: ST15
- type: true-false
- difficulty: 1
- question: Under C++'s type-aliasing rule, reading the bytes of any object (for example a `float` or a struct) through an `unsigned char*` is allowed.

### W3-Q9
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: This C helper extracts the sign bit and the 8-bit exponent field of an IEEE-754 `float` through a union — fine in C, undefined behaviour in standard C++:
  ```c
  union pun { float f; uint32_t u; };
  void show(float f) {
      union pun p; p.f = f;
      printf("%g: sign=%u exp=%u\n", f, p.u >> 31, (p.u >> 23) & 0xFF);
  }
  ```
  Re-implement `show` without UB using `std::bit_cast` (or `std::memcpy`), keeping the output format. Add `static_assert`s that `float` is IEEE-754 and 32 bits wide.
- starter:
  ```cpp
  #include <bit>
  #include <cstdint>
  #include <iostream>
  #include <limits>

  void show(float f) {
      // TODO: get the bits of f without a union or pointer cast
      (void)f;
  }

  int main() {
      show(1.0f);
      show(2.0f);
      show(0.5f);
      show(-8.0f);
  }
  ```

### W3-Q10
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: A test suite runs cleanly under `-fsanitize=address,undefined` (flags passed at compile and link time). Which of these bugs, *on a path the tests execute*, is the run most likely to have missed?
- options: A) A heap-use-after-free B) A signed integer overflow C) Reading a `float` through `*reinterpret_cast<int*>(&f)` D) A double `delete`

### W3-Q11
- subtopic: ST15
- type: explain
- difficulty: 3
- question: A C programmer ports a linked list and keeps the allocation habit:
  ```cpp
  struct Node { std::string name; Node* next; };
  Node* n = (Node*)std::malloc(sizeof(Node));
  n->name = "first";            // crashes sometimes
  n->next = nullptr;
  ```
  Explain why this is undefined behaviour in C++ although the C equivalent with `char name[32]` works, what C++20's "implicit-lifetime" rule does and does not change here, and give two correct alternatives.

### W3-Q12
- subtopic: ST16
- type: mcq
- difficulty: 2
- question: Every `.cpp` file of a program must share **one** lookup table defined in a header — one object, no definition in any `.cpp`, no link errors. Which header line does that (C++17)?
- options: A) `int table[3] = {1, 2, 3};` B) `inline constexpr int table[3] = {1, 2, 3};` C) `static int table[3] = {1, 2, 3};` D) `extern "C" int table[3] = {1, 2, 3};`

### W3-Q13
- subtopic: ST16
- type: exercise
- difficulty: 2
- language: cpp
- question: Expose a C++ stack to C programs through an **opaque handle** and `extern "C"` functions. Implement, in an `extern "C"` block: `stack_h* stack_new()`, `void stack_push(stack_h*, int)`, `int stack_pop(stack_h*)`, `void stack_each(stack_h*, void (*cb)(int))` and `void stack_free(stack_h*)`. `struct stack_h` is defined on the C++ side and holds a `std::vector<int>`; C only ever sees `struct stack_h;`. Avoid naked `new`/`delete` (hint: `std::make_unique(...).release()` and a `std::unique_ptr` that adopts the pointer). `main` plays the C client and passes a **captureless lambda** as the callback.
- starter:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <vector>

  // C header the client sees:
  //   struct stack_h;
  //   stack_h* stack_new(void);  void stack_push(stack_h*, int);  int stack_pop(stack_h*);
  //   void stack_each(stack_h*, void (*cb)(int));  void stack_free(stack_h*);

  struct stack_h { std::vector<int> items; };

  // TODO: extern "C" { ... }

  int main() {
      stack_h* s = stack_new();
      stack_push(s, 10);
      stack_push(s, 20);
      stack_push(s, 30);
      std::cout << "pop: " << stack_pop(s) << '\n';
      stack_each(s, [](int v) { std::cout << "each: " << v << '\n'; });
      stack_free(s);
  }
  ```

### W3-Q14
- subtopic: ST16
- type: explain
- difficulty: 2
- question: Your header `cfg.h` contains include guards, `namespace cfg { int load(); }` and `#define CFG_VERSION 3`, which client code uses in `#if CFG_VERSION >= 3`. A teammate proposes turning it into a C++20 named module (`export module cfg;`) and replacing `#include "cfg.h"` with `import cfg;`. Explain (a) what happens to `CFG_VERSION` for the importers and how to keep the version available, (b) whether the module makes `namespace cfg` unnecessary, and (c) where the module's own `#include <cstdio>` (needed by its implementation) must go.

### W3-Q15
- subtopic: ST17
- type: exercise
- difficulty: 2
- language: cpp
- question: Port this pthread producer/consumer to standard C++: `std::thread`, `std::mutex`, `std::condition_variable` with a **predicate** wait, `std::lock_guard`/`std::unique_lock` (no bare `lock()`/`unlock()`), and a `std::queue<int>`. The producer pushes 1…5 and then sets `done`; the consumer drains the queue, summing the values. Join both threads, then print from `main` only.
  ```c
  /* consumer */
  pthread_mutex_lock(&m);
  for (;;) {
      while (count == 0 && !done) pthread_cond_wait(&cv, &m);
      while (count > 0) { sum += pop(); ++consumed; }
      if (done) break;
  }
  pthread_mutex_unlock(&m);
  /* producer: for i in 1..5 { lock; push(i); unlock; signal; }  lock; done = 1; unlock; signal; */
  ```
- starter:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <queue>
  #include <thread>

  int main() {
      std::mutex m;
      std::condition_variable cv;
      std::queue<int> q;
      bool done = false;
      int sum = 0;
      int consumed = 0;
      // TODO: consumer and producer threads; join both
      std::cout << "consumed " << consumed << " items\n";
      std::cout << "sum = " << sum << '\n';
  }
  ```

### W3-Q16
- subtopic: ST17
- type: mcq
- difficulty: 1
- question: Your C code keeps per-thread scratch data with `pthread_key_create` / `pthread_getspecific`. What is the standard C++ replacement?
- options: A) A `thread_local` variable B) `std::call_once` with a `std::once_flag` C) A `volatile` global D) A `std::atomic` global

### W3-Q17
- subtopic: ST17
- type: explain
- difficulty: 3
- question: Two bank balances are `std::atomic<int> a{100}, b{0};`. A transfer thread runs `a -= 10; b += 10;` in a loop, and an auditor thread repeatedly checks `if (a + b != 100) alarm();`. The alarm fires occasionally although "everything is atomic". Explain why, contrast with what a C programmer might try (`volatile`), and give a correct design with code for both the transfer and the audit.

### W3-Q18
- subtopic: ST07
- type: short
- difficulty: 1
- question: Which standard function creates a `std::unique_ptr<Widget>` owning a new `Widget` without writing `new` yourself? (Name the function.)

### W3-Q19
- subtopic: ST10
- type: short
- difficulty: 2
- question: What does this program print?
  ```cpp
  #include <iostream>

  struct Step {
      int v;
      Step& operator++() { v += 10; return *this; }
      Step operator++(int) { Step old = *this; v += 1; return old; }
  };

  int main() {
      Step s{0};
      Step a = s++;
      Step b = ++s;
      std::cout << a.v << ' ' << b.v << ' ' << s.v << '\n';
  }
  ```

### W3-Q20
- subtopic: ST12
- type: true-false
- difficulty: 2
- question: If a polymorphic `Base` has a public **non-virtual** destructor, `std::unique_ptr<Base> p = std::make_unique<Derived>();` still destroys the `Derived` correctly, because `make_unique` remembers the real type.

## Answer Key

### W3-Q1
- answer: value_or
- accept: value_or | port.value_or | value_or() | std::optional::value_or
- grading: 1 = `value_or` (e.g. `port.value_or(8080)`) [S027]. 0 = `value` (throws when empty), `operator*` (UB when empty).

### W3-Q2
- expected:
  ```
  release file
  port 8080
  release file
  error: bad port: 80x
  release file
  error: port out of range: 70000
  ```
- solution:
  ```cpp
  #include <initializer_list>
  #include <iostream>
  #include <stdexcept>
  #include <string>
  #include <utility>

  struct ConfigError : std::runtime_error {
      using std::runtime_error::runtime_error;
  };

  class Guard {
  public:
      explicit Guard(std::string name) : name_{std::move(name)} {}
      ~Guard() { std::cout << "release " << name_ << '\n'; }
      Guard(const Guard&) = delete;
      Guard& operator=(const Guard&) = delete;
  private:
      std::string name_;
  };

  int parse_port(const std::string& s) {
      if (s.empty()) throw ConfigError("bad port: (empty)");
      long value = 0;
      for (char ch : s) {
          if (ch < '0' || ch > '9') throw ConfigError("bad port: " + s);
          value = value * 10 + (ch - '0');
          if (value > 65535) throw ConfigError("port out of range: " + s);
      }
      if (value == 0) throw ConfigError("port out of range: " + s);
      return static_cast<int>(value);
  }

  int load(const std::string& text) {
      Guard file{"file"};
      return parse_port(text);          // Guard is released on both paths
  }

  int main() {
      for (const char* text : {"8080", "80x", "70000"}) {
          try {
              const int port = load(text);   // call before printing, so output order is fixed
              std::cout << "port " << port << '\n';
          } catch (const ConfigError& e) {
              std::cout << "error: " << e.what() << '\n';
          }
      }
  }
  ```
- answer: A purpose-designed exception type (E.14) carries the reason and cannot be silently ignored like `last_error` [S001, S005]; throw by value, catch by `const&` (no slicing) [S005]; the `Guard` destructor runs during unwinding, so cleanup needs no `finally` and no manual release on the error path [S005, S006].
- grading: 1 = derived exception type, throw on each error, catch by reference, RAII guard, output matches; 0.5 = output matches but throws a string literal / catches `std::exception` by value, or cleans up manually; 0 = keeps the global error code or wrong output.

### W3-Q3
- answer: Model answer (other choices earn full marks when justified with the criteria): (a) **Exceptions** — the failure is rare, must travel through ten frames to a handler that can show a message, and RAII cleans up every frame on the way; this is the case S004/S005 recommend exceptions for, and the non-throwing path costs nearly nothing [S005]. Counter-argument: a value-based result makes the failure visible in every signature (S001 E.25–E.28/S014 view), at the cost of propagating it by hand through ten layers. (b) **`std::optional<Pixel>`** — "no pixel" is an expected, common outcome, not an error; exceptions are not for normal control flow (E.3) [S001], throwing millions of times would be expensive [S005], and the caller does not need a reason, which is exactly where `optional` fits [S027]. (c) **Error codes (or a value-or-error result converted to a code)** at the `extern "C"` boundary — C cannot catch C++ exceptions, so the wrapper must catch everything and translate it into a return code / status out-parameter; internally the library may still use exceptions or `expected` [S014, S001]. Mention of `std::expected` as the C++23 option when the reason is needed without exceptions is a plus [S014].
- grading: 1 = a reasoned choice for each of (a)–(c) using ≥ 2 criteria and at least one acknowledged counter-argument; 0.5 = reasonable choices with thin justification, or one case unjustified; 0 = one policy "for everything" with no reasons, or exceptions propagated into C.

### W3-Q4
- answer: B
- grading: 1 = B — `std::variant` always knows which alternative it holds; `std::get` with the wrong type throws `std::bad_variant_access` [S027]. C is the C-union habit (unchecked; the misconception "unions are fine for variant data") [S004]; A and D are false (the check is at run time).

### W3-Q5
- answer: C
- grading: 1 = C — only `const_cast` adds or removes `const`/`volatile` [S031]. B is the misconception "`reinterpret_cast` can strip const" — it cannot [S011]; `static_cast` cannot either [S031].

### W3-Q6
- expected:
  ```
  clicks: 2
  key: q
  not a key
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <typeinfo>
  #include <vector>

  struct Event { virtual ~Event() = default; };
  struct Click : Event { Click(int px, int py) : x{px}, y{py} {} int x, y; };
  struct Key : Event { explicit Key(char ch) : c{ch} {} char c; };

  int count_clicks(const std::vector<std::unique_ptr<Event>>& events) {
      int n = 0;
      for (const auto& e : events)
          if (dynamic_cast<const Click*>(e.get()) != nullptr) ++n;
      return n;
  }

  char key_of(const Event& e) {
      return dynamic_cast<const Key&>(e).c;   // throws std::bad_cast if e is not a Key
  }

  int main() {
      std::vector<std::unique_ptr<Event>> events;
      events.push_back(std::make_unique<Click>(1, 2));
      events.push_back(std::make_unique<Key>('q'));
      events.push_back(std::make_unique<Click>(3, 4));
      std::cout << "clicks: " << count_clicks(events) << '\n';
      std::cout << "key: " << key_of(*events[1]) << '\n';
      try {
          const char k = key_of(*events[0]);
          std::cout << "key: " << k << '\n';
      } catch (const std::bad_cast&) {
          std::cout << "not a key\n";
      }
  }
  ```
- answer: `dynamic_cast` checks the dynamic type at run time (the hierarchy is polymorphic thanks to the virtual destructor): the pointer form yields `nullptr` on mismatch, the reference form throws `std::bad_cast` [S031]. A C cast or `static_cast` would perform an unchecked downcast — UB when the object is not really a `Key`/`Click` [S031].
- grading: 1 = pointer form with null test, reference form + `std::bad_cast` caught by reference, output matches; 0.5 = output matches but uses `static_cast`/type fields somewhere; 0 = C-style casts or wrong output.

### W3-Q7
- answer: (1) `static_cast<int>(len)` — a numeric conversion the compiler can check; better still keep `std::size_t` and avoid the cast (ES.48) [S001, S031]. (2) `const_cast<char*>(name.c_str())` is legal *only because* `print_legacy` never writes — writing through it would be UB; the better fix is a const-correct API (`const char*`) or passing a modifiable copy (`std::vector<char>`/`std::string` copy) (ES.50) [S001, S031]. The C cast removes `const` silently. (3) `dynamic_cast<Circle*>(shape)` and test for `nullptr` (or, better, a virtual function so no cast is needed); the C cast acts as an unchecked `static_cast` downcast, so if `shape` is a `Square` reading `r` is UB [S031]. (4) `reinterpret_cast<const unsigned char*>(&f)` — viewing any object as `unsigned char` is allowed by the aliasing rule, so this one is fine; the named cast just makes it greppable and stops it from silently dropping `const` [S011, S031]. General point: a C cast tries `const_cast`, `static_cast`, `reinterpret_cast` and combinations and takes the first that compiles, so it can hide a const removal or reinterpretation; `-Wold-style-cast` finds them [S031, S032].
- grading: 1 = correct cast/alternative and risk for all four, incl. (2) "only legal if never written" and (4) "unsigned char access is allowed"; 0.5 = three of four correct; 0 = two or fewer, or `static_cast` for (3) without a check.

### W3-Q8
- answer: True
- grading: 1 = True — `char`, `unsigned char` and `std::byte` may alias any object, which is how byte dumps and endianness checks are written legally [S011]. 0 = False.

### W3-Q9
- expected:
  ```
  1: sign=0 exp=127
  2: sign=0 exp=128
  0.5: sign=0 exp=126
  -8: sign=1 exp=130
  ```
- solution:
  ```cpp
  #include <bit>
  #include <cstdint>
  #include <iostream>
  #include <limits>

  static_assert(std::numeric_limits<float>::is_iec559, "IEEE-754 float required");
  static_assert(sizeof(float) == sizeof(std::uint32_t), "32-bit float required");

  void show(float f) {
      const auto bits = std::bit_cast<std::uint32_t>(f);
      const std::uint32_t sign = bits >> 31;
      const std::uint32_t exponent = (bits >> 23) & 0xFFu;
      std::cout << f << ": sign=" << sign << " exp=" << exponent << '\n';
  }

  int main() {
      show(1.0f);
      show(2.0f);
      show(0.5f);
      show(-8.0f);
  }
  ```
- answer: `std::bit_cast<std::uint32_t>(f)` (or `std::memcpy` into a `std::uint32_t`) copies the object representation instead of reading an inactive union member, which is UB in C++ even though C allows it and many compilers tolerate it [S011].
- grading: 1 = `bit_cast`/`memcpy`, static_asserts present, output matches; 0.5 = output matches but still uses a union or `reinterpret_cast` (UB that happens to work); 0 = wrong output / doesn't compile.

### W3-Q10
- answer: C
- grading: 1 = C — strict-aliasing violations are not among the checks ASan/UBSan perform; sanitizers find only what they instrument [S018], and `-Wstrict-aliasing` is only a heuristic [S019]. A and D are ASan's core findings, B is a UBSan check — on executed paths they would have been reported [S018].

### W3-Q11
- answer: In C++ an object's lifetime starts only when it is initialised; `malloc` returns raw storage, so there is no `Node` and no `std::string` in it. `n->name = "first"` calls `std::string::operator=` on an object that was never constructed (its internal pointer/size are garbage) — UB, hence the random crashes [S011]. In C, `char name[32]` has no constructor, so bytes were enough. C++20's implicit-lifetime rule lets *some* simple types (no user-provided constructors/destructors, like the C struct with `char name[32]`) come into existence implicitly in malloc'd storage, but a type with a `std::string` member is not such a type, so it still needs a real construction [S011]. Correct alternatives: `auto n = std::make_unique<Node>(Node{"first", nullptr});` / `new Node{...}` (constructs, and `delete` destroys), or better a container (`std::list<std::string>`, `std::vector`) instead of a hand-made list [S011, S007]; placement `new` into the malloc'd block is possible but then you must call the destructor yourself and free with `free` [S011].
- grading: 1 = "storage ≠ object / no constructor ran" + implicit-lifetime limits (a `std::string` member disqualifies) + two valid alternatives; 0.5 = UB explained but implicit-lifetime point missing or only one alternative; 0 = claims it's fine because the size is right.

### W3-Q12
- answer: B
- grading: 1 = B — a C++17 `inline` variable may be defined in every translation unit that includes the header and still denotes one entity [S013]. A gives multiple-definition link errors; C (and a plain `constexpr`/`const` at namespace scope) gives each translation unit its own private copy, not one shared object [S020, S013]; D only changes linkage naming and still defines the array in every file [S012].

### W3-Q13
- expected:
  ```
  pop: 30
  each: 10
  each: 20
  ```
- solution:
  ```cpp
  #include <iostream>
  #include <memory>
  #include <vector>

  struct stack_h { std::vector<int> items; };

  extern "C" {

  stack_h* stack_new() { return std::make_unique<stack_h>().release(); }

  void stack_push(stack_h* s, int v) { s->items.push_back(v); }

  int stack_pop(stack_h* s) {
      const int v = s->items.back();
      s->items.pop_back();
      return v;
  }

  void stack_each(stack_h* s, void (*cb)(int)) {
      for (int v : s->items) cb(v);
  }

  void stack_free(stack_h* s) {
      std::unique_ptr<stack_h> owner{s};   // adopts and deletes the handle
  }

  }  // extern "C"

  int main() {
      stack_h* s = stack_new();
      stack_push(s, 10);
      stack_push(s, 20);
      stack_push(s, 30);
      std::cout << "pop: " << stack_pop(s) << '\n';
      stack_each(s, [](int v) { std::cout << "each: " << v << '\n'; });
      stack_free(s);
  }
  ```
- answer: `extern "C"` gives the functions C linkage (unmangled names, so they cannot be overloaded) but their bodies are ordinary C++ and may use `std::vector` [S012]. C sees only an incomplete `struct stack_h`, so the C++ type never has to be laid out for C; the wrappers translate between the C handle and the C++ object [S002, S001 CPL.3]. A captureless lambda converts to a plain function pointer, so it can be the C callback [S009].
- grading: 1 = all five functions in `extern "C"`, opaque handle, no naked `new`/`delete` (or justified), captureless lambda callback, output matches; 0.5 = output matches but uses naked `new`/`delete` or exposes `std::vector` in the C header; 0 = doesn't compile / wrong output.

### W3-Q14
- answer: (a) Named modules do not export macros: after `import cfg;` the importer does not see `CFG_VERSION`, so `#if CFG_VERSION >= 3` silently takes the "not defined" (0) branch [S013]. Keep the macro in a small ordinary header that clients still `#include` (alongside `import cfg;`), or replace it with an exported `constexpr int version = 3;` and an `if constexpr`/normal test where a preprocessor test is not needed. (b) No — modules and namespaces are orthogonal: a module controls what is visible/exported, a namespace still controls names, so `namespace cfg` should stay [S013]. (c) In the **global module fragment** — `module;` followed by `#include <cstdio>` *before* `export module cfg;` — so the legacy header is not attached to the module [S013].
- grading: 1 = all three parts; 0.5 = two parts; 0 = claims `import` behaves like `#include` for macros and modules replace namespaces.

### W3-Q15
- expected:
  ```
  consumed 5 items
  sum = 15
  ```
- solution:
  ```cpp
  #include <condition_variable>
  #include <iostream>
  #include <mutex>
  #include <queue>
  #include <thread>

  int main() {
      std::mutex m;
      std::condition_variable cv;
      std::queue<int> q;
      bool done = false;
      int sum = 0;
      int consumed = 0;

      std::thread consumer([&] {
          std::unique_lock<std::mutex> lk(m);
          for (;;) {
              cv.wait(lk, [&] { return !q.empty() || done; });
              while (!q.empty()) {
                  sum += q.front();
                  q.pop();
                  ++consumed;
              }
              if (done) break;
          }
      });

      std::thread producer([&] {
          for (int i = 1; i <= 5; ++i) {
              {
                  std::lock_guard<std::mutex> lk(m);
                  q.push(i);
              }
              cv.notify_one();
          }
          {
              std::lock_guard<std::mutex> lk(m);
              done = true;
          }
          cv.notify_one();
      });

      producer.join();
      consumer.join();
      std::cout << "consumed " << consumed << " items\n";
      std::cout << "sum = " << sum << '\n';
  }
  ```
- answer: `cv.wait(lk, pred)` re-checks the condition after every wake-up (spurious wake-ups, notifications sent before the wait) — the `while` loop of the C code built into the call [S024]; `done` and the queue are only modified under the mutex [S024]; RAII locks replace lock/unlock pairs (CP.20) [S001]; results are printed after `join()`, so the output is deterministic.
- grading: 1 = predicate wait, all shared state touched under the mutex, RAII locks, both threads joined, output matches; 0.5 = output matches but `wait` without predicate, or `done` set without the mutex; 0 = data race on the queue, missing join, or wrong output.

### W3-Q16
- answer: A
- grading: 1 = A — `thread_local` replaces `pthread_key_create`/`pthread_getspecific` [S024]. B replaces `pthread_once`; C (`volatile`) is not synchronisation at all [S001 CP.8]; D gives one shared variable, not one per thread.

### W3-Q17
- answer: Each atomic makes only its *own* operations indivisible; the pair update `a -= 10; b += 10;` is two separate atomic operations, and the auditor's `a + b` is two separate loads. The auditor can run between them and see 90 + 0 — atomicity is per object, not across variables [S015]. A C programmer's `volatile` is worse: it is not synchronisation at all, so concurrent access is still a data race and UB (CP.8) [S001]. Correct design: protect the invariant with one mutex (or two mutexes locked together with `std::scoped_lock`, which avoids lock-order deadlocks) and make the balances plain `int`s guarded by it:
  ```cpp
  std::mutex m; int a = 100, b = 0;
  void transfer() { std::lock_guard<std::mutex> lk(m); a -= 10; b += 10; }
  bool audit()    { std::lock_guard<std::mutex> lk(m); return a + b == 100; }
  ```
  [S001 CP.20/CP.21, S006].
- grading: 1 = per-object atomicity explanation + `volatile` is not synchronisation + mutex-protected transfer *and* audit; 0.5 = correct explanation but locks only the transfer (audit still reads unlocked), or fix without explanation; 0 = suggests `volatile` or "make it more atomic".

### W3-Q18
- answer: std::make_unique
- accept: std::make_unique | make_unique | std::make_unique<Widget> | std::make_unique<Widget>()
- grading: 1 = `std::make_unique` (ES.60/R.11: no naked `new`) [S001, S007]. 0 = `std::make_shared` (creates a `shared_ptr`), `new`.

### W3-Q19
- answer: 0 11 11
- accept: 0 11 11
- grading: 1 = `0 11 11`. `s++` calls `operator++(int)`, which returns the *old* value (0) and adds 1 (s = 1); `++s` calls `operator++()`, adding 10 and returning a reference to `s` (11), which `b` copies [S009]. 0 = otherwise.

### W3-Q20
- answer: False
- grading: 1 = False. `std::unique_ptr<Base>` deletes through a `Base*`; without a virtual destructor that is undefined behaviour (typically `~Derived` never runs). Give a polymorphic base a public virtual or a protected non-virtual destructor (C.35/C.127) [S001].
