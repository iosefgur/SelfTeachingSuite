---
id: L05
title: "Coroutines: the machinery and a hand-written generator"
subtopics: [ST08]
minutes: 45
prerequisites: [L01, L04]
---
# Coroutines: the machinery and a hand-written generator

A C programmer who wants a "generator" writes a struct that remembers where it stopped plus a `next()` function
that continues from there, usually with a `switch` on a state field. A C++20 coroutine lets the compiler build
that state machine for you: the function body is written as a plain loop, and `co_yield` marks the places where
it pauses. C++20 gives you only the **language machinery** (`<coroutine>`); a ready-made generator type,
`std::generator`, arrives in C++23 [S010][S019]. So today you build the machinery's parts one by one and finish
with your own `Generator<T>`, which compiles with MSVC `/std:c++20` and needs no extra flag [S019].

This lesson leans on L01 (moves, `std::exchange`, move-only types) and L04 (iterators and sentinels).

## Objectives
By the end you can:
1. **Identify** what turns a function into a coroutine and list the restrictions that follow [S010].
2. **Explain** the roles of the coroutine frame, the promise object and the `std::coroutine_handle`, and trace the
   order in which the compiler calls the promise hooks.
3. **Predict** whether a `co_await` suspends by reading the awaiter's `await_ready`.
4. **Write** generator coroutines (`co_yield`) against a given move-only `Generator<T>` wrapper and use them in a
   range-`for`.
5. **Diagnose** lifetime bugs: dangling reference parameters, double destroy, resuming a finished coroutine,
   locks held across suspension.

## Theory

### 1. What makes a function a coroutine, and what it is made of
A function is a coroutine if its body contains `co_await`, `co_yield` or `co_return` [S010]. Nothing in the
declaration says so: the caller sees an ordinary function returning some type such as `Generator<int>`. The
restrictions follow from that: a coroutine cannot use a plain `return` statement, cannot be `constexpr`, and
`main`, constructors and destructors cannot be coroutines [S010].

Every call of a coroutine creates three things [S010][S020]:
- **The coroutine frame** - state that survives suspension: copies of the parameters, the local variables that
  live across a suspension point, and the promise. It is normally heap-allocated; the compiler may elide the
  allocation, and the promise can customise it [S010].
- **The promise object** - a class *you* (the library author) write, named `promise_type`, found through the
  coroutine's return type. Its member functions are hooks that the compiler calls at fixed points [S010][S020].
- **The `std::coroutine_handle<Promise>`** - a small, **non-owning** handle to the frame, used to `resume()`,
  `destroy()`, ask `done()` and reach `promise()` [S010]. Treat it like a raw pointer: someone must call
  `destroy()` exactly once [S010][S020].

A coroutine is not a thread. It is a function that can pause and be resumed; *who* resumes it, and on which
thread, is decided by the awaiter or a scheduler, not by the keyword [S010].

▶ Check: answer **L05-Q1**.

### 2. The promise hooks and the awaiters
The compiler rewrites the coroutine body roughly like this (pseudo-code, not compiled) [S010][S020]:

```text
promise_type p;                           // lives in the frame
auto result = p.get_return_object();      // what the caller will receive
co_await p.initial_suspend();             // suspend_always = lazy start, suspend_never = eager start
try { <body> } catch (...) { p.unhandled_exception(); }
co_await p.final_suspend();               // must be noexcept
```

Inside the body, `co_yield e` means `co_await p.yield_value(e)`, and `co_return;` / `co_return e;` call
`p.return_void()` / `p.return_value(e)` [S010][S020]. Falling off the end of a coroutine whose promise has no
`return_void` is undefined behaviour [S020]. `final_suspend` must be `noexcept` [S010].

Every `co_await x` talks to an **awaiter** with three members [S010][S020]:

