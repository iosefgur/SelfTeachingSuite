---
id: L07
title: "API design and structural patterns"
subtopics: [ST13, ST15]
minutes: 45
prerequisites: [L02, L06]
---
# API design and structural patterns

An interface is a contract that outlives its implementation. `cpp-for-c-programmers` taught you RAII and smart
pointers; today you use them to make a function signature *say* who owns what, add types that stop argument
mix-ups, choose how errors cross the boundary, and hide implementation details with pimpl. The second half covers
the four structural patterns that wrap one object in another: adapter, decorator, bridge and proxy.

## Objectives
By the end you can:
1. **Read and write** signatures that express ownership: non-owning raw pointer/reference, sink `unique_ptr`, shared `shared_ptr`.
2. **Apply** strong types so that swapped arguments fail to compile.
3. **Compare** two error contracts (throwing vs errors-as-values with `std::variant`) and choose `noexcept` where a function cannot fail.
4. **Implement** pimpl with `std::unique_ptr<Impl>` and explain where the destructor must be defined.
5. **Distinguish** adapter, decorator, bridge and proxy by intent, and implement a decorator stack.

## Theory

### Ownership in signatures
The C++ Core Guidelines make the parameter type carry the lifetime contract [S013]:

| Signature | Meaning | Rule |
|---|---|---|
| `void draw(const Shape& s)` / `void draw(const Shape* s)` | borrows; caller keeps ownership (pointer form: may be null) | R.3, I.11 |
| `void adopt(std::unique_ptr<Shape> s)` | **sink**: takes ownership | R.20, I.11 |
| `void share(std::shared_ptr<Shape> s)` | will keep a share of the lifetime | R.20, R.30 |
| `std::unique_ptr<Shape> make()` | gives ownership to the caller | R.20, I.11 |

A raw pointer or reference is **non-owning**; ownership is never transferred through `T*` or `T&` (R.3, I.11)
[S013]. Use `unique_ptr`/`shared_ptr` to own (R.20), and take smart pointers as parameters **only** when the
function's job involves the lifetime (R.30) [S013]. A function that merely uses an object should take `T&` or
`const T&`, not `const std::shared_ptr<T>&`: otherwise it forces every caller to own the object through a
`shared_ptr`, and copying a `shared_ptr` costs atomic reference-count updates. R.37 adds a subtle trap: do not pass a
pointer or reference obtained from an aliased smart pointer (for example a global `shared_ptr` that the callee might
reset), because the object can die while you use it; take a local copy of the `shared_ptr` first [S013]. Give the
result of an allocation to its owner at once (R.1, R.12) [S013].

▶ Check: L07-Q1.

### Strong types and error contracts
**I.4: make interfaces precisely and strongly typed** [S013]. `double speed(double meters, double seconds)` accepts
`speed(t, d)` silently. Small wrapper structs with **explicit** constructors (`Meters`, `Seconds`) cost nothing at
run time but turn the swap into a compile error [S013]. I.1 and I.2 add: make every input explicit and avoid
non-const globals, so a reader sees all of a function's dependencies in its signature [S013].
A generic wrapper generalises the idea: `NamedType<double, struct MetersTag>` stores a value, exposes `get()` and has an
**explicit** constructor; the unused tag parameter (a *phantom type*) makes each instantiation a distinct type, which
a plain `using Meters = double;` alias does not [S027].

The **error contract** is part of the interface too. E.2: throw an exception to signal that a function cannot do its
job [S013]; E.12: mark a function `noexcept` when it cannot throw or when throwing is unacceptable, remembering that
an exception escaping a `noexcept` function calls `std::terminate` [S013][S015]. Which guarantee a function gives
(no-throw, strong, basic: L02) belongs in its documentation [S015]. An alternative is **errors as values**: return
`std::variant<T, Error>` and let the caller `visit` it, so the failure path is visible in the type and cannot be
ignored by accident [S005]. C++23 standardises this shape as `std::expected<T, E>` (preview only here) [S005]:

```text
// C++23 preview, not compiled
std::expected<int, ParseError> parse_port(std::string_view s);
```

Exceptions suit errors the immediate caller cannot handle; error values suit expected, local failures such as
parsing user input [S005][S015].

▶ Check: L07-Q3.

### Pimpl: a compilation firewall
C++ callers must see a class's size, layout and all its members, including private ones, so editing a private member
forces every file that includes the header to recompile [S014]. The **pimpl** idiom moves the private part into a
forward-declared `struct Impl` held by `std::unique_ptr<Impl>`; the header then shows only the public interface and
needs fewer `#include`s. Sutter reports build times roughly halved in one project after applying it to a few widely
included classes [S014].