| Member | Question it answers |
|---|---|
| `await_ready()` | "Is the result already available?" `true` means: **do not suspend** at all. |
| `await_suspend(handle)` | Called only after suspension; decides what happens next (return to the caller, or hand the handle to someone who resumes it later). |
| `await_resume()` | Its return value is the value of the `co_await` expression. |

The standard library ships two trivial awaiters: `std::suspend_always` (`await_ready` returns `false`, so it
always suspends) and `std::suspend_never` (`await_ready` returns `true`, so it never suspends) [S010]. Which
one a hook returns is the whole difference between a lazy and an eager coroutine. An advanced form of
`await_suspend` can return another handle to resume next ("symmetric transfer"), which avoids stack growth when
coroutines resume each other [S010]; generators do not need it.

▶ Check: answer **L05-Q2**.

### 3. Anatomy of a generator
A generator is a coroutine whose promise **stores the yielded value** and suspends at every `co_yield`; the caller
holds the handle inside a wrapper type that offers `begin()`/`end()` [S010][S020]. Design decisions, each with
its reason:

1. **`initial_suspend` returns `suspend_always`** (lazy start): nothing runs until the first `begin()`, so no
   value is produced before anyone asks for it [S020].
2. **`yield_value(v)` stores `v` in the promise and returns `suspend_always`**: control goes back to the loop that
   called `resume()`, which then reads `promise().current` [S010][S020].
3. **`final_suspend` returns `suspend_always`**: after the body ends, the frame stays alive in its final state,
   so the iterator can still ask `handle.done()`. With `suspend_never` the frame would destroy itself and
   `done()` would be called on a dead handle [S010][S020].
4. **`unhandled_exception` stores `std::current_exception()`** and the wrapper rethrows it after `resume()`:
   once the coroutine has suspended, an exception from the body no longer propagates to the caller by itself
   [S020].
5. **The wrapper owns the handle and is move-only**: its destructor calls `destroy()`, so a copy would destroy
   the same frame twice [S010][S020]. The move constructor steals the handle with `std::exchange` (L01).
6. **The iterator compares with `std::default_sentinel_t`**: "end" is not a position but the condition
   `handle.done()`, exactly the iterator/sentinel split from L04. The resulting range is an *input* range: you can
   walk it only once [S019].

Example 1 below is this design in about 40 lines. Read it with the list above next to it.

▶ Check: answer **L05-Q3** (write a coroutine for the given wrapper).

### 4. Ownership, lifetime and threads
The frame lives longer than the call that created it, and that is where coroutine bugs come from [S010]:
- **By-value parameters are copied into the frame** and stay valid. **Reference parameters are not**: the frame
  stores only the reference. If the caller passed a temporary, or the referenced object dies before the
  generator is consumed, the body later reads a destroyed object [S010]. The same holds for lambda captures by
  reference in a coroutine lambda that outlives the captured locals [S010].
- **A handle must be destroyed exactly once**, and **resuming a finished coroutine is undefined** [S010][S020].
  Test `done()` before resuming. A handle converted to `bool` only tells you it is non-null, not that the
  coroutine can still run [S020].
- **If the return object is thrown away**, a wrapper without a destructor leaks the frame [S020]. Our wrapper's
  destructor makes leaking impossible, even when a `for` loop `break`s early: destroying a *suspended* coroutine
  is allowed and runs the destructors of its live locals [S010].
- **Coroutines and locks:** a coroutine may be resumed later, possibly on another thread. The C++ Core Guidelines
  rule CP.52 says: do not hold a lock across a suspension point [S013].

**Toolchain note.** `std::generator<T>` exists only in C++23 [S010][S019]. In Microsoft's STL the `<generator>`
header is gated on C++23 mode: under `/std:c++20` it defines nothing and emits warning STL4038; you need
`/std:c++latest` or `/std:c++23preview` (VS 2022 17.13 or later) [S019]. That is why this course writes its own
generator. The standard one is also move-only and an input range [S019].

▶ Check: answer **L05-Q4**.

## Worked examples
Every program is complete and compiles with C++20; press **Try it** to run and modify it.

### Example 1: a minimal `Generator<T>` and `counter(1, 5)`
```cpp
#include <coroutine>
#include <exception>
#include <iostream>
#include <iterator>
#include <utility>

template <class T>
class Generator {
public:
    struct promise_type {
        T current{};
        std::exception_ptr error;
        Generator get_return_object() {
            return Generator{std::coroutine_handle<promise_type>::from_promise(*this)};
        }
        std::suspend_always initial_suspend() noexcept { return {}; }  // lazy start
        std::suspend_always final_suspend() noexcept { return {}; }    // keep frame for done()
        std::suspend_always yield_value(T v) { current = std::move(v); return {}; }
        void return_void() noexcept {}
        void unhandled_exception() { error = std::current_exception(); }
    };
    using Handle = std::coroutine_handle<promise_type>;

    struct iterator {
        Handle h;
        const T& operator*() const { return h.promise().current; }
        iterator& operator++() { step(h); return *this; }
        bool operator==(std::default_sentinel_t) const { return h.done(); }
    };
    iterator begin() { step(h_); return iterator{h_}; }
    std::default_sentinel_t end() const noexcept { return {}; }

    explicit Generator(Handle h) : h_(h) {}
    Generator(Generator&& other) noexcept : h_(std::exchange(other.h_, {})) {}
    Generator(const Generator&) = delete;             // two owners = double destroy
    Generator& operator=(const Generator&) = delete;
    ~Generator() { if (h_) h_.destroy(); }

private:
    static void step(Handle h) {
        h.resume();
        if (h.promise().error) std::rethrow_exception(h.promise().error);
    }
    Handle h_;
};

Generator<int> counter(int from, int to) {
    for (int i = from; i <= to; ++i) co_yield i;
}

int main() {
    for (int v : counter(1, 5)) std::cout << v << ' ';
    std::cout << '\n';
}
```
Output: `1 2 3 4 5`. The range-`for` calls `begin()` (first `resume()`, runs to `co_yield 1`), reads `*it`, calls
`++it` (resume to `co_yield 2`), and so on. After `5`, the loop variable `i` reaches 6, the body falls off its end,
`return_void` and `final_suspend` run, `done()` becomes `true`, and `it == end()` stops the loop [S010][S020].
The `if (h_)` in the destructor only checks for a moved-from (null) handle; it says nothing about `done()`.

### Example 2: an infinite generator and an early `break`
```cpp
#include <coroutine>
#include <cstddef>
#include <iostream>
#include <iterator>
#include <utility>

template <class T>
class Generator {   // Example 1's wrapper, minus exception forwarding
public:
    struct promise_type {
        T current{};
        Generator get_return_object() {
            return Generator{std::coroutine_handle<promise_type>::from_promise(*this)};
        }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(T v) { current = std::move(v); return {}; }
        void return_void() noexcept {}
        void unhandled_exception() { std::terminate(); }
    };
    using Handle = std::coroutine_handle<promise_type>;
    struct iterator {
        Handle h;
        const T& operator*() const { return h.promise().current; }
        iterator& operator++() { h.resume(); return *this; }
        bool operator==(std::default_sentinel_t) const { return h.done(); }
    };
    iterator begin() { h_.resume(); return iterator{h_}; }
    std::default_sentinel_t end() const noexcept { return {}; }
    explicit Generator(Handle h) : h_(h) {}
    Generator(Generator&& o) noexcept : h_(std::exchange(o.h_, {})) {}
    Generator(const Generator&) = delete;
    Generator& operator=(const Generator&) = delete;
    ~Generator() { if (h_) h_.destroy(); }
private:
    Handle h_;
};

Generator<long long> fibonacci() {
    long long a = 0, b = 1;
    for (;;) {                       // never ends by itself
        co_yield a;
        a = std::exchange(b, a + b);
    }
}

int main() {
    std::size_t n = 0;
    for (long long f : fibonacci()) {
        std::cout << f << ' ';
        if (++n == 10) break;        // ~Generator destroys the suspended frame
    }
    std::cout << '\n';
}
```
Output: `0 1 1 2 3 5 8 13 21 34`. The infinite loop is harmless because the coroutine is lazy: each value is
computed only when the consumer asks for it [S010]. After `break`, the temporary generator is destroyed while
suspended at a `co_yield`; `destroy()` frees the frame and the locals `a` and `b` with it [S010].