The rule that trips everyone: `unique_ptr<Impl>`'s deleter needs `Impl` to be **complete** where it is
instantiated. If the destructor is implicit or `= default` *in the header*, it is generated where `Impl` is still
incomplete and the build fails. **Declare** the destructor (and the move operations) in the header and **define**
them, even as `= default`, in the `.cpp` after `Impl` is defined [S014]. You also decide what goes into `Impl`
(private data only, all private members, or everything) [S014].

Pimpl is not free: one extra heap allocation per object and one extra indirection per access, and copying needs a
hand-written deep copy [S014]. Library authors also use it for **ABI stability**: private members affect object size and
layout, so hiding them in `Impl` lets a library change its implementation without breaking ABI-compatible clients
[S026]. This holds only while the public class itself (its size, virtual functions, inline functions) stays unchanged
[S026].

▶ Check: L07-Q2.

### Structural patterns: one object wrapping another
Four GoF structural patterns all put one object in front of another; they differ in **intent** [S004][S006]:

- **Adapter** converts an existing interface into the one a client expects, for example a C-style logging function
  behind a C++ `Logger` interface. Prefer the **object adapter** (holds the adaptee) over the class adapter
  (inherits from it), which couples you to the adaptee's whole interface [S004]. In modern C++ a lambda is often
  the whole adapter [S005][S006].
- **Decorator** keeps the **same** interface and **adds** behaviour; decorators are stackable, and the order of the
  stack changes the result. It composes by holding the wrapped object (`unique_ptr<Interface>`), not by inheriting
  from the concrete class [S004][S006].
- **Bridge** separates an abstraction from its implementation so the two hierarchies can vary independently (for
  example `Shape` × `Renderer`). Pimpl is its degenerate form: one abstraction, one hidden implementation, chosen
  for build isolation rather than for variation [S004][S014].
- **Proxy** keeps the same interface and **controls access** to the real object: a *virtual* proxy creates it
  lazily, a *remote* proxy forwards over a network, a *protection* proxy checks permissions [S004].

The modern style holds the wrapped object by `std::unique_ptr` (clear ownership, rule of zero) instead of the raw
owning pointers seen in older catalogues [S004][S005][S013].

▶ Check: L07-Q4, L07-Q5, L07-Q6.

## Worked examples

### Example 1: strong types stop a swapped call
```cpp
#include <iomanip>
#include <iostream>

struct Meters { explicit Meters(double v) : value(v) {} double value; };
struct Seconds { explicit Seconds(double v) : value(v) {} double value; };
struct MetersPerSecond { double value; };

MetersPerSecond speed(Meters d, Seconds t) { return {d.value / t.value}; }

int main() {
    Meters d{120.0};
    Seconds t{16.0};
    std::cout << std::fixed << std::setprecision(2) << speed(d, t).value << " m/s\n";   // 7.50 m/s
}
```

With plain `double`s both calls below compile, and the second is silently wrong. With the wrappers the second one
is rejected, and so is `speed(120.0, 16.0)`, because the constructors are `explicit` [S013]:

```cpp
// fragment: does not compile with the strong types (intended)
speed(d, t);      // OK
speed(t, d);      // error: no conversion from Seconds to Meters
```

### Example 2: pimpl with the destructor in the right place
Header and source shown in one file; the comment marks where the split would be.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

// ---- widget.h: what clients see ----
class Widget {
public:
    explicit Widget(std::string name);
    ~Widget();                                   // declared here, defined below where Impl is complete
    Widget(Widget&&) noexcept;
    Widget& operator=(Widget&&) noexcept;
    void add(int v);
    void report() const;
private:
    struct Impl;                                 // incomplete in the header
    std::unique_ptr<Impl> p_;
};

// ---- widget.cpp: private ----
struct Widget::Impl {
    std::string name;
    std::vector<int> values;
};

Widget::Widget(std::string name) : p_(std::make_unique<Impl>()) { p_->name = std::move(name); }
Widget::~Widget() = default;                     // Impl is complete here: unique_ptr can delete it
Widget::Widget(Widget&&) noexcept = default;
Widget& Widget::operator=(Widget&&) noexcept = default;

void Widget::add(int v) { p_->values.push_back(v); }

void Widget::report() const {
    int sum = 0;
    for (int v : p_->values) sum += v;
    std::cout << p_->name << ": " << p_->values.size() << " values, sum " << sum << '\n';
}

int main() {
    Widget w("sensor");
    w.add(3);
    w.add(4);
    Widget moved = std::move(w);
    moved.report();                              // sensor: 2 values, sum 7
}
```

If you write `~Widget() = default;` **inside the class** in `widget.h`, every translation unit that destroys a
`Widget` instantiates `std::default_delete<Impl>` while `Impl` is incomplete, and compilation fails with an
"incomplete type" error [S014]. The same applies to the move assignment, which must destroy the old `Impl`.
Adding a member to `Impl` now recompiles only `widget.cpp`.

### Example 3: two error contracts for the same parser
```cpp
#include <charconv>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <variant>

template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };

struct ParseError { std::string message; };

std::variant<int, ParseError> parse_port(std::string_view s) {      // errors as values
    int value = 0;
    auto [end, ec] = std::from_chars(s.data(), s.data() + s.size(), value);
    if (ec != std::errc{} || end != s.data() + s.size()) return ParseError{"not a number: " + std::string(s)};
    if (value < 1 || value > 65535) return ParseError{"out of range: " + std::string(s)};
    return value;
}

int parse_port_or_throw(std::string_view s) {                       // throwing contract (E.2)
    auto r = parse_port(s);
    if (const auto* e = std::get_if<ParseError>(&r)) throw std::invalid_argument(e->message);
    return std::get<int>(r);
}

int main() {
    for (std::string_view input : {"8080", "http", "70000"}) {
        std::visit(overloaded{
                       [](int port) { std::cout << "port " << port << '\n'; },
                       [](const ParseError& e) { std::cout << "error: " << e.message << '\n'; }},
                   parse_port(input));
    }
    try {
        std::cout << parse_port_or_throw("443") << '\n';
        std::cout << parse_port_or_throw("abc") << '\n';
    } catch (const std::invalid_argument& e) {
        std::cout << "exception: " << e.what() << '\n';
    }
}
```

The variant version forces every caller to handle both outcomes at the call site; the throwing version keeps the
happy path short and lets a caller several levels up handle the failure [S005][S013][S015].

### Example 4: object adapter over a legacy C-style API
```cpp
#include <iostream>
#include <string>
#include <string_view>
#include <utility>

void legacy_write(const char* tag, int level, const char* msg) {      // the API we cannot change
    std::cout << '[' << tag << ':' << level << "] " << msg << '\n';
}

class Logger {                                                         // the interface clients expect
public:
    virtual ~Logger() = default;
    virtual void info(std::string_view msg) = 0;
    virtual void error(std::string_view msg) = 0;
};

class LegacyLogger final : public Logger {                             // object adapter
public:
    explicit LegacyLogger(std::string tag) : tag_(std::move(tag)) {}
    void info(std::string_view msg) override { write(1, msg); }
    void error(std::string_view msg) override { write(3, msg); }
private:
    void write(int level, std::string_view msg) {
        const std::string text(msg);                                   // string_view is not null-terminated
        legacy_write(tag_.c_str(), level, text.c_str());
    }
    std::string tag_;
};

void run_job(Logger& log) {                                            // non-owning: borrows the logger
    log.info("job started");
    log.error("disk full");
}

int main() {
    LegacyLogger adapter("app");
    run_job(adapter);
    auto warn = [](std::string_view m) { legacy_write("lambda", 2, std::string(m).c_str()); };
    warn("a lambda is a one-function adapter");
}
```

### Example 5: a decorator stack, where order matters
```cpp
#include <cctype>
#include <iostream>
#include <memory>
#include <string>
#include <utility>

class TextSource {
public:
    virtual ~TextSource() = default;
    virtual std::string text() const = 0;
};
using Source = std::unique_ptr<TextSource>;

class Literal final : public TextSource {
    std::string s_;
public:
    explicit Literal(std::string s) : s_(std::move(s)) {}
    std::string text() const override { return s_; }
};

class UpperCase final : public TextSource {
    Source inner_;
public:
    explicit UpperCase(Source inner) : inner_(std::move(inner)) {}
    std::string text() const override {
        std::string s = inner_->text();
        for (char& c : s) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
        return s;
    }
};

class Trim final : public TextSource {
    Source inner_;
public:
    explicit Trim(Source inner) : inner_(std::move(inner)) {}
    std::string text() const override {
        std::string s = inner_->text();
        const auto first = s.find_first_not_of(' ');
        if (first == std::string::npos) return "";
        return s.substr(first, s.find_last_not_of(' ') - first + 1);
    }
};