### Example 3: tracing every hook, lazy versus eager start
The promise prints from each hook. Everything runs on one thread, so the order is fully deterministic.
```cpp
#include <coroutine>
#include <exception>
#include <iostream>

bool g_eager = false;

struct StartAwaiter {                        // suspend_always or suspend_never, chosen at run time
    bool eager;
    bool await_ready() const noexcept { return eager; }   // true = do not suspend
    void await_suspend(std::coroutine_handle<>) const noexcept {}
    void await_resume() const noexcept {}
};

struct Traced {
    struct promise_type {
        int current = 0;
        promise_type() { std::cout << "  promise constructed\n"; }
        ~promise_type() { std::cout << "  promise destroyed\n"; }
        Traced get_return_object() {
            std::cout << "  get_return_object\n";
            return Traced{std::coroutine_handle<promise_type>::from_promise(*this)};
        }
        StartAwaiter initial_suspend() noexcept {
            std::cout << "  initial_suspend (" << (g_eager ? "eager" : "lazy") << ")\n";
            return StartAwaiter{g_eager};
        }
        std::suspend_always yield_value(int v) noexcept {
            std::cout << "  yield " << v << '\n';
            current = v;
            return {};
        }
        void return_void() noexcept { std::cout << "  return_void\n"; }
        std::suspend_always final_suspend() noexcept { std::cout << "  final_suspend\n"; return {}; }
        void unhandled_exception() { std::terminate(); }
    };
    std::coroutine_handle<promise_type> h;
    explicit Traced(std::coroutine_handle<promise_type> handle) : h(handle) {}
    Traced(const Traced&) = delete;
    Traced& operator=(const Traced&) = delete;
    ~Traced() { std::cout << "  destroy\n"; h.destroy(); }
};

Traced two() {
    std::cout << "  body starts\n";
    co_yield 1;
    co_yield 2;
}

void run(bool eager) {
    g_eager = eager;
    std::cout << (eager ? "eager:\n" : "lazy:\n");
    Traced t = two();
    std::cout << "main: got object\n";
    for (;;) {
        std::cout << "main: resume\n";
        t.h.resume();
        if (t.h.done()) break;
        std::cout << "main: value " << t.h.promise().current << '\n';
    }
    std::cout << "main: done\n";
}

int main() {
    run(false);
    run(true);
}
```
Output (lazy part, then the lines that differ in the eager part):
```text
lazy:
  promise constructed
  get_return_object
  initial_suspend (lazy)
main: got object
main: resume
  body starts
  yield 1
main: value 1
main: resume
  yield 2
main: value 2
main: resume
  return_void
  final_suspend
main: done
  destroy
  promise destroyed
eager:
  promise constructed
  get_return_object
  initial_suspend (eager)
  body starts
  yield 1
main: got object
main: resume
  yield 2
main: value 2
...                      (then the same last six lines as in the lazy run)
```
Read it against Section 2: the promise exists before `get_return_object`, and `initial_suspend` runs before any
line of the body [S010][S020]. In eager mode the body runs *inside the call* `two()` up to `co_yield 1`, so the
first value is produced before the caller asked; this consumer loop, written for a lazy coroutine, never sees `1`.
That is the practical reason generators start lazily. The frame (and the promise in it) dies only in `destroy()`,
because `final_suspend` suspended [S010].