class Prefix final : public TextSource {
    std::string prefix_;
    Source inner_;
public:
    Prefix(std::string p, Source inner) : prefix_(std::move(p)), inner_(std::move(inner)) {}
    std::string text() const override { return prefix_ + inner_->text(); }
};

int main() {
    Source a = std::make_unique<Prefix>("> ", std::make_unique<Trim>(std::make_unique<UpperCase>(
                   std::make_unique<Literal>("  hello  "))));
    Source b = std::make_unique<Trim>(std::make_unique<Prefix>("> ", std::make_unique<Literal>("  hello  ")));
    std::cout << '[' << a->text() << "]\n";      // [> HELLO]
    std::cout << '[' << b->text() << "]\n";      // [>   hello]
}
```

Each decorator *is a* `TextSource` and *has a* `TextSource`; none inherits from `Literal` [S004][S006]. The same
three decorators in a different order give a different result.

### Example 6: a virtual (lazy) proxy
```cpp
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

class Image {
public:
    virtual ~Image() = default;
    virtual void draw() const = 0;
};

class DiskImage final : public Image {
    std::string path_;
public:
    explicit DiskImage(std::string p) : path_(std::move(p)) { std::cout << "loading " << path_ << '\n'; }
    void draw() const override { std::cout << "drawing " << path_ << '\n'; }
};

class LazyImage final : public Image {                 // same interface, controls when the real object exists
    std::string path_;
    mutable std::unique_ptr<DiskImage> real_;
public:
    explicit LazyImage(std::string p) : path_(std::move(p)) {}
    void draw() const override {
        if (!real_) real_ = std::make_unique<DiskImage>(path_);
        real_->draw();
    }
};

int main() {
    std::vector<std::unique_ptr<Image>> gallery;
    gallery.push_back(std::make_unique<LazyImage>("a.png"));
    gallery.push_back(std::make_unique<LazyImage>("b.png"));
    std::cout << "gallery ready\n";
    gallery[0]->draw();
    gallery[0]->draw();                                 // loaded once; b.png is never loaded
}
```

Output: `gallery ready`, `loading a.png`, `drawing a.png`, `drawing a.png`. This proxy is not thread-safe: two
threads calling `draw()` at once would race on `real_` (L10 and L11 show the fixes).

## Common misconceptions
- **"Pass `shared_ptr` by value everywhere to be safe."** It forces shared ownership on every caller and costs atomic count updates; take `T&`/`const T&` unless the function affects lifetime (R.30) [S013].
- **"A raw pointer parameter means the function takes ownership."** Raw pointers and references are non-owning (R.3, I.11); transfer ownership with `std::unique_ptr` [S013].
- **"Decorator = inheriting from the concrete class."** A decorator implements the interface and holds the wrapped object, so it can wrap any implementation and stack [S004][S006].
- **"Pimpl is free."** It adds a heap allocation per object and an indirection per access, and needs out-of-line special members [S014].

## Summary
- Signatures carry ownership: `T&`/`T*` borrow, `unique_ptr<T>` by value is a sink, `shared_ptr` only for shared lifetime (R.3, R.20, R.30, I.11) [S013].
- Strong types with explicit constructors turn argument swaps into compile errors (I.4) [S013].
- Error contract: throw when the job cannot be done (E.2), `noexcept` when it cannot fail (E.12), or return `std::variant<T, Error>` (C++23: `expected`) [S005][S013][S015].
- Pimpl hides private members behind `unique_ptr<Impl>`; define the destructor and moves where `Impl` is complete [S014].
- Adapter converts an interface, decorator adds behaviour behind the same interface, bridge separates abstraction from implementation (pimpl is its degenerate form), proxy controls access [S004][S006][S014].

## Check questions

### L07-Q1
- subtopic: ST13
- type: mcq
- difficulty: 1
- question: Following the C++ Core Guidelines, which signature states that `adopt` **takes ownership** of the widget?
- options: A) `void adopt(Widget* w)` B) `void adopt(std::unique_ptr<Widget> w)` C) `void adopt(const std::shared_ptr<Widget>& w)` D) `void adopt(Widget& w)`
- answer: B
- grading: 1 = B: a `unique_ptr` taken by value is a sink; the caller must `std::move` ownership in [S013]. A and D are non-owning (R.3, I.11); C only borrows a `shared_ptr` without taking a share (R.30 says to take smart pointers only to express lifetime) [S013]. 0 = any other option.

### L07-Q2
- subtopic: ST13
- type: true-false
- difficulty: 2
- question: A class uses pimpl with a member `std::unique_ptr<Impl> p_;`, where `struct Impl;` is only forward-declared in the header. Writing `~Widget() = default;` inside the class definition in the header compiles fine for every file that destroys a `Widget`, because `unique_ptr` works with incomplete types.
- answer: False
- grading: 1 = False: the defaulted destructor is instantiated where `Impl` is incomplete, and `std::default_delete<Impl>` needs a complete type, so it fails to compile; declare the destructor in the header and define it (`= default` is fine) in the `.cpp` after `Impl` [S014]. 0.5 = False without the reason. 0 = True.

### L07-Q3
- subtopic: ST13
- type: exercise
- difficulty: 2
- language: cpp
- question: Introduce strong types `Meters` and `Seconds` (with `explicit` constructors from `double`) and change `speed` to take them, so that the commented swapped call could no longer compile. Update the call in `main`; the program must still print the line shown.
- starter:
  ```cpp
  #include <iomanip>
  #include <iostream>

  double speed(double meters, double seconds) { return meters / seconds; }

  int main() {
      double d = 100.0, t = 8.0;
      std::cout << std::fixed << std::setprecision(2) << speed(d, t) << " m/s\n";
      // speed(t, d);   // compiles today and is wrong; must be a compile error after your change
  }
  ```
- expected:
  ```
  12.50 m/s
  ```
- solution:
  ```cpp
  #include <iomanip>
  #include <iostream>

  struct Meters {
      explicit Meters(double v) : value(v) {}
      double value;
  };
  struct Seconds {
      explicit Seconds(double v) : value(v) {}
      double value;
  };

  double speed(Meters d, Seconds t) { return d.value / t.value; }

  int main() {
      Meters d{100.0};
      Seconds t{8.0};
      std::cout << std::fixed << std::setprecision(2) << speed(d, t) << " m/s\n";
      // speed(t, d);   // error: no conversion from Seconds to Meters
  }
  ```
- answer: Two distinct wrapper types with `explicit` constructors; `speed(Meters, Seconds)`. Swapping now fails because no conversion exists between them, and `speed(100.0, 8.0)` fails because the constructors are explicit (I.4) [S013].
- grading: 1 = two distinct types, explicit constructors, output matches. 0.5 = output matches but constructors not explicit (raw doubles still accepted) or a single shared type/alias (`using Meters = double;` does not stop the swap). 0 = does not compile or wrong output.

### L07-Q4
- subtopic: ST15
- type: mcq
- difficulty: 2
- question: You wrap a `Database` object in a class that implements the **same** `Database` interface, opens the real connection only on the first query, and rejects queries from callers without the admin role. Which pattern is this?
- options: A) Adapter B) Decorator C) Proxy D) Bridge
- answer: C
- grading: 1 = C: same interface, controls access to the real object (lazy creation = virtual proxy, role check = protection proxy) [S004]. A changes the interface; B adds behaviour for all callers rather than controlling access to the real object; D separates abstraction from implementation hierarchies [S004][S006]. 0 = any other option.

### L07-Q5
- subtopic: ST15
- type: exercise
- difficulty: 2
- language: cpp
- question: Complete the `Censor` decorator: its `text()` returns the wrapped source's text with **every** occurrence of the word given to its constructor replaced by `*` characters of the same length. Do not change the other classes or `main`; the program must print the two lines shown. (Notice how stacking order matters in the second line.)
- starter:
  ```cpp
  #include <cctype>
  #include <iostream>
  #include <memory>
  #include <string>
  #include <utility>

  class TextSource {
  public:
      virtual ~TextSource() = default;
      virtual std::string text() const = 0;
  };
  using Source = std::unique_ptr<TextSource>;

  class Literal final : public TextSource {
      std::string s_;
  public:
      explicit Literal(std::string s) : s_(std::move(s)) {}
      std::string text() const override { return s_; }
  };

  class UpperCase final : public TextSource {
      Source inner_;
  public:
      explicit UpperCase(Source inner) : inner_(std::move(inner)) {}
      std::string text() const override {
          std::string s = inner_->text();
          for (char& c : s) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
          return s;
      }
  };

  class Prefix final : public TextSource {
      std::string prefix_;
      Source inner_;
  public:
      Prefix(std::string p, Source inner) : prefix_(std::move(p)), inner_(std::move(inner)) {}
      std::string text() const override { return prefix_ + inner_->text(); }
  };

  class Censor final : public TextSource {
      std::string word_;
      Source inner_;
  public:
      Censor(std::string word, Source inner) : word_(std::move(word)), inner_(std::move(inner)) {}
      std::string text() const override {
          return inner_->text();   // TODO: replace every occurrence of word_ with '*' x word_.size()
      }
  };

  int main() {
      Source a = std::make_unique<Prefix>(">> ", std::make_unique<Censor>("bad",
                     std::make_unique<Literal>("not bad, not bad at all")));
      Source b = std::make_unique<Censor>("bad", std::make_unique<UpperCase>(
                     std::make_unique<Literal>("bad news")));
      std::cout << a->text() << '\n';
      std::cout << b->text() << '\n';
  }
  ```
- expected:
  ```
  >> not ***, not *** at all
  BAD NEWS
  ```
- solution:
  ```cpp
  #include <cctype>
  #include <iostream>
  #include <memory>
  #include <string>
  #include <utility>

  class TextSource {
  public:
      virtual ~TextSource() = default;
      virtual std::string text() const = 0;
  };
  using Source = std::unique_ptr<TextSource>;

  class Literal final : public TextSource {
      std::string s_;
  public:
      explicit Literal(std::string s) : s_(std::move(s)) {}
      std::string text() const override { return s_; }
  };

  class UpperCase final : public TextSource {
      Source inner_;
  public:
      explicit UpperCase(Source inner) : inner_(std::move(inner)) {}
      std::string text() const override {
          std::string s = inner_->text();
          for (char& c : s) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
          return s;
      }
  };

  class Prefix final : public TextSource {
      std::string prefix_;
      Source inner_;
  public:
      Prefix(std::string p, Source inner) : prefix_(std::move(p)), inner_(std::move(inner)) {}
      std::string text() const override { return prefix_ + inner_->text(); }
  };

  class Censor final : public TextSource {
      std::string word_;
      Source inner_;
  public:
      Censor(std::string word, Source inner) : word_(std::move(word)), inner_(std::move(inner)) {}
      std::string text() const override {
          std::string s = inner_->text();
          if (word_.empty()) return s;
          for (auto pos = s.find(word_); pos != std::string::npos; pos = s.find(word_, pos + word_.size()))
              s.replace(pos, word_.size(), word_.size(), '*');
          return s;
      }
  };

  int main() {
      Source a = std::make_unique<Prefix>(">> ", std::make_unique<Censor>("bad",
                     std::make_unique<Literal>("not bad, not bad at all")));
      Source b = std::make_unique<Censor>("bad", std::make_unique<UpperCase>(
                     std::make_unique<Literal>("bad news")));
      std::cout << a->text() << '\n';
      std::cout << b->text() << '\n';
  }
  ```
- answer: Get the inner text, then loop with `find`/`replace` replacing each match by `std::string(word_.size(), '*')` (continue searching after the replacement). Line 2 stays `BAD NEWS` because `Censor` runs after `UpperCase` and looks for lower-case "bad": decorator order changes behaviour [S004][S006].
- grading: 1 = replaces all occurrences, keeps the decorator shape (holds `Source`, same interface), output matches. 0.5 = only the first occurrence replaced, or output matches but by changing `main`/other classes. 0 = does not compile or wrong output.

### L07-Q6
- subtopic: ST15
- type: explain
- difficulty: 3
- question: Explain how the Bridge pattern and the pimpl idiom are related and how they differ: what varies independently in a bridge, why pimpl is called its "degenerate" form, and what each is chosen for.
- answer: Both split a class into a public abstraction and a separate implementation object reached through a pointer [S004][S014]. In a Bridge, the abstraction hierarchy and the implementation hierarchy both have several members and vary independently (e.g. `Circle`/`Square` × `VectorRenderer`/`RasterRenderer`), and the implementation can be chosen or swapped at run time through an interface [S004]. Pimpl has exactly one abstraction and one hidden, concrete `Impl`, with no interface or alternatives, hence "degenerate"; it is chosen for compilation isolation (fewer rebuilds and includes, hidden private members), not for variation [S014].
- grading: 1 = shared structure + independent variation of two hierarchies for bridge + single concrete Impl for pimpl + different purposes (variation vs build firewall). 0.5 = structure described but the purpose difference missing, or only one side explained. 0 = treats them as unrelated or as identical.