### Example 4: a dangling reference parameter and its fix
The broken version, as a fragment (do not run it; the behaviour is undefined):
```text
Generator<char> chars(const std::string& s) {   // frame stores only the reference
    for (char c : s) co_yield c;
}
auto g = chars(std::string("abc"));   // the temporary string dies at the end of this line
for (char c : g) std::cout << c;      // body starts now and reads the destroyed string: UB
```
Because the generator is lazy, the body has not read a single character when the temporary dies [S010]. The fix
is to take the parameter **by value**: the copy (or moved-in string) lives in the frame [S010].
```cpp
#include <coroutine>
#include <iostream>
#include <iterator>
#include <string>
#include <utility>

template <class T>
class Generator {   // same wrapper as Example 2
public:
    struct promise_type {
        T current{};
        Generator get_return_object() {
            return Generator{std::coroutine_handle<promise_type>::from_promise(*this)};
        }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(T v) { current = std::move(v); return {}; }
        void return_void() noexcept {}
        void unhandled_exception() { std::terminate(); }
    };
    using Handle = std::coroutine_handle<promise_type>;
    struct iterator {
        Handle h;
        const T& operator*() const { return h.promise().current; }
        iterator& operator++() { h.resume(); return *this; }
        bool operator==(std::default_sentinel_t) const { return h.done(); }
    };
    iterator begin() { h_.resume(); return iterator{h_}; }
    std::default_sentinel_t end() const noexcept { return {}; }
    explicit Generator(Handle h) : h_(h) {}
    Generator(Generator&& o) noexcept : h_(std::exchange(o.h_, {})) {}
    Generator(const Generator&) = delete;
    Generator& operator=(const Generator&) = delete;
    ~Generator() { if (h_) h_.destroy(); }
private:
    Handle h_;
};

Generator<char> chars(std::string s) {   // by value: the frame owns the string
    for (char c : s) co_yield c;
}

int main() {
    auto g = chars(std::string("abc"));  // the temporary is moved into the frame
    for (char c : g) std::cout << c << '-';
    std::cout << '\n';
}
```
Output: `a-b-c-`. Rule of thumb: coroutine parameters by value unless you can prove the referenced object
outlives the whole iteration [S010].

### Example 5 (preview): the same counter with `std::generator`
C++23 preview, not compiled here: under MSVC it needs `/std:c++latest` or `/std:c++23preview` [S019].
```text
// C++23 preview, not compiled
#include <generator>
#include <iostream>

std::generator<int> counter(int from, int to) {
    for (int i = from; i <= to; ++i) co_yield i;
}

int main() {
    for (int v : counter(1, 5)) std::cout << v << ' ';
}
```
The coroutine body is identical; only the wrapper changes. `std::generator` is a move-only input range and works
with range adaptors such as `views::take`, so the hand-written type from Example 1 becomes unnecessary once your
toolchain targets C++23 [S010][S019].

## Common misconceptions
- **"`co_await` starts a thread."** It suspends the current function (or not, see `await_ready`); where it
  resumes is the awaiter's decision. No thread is created by the keyword [S010].
- **"The generator object can be copied."** It owns the frame through a non-owning handle; two copies would both
  call `destroy()`. It must be move-only [S010][S020].
- **"`final_suspend` can return `suspend_never` in a generator."** Then the frame destroys itself when the body
  ends, and the iterator's `done()` check uses a dead handle [S010][S020].
- **"The frame keeps referenced arguments alive."** Only by-value parameters are copied into the frame; references
  and reference captures can dangle [S010].
- **"A non-null handle means the coroutine can still be resumed."** Ask `done()`; resuming a finished coroutine
  is undefined [S020].
- **"A coroutine promise is related to `std::promise`."** They are unrelated: `std::promise` belongs to the
  futures library (L11) [S020].

## Summary
- A function is a coroutine because its body uses `co_await`, `co_yield` or `co_return`; C++20 supplies the
  machinery, C++23 adds `std::generator` [S010][S019].
- Frame (state), promise (hooks you write) and handle (non-owning pointer) are the three parts; the handle must be
  destroyed exactly once [S010][S020].
- `co_await` suspends only if `await_ready()` returns `false`; `suspend_always`/`suspend_never` choose lazy or
  eager behaviour [S010].
- A generator: lazy start, `yield_value` stores the value, `final_suspend` suspends so `done()` stays valid, a
  move-only wrapper destroys the frame, iteration ends at a `default_sentinel_t` [S010][S020].
- Take coroutine parameters by value, never resume a finished coroutine, and never hold a lock across a suspension
  point (CP.52) [S010][S013].

## Check questions

### L05-Q1
- subtopic: ST08
- type: mcq
- difficulty: 1
- question: Which property makes a C++20 function a coroutine?
- options: A) Its return type is `std::coroutine_handle<>` B) Its body contains `co_await`, `co_yield` or `co_return` C) It is declared in a file that includes `<coroutine>` D) It is called from inside another coroutine
- answer: B
- hint: Look inside the function, not at its declaration.
- grading: 1 = B. 0 otherwise. A coroutine's return type is an ordinary class type (for example `Generator<int>`) whose nested `promise_type` the compiler looks up; neither the header nor the caller matters [S010].

### L05-Q2
- subtopic: ST08
- type: true-false
- difficulty: 2
- question: "`co_await expr;` always suspends the coroutine at that point."
- answer: False
- hint: Which awaiter member is asked first, and what does a `true` answer mean?
- grading: 1 = False. The compiler first calls the awaiter's `await_ready()`; if it returns `true` the coroutine continues without suspending (for example `co_await std::suspend_never{}`) [S010][S020]. 0 = True.

### L05-Q3
- subtopic: ST08
- type: exercise
- difficulty: 2
- language: cpp
- question: The starter contains the complete `Generator<T>` from Example 1. Replace the stub `range` with a generator coroutine that yields `a`, `a + step`, `a + 2*step`, ... while the value is less than `b`. Do not change `main` or the wrapper. The program must print the line shown.
- starter:
  ```cpp
  #include <coroutine>
  #include <exception>
  #include <iostream>
  #include <iterator>
  #include <utility>

  template <class T>
  class Generator {
  public:
      struct promise_type {
          T current{};
          std::exception_ptr error;
          Generator get_return_object() {
              return Generator{std::coroutine_handle<promise_type>::from_promise(*this)};
          }
          std::suspend_always initial_suspend() noexcept { return {}; }
          std::suspend_always final_suspend() noexcept { return {}; }
          std::suspend_always yield_value(T v) { current = std::move(v); return {}; }
          void return_void() noexcept {}
          void unhandled_exception() { error = std::current_exception(); }
      };
      using Handle = std::coroutine_handle<promise_type>;

      struct iterator {
          Handle h;
          const T& operator*() const { return h.promise().current; }
          iterator& operator++() { step(h); return *this; }
          bool operator==(std::default_sentinel_t) const { return h.done(); }
      };
      iterator begin() { step(h_); return iterator{h_}; }
      std::default_sentinel_t end() const noexcept { return {}; }

      explicit Generator(Handle h) : h_(h) {}
      Generator(Generator&& other) noexcept : h_(std::exchange(other.h_, {})) {}
      Generator(const Generator&) = delete;
      Generator& operator=(const Generator&) = delete;
      ~Generator() { if (h_) h_.destroy(); }

  private:
      static void step(Handle h) {
          h.resume();
          if (h.promise().error) std::rethrow_exception(h.promise().error);
      }
      Handle h_;
  };

  Generator<int> range(int a, int b, int step) {
      // TODO: yield a, a + step, ... while the value is < b
      (void)a; (void)b; (void)step;
      co_return;
  }

  int main() {
      bool first = true;
      for (int v : range(0, 10, 3)) {
          if (!first) std::cout << ' ';
          std::cout << v;
          first = false;
      }
      std::cout << '\n';
  }
  ```
- expected:
  ```
  0 3 6 9
  ```
- solution:
  ```cpp
  #include <coroutine>
  #include <exception>
  #include <iostream>
  #include <iterator>
  #include <utility>

  template <class T>
  class Generator {
  public:
      struct promise_type {
          T current{};
          std::exception_ptr error;
          Generator get_return_object() {
              return Generator{std::coroutine_handle<promise_type>::from_promise(*this)};
          }
          std::suspend_always initial_suspend() noexcept { return {}; }
          std::suspend_always final_suspend() noexcept { return {}; }
          std::suspend_always yield_value(T v) { current = std::move(v); return {}; }
          void return_void() noexcept {}
          void unhandled_exception() { error = std::current_exception(); }
      };
      using Handle = std::coroutine_handle<promise_type>;

      struct iterator {
          Handle h;
          const T& operator*() const { return h.promise().current; }
          iterator& operator++() { step(h); return *this; }
          bool operator==(std::default_sentinel_t) const { return h.done(); }
      };
      iterator begin() { step(h_); return iterator{h_}; }
      std::default_sentinel_t end() const noexcept { return {}; }

      explicit Generator(Handle h) : h_(h) {}
      Generator(Generator&& other) noexcept : h_(std::exchange(other.h_, {})) {}
      Generator(const Generator&) = delete;
      Generator& operator=(const Generator&) = delete;
      ~Generator() { if (h_) h_.destroy(); }

  private:
      static void step(Handle h) {
          h.resume();
          if (h.promise().error) std::rethrow_exception(h.promise().error);
      }
      Handle h_;
  };

  Generator<int> range(int a, int b, int step) {
      for (int i = a; i < b; i += step) co_yield i;
  }

  int main() {
      bool first = true;
      for (int v : range(0, 10, 3)) {
          if (!first) std::cout << ' ';
          std::cout << v;
          first = false;
      }
      std::cout << '\n';
  }
  ```
- answer: A loop with `co_yield`: `for (int i = a; i < b; i += step) co_yield i;`. Falling off the end is fine because the promise has `return_void` [S020]. The parameters are `int`s taken by value, so the frame holds its own copies [S010].
- grading: 1 = prints `0 3 6 9`, uses `co_yield` inside the coroutine, wrapper and `main` unchanged. 0.5 = correct output but builds a container first (for example a `std::vector`) and yields from it, or changes `main`. 0 = does not compile, wrong output, or is not a coroutine.

### L05-Q4
- subtopic: ST08
- type: explain
- difficulty: 2
- question: In Example 1, `Generator<T>` deletes its copy constructor and copy assignment but provides a move constructor. Explain what would go wrong if the class were copyable with the compiler-generated copy, and why moving is safe.
- answer: The wrapper owns the coroutine frame through a `std::coroutine_handle`, which is a non-owning, pointer-like handle; the wrapper's destructor calls `destroy()`. A member-wise copy would give two wrappers the same handle, so the frame would be destroyed twice (undefined behaviour), and one copy could resume a frame the other already finished or destroyed [S010][S020]. The move constructor transfers the handle with `std::exchange(other.h_, {})`, leaving the source null; the destructor checks for null, so exactly one object destroys the frame [S020]. This is the same single-owner rule as `std::unique_ptr` (L01/L02).
- hint: What does the destructor do, and how many objects would hold the same handle after a copy?
- grading: 1 = names double `destroy()` (or use after destroy) caused by two owners of one non-owning handle AND explains that the move nulls the source so only one destructor destroys. 0.5 = only one of the two parts, or "it is like `unique_ptr`" without the double-destroy reason. 0 = performance argument only ("copying is slow") or wrong reason.
